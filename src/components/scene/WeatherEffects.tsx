import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { carPositionRef } from '../../systems/vehicleState'

interface WeatherEffectsProps {
  rainIntensity: number
  graphicsQuality: 'low' | 'medium' | 'high'
}

export default function WeatherEffects({ rainIntensity, graphicsQuality }: WeatherEffectsProps) {
  if (rainIntensity <= 0 || graphicsQuality === 'low') return null

  return <RainParticles intensity={rainIntensity} quality={graphicsQuality} />
}

function RainParticles({ intensity, quality }: { intensity: number; quality: 'medium' | 'high' }) {
  const particlesRef = useRef<THREE.Points>(null)

  const count = quality === 'high' ? 2000 : 1000
  const spread = 60

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      positions[i3] = (Math.random() - 0.5) * spread
      positions[i3 + 1] = Math.random() * 60 + 20
      positions[i3 + 2] = (Math.random() - 0.5) * spread

      velocities[i] = 15 + Math.random() * 10
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('velocity', new THREE.BufferAttribute(velocities, 1))

    const mat = new THREE.PointsMaterial({
      color: 0xaabbcc,
      size: 0.15,
      transparent: true,
      opacity: 0.6 * intensity,
      depthWrite: false,
      sizeAttenuation: true,
    })

    return { geometry: geo, material: mat }
  }, [count, spread, intensity])

  useFrame((_, delta) => {
    if (!particlesRef.current) return

    const positions = geometry.attributes.position.array as Float32Array
    const velocities = geometry.attributes.velocity.array as Float32Array
    const car = carPositionRef.current

    // Update rain to follow player
    particlesRef.current.position.set(car.x, 0, car.z)

    // Drop particles
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      positions[i3 + 1] -= velocities[i] * delta

      // Reset when hitting ground
      if (positions[i3 + 1] < 0) {
        positions[i3] = (Math.random() - 0.5) * spread
        positions[i3 + 1] = 60 + Math.random() * 20
        positions[i3 + 2] = (Math.random() - 0.5) * spread
      }
    }

    geometry.attributes.position.needsUpdate = true
  })

  return <points ref={particlesRef} geometry={geometry} material={material} />
}
