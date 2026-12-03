import React, { useMemo } from 'react'
import * as THREE from 'three'

// Road layout constants
export const ROAD_WIDTH = 4
export const BLOCK_SIZE = 14

// Color palette
const C = {
  ground: '#DCE2E1',
  road: '#B8C0BF',
  roadLine: '#F7F8F7',
  sidewalk: '#E8ECEB',
  grass: '#B8DECC',
}

function Road({ from, to, width = ROAD_WIDTH }: { from: [number, number]; to: [number, number]; width?: number }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const len = Math.sqrt(dx * dx + dz * dz)
  const cx = (from[0] + to[0]) / 2
  const cz = (from[1] + to[1]) / 2
  const angle = Math.atan2(dz, dx)

  return (
    <group position={[cx, 0.01, cz]} rotation={[0, -angle, 0]}>
      {/* Road surface */}
      <mesh receiveShadow>
        <boxGeometry args={[len, 0.05, width]} />
        <meshLambertMaterial color={C.road} />
      </mesh>
      {/* Center dashed line */}
      {Array.from({ length: Math.floor(len / 3) }).map((_, i) => (
        <mesh key={i} position={[(i - Math.floor(len / 3) / 2) * 3, 0.04, 0]}>
          <boxGeometry args={[1.2, 0.02, 0.15]} />
          <meshLambertMaterial color={C.roadLine} />
        </mesh>
      ))}
    </group>
  )
}

function Building({
  position,
  size,
  color,
  roofColor,
  floors = 1,
}: {
  position: [number, number, number]
  size: [number, number]
  color: string
  roofColor: string
  floors?: number
}) {
  const height = 2.5 * floors
  return (
    <group position={position}>
      {/* Base */}
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <boxGeometry args={[size[0], height, size[1]]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, height + 0.3, 0]}>
        <boxGeometry args={[size[0] + 0.2, 0.3, size[1] + 0.2]} />
        <meshLambertMaterial color={roofColor} />
      </mesh>
      {/* Windows */}
      {Array.from({ length: floors }).map((_, fi) =>
        [[-size[0] / 4, 0], [size[0] / 4, 0]].map(([wx], wi) => (
          <mesh key={`${fi}-${wi}`}
            position={[wx, fi * 2.5 + 1.2, size[1] / 2 + 0.01]}>
            <boxGeometry args={[0.6, 0.6, 0.05]} />
            <meshLambertMaterial color="#A9D9EE" />
          </mesh>
        ))
      )}
    </group>
  )
}

function LowPolyTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Trunk */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 5]} />
        <meshLambertMaterial color="#8B6914" />
      </mesh>
      {/* Foliage layers */}
      <mesh position={[0, 1.8, 0]}>
        <coneGeometry args={[1, 1.4, 6]} />
        <meshLambertMaterial color="#5BC49A" />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <coneGeometry args={[0.75, 1.1, 6]} />
        <meshLambertMaterial color="#A8DCC7" />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <coneGeometry args={[0.45, 0.8, 5]} />
        <meshLambertMaterial color="#7DD4B2" />
      </mesh>
    </group>
  )
}

function StreetLight({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 3, 5]} />
        <meshLambertMaterial color="#B0B8B4" />
      </mesh>
      <mesh position={[0.3, 3, 0]}>
        <boxGeometry args={[0.6, 0.1, 0.1]} />
        <meshLambertMaterial color="#B0B8B4" />
      </mesh>
      <mesh position={[0.6, 3, 0]}>
        <sphereGeometry args={[0.18, 6, 5]} />
        <meshLambertMaterial color="#FFE58A" emissive="#FFE58A" emissiveIntensity={0.5} />
      </mesh>
    </group>
  )
}

function NPC({ position, color = '#F28D82' }: { position: [number, number, number]; color?: string }) {
  return (
    <group position={position} scale={[0.4, 0.4, 0.4]}>
      {/* Body */}
      <mesh position={[0, 1.2, 0]}>
        <capsuleGeometry args={[0.3, 0.9, 4, 6]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.35, 8, 6]} />
        <meshLambertMaterial color="#FDDBB4" />
      </mesh>
    </group>
  )
}

export default function CityGround() {
  const B = BLOCK_SIZE
  const H = B / 2

  return (
    <group>
      {/* Ground base */}
      <mesh receiveShadow position={[0, -0.1, 0]}>
        <boxGeometry args={[80, 0.2, 80]} />
        <meshLambertMaterial color={C.ground} />
      </mesh>

      {/* Grass patches */}
      {[[-20, -20], [20, -20], [-20, 20], [20, 20]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.01, z]} receiveShadow>
          <boxGeometry args={[12, 0.08, 12]} />
          <meshLambertMaterial color={C.grass} />
        </mesh>
      ))}

      {/* ── Road network ── */}
      {/* Main horizontal road (center) */}
      <Road from={[-35, 0]} to={[35, 0]} />
      {/* Main vertical road (center) */}
      <Road from={[0, -35]} to={[0, 35]} />
      {/* North horizontal road */}
      <Road from={[-35, -B]} to={[35, -B]} />
      {/* South horizontal road */}
      <Road from={[-35, B]} to={[35, B]} />
      {/* West vertical road */}
      <Road from={[-B, -35]} to={[-B, 35]} />
      {/* East vertical road */}
      <Road from={[B, -35]} to={[B, 35]} />

      {/* Intersection squares */}
      {[
        [0, 0], [-B, 0], [B, 0], [0, -B], [0, B],
        [-B, -B], [B, -B], [-B, B], [B, B],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.02, z]} receiveShadow>
          <boxGeometry args={[ROAD_WIDTH, 0.06, ROAD_WIDTH]} />
          <meshLambertMaterial color={C.road} />
        </mesh>
      ))}

      {/* ── Buildings (decorative, kept OUT of destination blocks) ── */}
      {/* SW block (free for decoration) */}
      <Building position={[-19, 0, 19]} size={[4, 5]} color="#FFD6A5" roofColor="#E8A020" floors={2} />
      <Building position={[-23, 0, 22]} size={[3, 3]} color="#F7F8F7" roofColor="#F28D82" floors={1} />
      <Building position={[-22, 0, 19]} size={[3, 2]} color="#C8B8F0" roofColor="#9888E0" floors={1} />
      {/* Inner blocks near the center intersection */}
      <Building position={[7, 0, -8]} size={[3, 3]} color="#F7F8F7" roofColor="#A9D9EE" floors={1} />
      <Building position={[-7, 0, -8]} size={[3, 3]} color="#C8B8F0" roofColor="#A888E0" floors={1} />
      <Building position={[7, 0, 8]} size={[3, 3]} color="#FFD6A5" roofColor="#E8A020" floors={1} />
      {/* Blocks adjacent to the map edge, mid segments */}
      <Building position={[-21, 0, -7]} size={[3, 3]} color="#F7F8F7" roofColor="#A8DCC7" floors={1} />
      <Building position={[-21, 0, 7]} size={[3, 3]} color="#A9D9EE" roofColor="#6BB5D8" floors={2} />
      <Building position={[21, 0, -7]} size={[3, 3]} color="#F7F8F7" roofColor="#F28D82" floors={1} />
      <Building position={[21, 0, 7]} size={[3, 3]} color="#FFE58A" roofColor="#E8A020" floors={2} />
      <Building position={[-7, 0, -21]} size={[3, 3]} color="#A8DCC7" roofColor="#5BC49A" floors={1} />
      <Building position={[7, 0, -21]} size={[3, 3]} color="#F7F8F7" roofColor="#A9D9EE" floors={2} />
      <Building position={[-7, 0, 21]} size={[3, 3]} color="#FFD6A5" roofColor="#E8A020" floors={1} />
      <Building position={[7, 0, 21]} size={[3, 3]} color="#C8B8F0" roofColor="#9888E0" floors={1} />

      {/* ── Trees ── */}
      {[
        [-11, -11], [11, -11], [-11, 11], [11, 11],
        [-24, -5], [-24, 5], [24, -5], [24, 5],
        [-5, -24], [5, -24], [-5, 24], [5, 24],
        [-26, -26], [26, -26], [-26, 26], [26, 26],
        [3, -6], [10, 10], [10, 4],
      ].map(([x, z], i) => (
        <LowPolyTree key={i} position={[x, 0, z]} />
      ))}

      {/* ── Street lights ── */}
      {[
        [-2, -10], [2, -10], [-2, 10], [2, 10],
        [-10, -2], [-10, 2], [10, -2], [10, 2],
        [-2, -24], [2, -24], [-2, 24], [2, 24],
        [-24, -2], [-24, 2], [24, -2], [24, 2],
      ].map(([x, z], i) => (
        <StreetLight key={i} position={[x, 0, z]} />
      ))}

      {/* ── Pedestrian NPCs ── */}
      <NPC position={[-5, 0, -3]} color="#F28D82" />
      <NPC position={[5, 0, 3]} color="#A9D9EE" />
      <NPC position={[3, 0, -5]} color="#FFE58A" />
      <NPC position={[-8, 0, -1]} color="#C8B8F0" />
      <NPC position={[9, 0, 9]} color="#A8DCC7" />
    </group>
  )
}
