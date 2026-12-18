import React, { useMemo, useRef } from 'react'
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

function GradientSkyDome({ zenith, horizon }: { zenith: string; horizon: string }) {
  const domeRef = useRef<THREE.Mesh>(null)

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color(zenith) },
          uBottomColor: { value: new THREE.Color(horizon) },
        },
        vertexShader: `
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = position;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uBottomColor;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition).y;
            float t = smoothstep(-0.05, 0.55, h);
            gl_FragColor = vec4(mix(uBottomColor, uTopColor, t), 1.0);
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  useFrame((_, delta) => {
    if (domeRef.current) {
      const car = carPositionRef.current
      domeRef.current.position.set(car.x, 0, car.z)
    }
    const alpha = Math.min(1, delta * 2.5)
    shaderMat.uniforms.uTopColor.value.lerp(new THREE.Color(zenith), alpha)
    shaderMat.uniforms.uBottomColor.value.lerp(new THREE.Color(horizon), alpha)
  })

  return (
    <mesh ref={domeRef} renderOrder={-10} material={shaderMat}>
      <sphereGeometry args={[360, 24, 16]} />
    </mesh>
  )
}

function Balloon() {
  const group = useRef<THREE.Group>(null)
  useFrame(({ clock, size }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    const narrow = size.width < size.height
    const x = narrow ? -32 + Math.sin(t * 0.055) * 2 : -24 + Math.sin(t * 0.055) * 6
    group.current.position.set(x, 19 + Math.sin(t * 0.36), -62)
    group.current.rotation.y = t * 0.06
  })
  return (
    <group ref={group}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} scale={[1, 1.2, 1]}>
          <sphereGeometry args={[3.2, 4, 16, i * Math.PI / 6, Math.PI / 6, 0, Math.PI * 0.87]} />
          <meshStandardMaterial color={['#FF5038', '#FFF1D2', '#FFB425', '#FFF1D2'][i % 4]} />
        </mesh>
      ))}
      <mesh position={[0, -3.6, 0]}>
        <cylinderGeometry args={[1.33, 0.68, 0.8, 16]} />
        <meshStandardMaterial color="#D54332" />
      </mesh>
      {[-0.46, 0.46].map(x => (
        <mesh key={x} position={[x, -4.55, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.3, 5]} />
          <meshStandardMaterial color="#4E3326" />
        </mesh>
      ))}
      <mesh position={[0, -5.45, 0]}>
        <boxGeometry args={[1.28, 0.9, 1.28]} />
        <meshStandardMaterial color="#B46D36" />
      </mesh>
    </group>
  )
}

export default function SkyDecorations() {
  const sunGroup = useRef<THREE.Group>(null)
  const settings = useGameStore((state) => state.settings)
  const environment = computeEnvironment(settings.weatherType, settings.timeOfDay)

  useFrame((_, delta) => {
    if (!sunGroup.current) return
    const car = carPositionRef.current
    const [x, y, z] = environment.sunPosition
    sunGroup.current.position.set(car.x + x * 1.4, y * 1.15, car.z + z * 1.4)
    sunGroup.current.rotation.y += delta * 0.08
  })

  const isNight = settings.timeOfDay === 'night'
  const cloudColor =
    isNight
      ? '#6D81A3'
      : settings.weatherType === 'rain' || settings.weatherType === 'overcast'
        ? '#DCE5EA'
        : '#FFFFFF'

  const sunOrbColor = isNight ? '#E6EFFA' : settings.timeOfDay === 'sunset' ? '#FFAE63' : '#FFD86B'
  const sunHaloColor = isNight ? '#9AB6DE' : '#FFE9A8'

  const cloudOffsets: [number, number, number][] = [
    [-34, 46, -24],
    [-14, 52, -36],
    [14, 48, -30],
    [36, 54, -14],
    [-36, 49, 14],
    [-10, 57, 24],
    [20, 48, 32],
    [40, 53, 26],
    [0, 62, -6],
  ]

  return (
    <group>
      {!isNight && settings.weatherType === 'clear' && <Balloon />}
      <GradientSkyDome zenith={environment.skyZenithColor} horizon={environment.skyHorizonColor} />

      <group ref={sunGroup}>
        <mesh>
          <sphereGeometry args={[4.2, 24, 20]} />
          <meshBasicMaterial color={sunOrbColor} toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[6.0, 24, 20]} />
          <meshBasicMaterial
            color={sunHaloColor}
            transparent
            opacity={settings.weatherType === 'clear' ? 0.25 : 0.1}
            depthWrite={false}
            side={THREE.BackSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {cloudOffsets.map((offset, index) => (
        <Cloud
          key={index}
          offset={[offset[0] * 2.5, offset[1] * 0.42, offset[2] * 2.5]}
          scale={index % 3 === 0 ? 1.8 : index % 3 === 1 ? 1.2 : 1.5}
          speed={0.045 + (index % 4) * 0.018}
          color={cloudColor}
        />
      ))}
    </group>
  )
}
