import { createCrossingPedestrians } from '../../systems/obstacleSystem'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  CROSSING_OFFSET,
  CURVED_ROADS,
  ROAD_HALF_WIDTH,
  ROAD_LINES,
  ROAD_WIDTH,
  ROUNDABOUTS,
  STRAIGHT_ROAD_SPANS,
  WORLD_HALF,
  distToRoadNetwork,
  hasRoadInDir,
} from '../../systems/roadNetwork'
import {
  BLOCK_CENTERS, BUILDING_COLLIDERS, LANDMARK_SCALE,
  PROCEDURAL_BUILDINGS,
  getDistrictAt,
  type BuildingSpec,
} from '../../data/cityLayout'
import { useGameStore } from '../../store/gameStore'

// ── Vibrant Miniature City Palette ──────────────────────────────────────────
const C = {
  ground: '#86C88A',
  road: '#586373',
  sidewalk: '#EAEDE9',
  curb: '#D3D8D6',
  roadLine: '#F8F9F7',
  white: '#FAFBF9',
  lightGray: '#DCE2E0',
  stone: '#CFD6D4',
  cyan: '#3D95BD',
  mint: '#7FC3A8',
  coral: '#E88C87',
  yellow: '#F6D982',
  blue: '#70B0CE',
  dark: '#48545A',
  grass: '#A7D4AE',
  parkGrass: '#97C99E',
  urbanPlaza: '#E1E5E4',
  trunk: '#8B6F52',
  foliage1: '#298560',
  foliage2: '#56B86D',
  broadleaf1: '#3EAE73',
  broadleaf2: '#A2D49D',
  lamp: '#8E9CA1',
  hill1: '#6AAC85',
  hill2: '#528F7C',
  water: '#7CC6DF',
}

// ── Shared unit geometries (created once) ─────────────────────────────────────
const boxGeo1 = new THREE.BoxGeometry(1, 1, 1)
const cylGeoTrunk = new THREE.CylinderGeometry(0.14, 0.22, 1.2, 6)
const coneGeoLow = new THREE.ConeGeometry(1.1, 1.55, 7)
const coneGeoHigh = new THREE.ConeGeometry(0.75, 1.1, 7)
const sphereGeoCanopy = new THREE.SphereGeometry(0.95, 10, 8)
const bushGeo = new THREE.SphereGeometry(0.45, 8, 6)
const poleGeo = new THREE.CylinderGeometry(0.07, 0.11, 3.9, 6)
const bulbGeo = new THREE.SphereGeometry(0.2, 8, 6)
const pitchedRoofGeo = new THREE.ConeGeometry(0.76, 1, 4)

// ── Material cache ────────────────────────────────────────────────────────────
interface MatOpts {
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  roughness?: number
  metalness?: number
}

const matCache = new Map<string, THREE.MeshStandardMaterial>()

function mat(color: string, opts: MatOpts = {}) {
  const key = color + JSON.stringify(opts)
  let found = matCache.get(key)
  if (!found) {
    found = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.72,
      metalness: opts.metalness ?? 0.0,
    })
    if (opts.emissive) found.emissive.set(opts.emissive)
    if (opts.emissiveIntensity != null) found.emissiveIntensity = opts.emissiveIntensity
    if (opts.transparent) found.transparent = true
    if (opts.opacity != null) found.opacity = opts.opacity
    matCache.set(key, found)
  }
  return found
}

const SIDEWALK_W = 0.9
const ROUNDABOUT_BY_ID = new Map(ROUNDABOUTS.map((r) => [r.nodeId, r]))

/**
 * Builds a 3D ribbon strip along a polyline with a flat top (`yTop`) and side curbs down to `yBot`.
 */
function buildCurvedRibbonGeometry(
  points: THREE.Vector3[],
  innerOffset: number,
  outerOffset: number,
  yTop: number,
  yBot: number
): THREE.BufferGeometry {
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
    // Right-hand perpendicular in XZ
    const nx = Math.abs(tz / len) > 0.998 ? -Math.sign(tz) : Math.abs(tz / len) < 0.06 ? 0 : -tz / len
    const nz = Math.abs(tx / len) > 0.998 ? Math.sign(tx) : Math.abs(tx / len) < 0.06 ? 0 : tx / len

    // 4 vertices per slice: 0=left-bot, 1=left-top, 2=right-top, 3=right-bot
    positions.push(p.x + nx * innerOffset, yBot, p.z + nz * innerOffset)
    positions.push(p.x + nx * innerOffset, yTop, p.z + nz * innerOffset)
    positions.push(p.x + nx * outerOffset, yTop, p.z + nz * outerOffset)
    positions.push(p.x + nx * outerOffset, yBot, p.z + nz * outerOffset)

    if (i < points.length - 1) {
      const b = i * 4
      const n = (i + 1) * 4
      // Top face (1 -> 2 -> n+2, 1 -> n+2 -> n+1)
      indices.push(b + 1, b + 2, n + 2, b + 1, n + 2, n + 1)
      // Left side wall (0 -> 1 -> n+1, 0 -> n+1 -> n+0)
      indices.push(b, b + 1, n + 1, b, n + 1, n)
      // Right side wall (2 -> 3 -> n+3, 2 -> n+3 -> n+2)
      indices.push(b + 2, b + 3, n + 3, b + 2, n + 3, n + 2)
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function trimPolyline(
  points: THREE.Vector3[],
  trimStart: number,
  trimEnd: number
): THREE.Vector3[] {
  if (points.length < 2 || (trimStart <= 0 && trimEnd <= 0)) return points

  const cum: number[] = [0]
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]))
  }
  const total = cum[cum.length - 1]
  const s0 = Math.max(0, trimStart)
  const s1 = total - Math.max(0, trimEnd)
  if (s1 - s0 < 0.01) return points

  const interpAt = (target: number): THREE.Vector3 => {
    for (let i = 1; i < cum.length; i++) {
      if (cum[i] >= target - 1e-6) {
        const seg = cum[i] - cum[i - 1]
        const t = seg > 1e-6 ? Math.max(0, Math.min(1, (target - cum[i - 1]) / seg)) : 0
        return new THREE.Vector3().lerpVectors(points[i - 1], points[i], t)
      }
    }
    return points[points.length - 1].clone()
  }

  const out: THREE.Vector3[] = [interpAt(s0)]
  for (let i = 1; i < points.length - 1; i++) {
    if (cum[i] > s0 + 0.05 && cum[i] < s1 - 0.05) {
      out.push(points[i])
    }
  }
  out.push(interpAt(s1))
  return out
}

// ── Curved Roads, S-Curves & Smooth U-Turns ───────────────────────────────────
function CurvedRoadsMesh() {
  const meshes = useMemo(() => {
    const hw = ROAD_HALF_WIDTH
    const swOut = hw + SIDEWALK_W
    const edgeIn = hw - 0.16
    const edgeOut = hw - 0.04

    return CURVED_ROADS.map((cr) => {
      const pts = cr.points
      const p0 = pts[0]
      const p1 = pts[1]
      const pn1 = pts[pts.length - 2]
      const pn = pts[pts.length - 1]

      // Endpoint tangents & outward normals (left = -offset, right = +offset)
      const sLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1
      const sTx = (p1.x - p0.x) / sLen
      const sTz = (p1.z - p0.z) / sLen

      const eLen = Math.hypot(pn.x - pn1.x, pn.z - pn1.z) || 1
      const eTx = (pn.x - pn1.x) / eLen
      const eTz = (pn.z - pn1.z) / eLen

      // Only trim sidewalks & white edges on sides where a perpendicular road joins the node
      const startTrimLeft = hasRoadInDir(cr.fromId, sTz, -sTx) ? hw : 0
      const startTrimRight = hasRoadInDir(cr.fromId, -sTz, sTx) ? hw : 0
      const endTrimLeft = hasRoadInDir(cr.toId, eTz, -eTx) ? hw : 0
      const endTrimRight = hasRoadInDir(cr.toId, -eTz, eTx) ? hw : 0

      const leftPts = trimPolyline(pts, startTrimLeft, endTrimLeft)
      const rightPts = trimPolyline(pts, startTrimRight, endTrimRight)

      const roadGeo = buildCurvedRibbonGeometry(pts, -hw, hw, 0.041, -0.02)
      const swLeftGeo = buildCurvedRibbonGeometry(leftPts, -swOut, -hw, 0.095, 0.01)
      const swRightGeo = buildCurvedRibbonGeometry(rightPts, hw, swOut, 0.095, 0.01)
      const edgeLeftGeo = buildCurvedRibbonGeometry(leftPts, -edgeOut, -edgeIn, 0.046, 0.04)
      const edgeRightGeo = buildCurvedRibbonGeometry(rightPts, edgeIn, edgeOut, 0.046, 0.04)

      // Center dashes along the curve, stopping cleanly outside end intersections
      let totalLen = 0
      for (let i = 1; i < pts.length; i++) {
        totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
      }
      const count = Math.max(1, Math.round((totalLen - 2 * hw) / 3.2))
      const dashes = Array.from({ length: count }, (_, i) => {
        const d = hw + (i + 0.5) * (totalLen - 2 * hw) / count
        const slice = trimPolyline(pts, d - 0.1, totalLen - d - 0.1)
        const a = slice[0]
        const b = slice.at(-1)!
        return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, rotY: Math.atan2(b.x - a.x, b.z - a.z) }
      })

      return { id: cr.id, roadGeo, swLeftGeo, swRightGeo, edgeLeftGeo, edgeRightGeo, dashes }
    })
  }, [])

  const roadMat = mat(C.road, { roughness: 0.9 })
  const swMat = mat(C.sidewalk, { roughness: 0.82 })
  const lineMat = mat(C.roadLine, { roughness: 0.65 })

  return (
    <group>
      {meshes.map((m) => (
        <group key={m.id}>
          <mesh geometry={m.roadGeo} material={roadMat} receiveShadow />
          <mesh geometry={m.swLeftGeo} material={swMat} receiveShadow />
          <mesh geometry={m.swRightGeo} material={swMat} receiveShadow />
          <mesh geometry={m.edgeLeftGeo} material={lineMat} />
          <mesh geometry={m.edgeRightGeo} material={lineMat} />
          {m.dashes.map((d, idx) => (
            <mesh
              key={idx}
              position={[d.x, 0.047, d.z]}
              rotation={[0, d.rotY, 0]}
              scale={[0.14, 0.015, 1.1]}
              geometry={boxGeo1}
              material={mat('#FFDA77')}
            />
          ))}
        </group>
      ))}
    </group>
  )
}

// ── Roundabouts (Bundaran) with Central Islands & Clean Road Entrances ──────
function RoundaboutsMesh() {
  const ringDashes = useMemo(() => {
    const items: { x: number; z: number; rotY: number }[] = []
    for (const rb of ROUNDABOUTS) {
      const count = 16
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) / count) * Math.PI * 2
        items.push({
          x: rb.x + Math.cos(a) * rb.midRadius,
          z: rb.z - Math.sin(a) * rb.midRadius,
          rotY: a,
        })
      }
    }
    return items
  }, [])

  // Corner sidewalk arcs only in the 4 quadrants BETWEEN incoming roads (never blocking entrances)
  const cornerAngles = useMemo(() => {
    const rb = ROUNDABOUTS[0]
    const gap = Math.asin(Math.min(0.95, ROAD_HALF_WIDTH / rb.outerRadius)) // ~0.40 rad
    const arcLen = Math.PI / 2 - gap * 2
    return [gap, Math.PI / 2 + gap, Math.PI + gap, (Math.PI * 3) / 2 + gap].map((start) => ({
      start,
      len: arcLen,
    }))
  }, [])

  return (
    <group>
      {ROUNDABOUTS.map((rb, idx) => (
        <group key={rb.id} position={[rb.x, 0, rb.z]}>
          {/* 4 curved corner sidewalk fillets flush with connecting sidewalks */}
          {cornerAngles.map((ca, ci) => (
            <mesh key={ci} position={[0, 0.094, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[rb.outerRadius, rb.outerRadius + SIDEWALK_W, 16, 1, ca.start, ca.len]} />
              <meshStandardMaterial color={C.sidewalk} roughness={0.82} />
            </mesh>
          ))}

          {/* Asphalt driving ring (flush with straight roads at y = 0.041) */}
          <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <ringGeometry args={[rb.innerRadius, rb.outerRadius, 40]} />
            <meshStandardMaterial color={C.road} roughness={0.9} />
          </mesh>

          {/* Outer edge line arcs between entrances */}
          {cornerAngles.map((ca, ci) => (
            <mesh key={`edge-${ci}`} position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[rb.outerRadius - 0.14, rb.outerRadius - 0.02, 14, 1, ca.start, ca.len]} />
              <meshStandardMaterial color={C.roadLine} roughness={0.65} />
            </mesh>
          ))}

          {/* Inner island curb */}
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <cylinderGeometry args={[rb.innerRadius, rb.innerRadius + 0.12, 0.12, 28]} />
            <meshStandardMaterial color={C.sidewalk} roughness={0.8} />
          </mesh>

          {/* Central grass mound */}
          <mesh position={[0, 0.11, 0]} receiveShadow>
            <cylinderGeometry args={[rb.innerRadius - 0.35, rb.innerRadius - 0.3, 0.08, 28]} />
            <meshStandardMaterial color={C.parkGrass} roughness={0.9} />
          </mesh>

          {/* Central monument: grand fountain in rb-park, sculptural tree/flower bed in others */}
          {idx === 0 ? (
            <group>
              <mesh position={[0, 0.3, 0]} castShadow>
                <cylinderGeometry args={[1.6, 1.8, 0.36, 16]} />
                <meshStandardMaterial color={C.lightGray} />
              </mesh>
              <mesh position={[0, 0.46, 0]}>
                <cylinderGeometry args={[1.38, 1.38, 0.08, 16]} />
                <meshStandardMaterial color={C.water} transparent opacity={0.85} />
              </mesh>
              <mesh position={[0, 0.95, 0]} castShadow>
                <cylinderGeometry args={[0.18, 0.24, 1.1, 8]} />
                <meshStandardMaterial color={C.white} />
              </mesh>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.58, 0.64, 0.28, 10]} />
                <meshStandardMaterial color={C.lightGray} />
              </mesh>
              <mesh position={[0, 2.0, 0]}>
                <sphereGeometry args={[0.25, 10, 8]} />
                <meshStandardMaterial color={C.yellow} emissive={C.yellow} emissiveIntensity={0.25} />
              </mesh>
            </group>
          ) : (
            <group>
              <mesh position={[0, 0.65, 0]}>
                <cylinderGeometry args={[0.18, 0.25, 1.1, 6]} />
                <meshStandardMaterial color={C.trunk} />
              </mesh>
              <mesh position={[0, 1.65, 0]} castShadow>
                <sphereGeometry args={[1.05, 10, 8]} />
                <meshStandardMaterial color={idx === 1 ? C.broadleaf1 : C.foliage1} />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((fi) => {
                const fa = (fi / 6) * Math.PI * 2
                return (
                  <mesh key={fi} position={[Math.cos(fa) * 1.9, 0.2, Math.sin(fa) * 1.9]}>
                    <sphereGeometry args={[0.32, 6, 5]} />
                    <meshStandardMaterial color={fi % 2 === 0 ? C.coral : C.yellow} />
                  </mesh>
                )
              })}
            </group>
          )}
        </group>
      ))}

      {ringDashes.map((d, i) => (
        <mesh
          key={i}
          position={[d.x, 0.047, d.z]}
          rotation={[0, d.rotY, 0]}
          scale={[0.14, 0.015, 1.2]}
          geometry={boxGeo1}
          material={mat(C.roadLine, { roughness: 0.65 })}
        />
      ))}
    </group>
  )
}

// ── Instanced straight road spans, sidewalks, dashes & active crosswalks ──────
function InstancedRoads() {
  const { roadPieces, sidewalks, edges, dashes, crosswalks } = useMemo(() => {
    const swOffset = ROAD_HALF_WIDTH + SIDEWALK_W * 0.5
    const edgeOffset = ROAD_HALF_WIDTH - 0.12

    const roadList: { x: number; z: number; len: number; rotY: number }[] = []
    const swList: { x: number; z: number; len: number; rotY: number }[] = []
    const edgeList: { x: number; z: number; len: number; rotY: number }[] = []
    const dashList: { x: number; z: number; rotY: number }[] = []

    const computeTrim = (
      nodeId: string,
      outX: number,
      outZ: number,
      sideX: number,
      sideZ: number,
      isHorizontalSpan: boolean
    ): { sw: number; edge: number } => {
      const rb = ROUNDABOUT_BY_ID.get(nodeId)
      if (rb) {
        const swRingTouch = Math.sqrt(rb.outerRadius * rb.outerRadius - ROAD_HALF_WIDTH * ROAD_HALF_WIDTH)
        const edgeRingTouch = Math.sqrt(rb.outerRadius * rb.outerRadius - edgeOffset * edgeOffset)
        return {
          sw: Math.max(0, swRingTouch - rb.midRadius),
          edge: Math.max(0, edgeRingTouch - rb.midRadius),
        }
      }
      if (hasRoadInDir(nodeId, sideX, sideZ)) {
        return { sw: ROAD_HALF_WIDTH, edge: ROAD_HALF_WIDTH }
      }
      if (hasRoadInDir(nodeId, outX, outZ)) {
        return { sw: 0, edge: 0 }
      }
      // 90° L-corner outer side: close corner cleanly with X-span covering corner square
      return {
        sw: isHorizontalSpan ? -(ROAD_HALF_WIDTH + SIDEWALK_W) : -ROAD_HALF_WIDTH,
        edge: isHorizontalSpan ? -ROAD_HALF_WIDTH : -(ROAD_HALF_WIDTH - 0.18),
      }
    }

    for (const sp of STRAIGHT_ROAD_SPANS) {
      const dx = sp.visBx - sp.visAx
      const dz = sp.visBz - sp.visAz
      const len = Math.hypot(dx, dz)
      if (len < 0.5) continue
      const ux = dx / len
      const uz = dz / len
      const rotY = Math.atan2(dx, dz)
      const isHoriz = Math.abs(ux) > 0.5

      const rbA = ROUNDABOUT_BY_ID.get(sp.fromId)
      const rbB = ROUNDABOUT_BY_ID.get(sp.toId)

      // Extend asphalt past L-corner endpoints so no square gap appears in outer turn corner
      const extA = !rbA && !hasRoadInDir(sp.fromId, -ux, -uz) ? ROAD_HALF_WIDTH : 0
      const extB = !rbB && !hasRoadInDir(sp.toId, ux, uz) ? ROAD_HALF_WIDTH : 0
      const rMid = (-extA + (len + extB)) * 0.5
      roadList.push({
        x: sp.visAx + ux * rMid,
        z: sp.visAz + uz * rMid,
        len: len + extA + extB + 0.08,
        rotY,
      })

      // Right-hand (+1) and left-hand (-1) perpendicular directions
      const px = -uz
      const pz = ux

      for (const sideSign of [1, -1] as const) {
        const sx = px * sideSign
        const sz = pz * sideSign
        const tA = computeTrim(sp.fromId, -ux, -uz, sx, sz, isHoriz)
        const tB = computeTrim(sp.toId, ux, uz, sx, sz, isHoriz)

        const swLen = len - tA.sw - tB.sw
        if (swLen > 0.4) {
          const midSw = (tA.sw + (len - tB.sw)) * 0.5
          swList.push({
            x: sp.visAx + ux * midSw + sx * swOffset,
            z: sp.visAz + uz * midSw + sz * swOffset,
            len: swLen,
            rotY,
          })
        }

        const edgeLen = len - tA.edge - tB.edge
        if (edgeLen > 0.4) {
          const midEdge = (tA.edge + (len - tB.edge)) * 0.5
          edgeList.push({
            x: sp.visAx + ux * midEdge + sx * edgeOffset,
            z: sp.visAz + uz * midEdge + sz * edgeOffset,
            len: edgeLen,
            rotY,
          })
        }
      }

      // Center dashes stop cleanly outside intersections AND outside roundabout outer ring
      if (!rbA && !rbB) {
        for (const d of [len / 2 - 1.1, len / 2 + 1.1]) {
          dashList.push({ x: sp.visAx + ux * d, z: sp.visAz + uz * d, rotY })
        }
      }
    }

    const zebraList: { x: number; z: number; rotY: number }[] = []
    for (const p of createCrossingPedestrians()) {
      for (let stripe = -4; stripe <= 4; stripe++) {
        const across = stripe * 0.83
        const along = Math.sign(p.offset) * CROSSING_OFFSET
        zebraList.push({
          x: p.intersectionX + (p.axis === 'x' ? across : along),
          z: p.intersectionZ + (p.axis === 'z' ? across : along),
          rotY: p.axis === 'x' ? 0 : Math.PI / 2,
        })
      }
    }
    return {
      roadPieces: roadList,
      sidewalks: swList,
      edges: edgeList,
      dashes: dashList,
      crosswalks: zebraList,
    }
  }, [])

  const roadMeshRef = useRef<THREE.InstancedMesh>(null)
  const swRef = useRef<THREE.InstancedMesh>(null)
  const edgeRef = useRef<THREE.InstancedMesh>(null)
  const dashRef = useRef<THREE.InstancedMesh>(null)
  const zebraRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    roadPieces.forEach((rp, i) => {
      dummy.position.set(rp.x, 0.01, rp.z)
      dummy.rotation.set(0, rp.rotY, 0)
      dummy.scale.set(ROAD_WIDTH, 0.06, rp.len)
      dummy.updateMatrix()
      roadMeshRef.current?.setMatrixAt(i, dummy.matrix)
    })

    sidewalks.forEach((sw, i) => {
      dummy.position.set(sw.x, 0.055, sw.z)
      dummy.rotation.set(0, sw.rotY, 0)
      dummy.scale.set(SIDEWALK_W, 0.08, sw.len)
      dummy.updateMatrix()
      swRef.current?.setMatrixAt(i, dummy.matrix)
    })

    edges.forEach((e, i) => {
      dummy.position.set(e.x, 0.044, e.z)
      dummy.rotation.set(0, e.rotY, 0)
      dummy.scale.set(0.12, 0.015, e.len)
      dummy.updateMatrix()
      edgeRef.current?.setMatrixAt(i, dummy.matrix)
    })

    dashes.forEach((d, i) => {
      dummy.position.set(d.x, 0.045, d.z)
      dummy.rotation.set(0, d.rotY, 0)
      dummy.scale.set(0.14, 0.015, 1.1)
      dummy.updateMatrix()
      dashRef.current?.setMatrixAt(i, dummy.matrix)
    })

    crosswalks.forEach((z, i) => {
      dummy.position.set(z.x, 0.046, z.z)
      dummy.rotation.set(0, z.rotY, 0)
      dummy.scale.set(0.36, 0.016, 0.98)
      dummy.updateMatrix()
      zebraRef.current?.setMatrixAt(i, dummy.matrix)
    })

    ;[roadMeshRef, swRef, edgeRef, dashRef, zebraRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true
    })
  }, [roadPieces, sidewalks, edges, dashes, crosswalks])

  return (
    <group>
      <instancedMesh ref={roadMeshRef} args={[boxGeo1, mat(C.road, { roughness: 0.9 }), roadPieces.length]} receiveShadow />
      <instancedMesh ref={swRef} args={[boxGeo1, mat(C.sidewalk, { roughness: 0.82 }), sidewalks.length]} receiveShadow />
      <instancedMesh ref={edgeRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), edges.length]} />
      <instancedMesh ref={dashRef} args={[boxGeo1, mat('#FFDA77'), dashes.length]} />
      <instancedMesh ref={zebraRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), crosswalks.length]} />
    </group>
  )
}

// ── Instanced trees (pine + broadleaf), shrubs, flower beds, benches & lamps ─
function InstancedProps({ isEvening }: { isEvening: boolean }) {
  const { pineTrees, roundTrees, bushes, flowers, benches, lamps } = useMemo(() => {
    const pines: { x: number; z: number; s: number }[] = []
    const rounds: { x: number; z: number; s: number }[] = []
    const bushList: { x: number; z: number; s: number }[] = []
    const flowerList: { x: number; z: number; color: string }[] = []
    const benchList: { x: number; z: number; rot: number }[] = []
    const flowerColors = ['#F28C88', '#F6D982', '#C3A8E2', '#FFFFFF']

    const safePropSpot = (px: number, pz: number, pad = 1.1) => {
      if (distToRoadNetwork(px, pz) < ROAD_HALF_WIDTH + pad) return false
      for (const rb of ROUNDABOUTS) {
        if (Math.hypot(px - rb.x, pz - rb.z) < rb.outerRadius + pad + 0.3) return false
      }
      return true
    }

    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        const district = getDistrictAt(bx, bz)
        const h = Math.abs(Math.imul(bx + 17, 374761393) ^ Math.imul(bz + 31, 668265263)) >>> 5

        if (district.id === 'park' || (!PROCEDURAL_BUILDINGS.some(b => Math.abs(b.x - bx) < 2 && Math.abs(b.z - bz) < 2) && safePropSpot(bx, bz, 1) && !BUILDING_COLLIDERS.some(b => Math.abs(b.x - bx) < 5 && Math.abs(b.z - bz) < 6))) {
          const offsets = [
            [-2.3, -2.3],
            [2.3, -2.3],
            [-2.3, 2.3],
            [2.3, 2.3],
          ]
          for (let i = 0; i < offsets.length; i++) {
            const tx = bx + offsets[i][0] * 0.87
            const tz = bz + offsets[i][1] * 0.87
            if (safePropSpot(tx, tz, 0.46)) {
              if ((h + i) % 2 === 0) {
                pines.push({ x: tx, z: tz, s: 0.98 + ((h + i) % 3) * 0.24 })
              } else {
                rounds.push({ x: tx, z: tz, s: 0.95 + ((h + i) % 3) * 0.18 })
              }
            }
          }
          if (h % 2 === 0 && safePropSpot(bx - 1.2, bz + 2.4, 0.8)) {
            benchList.push({ x: bx - 1.2, z: bz + 2.4, rot: 0 })
          }
          if (safePropSpot(bx + 1.5, bz - 1.0, 0.8)) {
            flowerList.push({
              x: bx + 1.5,
              z: bz - 1.0,
              color: flowerColors[h % flowerColors.length],
            })
          }
          if (safePropSpot(bx - 2.3, bz, 0.8)) {
            bushList.push({ x: bx - 2.3, z: bz, s: 0.7 })
          }
        } else {
          if (h % 3 !== 1) {
            const tx = bx + (h % 4 === 0 ? -2.4 : 2.4)
            const tz = bz + ((h >> 2) % 2 === 0 ? -2.4 : 2.4)
            if (safePropSpot(tx, tz, 0.46)) {
              if (h % 4 === 0) {
                rounds.push({ x: tx, z: tz, s: 0.78 + (h % 3) * 0.08 })
              } else {
                pines.push({ x: tx, z: tz, s: 0.78 + (h % 3) * 0.08 })
              }
            }
          }
          if (h % 3 === 1) {
            if (safePropSpot(bx - 2.3, bz + 2.3, 0.85)) {
              bushList.push({ x: bx - 2.3, z: bz + 2.3, s: 0.65 })
            }
            if (safePropSpot(bx + 2.3, bz - 2.3, 0.85)) {
              flowerList.push({
                x: bx + 2.3,
                z: bz - 2.3,
                color: flowerColors[(h >> 3) % flowerColors.length],
              })
            }
          }
        }
      }
    }

    // Perimeter green valley forest outside city boundary
    for (let a = -98; a <= 98; a += 5) {
      const jitter = ((Math.abs(a * 31) % 7) - 3) * 0.8
      pines.push({ x: a, z: -97 + jitter, s: 1.25 + (Math.abs(a) % 3) * 0.2 })
      pines.push({ x: a, z: 97 + jitter, s: 1.25 + (Math.abs(a) % 3) * 0.2 })
      rounds.push({ x: -97 + jitter, z: a, s: 1.15 + (Math.abs(a) % 3) * 0.15 })
      rounds.push({ x: 97 + jitter, z: a, s: 1.15 + (Math.abs(a) % 3) * 0.15 })
    }

    // Place street lamps strictly along active sidewalks, clear of roundabouts & removed spans
    const lampPts: { x: number; z: number; dir: number }[] = []
    const validLampSpot = (lx: number, lz: number) => {
      const d = distToRoadNetwork(lx, lz)
      if (d < ROAD_HALF_WIDTH + 0.35 || d > ROAD_HALF_WIDTH + 1.15) return false
      for (const rb of ROUNDABOUTS) {
        if (Math.hypot(lx - rb.x, lz - rb.z) < rb.outerRadius + 1.3) return false
      }
      return true
    }
    for (let i = 0; i < ROAD_LINES.length; i += 2) {
      const r = ROAD_LINES[i]
      for (let j = 0; j < BLOCK_CENTERS.length; j += 2) {
        const c = BLOCK_CENTERS[j]
        const lx1 = r - (ROAD_HALF_WIDTH + 0.55)
        const lz1 = c
        if (validLampSpot(lx1, lz1)) {
          lampPts.push({ x: lx1, z: lz1, dir: 1 })
        }
        const lx2 = c
        const lz2 = r + (ROAD_HALF_WIDTH + 0.55)
        if (validLampSpot(lx2, lz2)) {
          lampPts.push({ x: lx2, z: lz2, dir: -1 })
        }
      }
    }

    return {
      pineTrees: pines,
      roundTrees: rounds,
      bushes: bushList,
      flowers: flowerList,
      benches: benchList,
      lamps: lampPts,
    }
  }, [])

  const pTrunkRef = useRef<THREE.InstancedMesh>(null)
  const pLowRef = useRef<THREE.InstancedMesh>(null)
  const pHighRef = useRef<THREE.InstancedMesh>(null)

  const rTrunkRef = useRef<THREE.InstancedMesh>(null)
  const rCanopyRef = useRef<THREE.InstancedMesh>(null)

  const bushRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)
  const benchSeatRef = useRef<THREE.InstancedMesh>(null)
  const benchBackRef = useRef<THREE.InstancedMesh>(null)

  const poleRef = useRef<THREE.InstancedMesh>(null)
  const armRef = useRef<THREE.InstancedMesh>(null)
  const bulbRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    pineTrees.forEach((t, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(t.x, 0.58 * t.s, t.z)
      dummy.scale.setScalar(t.s)
      dummy.updateMatrix()
      pTrunkRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 1.95 * t.s, t.z)
      dummy.updateMatrix()
      pLowRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 2.95 * t.s, t.z)
      dummy.updateMatrix()
      pHighRef.current?.setMatrixAt(i, dummy.matrix)
    })

    roundTrees.forEach((t, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(t.x, 0.7 * t.s, t.z)
      dummy.scale.set(t.s, t.s * 1.15, t.s)
      dummy.updateMatrix()
      rTrunkRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 2.15 * t.s, t.z)
      dummy.scale.set(t.s * 1.05, t.s * 0.95, t.s * 1.05)
      dummy.updateMatrix()
      rCanopyRef.current?.setMatrixAt(i, dummy.matrix)
    })

    bushes.forEach((b, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(b.x, 0.28 * b.s, b.z)
      dummy.scale.set(b.s * 1.25, b.s * 0.85, b.s * 1.25)
      dummy.updateMatrix()
      bushRef.current?.setMatrixAt(i, dummy.matrix)
    })

    const colorObj = new THREE.Color()
    flowers.forEach((f, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(f.x, 0.14, f.z)
      dummy.scale.set(0.95, 0.22, 0.95)
      dummy.updateMatrix()
      flowerRef.current?.setMatrixAt(i, dummy.matrix)
      colorObj.set(f.color)
      flowerRef.current?.setColorAt(i, colorObj)
    })
    if (flowerRef.current?.instanceColor) flowerRef.current.instanceColor.needsUpdate = true

    benches.forEach((b, i) => {
      dummy.rotation.set(0, b.rot, 0)
      dummy.position.set(b.x, 0.38, b.z)
      dummy.scale.set(1.3, 0.1, 0.42)
      dummy.updateMatrix()
      benchSeatRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(b.x, 0.64, b.z - 0.16)
      dummy.scale.set(1.3, 0.36, 0.08)
      dummy.updateMatrix()
      benchBackRef.current?.setMatrixAt(i, dummy.matrix)
    })

    lamps.forEach((l, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(l.x, 1.95, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      poleRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.4, 3.92, l.z)
      dummy.scale.set(0.8, 0.09, 0.09)
      dummy.updateMatrix()
      armRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.82, 3.86, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      bulbRef.current?.setMatrixAt(i, dummy.matrix)
    })

    ;[
      pTrunkRef,
      pLowRef,
      pHighRef,
      rTrunkRef,
      rCanopyRef,
      bushRef,
      flowerRef,
      benchSeatRef,
      benchBackRef,
      poleRef,
      armRef,
      bulbRef,
    ].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true
    })
  }, [pineTrees, roundTrees, bushes, flowers, benches, lamps])

  return (
    <group>
      <instancedMesh ref={pTrunkRef} args={[cylGeoTrunk, mat(C.trunk, { roughness: 0.9 }), pineTrees.length]} />
      <instancedMesh ref={pLowRef} args={[coneGeoLow, mat(C.foliage1, { roughness: 0.86 }), pineTrees.length]} castShadow />
      <instancedMesh ref={pHighRef} args={[coneGeoHigh, mat(C.foliage2, { roughness: 0.84 }), pineTrees.length]} castShadow />

      <instancedMesh ref={rTrunkRef} args={[cylGeoTrunk, mat(C.trunk, { roughness: 0.9 }), roundTrees.length]} />
      <instancedMesh ref={rCanopyRef} args={[sphereGeoCanopy, mat(C.broadleaf1, { roughness: 0.85 }), roundTrees.length]} castShadow />

      <instancedMesh ref={bushRef} args={[bushGeo, mat(C.broadleaf2, { roughness: 0.88 }), bushes.length]} />
      <instancedMesh ref={flowerRef} args={[boxGeo1, mat('#FFFFFF', { roughness: 0.7 }), flowers.length]} />

      <instancedMesh ref={benchSeatRef} args={[boxGeo1, mat('#C4976E', { roughness: 0.8 }), benches.length]} />
      <instancedMesh ref={benchBackRef} args={[boxGeo1, mat('#B5865D', { roughness: 0.8 }), benches.length]} />

      <instancedMesh ref={poleRef} args={[poleGeo, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh ref={armRef} args={[boxGeo1, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh
        ref={bulbRef}
        args={[
          bulbGeo,
          mat('#FFF0B8', {
            emissive: '#FFD97A',
            emissiveIntensity: isEvening ? 1.25 : 0.45,
          }),
          lamps.length,
        ]}
      />
    </group>
  )
}

// ── 360° Architectural MinimalistBuilding ──────────────────────────────────────
// Batch all four facades across the city into two draw calls.
function CityWindows({ isEvening }: { isEvening: boolean }) {
  const frames = useRef<THREE.InstancedMesh>(null)
  const panes = useRef<THREE.InstancedMesh>(null)
  const count = PROCEDURAL_BUILDINGS.reduce((sum, b) =>
    sum + 8 * (b.floors - Number(b.hasStorefront)), 0)
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    let i = 0
    for (const b of PROCEDURAL_BUILDINGS) {
      for (let floor = Number(b.hasStorefront); floor < b.floors; floor++) {
        for (let face = 0; face < 4; face++) {
          const angle = b.rotation + face * Math.PI / 2
          const width = face % 2 ? b.d : b.w
          const depth = face % 2 ? b.w : b.d
          for (const offset of [-width / 4, width / 4]) {
            dummy.position.set(b.x, 1.5 + floor * 2.8, b.z)
            dummy.rotation.set(0, angle, 0)
            dummy.translateX(offset)
            dummy.translateZ(depth / 2 + 0.015)
            dummy.scale.set(1.06, 1.25, 0.05)
            dummy.updateMatrix()
            frames.current!.setMatrixAt(i, dummy.matrix)
            dummy.translateZ(0.025)
            dummy.scale.set(0.88, 1.06, 0.04)
            dummy.updateMatrix()
            panes.current!.setMatrixAt(i++, dummy.matrix)
          }
        }
      }
    }
    for (const mesh of [frames.current!, panes.current!]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [])
  const glass = isEvening
    ? mat('#FBE29A', { emissive: '#F6C968', emissiveIntensity: 0.55, roughness: 0.25 })
    : mat(C.cyan, { roughness: 0.08, metalness: 0.12 })
  return (
    <>
      <instancedMesh ref={frames} args={[boxGeo1, mat(C.lightGray), count]} />
      <instancedMesh ref={panes} args={[boxGeo1, undefined, count]} material={glass} />
    </>
  )
}

function MinimalistBuilding({
  x,
  z,
  w,
  d,
  floors,
  bodyColor = C.white,
  accentColor = C.mint,
  roofColor = C.coral,
  roofStyle = 'flat',
  hasStorefront = false,
  hasBalcony = false,
  rotation = 0,
  isEvening = false,
}: Omit<BuildingSpec, 'id' | 'district'> & { isEvening: boolean }) {
  const h = floors * 2.8

  const bodyMat = mat(bodyColor, { roughness: 0.58 })
  const grayMat = mat(C.lightGray, { roughness: 0.65 })
  const stoneMat = mat(C.stone, { roughness: 0.72 })
  const roofMat = mat(roofColor, { roughness: 0.68 })
  const accentMat = mat(accentColor, { roughness: 0.68 })
  const glassMat = isEvening
    ? mat('#FBE29A', { emissive: '#F6C968', emissiveIntensity: 0.55, roughness: 0.25 })
    : mat(C.cyan, { roughness: 0.08, metalness: 0.12 })


  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      {/* Main tower/house body */}
      <mesh position={[0, h / 2, 0]} scale={[w, h, d]} geometry={boxGeo1} material={bodyMat} castShadow receiveShadow />

      {/* Ground plinth */}
      <mesh position={[0, 0.14, 0]} scale={[w + 0.14, 0.28, d + 0.14]} geometry={boxGeo1} material={stoneMat} />

      {/* Floor divider cornice bands */}
      {floors >= 2 &&
        Array.from({ length: floors - 1 }, (_, i) => (
          <mesh
            key={`band-${i}`}
            position={[0, (i + 1) * 2.8, 0]}
            scale={[w + 0.08, 0.1, d + 0.08]}
            geometry={boxGeo1}
            material={grayMat}
          />
        ))}

      {/* Colored fascia band near top */}
      <mesh position={[0, h - 0.35, 0]} scale={[w + 0.06, 0.22, d + 0.06]} geometry={boxGeo1} material={accentMat} />

      {/* Roof Variations */}
      {roofStyle === 'gabled' && (
        <group>
          <mesh position={[0, h + 0.12, 0]} scale={[w + 0.36, 0.2, d + 0.36]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh
            position={[0, h + 0.9, 0]}
            rotation={[0, Math.PI / 4, 0]}
            scale={[w * 0.96, 1.45, d * 0.96]}
            geometry={pitchedRoofGeo}
            material={roofMat}
            castShadow
          />
          {/* Cute chimney */}
          <mesh position={[w * 0.24, h + 1.15, -d * 0.18]} scale={[0.38, 0.9, 0.38]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'setback' && (
        <group>
          <mesh position={[0, h + 0.15, 0]} scale={[w + 0.28, 0.28, d + 0.28]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[0, h + 1.1, 0]} scale={[w * 0.66, 1.65, d * 0.66]} geometry={boxGeo1} material={bodyMat} castShadow />
          <mesh position={[0, h + 1.98, 0]} scale={[w * 0.72, 0.2, d * 0.72]} geometry={boxGeo1} material={accentMat} />
          <mesh position={[0, h + 2.6, 0]} scale={[0.08, 1.1, 0.08]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'terrace' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.26, 0.24, d + 0.26]} geometry={boxGeo1} material={grayMat} castShadow />
          {/* Rooftop green garden patch + AC unit */}
          <mesh position={[-w * 0.15, h + 0.3, 0]} scale={[w * 0.45, 0.12, d * 0.5]} geometry={boxGeo1} material={mat(C.grass)} />
          <mesh position={[w * 0.22, h + 0.44, d * 0.15]} scale={[0.7, 0.4, 0.55]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'parapet' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.26, 0.26, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.45, d / 2 + 0.05]} scale={[w + 0.26, 0.44, 0.16]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.45, -(d / 2 + 0.05)]} scale={[w + 0.26, 0.44, 0.16]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[w / 2 + 0.05, h + 0.45, 0]} scale={[0.16, 0.44, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[-(w / 2 + 0.05), h + 0.45, 0]} scale={[0.16, 0.44, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.42, 0]} scale={[w * 0.36, 0.36, d * 0.36]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'flat' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.28, 0.26, d + 0.28]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[w * 0.18, h + 0.4, -d * 0.15]} scale={[0.75, 0.35, 0.6]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {/* Storefront / Ground Floor Entrance */}
      {hasStorefront ? (
        <group>
          <mesh position={[0, 1.05, d / 2 + 0.025]} scale={[w * 0.74, 1.7, 0.07]} geometry={boxGeo1} material={glassMat} />
          {/* Protruding pastel shop awning */}
          <mesh position={[0, 2.15, d / 2 + 0.35]} rotation={[0.25, 0, 0]} scale={[w * 0.84, 0.14, 0.75]} geometry={boxGeo1} material={accentMat} castShadow />
        </group>
      ) : (
        <group>
          {/* Neat residential front door + canopy */}
          <mesh position={[0, 0.95, d / 2 + 0.02]} scale={[0.85, 1.6, 0.06]} geometry={boxGeo1} material={accentMat} />
          <mesh position={[0, 1.9, d / 2 + 0.25]} scale={[1.2, 0.12, 0.5]} geometry={boxGeo1} material={grayMat} />
        </group>
      )}

      {/* Balcony with railing */}
      {hasBalcony && floors > 1 && (
        <group position={[0, 2.88, d / 2 + 0.38]}>
          <mesh scale={[w * 0.6, 0.12, 0.76]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[0, 0.24, 0.34]} scale={[w * 0.6, 0.36, 0.06]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}
    </group>
  )
}

// ── Upgraded Landmark Buildings ───────────────────────────────────────────────
function HospitalBuilding() {
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[9.0, 0.16, 8.2]} />
        <meshStandardMaterial color="#E5E8E7" roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 7, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 7.18, 0]}>
        <boxGeometry args={[8.5, 0.38, 7.1]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 5.5, 0]}>
        <boxGeometry args={[8.26, 0.34, 6.86]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      {/* Red cross front + sides */}
      {[
        [0, 4.4, 3.45, 0],
        [4.15, 4.4, 0, Math.PI / 2],
      ].map(([cx, cy, cz, ry], i) => (
        <group key={i} position={[cx, cy, cz]} rotation={[0, ry, 0]}>
          <mesh>
            <boxGeometry args={[1.15, 0.34, 0.1]} />
            <meshStandardMaterial color="#E54D45" emissive="#E54D45" emissiveIntensity={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.34, 1.15, 0.1]} />
            <meshStandardMaterial color="#E54D45" emissive="#E54D45" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
      {/* Covered ER Entrance Canopy */}
      <mesh position={[0, 2.25, 3.9]} castShadow>
        <boxGeometry args={[3.2, 0.22, 1.4]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 1.15, 3.45]}>
        <boxGeometry args={[2.4, 2.2, 0.1]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Windows on front & back */}
      {[-2.8, -1.0, 1.0, 2.8].map((wx, i) =>
        [2.0, 4.2].map((wy, f) => (
          <React.Fragment key={`hw-${i}-${f}`}>
            <mesh position={[wx, wy, 3.43]}>
              <boxGeometry args={[0.8, 0.95, 0.06]} />
              <meshStandardMaterial color={C.cyan} roughness={0.1} />
            </mesh>
            <mesh position={[wx, wy, -3.43]}>
              <boxGeometry args={[0.8, 0.95, 0.06]} />
              <meshStandardMaterial color={C.cyan} roughness={0.1} />
            </mesh>
          </React.Fragment>
        ))
      )}
      {/* Rooftop Helipad with H */}
      <mesh position={[0, 7.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.1, 20]} />
        <meshStandardMaterial color="#7C878E" roughness={0.8} />
      </mesh>
      <mesh position={[0, 7.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.75, 2.05, 20]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      <mesh position={[-0.45, 7.45, 0]}>
        <boxGeometry args={[0.2, 0.04, 1.3]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0.45, 7.45, 0]}>
        <boxGeometry args={[0.2, 0.04, 1.3]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 7.45, 0]}>
        <boxGeometry args={[1.0, 0.04, 0.22]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
    </group>
  )
}

function MuseumBuilding() {
  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.28, 8.6]} />
        <meshStandardMaterial color="#D9DFDD" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.1, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[8.6, 7.8, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      {/* Classical Columns */}
      {[-3.1, -1.55, 0, 1.55, 3.1].map((cx, i) => (
        <mesh key={i} position={[cx, 2.7, 3.5]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 5.2, 10]} />
          <meshStandardMaterial color="#EEF1EF" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 8.25, -0.2]}>
        <boxGeometry args={[9.0, 0.5, 7.4]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      {/* Central copper-teal museum dome */}
      <mesh position={[0, 8.5, -0.2]} castShadow>
        <sphereGeometry args={[2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#75B5A7" roughness={0.4} metalness={0.15} />
      </mesh>
      <mesh position={[0, 7.45, 3.24]}>
        <boxGeometry args={[6.8, 0.35, 0.08]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      {/* Entrance portal */}
      <mesh position={[0, 1.5, 3.22]}>
        <boxGeometry args={[2.4, 2.8, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
    </group>
  )
}

function MallBuilding() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[9.0, 0.12, 8.2]} />
        <meshStandardMaterial color="#E4E7E6" />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 6, 7.0]} />
        <meshStandardMaterial color={C.white} roughness={0.56} />
      </mesh>
      {/* Pastel storefront gallery */}
      <mesh position={[0, 1.5, 3.52]}>
        <boxGeometry args={[8.2, 2.5, 0.1]} />
        <meshStandardMaterial color="#FCE4D6" />
      </mesh>
      {[-2.8, -0.9, 0.9, 2.8].map((gx, i) => (
        <React.Fragment key={i}>
          <mesh position={[gx, 1.4, 3.58]}>
            <boxGeometry args={[1.4, 2.0, 0.06]} />
            <meshStandardMaterial color={C.cyan} roughness={0.1} />
          </mesh>
          <mesh position={[gx, 2.6, 3.8]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[1.6, 0.12, 0.65]} />
            <meshStandardMaterial color={i % 2 === 0 ? C.coral : C.yellow} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[0, 5.2, 3.53]}>
        <boxGeometry args={[6.4, 0.72, 0.12]} />
        <meshStandardMaterial color={C.coral} />
      </mesh>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[8.5, 0.4, 7.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      {/* Glass skylight atrium */}
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[4.8, 0.5, 3.6]} />
        <meshStandardMaterial color={C.cyan} roughness={0.1} />
      </mesh>
    </group>
  )
}

function StadiumBuilding() {
  return (
    <group>
      {/* Outer bowl */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.4, 4.9, 3.1, 18]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 0.35, 18]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.15, 0.44, 6, 20]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      {/* Visible lush soccer pitch inside */}
      <mesh position={[0, 3.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.7, 20]} />
        <meshStandardMaterial color="#7BC48A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.88, 18]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {/* 4 Floodlight towers */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <group key={i} position={[Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3]}>
            <mesh position={[0, 2.7, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 5.4, 6]} />
              <meshStandardMaterial color={C.stone} />
            </mesh>
            <mesh position={[0, 5.4, 0]}>
              <boxGeometry args={[0.65, 0.3, 0.25]} />
              <meshStandardMaterial color="#FFF6C9" emissive="#FFE38A" emissiveIntensity={0.65} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function PoliceBuilding() {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 5, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.1, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.8, 0]}>
        <boxGeometry args={[6.86, 0.32, 5.06]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 2.8, 2.56]}>
        <boxGeometry args={[3.2, 0.58, 0.08]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2.1, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Police roof beacon */}
      <mesh position={[-0.35, 5.55, 1.8]}>
        <boxGeometry args={[0.6, 0.26, 0.3]} />
        <meshStandardMaterial color="#4B9CE2" emissive="#4B9CE2" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.35, 5.55, 1.8]}>
        <boxGeometry args={[0.6, 0.26, 0.3]} />
        <meshStandardMaterial color="#E8655E" emissive="#E8655E" emissiveIntensity={0.5} />
      </mesh>
    </group>
  )
}

function PostBuilding() {
  return (
    <group>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 4, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <boxGeometry args={[6.3, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[6.06, 0.3, 5.06]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      <mesh position={[0, 2.4, 2.56]}>
        <boxGeometry args={[2.6, 0.52, 0.08]} />
        <meshStandardMaterial color="#F4A869" />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2, 2.4, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Cute mailbox */}
      <mesh position={[2.2, 0.55, 2.9]} castShadow>
        <boxGeometry args={[0.42, 1.1, 0.42]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
    </group>
  )
}

function CityHallBuilding() {
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[8.4, 0.16, 8.2]} />
        <meshStandardMaterial color="#E4E7E6" />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 6.4, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.56} />
      </mesh>
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[7.4, 0.4, 7.2]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      {/* Clock tower spire */}
      <mesh position={[0, 7.6, 0]} castShadow>
        <boxGeometry args={[2.2, 1.8, 2.2]} />
        <meshStandardMaterial color={C.white} />
      </mesh>
      <mesh position={[0, 8.8, 0]} castShadow>
        <coneGeometry args={[1.65, 1.3, 4]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.06, 0.35, 6.86]} />
        <meshStandardMaterial color={C.mint} />
      </mesh>
      <mesh position={[0, 1.3, 3.44]}>
        <boxGeometry args={[2.2, 2.6, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Side & front tall windows */}
      {[-2.2, 2.2].map((wx, i) =>
        [2.1, 4.2].map((wy, f) => (
          <React.Fragment key={`ch-${i}-${f}`}>
            <mesh position={[wx, wy, 3.43]}>
              <boxGeometry args={[0.85, 1.1, 0.06]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
            <mesh position={[3.53, wy, wx]}>
              <boxGeometry args={[0.06, 1.1, 0.85]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
            <mesh position={[-3.53, wy, wx]}>
              <boxGeometry args={[0.06, 1.1, 0.85]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
          </React.Fragment>
        ))
      )}
    </group>
  )
}

function Fountain({ x, z }: { x: number; z: number }) {
  return (
    <group scale={0.58} position={[x, 0, z]}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.4, 3.5, 0.08, 16]} />
        <meshStandardMaterial color="#E5E8E7" />
      </mesh>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[2.1, 2.3, 0.42, 14]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[1.82, 1.82, 0.08, 14]} />
        <meshStandardMaterial color={C.water} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 1.2, 8]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <cylinderGeometry args={[0.62, 0.68, 0.3, 10]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
    </group>
  )
}

function ParkPond({ x, z }: { x: number; z: number }) {
  return (
    <group scale={0.58} position={[x, 0, z]}>
      {/* Pond water */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.6, 3.8, 0.08, 16]} />
        <meshStandardMaterial color={C.water} roughness={0.18} />
      </mesh>
      {/* Stone rim */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.5, 3.9, 16]} />
        <meshStandardMaterial color={C.stone} />
      </mesh>
      {/* Wooden footbridge */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[6.4, 0.14, 1.2]} />
        <meshStandardMaterial color="#C89B70" roughness={0.8} />
      </mesh>
    </group>
  )
}

function ParkGazebo({ x, z }: { x: number; z: number }) {
  return (
    <group scale={0.58} position={[x, 0, z]}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[2.3, 2.5, 0.24, 8]} />
        <meshStandardMaterial color="#E5E8E7" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 1.8, 1.35, Math.sin(a) * 1.8]} castShadow>
            <cylinderGeometry args={[0.08, 0.09, 2.3, 6]} />
            <meshStandardMaterial color="#FAFBF9" />
          </mesh>
        )
      })}
      <mesh position={[0, 2.95, 0]} castShadow>
        <coneGeometry args={[2.7, 1.3, 6]} />
        <meshStandardMaterial color="#E88C87" roughness={0.7} />
      </mesh>
    </group>
  )
}

// ── Outer scenic valley hills strictly outside the square city boundary ────────
function OuterHills() {
  const hills = useMemo(() => {
    const list: { x: number; z: number; rx: number; ry: number; rz: number; color: string }[] = []
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      const ux = Math.cos(a)
      const uz = Math.sin(a)
      const rx = 18 + (i % 4) * 5
      const rz = 16 + ((i + 1) % 3) * 5
      // Square boundary radius at angle `a` + safety margin + hill semi-axis
      const squareEdge = WORLD_HALF / Math.max(Math.abs(ux), Math.abs(uz))
      const dist = squareEdge + 24 + Math.max(rx, rz) + (i % 3) * 10
      list.push({
        x: ux * dist,
        z: uz * dist,
        rx,
        ry: 9 + (i % 3) * 5.5,
        rz,
        color: i % 2 === 0 ? C.hill1 : C.hill2,
      })
    }
    return list
  }, [])

  return (
    <group>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -1.2, h.z]} scale={[h.rx, h.ry, h.rz]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={h.color} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function InstancedBlockPads() {
  const { greenBlocks, parkBlocks, urbanBlocks } = useMemo(() => {
    const green: { x: number; z: number }[] = []
    const park: { x: number; z: number }[] = []
    const urban: { x: number; z: number }[] = []
    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        // Skip pads whose centers fall inside a curved road or roundabout ring
        if ([-2.6, 0, 2.6].some(x => [-2.6, 0, 2.6].some(z =>
          distToRoadNetwork(bx + x, bz + z) < ROAD_HALF_WIDTH))) continue
        let nearRb = false
        for (const rb of ROUNDABOUTS) {
          if (Math.hypot(bx - rb.x, bz - rb.z) < rb.outerRadius + 2.4) {
            nearRb = true
            break
          }
        }
        if (nearRb) continue

        const d = getDistrictAt(bx, bz)
        if (d.id === 'park') {
          park.push({ x: bx, z: bz })
        } else if (d.id === 'center' || d.id === 'commercial' || d.id === 'gas_station') {
          urban.push({ x: bx, z: bz })
        } else {
          green.push({ x: bx, z: bz })
        }
      }
    }
    return { greenBlocks: green, parkBlocks: park, urbanBlocks: urban }
  }, [])

  const greenRef = useRef<THREE.InstancedMesh>(null)
  const parkRef = useRef<THREE.InstancedMesh>(null)
  const urbanRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    greenBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.028, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(5.1, 0.056, 5.1)
      dummy.updateMatrix()
      greenRef.current?.setMatrixAt(i, dummy.matrix)
    })
    parkBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.03, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(5.2, 0.06, 5.2)
      dummy.updateMatrix()
      parkRef.current?.setMatrixAt(i, dummy.matrix)
    })
    urbanBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.028, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(5.1, 0.056, 5.1)
      dummy.updateMatrix()
      urbanRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (greenRef.current) greenRef.current.instanceMatrix.needsUpdate = true
    if (parkRef.current) parkRef.current.instanceMatrix.needsUpdate = true
    if (urbanRef.current) urbanRef.current.instanceMatrix.needsUpdate = true
  }, [greenBlocks, parkBlocks, urbanBlocks])

  return (
    <group>
      <instancedMesh ref={greenRef} args={[boxGeo1, mat(C.grass, { roughness: 0.92 }), greenBlocks.length]} receiveShadow />
      <instancedMesh ref={parkRef} args={[boxGeo1, mat(C.parkGrass, { roughness: 0.92 }), parkBlocks.length]} receiveShadow />
      <instancedMesh ref={urbanRef} args={[boxGeo1, mat(C.urbanPlaza, { roughness: 0.86 }), urbanBlocks.length]} receiveShadow />
    </group>
  )
}

// ── Main CityGround ───────────────────────────────────────────────────────────
export default function CityGround() {
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay)
  const isEvening = timeOfDay === 'night' || timeOfDay === 'sunset'
  const groundSize = WORLD_HALF * 2 + 220

  return (
    <group>
      {/* Lush valley ground base */}
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[groundSize, 0.24, groundSize]} />
        <meshStandardMaterial color={C.ground} roughness={0.94} />
      </mesh>

      {/* Outer rolling green hills */}
      <OuterHills />

      {/* Instanced straight roads, sidewalks, dashes, intersections */}
      <InstancedRoads />

      {/* Curved roads, S-curves, U-turns & roundabouts */}
      <CurvedRoadsMesh />
      <RoundaboutsMesh />

      {/* Instanced district block pads */}
      <InstancedBlockPads />

      {/* Landmarks */}
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[-63, 0, -63]}>
        <HospitalBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[63, 0, -63]}>
        <MuseumBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[-49, 0, 35]}>
        <MallBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[63, 0, 63]}>
        <StadiumBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[-21, 0, 7]}>
        <PoliceBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[7, 0, 21]}>
        <PostBuilding />
      </group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[7, 0, -7]}>
        <CityHallBuilding />
      </group>

      {/* Park & Plaza Features (clear of roundabouts) */}
      <Fountain x={-21} z={-7} />
      <ParkPond x={7} z={-49} />
      <ParkGazebo x={-7} z={-63} />

      {/* Procedural 360° District Buildings */}
      <CityWindows isEvening={isEvening} />
      {PROCEDURAL_BUILDINGS.map((b) => (
        <MinimalistBuilding
          key={b.id}
          x={b.x}
          z={b.z}
          w={b.w}
          d={b.d}
          floors={b.floors}
          bodyColor={b.bodyColor}
          accentColor={b.accentColor}
          roofColor={b.roofColor}
          roofStyle={b.roofStyle}
          hasStorefront={b.hasStorefront}
          hasBalcony={b.hasBalcony}
          rotation={b.rotation}
          isEvening={isEvening}
        />
      ))}

      {/* Instanced Trees, Shrubs, Flowers, Benches & Street Lamps */}
      <InstancedProps isEvening={isEvening} />
    </group>
  )
}
