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
      {/* Ground pad */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[10, 0.05, 10]} />
        <meshLambertMaterial color="#E8ECEB" />
      </mesh>

      {/* Canopy / roof */}
      <mesh position={[0, 3.5, 0]} castShadow>
        <boxGeometry args={[9, 0.3, 7]} />
        <meshLambertMaterial color="#A9D9EE" />
      </mesh>
      {/* Canopy supports */}
      {[[-3.5, -2.5], [-3.5, 2.5], [3.5, -2.5], [3.5, 2.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.75, z]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 3.5, 6]} />
          <meshLambertMaterial color="#B0B8B4" />
        </mesh>
      ))}

      {/* Main building */}
      <mesh position={[0, 1.25, 3]} castShadow receiveShadow>
        <boxGeometry args={[6, 2.5, 3]} />
        <meshLambertMaterial color="#F7F8F7" />
      </mesh>
      {/* Building roof */}
      <mesh position={[0, 2.65, 3]}>
        <boxGeometry args={[6.2, 0.3, 3.2]} />
        <meshLambertMaterial color="#A8DCC7" />
      </mesh>
      {/* Sign */}
      <mesh position={[0, 3.1, 1.6]}>
        <boxGeometry args={[3.5, 0.8, 0.1]} />
        <meshLambertMaterial color="#FFE58A" />
      </mesh>

      {/* Fuel pumps */}
      {[-2, 2].map((x, i) => (
        <group key={i} position={[x, 0, -1]}>
          {/* Pump body */}
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[0.7, 1.5, 0.5]} />
            <meshLambertMaterial color={i === 0 ? '#F28D82' : '#A8DCC7'} />
          </mesh>
          {/* Pump top */}
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[0.75, 0.3, 0.55]} />
            <meshLambertMaterial color="#DCE2E1" />
          </mesh>
          {/* Hose */}
          <mesh position={[0.4, 0.9, 0]} rotation={[0, 0, 0.5]}>
            <cylinderGeometry args={[0.04, 0.04, 0.8, 5]} />
            <meshLambertMaterial color="#29333A" />
          </mesh>
          {/* Fuel indicator */}
          <mesh position={[0, 0.6, 0.26]}>
            <boxGeometry args={[0.4, 0.5, 0.05]} />
            <meshLambertMaterial
              color={isRefueling ? '#A8DCC7' : '#DCE2E1'}
              emissive={isRefueling ? '#A8DCC7' : '#000'}
              emissiveIntensity={isRefueling ? 0.4 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Glow ring when approaching */}
      {isApproaching && (
        <mesh ref={glowRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.5, 5.5, 32]} />
          <meshBasicMaterial color="#FFE58A" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Floating fuel icon */}
      <mesh ref={markerRef} position={[0, 6, 0]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshLambertMaterial color="#FFE58A" />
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
