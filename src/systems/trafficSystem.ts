import * as THREE from 'three'
import type { NPCVehicleState, NPCVehicleType, TrafficDensity } from '../types'
import {
  ROAD_NODES, ROAD_NODE_LIST, lanePoints, junctionPoints, ROUNDABOUTS,
} from './roadNetwork'
import { signalStopsApproach } from './trafficLightSystem'
import { crossingPedestriansRef } from './vehicleState'

export const TRAFFIC_COUNTS: Record<TrafficDensity, number> = {
  low: 9,
  medium: 18,
  high: 28,
}

export const MAX_TRAFFIC_POOL = TRAFFIC_COUNTS.high
const DESPAWN_RADIUS = 78
const MIN_SPAWN_DIST = 20
const MAX_SPAWN_DIST = 64

const VEHICLE_SPECS: Record<
  NPCVehicleType,
  { length: number; width: number; maxSpeed: number; colors: string[] }
> = {
  car: {
    length: 2.8,
    width: 1.55,
    maxSpeed: 6.4,
    colors: ['#EF5145', '#288BC6', '#27AB8A', '#F4F5F3'],
  },
  taxi: {
    length: 2.8,
    width: 1.55,
    maxSpeed: 6.8,
    colors: ['#FFB51E'],
  },
  family: {
    length: 3.1,
    width: 1.65,
    maxSpeed: 5.8,
    colors: ['#27AB8A', '#288BC6', '#F4F5F3', '#EF5145'],
  },
  van: {
    length: 3.4,
    width: 1.72,
    maxSpeed: 5.2,
    colors: ['#F4F5F3', '#288BC6', '#27AB8A'],
  },
  bus: {
    length: 4.3,
    width: 1.8,
    maxSpeed: 4.6,
    colors: ['#FFB51E'],
  },
}

const VEHICLE_TYPE_POOL: NPCVehicleType[] = [
  'car',
  'taxi',
  'family',
  'car',
  'van',
  'family',
  'bus',
  'car',
  'taxi',
  'van',
]

interface Route {
  points: THREE.Vector3[]
  index: number
  reserved?: string
  crossing: boolean
}

const routes = new WeakMap<NPCVehicleState, Route>()
const rings = new Set(ROUNDABOUTS.map(rb => rb.nodeId))

function pickNextNode(prevId: string, currentId: string, blockedEdges?: Set<string>): string {
  const node = ROAD_NODES.get(currentId)
  if (!node || node.neighbors.length === 0) return currentId

  let candidates = node.neighbors.filter((nid) => nid !== prevId)
  if (candidates.length === 0) candidates = [...node.neighbors]

  if (blockedEdges && blockedEdges.size > 0) {
    const unblocked = candidates.filter((nid) => !blockedEdges.has(`${currentId}->${nid}`))
    if (!unblocked.length) return prevId
    candidates = unblocked
  }

  // Prefer going straight (~55% weight) if a straight continuation exists
  const prevNode = ROAD_NODES.get(prevId)
  if (prevNode && candidates.length > 1) {
    const inDx = Math.sign(node.pos.x - prevNode.pos.x)
    const inDz = Math.sign(node.pos.z - prevNode.pos.z)
    const straight = candidates.find((nid) => {
      const nb = ROAD_NODES.get(nid)!
      return (
        Math.sign(nb.pos.x - node.pos.x) === inDx &&
        Math.sign(nb.pos.z - node.pos.z) === inDz
      )
    })
    if (straight && Math.random() < 0.55) return straight
  }

  return candidates[Math.floor(Math.random() * candidates.length)]
}

function spawn(npc: NPCVehicleState, player: THREE.Vector3, pool: NPCVehicleState[], blocked?: Set<string>) {
  npc.active = false
  const candidates = ROAD_NODE_LIST.filter(n => {
    const d = n.pos.distanceTo(player)
    return n.neighbors.length && !rings.has(n.id) && d >= MIN_SPAWN_DIST && d <= MAX_SPAWN_DIST
  })
  for (let attempt = 0; candidates.length && attempt < 48; attempt++) {
    const from = candidates[Math.floor(Math.random() * candidates.length)]
    const to = from.neighbors[Math.floor(Math.random() * from.neighbors.length)]
    if (rings.has(to) || blocked?.has(from.id + '->' + to)) continue
    const points = lanePoints(from.id, to)
    const index = Math.floor(points.length / 2)
    const a = points[index - 1]
    const b = points[index]
    const pos = a.clone().lerp(b, 0.5)
    if (pos.distanceTo(player) < 12 || pool.some(v => v.active && Math.hypot(v.x - pos.x, v.z - pos.z) < 6.5)) continue
    npc.active = true
    npc.x = pos.x
    npc.z = pos.z
    npc.rotation = Math.atan2(b.x - a.x, b.z - a.z)
    npc.currentNodeId = npc.prevNodeId = from.id
    npc.targetNodeId = to
    npc.speed = 0
    npc.isStopped = false
    routes.set(npc, { points, index, crossing: false })
    return
  }
}

export function createInitialTrafficPool(
  playerPos: THREE.Vector3,
  activeCount: number,
  blockedEdges?: Set<string>
): NPCVehicleState[] {
  const pool: NPCVehicleState[] = []
  for (let i = 0; i < MAX_TRAFFIC_POOL; i++) {
    const type = VEHICLE_TYPE_POOL[i % VEHICLE_TYPE_POOL.length]
    const spec = VEHICLE_SPECS[type]
    const color = spec.colors[i % spec.colors.length]
    const npc: NPCVehicleState = {
      id: 'npc-' + i, type, color, x: 0, z: 0, rotation: 0, speed: 0,
      maxSpeed: spec.maxSpeed, length: spec.length, width: spec.width,
      prevNodeId: '', currentNodeId: '', targetNodeId: '', isStopped: false, active: false,
    }
    if (i < activeCount) spawn(npc, playerPos, pool, blockedEdges)
    pool.push(npc)
  }
  return pool
}

export function stepTrafficPool(
  pool: NPCVehicleState[],
  targetCount: number,
  playerPos: THREE.Vector3,
  dt: number,
  blockedEdges?: Set<string>
): void {
  const delta = Math.min(dt, 0.05)
  for (const [i, npc] of pool.entries()) {
    if (i >= targetCount) {
      npc.active = false
      continue
    }
    const route = routes.get(npc)
    if (!npc.active || !route || Math.hypot(npc.x - playerPos.x, npc.z - playerPos.z) > DESPAWN_RADIUS) {
      spawn(npc, playerPos, pool, blockedEdges)
      continue
    }
    const target = route.points[route.index]
    const dx = target.x - npc.x
    const dz = target.z - npc.z
    const distance = Math.hypot(dx, dz)
    const fx = dx / (distance || 1)
    const fz = dz / (distance || 1)
    const heading = Math.atan2(dx, dz)
    const turn = Math.atan2(Math.sin(heading - npc.rotation), Math.cos(heading - npc.rotation))
    const final = route.index === route.points.length - 1
    const approaching = !route.crossing && final
    let speed = route.crossing || route.points.length > 2 ? npc.maxSpeed * 0.72 : npc.maxSpeed
    let clearance = Infinity

    // One vehicle at a time through the conflict area. Once committed it
    // clears the intersection even when the signal changes mid-turn.
    if (approaching && distance < 5.5 && !route.reserved) {
      const occupied = pool.some(other => other.active && routes.get(other)?.reserved === npc.targetNodeId)
      if (occupied || signalStopsApproach(npc.targetNodeId, fx, fz)) {
        clearance = distance - npc.length / 2 - (rings.has(npc.targetNodeId) ? 0.2 : 1.15)
      } else if (distance <= npc.length / 2 + 1.6) {
        route.reserved = npc.targetNodeId
      }
    }

    const yieldTo = (x: number, z: number, halfLength: number, width: number) => {
      const ahead = (x - npc.x) * fx + (z - npc.z) * fz
      const lateral = Math.abs((x - npc.x) * fz - (z - npc.z) * fx)
      if (ahead > 0 && ahead < 10 && lateral < width) {
        clearance = Math.min(clearance, ahead - halfLength - npc.length / 2 - 0.65)
      }
    }
    yieldTo(playerPos.x, playerPos.z, 1.6, 1.95)
    for (const other of pool) {
      if (!other.active || other === npc) continue
      const aligned = Math.cos(other.rotation - heading)
      if (aligned > 0.5) yieldTo(other.x, other.z, other.length / 2, 1.85)
    }
    for (const p of crossingPedestriansRef.current) {
      if (p.active) yieldTo(p.x, p.z, 0.45, 2.3)
    }

    clearance = Math.max(0, clearance)
    speed = Math.min(speed, Math.sqrt(15 * clearance))
    npc.speed = THREE.MathUtils.clamp(speed, npc.speed - 10 * delta, npc.speed + 4 * delta)
    const travel = Math.min(distance, npc.speed * delta, clearance)
    npc.isStopped = travel < 0.001
    if (travel > 0) npc.rotation += turn * Math.min(1, delta * 14)
    npc.x += fx * travel
    npc.z += fz * travel
    if (distance - travel > 0.001) continue
    route.index++
    if (!final) continue
    if (route.crossing) {
      route.points = lanePoints(npc.currentNodeId, npc.targetNodeId)
      route.reserved = undefined
    } else {
      const next = pickNextNode(npc.currentNodeId, npc.targetNodeId, blockedEdges)
      route.points = junctionPoints(npc.currentNodeId, npc.targetNodeId, next)
      npc.prevNodeId = npc.currentNodeId
      npc.currentNodeId = npc.targetNodeId
      npc.targetNodeId = next
    }
    route.crossing = !route.crossing
    route.index = 1
  }
}
