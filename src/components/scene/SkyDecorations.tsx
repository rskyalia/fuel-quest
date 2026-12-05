import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { carPositionRef } from '../../systems/vehicleState'
import { computeEnvironment } from '../../systems/weatherSystem'

type CloudProps = {
  offset: [number, number, number]
  scale?: number
  speed?: number
  color: string
}

function Cloud({ offset, scale = 1, speed = 0.12, color }: CloudProps) {
  const group = useRef<THREE.Group>(null)
  const drift = useRef(0)

  useFrame((_, delta) => {
    if (!group.current) return
    const car = carPositionRef.current
    drift.current = (drift.current + delta * speed) % 24
    // Keep every cloud around the moving play area so it stays in the camera view.
    group.current.position.set(
      car.x + offset[0] + drift.current - 12,
      offset[1],
      car.z + offset[2],
    )
  })

  return (
    <group ref={group} scale={scale}>
      <mesh position={[-2.1, 0, 0]}>
        <sphereGeometry args={[2.1, 12, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <sphereGeometry args={[2.7, 12, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[2.5, 0.1, 0]}>
        <sphereGeometry args={[2, 12, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0.1, -0.35, 0.35]}>
        <sphereGeometry args={[2.2, 12, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  )
}

export default function SkyDecorations() {
  const sunGroup = useRef<THREE.Group>(null)
  const settings = useGameStore((state) => state.settings)

  useFrame((_, delta) => {
    if (!sunGroup.current) return
    const car = carPositionRef.current
    const environment = computeEnvironment(settings.weatherType, settings.timeOfDay)
    const [x, y, z] = environment.sunPosition
    sunGroup.current.position.set(car.x + x, y, car.z + z)
    sunGroup.current.rotation.y += delta * 0.08
  })

  const cloudColor = settings.weatherType === 'rain' || settings.weatherType === 'overcast'
    ? '#DCE5EA'
    : '#FFFFFF'
  const cloudOffsets: [number, number, number][] = [
    [-30, 43, -22],
    [-12, 49, -34],
    [12, 45, -28],
    [32, 52, -12],
    [-34, 47, 12],
    [-8, 55, 22],
    [18, 46, 30],
    [38, 51, 24],
    [0, 59, -5],
  ]

  return (
    <group>
      {/* Visible decorative sun; the existing DayCycle remains responsible for lighting. */}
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
            opacity={settings.weatherType === 'clear' ? 0.24 : 0.1}
            depthWrite={false}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Clouds are positioned relative to the player, not fixed world coordinates. */}
      {cloudOffsets.map((offset, index) => (
        <Cloud
          key={index}
          offset={offset}
          scale={index % 3 === 0 ? 1.15 : index % 3 === 1 ? 0.85 : 1}
          speed={0.045 + (index % 4) * 0.018}
          color={cloudColor}
        />
      ))}
    </group>
  )
}
