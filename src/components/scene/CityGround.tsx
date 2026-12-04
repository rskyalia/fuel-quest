import React, { useMemo } from 'react'
import * as THREE from 'three'
import { ROAD_LINES } from '../../systems/roadNetwork'

export const ROAD_WIDTH = 4
export const BLOCK_SIZE = 14

// â”€â”€ Shared palette â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const C = {
  ground:    '#E8ECEB',
  road:      '#C8CECE',
  sidewalk:  '#DDE2E0',
  roadLine:  '#F4F5F3',
  white:     '#F4F5F3',
  lightGray: '#DDE2E0',
  cyan:      '#B9D6D9',
  mint:      '#A8CDBB',
  coral:     '#E88C87',
  yellow:    '#F6D982',
  blue:      '#85B8D1',
  dark:      '#48545A',
  grass:     '#C8DDD0',
  trunk:     '#8B7355',
  foliage1:  '#9DC4A8',
  foliage2:  '#B5D4BD',
  lamp:      '#9AABAF',
}

// â”€â”€ Shared geometries (created once) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const boxGeo1    = new THREE.BoxGeometry(1, 1, 1)

// â”€â”€ PBR Material cache (MeshStandardMaterial â€” HD quality) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface MatOpts {
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  roughness?: number
  metalness?: number
}

const matCache = new Map<string, THREE.MeshStandardMaterial>()

function mat(color: string, opts: MatOpts = {}) {
  const key = color + JSON.stringify(opts)
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness:  opts.roughness  ?? 0.75,
      metalness:  opts.metalness  ?? 0.0,
    })
    if (opts.emissive)                  m.emissive.set(opts.emissive)
    if (opts.emissiveIntensity != null) m.emissiveIntensity = opts.emissiveIntensity
    if (opts.transparent)               { m.transparent = true }
    if (opts.opacity != null)           m.opacity = opts.opacity
    matCache.set(key, m)
  }
  return matCache.get(key)!
}

// Pre-baked material presets
const MAT = {
  ground:   () => mat(C.ground,   { roughness: 0.90 }),
  road:     () => mat(C.road,     { roughness: 0.88 }),
  sidewalk: () => mat(C.sidewalk, { roughness: 0.85 }),
  roadLine: () => mat(C.roadLine, { roughness: 0.70 }),
  white:    () => mat(C.white,    { roughness: 0.65 }),
  gray:     () => mat(C.lightGray,{ roughness: 0.70 }),
  cyan:     () => mat(C.cyan,     { roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.88 }),
  mint:     () => mat(C.mint,     { roughness: 0.80 }),
  coral:    () => mat(C.coral,    { roughness: 0.75 }),
  yellow:   () => mat(C.yellow,   { roughness: 0.80 }),
  blue:     () => mat(C.blue,     { roughness: 0.65, metalness: 0.05 }),
  dark:     () => mat(C.dark,     { roughness: 0.70 }),
  grass:    () => mat(C.grass,    { roughness: 0.92 }),
  trunk:    () => mat(C.trunk,    { roughness: 0.90 }),
  foliage1: () => mat(C.foliage1, { roughness: 0.88 }),
  foliage2: () => mat(C.foliage2, { roughness: 0.85 }),
  lamp:     () => mat(C.lamp,     { roughness: 0.55, metalness: 0.25 }),
  lampGlow: () => mat('#F5E8B8',  { roughness: 0.5, emissive: '#F5E8B8', emissiveIntensity: 0.6 }),
  glass:    () => mat(C.cyan,     { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.72 }),
  tileFloor:() => mat('#E8ECEB',  { roughness: 0.55, metalness: 0.02 }),
}

// â”€â”€ Box mesh helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function B({ pos, size, color, castShadow = false, receiveShadow = false, emissive, emissiveIntensity, transparent, opacity }: {
  pos: [number, number, number]
  size: [number, number, number]
  color: string
  castShadow?: boolean
  receiveShadow?: boolean
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
}) {
  return (
    <mesh
      position={pos}
      scale={size}
      geometry={boxGeo1}
      material={mat(color, emissive ? { emissive, emissiveIntensity } : transparent ? { transparent, opacity } : undefined)}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  )
}

// â”€â”€ Road segment â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function RoadSegment({ from, to }: { from: [number, number]; to: [number, number] }) {
  const dx  = to[0] - from[0]
  const dz  = to[1] - from[1]
  const len = Math.sqrt(dx * dx + dz * dz)
  const cx  = (from[0] + to[0]) / 2
  const cz  = (from[1] + to[1]) / 2
  const ang = Math.atan2(dz, dx)
  const isH = Math.abs(dx) > Math.abs(dz)

  const dashes = useMemo(() => {
    const count = Math.floor(len / 3.5)
    return Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count - 0.5
      return t * len
    })
  }, [len])

  return (
    <group position={[cx, 0, cz]} rotation={[0, -ang, 0]}>
      {/* Road surface */}
      <mesh receiveShadow>
        <boxGeometry args={[len, 0.06, ROAD_WIDTH]} />
        <meshStandardMaterial color={C.road} roughness={0.88} metalness={0.0} />
      </mesh>
      {/* Sidewalk L */}
      <mesh position={[0, 0.03, ROAD_WIDTH / 2 + 0.75]} receiveShadow>
        <boxGeometry args={[len, 0.06, 1.5]} />
        <meshStandardMaterial color={C.sidewalk} roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Sidewalk R */}
      <mesh position={[0, 0.03, -(ROAD_WIDTH / 2 + 0.75)]} receiveShadow>
        <boxGeometry args={[len, 0.06, 1.5]} />
        <meshStandardMaterial color={C.sidewalk} roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Edge lines */}
      <mesh position={[0, 0.065, ROAD_WIDTH / 2 - 0.08]}>
        <boxGeometry args={[len, 0.02, 0.12]} />
        <meshStandardMaterial color={C.roadLine} roughness={0.65} metalness={0.0} />
      </mesh>
      <mesh position={[0, 0.065, -(ROAD_WIDTH / 2 - 0.08)]}>
        <boxGeometry args={[len, 0.02, 0.12]} />
        <meshStandardMaterial color={C.roadLine} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Center dashes */}
      {dashes.map((offset, i) => (
        <mesh key={i} position={[offset, 0.065, 0]}>
          <boxGeometry args={[1.8, 0.02, 0.14]} />
          <meshStandardMaterial color={C.roadLine} roughness={0.65} metalness={0.0} />
        </mesh>
      ))}
    </group>
  )
}

// â”€â”€ Intersection pad with zebra crossings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Intersection({ x, z }: { x: number; z: number }) {
  const stripes = useMemo(() => {
    const r: { ox: number; oz: number; rY: number }[] = []
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    dirs.forEach(([dx, dz]) => {
      for (let i = 0; i < 4; i++) {
        const t = (i - 1.5) * 0.42
        r.push({ ox: dx * (ROAD_WIDTH / 2 + 0.9) + dz * t, oz: dz * (ROAD_WIDTH / 2 + 0.9) + dx * t, rY: Math.atan2(dx, dz) })
      }
    })
    return r
  }, [])

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[ROAD_WIDTH + 3, 0.065, ROAD_WIDTH + 3]} />
        <meshStandardMaterial color={C.road} roughness={0.88} metalness={0.0} />
      </mesh>
      {stripes.map((s, i) => (
        <mesh key={i} position={[s.ox, 0.07, s.oz]}>
          <boxGeometry args={[0.35, 0.02, 1.0]} />
          <meshStandardMaterial color={C.roadLine} roughness={0.65} metalness={0.0} />
        </mesh>
      ))}
    </group>
  )
}

// â”€â”€ MinimalistBuilding â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface BuildingProps {
  x: number; z: number
  w: number; d: number; floors: number
  accentColor?: string
  roofStyle?: 'flat' | 'parapet' | 'equipment'
  hasStorefront?: boolean
  hasBalcony?: boolean
  rotation?: number
}

function MinimalistBuilding({ x, z, w, d, floors, accentColor = C.mint, roofStyle = 'flat', hasStorefront = false, hasBalcony = false, rotation = 0 }: BuildingProps) {
  const h = floors * 2.8
  const ww = Array.from({ length: floors }, (_, fi) => fi)

  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      {/* Main body */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      {/* Base trim */}
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[w + 0.1, 0.24, d + 0.1]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Roof slab */}
      <mesh position={[0, h + 0.18, 0]} castShadow>
        <boxGeometry args={[w + 0.3, 0.3, d + 0.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Roof equipment box */}
      {roofStyle === 'equipment' && (
        <mesh position={[0, h + 0.5, 0]} castShadow>
          <boxGeometry args={[w * 0.4, 0.5, d * 0.4]} />
          <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
        </mesh>
      )}
      {/* Parapet */}
      {roofStyle === 'parapet' && (
        <>
          <mesh position={[0, h + 0.5, d / 2 + 0.1]}>
            <boxGeometry args={[w + 0.3, 0.6, 0.2]} />
            <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
          </mesh>
          <mesh position={[0, h + 0.5, -(d / 2 + 0.1)]}>
            <boxGeometry args={[w + 0.3, 0.6, 0.2]} />
            <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
          </mesh>
        </>
      )}
      {/* Accent stripe */}
      <mesh position={[0, h - 0.6, d / 2 + 0.01]}>
        <boxGeometry args={[w, 0.22, 0.05]} />
        <meshStandardMaterial color={accentColor} />
      </mesh>
      {/* Windows front face */}
      {ww.map((fi) => {
        const cols = Math.max(1, Math.floor(w / 2.2))
        return Array.from({ length: cols }, (_, ci) => {
          const wx = (ci - (cols - 1) / 2) * (w / cols)
          const wy = fi * 2.8 + 1.5
          return (
            <group key={`${fi}-${ci}`}>
              {/* Window frame */}
              <mesh position={[wx, wy, d / 2 + 0.01]}>
                <boxGeometry args={[0.75, 0.9, 0.06]} />
                <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
              </mesh>
              {/* Glass */}
              <mesh position={[wx, wy, d / 2 + 0.04]}>
                <boxGeometry args={[0.58, 0.72, 0.04]} />
                <meshStandardMaterial color={C.cyan} roughness={0.08} metalness={0.08} transparent opacity={0.80} />
              </mesh>
            </group>
          )
        })
      })}
      {/* Storefront */}
      {hasStorefront && (
        <>
          <mesh position={[0, 1.1, d / 2 + 0.02]}>
            <boxGeometry args={[w * 0.7, 1.8, 0.07]} />
            <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
          </mesh>
          <mesh position={[0, 2.3, d / 2 + 0.02]}>
            <boxGeometry args={[w * 0.8, 0.5, 0.06]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
        </>
      )}
      {/* Balcony */}
      {hasBalcony && floors > 1 && (
        <mesh position={[0, 2.8 + 0.15, d / 2 + 0.5]}>
          <boxGeometry args={[w * 0.6, 0.12, 1.0]} />
          <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
        </mesh>
      )}
    </group>
  )
}

// â”€â”€ Tree â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={[s, s, s]}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 1.1, 5]} />
        <meshStandardMaterial color={C.trunk} roughness={0.90} metalness={0.0} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <coneGeometry args={[1.1, 1.5, 6]} />
        <meshStandardMaterial color={C.foliage1} roughness={0.90} metalness={0.0} />
      </mesh>
      <mesh position={[0, 2.9, 0]}>
        <coneGeometry args={[0.75, 1.1, 6]} />
        <meshStandardMaterial color={C.foliage2} roughness={0.90} metalness={0.0} />
      </mesh>
      <mesh position={[0, 3.6, 0]}>
        <coneGeometry args={[0.42, 0.8, 5]} />
        <meshStandardMaterial color={C.foliage1} roughness={0.90} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Street lamp â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function StreetLamp({ x, z, dir = 1 }: { x: number; z: number; dir?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.07, 0.11, 3.8, 6]} />
        <meshStandardMaterial color={C.lamp} roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[dir * 0.4, 3.9, 0]}>
        <boxGeometry args={[0.8, 0.09, 0.09]} />
        <meshStandardMaterial color={C.lamp} roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[dir * 0.82, 3.86, 0]}>
        <sphereGeometry args={[0.19, 7, 6]} />
        <meshStandardMaterial color="#F5E8B8" emissive="#F5E8B8" emissiveIntensity={0.55} />
      </mesh>
    </group>
  )
}

// â”€â”€ NPC Pedestrian â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const NPC_COATS = ['#E8923A', '#7BC47F', '#5B9FD4', '#E8534A', '#B884D4', '#F4B87A']

function NPC({ x, z, rot = 0, ci = 0 }: { x: number; z: number; rot?: number; ci?: number }) {
  const coat = NPC_COATS[ci % NPC_COATS.length]
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]} scale={[0.38, 0.38, 0.38]}>
      {/* Legs */}
      <mesh position={[-0.14, 0.55, 0]}>
        <boxGeometry args={[0.22, 1.1, 0.22]} />
        <meshStandardMaterial color={C.dark} roughness={0.70} metalness={0.0} />
      </mesh>
      <mesh position={[0.14, 0.55, 0]}>
        <boxGeometry args={[0.22, 1.1, 0.22]} />
        <meshStandardMaterial color={C.dark} roughness={0.70} metalness={0.0} />
      </mesh>
      {/* Body */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[0.6, 0.9, 0.42]} />
        <meshStandardMaterial color={coat} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.32, 8, 7]} />
        <meshStandardMaterial color="#F5CFA0" />
      </mesh>
    </group>
  )
}

// â”€â”€ Bench â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Bench({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[1.4, 0.1, 0.42]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      <mesh position={[0, 0.65, -0.17]}>
        <boxGeometry args={[1.4, 0.4, 0.09]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {[-0.5, 0.5].map((ox, i) => (
        <mesh key={i} position={[ox, 0.18, 0]}>
          <boxGeometry args={[0.09, 0.36, 0.42]} />
          <meshStandardMaterial color={C.dark} roughness={0.70} metalness={0.0} />
        </mesh>
      ))}
    </group>
  )
}

// â”€â”€ Planter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Planter({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.35, 0.28, 0.5, 7]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <sphereGeometry args={[0.38, 7, 6]} />
        <meshStandardMaterial color={C.mint} roughness={0.80} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Traffic sign â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function TrafficSign({ x, z, color = C.coral }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 2.2, 5]} />
        <meshStandardMaterial color={C.lamp} roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <boxGeometry args={[0.65, 0.42, 0.07]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 2.4, 0.04]}>
        <boxGeometry args={[0.5, 0.28, 0.04]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Hospital building â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function HospitalBuilding() {
  return (
    <group>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[9, 7, 7]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      <mesh position={[0, 7.2, 0]}>
        <boxGeometry args={[9.3, 0.4, 7.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Blue accent stripe */}
      <mesh position={[0, 5.5, 3.52]}>
        <boxGeometry args={[9, 0.35, 0.08]} />
        <meshStandardMaterial color={C.blue} roughness={0.60} metalness={0.05} />
      </mesh>
      {/* Cross sign */}
      <mesh position={[0, 4.5, 3.6]}>
        <boxGeometry args={[1.1, 0.32, 0.1]} />
        <meshStandardMaterial color="#E44" />
      </mesh>
      <mesh position={[0, 4.5, 3.6]}>
        <boxGeometry args={[0.32, 1.1, 0.1]} />
        <meshStandardMaterial color="#E44" />
      </mesh>
      {/* Windows */}
      {[[-3, 2, 3.52], [-1, 2, 3.52], [1, 2, 3.52], [3, 2, 3.52],
        [-3, 5, 3.52], [-1, 5, 3.52], [1, 5, 3.52], [3, 5, 3.52]].map(([wx, wy, wz], i) => (
        <group key={i}>
          <mesh position={[wx, wy, wz]}>
            <boxGeometry args={[0.9, 1.0, 0.07]} />
            <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
          </mesh>
          <mesh position={[wx, wy, wz + 0.04]}>
            <boxGeometry args={[0.68, 0.78, 0.05]} />
            <meshStandardMaterial color={C.cyan} roughness={0.08} metalness={0.08} transparent opacity={0.80} />
          </mesh>
        </group>
      ))}
      {/* Entrance */}
      <mesh position={[0, 1.3, 3.55]}>
        <boxGeometry args={[2.4, 2.6, 0.1]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
      </mesh>
      {/* Helipad on roof */}
      <mesh position={[0, 7.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.0, 16]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      <mesh position={[0, 7.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.7, 2.0, 16]} />
        <meshStandardMaterial color={C.yellow} roughness={0.80} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Museum building â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MuseumBuilding() {
  return (
    <group>
      <mesh position={[0, 4.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 8, 8]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      {/* Grand columns */}
      {[-4, -2, 0, 2, 4].map((cx, i) => (
        <mesh key={i} position={[cx, 2.5, 4.1]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 5, 8]} />
          <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
        </mesh>
      ))}
      {/* Pediment */}
      <mesh position={[0, 8.5, 0]}>
        <boxGeometry args={[11.4, 0.5, 8.4]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      <mesh position={[0, 9.3, 0]}>
        <coneGeometry args={[6.5, 1.8, 4]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Yellow accent */}
      <mesh position={[0, 7.5, 4.02]}>
        <boxGeometry args={[7, 0.35, 0.08]} />
        <meshStandardMaterial color={C.yellow} roughness={0.80} metalness={0.0} />
      </mesh>
      {/* Entrance steps */}
      {[0.1, 0.35, 0.6].map((sy, i) => (
        <mesh key={i} position={[0, sy, 4.2 + i * 0.4]}>
          <boxGeometry args={[4, 0.25, 0.8]} />
          <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
        </mesh>
      ))}
    </group>
  )
}

// â”€â”€ Mall building â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MallBuilding() {
  return (
    <group>
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 6, 8]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      {/* Coral storefront band */}
      <mesh position={[0, 1.5, 4.02]}>
        <boxGeometry args={[10, 2.5, 0.1]} />
        <meshStandardMaterial color="#FAE0D0" />
      </mesh>
      {/* Glass panels */}
      {[-3.5, -1.2, 1.2, 3.5].map((gx, i) => (
        <mesh key={i} position={[gx, 1.5, 4.08]}>
          <boxGeometry args={[1.8, 2.2, 0.06]} />
          <meshStandardMaterial color={C.cyan} roughness={0.08} metalness={0.08} transparent opacity={0.80} />
        </mesh>
      ))}
      {/* Sign */}
      <mesh position={[0, 5.2, 4.02]}>
        <boxGeometry args={[7, 0.7, 0.1]} />
        <meshStandardMaterial color={C.coral} roughness={0.75} metalness={0.0} />
      </mesh>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[10.3, 0.4, 8.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Stadium building â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function StadiumBuilding() {
  return (
    <group>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[6, 7, 3, 12]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[6.2, 6.2, 0.4, 12]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Roof overhang */}
      <mesh position={[0, 3.8, 0]}>
        <torusGeometry args={[6.0, 0.5, 5, 12]} />
        <meshStandardMaterial color={C.blue} roughness={0.60} metalness={0.05} />
      </mesh>
      {/* Entrance arches */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 7, 1.5, Math.sin(a) * 7]}>
            <boxGeometry args={[1.5, 3, 0.4]} />
            <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
          </mesh>
        )
      })}
    </group>
  )
}

// â”€â”€ Police station â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PoliceBuilding() {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 5, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.3, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Blue stripe */}
      <mesh position={[0, 3.8, 2.52]}>
        <boxGeometry args={[7, 0.3, 0.07]} />
        <meshStandardMaterial color={C.blue} roughness={0.60} metalness={0.05} />
      </mesh>
      {/* Sign */}
      <mesh position={[0, 2.8, 2.6]}>
        <boxGeometry args={[3, 0.55, 0.08]} />
        <meshStandardMaterial color={C.blue} roughness={0.60} metalness={0.05} />
      </mesh>
      {/* Entrance */}
      <mesh position={[0, 1.3, 2.56]}>
        <boxGeometry args={[2, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} roughness={0.08} metalness={0.08} transparent opacity={0.80} />
      </mesh>
    </group>
  )
}

// â”€â”€ Post office â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PostBuilding() {
  return (
    <group>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 4, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.60} metalness={0.0} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <boxGeometry args={[6.3, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Orange/yellow accent */}
      <mesh position={[0, 3.2, 2.52]}>
        <boxGeometry args={[6, 0.3, 0.07]} />
        <meshStandardMaterial color={C.yellow} roughness={0.80} metalness={0.0} />
      </mesh>
      <mesh position={[0, 2.4, 2.6]}>
        <boxGeometry args={[2.5, 0.5, 0.08]} />
        <meshStandardMaterial color="#F4B87A" />
      </mesh>
      <mesh position={[0, 1.3, 2.56]}>
        <boxGeometry args={[2, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

// â”€â”€ Grass patch â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function GrassPatch({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return (
    <mesh position={[x, 0.01, z]} receiveShadow>
      <boxGeometry args={[w, 0.06, d]} />
      <meshStandardMaterial color={C.grass} roughness={0.92} metalness={0.0} />
    </mesh>
  )
}

// â”€â”€ Fountain â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Fountain({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {/* Basin */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[2.0, 2.2, 0.4, 10]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Water */}
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[1.75, 1.75, 0.08, 10]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.75} />
      </mesh>
      {/* Center pillar */}
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 1.2, 7]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
      {/* Top bowl */}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.6, 0.65, 0.3, 8]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} metalness={0.0} />
      </mesh>
    </group>
  )
}

// â”€â”€ Main CityGround â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function CityGround() {
  const RL = ROAD_LINES  // [-42,-28,-14,0,14,28,42]

  // Build all road segments
  const roads = useMemo(() => {
    const segs: { from: [number, number]; to: [number, number] }[] = []
    const lim = RL[RL.length - 1] + 2
    for (const l of RL) {
      segs.push({ from: [-lim, l], to: [lim, l] })   // horizontal
      segs.push({ from: [l, -lim], to: [l, lim] })   // vertical
    }
    return segs
  }, [])

  return (
    <group>
      {/* â”€â”€ Ground plane â”€â”€ */}
      <mesh receiveShadow position={[0, -0.12, 0]}>
        <boxGeometry args={[110, 0.24, 110]} />
        <meshStandardMaterial color={C.ground} roughness={0.90} metalness={0.0} />
      </mesh>

      {/* â”€â”€ Roads â”€â”€ */}
      {roads.map((r, i) => (
        <RoadSegment key={i} from={r.from} to={r.to} />
      ))}

      {/* â”€â”€ Intersections â”€â”€ */}
      {RL.flatMap((z) => RL.map((x) => ({ x, z }))).map(({ x, z }, i) => (
        <Intersection key={i} x={x} z={z} />
      ))}

      {/* â”€â”€ Grass patches between roads â”€â”€ */}
      {/* Inner blocks */}
      {[
        [-21, -21], [21, -21], [-21, 21],  // near destinations
        [-35, 0], [35, 0], [0, -35], [0, 35],
        [-35, 21], [-35, -21], [35, 21], [35, -21],
        [-21, -35], [21, -35], [-21, 35], [21, 35],
      ].map(([x, z], i) => (
        <GrassPatch key={i} x={x} z={z} w={9} d={9} />
      ))}
      {/* Outer corners */}
      {[[-35, -35], [35, -35], [-35, 35], [35, 35]].map(([x, z], i) => (
        <GrassPatch key={`gc${i}`} x={x} z={z} w={10} d={10} />
      ))}

      {/* â”€â”€ DESTINATION buildings (positioned by Destinations.tsx) â”€â”€ */}
      {/* Just grass padding â€” actual buildings rendered separately */}

      {/* â”€â”€ Special buildings â”€â”€ */}
      {/* Hospital at (-35, -35) */}
      <group position={[-35, 0, -35]}>
        <HospitalBuilding />
      </group>
      {/* Museum at (35, -35) */}
      <group position={[35, 0, -35]}>
        <MuseumBuilding />
      </group>
      {/* Mall at (-35, 35) */}
      <group position={[-35, 0, 35]}>
        <MallBuilding />
      </group>
      {/* Stadium at (35, 35) */}
      <group position={[35, 0, 35]}>
        <StadiumBuilding />
      </group>
      {/* Police at (-35, 7) */}
      <group position={[-35, 0, 7]}>
        <PoliceBuilding />
      </group>
      {/* Post office at (7, 35) */}
      <group position={[7, 0, 35]}>
        <PostBuilding />
      </group>

      {/* â”€â”€ Decorative buildings â”€â”€ */}
      {/* NW mid */}
      <MinimalistBuilding x={-21} z={-7} w={4} d={4} floors={2} accentColor={C.blue} hasStorefront />
      <MinimalistBuilding x={-21} z={7} w={5} d={3.5} floors={3} accentColor={C.mint} roofStyle="parapet" />
      <MinimalistBuilding x={-21} z={-35} w={4} d={4} floors={2} accentColor={C.coral} hasBalcony />
      <MinimalistBuilding x={-28} z={-21} w={3.5} d={3.5} floors={1} accentColor={C.yellow} hasStorefront />

      {/* NE mid */}
      <MinimalistBuilding x={21} z={-7} w={4} d={4} floors={2} accentColor={C.coral} hasStorefront />
      <MinimalistBuilding x={21} z={7} w={5} d={3.5} floors={3} accentColor={C.blue} roofStyle="equipment" />
      <MinimalistBuilding x={21} z={-35} w={4} d={3.5} floors={2} accentColor={C.mint} hasBalcony />
      <MinimalistBuilding x={28} z={-21} w={3.5} d={3.5} floors={1} accentColor={C.coral} hasStorefront />

      {/* SW mid */}
      <MinimalistBuilding x={-21} z={21} w={4} d={4} floors={2} accentColor={C.yellow} hasStorefront />
      <MinimalistBuilding x={-7} z={21} w={4} d={4} floors={1} accentColor={C.mint} hasStorefront />
      <MinimalistBuilding x={-21} z={35} w={4} d={4} floors={3} accentColor={C.blue} roofStyle="parapet" />

      {/* SE mid */}
      <MinimalistBuilding x={7} z={21} w={4} d={4} floors={1} accentColor={C.coral} hasStorefront />
      <MinimalistBuilding x={21} z={35} w={4} d={4} floors={2} accentColor={C.yellow} hasBalcony />
      <MinimalistBuilding x={35} z={21} w={4} d={3.5} floors={2} accentColor={C.mint} hasStorefront />

      {/* Inner blocks */}
      <MinimalistBuilding x={-7} z={-7} w={3.5} d={3.5} floors={1} accentColor={C.blue} hasStorefront />
      <MinimalistBuilding x={7} z={-7} w={3.5} d={3.5} floors={2} accentColor={C.coral} roofStyle="equipment" />
      <MinimalistBuilding x={7} z={7} w={3.5} d={3.5} floors={1} accentColor={C.mint} hasStorefront />

      {/* Far outer blocks */}
      <MinimalistBuilding x={-35} z={-7} w={4} d={4} floors={2} accentColor={C.blue} />
      <MinimalistBuilding x={35} z={7} w={4} d={4} floors={2} accentColor={C.coral} />
      <MinimalistBuilding x={-7} z={-21} w={3.5} d={4} floors={2} accentColor={C.yellow} hasStorefront />
      <MinimalistBuilding x={7} z={-21} w={3.5} d={4} floors={3} accentColor={C.mint} roofStyle="parapet" />
      <MinimalistBuilding x={-7} z={21} w={4} d={3.5} floors={1} accentColor={C.coral} hasStorefront />
      <MinimalistBuilding x={7} z={21} w={3.5} d={3.5} floors={2} accentColor={C.blue} />
      <MinimalistBuilding x={-42} z={-21} w={4} d={4} floors={2} accentColor={C.mint} />
      <MinimalistBuilding x={42} z={-21} w={4} d={4} floors={3} accentColor={C.coral} roofStyle="parapet" />
      <MinimalistBuilding x={-42} z={21} w={4} d={4} floors={2} accentColor={C.yellow} hasStorefront />
      <MinimalistBuilding x={42} z={21} w={4} d={4} floors={2} accentColor={C.blue} />
      <MinimalistBuilding x={-21} z={-42} w={4} d={4} floors={1} accentColor={C.coral} hasStorefront />
      <MinimalistBuilding x={21} z={-42} w={4} d={4} floors={2} accentColor={C.mint} />
      <MinimalistBuilding x={-21} z={42} w={4} d={4} floors={2} accentColor={C.yellow} />
      <MinimalistBuilding x={21} z={42} w={4} d={4} floors={1} accentColor={C.blue} hasStorefront />

      {/* â”€â”€ Trees (spread across the expanded city) â”€â”€ */}
      {[
        // Near inner roads
        [-11, -11], [11, -11], [-11, 11], [11, 11],
        // Along outer blocks
        [-24, -5], [-24, 5], [24, -5], [24, 5],
        [-5, -24], [5, -24], [-5, 24], [5, 24],
        // Far blocks
        [-38, -5], [38, -5], [-38, 5], [38, 5],
        [-5, -38], [5, -38], [-5, 38], [5, 38],
        [-38, -24], [38, -24], [-38, 24], [38, 24],
        [-24, -38], [24, -38], [-24, 38], [24, 38],
        // Corner areas
        [-11, -38], [11, -38], [-11, 38], [11, 38],
        [-38, -11], [38, -11], [-38, 11], [38, 11],
        // Near center park
        [-4, -38], [4, -38], [0, -40],
      ].map(([x, z], i) => (
        <Tree key={i} x={x} z={z} s={0.85 + (i % 3) * 0.1} />
      ))}

      {/* â”€â”€ Street lamps â”€â”€ */}
      {[
        // Center roads
        [-2, -10], [2, -10], [-2, 10], [2, 10],
        [-10, -2], [-10, 2], [10, -2], [10, 2],
        // -14/+14 roads
        [-2, -24], [2, -24], [-2, 24], [2, 24],
        [-24, -2], [-24, 2], [24, -2], [24, 2],
        // -28/+28 roads
        [-2, -38], [2, -38], [-2, 38], [2, 38],
        [-38, -2], [-38, 2], [38, -2], [38, 2],
        // Â±42 roads
        [-2, -44], [2, -44], [-2, 44], [2, 44],
        [-44, -2], [-44, 2], [44, -2], [44, 2],
      ].map(([x, z], i) => (
        <StreetLamp key={i} x={x} z={z} dir={x < 0 ? 1 : -1} />
      ))}

      {/* â”€â”€ Traffic signs â”€â”€ */}
      {[
        [-3.5, -12], [3.5, -12], [-3.5, 12], [3.5, 12],
        [-12, -3.5], [-12, 3.5], [12, -3.5], [12, 3.5],
      ].map(([x, z], i) => (
        <TrafficSign key={i} x={x} z={z} color={i % 2 === 0 ? C.blue : C.coral} />
      ))}

      {/* â”€â”€ NPCs (pedestrians) â”€â”€ */}
      {[
        { x: -5, z: -3, rot: 0.3, ci: 0 },
        { x: 5, z: 3, rot: -0.5, ci: 1 },
        { x: 3, z: -5, rot: 1.0, ci: 2 },
        { x: -8, z: -1, rot: 2.5, ci: 3 },
        { x: 9, z: 9, rot: 0.8, ci: 4 },
        { x: -24, z: -1, rot: -0.2, ci: 5 },
        { x: 24, z: 1, rot: 1.5, ci: 0 },
        { x: 1, z: -24, rot: 0.6, ci: 1 },
        { x: -1, z: 24, rot: 2.0, ci: 2 },
        { x: -24, z: -15, rot: -0.8, ci: 3 },
        { x: 24, z: -15, rot: 0.4, ci: 4 },
      ].map((p, i) => (
        <NPC key={i} {...p} />
      ))}

      {/* â”€â”€ Benches â”€â”€ */}
      {[
        [-5, -12], [5, -12], [-5, 12], [5, 12],
        [-12, -5], [-12, 5], [12, -5], [12, 5],
        [-26, -3], [26, -3], [-3, -26], [-3, 26],
      ].map(([x, z], i) => (
        <Bench key={i} x={x} z={z} rot={(i % 4) * Math.PI / 2} />
      ))}

      {/* â”€â”€ Planters â”€â”€ */}
      {[
        [-4, -12], [4, -12], [-4, 12], [4, 12],
        [-12, -4], [-12, 4], [12, -4], [12, 4],
        [-26, 7], [26, 7], [7, -26], [7, 26],
        [-40, -7], [40, -7], [-7, -40], [7, -40],
      ].map(([x, z], i) => (
        <Planter key={i} x={x} z={z} />
      ))}

      {/* â”€â”€ Fountains â”€â”€ */}
      <Fountain x={0} z={-35} />
      <Fountain x={-35} z={21} />

    </group>
  )
}


