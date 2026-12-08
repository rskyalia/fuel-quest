import * as THREE from 'three'

// ─── Expanded 13×13 road grid ──────────────────────────────────────────────────
// Roads at every 14 units from -84 to +84 → 13 lines per axis (169 intersections)
export const ROAD_LINES = [-84, -70, -56, -42, -28, -14, 0, 14, 28, 42, 56, 70, 84] as const
export const BLOCK_SIZE = 14
export const ROAD_WIDTH = 7.0        // diperlebar dari 4.6 → 7.0 (lebih lebar 50%)
export const ROAD_HALF_WIDTH = 3.5  // setengah dari ROAD_WIDTH
export const LANE_OFFSET = 1.5       // offset lane dari center (diperlebar dari 1.05)

/** Map outer driving boundary & shared minimap half-extent */
export const MAP_BOUND = 87.5
export const WORLD_HALF = 90

/** True when (x, z) lies on any road corridor. */
export function isOnRoad(x: number, z: number): boolean {
  for (let i = 0; i < ROAD_LINES.length; i++) {
    if (Math.abs(x - ROAD_LINES[i]) <= ROAD_HALF_WIDTH) return true
    if (Math.abs(z - ROAD_LINES[i]) <= ROAD_HALF_WIDTH) return true
  }
  return false
}

/** True when (x, z) is near an intersection center. */
export function isNearIntersection(x: number, z: number, threshold = 3.2): boolean {
  let nearX = false
  let nearZ = false
  for (let i = 0; i < ROAD_LINES.length; i++) {
    if (Math.abs(x - ROAD_LINES[i]) <= threshold) nearX = true
    if (Math.abs(z - ROAD_LINES[i]) <= threshold) nearZ = true
  }
  return nearX && nearZ
}

// ─── Navigation graph ─────────────────────────────────────────────────────────
export interface RoadNode {
  id: string
  col: number
  row: number
  pos: THREE.Vector3
  neighbors: string[]
}

export const ROAD_NODES: Map<string, RoadNode> = new Map()
export const ROAD_NODE_LIST: RoadNode[] = []

for (let ri = 0; ri < ROAD_LINES.length; ri++) {
  for (let ci = 0; ci < ROAD_LINES.length; ci++) {
    const id = `n${ci}_${ri}`
    const neighbors: string[] = []
    if (ci > 0) neighbors.push(`n${ci - 1}_${ri}`)
    if (ci < ROAD_LINES.length - 1) neighbors.push(`n${ci + 1}_${ri}`)
    if (ri > 0) neighbors.push(`n${ci}_${ri - 1}`)
    if (ri < ROAD_LINES.length - 1) neighbors.push(`n${ci}_${ri + 1}`)
    const node: RoadNode = {
      id,
      col: ci,
      row: ri,
      pos: new THREE.Vector3(ROAD_LINES[ci], 0.1, ROAD_LINES[ri]),
      neighbors,
    }
    ROAD_NODES.set(id, node)
    ROAD_NODE_LIST.push(node)
  }
}

function heuristic(a: RoadNode, b: RoadNode) {
  return a.pos.distanceTo(b.pos)
}

export function findPath(startId: string, goalId: string): THREE.Vector3[] {
  const start = ROAD_NODES.get(startId)
  const goal = ROAD_NODES.get(goalId)
  if (!start || !goal) return []
  if (startId === goalId) return [start.pos.clone()]

  const openSet = new Set<string>([startId])
  const cameFrom = new Map<string, string>()
  const gScore = new Map<string, number>()
  const fScore = new Map<string, number>()
  ROAD_NODES.forEach((_, id) => {
    gScore.set(id, Infinity)
    fScore.set(id, Infinity)
  })
  gScore.set(startId, 0)
  fScore.set(startId, heuristic(start, goal))

  while (openSet.size > 0) {
    let current = ''
    let lowestF = Infinity
    openSet.forEach((id) => {
      const f = fScore.get(id) ?? Infinity
      if (f < lowestF) {
        lowestF = f
        current = id
      }
    })
    if (current === goalId) {
      const path: THREE.Vector3[] = []
      let c = current
      while (cameFrom.has(c)) {
        path.unshift(ROAD_NODES.get(c)!.pos.clone())
        c = cameFrom.get(c)!
      }
      path.unshift(ROAD_NODES.get(c)!.pos.clone())
      return path
    }
    openSet.delete(current)
    const cur = ROAD_NODES.get(current)!
    for (const nid of cur.neighbors) {
      const nb = ROAD_NODES.get(nid)!
      const g = (gScore.get(current) ?? Infinity) + cur.pos.distanceTo(nb.pos)
      if (g < (gScore.get(nid) ?? Infinity)) {
        cameFrom.set(nid, current)
        gScore.set(nid, g)
        fScore.set(nid, g + heuristic(nb, goal))
        openSet.add(nid)
      }
    }
  }
  return []
}

export function getNearestNodeId(pos: THREE.Vector3): string {
  let nearest = ''
  let nearestDist = Infinity
  ROAD_NODES.forEach((node, id) => {
    const d = node.pos.distanceTo(pos)
    if (d < nearestDist) {
      nearestDist = d
      nearest = id
    }
  })
  return nearest
}

/**
 * Right-hand lane waypoint offset for a directed segment from -> to.
 * In Three.js XZ (+X right, +Z down/south), moving along direction (dx, dz):
 * right-hand side perpendicular is (-dz, dx).
 */
export function getRightLanePoint(
  from: THREE.Vector3,
  to: THREE.Vector3,
  offset = LANE_OFFSET
): { x: number; z: number } {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const len = Math.hypot(dx, dz) || 1
  return {
    x: to.x + (-dz / len) * offset,
    z: to.z + (dx / len) * offset,
  }
}

/** Vehicle spawn — center avenue, facing north (-Z) or south (+Z) along road 0 */
export const STARTING_POSITION = new THREE.Vector3(0, 0.1, 7)
