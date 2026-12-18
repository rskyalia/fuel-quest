import { LANDMARK_SCALE } from '../../data/cityLayout'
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
    <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[station.position.x, 0, station.position.z]}>
      {/* Paved concrete forecourt + subtle border */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.08, 9.4]} />
        <meshStandardMaterial color="#E5E8E7" roughness={0.85} />
      </mesh>

      {/* Canopy roof with coral + golden fascia */}
      <mesh position={[0, 3.45, -0.5]} castShadow>
        <boxGeometry args={[8.5, 0.28, 6.4]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.65, -0.5]}>
        <boxGeometry args={[8.6, 0.14, 6.5]} />
        <meshStandardMaterial color="#E88C87" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.3, -3.65]}>
        <boxGeometry args={[8.54, 0.1, 0.1]} />
        <meshStandardMaterial color="#F6D982" emissive="#F6D982" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 3.3, 2.65]}>
        <boxGeometry args={[8.54, 0.1, 0.1]} />
        <meshStandardMaterial color="#F6D982" emissive="#F6D982" emissiveIntensity={0.25} />
      </mesh>

      {/* 4 slim pillars with colored bases */}
      {[
        [-3.2, -2.8],
        [-3.2, 1.8],
        [3.2, -2.8],
        [3.2, 1.8],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.75, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 3.4, 10]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.19, 0.21, 0.45, 10]} />
            <meshStandardMaterial color="#E88C87" />
          </mesh>
        </group>
      ))}

      {/* Mini-mart station office */}
      <mesh position={[0, 1.4, 3.6]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 2.8, 2.2]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.86, 3.6]}>
        <boxGeometry args={[6.0, 0.18, 2.4]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[0, 2.35, 2.48]}>
        <boxGeometry args={[5.84, 0.35, 0.08]} />
        <meshStandardMaterial color="#7FC3A8" />
      </mesh>
      {/* Front glass storefront facing pumps */}
      <mesh position={[0, 1.05, 2.49]}>
        <boxGeometry args={[2.6, 1.8, 0.06]} />
        <meshStandardMaterial color="#88C8DC" roughness={0.1} />
      </mesh>
      {/* Rear glass door & sign */}
      <mesh position={[0, 1.0, 4.71]}>
        <boxGeometry args={[1.4, 1.9, 0.08]} />
        <meshStandardMaterial color="#88C8DC" roughness={0.1} />
      </mesh>
      <mesh position={[0, 2.35, 4.74]}>
        <boxGeometry args={[3.4, 0.65, 0.1]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>

      {/* Roadside Fuel Totem Sign */}
      <group position={[-4.0, 0, -3.8]}>
        <mesh position={[0, 1.9, 0]} castShadow>
          <boxGeometry args={[0.9, 3.8, 0.28]} />
          <meshStandardMaterial color="#FAFBF9" />
        </mesh>
        <mesh position={[0, 3.1, 0]}>
          <boxGeometry args={[0.94, 0.9, 0.32]} />
          <meshStandardMaterial color="#E88C87" />
        </mesh>
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[0.72, 0.5, 0.32]} />
          <meshStandardMaterial color="#A8CDBB" emissive="#7BB89E" emissiveIntensity={0.25} />
        </mesh>
      </group>

      {/* Fuel Pump Islands */}
      {[-1.7, 1.7].map((x, i) => (
        <group key={i} position={[x, 0, -0.8]}>
          {/* Curb island */}
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[1.2, 0.14, 1.8]} />
            <meshStandardMaterial color="#CFD5D3" />
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow>
            <boxGeometry args={[0.72, 1.45, 0.52]} />
            <meshStandardMaterial color="#FAFBF9" />
          </mesh>
          <mesh position={[0, 1.22, 0.27]}>
            <boxGeometry args={[0.74, 0.2, 0.03]} />
            <meshStandardMaterial color="#6AA9C9" />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <boxGeometry args={[0.78, 0.24, 0.58]} />
            <meshStandardMaterial color="#E88C87" />
          </mesh>
          <mesh position={[0, 0.78, 0.27]}>
            <boxGeometry args={[0.42, 0.48, 0.05]} />
            <meshStandardMaterial
              color={isRefueling ? '#A8CDBB' : '#88C8DC'}
              emissive={isRefueling ? '#A8CDBB' : '#5BBCD6'}
              emissiveIntensity={isRefueling ? 0.55 : 0.18}
            />
          </mesh>
        </group>
      ))}

      {isApproaching && (
        <mesh ref={glowRef} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.4, 5.2, 28]} />
          <meshBasicMaterial color="#F6D982" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      )}

      <mesh ref={markerRef} position={[0, 5.6, 0]}>
        <octahedronGeometry args={[0.52, 0]} />
        <meshStandardMaterial color="#F6D982" emissive="#F6D982" emissiveIntensity={0.2} />
      </mesh>

      {isRefueling && (
        <Html zIndexRange={[20, 0]} position={[0, 5, 0]} center>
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
