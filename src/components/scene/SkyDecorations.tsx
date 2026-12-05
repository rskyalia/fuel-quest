import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { carPositionRef } from '../../systems/vehicleState'
import { computeEnvironment } from '../../systems/weatherSystem'

type CloudProps = {
  position: [number, number, number]
  scale?: number
  speed?: number
  color?: string
}

function Cloud({ position, scale = 1, speed = 0.12, color = '#FFFFFF' }: CloudProps) {
  const group = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!group.current) return
    group.current.position.x += delta * speed
    // Keep the clouds drifting gently without moving them out of the playable area.
    if (group.current.position.x > position[0] + 18) {
      group.current.position.x = position[0] - 18
    }
  })

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh position={[-2.1, 0, 0]}>
        <sphereGeometry args={[2.1, 12, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[2.7, 12, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[2.5, 0.1, 0]}>
        <sphereGeometry args={[2, 12, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0.1, -0.35, 0.35]}>
        <sphereGeometry args={[2.2, 12, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

export default function SkyDecorations() {
  const sunGroup = useRef<THREE.Group>(null)
  const settings = useGameStore((state) => state.settings)
  const cloudPositions = useMemo<[number, number, number][]>(() => [
    [-62, 34, -70],
    [-22, 42, -105],
    [28, 36, -88],
    [72, 43, -55],
    [92, 32, 8],
    [-88, 38, 24],
    [-42, 47, 72],
    [42, 40, 92],
  ], [])

  useFrame((_, delta) => {
    if (!sunGroup.current) return

    const car = carPositionRef.current
    const environment = computeEnvironment(settings.weatherType, settings.timeOfDay)
    const [x, y, z] = environment.sunPosition

    sunGroup.current.position.set(car.x + x, y, car.z + z)
    sunGroup.current.rotation.y += delta * 0.08
  })

  const isClear = settings.weatherType === 'clear'
  const cloudColor = settings.weatherType === 'rain' || settings.weatherType === 'overcast'
    ? '#DCE5EA'
    : '#FFFFFF'

  return (
    <group>
      {/* Decorative sun follows the existing day/night cycle and player area. */}
      <group ref={sunGroup}>
        <mesh>
          <sphereGeometry args={[4.2, 24, 20]} />
          <meshBasicMaterial color="#FFD76A" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[5.8, 24, 20]} />
          <meshBasicMaterial
            color="#FFE9A8"
            transparent
            opacity={isClear ? 0.2 : 0.08}
            depthWrite={false}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
        <pointLight color="#FFE3A1" intensity={1.1} distance={42} decay={2} />
      </group>

      {/* Puffy low-poly clouds add depth to the otherwise empty sky. */}
      {cloudPositions.map((position, index) => (
        <Cloud
          key={index}
          position={position}
          scale={index % 3 === 0 ? 1.15 : index % 3 === 1 ? 0.85 : 1}
          speed={0.06 + (index % 4) * 0.025}
          color={cloudColor}
        />
      ))}
    </group>
  )
}
