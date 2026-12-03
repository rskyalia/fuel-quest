import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'

function SchoolBuilding() {
  return (
    <group>
      {/* Main building */}
      <mesh position={[0, 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 4, 5]} />
        <meshLambertMaterial color="#F7F8F7" />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 4.3, 0]}>
        <boxGeometry args={[7.4, 0.4, 5.4]} />
        <meshLambertMaterial color="#F28D82" />
      </mesh>
      {/* Front entrance */}
      <mesh position={[0, 1.2, 2.6]} castShadow>
        <boxGeometry args={[2, 2.4, 0.3]} />
        <meshLambertMaterial color="#A9D9EE" />
      </mesh>
      {/* Sign board */}
      <mesh position={[0, 4.9, 2]}>
        <boxGeometry args={[5, 0.7, 0.2]} />
        <meshLambertMaterial color="#A8DCC7" />
      </mesh>
      {/* Windows */}
      {[[-2.5, 2.5, 2.6], [2.5, 2.5, 2.6], [-2.5, 2.5, -2.6], [2.5, 2.5, -2.6]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[0.9, 0.8, 0.1]} />
          <meshLambertMaterial color="#A9D9EE" />
        </mesh>
      ))}
      {/* Flag pole */}
      <mesh position={[4, 2, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 4, 5]} />
        <meshLambertMaterial color="#B0B8B4" />
      </mesh>
      <mesh position={[4.4, 3.8, 0]}>
        <boxGeometry args={[0.8, 0.5, 0.05]} />
        <meshLambertMaterial color="#F28D82" />
      </mesh>
    </group>
  )
}

function LibraryBuilding() {
  return (
    <group>
      {/* Main building */}
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 5, 5]} />
        <meshLambertMaterial color="#F7F8F7" />
      </mesh>
      {/* Columns */}
      {[-2.5, 0, 2.5].map((x, i) => (
        <mesh key={i} position={[x, 1.5, 2.6]} castShadow>
          <cylinderGeometry args={[0.2, 0.25, 3, 7]} />
          <meshLambertMaterial color="#DCE2E1" />
        </mesh>
      ))}
      {/* Roof (classic) */}
      <mesh position={[0, 5.3, 0]}>
        <boxGeometry args={[8, 0.5, 6]} />
        <meshLambertMaterial color="#A9D9EE" />
      </mesh>
      {/* Pediment triangle */}
      <mesh position={[0, 5.9, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[4, 1.5, 4]} />
        <meshLambertMaterial color="#A9D9EE" />
      </mesh>
      {/* Book sign */}
      <mesh position={[0, 3.5, 2.6]}>
        <boxGeometry args={[2, 0.6, 0.1]} />
        <meshLambertMaterial color="#FFE58A" />
      </mesh>
    </group>
  )
}

function ScienceCenter() {
  return (
    <group>
      {/* Main dome */}
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.5, 4, 2, 8]} />
        <meshLambertMaterial color="#F7F8F7" />
      </mesh>
      {/* Dome top */}
      <mesh position={[0, 3, 0]} castShadow>
        <sphereGeometry args={[3.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial color="#A8DCC7" />
      </mesh>
      {/* Observatory ring */}
      <mesh position={[0, 2.5, 0]}>
        <torusGeometry args={[3.6, 0.2, 5, 16]} />
        <meshLambertMaterial color="#DCE2E1" />
      </mesh>
      {/* Entrance */}
      <mesh position={[0, 0.9, 4]}>
        <boxGeometry args={[2.5, 2, 0.3]} />
        <meshLambertMaterial color="#A9D9EE" />
      </mesh>
      {/* Atom decoration */}
      <mesh position={[0, 5.5, 0]}>
        <sphereGeometry args={[0.4, 8, 6]} />
        <meshLambertMaterial color="#FFE58A" emissive="#FFE58A" emissiveIntensity={0.3} />
      </mesh>
    </group>
  )
}

function DestinationMarker({
  position,
  name,
  active,
  completed,
  onClick,
}: {
  position: THREE.Vector3
  name: string
  active: boolean
  completed: boolean
  onClick: () => void
}) {
  const markerRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (markerRef.current && active && !completed) {
      markerRef.current.position.y = position.y + 7 + Math.sin(t * 2.5) * 0.5
      markerRef.current.rotation.y = t * 2
    }
    if (ringRef.current && active) {
      ringRef.current.scale.setScalar(1 + Math.sin(t * 2) * 0.08)
    }
  })

  if (completed) return null

  return (
    <>
      {/* Ground ring */}
      {active && (
        <mesh ref={ringRef} position={[position.x, 0.05, position.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4, 5.5, 32]} />
          <meshBasicMaterial color="#FFE58A" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Floating marker diamond */}
      {active && (
        <mesh ref={markerRef} position={[position.x, position.y + 7, position.z]}>
          <octahedronGeometry args={[0.6, 0]} />
          <meshLambertMaterial color="#F28D82" />
        </mesh>
      )}

      {/* HTML label */}
      <Html position={[position.x, position.y + 9, position.z]} center>
        <div
          onClick={onClick}
          className={`rounded-2xl shadow-xl px-3 py-1.5 cursor-pointer select-none transition-all hover:scale-105 text-center whitespace-nowrap ${active ? 'bg-white animate-bounce-slow' : 'bg-gray-200'}`}
          style={{ fontFamily: 'Nunito, sans-serif', color: '#29333A' }}>
          <p className="font-black text-xs">📍 {name}</p>
          {active && <p className="text-xs text-pink-400">Tuju ke sini!</p>}
        </div>
      </Html>
    </>
  )
}

export default function Destinations() {
  const missions = useGameStore((s) => s.missions)

  const getMissionForDest = (destId: string) =>
    missions.find((m) => m.destinationId === destId)

  return (
    <group>
      {/* School */}
      <group position={[DESTINATIONS[0].position.x, 0, DESTINATIONS[0].position.z]}>
        <SchoolBuilding />
        <DestinationMarker
          position={DESTINATIONS[0].position}
          name="Sekolah Dasar"
          active={getMissionForDest('school')?.active ?? false}
          completed={getMissionForDest('school')?.completed ?? false}
          onClick={() => {}}
        />
      </group>

      {/* Library */}
      <group position={[DESTINATIONS[1].position.x, 0, DESTINATIONS[1].position.z]}>
        <LibraryBuilding />
        <DestinationMarker
          position={DESTINATIONS[1].position}
          name="Perpustakaan"
          active={getMissionForDest('library')?.active ?? false}
          completed={getMissionForDest('library')?.completed ?? false}
          onClick={() => {}}
        />
      </group>

      {/* Science Center */}
      <group position={[DESTINATIONS[2].position.x, 0, DESTINATIONS[2].position.z]}>
        <ScienceCenter />
        <DestinationMarker
          position={DESTINATIONS[2].position}
          name="Pusat Sains"
          active={getMissionForDest('science')?.active ?? false}
          completed={getMissionForDest('science')?.completed ?? false}
          onClick={() => {}}
        />
      </group>
    </group>
  )
}
