import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { findPath, getNearestNodeId } from '../../systems/roadNetwork'
import { carPositionRef } from '../../systems/vehicleState'

export default function NavigationArrows() {
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  const [playerNodeId, setPlayerNodeId] = useState<string>(() =>
    getNearestNodeId(carPositionRef.current)
  )
  const nodeCheckAcc = useRef(0)
  const pathLineRef = useRef<THREE.Line>(null)
  const glowLineRef = useRef<THREE.Line>(null)
  const clockRef = useRef(0)

  const activeMission = missions.find((m) => m.active && !m.completed)
  const destination = activeMission
    ? DESTINATIONS.find((d) => d.id === activeMission.destinationId) ?? null
    : null

  // Re-evaluate nearest road node every 0.35s
  useFrame((_, delta) => {
    nodeCheckAcc.current += delta
    clockRef.current += delta

    if (nodeCheckAcc.current >= 0.35) {
      nodeCheckAcc.current = 0
      const nearest = getNearestNodeId(carPositionRef.current)
      if (nearest !== playerNodeId) {
        setPlayerNodeId(nearest)
      }
    }

    // Animated glow pulsing effect
    if (pathLineRef.current) {
      const material = pathLineRef.current.material as THREE.LineBasicMaterial
      const pulse = 0.85 + Math.sin(clockRef.current * 3) * 0.15
      material.opacity = pulse
    }

    // Outer glow pulsing (slower)
    if (glowLineRef.current) {
      const material = glowLineRef.current.material as THREE.LineBasicMaterial
      const pulse = 0.4 + Math.sin(clockRef.current * 2) * 0.2
      material.opacity = pulse
    }
  })

  const pathPoints = useMemo(() => {
    if (!destination) return []
    const goalId = getNearestNodeId(destination.position)
    const path = findPath(playerNodeId, goalId)
    if (path.length < 2) return []

    // Create smooth path points along the road with slight offset
    const points: THREE.Vector3[] = []
    
    for (let i = 0; i < path.length; i++) {
      const point = path[i]
      
      // Add offset to the side of the road for visibility
      let offsetX = 0
      let offsetZ = 0
      
      if (i < path.length - 1) {
        const next = path[i + 1]
        const dx = next.x - point.x
        const dz = next.z - point.z
        const len = Math.hypot(dx, dz) || 1
        
        // Perpendicular offset (to the right of travel direction)
        offsetX = (-dz / len) * 0.6
        offsetZ = (dx / len) * 0.6
      }
      
      points.push(new THREE.Vector3(
        point.x + offsetX,
        0.08, // slightly above ground
        point.z + offsetZ
      ))
    }

    return points
  }, [destination, playerNodeId])

  useEffect(() => {
    if (pathLineRef.current && pathPoints.length >= 2) {
      const geometry = new THREE.BufferGeometry().setFromPoints(pathPoints)
      pathLineRef.current.geometry.dispose()
      pathLineRef.current.geometry = geometry
    }

    if (glowLineRef.current && pathPoints.length >= 2) {
      const geometry = new THREE.BufferGeometry().setFromPoints(pathPoints)
      glowLineRef.current.geometry.dispose()
      glowLineRef.current.geometry = geometry
    }
  }, [pathPoints])

  if (!activeMission || !destination || gameState === 'MAIN_MENU' || gameState === 'QUIZ') {
    return null
  }

  if (pathPoints.length < 2) return null

  return (
    <group>
      {/* Outer glow line (wider, more transparent) */}
      <primitive object={new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pathPoints),
        new THREE.LineBasicMaterial({
          color: '#FF6B9D',
          linewidth: 12,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )} ref={glowLineRef} />

      {/* Main path line (bright pink, glowing) */}
      <primitive object={new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pathPoints),
        new THREE.LineBasicMaterial({
          color: '#FF6B9D',
          linewidth: 6,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )} ref={pathLineRef} />
    </group>
  )
}
