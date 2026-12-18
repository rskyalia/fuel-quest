import { LANDMARK_SCALE } from '../../data/cityLayout'
import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS, missionForDestination } from '../../data/missions'

function WindowUnit({
  position,
  rotation = [0, 0, 0],
  w = 0.82,
  h = 0.98,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  w?: number
  h?: number
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w + 0.16, h + 0.16, 0.06]} />
        <meshStandardMaterial color="#E2E7E5" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[w, h, 0.04]} />
        <meshStandardMaterial color="#88C8DC" roughness={0.12} metalness={0.1} />
      </mesh>
      <mesh position={[0, -h * 0.5 - 0.06, 0.06]}>
        <boxGeometry args={[w + 0.22, 0.08, 0.12]} />
        <meshStandardMaterial color="#CFD6D4" roughness={0.7} />
      </mesh>
    </group>
  )
}

function SchoolBuilding() {
  return (
    <group>
      {/* Campus courtyard pad */}
      <mesh position={[0, 0.04, 0.4]} receiveShadow>
        <boxGeometry args={[8.8, 0.08, 8.4]} />
        <meshStandardMaterial color="#E6E9E6" roughness={0.85} />
      </mesh>

      {/* Main 2-story classroom block */}
      <mesh position={[0, 2.25, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[7.2, 4.5, 4.8]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.58} />
      </mesh>

      {/* Base stone plinth */}
      <mesh position={[0, 0.22, -0.3]}>
        <boxGeometry args={[7.4, 0.44, 5.0]} />
        <meshStandardMaterial color="#D5DCDA" roughness={0.75} />
      </mesh>

      {/* Pitched coral roof */}
      <mesh position={[0, 4.65, -0.3]} castShadow>
        <boxGeometry args={[7.6, 0.28, 5.2]} />
        <meshStandardMaterial color="#E07D74" roughness={0.7} />
      </mesh>
      <mesh position={[0, 5.45, -0.3]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.4, 1.5, 4]} />
        <meshStandardMaterial color="#E68C84" roughness={0.68} />
      </mesh>

      {/* Central clock tower gable */}
      <mesh position={[0, 4.9, 1.9]} castShadow>
        <boxGeometry args={[2.3, 1.8, 0.8]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.58} />
      </mesh>
      <mesh position={[0, 6.05, 1.9]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.65, 1.0, 4]} />
        <meshStandardMaterial color="#E07D74" roughness={0.68} />
      </mesh>
      {/* Clock face */}
      <mesh position={[0, 5.0, 2.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.06, 16]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 5.0, 2.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.03, 16]} />
        <meshStandardMaterial color="#F6D982" />
      </mesh>

      {/* Coral accent fascia */}
      <mesh position={[0, 3.8, 2.13]}>
        <boxGeometry args={[7.24, 0.32, 0.06]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>

      {/* Entrance portico + steps + double doors */}
      <mesh position={[0, 2.65, 2.65]} castShadow>
        <boxGeometry args={[2.8, 0.28, 1.3]} />
        <meshStandardMaterial color="#E88C87" roughness={0.65} />
      </mesh>
      {[-1.1, 1.1].map((x, i) => (
        <mesh key={i} position={[x, 1.32, 2.85]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 2.6, 10]} />
          <meshStandardMaterial color="#FAFBF9" />
        </mesh>
      ))}
      <mesh position={[0, 1.25, 2.13]}>
        <boxGeometry args={[1.6, 2.3, 0.08]} />
        <meshStandardMaterial color="#7EC4D8" roughness={0.12} />
      </mesh>
      <mesh position={[0, 0.14, 2.8]}>
        <boxGeometry args={[3.2, 0.24, 1.2]} />
        <meshStandardMaterial color="#D5DCDA" />
      </mesh>

      {/* 4-sided windows */}
      {[1.3, 2.85].map((y, fi) =>
        [-2.2, 2.2].map((x, ci) => (
          <React.Fragment key={`f-${fi}-${ci}`}>
            <WindowUnit position={[x, y, 2.12]} />
            <WindowUnit position={[x, y, -2.72]} rotation={[0, Math.PI, 0]} />
          </React.Fragment>
        ))
      )}
      {[1.3, 2.85].map((y, fi) =>
        [-1.3, 0.7].map((z, ci) => (
          <React.Fragment key={`s-${fi}-${ci}`}>
            <WindowUnit position={[3.62, y, z]} rotation={[0, Math.PI / 2, 0]} />
            <WindowUnit position={[-3.62, y, z]} rotation={[0, -Math.PI / 2, 0]} />
          </React.Fragment>
        ))
      )}

      {/* Flagpole with Indonesian Red-White flag */}
      <mesh position={[3.6, 2.4, 3.2]}>
        <cylinderGeometry args={[0.05, 0.07, 4.8, 8]} />
        <meshStandardMaterial color="#C8D0D2" metalness={0.35} roughness={0.4} />
      </mesh>
      <mesh position={[4.05, 4.5, 3.2]}>
        <boxGeometry args={[0.85, 0.28, 0.04]} />
        <meshStandardMaterial color="#E04E48" />
      </mesh>
      <mesh position={[4.05, 4.22, 3.2]}>
        <boxGeometry args={[0.85, 0.28, 0.04]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>

      {/* Mini courtyard garden hedges */}
      {[-2.8, 2.8].map((hx, i) => (
        <mesh key={i} position={[hx, 0.35, 3.5]} castShadow>
          <boxGeometry args={[2.2, 0.55, 0.6]} />
          <meshStandardMaterial color="#7CB98F" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function LibraryBuilding() {
  return (
    <group>
      {/* Stone plaza base */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[8.8, 0.16, 7.6]} />
        <meshStandardMaterial color="#E5E8E6" roughness={0.8} />
      </mesh>

      {/* Main building body */}
      <mesh position={[0, 2.6, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[7.8, 5.0, 5.6]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.58} />
      </mesh>

      {/* Roof cornice + skylight atrium */}
      <mesh position={[0, 5.25, -0.2]} castShadow>
        <boxGeometry args={[8.2, 0.4, 6.0]} />
        <meshStandardMaterial color="#DDE2E0" roughness={0.65} />
      </mesh>
      <mesh position={[0, 5.65, -0.2]}>
        <boxGeometry args={[6.4, 0.35, 4.2]} />
        <meshStandardMaterial color="#70B0CE" roughness={0.6} />
      </mesh>
      <mesh position={[0, 6.05, -0.2]}>
        <boxGeometry args={[4.4, 0.45, 2.8]} />
        <meshStandardMaterial color="#8BC9DE" roughness={0.15} transparent opacity={0.86} />
      </mesh>

      {/* Grand entrance colonnade */}
      {[-2.1, -0.7, 0.7, 2.1].map((x, i) => (
        <group key={i} position={[x, 0, 2.95]}>
          <mesh position={[0, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 4.0, 10]} />
            <meshStandardMaterial color="#FAFBF9" />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.55, 0.35, 0.55]} />
            <meshStandardMaterial color="#70B0CE" />
          </mesh>
          <mesh position={[0, 4.05, 0]}>
            <boxGeometry args={[0.52, 0.22, 0.52]} />
            <meshStandardMaterial color="#70B0CE" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.35, 2.9]} castShadow>
        <boxGeometry args={[5.4, 0.35, 0.9]} />
        <meshStandardMaterial color="#DDE2E0" />
      </mesh>

      {/* Blue portal & glass doors */}
      <mesh position={[0, 1.5, 2.62]}>
        <boxGeometry args={[2.8, 2.8, 0.1]} />
        <meshStandardMaterial color="#70B0CE" />
      </mesh>
      <mesh position={[0, 1.35, 2.68]}>
        <boxGeometry args={[1.9, 2.4, 0.06]} />
        <meshStandardMaterial color="#9BD4E4" roughness={0.1} />
      </mesh>

      {/* Steps */}
      <mesh position={[0, 0.18, 3.25]}>
        <boxGeometry args={[4.8, 0.22, 0.9]} />
        <meshStandardMaterial color="#D5DCDA" />
      </mesh>

      {/* 4-sided tall reading room windows */}
      {[-2.9, 2.9].map((x) =>
        [1.4, 3.5].map((y, f) => (
          <React.Fragment key={`lib-fb-${x}-${f}`}>
            <WindowUnit position={[x, y, 2.62]} w={0.85} h={1.35} />
            <WindowUnit position={[x, y, -3.02]} rotation={[0, Math.PI, 0]} w={0.85} h={1.35} />
          </React.Fragment>
        ))
      )}
      {[-1.5, 0.2, 1.9].map((z, idx) =>
        [1.4, 3.5].map((y, f) => (
          <React.Fragment key={`lib-s-${idx}-${f}`}>
            <WindowUnit position={[3.92, y, z - 0.2]} rotation={[0, Math.PI / 2, 0]} w={0.82} h={1.35} />
            <WindowUnit position={[-3.92, y, z - 0.2]} rotation={[0, -Math.PI / 2, 0]} w={0.82} h={1.35} />
          </React.Fragment>
        ))
      )}
    </group>
  )
}

function ScienceCenter() {
  return (
    <group>
      {/* Tech plaza */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[4.6, 4.8, 0.12, 24]} />
        <meshStandardMaterial color="#E5E9EA" roughness={0.7} />
      </mesh>

      {/* White rotunda base */}
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.35, 3.55, 2.5, 24]} />
        <meshStandardMaterial color="#FAFBF9" roughness={0.55} />
      </mesh>

      {/* Mint & cyan illuminated tech rings */}
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[3.42, 3.42, 0.24, 24]} />
        <meshStandardMaterial color="#7FC3A8" />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[3.35, 3.35, 0.12, 24]} />
        <meshStandardMaterial color="#88D6EB" emissive="#5BBCD6" emissiveIntensity={0.35} />
      </mesh>

      {/* Planetarium dome */}
      <mesh position={[0, 2.7, 0]} castShadow>
        <sphereGeometry args={[3.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6AA9C9" roughness={0.35} metalness={0.15} />
      </mesh>

      {/* Observatory telescope turret */}
      <mesh position={[1.4, 4.7, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.56, 1.2, 14]} />
        <meshStandardMaterial color="#FAFBF9" />
      </mesh>
      <mesh position={[1.7, 5.2, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.14, 0.18, 0.9, 10]} />
        <meshStandardMaterial color="#48545A" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Front glass entrance pavilion */}
      <mesh position={[0, 1.2, 3.45]} castShadow>
        <boxGeometry args={[2.5, 2.2, 0.9]} />
        <meshStandardMaterial color="#88C8DC" roughness={0.12} />
      </mesh>
      <mesh position={[0, 2.38, 3.55]}>
        <boxGeometry args={[2.8, 0.18, 1.1]} />
        <meshStandardMaterial color="#7FC3A8" />
      </mesh>

      {/* Orbital golden atom sculpture */}
      <mesh position={[0, 6.2, 0]} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.25, 0.08, 8, 28]} />
        <meshStandardMaterial color="#F6D982" metalness={0.25} roughness={0.3} />
      </mesh>
      <mesh position={[0, 6.2, 0]} rotation={[Math.PI / 3, Math.PI / 2, 0]}>
        <torusGeometry args={[1.25, 0.08, 8, 28]} />
        <meshStandardMaterial color="#F6D982" metalness={0.25} roughness={0.3} />
      </mesh>
      <mesh position={[0, 6.2, 0]}>
        <sphereGeometry args={[0.3, 14, 10]} />
        <meshStandardMaterial color="#E88C87" emissive="#E88C87" emissiveIntensity={0.2} />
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
      markerRef.current.position.y = position.y + 8.8 + Math.sin(t * 2.5) * 0.45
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
        <mesh ref={ringRef} position={[position.x, 0.08, position.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.6, 5.9, 32]} />
          <meshBasicMaterial color="#F6D982" transparent opacity={0.62} side={THREE.DoubleSide} />
        </mesh>
      )}

      {active && (
        <mesh ref={markerRef} position={[position.x, position.y + 8.8, position.z]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial color="#E88C87" emissive="#E88C87" emissiveIntensity={0.3} />
        </mesh>
      )}

      {active && (
        <Html zIndexRange={[20, 0]} position={[position.x, position.y + 10.8, position.z]} center>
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
  const inMenu = useGameStore(s => s.gameState === 'MAIN_MENU')
  const getMissionForDest = (destId: string) => missionForDestination(missions, destId)

  return (
    <group>
      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[DESTINATIONS[0].position.x, 0, DESTINATIONS[0].position.z]}>
        <SchoolBuilding />
      </group>

      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[DESTINATIONS[1].position.x, 0, DESTINATIONS[1].position.z]}>
        <LibraryBuilding />
      </group>

      <group scale={[LANDMARK_SCALE, 0.85, LANDMARK_SCALE]} position={[DESTINATIONS[2].position.x, 0, DESTINATIONS[2].position.z]}>
        <ScienceCenter />
      </group>

      {!inMenu && DESTINATIONS.map((dest) => {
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
