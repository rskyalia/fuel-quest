import { TRAFFIC_LIGHTS } from '../data/trafficLightLayout'

export type TrafficPhase = 'green_ns' | 'yellow_ns' | 'red_ns_green_ew' | 'yellow_ew'

export interface TrafficLightState {
  id: string
  phase: TrafficPhase
  timer: number       // seconds remaining in current phase
  cycleOffset: number // seconds to stagger cycles across intersections
}

// Phase durations in seconds
const PHASE_DURATION: Record<TrafficPhase, number> = {
  green_ns:       14,
  yellow_ns:       3,
  red_ns_green_ew: 14,
  yellow_ew:        3,
}

const PHASE_ORDER: TrafficPhase[] = [
  'green_ns',
  'yellow_ns',
  'red_ns_green_ew',
  'yellow_ew',
]

function nextPhase(current: TrafficPhase): TrafficPhase {
  const idx = PHASE_ORDER.indexOf(current)
  return PHASE_ORDER[(idx + 1) % PHASE_ORDER.length]
}

/** Determine the R/G/Y face for a given traffic direction under current phase */
export type FaceColor = 'red' | 'yellow' | 'green'

export function getFaceColor(
  phase: TrafficPhase,
  direction: 'north' | 'south' | 'east' | 'west'
): FaceColor {
  const isNS = direction === 'north' || direction === 'south'
  switch (phase) {
    case 'green_ns':       return isNS ? 'green' : 'red'
    case 'yellow_ns':      return isNS ? 'yellow' : 'red'
    case 'red_ns_green_ew':return isNS ? 'red'   : 'green'
    case 'yellow_ew':      return isNS ? 'red'   : 'yellow'
  }
}

/** Returns true when the given lane at the intersection is fully stopped (red or yellow) */
export function isLaneStopped(phase: TrafficPhase, direction: 'ns' | 'ew'): boolean {
  const nsGo  = phase === 'green_ns'
  const ewGo  = phase === 'red_ns_green_ew'
  if (direction === 'ns') return !nsGo
  return !ewGo
}

/** Shared mutable array – updated each frame by stepTrafficLights() */
export const trafficLightStates: TrafficLightState[] = TRAFFIC_LIGHTS.map((tl, i) => {
  // Stagger cycles so lights don't all turn green at once
  const totalCycle = Object.values(PHASE_DURATION).reduce((a, b) => a + b, 0)
  const offset = (i * (totalCycle / TRAFFIC_LIGHTS.length)) % totalCycle

  // Advance through phases to find the correct initial phase and timer
  let remaining = offset
  let phase: TrafficPhase = 'green_ns'
  for (const p of PHASE_ORDER) {
    const dur = PHASE_DURATION[p]
    if (remaining < dur) {
      phase = p
      remaining = dur - remaining
      break
    }
    remaining -= dur
  }

  return {
    id: tl.id,
    phase,
    timer: remaining > 0 ? remaining : PHASE_DURATION[phase],
    cycleOffset: offset,
  }
})

/** Call once per frame with real delta time (capped) */
export function stepTrafficLights(dt: number): void {
  for (let i = 0; i < trafficLightStates.length; i++) {
    const s = trafficLightStates[i]
    s.timer -= dt
    if (s.timer <= 0) {
      s.phase = nextPhase(s.phase)
      s.timer = PHASE_DURATION[s.phase] + s.timer // carry over overshoot
    }
  }
}

/** Fast lookup: returns the phase for a given traffic light id */
const phaseCache: Map<string, TrafficPhase> = new Map()

export function getPhaseForId(id: string): TrafficPhase {
  return phaseCache.get(id) ?? 'green_ns'
}

/** Synchronise cache after each step */
export function syncPhaseCache(): void {
  for (const s of trafficLightStates) {
    phaseCache.set(s.id, s.phase)
  }
}

/**
 * Returns the nearest traffic-light node id within maxDist to (x,z),
 * or null if none found.
 */
import { TRAFFIC_LIGHTS as TL } from '../data/trafficLightLayout'
export function findNearestTrafficLight(x: number, z: number, maxDist = 22): string | null {
  let best: string | null = null
  let bestD2 = maxDist * maxDist
  for (const tl of TL) {
    const d2 = (x - tl.position.x) ** 2 + (z - tl.position.z) ** 2
    if (d2 < bestD2) {
      bestD2 = d2
      best = tl.id
    }
  }
  return best
}

/**
 * Returns whether an NPC approaching intersection (ix, iz) in direction (dx, dz)
 * should stop right now.
 */
export function shouldNPCStop(
  npcX: number,
  npcZ: number,
  dx: number,
  dz: number
): boolean {
  const tlId = findNearestTrafficLight(npcX, npcZ, 18)
  if (!tlId) return false

  const phase = getPhaseForId(tlId)
  const tl = TL.find((t) => t.id === tlId)
  if (!tl) return false

  const dist = Math.hypot(npcX - tl.position.x, npcZ - tl.position.z)
  // Only check within approach corridor (3–9 m from intersection)
  if (dist < 3 || dist > 9) return false

  // Determine movement axis
  const movingNS = Math.abs(dz) > Math.abs(dx)
  const lane = movingNS ? 'ns' : 'ew'
  return isLaneStopped(phase, lane)
}
