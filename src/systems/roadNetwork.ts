import * as THREE from 'three'

// ─── Expanded 13×13 road grid coordinates ─────────────────────────────────────
export const ROAD_LINES = [-84, -70, -56, -42, -28, -14, 0, 14, 28, 42, 56, 70, 84] as const
export const BLOCK_SIZE = 14
export const ROAD_WIDTH = 7.0
export const ROAD_HALF_WIDTH = 3.5
export const LANE_OFFSET = 1.5

/** Map outer driving boundary & shared minimap half-extent */
export const MAP_BOUND = 88.5
export const WORLD_HALF = 90

export interface RoundaboutSpec {
  id: string
  nodeId: string
  x: number
  z: number
  innerRadius: number  // central island radius
  midRadius: number    // driving ring centerline
  outerRadius: number  // outer asphalt edge
}

export interface CurvedRoadSpec {
  id: string
  fromId: string
  toId: string
  kind: 'corner' | 'scurve' | 'uturn'
  points: THREE.Vector3[] // sampled centerline points from fromId -> toId
}

export interface StraightSpanSpec {
  id: string
  fromId: string
  toId: string
  ax: number
  az: number
  bx: number
  bz: number
  /** Visual start/end (trimmed cleanly when adjacent to a roundabout) */
  visAx: number
  visAz: number
  visBx: number
  visBz: number
}

// ─── 3 Roundabouts (Bundaran) ─────────────────────────────────────────────────
export const ROUNDABOUTS: RoundaboutSpec[] = [
  { id: 'rb-park', nodeId: 'n6_4', x: 0, z: -28, innerRadius: 3.1, midRadius: 6.0, outerRadius: 9.0 },
  { id: 'rb-comm', nodeId: 'n4_8', x: -28, z: 28, innerRadius: 3.1, midRadius: 6.0, outerRadius: 9.0 },
  { id: 'rb-east', nodeId: 'n9_8', x: 42, z: 28, innerRadius: 3.1, midRadius: 6.0, outerRadius: 9.0 },
]

const ROUNDABOUT_BY_NODE = new Map<string, RoundaboutSpec>(
  ROUNDABOUTS.map((rb) => [rb.nodeId, rb])
)

// Helper to create node ID from grid indices
function nid(ci: number, ri: number): string {
  return `n${ci}_${ri}`
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

function sampleCubic(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  segments = 24
): THREE.Vector3[] {
  const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3)
  return curve.getSpacedPoints(segments)
}

function sampleCatmull(pts: THREE.Vector3[], segments = 32): THREE.Vector3[] {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
  return curve.getSpacedPoints(segments)
}

function v3(x: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, 0.1, z)
}

// ─── Curved Roads, S-Curves & Smooth U-Turns ─────────────────────────────────
export const CURVED_ROADS: CurvedRoadSpec[] = [
  // 4 Grand Outer Corner Curves (R = 14)
  {
    id: 'corner-nw',
    fromId: nid(0, 1),
    toId: nid(1, 0),
    kind: 'corner',
    points: sampleCubic(v3(-84, -70), v3(-84, -78), v3(-78, -84), v3(-70, -84), 20),
  },
  {
    id: 'corner-ne',
    fromId: nid(11, 0),
    toId: nid(12, 1),
    kind: 'corner',
    points: sampleCubic(v3(70, -84), v3(78, -84), v3(84, -78), v3(84, -70), 20),
  },
  {
    id: 'corner-sw',
    fromId: nid(0, 11),
    toId: nid(1, 12),
    kind: 'corner',
    points: sampleCubic(v3(-84, 70), v3(-84, 78), v3(-78, 84), v3(-70, 84), 20),
  },
  {
    id: 'corner-se',
    fromId: nid(11, 12),
    toId: nid(12, 11),
    kind: 'corner',
    points: sampleCubic(v3(70, 84), v3(78, 84), v3(84, 78), v3(84, 70), 20),
  },

  // 2 Inner Curved Avenues
  {
    id: 'curve-nw-park',
    fromId: nid(3, 1),
    toId: nid(4, 2),
    kind: 'corner',
    points: sampleCubic(v3(-42, -70), v3(-34, -70), v3(-28, -64), v3(-28, -56), 20),
  },
  {
    id: 'curve-se-res',
    fromId: nid(8, 9),
    toId: nid(9, 10),
    kind: 'corner',
    points: sampleCubic(v3(28, 42), v3(28, 50), v3(34, 56), v3(42, 56), 20),
  },

  // 2 Sweeping S-Curves (gentle radius ~16 >> ROAD_HALF_WIDTH + sidewalk, tangent at both ends)
  {
    id: 'scurve-ne',
    fromId: nid(7, 4), // (14, -28)
    toId: nid(8, 2),   // (28, -56)
    kind: 'scurve',
    points: sampleCatmull(
      [v3(14, -28), v3(14.5, -36), v3(21, -42), v3(27.5, -48), v3(28, -56)],
      36
    ),
  },
  {
    id: 'scurve-sw',
    fromId: nid(2, 8), // (-56, 28)
    toId: nid(1, 10),  // (-70, 56)
    kind: 'scurve',
    points: sampleCatmull(
      [v3(-56, 28), v3(-56.5, 36), v3(-63, 42), v3(-69.5, 48), v3(-70, 56)],
      36
    ),
  },

  // 2 Smooth U-Turn Crescent Loops
  {
    id: 'uturn-south',
    fromId: nid(5, 11), // (-14, 70)
    toId: nid(7, 11),   // (14, 70)
    kind: 'uturn',
    points: sampleCatmull(
      [v3(-14, 70), v3(-14, 77.5), v3(-9, 83.2), v3(0, 84.5), v3(9, 83.2), v3(14, 77.5), v3(14, 70)],
      36
    ),
  },
  {
    id: 'uturn-east',
    fromId: nid(11, 5), // (70, -14)
    toId: nid(11, 7),   // (70, 14)
    kind: 'uturn',
    points: sampleCatmull(
      [v3(70, -14), v3(77.5, -14), v3(83.2, -9), v3(84.5, 0), v3(83.2, 9), v3(77.5, 14), v3(70, 14)],
      36
    ),
  },
]

// Grid straight edges replaced by the curves / S-curves / U-turns above
const REMOVED_STRAIGHT_EDGES = new Set<string>([
  // Outer corners
  edgeKey(nid(0, 1), nid(0, 0)),
  edgeKey(nid(0, 0), nid(1, 0)),
  edgeKey(nid(11, 0), nid(12, 0)),
  edgeKey(nid(12, 0), nid(12, 1)),
  edgeKey(nid(0, 11), nid(0, 12)),
  edgeKey(nid(0, 12), nid(1, 12)),
  edgeKey(nid(11, 12), nid(12, 12)),
  edgeKey(nid(12, 12), nid(12, 11)),
  // Inner curves (clear bypassed corner nodes n4_1 & n8_10 so curves never collide)
  edgeKey(nid(3, 1), nid(4, 1)),
  edgeKey(nid(4, 1), nid(4, 2)),
  edgeKey(nid(4, 0), nid(4, 1)),
  edgeKey(nid(4, 1), nid(5, 1)),
  edgeKey(nid(8, 9), nid(8, 10)),
  edgeKey(nid(8, 10), nid(9, 10)),
  edgeKey(nid(7, 10), nid(8, 10)),
  edgeKey(nid(8, 10), nid(8, 11)),
  // NE S-curve corridor (clear n7_3 & n8_3 so sweeping S-curve has full meadow clearance)
  edgeKey(nid(7, 4), nid(7, 3)),
  edgeKey(nid(7, 3), nid(8, 3)),
  edgeKey(nid(8, 3), nid(8, 2)),
  edgeKey(nid(6, 3), nid(7, 3)),
  edgeKey(nid(7, 2), nid(7, 3)),
  edgeKey(nid(8, 3), nid(9, 3)),
  edgeKey(nid(8, 3), nid(8, 4)),
  // SW S-curve corridor (clear n2_9 & n1_9 so sweeping S-curve has full clearance)
  edgeKey(nid(2, 8), nid(2, 9)),
  edgeKey(nid(2, 9), nid(1, 9)),
  edgeKey(nid(1, 9), nid(1, 10)),
  edgeKey(nid(3, 9), nid(2, 9)),
  edgeKey(nid(2, 9), nid(2, 10)),
  edgeKey(nid(1, 8), nid(1, 9)),
  edgeKey(nid(0, 9), nid(1, 9)),
  // South U-turn corridor (remove inner grid & flanking dead-end stubs)
  edgeKey(nid(4, 12), nid(5, 12)),
  edgeKey(nid(5, 11), nid(5, 12)),
  edgeKey(nid(5, 12), nid(6, 12)),
  edgeKey(nid(6, 12), nid(7, 12)),
  edgeKey(nid(7, 12), nid(7, 11)),
  edgeKey(nid(7, 12), nid(8, 12)),
  edgeKey(nid(6, 11), nid(6, 12)),
  // East U-turn corridor (remove inner grid & flanking dead-end stubs)
  edgeKey(nid(12, 4), nid(12, 5)),
  edgeKey(nid(11, 5), nid(12, 5)),
  edgeKey(nid(12, 5), nid(12, 6)),
  edgeKey(nid(12, 6), nid(12, 7)),
  edgeKey(nid(12, 7), nid(11, 7)),
  edgeKey(nid(12, 7), nid(12, 8)),
  edgeKey(nid(11, 6), nid(12, 6)),
])

// ─── Navigation graph (169 nodes preserved, curved edges connected) ───────────
export interface RoadNode {
  id: string
  col: number
  row: number
  pos: THREE.Vector3
  neighbors: string[]
}

export const ROAD_NODES: Map<string, RoadNode> = new Map()
export const ROAD_NODE_LIST: RoadNode[] = []
export const STRAIGHT_ROAD_SPANS: StraightSpanSpec[] = []
export const ACTIVE_INTERSECTIONS: { id: string; x: number; z: number }[] = []

const CURVE_EDGE_MAP = new Map<string, THREE.Vector3[]>()
for (const cr of CURVED_ROADS) {
  CURVE_EDGE_MAP.set(`${cr.fromId}->${cr.toId}`, cr.points)
  CURVE_EDGE_MAP.set(`${cr.toId}->${cr.fromId}`, [...cr.points].reverse())
}

for (let ri = 0; ri < ROAD_LINES.length; ri++) {
  for (let ci = 0; ci < ROAD_LINES.length; ci++) {
    const id = nid(ci, ri)
    const node: RoadNode = {
      id,
      col: ci,
      row: ri,
      pos: new THREE.Vector3(ROAD_LINES[ci], 0.1, ROAD_LINES[ri]),
      neighbors: [],
    }
    ROAD_NODES.set(id, node)
    ROAD_NODE_LIST.push(node)
  }
}

function addUndirectedEdge(aId: string, bId: string) {
  const a = ROAD_NODES.get(aId)
  const b = ROAD_NODES.get(bId)
  if (!a || !b) return
  if (!a.neighbors.includes(bId)) a.neighbors.push(bId)
  if (!b.neighbors.includes(aId)) b.neighbors.push(aId)
}

// Add active straight spans (excluding replaced curves)
for (let ri = 0; ri < ROAD_LINES.length; ri++) {
  for (let ci = 0; ci < ROAD_LINES.length; ci++) {
    const aId = nid(ci, ri)
    const aPos = ROAD_NODES.get(aId)!.pos

    const pairs: [number, number][] = []
    if (ci < ROAD_LINES.length - 1) pairs.push([ci + 1, ri])
    if (ri < ROAD_LINES.length - 1) pairs.push([ci, ri + 1])

    for (const [nci, nri] of pairs) {
      const bId = nid(nci, nri)
      if (REMOVED_STRAIGHT_EDGES.has(edgeKey(aId, bId))) continue
      addUndirectedEdge(aId, bId)

      const bPos = ROAD_NODES.get(bId)!.pos
      const dx = bPos.x - aPos.x
      const dz = bPos.z - aPos.z
      const len = Math.hypot(dx, dz) || 1
      const ux = dx / len
      const uz = dz / len

      // Trim straight span visually outside roundabout central island so island stays crisp
      const rbA = ROUNDABOUT_BY_NODE.get(aId)
      const rbB = ROUNDABOUT_BY_NODE.get(bId)
      const trimA = rbA ? rbA.midRadius : 0
      const trimB = rbB ? rbB.midRadius : 0

      STRAIGHT_ROAD_SPANS.push({
        id: `${aId}-${bId}`,
        fromId: aId,
        toId: bId,
        ax: aPos.x,
        az: aPos.z,
        bx: bPos.x,
        bz: bPos.z,
        visAx: aPos.x + ux * trimA,
        visAz: aPos.z + uz * trimA,
        visBx: bPos.x - ux * trimB,
        visBz: bPos.z - uz * trimB,
      })
    }
  }
}

// Connect all curved roads in graph
for (const cr of CURVED_ROADS) {
  addUndirectedEdge(cr.fromId, cr.toId)
}

// Active intersections (3+ way junctions — exclude 2-way L-bends & roundabouts)
for (const node of ROAD_NODE_LIST) {
  if (node.neighbors.length < 3) continue
  if (ROUNDABOUT_BY_NODE.has(node.id)) continue
  ACTIVE_INTERSECTIONS.push({ id: node.id, x: node.pos.x, z: node.pos.z })
}

/**
 * Returns true if `nodeId` has a road (straight neighbor or curved tangent)
 * leaving in unit direction `(dirX, dirZ)`.
 */
export function hasRoadInDir(nodeId: string, dirX: number, dirZ: number): boolean {
  const node = ROAD_NODES.get(nodeId)
  if (!node) return false
  const dl = Math.hypot(dirX, dirZ) || 1
  const ux = dirX / dl
  const uz = dirZ / dl

  for (const nbId of node.neighbors) {
    const curvePts = CURVE_EDGE_MAP.get(`${nodeId}->${nbId}`)
    if (curvePts && curvePts.length >= 2) {
      const tx = curvePts[1].x - curvePts[0].x
      const tz = curvePts[1].z - curvePts[0].z
      const tl = Math.hypot(tx, tz) || 1
      if ((tx / tl) * ux + (tz / tl) * uz > 0.65) return true
      continue
    }
    const nb = ROAD_NODES.get(nbId)
    if (!nb) continue
    const dx = nb.pos.x - node.pos.x
    const dz = nb.pos.z - node.pos.z
    const len = Math.hypot(dx, dz) || 1
    if ((dx / len) * ux + (dz / len) * uz > 0.75) return true
  }
  return false
}

// ─── Spatial Road Collision Lookup (O(1) per frame) ──────────────────────────
interface Seg2D {
  ax: number
  az: number
  bx: number
  bz: number
  halfW: number
}

const ALL_ROAD_SEGMENTS: Seg2D[] = []

for (const sp of STRAIGHT_ROAD_SPANS) {
  ALL_ROAD_SEGMENTS.push({
    ax: sp.visAx,
    az: sp.visAz,
    bx: sp.visBx,
    bz: sp.visBz,
    halfW: ROAD_HALF_WIDTH,
  })
}

for (const cr of CURVED_ROADS) {
  for (let i = 0; i < cr.points.length - 1; i++) {
    ALL_ROAD_SEGMENTS.push({
      ax: cr.points[i].x,
      az: cr.points[i].z,
      bx: cr.points[i + 1].x,
      bz: cr.points[i + 1].z,
      halfW: ROAD_HALF_WIDTH,
    })
  }
}

function pointToSegDistSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax
  const vz = bz - az
  const lenSq = vx * vx + vz * vz
  if (lenSq < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az)
  let t = ((px - ax) * vx + (pz - az) * vz) / lenSq
  if (t < 0) t = 0
  else if (t > 1) t = 1
  const cx = ax + vx * t
  const cz = az + vz * t
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz)
}

/** Minimum distance from (x, z) to any road centerline (straight, curved, or roundabout ring). */
export function distToRoadNetwork(x: number, z: number): number {
  let minD = Infinity
  for (let i = 0; i < ALL_ROAD_SEGMENTS.length; i++) {
    const s = ALL_ROAD_SEGMENTS[i]
    const d = Math.sqrt(pointToSegDistSq(x, z, s.ax, s.az, s.bx, s.bz))
    if (d < minD) minD = d
  }
  for (let i = 0; i < ROUNDABOUTS.length; i++) {
    const rb = ROUNDABOUTS[i]
    const dc = Math.hypot(x - rb.x, z - rb.z)
    const dRing = Math.abs(dc - rb.midRadius)
    if (dRing < minD) minD = dRing
  }
  return minD
}

/** True when (x, z) lies on any drivable road corridor (and outside roundabout islands). */
export function isOnRoad(x: number, z: number): boolean {
  // Check roundabout exclusion first (never drive through central fountain island)
  for (let i = 0; i < ROUNDABOUTS.length; i++) {
    const rb = ROUNDABOUTS[i]
    const dc = Math.hypot(x - rb.x, z - rb.z)
    if (dc < rb.innerRadius) return false
    if (dc <= rb.outerRadius) return true
  }

  for (let i = 0; i < ALL_ROAD_SEGMENTS.length; i++) {
    const s = ALL_ROAD_SEGMENTS[i]
    if (pointToSegDistSq(x, z, s.ax, s.az, s.bx, s.bz) <= s.halfW * s.halfW) {
      return true
    }
  }
  return false
}

/** True when (x, z) is near an active intersection center. */
export function isNearIntersection(x: number, z: number, threshold = 3.2): boolean {
  for (let i = 0; i < ACTIVE_INTERSECTIONS.length; i++) {
    const inter = ACTIVE_INTERSECTIONS[i]
    if (Math.abs(x - inter.x) <= threshold && Math.abs(z - inter.z) <= threshold) {
      return true
    }
  }
  return false
}

// ─── Smooth Waypoint Expansion for Curved Roads & Roundabouts ─────────────────
/**
 * Builds a counter-clockwise arc around roundabout `rb` from entry angle to exit angle.
 */
function buildRoundaboutArc(
  rb: RoundaboutSpec,
  fromPos: THREE.Vector3,
  toPos: THREE.Vector3,
  includeEndpoints = true
): THREE.Vector3[] {
  // Angle convention: x = cx + R * cos(a), z = cz - R * sin(a)
  // Increasing `a` travels South -> East -> North -> West -> South (counter-clockwise right-hand flow!)
  const aIn = Math.atan2(-(fromPos.z - rb.z), fromPos.x - rb.x)
  const aOut = Math.atan2(-(toPos.z - rb.z), toPos.x - rb.x)

  let delta = aOut - aIn
  while (delta <= 0.15) delta += Math.PI * 2

  const steps = Math.max(4, Math.round((delta / (Math.PI * 2)) * 20))
  const pts: THREE.Vector3[] = []
  const startStep = includeEndpoints ? 0 : 1
  const endStep = includeEndpoints ? steps : steps - 1

  for (let s = startStep; s <= endStep; s++) {
    const a = aIn + (delta * s) / steps
    pts.push(
      new THREE.Vector3(
        rb.x + Math.cos(a) * rb.midRadius,
        0.1,
        rb.z - Math.sin(a) * rb.midRadius
      )
    )
  }
  return pts
}

/** Returns smooth polyline waypoints for a single graph step `fromId -> toId` (for NPCs). */
export function getSegmentWaypoints(
  fromId: string,
  toId: string,
  prevId?: string
): THREE.Vector3[] {
  const curvePts = CURVE_EDGE_MAP.get(`${fromId}->${toId}`)
  if (curvePts) {
    // Sample every ~4 units for smooth lane steering
    const sampled: THREE.Vector3[] = []
    const step = Math.max(1, Math.floor(curvePts.length / 6))
    for (let i = step; i < curvePts.length; i += step) {
      sampled.push(curvePts[i].clone())
    }
    const last = curvePts[curvePts.length - 1]
    if (sampled.length === 0 || sampled[sampled.length - 1].distanceTo(last) > 0.2) {
      sampled.push(last.clone())
    }
    return sampled
  }

  const fromNode = ROAD_NODES.get(fromId)
  const toNode = ROAD_NODES.get(toId)
  if (!fromNode || !toNode) return []

  // If entering/exiting a roundabout node from prevId -> fromId -> toId
  const rb = ROUNDABOUT_BY_NODE.get(fromId)
  if (rb && prevId && prevId !== fromId) {
    const prevNode = ROAD_NODES.get(prevId)
    if (prevNode) {
      const arc = buildRoundaboutArc(rb, prevNode.pos, toNode.pos, true)
      return [...arc, toNode.pos.clone()]
    }
  }

  // Approach edge toward a roundabout stops at the ring entry point so NPC smoothly enters ring
  const rbTarget = ROUNDABOUT_BY_NODE.get(toId)
  if (rbTarget) {
    const dx = fromNode.pos.x - rbTarget.x
    const dz = fromNode.pos.z - rbTarget.z
    const len = Math.hypot(dx, dz) || 1
    return [
      new THREE.Vector3(
        rbTarget.x + (dx / len) * rbTarget.midRadius,
        0.1,
        rbTarget.z + (dz / len) * rbTarget.midRadius
      ),
    ]
  }

  return [toNode.pos.clone()]
}

function edgeTravelCost(aId: string, bId: string): number {
  const curvePts = CURVE_EDGE_MAP.get(`${aId}->${bId}`)
  if (curvePts) {
    let len = 0
    for (let i = 1; i < curvePts.length; i++) {
      len += curvePts[i - 1].distanceTo(curvePts[i])
    }
    return len
  }
  const a = ROAD_NODES.get(aId)!
  const b = ROAD_NODES.get(bId)!
  return a.pos.distanceTo(b.pos)
}

function heuristic(a: RoadNode, b: RoadNode) {
  return a.pos.distanceTo(b.pos)
}

/** Finds optimal node sequence using A* over the hybrid straight+curved graph. */
export function findNodePath(startId: string, goalId: string): string[] {
  const start = ROAD_NODES.get(startId)
  const goal = ROAD_NODES.get(goalId)
  if (!start || !goal) return []
  if (startId === goalId) return [startId]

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
      const ids: string[] = []
      let c = current
      while (cameFrom.has(c)) {
        ids.unshift(c)
        c = cameFrom.get(c)!
      }
      ids.unshift(c)
      return ids
    }
    openSet.delete(current)
    const cur = ROAD_NODES.get(current)!
    for (const nid of cur.neighbors) {
      const nb = ROAD_NODES.get(nid)!
      const g = (gScore.get(current) ?? Infinity) + edgeTravelCost(current, nid)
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

/**
 * Finds the full smooth 3D path from startId to goalId, expanding curved roads,
 * S-curves, U-turns, and roundabout arcs cleanly.
 */
export function findPath(startId: string, goalId: string): THREE.Vector3[] {
  const nodeIds = findNodePath(startId, goalId)
  if (nodeIds.length === 0) return []
  if (nodeIds.length === 1) return [ROAD_NODES.get(nodeIds[0])!.pos.clone()]

  const path: THREE.Vector3[] = [ROAD_NODES.get(nodeIds[0])!.pos.clone()]

  for (let i = 0; i < nodeIds.length - 1; i++) {
    const aId = nodeIds[i]
    const bId = nodeIds[i + 1]
    const aNode = ROAD_NODES.get(aId)!
    const bNode = ROAD_NODES.get(bId)!

    const curvePts = CURVE_EDGE_MAP.get(`${aId}->${bId}`)
    if (curvePts) {
      for (let k = 1; k < curvePts.length; k++) {
        path.push(curvePts[k].clone())
      }
      continue
    }

    const rb = ROUNDABOUT_BY_NODE.get(bId)
    if (rb && i + 2 < nodeIds.length) {
      const cId = nodeIds[i + 2]
      const cNode = ROAD_NODES.get(cId)!
      const arc = buildRoundaboutArc(rb, aNode.pos, cNode.pos, true)
      for (const ap of arc) {
        path.push(ap)
      }
      continue
    }

    // If passing straight out of a roundabout (already arced above)
    if (ROUNDABOUT_BY_NODE.has(aId) && i > 0) {
      path.push(bNode.pos.clone())
      continue
    }

    path.push(bNode.pos.clone())
  }

  return path
}

export function getNearestNodeId(pos: THREE.Vector3): string {
  let nearest = ''
  let nearestDist = Infinity
  ROAD_NODES.forEach((node, id) => {
    if (node.neighbors.length === 0) return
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
