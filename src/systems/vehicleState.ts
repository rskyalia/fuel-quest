import { STARTING_POSITION } from './roadNetwork'
import type { NPCVehicleState, CrossingPedestrian } from '../types'

// Shared mutable state read inside useFrame / canvas loops at 60fps
// without triggering React re-renders.
export const carPositionRef = { current: STARTING_POSITION.clone() }
export const carRotationRef = { current: 0 }
export const carSpeedRef = { current: 0 }
export const carSlowTimerRef = { current: 0 }
export const carShakeTimerRef = { current: 0 }
export const carStopTimerRef = { current: 0 }
export const carYieldCooldownRef = { current: 0 }

export const npcVehiclesRef: { current: NPCVehicleState[] } = { current: [] }
export const crossingPedestriansRef: { current: CrossingPedestrian[] } = { current: [] }

export interface KeyBridge {
  down: (k: string) => void
  up: (k: string) => void
}

export const keyBridgeRef: { current: KeyBridge | null } = { current: null }

export function resetVehicleRuntimeState(): void {
  carPositionRef.current.copy(STARTING_POSITION)
  carRotationRef.current = 0
  carSpeedRef.current = 0
  carSlowTimerRef.current = 0
  carShakeTimerRef.current = 0
  carStopTimerRef.current = 0
  carYieldCooldownRef.current = 0
}
