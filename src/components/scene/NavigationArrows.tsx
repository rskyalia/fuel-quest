import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { findPath, getNearestNodeId } from '../../systems/roadNetwork'
import { carPositionRef } from '../../systems/vehicleState'

const ARROW_W = 1.15
const ARROW_H = 1.65
const ARROW_Y = 0.06
const MAX_ARROWS = 180

const arrowGeoFlat = (() => {
  const s = new THREE.Shape()
  const hw = ARROW_W / 2
  const hh = ARROW_H / 2
  s.moveTo(0, hh)
  s.lineTo(hw, 0)
  s.lineTo(hw * 0.45, 0)
  s.lineTo(hw * 0.45, -hh)
  s.lineTo(-hw * 0.45, -hh)
  s.lineTo(-hw * 0.45, 0)
  s.lineTo(-hw, 0)
  s.closePath()
  const geo = new THREE.ShapeGeometry(s)
  geo.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
  return geo
})()

const nearMat = new THREE.MeshBasicMaterial({
  color: '#E88C87',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
})

const farMat = new THREE.MeshBasicMaterial({
  color: '#F6D982',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
})

export default function NavigationArrows() {
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  const [playerNodeId, setPlayerNodeId] = useState<string>(() =>
    getNearestNodeId(carPositionRef.current)
  )
  const nodeCheckAcc = useRef(0)

  const activeMission = missions.find((m) => m.active && !m.completed)
  const destination = activeMission
    ? DESTINATIONS.find((d) => d.id === activeMission.destinationId) ?? null
    : null

  const nearMeshRef = useRef<THREE.InstancedMesh>(null)
  const farMeshRef = useRef<THREE.InstancedMesh>(null)

  // Re-evaluate nearest road node every 0.35s so arrows always guide from current location
  useFrame(({ clock }, delta) => {
    nodeCheckAcc.current += delta
    if (nodeCheckAcc.current >= 0.35) {
      nodeCheckAcc.current = 0
      const nearest = getNearestNodeId(carPositionRef.current)
      if (nearest !== playerNodeId) {
        setPlayerNodeId(nearest)
      }
    }
    // Gentle pulse on shared material without cloning per-frame
    nearMat.opacity = 0.65 + Math.sin(clock.getElapsedTime() * 3) * 0.2
  })

  const { nearArrows, farArrows } = useMemo(() => {
    if (!destination) return { nearArrows: [], farArrows: [] }
    const goalId = getNearestNodeId(destination.position)
    const path = findPath(playerNodeId, goalId)
    if (path.length < 2) return { nearArrows: [], farArrows: [] }

    const near: { x: number; z: number; angle: number }[] = []
    const far: { x: number; z: number; angle: number }[] = []
    const STEP = 5.5

    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i]
      const to = path[i + 1]
      const dx = to.x - from.x
      const dz = to.z - from.z
      const len = Math.hypot(dx, dz) || 1
      const angle = Math.atan2(dx, dz)
      const count = Math.max(1, Math.floor(len / STEP))

      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count
        const x = from.x + dx * t
        const z = from.z + dz * t
        const perpX = (-dz / len) * 0.65
        const perpZ = (dx / len) * 0.65
        const entry = { x: x + perpX, z: z + perpZ, angle }
        if (i <= 1) {
          if (near.length < MAX_ARROWS) near.push(entry)
        } else if (far.length < MAX_ARROWS) {
          far.push(entry)
        }
      }
    }
    return { nearArrows: near, farArrows: far }
  }, [destination, playerNodeId])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    if (nearMeshRef.current) {
      nearArrows.forEach((a, i) => {
        dummy.position.set(a.x, ARROW_Y, a.z)
        dummy.rotation.set(0, a.angle, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        nearMeshRef.current!.setMatrixAt(i, dummy.matrix)
      })
      nearMeshRef.current.count = nearArrows.length
      nearMeshRef.current.instanceMatrix.needsUpdate = true
    }
    if (farMeshRef.current) {
      farArrows.forEach((a, i) => {
        dummy.position.set(a.x, ARROW_Y, a.z)
        dummy.rotation.set(0, a.angle, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        farMeshRef.current!.setMatrixAt(i, dummy.matrix)
      })
      farMeshRef.current.count = farArrows.length
      farMeshRef.current.instanceMatrix.needsUpdate = true
    }
  }, [nearArrows, farArrows])

  if (!activeMission || !destination || gameState === 'MAIN_MENU' || gameState === 'QUIZ') {
    return null
  }

  return (
    <group>
      <instancedMesh ref={nearMeshRef} args={[arrowGeoFlat, nearMat, MAX_ARROWS]} frustumCulled={false} />
      <instancedMesh ref={farMeshRef} args={[arrowGeoFlat, farMat, MAX_ARROWS]} frustumCulled={false} />
    </group>
  )
}
