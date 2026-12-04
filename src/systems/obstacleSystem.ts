import type {
  CollectibleItem,
  CrossingPedestrian,
  StaticObstacle,
} from '../types'
import { ROAD_LINES, ROAD_NODE_LIST, ROAD_NODES, getNearestNodeId } from './roadNetwork'
import * as THREE from 'three'

// ── Static Obstacles placed on valid road coordinates ────────────────────────
// Barriers/construction are placed on secondary segments so every destination
// and SPBU remains reachable via alternative streets.
export function createStaticObstacles(): StaticObstacle[] {
  const obstacles: StaticObstacle[] = [
    // Traffic cones (slow down temporarily)
    { id: 'cone-1', type: 'cone', x: 1.0, z: -21, rotation: 0, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-2', type: 'cone', x: -14, z: -7, rotation: 0.4, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-3', type: 'cone', x: 28, z: -7, rotation: 0.2, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-4', type: 'cone', x: -28, z: 21, rotation: 0, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-5', type: 'cone', x: 42, z: -35, rotation: 0.3, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-6', type: 'cone', x: -56, z: -49, rotation: 0, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-7', type: 'cone', x: 56, z: 21, rotation: 0.5, radius: 0.75, effect: 'slow', active: true },
    { id: 'cone-8', type: 'cone', x: 14, z: 49, rotation: 0, radius: 0.75, effect: 'slow', active: true },

    // Potholes (suspension shake)
    { id: 'pot-1', type: 'pothole', x: -14, z: 21, rotation: 0.2, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-2', type: 'pothole', x: 14, z: -21, rotation: 0.7, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-3', type: 'pothole', x: -35, z: -14, rotation: 1.1, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-4', type: 'pothole', x: 35, z: 14, rotation: 0.4, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-5', type: 'pothole', x: -49, z: -28, rotation: 0.9, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-6', type: 'pothole', x: 49, z: -14, rotation: 0.5, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-7', type: 'pothole', x: -21, z: 56, rotation: 0.3, radius: 1.05, effect: 'shake', active: true },
    { id: 'pot-8', type: 'pothole', x: 63, z: -42, rotation: 0.6, radius: 1.05, effect: 'shake', active: true },

    // Road barriers (block road segment -> encourage detour)
    { id: 'bar-1', type: 'barrier', x: -21, z: 0, rotation: Math.PI / 2, radius: 1.9, effect: 'block', active: true, label: 'Perbaikan Jalan' },
    { id: 'bar-2', type: 'barrier', x: 14, z: 35, rotation: 0, radius: 1.9, effect: 'block', active: true, label: 'Jalan Ditutup' },
    { id: 'bar-3', type: 'barrier', x: -42, z: 7, rotation: 0, radius: 1.9, effect: 'block', active: true, label: 'Belok Memutar' },
    { id: 'bar-4', type: 'barrier', x: 42, z: -7, rotation: 0, radius: 1.9, effect: 'block', active: true, label: 'Perbaikan Jalan' },

    // Construction zones (block road segment)
    { id: 'con-1', type: 'construction', x: 7, z: -42, rotation: Math.PI / 2, radius: 2.0, effect: 'block', active: true, label: 'Area Proyek' },
    { id: 'con-2', type: 'construction', x: -56, z: -7, rotation: 0, radius: 2.0, effect: 'block', active: true, label: 'Area Proyek' },
    { id: 'con-3', type: 'construction', x: 56, z: 35, rotation: 0, radius: 2.0, effect: 'block', active: true, label: 'Area Proyek' },

    // Fallen objects (box/branch on one side of lane — avoidable!)
    { id: 'fal-1', type: 'fallen', x: -1.1, z: -35, rotation: 0.3, radius: 0.9, effect: 'block', active: true },
    { id: 'fal-2', type: 'fallen', x: 21, z: 1.1, rotation: 0.8, radius: 0.9, effect: 'block', active: true },
    { id: 'fal-3', type: 'fallen', x: -29.1, z: -49, rotation: 0.5, radius: 0.9, effect: 'block', active: true },
    { id: 'fal-4', type: 'fallen', x: 29.1, z: 49, rotation: 1.0, radius: 0.9, effect: 'block', active: true },
  ]
  return obstacles
}

export const STATIC_OBSTACLES: StaticObstacle[] = createStaticObstacles()

/**
 * Returns directed graph edge keys (`fromId->toId` & `toId->fromId`) blocked by
 * full road barriers/construction zones so NPC vehicles steer around them.
 */
export function getBlockedTrafficEdges(): Set<string> {
  const blocked = new Set<string>()
  const pos = new THREE.Vector3()
  for (const obs of STATIC_OBSTACLES) {
    if (obs.type !== 'barrier' && obs.type !== 'construction') continue
    pos.set(obs.x, 0.1, obs.z)
    const nearestId = getNearestNodeId(pos)
    const node = ROAD_NODES.get(nearestId)
    if (!node) continue
    for (const nid of node.neighbors) {
      const nb = ROAD_NODES.get(nid)
      if (!nb) continue
      const midX = (node.pos.x + nb.pos.x) * 0.5
      const midZ = (node.pos.z + nb.pos.z) * 0.5
      if (Math.hypot(midX - obs.x, midZ - obs.z) < 4.5) {
        blocked.add(`${node.id}->${nb.id}`)
        blocked.add(`${nb.id}->${node.id}`)
      }
    }
  }
  return blocked
}

// ── Dynamic Pedestrians at Zebra Crossings ────────────────────────────────────
const PEDESTRIAN_COATS = ['#E8923A', '#7BC47F', '#5B9FD4', '#E88C87', '#B884D4', '#F4B87A']

export function createCrossingPedestrians(): CrossingPedestrian[] {
  const spots: { ix: number; iz: number; axis: 'x' | 'z'; offset: number }[] = [
    { ix: 0, iz: -14, axis: 'x', offset: 3.1 },
    { ix: -14, iz: 0, axis: 'z', offset: -3.1 },
    { ix: 14, iz: 0, axis: 'z', offset: 3.1 },
    { ix: -28, iz: -28, axis: 'x', offset: -3.1 }, // School district crossing
    { ix: -42, iz: -28, axis: 'z', offset: 3.1 },  // School district crossing
    { ix: 28, iz: -14, axis: 'x', offset: 3.1 },   // Library crossing
    { ix: 42, iz: 0, axis: 'z', offset: -3.1 },    // Science district crossing
    { ix: -42, iz: 28, axis: 'x', offset: 3.1 },   // Mall crossing
    { ix: 0, iz: -42, axis: 'x', offset: -3.1 },   // Park crossing
    { ix: 42, iz: 42, axis: 'z', offset: 3.1 },    // Residential crossing
  ]

  return spots.map((s, i) => ({
    id: `ped-${i}`,
    intersectionX: s.ix,
    intersectionZ: s.iz,
    axis: s.axis,
    offset: s.offset,
    phase: i * 1.1,
    speed: 1.15 + (i % 3) * 0.2,
    coatColor: PEDESTRIAN_COATS[i % PEDESTRIAN_COATS.length],
    x: s.ix,
    z: s.iz,
    rotation: 0,
    radius: 0.7,
    active: true,
  }))
}

export function stepCrossingPedestrians(peds: CrossingPedestrian[], elapsed: number): void {
  const span = 2.8
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i]
    const s = Math.sin(elapsed * p.speed + p.phase)
    const dir = Math.cos(elapsed * p.speed + p.phase) >= 0 ? 1 : -1
    if (p.axis === 'x') {
      p.x = p.intersectionX + s * span
      p.z = p.intersectionZ + p.offset
      p.rotation = dir > 0 ? Math.PI / 2 : -Math.PI / 2
    } else {
      p.x = p.intersectionX + p.offset
      p.z = p.intersectionZ + s * span
      p.rotation = dir > 0 ? 0 : Math.PI
    }
  }
}

// ── Collectibles (Coins, Stars, Fuel Canisters) ──────────────────────────────
function isBlockedSpot(x: number, z: number): boolean {
  for (let i = 0; i < STATIC_OBSTACLES.length; i++) {
    const o = STATIC_OBSTACLES[i]
    if (Math.hypot(o.x - x, o.z - z) < o.radius + 1.8) return true
  }
  return false
}

export function createInitialCollectibles(): CollectibleItem[] {
  const items: CollectibleItem[] = []
  let idx = 0

  // Deterministic placement along accessible road midpoints across all districts
  for (let ri = 0; ri < ROAD_LINES.length; ri++) {
    for (let ci = 0; ci < ROAD_LINES.length; ci++) {
      const node = ROAD_NODE_LIST[ri * ROAD_LINES.length + ci]
      const h = Math.abs(Math.imul(ri + 7, 73856093) ^ Math.imul(ci + 13, 19349663))

      // Horizontal midpoint to right neighbor
      if (ci < ROAD_LINES.length - 1 && h % 3 === 0) {
        const x = (ROAD_LINES[ci] + ROAD_LINES[ci + 1]) / 2
        const z = node.pos.z + (h % 2 === 0 ? 0.9 : -0.9)
        if (!isBlockedSpot(x, z)) {
          const kind = idx % 8 === 0 ? 'fuel' : idx % 3 === 0 ? 'star' : 'coin'
          items.push({
            id: `col-${idx++}`,
            type: kind,
            x,
            z,
            amount: kind === 'coin' || kind === 'fuel' ? 5 : 10,
            active: true,
            respawnAt: 0,
          })
        }
      }

      // Vertical midpoint to bottom neighbor
      if (ri < ROAD_LINES.length - 1 && (h >> 2) % 4 === 0) {
        const x = node.pos.x + (h % 2 === 0 ? -0.9 : 0.9)
        const z = (ROAD_LINES[ri] + ROAD_LINES[ri + 1]) / 2
        if (!isBlockedSpot(x, z) && Math.hypot(x, z - 7) > 6) {
          const kind = idx % 7 === 0 ? 'fuel' : idx % 2 === 0 ? 'star' : 'coin'
          items.push({
            id: `col-${idx++}`,
            type: kind,
            x,
            z,
            amount: kind === 'coin' || kind === 'fuel' ? 5 : 10,
            active: true,
            respawnAt: 0,
          })
        }
      }
    }
  }

  return items
}
