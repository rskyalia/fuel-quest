import type { WeatherType, TimeOfDay } from '../types'

// ── Weather & Time Configuration ──────────────────────────────────────────────
export interface WeatherConfig {
  fogColor: string
  fogNear: number
  fogFar: number
  skyColor: string
  ambientIntensity: number
  ambientColor: string
  sunIntensity: number
  sunColor: string
  shadowOpacity: number
  rainIntensity: number
  visibility: number
}

export interface TimeConfig {
  sunPosition: [number, number, number]
  sunIntensity: number
  sunColor: string
  ambientIntensity: number
  ambientColor: string
  skyColor: string
  fogColor: string
  shadowOpacity: number
}

// ── Weather Presets ───────────────────────────────────────────────────────────
export const WEATHER_PRESETS: Record<WeatherType, WeatherConfig> = {
  clear: {
    fogColor: '#C8DFF0',
    fogNear: 140,
    fogFar: 300,
    skyColor: '#C8DFF0',
    ambientIntensity: 1.1,
    ambientColor: '#F5F8FA',
    sunIntensity: 1.6,
    sunColor: '#FFF6E8',
    shadowOpacity: 1.0,
    rainIntensity: 0,
    visibility: 1.0,
  },
  overcast: {
    fogColor: '#B5C8D8',
    fogNear: 100,
    fogFar: 250,
    skyColor: '#B5C8D8',
    ambientIntensity: 0.95,
    ambientColor: '#E5EDF3',
    sunIntensity: 0.9,
    sunColor: '#E8EDF2',
    shadowOpacity: 0.5,
    rainIntensity: 0,
    visibility: 0.85,
  },
  rain: {
    fogColor: '#9FB5C8',
    fogNear: 80,
    fogFar: 220,
    skyColor: '#9FB5C8',
    ambientIntensity: 0.75,
    ambientColor: '#D0DBE5',
    sunIntensity: 0.6,
    sunColor: '#D8E0E8',
    shadowOpacity: 0.3,
    rainIntensity: 1.0,
    visibility: 0.7,
  },
  fog: {
    fogColor: '#D5E0EA',
    fogNear: 40,
    fogFar: 150,
    skyColor: '#D5E0EA',
    ambientIntensity: 0.85,
    ambientColor: '#E8EEF4',
    sunIntensity: 0.4,
    sunColor: '#E0E8F0',
    shadowOpacity: 0.2,
    rainIntensity: 0,
    visibility: 0.5,
  },
}

// ── Time of Day Presets ───────────────────────────────────────────────────────
export const TIME_PRESETS: Record<TimeOfDay, TimeConfig> = {
  day: {
    sunPosition: [35, 55, 25],
    sunIntensity: 1.6,
    sunColor: '#FFF6E8',
    ambientIntensity: 1.1,
    ambientColor: '#F5F8FA',
    skyColor: '#C8DFF0',
    fogColor: '#C8DFF0',
    shadowOpacity: 1.0,
  },
  sunset: {
    sunPosition: [60, 20, 40],
    sunIntensity: 1.2,
    sunColor: '#FFB870',
    ambientIntensity: 0.75,
    ambientColor: '#F5D8C8',
    skyColor: '#E8A878',
    fogColor: '#D8B898',
    shadowOpacity: 0.8,
  },
  night: {
    sunPosition: [20, 85, 15],
    sunIntensity: 0.3,
    sunColor: '#B8C8D8',
    ambientIntensity: 0.4,
    ambientColor: '#8898B0',
    skyColor: '#384860',
    fogColor: '#405068',
    shadowOpacity: 0.3,
  },
  dawn: {
    sunPosition: [-50, 25, -35],
    sunIntensity: 0.9,
    sunColor: '#FFD4A8',
    ambientIntensity: 0.65,
    ambientColor: '#D8C8B8',
    skyColor: '#B8C8E0',
    fogColor: '#C8D0E0',
    shadowOpacity: 0.6,
  },
}

// ── Combined Environment State ────────────────────────────────────────────────
export function computeEnvironment(
  weatherType: WeatherType,
  timeOfDay: TimeOfDay
): WeatherConfig & TimeConfig {
  const weather = WEATHER_PRESETS[weatherType]
  const time = TIME_PRESETS[timeOfDay]

  // Merge and blend where time affects weather
  return {
    ...weather,
    sunPosition: time.sunPosition,
    sunIntensity: time.sunIntensity * (weather.sunIntensity / 1.6), // Scale by weather multiplier
    sunColor: time.sunColor,
    ambientIntensity: time.ambientIntensity * (weather.ambientIntensity / 1.1),
    ambientColor: time.ambientColor,
    skyColor: time.skyColor,
    fogColor: time.fogColor,
    shadowOpacity: Math.min(time.shadowOpacity, weather.shadowOpacity),
  }
}

// ── Dynamic Weather Transitions ───────────────────────────────────────────────
let weatherTransitionTimer = 0
const TRANSITION_INTERVAL = 120 // seconds between weather changes

export function updateDynamicWeather(dt: number): WeatherType | null {
  weatherTransitionTimer += dt
  if (weatherTransitionTimer >= TRANSITION_INTERVAL) {
    weatherTransitionTimer = 0
    // Random weather cycle
    const types: WeatherType[] = ['clear', 'overcast', 'rain', 'fog']
    return types[Math.floor(Math.random() * types.length)]
  }
  return null
}

export function resetWeatherTimer(): void {
  weatherTransitionTimer = 0
}
