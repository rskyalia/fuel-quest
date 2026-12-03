import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { ROAD_LINES, ROAD_HALF_WIDTH, findPath, getNearestNodeId } from '../../systems/roadNetwork'
import { carPositionRef } from '../vehicle/PlayerCar'

// ── Arrow shape (flat chevron on road surface) ────────────────────────────────
const ARROW_W  = 1.2
const ARROW_H  = 1.8
const ARROW_Y  = 0.055  // just above road surface

function createArrowShape(): THREE.Shape {
  const s = new THREE.Shape()
  const hw = ARROW_W / 2
  const hh = ARROW_H / 2
  // Chevron pointing +Z (forward)
  s.moveTo(0, hh)                    // tip
  s.lineTo(hw, 0)                    // right shoulder
  s.lineTo(hw * 0.5, 0)              // right notch
  s.lineTo(hw * 0.5, -hh)            // right tail
  s.lineTo(-hw * 0.5, -hh)           // left tail
  s.lineTo(-hw * 0.5, 0)             // left notch
  s.lineTo(-hw, 0)                   // left shoulder
  s.closePath()
  return s
}

const arrowShape   = createArrowShape()
const arrowGeo     = new THREE.ShapeGeometry(arrowShape)
const arrowGeoFlat = (() => {
  // Rotate shape geometry to lie flat (XZ plane)
  const geo = arrowGeo.clone()
  geo.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
  return geo
})()

// Material — bright coral arrows
const arrowMat = new THREE.MeshBasicMaterial({
  color: '#E88C87',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
})

// Ghost material — lighter arrows further along path
const arrowMatGhost = new THREE.MeshBasicMaterial({
  color: '#F6D982',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
})

interface ArrowPatchProps {
  x: number
  z: number
  angle: number      // rotation around Y
  ghost?: boolean
  pulse?: boolean
}

function ArrowPatch({ x, z, angle, ghost = false, pulse = false }: ArrowPatchProps) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!meshRef.current || !pulse) return
    const t = clock.getElapsedTime()
    meshRef.current.material = (ghost ? arrowMatGhost : arrowMat).clone()
    ;(meshRef.current.material as THREE.MeshBasicMaterial).opacity =
      ghost
        ? 0.3 + Math.sin(t * 2.5) * 0.2
        : 0.65 + Math.sin(t * 2.5) * 0.2
  })

  return (
    <mesh
      ref={meshRef}
      geometry={arrowGeoFlat}
      material={ghost ? arrowMatGhost : arrowMat}
      position={[x, ARROW_Y, z]}
      rotation={[0, angle, 0]}
    />
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function NavigationArrows() {
  const missions  = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  const activeMission = missions.find((m) => m.active && !m.completed)
  const destination   = activeMission
    ? DESTINATIONS.find((d) => d.id === activeMission.destinationId)
    : null

  // Recalculate path whenever mission changes
  const arrows = useMemo(() => {
    if (!destination) return []

    const carPos   = carPositionRef.current
    const startId  = getNearestNodeId(carPos)
    const goalId   = getNearestNodeId(destination.position)
    const path     = findPath(startId, goalId)

    if (path.length < 2) return []

    const result: { x: number; z: number; angle: number; ghost: boolean; idx: number }[] = []

    // Place arrows every STEP units along each road segment
    const STEP = 5.5
    for (let i = 0; i < path.length - 1; i++) {
      const from  = path[i]
      const to    = path[i + 1]
      const dx    = to.x - from.x
      const dz    = to.z - from.z
      const len   = Math.sqrt(dx * dx + dz * dz)
      const angle = Math.atan2(dx, dz)  // atan2(x,z) → rotation around Y

      const count = Math.max(1, Math.floor(len / STEP))
      for (let j = 0; j < count; j++) {
        const t  = (j + 0.5) / count
        const x  = from.x + dx * t
        const z  = from.z + dz * t

        // Offset arrows slightly off center so they're on the right lane
        const perpX = -dz / len * 0.7
        const perpZ =  dx / len * 0.7

        result.push({
          x:     x + perpX,
          z:     z + perpZ,
          angle,
          ghost: i > 1,  // first two segments bright, rest ghost
          idx:   result.length,
        })
      }
    }

    return result
  }, [activeMission?.destinationId])

  if (!activeMission || !destination || gameState === 'MAIN_MENU' || gameState === 'QUIZ') {
    return null
  }

  return (
    <group>
      {arrows.map(({ x, z, angle, ghost, idx }) => (
        <ArrowPatch
          key={idx}
          x={x}
          z={z}
          angle={angle}
          ghost={ghost}
          pulse={!ghost}
        />
      ))}
    </group>
  )
}
