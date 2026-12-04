import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'

function SchoolBuilding() {
  return (
    <group>
      {/* Main body: 7w x 4.5h x 5.5d, white */}
      <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 4.5, 5.5]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      {/* Flat roof with parapet */}
      <mesh position={[0, 4.6, 0]}>
        <boxGeometry args={[7.3, 0.35, 5.8]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      <mesh position={[0, 4.85, 0]}>
        <boxGeometry args={[7, 0.15, 5.5]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      {/* Coral accent stripe on facade (horizontal band near top) */}
      <mesh position={[0, 3.7, 2.78]}>
        <boxGeometry args={[7.05, 0.35, 0.05]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
      {/* Entrance portico: 2 columns + cyan glass door */}
      <mesh position={[0, 2.6, 3.4]} castShadow>
        <boxGeometry args={[2.6, 0.25, 1.4]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      <mesh position={[0, 2.85, 3.4]}>
        <boxGeometry args={[2.8, 0.15, 1.5]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      {[-1, 1].map((x, i) => (
        <mesh key={`col-${i}`} position={[x, 1.3, 3.4]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.6, 8]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 2.8]}>
        <boxGeometry args={[1.4, 2.3, 0.12]} />
        <meshStandardMaterial color="#B9D6D9" />
      </mesh>
      {/* Steps at entrance */}
      <mesh position={[0, 0.1, 3.6]}>
        <boxGeometry args={[3.2, 0.2, 1]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[0, 0.05, 4.3]}>
        <boxGeometry args={[3.8, 0.1, 0.8]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      {/* Windows: 3x2 grid, cyan with white frames */}
      {[1.2, 2.7].map((y, floor) =>
        [-2.2, 0, 2.2].map((x, col) => (
          <group key={`window-${floor}-${col}`} position={[x, y, 2.76]}>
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
      {/* Flagpole with red-white flag */}
      <mesh position={[4.2, 2.2, 1.5]}>
        <cylinderGeometry args={[0.05, 0.05, 4.4, 6]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[4.55, 4.1, 1.5]}>
        <boxGeometry args={[0.7, 0.28, 0.04]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
      <mesh position={[4.55, 3.96, 1.5]}>
        <boxGeometry args={[0.7, 0.28, 0.03]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      {/* Small sign board: white with coral text area */}
      <group position={[-4, 0, 3.5]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[0.12, 1.8, 0.12]} />
          <meshStandardMaterial color="#DDE2E0" />
        </mesh>
        <mesh position={[0, 2.1, 0]} castShadow>
          <boxGeometry args={[1.9, 1, 0.14]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 2.1, 0.09]}>
          <boxGeometry args={[1.6, 0.6, 0.05]} />
          <meshStandardMaterial color="#E88C87" />
        </mesh>
      </group>
      {/* Low surrounding wall segments */}
      {[-3.5, 3.5].map((x, i) => (
        <mesh key={`wall-${i}`} position={[x * 1.15, 0.3, 5.2]}>
          <boxGeometry args={[3, 0.6, 0.25]} />
          <meshStandardMaterial color="#DDE2E0" />
        </mesh>
      ))}
    </group>
  )
}

function LibraryBuilding() {
  return (
    <group>
      {/* Wider main building: 8w x 5h x 6d, white */}
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[8, 5, 6]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      {/* Classic flat roof with thin parapet */}
      <mesh position={[0, 5.25, 0]}>
        <boxGeometry args={[8.4, 0.5, 6.4]} />
        <meshStandardMaterial color="#E8ECEB" />
      </mesh>
      <mesh position={[0, 5.6, 0]}>
        <boxGeometry args={[8.1, 0.2, 6.1]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      {/* 3 arched entrance columns: tall thin boxes with cylinder arch tops */}
      {[-2.2, 0, 2.2].map((x, i) => (
        <group key={`archcol-${i}`} position={[x, 0, 3.3]}>
          <mesh position={[0, 1.9, 0]} castShadow>
            <boxGeometry args={[0.35, 3.8, 0.35]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          {/* Arch approximated with half-cylinder top */}
          <mesh position={[0, 3.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.35, 12, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          {/* Blue column caps */}
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.55, 0.35, 0.55]} />
            <meshStandardMaterial color="#85B8D1" />
          </mesh>
          <mesh position={[0, 4.2, 0]}>
            <boxGeometry args={[0.55, 0.2, 0.55]} />
            <meshStandardMaterial color="#85B8D1" />
          </mesh>
        </group>
      ))}
      {/* Blue entrance door */}
      <mesh position={[0, 1.3, 3.05]}>
        <boxGeometry args={[3.2, 2.6, 0.12]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
      <mesh position={[0, 1.2, 3.13]}>
        <boxGeometry args={[2, 2.2, 0.06]} />
        <meshStandardMaterial color="#B9D6D9" />
      </mesh>
      {/* Tall narrow windows on both floors */}
      {[-3, 3].map((x) =>
        [1.2, 3.4].map((y, f) => (
          <group key={`libwin-${x}-${f}`} position={[x, y, 3.06]}>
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
      {/* Side windows */}
      {[-1.5, 0.5, 2.5].map((z, i) => (
        <group key={`libsidewin-${i}`} position={[4.05, 2.5, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.9, 1.4, 0.06]} />
            <meshStandardMaterial color="#F4F5F3" />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.7, 1.2, 0.05]} />
            <meshStandardMaterial color="#B9D6D9" />
          </mesh>
        </group>
      ))}
      {/* Roof decorative trim */}
      <mesh position={[0, 5.85, 0]}>
        <boxGeometry args={[7.5, 0.25, 5.5]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[0, 6.1, 0]}>
        <boxGeometry args={[3.5, 0.25, 2.5]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
      {/* Book sign: white with coral text area */}
      <mesh position={[0, 4.1, 3.35]}>
        <boxGeometry args={[2.4, 0.8, 0.15]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[0, 4.1, 3.45]}>
        <boxGeometry args={[2, 0.5, 0.05]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
    </group>
  )
}

function ScienceCenter() {
  return (
    <group>
      {/* White cylinder base */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.4, 3.6, 2.4, 24]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      {/* Mint accent band on base */}
      <mesh position={[0, 2.35, 0]}>
        <cylinderGeometry args={[3.42, 3.42, 0.2, 24]} />
        <meshStandardMaterial color="#A8CDBB" />
      </mesh>
      {/* Blue dome accent - half-sphere */}
      <mesh position={[0, 2.4, 0]} castShadow>
        <sphereGeometry args={[3.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#85B8D1" />
      </mesh>
      {/* Observatory detail on dome: small white cylinder + cap */}
      <mesh position={[1.4, 4.6, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 1.2, 12]} />
        <meshStandardMaterial color="#F4F5F3" />
      </mesh>
      <mesh position={[1.4, 5.2, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.4, 8]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>
      <mesh position={[1.4, 5.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.12, 12, 1, false, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#A8CDBB" />
      </mesh>
      {/* Porthole circular windows */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
        const x = Math.cos(angle) * 3.15
        const z = Math.sin(angle) * 3.15
        return (
          <group key={`porthole-${i}`} position={[x, 1.3, z]} rotation={[0, -angle + Math.PI / 2, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 0.12, 16]} />
              <meshStandardMaterial color="#F4F5F3" />
            </mesh>
            <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 0.06, 16]} />
              <meshStandardMaterial color="#B9D6D9" />
            </mesh>
          </group>
        )
      })}
      {/* Entrance arch with cyan glass */}
      <group position={[0, 0, 3.55]}>
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[2.4, 2.2, 0.3]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.2, 1.2, 2.4, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 1.1, 0.18]}>
          <boxGeometry args={[1.8, 2, 0.08]} />
          <meshStandardMaterial color="#B9D6D9" />
        </mesh>
        <mesh position={[0, 2.15, 0.18]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.9, 0.9, 1.8, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#B9D6D9" />
        </mesh>
        {/* Mint steps */}
        <mesh position={[0, 0.08, 0.5]}>
          <boxGeometry args={[3, 0.16, 1]} />
          <meshStandardMaterial color="#A8CDBB" />
        </mesh>
      </group>
      {/* Decorative atom ring (torus) in pastel yellow */}
      <mesh position={[0, 5.5, 0]} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.2, 0.08, 8, 32]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>
      <mesh position={[0, 5.5, 0]} rotation={[Math.PI / 3, Math.PI / 2, 0]}>
        <torusGeometry args={[1.2, 0.08, 8, 32]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>
      {/* Atom nucleus */}
      <mesh position={[0, 5.5, 0]}>
        <sphereGeometry args={[0.3, 12, 8]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
      {/* Small sign: white with coral text */}
      <group position={[-3.4, 0, 3]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.12, 1.6, 0.12]} />
          <meshStandardMaterial color="#DDE2E0" />
        </mesh>
        <mesh position={[0, 1.9, 0]}>
          <boxGeometry args={[1.7, 0.9, 0.14]} />
          <meshStandardMaterial color="#F4F5F3" />
        </mesh>
        <mesh position={[0, 1.9, 0.09]}>
          <boxGeometry args={[1.4, 0.55, 0.05]} />
          <meshStandardMaterial color="#E88C87" />
        </mesh>
      </group>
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
          <meshBasicMaterial color="#F6D982" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Floating marker diamond */}
      {active && (
        <mesh ref={markerRef} position={[position.x, position.y + 7, position.z]}>
          <octahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial color="#E88C87" />
        </mesh>
      )}

      {/* HTML label */}
      <Html position={[position.x, position.y + 9, position.z]} center>
        <div
          onClick={onClick}
          className={`rounded-2xl shadow-xl px-3 py-1.5 cursor-pointer select-none transition-all hover:scale-105 text-center whitespace-nowrap ${active ? 'bg-white animate-bounce-slow' : 'bg-gray-200'}`}
          style={{ fontFamily: 'Nunito, sans-serif', color: '#29333A' }}>
          <p className="font-black text-xs">ðŸ“ {name}</p>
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

