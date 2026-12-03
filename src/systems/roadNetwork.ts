import * as THREE from 'three'

// ─── Expanded 7×7 road grid ───────────────────────────────────────────────────
// Roads at every 14 units from -42 to +42 → 7 lines per axis
export const ROAD_LINES = [-42, -28, -14, 0, 14, 28, 42]
export const ROAD_HALF_WIDTH = 2.2  // corridor half-width for collision

/** True when (x, z) lies on any road corridor. */
export function isOnRoad(x: number, z: number): boolean {
  const onV = ROAD_LINES.some((l) => Math.abs(x - l) <= ROAD_HALF_WIDTH)
  const onH = ROAD_LINES.some((l) => Math.abs(z - l) <= ROAD_HALF_WIDTH)
  return onV || onH
}

// ─── Navigation graph ─────────────────────────────────────────────────────────
export interface RoadNode {
  id: string
  pos: THREE.Vector3
  neighbors: string[]
}

export const ROAD_NODES: Map<string, RoadNode> = new Map()

for (let ri = 0; ri < ROAD_LINES.length; ri++) {
  for (let ci = 0; ci < ROAD_LINES.length; ci++) {
    const id = `n${ci}_${ri}`
    const neighbors: string[] = []
    if (ci > 0)                          neighbors.push(`n${ci - 1}_${ri}`)
    if (ci < ROAD_LINES.length - 1)      neighbors.push(`n${ci + 1}_${ri}`)
    if (ri > 0)                          neighbors.push(`n${ci}_${ri - 1}`)
    if (ri < ROAD_LINES.length - 1)      neighbors.push(`n${ci}_${ri + 1}`)
    ROAD_NODES.set(id, {
      id,
      pos: new THREE.Vector3(ROAD_LINES[ci], 0.1, ROAD_LINES[ri]),
      neighbors,
    })
  }
}

function heuristic(a: RoadNode, b: RoadNode) {
  return a.pos.distanceTo(b.pos)
}

export function findPath(startId: string, goalId: string): THREE.Vector3[] {
  const start = ROAD_NODES.get(startId)
  const goal  = ROAD_NODES.get(goalId)
  if (!start || !goal) return []
  if (startId === goalId) return [start.pos.clone()]

  const openSet  = new Set<string>([startId])
  const cameFrom = new Map<string, string>()
  const gScore   = new Map<string, number>()
  const fScore   = new Map<string, number>()
  ROAD_NODES.forEach((_, id) => { gScore.set(id, Infinity); fScore.set(id, Infinity) })
  gScore.set(startId, 0)
  fScore.set(startId, heuristic(start, goal))

  while (openSet.size > 0) {
    let current = '', lowestF = Infinity
    openSet.forEach((id) => { const f = fScore.get(id) ?? Infinity; if (f < lowestF) { lowestF = f; current = id } })
    if (current === goalId) {
      const path: THREE.Vector3[] = []
      let c = current
      while (cameFrom.has(c)) { path.unshift(ROAD_NODES.get(c)!.pos.clone()); c = cameFrom.get(c)! }
      path.unshift(ROAD_NODES.get(c)!.pos.clone())
      return path
    }
    openSet.delete(current)
    const cur = ROAD_NODES.get(current)!
    for (const nid of cur.neighbors) {
      const nb = ROAD_NODES.get(nid)!
      const g  = (gScore.get(current) ?? Infinity) + cur.pos.distanceTo(nb.pos)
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
  let nearest = '', nearestDist = Infinity
  ROAD_NODES.forEach((node, id) => {
    const d = node.pos.distanceTo(pos)
    if (d < nearestDist) { nearestDist = d; nearest = id }
  })
  return nearest
}

/** Vehicle spawn — center road, slightly south of center intersection */
export const STARTING_POSITION = new THREE.Vector3(0, 0.1, 7)

/** Map outer boundary */
export const MAP_BOUND = 46
