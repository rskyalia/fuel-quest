import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { carPositionRef } from '../../systems/vehicleState'

/**
 * Minimalist, compact floating compass chevron hovering gently above the car roof
 * so young players keep clear sight of their car and the road ahead.
 */
export default function DirectionArrow() {
  const groupRef = useRef<THREE.Group>(null)
  const arrowRef = useRef<THREE.Mesh>(null)
  const currentYawRef = useRef(0)

  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  // Compact rounded chevron pointer (~0.75 units long)
  const arrowGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0.42)
    shape.lineTo(-0.32, -0.18)
    shape.lineTo(-0.1, -0.06)
    shape.lineTo(-0.1, -0.34)
    shape.lineTo(0.1, -0.34)
    shape.lineTo(0.1, -0.06)
    shape.lineTo(0.32, -0.18)
    shape.closePath()

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
    geo.center()
    return geo
  }, [])

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E88C87',
        emissive: '#E88C87',
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.92,
      }),
    []
  )

  useEffect(() => {
    return () => {
      arrowGeometry.dispose()
      material.dispose()
    }
  }, [arrowGeometry, material])

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current || !arrowRef.current) return

    const activeMission = missions.find((m) => m.active && !m.completed)
    const visible =
      Boolean(activeMission) &&
      gameState !== 'MAIN_MENU' &&
      gameState !== 'QUIZ' &&
      gameState !== 'MISSION_COMPLETE'

    groupRef.current.visible = visible
    if (!visible || !activeMission) return

    const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
    if (!dest) return

    const dt = Math.min(rawDelta, 0.05)
    const car = carPositionRef.current

    // Sit neatly just above the car roof without obstructing the road ahead
    groupRef.current.position.set(car.x, car.y + 2.35, car.z)

    const dx = dest.position.x - car.x
    const dz = dest.position.z - car.z
    const targetYaw = Math.atan2(dx, dz)

    // Smooth shortest-angle rotation
    const diff = Math.atan2(
      Math.sin(targetYaw - currentYawRef.current),
      Math.cos(targetYaw - currentYawRef.current)
    )
    currentYawRef.current += diff * (1 - Math.exp(-10 * dt))
    groupRef.current.rotation.y = currentYawRef.current

    // Gentle subtle hover
    arrowRef.current.position.y = Math.sin(clock.getElapsedTime() * 2.4) * 0.06
  })

  return (
    <group ref={groupRef}>
      <mesh
        ref={arrowRef}
        geometry={arrowGeometry}
        material={material}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </group>
  )
}
