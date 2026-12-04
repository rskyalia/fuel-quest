import * as THREE from 'three'
import type { NPCVehicleState, NPCVehicleType, TrafficDensity } from '../types'
import {
  LANE_OFFSET,
  ROAD_NODE_LIST,
  ROAD_NODES,
  getRightLanePoint,
} from './roadNetwork'
import { shouldNPCStop } from './trafficLightSystem'

export const TRAFFIC_COUNTS: Record<TrafficDensity, number> = {
  low: 6,
  medium: 14,
  high: 22,
}

export const MAX_TRAFFIC_POOL = 22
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
    colors: ['#E88C87', '#85B8D1', '#A8CDBB', '#F4F5F3'],
  },
  taxi: {
    length: 2.8,
    width: 1.55,
    maxSpeed: 6.8,
    colors: ['#F6D982'],
  },
  family: {
    length: 3.1,
    width: 1.65,
    maxSpeed: 5.8,
    colors: ['#A8CDBB', '#85B8D1', '#F4F5F3', '#E88C87'],
  },
  van: {
    length: 3.4,
    width: 1.72,
    maxSpeed: 5.2,
    colors: ['#F4F5F3', '#85B8D1', '#A8CDBB'],
  },
  bus: {
    length: 4.3,
    width: 1.8,
    maxSpeed: 4.6,
    colors: ['#F6D982'],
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

function pickNextNode(prevId: string, currentId: string, blockedEdges?: Set<string>): string {
  const node = ROAD_NODES.get(currentId)
  if (!node || node.neighbors.length === 0) return currentId

  let candidates = node.neighbors.filter((nid) => nid !== prevId)
  if (candidates.length === 0) candidates = [...node.neighbors]

  if (blockedEdges && blockedEdges.size > 0) {
    const unblocked = candidates.filter((nid) => !blockedEdges.has(`${currentId}->${nid}`))
    if (unblocked.length > 0) candidates = unblocked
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

function findSpawnPair(
  playerPos: THREE.Vector3,
  existing: NPCVehicleState[],
  blockedEdges?: Set<string>
): { fromId: string; toId: string; x: number; z: number; rot: number } | null {
  const candidates = ROAD_NODE_LIST.filter((n) => {
    const d = Math.hypot(n.pos.x - playerPos.x, n.pos.z - playerPos.z)
    return d >= MIN_SPAWN_DIST && d <= MAX_SPAWN_DIST
  })
  const pool = candidates.length > 0 ? candidates : ROAD_NODE_LIST

  for (let attempt = 0; attempt < 16; attempt++) {
    const from = pool[Math.floor(Math.random() * pool.length)]
    const neighbors = from.neighbors.filter(
      (nid) => !blockedEdges?.has(`${from.id}->${nid}`)
    )
    if (neighbors.length === 0) continue
    const toId = neighbors[Math.floor(Math.random() * neighbors.length)]
    const to = ROAD_NODES.get(toId)!
    const lanePt = getRightLanePoint(from.pos, to.pos, LANE_OFFSET)
    const midX = (from.pos.x + lanePt.x) * 0.5 + (lanePt.x - to.pos.x) * 0.5
    const midZ = (from.pos.z + lanePt.z) * 0.5 + (lanePt.z - to.pos.z) * 0.5

    // Avoid overlapping existing NPCs or player
    if (Math.hypot(midX - playerPos.x, midZ - playerPos.z) < 12) continue
    let crowded = false
    for (let i = 0; i < existing.length; i++) {
      const other = existing[i]
      if (!other.active) continue
      if (Math.hypot(other.x - midX, other.z - midZ) < 6.5) {
        crowded = true
        break
      }
    }
    if (crowded) continue

    const rot = Math.atan2(to.pos.x - from.pos.x, to.pos.z - from.pos.z)
    return { fromId: from.id, toId, x: midX, z: midZ, rot }
  }
  return null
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
    const isActive = i < activeCount
    const spawn = isActive ? findSpawnPair(playerPos, pool, blockedEdges) : null

    pool.push({
      id: `npc-${i}`,
      type,
      color,
      x: spawn?.x ?? 0,
      z: spawn?.z ?? 0,
      rotation: spawn?.rot ?? 0,
      speed: isActive ? spec.maxSpeed * 0.7 : 0,
      maxSpeed: spec.maxSpeed,
      length: spec.length,
      width: spec.width,
      prevNodeId: spawn?.fromId ?? 'n6_6',
      currentNodeId: spawn?.fromId ?? 'n6_6',
      targetNodeId: spawn?.toId ?? 'n6_7',
      isStopped: false,
      active: Boolean(isActive && spawn),
    })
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
  const clampedDt = Math.min(dt, 0.05)

  for (let i = 0; i < pool.length; i++) {
    const npc = pool[i]
    const shouldBeActive = i < targetCount

    if (!shouldBeActive) {
      npc.active = false
      continue
    }

    // Recycle or spawn if inactive or too far outside camera range
    const distToPlayer = Math.hypot(npc.x - playerPos.x, npc.z - playerPos.z)
    if (!npc.active || distToPlayer > DESPAWN_RADIUS) {
      const spawn = findSpawnPair(playerPos, pool, blockedEdges)
      if (spawn) {
        npc.x = spawn.x
        npc.z = spawn.z
        npc.rotation = spawn.rot
        npc.prevNodeId = spawn.fromId
        npc.currentNodeId = spawn.fromId
        npc.targetNodeId = spawn.toId
        npc.speed = npc.maxSpeed * 0.65
        npc.isStopped = false
        npc.active = true
      } else {
        npc.active = false
      }
      continue
    }

    const fromNode = ROAD_NODES.get(npc.currentNodeId)
    const toNode = ROAD_NODES.get(npc.targetNodeId)
    if (!fromNode || !toNode) {
      npc.active = false
      continue
    }

    const laneTarget = getRightLanePoint(fromNode.pos, toNode.pos, LANE_OFFSET)
    const dx = laneTarget.x - npc.x
    const dz = laneTarget.z - npc.z
    const distToTarget = Math.hypot(dx, dz)

    if (distToTarget < 1.35) {
      const nextId = pickNextNode(npc.currentNodeId, npc.targetNodeId, blockedEdges)
      npc.prevNodeId = npc.currentNodeId
      npc.currentNodeId = npc.targetNodeId
      npc.targetNodeId = nextId
    }

    // Desired direction and heading
    const desiredRot = Math.atan2(dx, dz)
    const rotDiff = Math.atan2(
      Math.sin(desiredRot - npc.rotation),
      Math.cos(desiredRot - npc.rotation)
    )
    npc.rotation += rotDiff * Math.min(1, 7.0 * clampedDt)

    const fwdX = Math.sin(npc.rotation)
    const fwdZ = Math.cos(npc.rotation)

    // Determine target speed based on intersection proximity, other NPCs, and player
    let desiredSpeed = npc.maxSpeed
    if (distToTarget < 4.5 && Math.abs(rotDiff) > 0.25) {
      desiredSpeed = Math.min(desiredSpeed, npc.maxSpeed * 0.55)
    }

    let mustStop = false

    // Check traffic light
    const atRedLight = shouldNPCStop(npc.x, npc.z, fwdX, fwdZ)
    if (atRedLight) {
      mustStop = true
    }

    // Yield / avoid player car ahead
    const pDx = playerPos.x - npc.x
    const pDz = playerPos.z - npc.z
    const pDist = Math.hypot(pDx, pDz)
    if (pDist < 6.5 && pDist > 0.01) {
      const dot = (pDx * fwdX + pDz * fwdZ) / pDist
      if (dot > 0.55) {
        if (pDist < 4.4) {
          mustStop = true
        } else {
          desiredSpeed = Math.min(desiredSpeed, npc.maxSpeed * 0.4)
        }
      }
    }

    // Maintain safe following distance from other NPC vehicles
    for (let j = 0; j < pool.length; j++) {
      if (i === j) continue
      const other = pool[j]
      if (!other.active) continue
      const oDx = other.x - npc.x
      const oDz = other.z - npc.z
      const oDist = Math.hypot(oDx, oDz)
      const minGap = (npc.length + other.length) * 0.5 + 2.4
      if (oDist < minGap + 2.5 && oDist > 0.01) {
        const dot = (oDx * fwdX + oDz * fwdZ) / oDist
        if (dot > 0.65) {
          if (oDist < minGap) {
            mustStop = true
            break
          } else {
            desiredSpeed = Math.min(desiredSpeed, other.speed * 0.85)
          }
        }
      }
    }

    if (mustStop) {
      npc.speed = Math.max(0, npc.speed - 16 * clampedDt)
      npc.isStopped = npc.speed < 0.2
    } else {
      npc.isStopped = false
      const accel = npc.speed < desiredSpeed ? 8.0 : 12.0
      npc.speed += Math.sign(desiredSpeed - npc.speed) * Math.min(Math.abs(desiredSpeed - npc.speed), accel * clampedDt)
    }

    npc.x += fwdX * npc.speed * clampedDt
    npc.z += fwdZ * npc.speed * clampedDt
  }
}
