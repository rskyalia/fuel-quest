import * as THREE from 'three'
import type { BuildingCollider, DistrictInfo, GasStationSpot } from '../types'
import {
  ROUNDABOUTS,
  ROAD_HALF_WIDTH,
  ROAD_LINES,
  distToRoadNetwork,
  isOnRoad,
} from '../systems/roadNetwork'

// ─── Gas Stations across the 13×13 city ──────────────────────────────────────
// Strategic SPBUs positioned to cover different parts of the expanded 13×13 map
// so players never get stranded far from fuel.
export const GAS_STATIONS: GasStationSpot[] = [
  {
    id: 'spbu-central',
    name: 'SPBU EDUCITY Pusat',
    position: new THREE.Vector3(-7, 0, 7),
    radius: 10.5,
  },
  {
    id: 'spbu-north-east',
    name: 'SPBU Timur Laut',
    position: new THREE.Vector3(49, 0, -49),
    radius: 10.5,
  },
  {
    id: 'spbu-south-west',
    name: 'SPBU Barat Daya',
    position: new THREE.Vector3(-49, 0, 49),
    radius: 10.5,
  },
]

// Backwards-compatible primary gas station constants
export const GAS_STATION_POSITION = GAS_STATIONS[0].position
export const GAS_STATION_RADIUS = GAS_STATIONS[0].radius

// ─── 7 City Districts ────────────────────────────────────────────────────────
export const DISTRICTS: DistrictInfo[] = [
  { id: 'center', name: 'Pusat Kota', color: '#85B8D1', minX: -28, maxX: 28, minZ: -28, maxZ: 28 },
  { id: 'gas_station', name: 'Distrik SPBU', color: '#F6D982', minX: -28, maxX: 0, minZ: 0, maxZ: 28 },
  { id: 'school', name: 'Distrik Sekolah', color: '#E88C87', minX: -84, maxX: -28, minZ: -84, maxZ: -14 },
  { id: 'science', name: 'Distrik Sains', color: '#A8CDBB', minX: 14, maxX: 84, minZ: -84, maxZ: 28 },
  { id: 'commercial', name: 'Distrik Komersial', color: '#F4B87A', minX: -84, maxX: -14, minZ: 14, maxZ: 84 },
  { id: 'park', name: 'Distrik Taman', color: '#9DC4A8', minX: -28, maxX: 28, minZ: -84, maxZ: -28 },
  { id: 'residential', name: 'Distrik Perumahan', color: '#B9D6D9', minX: 14, maxX: 84, minZ: 28, maxZ: 84 },
]

export function getDistrictAt(x: number, z: number): DistrictInfo {
  if (x >= -14 && x <= 0 && z >= 0 && z <= 14) return DISTRICTS[1]
  if (x >= -28 && x <= 28 && z >= -28 && z <= 28) return DISTRICTS[0]
  if (x < -14 && z < -14) return DISTRICTS[2]
  if (x > 14 && z < 28) return DISTRICTS[3]
  if (x < -14 && z > 14) return DISTRICTS[4]
  if (x >= -28 && x <= 28 && z < -28) return DISTRICTS[5]
  return DISTRICTS[6]
}

// ─── Drivable Surface & Building Colliders ───────────────────────────────────
// Every block center is at odd multiples of 7: ±7, ±21, ±35, ±49, ±63, ±77
export const BLOCK_CENTERS = [-77, -63, -49, -35, -21, -7, 7, 21, 35, 49, 63, 77] as const

export interface BuildingSpec {
  id: string
  x: number
  z: number
  w: number
  d: number
  floors: number
  bodyColor: string
  accentColor: string
  roofColor: string
  roofStyle: 'gabled' | 'flat' | 'parapet' | 'setback' | 'terrace'
  hasStorefront: boolean
  hasBalcony: boolean
  rotation: number
  district: DistrictInfo['id']
}

// Landmark footprints (for collision + camera occlusion avoidance)
export const LANDMARK_SCALE = 0.54
const LANDMARK_COLLIDERS: BuildingCollider[] = [
  // Destinations
  { id: 'school', x: -35, z: -35, halfW: 3.6, halfD: 3.0, height: 5.0 },
  { id: 'library', x: 35, z: -21, halfW: 4.0, halfD: 3.1, height: 6.0 },
  { id: 'science', x: 49, z: 7, halfW: 3.6, halfD: 3.6, height: 6.2 },
  { id: 'hospital', x: -63, z: -63, halfW: 4.2, halfD: 3.6, height: 7.5 },
  { id: 'museum', x: 63, z: -63, halfW: 4.4, halfD: 3.8, height: 9.0 },
  // Special civic landmarks
  { id: 'mall', x: -49, z: 35, halfW: 4.2, halfD: 3.6, height: 6.4 },
  { id: 'stadium', x: 63, z: 63, halfW: 4.6, halfD: 4.6, height: 4.2 },
  { id: 'police', x: -21, z: 7, halfW: 3.5, halfD: 2.6, height: 5.4 },
  { id: 'post', x: 7, z: 21, halfW: 3.1, halfD: 2.6, height: 4.4 },
  { id: 'cityhall', x: 7, z: -7, halfW: 3.6, halfD: 3.6, height: 7.2 },
  // Gas stations (building behind canopy + pump pillars, leave driveway accessible)
  ...GAS_STATIONS.map((gs) => ({
    id: `${gs.id}-office`,
    x: gs.position.x,
    z: gs.position.z + 3.6 * LANDMARK_SCALE,
    halfW: 3.0,
    halfD: 1.3,
    height: 3.1,
  })),
]

// Reserved blocks that hold landmarks, parks, fountains, or SPBUs
const RESERVED_BLOCKS = new Set<string>([
  '-35,-35', // School
  '35,-21',  // Library
  '49,7',    // Science center
  '-63,-63', // Hospital
  '63,-63',  // Museum
  '-49,35',  // Mall
  '63,63',   // Stadium
  '-21,7',   // Police
  '7,21',    // Post office
  '7,-7',    // City hall
  '-7,7',    // SPBU Central
  '49,-49',  // SPBU NE
  '-49,49',  // SPBU SW
  '-7,-35',  // Park fountain 1
  '7,-49',   // Park lake / plaza
  '-7,-63',  // Park pavilion
  '-35,21',  // Commercial fountain plaza
  '-21,-7',  // Central plaza grass
])

const PALETTE_BY_DISTRICT: Record<DistrictInfo['id'], string[]> = {
  residential: ['#7FC3A8', '#70B0CE', '#F0CB6E', '#E47E78'],
  school: ['#E47E78', '#70B0CE', '#F0CB6E'],
  commercial: ['#F0A969', '#E47E78', '#70B0CE', '#F0CB6E'],
  center: ['#6AA9C9', '#7FC3A8', '#E47E78'],
  science: ['#7FC3A8', '#6AA9C9', '#99C7D4'],
  park: ['#7FC3A8', '#8CC49B'],
  gas_station: ['#F0CB6E', '#E47E78'],
}

const BODY_TINTS = ['#FFF2D5', '#E3F2F1', '#FFDBC1', '#D7E5F4']
const GABLE_ROOF_COLORS = ['#DC7E74', '#6E9DBB', '#7BB397', '#DFB662']

// Deterministic hash so city layout never shifts between renders
function blockHash(bx: number, bz: number): number {
  const n = Math.imul(bx + 131, 73856093) ^ Math.imul(bz + 257, 19349663)
  return Math.abs(n ^ (n >>> 13))
}

function buildingClearsRoads(cx: number, cz: number, hw: number, hd: number): boolean {
  const minClear = ROAD_HALF_WIDTH + 0.6
  const checkPts: [number, number][] = [
    [cx, cz],
    [cx - hw, cz - hd],
    [cx + hw, cz - hd],
    [cx - hw, cz + hd],
    [cx + hw, cz + hd],
    [cx, cz - hd],
    [cx, cz + hd],
    [cx - hw, cz],
    [cx + hw, cz],
  ]
  for (let i = 0; i < checkPts.length; i++) {
    const [px, pz] = checkPts[i]
    if (distToRoadNetwork(px, pz) < minClear) return false
    for (let r = 0; r < ROUNDABOUTS.length; r++) {
      const rb = ROUNDABOUTS[r]
      if (Math.hypot(px - rb.x, pz - rb.z) < rb.outerRadius + 0.8) return false
    }
  }
  return true
}

export const PROCEDURAL_BUILDINGS: BuildingSpec[] = (() => {
  const list: BuildingSpec[] = []
  for (const bx of BLOCK_CENTERS) {
    for (const bz of BLOCK_CENTERS) {
      const key = `${bx},${bz}`
      if (RESERVED_BLOCKS.has(key)) continue

      const district = getDistrictAt(bx, bz)
      const h = blockHash(bx, bz)

      // Park district keeps ~65% open green space
      if (district.id === 'park' && h % 3 !== 0) continue
      // Leave occasional small pocket parks (~18% of outer blocks)
      if (district.id !== 'center' && h % 7 === 0) continue

      const colors = PALETTE_BY_DISTRICT[district.id]
      const accentColor = colors[h % colors.length]
      const bodyColor = BODY_TINTS[(h >> 1) % BODY_TINTS.length]
      const roofColor = GABLE_ROOF_COLORS[(h >> 4) % GABLE_ROOF_COLORS.length]

      const isTall = district.id === 'center' || district.id === 'commercial' || district.id === 'science'
      const floors = district.id === 'residential'
        ? 1 + (h % 2)
        : district.id === 'center'
          ? 2 + (h % 3)
          : isTall
            ? 2 + (h % 2)
            : 1 + (h % 2)

      let roofStyle: BuildingSpec['roofStyle']
      if (district.id === 'residential' || (district.id === 'park' && floors <= 2)) {
        roofStyle = h % 3 === 0 ? 'terrace' : 'gabled'
      } else if (floors >= 3) {
        roofStyle = h % 2 === 0 ? 'setback' : 'parapet'
      } else {
        const opts: BuildingSpec['roofStyle'][] = ['flat', 'parapet', 'terrace']
        roofStyle = opts[(h >> 2) % opts.length]
      }

      const w = 3.4 + ((h >> 3) % 3) * 0.24
      const d = 3.3 + ((h >> 5) % 3) * 0.24
      const rot = ((h >> 7) % 4) * (Math.PI / 2)
      const rotated = Math.round(Math.abs(Math.sin(rot))) === 1
      const hw = (rotated ? d : w) / 2
      const hd = (rotated ? w : d) / 2

      // Ensure building sits cleanly outside curved roads, S-curves, U-turns & roundabouts
      let placeX = bx
      let placeZ = bz
      if (!buildingClearsRoads(placeX, placeZ, hw, hd)) {
        const nudges: [number, number][] = [
          [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4],
          [1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2],
        ]
        let found = false
        for (const [nx, nz] of nudges) {
          if (buildingClearsRoads(bx + nx, bz + nz, hw, hd)) {
            placeX = bx + nx
            placeZ = bz + nz
            found = true
            break
          }
        }
        if (!found) continue
      }

      list.push({
        id: `b_${bx}_${bz}`,
        x: placeX,
        z: placeZ,
        w,
        d,
        floors,
        bodyColor,
        accentColor,
        roofColor,
        roofStyle,
        hasStorefront: district.id === 'commercial' || district.id === 'center' || (h % 4 === 0),
        hasBalcony: district.id === 'residential' || (floors >= 2 && h % 5 === 0),
        rotation: rot,
        district: district.id,
      })
    }
  }
  return list
})()

export const BUILDING_COLLIDERS: BuildingCollider[] = [
  ...LANDMARK_COLLIDERS.map(b => ({ ...b, halfW: b.halfW * LANDMARK_SCALE, halfD: b.halfD * LANDMARK_SCALE })),
  ...PROCEDURAL_BUILDINGS.map((b) => {
    const rotated = Math.round(Math.abs(Math.sin(b.rotation))) === 1
    return {
      id: b.id,
      x: b.x,
      z: b.z,
      halfW: (rotated ? b.d : b.w) / 2 + 0.15,
      halfD: (rotated ? b.w : b.d) / 2 + 0.15,
      height: b.floors * 2.8 + 0.4,
    }
  }),
]

/** True when (x, z) is on any drivable surface (road corridor or SPBU forecourt). */
export function isDrivableSurface(x: number, z: number): boolean {
  if (isOnRoad(x, z)) return true
  for (let i = 0; i < GAS_STATIONS.length; i++) {
    const gs = GAS_STATIONS[i].position
    // Allow driving onto the front pad of each SPBU (canopy area)
    if (Math.abs(x - gs.x) <= 3 && z >= gs.z - 3 && z <= gs.z + 1.3) {
      return true
    }
  }
  return false
}

/** True when circle (x, z, radius) intersects any building collider. */
export function isBlockedByBuilding(x: number, z: number, radius = 1.0): boolean {
  for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
    const b = BUILDING_COLLIDERS[i]
    if (
      Math.abs(x - b.x) < b.halfW + radius &&
      Math.abs(z - b.z) < b.halfD + radius
    ) {
      return true
    }
  }
  return false
}

/** Checks if a 3D point is inside any building volume (used by chase camera collision). */
export function isPointInsideBuilding(x: number, y: number, z: number, pad = 0.6): boolean {
  for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
    const b = BUILDING_COLLIDERS[i]
    if (
      y <= b.height + 0.4 &&
      Math.abs(x - b.x) <= b.halfW + pad &&
      Math.abs(z - b.z) <= b.halfD + pad
    ) {
      return true
    }
  }
  return false
}

/** Nearest road line coordinate for placing roadside props without clipping roads */
export function isOnAnyRoadLine(coord: number, tolerance = 3.2): boolean {
  for (let i = 0; i < ROAD_LINES.length; i++) {
    if (Math.abs(coord - ROAD_LINES[i]) <= tolerance) return true
  }
  return false
}
