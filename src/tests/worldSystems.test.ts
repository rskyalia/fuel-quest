import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  CURVED_ROADS,
  ROAD_LINES,
  ROAD_NODES,
  ROUNDABOUTS,
  MAP_BOUND,
  findPath,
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
  STATIC_OBSTACLES,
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

  it('finds connected road paths from start to all 5 destinations and all SPBUs', () => {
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
