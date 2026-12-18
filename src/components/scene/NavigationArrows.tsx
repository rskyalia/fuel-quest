import { getBlockedTrafficEdges } from '../../systems/obstacleSystem'
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { findPath, getNearestNodeId } from '../../systems/roadNetwork'

import { carPositionRef } from '../../systems/vehicleState'

const closedRoads = getBlockedTrafficEdges()

const RIBBON_Y = 0.062
const CHEVRON_Y = 0.07
const RIBBON_HALF_W = 0.28
const CORNER_RADIUS = 2.6
const MAX_CHEVRONS = 90
const CHEVRON_SPACING = 4.8

/**
 * Rounds sharp 90° road-grid turns with smooth quadratic curves and samples
 * evenly spaced points along the resulting polyline.
 */
function buildSmoothRoadCurve(rawPath: THREE.Vector3[]): THREE.Vector3[] {
  if (rawPath.length < 2) return []

  const pts: THREE.Vector3[] = [new THREE.Vector3(rawPath[0].x, RIBBON_Y, rawPath[0].z)]

  for (let i = 1; i < rawPath.length - 1; i++) {
    const prev = rawPath[i - 1]
    const curr = rawPath[i]
    const next = rawPath[i + 1]

    const vInX = curr.x - prev.x
    const vInZ = curr.z - prev.z
    const lenIn = Math.hypot(vInX, vInZ) || 1

    const vOutX = next.x - curr.x
    const vOutZ = next.z - curr.z
    const lenOut = Math.hypot(vOutX, vOutZ) || 1

    // Only round sharp grid intersection corners; leave dense curved/roundabout arcs untouched
    const dot = (vInX * vOutX + vInZ * vOutZ) / (lenIn * lenOut)
    if (dot > 0.7 || lenIn < 4.0 || lenOut < 4.0) {
      pts.push(new THREE.Vector3(curr.x, RIBBON_Y, curr.z))
      continue
    }

    const r = Math.min(CORNER_RADIUS, lenIn * 0.42, lenOut * 0.42)
    const pStart = new THREE.Vector3(
      curr.x - (vInX / lenIn) * r,
      RIBBON_Y,
      curr.z - (vInZ / lenIn) * r
    )
    const pCtrl = new THREE.Vector3(curr.x, RIBBON_Y, curr.z)
    const pEnd = new THREE.Vector3(
      curr.x + (vOutX / lenOut) * r,
      RIBBON_Y,
      curr.z + (vOutZ / lenOut) * r
    )

    const curve = new THREE.QuadraticBezierCurve3(pStart, pCtrl, pEnd)
    const curvePts = curve.getPoints(8)
    for (const cp of curvePts) {
      pts.push(cp)
    }
  }

  const last = rawPath[rawPath.length - 1]
  pts.push(new THREE.Vector3(last.x, RIBBON_Y, last.z))

  // Resample into uniform arc-length steps so the ribbon & chevrons look silky smooth
  const cleanPts: THREE.Vector3[] = []
  for (const p of pts) {
    if (cleanPts.length === 0 || cleanPts[cleanPts.length - 1].distanceTo(p) > 0.05) {
      cleanPts.push(p)
    }
  }
  return cleanPts
}

/** Builds a flat 3D ground ribbon mesh geometry along a polyline. */
function buildRibbonGeometry(points: THREE.Vector3[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  if (points.length < 2) return geo

  const positions: number[] = []
  const indices: number[] = []

  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    let tx: number
    let tz: number

    if (i === 0) {
      tx = points[1].x - p.x
      tz = points[1].z - p.z
    } else if (i === points.length - 1) {
      tx = p.x - points[i - 1].x
      tz = p.z - points[i - 1].z
    } else {
      tx = points[i + 1].x - points[i - 1].x
      tz = points[i + 1].z - points[i - 1].z
    }

    const len = Math.hypot(tx, tz) || 1
    const nx = (-tz / len) * RIBBON_HALF_W
    const nz = (tx / len) * RIBBON_HALF_W

    positions.push(p.x - nx, RIBBON_Y, p.z - nz)
    positions.push(p.x + nx, RIBBON_Y, p.z + nz)

    if (i < points.length - 1) {
      const base = i * 2
      indices.push(base, base + 1, base + 2)
      indices.push(base + 1, base + 3, base + 2)
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** Sample a point and heading along a polyline at distance `d` from start. */
function samplePolyline(
  points: THREE.Vector3[],
  cumDist: number[],
  d: number
): { x: number; z: number; angle: number } | null {
  if (points.length < 2) return null
  const total = cumDist[cumDist.length - 1]
  if (d < 0 || d > total) return null

  let seg = 0
  while (seg < cumDist.length - 2 && cumDist[seg + 1] < d) {
    seg++
  }
  const d0 = cumDist[seg]
  const d1 = cumDist[seg + 1]
  const t = d1 > d0 ? (d - d0) / (d1 - d0) : 0
  const a = points[seg]
  const b = points[seg + 1]
  const x = THREE.MathUtils.lerp(a.x, b.x, t)
  const z = THREE.MathUtils.lerp(a.z, b.z, t)
  const angle = Math.atan2(b.x - a.x, b.z - a.z)
  return { x, z, angle }
}

const chevronGeo = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, 0.34)
  s.lineTo(0.28, -0.14)
  s.lineTo(0.12, -0.14)
  s.lineTo(0, 0.06)
  s.lineTo(-0.12, -0.14)
  s.lineTo(-0.28, -0.14)
  s.closePath()
  const g = new THREE.ShapeGeometry(s)
  g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
  return g
})()

const ribbonMat = new THREE.MeshBasicMaterial({
  color: '#67C3A3',
  transparent: true,
  opacity: 0.45,
  side: THREE.DoubleSide,
  depthWrite: false,
})

const chevronMat = new THREE.MeshBasicMaterial({
  color: '#FFFFFF',
  transparent: true,
  opacity: 0.9,
  side: THREE.DoubleSide,
  depthWrite: false,
})

export default function NavigationArrows() {
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  const [playerNodeId, setPlayerNodeId] = useState<string>(() =>
    getNearestNodeId(carPositionRef.current)
  )
  const nodeCheckAcc = useRef(0)
  const chevronMeshRef = useRef<THREE.InstancedMesh>(null)
  const dummyObj = useMemo(() => new THREE.Object3D(), [])

  const activeMission = missions.find((m) => m.active && !m.completed)
  const destination = activeMission
    ? DESTINATIONS.find((d) => d.id === activeMission.destinationId) ?? null
    : null

  const { smoothPoints, cumDist, totalLen, ribbonGeo } = useMemo(() => {
    if (!destination) {
      return { smoothPoints: [], cumDist: [], totalLen: 0, ribbonGeo: new THREE.BufferGeometry() }
    }
    const goalId = getNearestNodeId(destination.position)
    const raw = findPath(playerNodeId, goalId, closedRoads)
    if (raw.length < 2) {
      return { smoothPoints: [], cumDist: [], totalLen: 0, ribbonGeo: new THREE.BufferGeometry() }
    }

    // Drop the behind-the-car first node if the car is already moving between raw[0] and raw[1]
    const car = carPositionRef.current
    const adjusted = [...raw]
    const segDir = new THREE.Vector3().subVectors(raw[1], raw[0])
    const carOffset = new THREE.Vector3(car.x - raw[0].x, 0, car.z - raw[0].z)
    const segLenSq = segDir.lengthSq()
    if (segLenSq > 0.1) {
      const proj = THREE.MathUtils.clamp(carOffset.dot(segDir) / segLenSq, 0, 0.85)
      if (proj > 0.08) {
        adjusted[0] = new THREE.Vector3(
          raw[0].x + segDir.x * proj,
          raw[0].y,
          raw[0].z + segDir.z * proj
        )
      }
    }

    const pts = buildSmoothRoadCurve(adjusted)
    const dists: number[] = [0]
    let acc = 0
    for (let i = 1; i < pts.length; i++) {
      acc += pts[i - 1].distanceTo(pts[i])
      dists.push(acc)
    }

    return {
      smoothPoints: pts,
      cumDist: dists,
      totalLen: acc,
      ribbonGeo: buildRibbonGeometry(pts),
    }
  }, [destination, playerNodeId])

  useEffect(() => {
    return () => {
      ribbonGeo.dispose()
    }
  }, [ribbonGeo])

  useLayoutEffect(() => {
    if (chevronMeshRef.current) {
      chevronMeshRef.current.count = 0
      chevronMeshRef.current.instanceMatrix.needsUpdate = true
    }
  }, [smoothPoints])

  useFrame(({ clock }, delta) => {
    nodeCheckAcc.current += delta
    if (nodeCheckAcc.current >= 0.35) {
      nodeCheckAcc.current = 0
      const nearest = getNearestNodeId(carPositionRef.current)
      if (nearest !== playerNodeId) {
        setPlayerNodeId(nearest)
      }
    }

    const mesh = chevronMeshRef.current
    if (!mesh || smoothPoints.length < 2 || totalLen < 1) return

    // Gently glide chevrons forward along the curved road ribbon
    const flowOffset = (clock.getElapsedTime() * 2.6) % CHEVRON_SPACING
    let count = 0
    for (let d = flowOffset + 1.2; d < totalLen - 0.8 && count < MAX_CHEVRONS; d += CHEVRON_SPACING) {
      const sample = samplePolyline(smoothPoints, cumDist, d)
      if (!sample) continue
      dummyObj.position.set(sample.x, CHEVRON_Y, sample.z)
      dummyObj.rotation.set(0, sample.angle, 0)
      dummyObj.scale.set(1, 1, 1)
      dummyObj.updateMatrix()
      mesh.setMatrixAt(count++, dummyObj.matrix)
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  })

  if (!activeMission || !destination || gameState === 'MAIN_MENU' || gameState === 'QUIZ') {
    return null
  }
  if (smoothPoints.length < 2) return null

  return (
    <group>
      <mesh geometry={ribbonGeo} material={ribbonMat} />
      <instancedMesh
        ref={chevronMeshRef}
        args={[chevronGeo, chevronMat, MAX_CHEVRONS]}
        frustumCulled={false}
      />
    </group>
  )
}
