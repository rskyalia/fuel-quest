import * as THREE from 'three'

// ─── Game States ────────────────────────────────────────────────────────────
export type GameState =
  | 'MAIN_MENU'
  | 'PLAYING'
  | 'APPROACHING_STATION'
  | 'QUIZ'
  | 'REFUELING'
  | 'BREAKDOWN'
  | 'DESTINATION_REACHED'
  | 'MISSION_COMPLETE'
  | 'PAUSED'

// ─── Camera & Traffic & Question Source Settings ─────────────────────────────
export type CameraMode = 'chase' | 'high-chase'
export type TrafficDensity = 'low' | 'medium' | 'high'
export type QuestionSource = 'default' | 'custom' | 'both'
export type WeatherType = 'clear' | 'rain' | 'fog' | 'overcast'
export type TimeOfDay = 'day' | 'sunset' | 'night' | 'dawn'

// ─── Quiz / Questions ────────────────────────────────────────────────────────
export const SUPPORTED_SUBJECTS = [
  'Matematika',
  'Bahasa Indonesia',
  'IPA',
  'Bahasa Inggris',
  'Informatika',
  'Pengetahuan Umum',
] as const

export type Subject = (typeof SUPPORTED_SUBJECTS)[number]

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Question {
  id: string
  subject: Subject
  grade: number
  difficulty: Difficulty
  question: string
  options: [string, string, string, string]
  correctAnswer: 0 | 1 | 2 | 3
  explanation: string
}

// ─── Missions / Destinations ─────────────────────────────────────────────────
export interface Destination {
  id: string
  name: string
  description: string
  position: THREE.Vector3
  xpReward: number
  coinReward: number
  unlockOrder: number
}

export interface Mission {
  question: Question
  id: string
  destinationId: string
  title: string
  description: string
  completed: boolean
  active: boolean
}

// ─── City Districts & Buildings ──────────────────────────────────────────────
export type DistrictId =
  | 'residential'
  | 'school'
  | 'commercial'
  | 'center'
  | 'science'
  | 'park'
  | 'gas_station'

export interface DistrictInfo {
  id: DistrictId
  name: string
  color: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface BuildingCollider {
  id: string
  x: number
  z: number
  halfW: number
  halfD: number
  height: number
}

export interface GasStationSpot {
  id: string
  name: string
  position: THREE.Vector3
  radius: number
}

// ─── NPC Traffic ─────────────────────────────────────────────────────────────
export type NPCVehicleType = 'car' | 'taxi' | 'family' | 'van' | 'bus'

export interface NPCVehicleState {
  id: string
  type: NPCVehicleType
  color: string
  x: number
  z: number
  rotation: number
  speed: number
  maxSpeed: number
  length: number
  width: number
  currentNodeId: string
  targetNodeId: string
  prevNodeId: string
  isStopped: boolean
  active: boolean
}

// ─── Obstacles & Collectibles ────────────────────────────────────────────────
export type StaticObstacleType =
  | 'cone'
  | 'barrier'
  | 'pothole'
  | 'construction'
  | 'fallen'

export type ObstacleEffect =
  | 'slow'
  | 'shake'
  | 'block'
  | 'yield'

export interface StaticObstacle {
  id: string
  type: StaticObstacleType
  x: number
  z: number
  rotation: number
  radius: number
  effect: ObstacleEffect
  active: boolean
  label?: string
}

export interface CrossingPedestrian {
  id: string
  intersectionX: number
  intersectionZ: number
  axis: 'x' | 'z'
  offset: number
  phase: number
  speed: number
  walking: boolean
  direction: number
  x: number
  z: number
  rotation: number
  radius: number
  active: boolean
}

export type CollectibleType = 'coin' | 'star' | 'fuel'

export interface CollectibleItem {
  id: string
  type: CollectibleType
  x: number
  z: number
  amount: number
  active: boolean
  respawnAt: number
}

export interface FeedbackNotification {
  id: number
  text: string
  tone: 'info' | 'warning' | 'reward'
}

// ─── Player Progress ─────────────────────────────────────────────────────────
export interface PlayerProgress {
  xp: number
  coins: number
  stars: number
  achievements: string[]
  completedMissions: string[]
  currentMissionIndex: number
}

// ─── Achievements ─────────────────────────────────────────────────────────────
export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  unlocked: boolean
}

// ─── Fuel ────────────────────────────────────────────────────────────────────
export interface FuelState {
  current: number
  max: number
}

// ─── Waypoint Navigation ─────────────────────────────────────────────────────
export interface Waypoint {
  id: string
  position: THREE.Vector3
  connections: string[]
}

export interface VehicleState {
  position: THREE.Vector3
  rotation: number
  speed: number
  isMoving: boolean
  isBreakdown: boolean
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export interface GameSettings {
  musicVolume: number
  sfxVolume: number
  graphicsQuality: 'low' | 'medium' | 'high'
  cameraFov: number
  cameraMode: CameraMode
  trafficDensity: TrafficDensity
  questionSource: QuestionSource
  selectedCharacter: string
  weatherType: WeatherType
  timeOfDay: TimeOfDay
  dynamicWeather: boolean
}

// ─── Custom Spreadsheet Import ───────────────────────────────────────────────
export interface ImportRowResult {
  rowNumber: number
  raw: Record<string, string>
  question: Question | null
  errors: string[]
  isValid: boolean
}

export interface ImportParseSummary {
  fileName: string
  totalRows: number
  validCount: number
  invalidCount: number
  missingColumns: string[]
  rows: ImportRowResult[]
}
