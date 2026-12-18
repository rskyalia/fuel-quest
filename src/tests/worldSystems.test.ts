import { signalStopsApproach } from '../systems/trafficLightSystem'
import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  CURVED_ROADS,
  ROAD_LINES, ROAD_HALF_WIDTH, lanePoints, junctionPoints,
  ROAD_NODES,
  ROUNDABOUTS,
  MAP_BOUND,
  findPath, findNodePath,
  getNearestNodeId,
  isOnRoad,
} from '../systems/roadNetwork'
import {
  GAS_STATIONS,
  isBlockedByBuilding,
  isDrivableSurface,
} from '../data/cityLayout'
import { DESTINATIONS } from '../data/missions'
import {
  STATIC_OBSTACLES, createCrossingPedestrians, stepCrossingPedestrians,
  createInitialCollectibles,
  getBlockedTrafficEdges,
} from '../systems/obstacleSystem'
import {
  TRAFFIC_COUNTS,
  createInitialTrafficPool,
  stepTrafficPool,
} from '../systems/trafficSystem'

describe('Expanded 13×13 city & road network', () => {
  it('uses the 13×13 road grid (-84 to +84) and 169 connected nodes', () => {
    expect(ROAD_LINES).toEqual([-84, -70, -56, -42, -28, -14, 0, 14, 28, 42, 56, 70, 84])
    expect(ROAD_NODES.size).toBe(169)
    expect(MAP_BOUND).toBeGreaterThan(84)
  })

  it('finds connected road paths from start to all destinations and all SPBUs', () => {
    const startId = getNearestNodeId(new THREE.Vector3(0, 0.1, 7))
    for (const dest of DESTINATIONS) {
      const goalId = getNearestNodeId(dest.position)
      const path = findPath(startId, goalId)
      expect(path.length).toBeGreaterThan(1)
    }
    for (const gs of GAS_STATIONS) {
      const goalId = getNearestNodeId(gs.position)
      const path = findPath(startId, goalId)
      expect(path.length).toBeGreaterThan(0)
    }
  })

  it('prevents buildings from overlapping road centerlines and blocks building interiors', () => {
    expect(isBlockedByBuilding(0, 7, 1.0)).toBe(false)
    expect(isDrivableSurface(0, 7)).toBe(true)
    // School building center at (-35, -35) must block cars
    expect(isBlockedByBuilding(-35, -35, 1.0)).toBe(true)
  })

  it('supports curved roads, S-curves, U-turns, and roundabouts with island exclusion', () => {
    expect(CURVED_ROADS.some((c) => c.kind === 'corner')).toBe(true)
    expect(CURVED_ROADS.some((c) => c.kind === 'scurve')).toBe(true)
    expect(CURVED_ROADS.some((c) => c.kind === 'uturn')).toBe(true)
    expect(ROUNDABOUTS.length).toBeGreaterThanOrEqual(3)

    // Midpoint of every curved road must be drivable
    for (const cr of CURVED_ROADS) {
      expect(cr.points[0]).toEqual(ROAD_NODES.get(cr.fromId)!.pos)
      expect(cr.points.at(-1)).toEqual(ROAD_NODES.get(cr.toId)!.pos)
      const mid = cr.points[Math.floor(cr.points.length / 2)]
      expect(isOnRoad(mid.x, mid.z)).toBe(true)
    }

    // Roundabout ring is drivable, while central fountain island is blocked
    const rb = ROUNDABOUTS[0]
    expect(isOnRoad(rb.x + rb.midRadius, rb.z)).toBe(true)
    expect(isOnRoad(rb.x, rb.z)).toBe(false)
  })
})

describe('NPC traffic, obstacles, and collectibles', () => {
  it('spawns and steps NPC vehicles along roads for all density levels', () => {
    const playerPos = new THREE.Vector3(0, 0.1, 7)
    const blocked = getBlockedTrafficEdges()
    const pool = createInitialTrafficPool(playerPos, TRAFFIC_COUNTS.high, blocked)
    const activeBefore = pool.filter((v) => v.active).length
    expect(activeBefore).toBe(TRAFFIC_COUNTS.high)

    stepTrafficPool(pool, TRAFFIC_COUNTS.medium, playerPos, 0.016, blocked)
    const activeMedium = pool.filter((v) => v.active).length
    expect(activeMedium).toBe(TRAFFIC_COUNTS.medium)
  })

  it('places all collectibles on accessible road corridors and outside buildings', () => {
    const items = createInitialCollectibles()
    expect(items.length).toBeGreaterThan(20)
    for (const item of items) {
      expect(isOnRoad(item.x, item.z)).toBe(true)
      expect(isBlockedByBuilding(item.x, item.z, 0.5)).toBe(false)
    }
  })

  it('includes static obstacles with valid radii and effects', () => {
    expect(STATIC_OBSTACLES.some((o) => o.type === 'cone')).toBe(true)
    expect(STATIC_OBSTACLES.some((o) => o.type === 'pothole')).toBe(true)
    expect(STATIC_OBSTACLES.some((o) => o.type === 'barrier')).toBe(true)
    expect(STATIC_OBSTACLES.some((o) => o.type === 'construction')).toBe(true)
    expect(STATIC_OBSTACLES.some((o) => o.type === 'fallen')).toBe(true)
  })
})

describe('Lane geometry', () => {
  it('uses the approach axis and ignores unsignalled intersections', () => {
    expect(signalStopsApproach('n6_6', 0, 1)).toBe(false)
    expect(signalStopsApproach('n6_6', -1, 0)).toBe(true)
    expect(signalStopsApproach('n1_1', -1, 0)).toBe(false)
  })

  it('routes around closed streets to every mission', () => {
    const blocked = getBlockedTrafficEdges()
    const path = findNodePath('n5_6', 'n4_6', blocked)
    expect(path.length).toBeGreaterThan(2)
    for (const dest of DESTINATIONS) {
      const route = findNodePath('n6_6', getNearestNodeId(dest.position), blocked)
      expect(route.length).toBeGreaterThan(0)
      for (let i = 1; i < route.length; i++) {
        expect(blocked.has(route[i - 1] + '->' + route[i])).toBe(false)
      }
    }
  })

  it('keeps both lanes and every junction turn on asphalt', () => {
    expect(ROAD_HALF_WIDTH).toBeGreaterThan(3.5)
    for (const node of ROAD_NODES.values()) {
      for (const prev of node.neighbors) {
        const points = lanePoints(prev, node.id)
        expect(points.every(p => isOnRoad(p.x, p.z))).toBe(true)
        for (const next of node.neighbors) {
          if (prev === next) continue
          const turn = junctionPoints(prev, node.id, next)
          expect(turn.every(p => isOnRoad(p.x, p.z)), [prev, node.id, next].join(' -> ')).toBe(true)
          expect(turn[0].distanceTo(points.at(-1)!)).toBeLessThan(0.001)
          expect(turn.at(-1)!.distanceTo(lanePoints(node.id, next)[0])).toBeLessThan(0.001)
        }
      }
    }
  })

  it('walks from curb to curb with a pause before turning around', () => {
    const p = createCrossingPedestrians().find(person => person.intersectionX === 14 && person.intersectionZ === 14)!
    expect(p.z).toBeLessThan(p.intersectionZ - ROAD_HALF_WIDTH)
    for (let i = 0; i < 210; i++) stepCrossingPedestrians([p], 0.05)
    expect(p.z).toBeGreaterThan(p.intersectionZ + ROAD_HALF_WIDTH)
    expect(p.walking).toBe(false)
  })
})
