import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'

function SchoolBuilding() {
  return (
    <group>
      <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 4.5, 5.5]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 4.6, 0]}>
        <boxGeometry args={[7.3, 0.35, 5.8]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      <mesh position={[0, 4.85, 0]}>
        <boxGeometry args={[7, 0.15, 5.5]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[0, 3.7, 2.78]}>
        <boxGeometry args={[7.05, 0.35, 0.05]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
      <mesh position={[0, 2.6, 3.3]} castShadow>
        <boxGeometry args={[2.6, 0.25, 1.2]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      {[-1, 1].map((x, i) => (
        <mesh key={i} position={[x, 1.3, 3.3]}>
          <cylinderGeometry args={[0.14, 0.14, 2.6, 8]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 2.8]}>
        <boxGeometry args={[1.4, 2.3, 0.12]} />
        <meshStandardMaterial color="#B9D6D9" />
      </mesh>
      {[1.2, 2.7].map((y, floor) =>
        [-2.2, 0, 2.2].map((x, col) => (
          <group key={`${floor}-${col}`} position={[x, y, 2.76]}>
            <mesh>
              <boxGeometry args={[0.9, 1.05, 0.05]} />
              <meshStandardMaterial color="#F4F5F3" />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[0.72, 0.88, 0.04]} />
              <meshStandardMaterial color="#B9D6D9" />
            </mesh>
          </group>
        ))
      )}
      <mesh position={[4.0, 2.2, 1.5]}>
        <cylinderGeometry args={[0.05, 0.05, 4.4, 6]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[4.35, 4.1, 1.5]}>
        <boxGeometry args={[0.7, 0.28, 0.04]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
      <mesh position={[4.35, 3.96, 1.5]}>
        <boxGeometry args={[0.7, 0.28, 0.03]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
    </group>
  )
}

function LibraryBuilding() {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.6, 5, 5.8]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 5.25, 0]}>
        <boxGeometry args={[8.0, 0.5, 6.2]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      {[-2.1, 0, 2.1].map((x, i) => (
        <group key={i} position={[x, 0, 3.2]}>
          <mesh position={[0, 1.9, 0]}>
            <boxGeometry args={[0.35, 3.8, 0.35]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.55, 0.35, 0.55]} />
            <meshStandardMaterial color="#85B8D1" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.3, 2.95]}>
        <boxGeometry args={[3.0, 2.6, 0.12]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
      <mesh position={[0, 1.2, 3.03]}>
        <boxGeometry args={[2, 2.2, 0.06]} />
        <meshStandardMaterial color="#B9D6D9" />
      </mesh>
      {[-2.8, 2.8].map((x) =>
        [1.2, 3.4].map((y, f) => (
          <group key={`${x}-${f}`} position={[x, y, 2.96]}>
            <mesh>
              <boxGeometry args={[1, 1.5, 0.06]} />
              <meshStandardMaterial color="#F4F5F3" />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[0.75, 1.3, 0.05]} />
              <meshStandardMaterial color="#B9D6D9" />
            </mesh>
          </group>
        ))
      )}
      <mesh position={[0, 5.7, 0]}>
        <boxGeometry args={[3.5, 0.3, 2.5]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
    </group>
  )
}

function ScienceCenter() {
  return (
    <group>
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.2, 3.4, 2.4, 24]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <cylinderGeometry args={[3.22, 3.22, 0.2, 24]} />
        <meshStandardMaterial color="#A8CDBB" />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <sphereGeometry args={[3.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
      <mesh position={[1.3, 4.5, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 1.1, 12]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 5.4, 0]} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.15, 0.08, 8, 28]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>
      <mesh position={[0, 5.4, 0]} rotation={[Math.PI / 3, Math.PI / 2, 0]}>
        <torusGeometry args={[1.15, 0.08, 8, 28]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>
      <mesh position={[0, 5.4, 0]}>
        <sphereGeometry args={[0.28, 12, 8]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
    </group>
  )
}

function DestinationMarker({
  position,
  name,
  active,
  completed,
}: {
  position: THREE.Vector3
  name: string
  active: boolean
  completed: boolean
}) {
  const markerRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (markerRef.current && active && !completed) {
      markerRef.current.position.y = position.y + 8.5 + Math.sin(t * 2.5) * 0.45
      markerRef.current.rotation.y = t * 2
    }
    if (ringRef.current && active) {
      ringRef.current.scale.setScalar(1 + Math.sin(t * 2) * 0.08)
    }
  })

  if (completed) return null

  return (
    <>
      {active && (
        <mesh ref={ringRef} position={[position.x, 0.06, position.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.4, 5.8, 32]} />
          <meshBasicMaterial color="#F6D982" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      )}

      {active && (
        <mesh ref={markerRef} position={[position.x, position.y + 8.5, position.z]}>
          <octahedronGeometry args={[0.65, 0]} />
          <meshStandardMaterial color="#E88C87" emissive="#E88C87" emissiveIntensity={0.25} />
        </mesh>
      )}

      {active && (
        <Html zIndexRange={[20, 0]} position={[position.x, position.y + 10.5, position.z]} center>
          <div
            className="rounded-2xl shadow-xl px-3 py-1.5 select-none text-center whitespace-nowrap bg-white animate-bounce-slow"
            style={{ fontFamily: 'Nunito, sans-serif', color: '#29333A', border: '1.5px solid #E88C87' }}
          >
            <p className="font-black text-xs">📍 {name}</p>
            <p className="text-xs text-pink-500 font-bold">Tuju ke sini!</p>
          </div>
        </Html>
      )}
    </>
  )
}

export default function Destinations() {
  const missions = useGameStore((s) => s.missions)
  const getMissionForDest = (destId: string) => missions.find((m) => m.destinationId === destId)

  return (
    <group>
      {/* School */}
      <group position={[DESTINATIONS[0].position.x, 0, DESTINATIONS[0].position.z]}>
        <SchoolBuilding />
      </group>

      {/* Library */}
      <group position={[DESTINATIONS[1].position.x, 0, DESTINATIONS[1].position.z]}>
        <LibraryBuilding />
      </group>

      {/* Science Center */}
      <group position={[DESTINATIONS[2].position.x, 0, DESTINATIONS[2].position.z]}>
        <ScienceCenter />
      </group>

      {/* Markers for ALL 5 mission destinations (Hospital & Museum meshes are in CityGround) */}
      {DESTINATIONS.map((dest) => {
        const mission = getMissionForDest(dest.id)
        return (
          <DestinationMarker
            key={dest.id}
            position={dest.position}
            name={dest.name}
            active={mission?.active ?? false}
            completed={mission?.completed ?? false}
          />
        )
      })}
    </group>
  )
}
