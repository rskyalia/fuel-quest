import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'

export const GAS_STATION_POSITION = new THREE.Vector3(-7, 0, 7) // SW inner block, next to the center roads
export const GAS_STATION_RADIUS = 9

export default function GasStation() {
  const gameState = useGameStore((s) => s.gameState)
  const openQuiz = useGameStore((s) => s.openQuiz)
  const markerRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (markerRef.current) {
      markerRef.current.position.y = 6 + Math.sin(t * 2) * 0.4
      markerRef.current.rotation.y = t * 1.5
    }
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(t * 3) * 0.1)
    }
  })

  const isApproaching = gameState === 'APPROACHING_STATION'
  const isRefueling = gameState === 'REFUELING'

  return (
    <group position={[GAS_STATION_POSITION.x, 0, GAS_STATION_POSITION.z]}>
      {/* Ground pad - white, slightly raised */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[10, 0.1, 10]} />
        <meshLambertMaterial color="#F0F1EF" />
      </mesh>

      {/* Canopy - flat white with thin edge trim */}
      <mesh position={[0, 3.5, -0.5]} castShadow>
        <boxGeometry args={[9, 0.25, 7]} />
        <meshLambertMaterial color="#F4F5F3" />
      </mesh>
      {/* Canopy edge trims */}
      {[
        { pos: [0, 3.5, -3.9], args: [9, 0.3, 0.2] },
        { pos: [0, 3.5, 2.9], args: [9, 0.3, 0.2] },
        { pos: [-4.4, 3.5, -0.5], args: [0.2, 0.3, 7] },
        { pos: [4.4, 3.5, -0.5], args: [0.2, 0.3, 7] },
      ].map((trim, i) => (
        <mesh key={`trim-${i}`} position={trim.pos as [number, number, number]}>
          <boxGeometry args={trim.args as [number, number, number]} />
          <meshLambertMaterial color="#DDE2E0" />
        </mesh>
      ))}
      {/* 4 slim white pillars */}
      {[[-3.5, -3], [-3.5, 2], [3.5, -3], [3.5, 2]].map(([x, z], i) => (
        <mesh key={`pillar-${i}`} position={[x, 1.75, z]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 3.5, 8]} />
          <meshLambertMaterial color="#F4F5F3" />
        </mesh>
      ))}

      {/* Building behind canopy - white */}
      <mesh position={[0, 1.4, 4]} castShadow receiveShadow>
        <boxGeometry args={[6, 2.8, 2.5]} />
        <meshLambertMaterial color="#F4F5F3" />
      </mesh>
      {/* Building roof trim */}
      <mesh position={[0, 2.85, 4]}>
        <boxGeometry args={[6.2, 0.15, 2.7]} />
        <meshLambertMaterial color="#DDE2E0" />
      </mesh>
      {/* Cyan glass door */}
      <mesh position={[0, 0.9, 5.25]}>
        <boxGeometry args={[1.2, 1.8, 0.1]} />
        <meshLambertMaterial color="#B9D6D9" />
      </mesh>
      {/* Coral accent sign on building */}
      <mesh position={[0, 2.4, 5.3]}>
        <boxGeometry args={[3.2, 0.7, 0.12]} />
        <meshLambertMaterial color="#E88C87" />
      </mesh>

      {/* Roadside sign: white panel with coral text area */}
      <group position={[-4.2, 0, 4.5]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[0.15, 2.4, 0.15]} />
          <meshLambertMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 2.9, 0]} castShadow>
          <boxGeometry args={[1.8, 1.2, 0.15]} />
          <meshLambertMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 2.9, 0.1]}>
          <boxGeometry args={[1.5, 0.7, 0.05]} />
          <meshLambertMaterial color="#E88C87" />
        </mesh>
      </group>

      {/* Fuel pumps */}
      {[-2, 2].map((x, i) => (
        <group key={`pump-${i}`} position={[x, 0, -1]}>
          {/* Pump body - white */}
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[0.7, 1.5, 0.5]} />
            <meshLambertMaterial color="#F4F5F3" />
          </mesh>
          {/* Blue accent stripe */}
          <mesh position={[0, 1.15, 0.26]}>
            <boxGeometry args={[0.72, 0.18, 0.02]} />
            <meshLambertMaterial color="#85B8D1" />
          </mesh>
          {/* Pump top cap */}
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[0.75, 0.25, 0.55]} />
            <meshLambertMaterial color="#DDE2E0" />
          </mesh>
          {/* Screen area - cyan, mint glow when refueling */}
          <mesh position={[0, 0.7, 0.26]}>
            <boxGeometry args={[0.4, 0.5, 0.05]} />
            <meshLambertMaterial
              color={isRefueling ? '#A8CDBB' : '#B9D6D9'}
              emissive={isRefueling ? '#A8CDBB' : '#000'}
              emissiveIntensity={isRefueling ? 0.45 : 0}
            />
          </mesh>
          {/* Hose - dark gray */}
          <mesh position={[0.4, 0.9, 0]} rotation={[0, 0, 0.5]}>
            <cylinderGeometry args={[0.04, 0.04, 0.8, 6]} />
            <meshLambertMaterial color="#48545A" />
          </mesh>
        </group>
      ))}

      {/* Glow ring when approaching */}
      {isApproaching && (
        <mesh ref={glowRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.5, 5.5, 32]} />
          <meshBasicMaterial color="#F6D982" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Floating fuel icon */}
      <mesh ref={markerRef} position={[0, 6, 0]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshLambertMaterial color="#F6D982" />
      </mesh>

      {/* HTML label - only visible when approaching */}
      {isApproaching && (
        <Html position={[0, 7, 0]} center>
          <div
            onClick={openQuiz}
            className="bg-white rounded-2xl shadow-xl px-4 py-2 cursor-pointer select-none transition-all hover:scale-105 active:scale-95 text-center whitespace-nowrap"
            style={{ color: '#29333A', fontFamily: 'Nunito, sans-serif' }}>
            <p className="font-black text-sm">⛽ SPBU EDUCITY</p>
            <p className="text-xs text-gray-500">Tekan E / Klik untuk isi bensin</p>
          </div>
        </Html>
      )}

      {/* Refueling animation */}
      {isRefueling && (
        <Html position={[0, 5, 0]} center>
          <div className="bg-green-100 rounded-2xl shadow-xl px-4 py-2 text-center animate-bounce-slow"
            style={{ fontFamily: 'Nunito, sans-serif' }}>
            <p className="font-black text-sm text-green-700">⛽ Mengisi Bensin...</p>
          </div>
        </Html>
      )}
    </group>
  )
}
