import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { Fuel } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { GAS_STATIONS } from '../../data/cityLayout'
import { carPositionRef } from '../../systems/vehicleState'
import type { GasStationSpot } from '../../types'

function SingleGasStation({ station }: { station: GasStationSpot }) {
  const gameState = useGameStore((s) => s.gameState)
  const openQuiz = useGameStore((s) => s.openQuiz)
  const markerRef = useRef<THREE.Mesh>(null)
  const glowRef = useRef<THREE.Mesh>(null)

  const distToCar = carPositionRef.current.distanceTo(station.position)
  const isNearThis = distToCar < station.radius + 2.5
  const isApproaching = gameState === 'APPROACHING_STATION' && isNearThis
  const isRefueling = gameState === 'REFUELING' && isNearThis

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (markerRef.current) {
      markerRef.current.position.y = 5.6 + Math.sin(t * 2) * 0.35
      markerRef.current.rotation.y = t * 1.5
    }
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(t * 3) * 0.08)
    }
  })

  return (
    <group position={[station.position.x, 0, station.position.z]}>
      {/* Ground forecourt */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.08, 9.4]} />
        <meshStandardMaterial color="#F0F1EF" />
      </mesh>

      {/* Canopy */}
      <mesh position={[0, 3.4, -0.5]} castShadow>
        <boxGeometry args={[8.4, 0.25, 6.4]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      {[
        { pos: [0, 3.4, -3.65] as [number, number, number], args: [8.4, 0.3, 0.2] as [number, number, number] },
        { pos: [0, 3.4, 2.65] as [number, number, number], args: [8.4, 0.3, 0.2] as [number, number, number] },
        { pos: [-4.1, 3.4, -0.5] as [number, number, number], args: [0.2, 0.3, 6.4] as [number, number, number] },
        { pos: [4.1, 3.4, -0.5] as [number, number, number], args: [0.2, 0.3, 6.4] as [number, number, number] },
      ].map((trim, i) => (
        <mesh key={i} position={trim.pos}>
          <boxGeometry args={trim.args} />
          <meshStandardMaterial color="#DDE2E0" />
        </mesh>
      ))}
      {[
        [-3.2, -2.8],
        [-3.2, 1.8],
        [3.2, -2.8],
        [3.2, 1.8],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.7, z]}>
          <cylinderGeometry args={[0.11, 0.11, 3.4, 8]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
      ))}

      {/* Station building */}
      <mesh position={[0, 1.4, 3.6]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 2.8, 2.2]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 2.85, 3.6]}>
        <boxGeometry args={[6.0, 0.15, 2.4]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[0, 0.9, 4.72]}>
        <boxGeometry args={[1.2, 1.8, 0.1]} />
        <meshStandardMaterial color="#B9D6D9" />
      </mesh>
      <mesh position={[0, 2.35, 4.75]}>
        <boxGeometry args={[3.2, 0.65, 0.12]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>

      {/* Fuel pumps */}
      {[-1.8, 1.8].map((x, i) => (
        <group key={i} position={[x, 0, -0.8]}>
          <mesh position={[0, 0.75, 0]}>
            <boxGeometry args={[0.7, 1.5, 0.5]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          <mesh position={[0, 1.15, 0.26]}>
            <boxGeometry args={[0.72, 0.18, 0.02]} />
            <meshStandardMaterial color="#85B8D1" />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[0.75, 0.25, 0.55]} />
            <meshStandardMaterial color="#DDE2E0" />
          </mesh>
          <mesh position={[0, 0.7, 0.26]}>
            <boxGeometry args={[0.4, 0.5, 0.05]} />
            <meshStandardMaterial
              color={isRefueling ? '#A8CDBB' : '#B9D6D9'}
              emissive={isRefueling ? '#A8CDBB' : '#000000'}
              emissiveIntensity={isRefueling ? 0.45 : 0}
            />
          </mesh>
        </group>
      ))}

      {isApproaching && (
        <mesh ref={glowRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.4, 5.2, 28]} />
          <meshBasicMaterial color="#F6D982" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

      <mesh ref={markerRef} position={[0, 5.6, 0]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>

      {isApproaching && (
        <Html position={[0, 6.8, 0]} center>
          <div
            onClick={openQuiz}
            className="bg-white rounded-xl shadow-lg px-3 py-2 cursor-pointer select-none transition-all hover:scale-105 active:scale-95 text-center whitespace-nowrap"
            style={{ color: '#29333A', fontFamily: 'Nunito, sans-serif', pointerEvents: 'auto' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', marginBottom: 2 }}>
              <Fuel size={14} color="#85B8D1" strokeWidth={2.2} />
              <p className="font-black text-xs">{station.name}</p>
            </div>
            <p className="text-xs text-gray-500">Tekan E / Klik untuk isi bensin</p>
          </div>
        </Html>
      )}

      {isRefueling && (
        <Html position={[0, 5, 0]} center>
          <div
            className="bg-green-100 rounded-xl shadow-lg px-3 py-2 text-center animate-bounce-slow"
            style={{ fontFamily: 'Nunito, sans-serif' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
              <Fuel size={12} color="#7BB89E" strokeWidth={2.5} />
              <p className="font-black text-xs text-green-700">Mengisi Bensin...</p>
            </div>
          </div>
        </Html>
      )}
    </group>
  )
}

export default function GasStation() {
  return (
    <group>
      {GAS_STATIONS.map((station) => (
        <SingleGasStation key={station.id} station={station} />
      ))}
    </group>
  )
}
