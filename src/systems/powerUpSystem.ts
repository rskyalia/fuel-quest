export type PowerUpType = 'nitro' | 'fuel_shield' | 'coin_magnet' | 'safe_driving' | 'hint'

export interface PowerUpState {
  type: PowerUpType
  active: boolean
  duration: number
  remaining: number
  cooldown: number
  cooldownRemaining: number
}

export const POWER_UP_DEFAULTS: Record<PowerUpType, Omit<PowerUpState, 'type'>> = {
  nitro: {
    active: false,
    duration: 4.0,
    remaining: 0,
    cooldown: 10.0,
    cooldownRemaining: 0,
  },
  fuel_shield: {
    active: false,
    duration: 10.0,
    remaining: 0,
    cooldown: 20.0,
    cooldownRemaining: 0,
  },
  coin_magnet: {
    active: false,
    duration: 12.0,
    remaining: 0,
    cooldown: 15.0,
    cooldownRemaining: 0,
  },
  safe_driving: {
    active: false,
    duration: 8.0,
    remaining: 0,
    cooldown: 18.0,
    cooldownRemaining: 0,
  },
  hint: {
    active: false,
    duration: 0, // instant use
    remaining: 0,
    cooldown: 30.0,
    cooldownRemaining: 0,
  },
}

export function createInitialPowerUps(): Record<PowerUpType, PowerUpState> {
  const result = {} as Record<PowerUpType, PowerUpState>
  for (const type in POWER_UP_DEFAULTS) {
    result[type as PowerUpType] = {
      type: type as PowerUpType,
      ...POWER_UP_DEFAULTS[type as PowerUpType],
    }
  }
  return result
}

export function activatePowerUp(
  powerUps: Record<PowerUpType, PowerUpState>,
  type: PowerUpType
): boolean {
  const pu = powerUps[type]
  if (pu.active || pu.cooldownRemaining > 0) return false
  
  pu.active = true
  pu.remaining = pu.duration
  return true
}

export function stepPowerUps(
  powerUps: Record<PowerUpType, PowerUpState>,
  dt: number
): void {
  for (const type in powerUps) {
    const pu = powerUps[type as PowerUpType]
    
    if (pu.active) {
      pu.remaining -= dt
      if (pu.remaining <= 0) {
        pu.active = false
        pu.remaining = 0
        pu.cooldownRemaining = pu.cooldown
      }
    } else if (pu.cooldownRemaining > 0) {
      pu.cooldownRemaining -= dt
      if (pu.cooldownRemaining < 0) {
        pu.cooldownRemaining = 0
      }
    }
  }
}

export function isPowerUpReady(
  powerUps: Record<PowerUpType, PowerUpState>,
  type: PowerUpType
): boolean {
  const pu = powerUps[type]
  return !pu.active && pu.cooldownRemaining <= 0
}

export function getPowerUpProgress(
  powerUps: Record<PowerUpType, PowerUpState>,
  type: PowerUpType
): number {
  const pu = powerUps[type]
  if (pu.active) {
    return pu.remaining / pu.duration
  }
  if (pu.cooldownRemaining > 0) {
    return (pu.cooldown - pu.cooldownRemaining) / pu.cooldown
  }
  return 1
}
