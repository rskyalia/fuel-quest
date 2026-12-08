import type { WeatherType, TimeOfDay } from '../types'

// ── Weather & Time Configuration ──────────────────────────────────────────────
export interface WeatherConfig {
  fogColor: string
  fogNear: number
  fogFar: number
  skyColor: string
  skyZenithColor: string
  skyHorizonColor: string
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
  skyZenithColor: string
  skyHorizonColor: string
  fogColor: string
  shadowOpacity: number
}

// ── Weather Presets ───────────────────────────────────────────────────────────
export const WEATHER_PRESETS: Record<WeatherType, WeatherConfig> = {
  clear: {
    fogColor: '#D6ECFA',
    fogNear: 165,
    fogFar: 350,
    skyColor: '#A9D9F4',
    skyZenithColor: '#67B5EA',
    skyHorizonColor: '#DCEFFA',
    ambientIntensity: 1.05,
    ambientColor: '#F4F8FC',
    sunIntensity: 1.65,
    sunColor: '#FFF9EC',
    shadowOpacity: 1.0,
    rainIntensity: 0,
    visibility: 1.0,
  },
  overcast: {
    fogColor: '#C5D5E2',
    fogNear: 120,
    fogFar: 280,
    skyColor: '#B5C8D8',
    skyZenithColor: '#8CA7BE',
    skyHorizonColor: '#D3E0EA',
    ambientIntensity: 0.95,
    ambientColor: '#EDF2F7',
    sunIntensity: 0.95,
    sunColor: '#F0F4F8',
    shadowOpacity: 0.5,
    rainIntensity: 0,
    visibility: 0.85,
  },
  rain: {
    fogColor: '#A9BDCE',
    fogNear: 95,
    fogFar: 240,
    skyColor: '#9FB5C8',
    skyZenithColor: '#6C849B',
    skyHorizonColor: '#B8CAD9',
    ambientIntensity: 0.82,
    ambientColor: '#DCE5EE',
    sunIntensity: 0.65,
    sunColor: '#E0E8F0',
    shadowOpacity: 0.3,
    rainIntensity: 1.0,
    visibility: 0.7,
  },
  fog: {
    fogColor: '#DCE6EE',
    fogNear: 50,
    fogFar: 170,
    skyColor: '#D5E0EA',
    skyZenithColor: '#B6C9D8',
    skyHorizonColor: '#E6EEF4',
    ambientIntensity: 0.9,
    ambientColor: '#EEF3F7',
    sunIntensity: 0.5,
    sunColor: '#EAF0F6',
    shadowOpacity: 0.25,
    rainIntensity: 0,
    visibility: 0.5,
  },
}

// ── Time of Day Presets ───────────────────────────────────────────────────────
// Tuned so buildings retain crisp architectural contrast without muddy color casts.
export const TIME_PRESETS: Record<TimeOfDay, TimeConfig> = {
  day: {
    sunPosition: [42, 62, 28],
    sunIntensity: 1.65,
    sunColor: '#FFF8EA',
    ambientIntensity: 1.05,
    ambientColor: '#F3F7FB',
    skyColor: '#A4D6F3',
    skyZenithColor: '#62B3E9',
    skyHorizonColor: '#DDF1FB',
    fogColor: '#D8EEFA',
    shadowOpacity: 1.0,
  },
  sunset: {
    sunPosition: [68, 26, 44],
    sunIntensity: 1.35,
    sunColor: '#FFCF99',
    ambientIntensity: 0.88,
    ambientColor: '#F2ECEF',
    skyColor: '#EFA98A',
    skyZenithColor: '#5B74A6',
    skyHorizonColor: '#FFB58A',
    fogColor: '#F2CBB4',
    shadowOpacity: 0.85,
  },
  night: {
    sunPosition: [25, 80, 20],
    sunIntensity: 0.45,
    sunColor: '#C4D9F2',
    ambientIntensity: 0.52,
    ambientColor: '#8EA2C0',
    skyColor: '#293B5C',
    skyZenithColor: '#162138',
    skyHorizonColor: '#3B537B',
    fogColor: '#2F4366',
    shadowOpacity: 0.35,
  },
  dawn: {
    sunPosition: [-54, 28, -36],
    sunIntensity: 1.15,
    sunColor: '#FFE0BD',
    ambientIntensity: 0.86,
    ambientColor: '#EDF0F7',
    skyColor: '#B8CDE6',
    skyZenithColor: '#6D92C4',
    skyHorizonColor: '#F7D2C6',
    fogColor: '#DFD6E4',
    shadowOpacity: 0.7,
  },
}

// ── Combined Environment State ────────────────────────────────────────────────
export function computeEnvironment(
  weatherType: WeatherType,
  timeOfDay: TimeOfDay
): WeatherConfig & TimeConfig {
  const weather = WEATHER_PRESETS[weatherType]
  const time = TIME_PRESETS[timeOfDay]
  const isClear = weatherType === 'clear'

  return {
    ...weather,
    sunPosition: time.sunPosition,
    sunIntensity: time.sunIntensity * (weather.sunIntensity / 1.65),
    sunColor: time.sunColor,
    ambientIntensity: time.ambientIntensity * (weather.ambientIntensity / 1.05),
    ambientColor: time.ambientColor,
    skyColor: isClear ? time.skyColor : weather.skyColor,
    skyZenithColor: isClear ? time.skyZenithColor : weather.skyZenithColor,
    skyHorizonColor: isClear ? time.skyHorizonColor : weather.skyHorizonColor,
    fogColor: isClear ? time.fogColor : weather.fogColor,
    shadowOpacity: Math.min(time.shadowOpacity, weather.shadowOpacity),
  }
}

// ── Dynamic Weather Transitions ───────────────────────────────────────────────
let weatherTransitionTimer = 0
const TRANSITION_INTERVAL = 120

export function updateDynamicWeather(dt: number): WeatherType | null {
  weatherTransitionTimer += dt
  if (weatherTransitionTimer >= TRANSITION_INTERVAL) {
    weatherTransitionTimer = 0
    const types: WeatherType[] = ['clear', 'overcast', 'rain', 'fog']
    return types[Math.floor(Math.random() * types.length)]
  }
  return null
}

export function resetWeatherTimer(): void {
  weatherTransitionTimer = 0
}
