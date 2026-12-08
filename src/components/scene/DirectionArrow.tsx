import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { carPositionRef, carRotationRef } from '../../systems/vehicleState'
import * as THREE from 'three'

export default function DirectionArrow() {
  const groupRef = useRef<THREE.Group>(null)
  const arrowRef = useRef<THREE.Mesh>(null)
  const missions = useGameStore((s) => s.missions)

  // Arrow geometry - BIGGER 3D arrow shape (3x larger)
  const arrowGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    
    // Arrow head (triangle) - scaled up
    shape.moveTo(0, 2.4)        // tip
    shape.lineTo(-1.2, 0.9)     // left outer
    shape.lineTo(-0.45, 0.9)    // left inner
    shape.lineTo(-0.45, -1.5)   // left bottom
    shape.lineTo(0.45, -1.5)    // right bottom
    shape.lineTo(0.45, 0.9)     // right inner
    shape.lineTo(1.2, 0.9)      // right outer
    shape.closePath()

    const extrudeSettings = {
      depth: 0.3,              // thicker
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 4,
    }

    return new THREE.ExtrudeGeometry(shape, extrudeSettings)
  }, [])

  // Materials for different states - BRIGHTER
  const materials = useMemo(() => ({
    active: new THREE.MeshStandardMaterial({
      color: '#FF6B9D',          // bright pink
      emissive: '#FF6B9D',
      emissiveIntensity: 0.7,    // more glow
      metalness: 0.4,
      roughness: 0.3,
    }),
    normal: new THREE.MeshStandardMaterial({
      color: '#FF6B9D',          // same bright pink
      emissive: '#FF6B9D',
      emissiveIntensity: 0.5,
      metalness: 0.4,
      roughness: 0.3,
    }),
  }), [])

  useFrame((state) => {
    if (!groupRef.current || !arrowRef.current) return

    const activeMission = missions.find((m) => m.active && !m.completed)
    
    if (!activeMission) {
      groupRef.current.visible = false
      return
    }

    groupRef.current.visible = true

    const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
    if (!dest) return

    const car = carPositionRef.current
    const carRot = carRotationRef.current

    // Position arrow above car (higher for bigger arrow)
    groupRef.current.position.set(car.x, 4.5, car.z)

    // Calculate direction to destination
    const dx = dest.position.x - car.x
    const dz = dest.position.z - car.z
    const angleToTarget = Math.atan2(dx, dz)

    // Rotate arrow to point at destination (relative to world, not car)
    groupRef.current.rotation.y = angleToTarget

    // Distance to target
    const distance = Math.sqrt(dx * dx + dz * dz)

    // Pulsing animation based on distance (more noticeable)
    const pulseSpeed = Math.min(distance / 50, 2)
    const scale = 1 + Math.sin(state.clock.elapsedTime * pulseSpeed) * 0.2  // bigger pulse
    arrowRef.current.scale.set(scale, scale, scale)

    // Change glow intensity based on distance (always pink)
    if (distance < 15) {
      materials.active.emissiveIntensity = 0.9  // very bright when close
      arrowRef.current.material = materials.active
    } else {
      materials.normal.emissiveIntensity = 0.6  // normal brightness
      arrowRef.current.material = materials.normal
    }

    // Floating animation
    const floatY = Math.sin(state.clock.elapsedTime * 2) * 0.2
    arrowRef.current.position.y = floatY
  })

  return (
    <group ref={groupRef}>
      {/* Bright glow light below arrow */}
      <pointLight
        position={[0, -0.8, 0]}
        color="#FF6B9D"
        intensity={1.5}
        distance={6}
      />
      
      {/* Arrow mesh */}
      <mesh
        ref={arrowRef}
        geometry={arrowGeometry}
        material={materials.normal}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        {/* Rim light for better visibility */}
        <pointLight
          position={[0, 1, 0]}
          color="#ffffff"
          intensity={0.8}
          distance={4}
        />
      </mesh>

      {/* Larger distance ring indicator */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
        <ringGeometry args={[1.5, 1.8, 48]} />
        <meshBasicMaterial
          color="#FF6B9D"
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Additional outer glow ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <ringGeometry args={[2.0, 2.2, 48]} />
        <meshBasicMaterial
          color="#FF6B9D"
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
