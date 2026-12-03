import * as THREE from 'three'

// ─── Road grid ────────────────────────────────────────────────────────────────
// Roads run along lines where x or z equals one of ROAD_LINES.
export const ROAD_LINES = [-28, -14, 0, 14, 28]
export const ROAD_HALF_WIDTH = 2.0 // corridor half-width a car may occupy

/** True if (x, z) lies on any road corridor (vertical or horizontal). */
export function isOnRoad(x: number, z: number): boolean {
  const onVertical = ROAD_LINES.some((l) => Math.abs(x - l) <= ROAD_HALF_WIDTH)
  const onHorizontal = ROAD_LINES.some((l) => Math.abs(z - l) <= ROAD_HALF_WIDTH)
  return onVertical || onHorizontal
}

// ─── Navigation graph (for future click-to-drive) ─────────────────────────────
export interface RoadNode {
  id: string
  pos: THREE.Vector3
  neighbors: string[]
}

const xs = ROAD_LINES
const zs = ROAD_LINES

export const ROAD_NODES: Map<string, RoadNode> = new Map()

for (let ri = 0; ri < zs.length; ri++) {
  for (let ci = 0; ci < xs.length; ci++) {
    const id = `n${ci}_${ri}`
    const neighbors: string[] = []
    if (ci > 0) neighbors.push(`n${ci - 1}_${ri}`)
    if (ci < xs.length - 1) neighbors.push(`n${ci + 1}_${ri}`)
    if (ri > 0) neighbors.push(`n${ci}_${ri - 1}`)
    if (ri < zs.length - 1) neighbors.push(`n${ci}_${ri + 1}`)
    ROAD_NODES.set(id, { id, pos: new THREE.Vector3(xs[ci], 0.1, zs[ri]), neighbors })
  }
}

function heuristic(a: RoadNode, b: RoadNode): number {
  return a.pos.distanceTo(b.pos)
}

/** A* pathfinding across the road graph. */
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
    const currentNode = ROAD_NODES.get(current)!

    for (const neighborId of currentNode.neighbors) {
      const neighbor = ROAD_NODES.get(neighborId)!
      const tentativeG =
        (gScore.get(current) ?? Infinity) + currentNode.pos.distanceTo(neighbor.pos)
      if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
        cameFrom.set(neighborId, current)
        gScore.set(neighborId, tentativeG)
        fScore.set(neighborId, tentativeG + heuristic(neighbor, goal))
        openSet.add(neighborId)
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

// Vehicle spawns on the center vertical road, just north of the main intersection
export const STARTING_POSITION = new THREE.Vector3(0, 0.1, 7)
