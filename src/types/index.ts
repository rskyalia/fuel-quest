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

// ─── Quiz / Questions ────────────────────────────────────────────────────────
export type Subject =
  | 'Matematika'
  | 'Bahasa Indonesia'
  | 'IPA'
  | 'Bahasa Inggris'
  | 'Informatika'
  | 'Pengetahuan Umum'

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
  id: string
  destinationId: string
  title: string
  description: string
  completed: boolean
  active: boolean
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
  cameraFov: number  // 3 = narrow/zoomed-in, 10 = wide/zoomed-out
}
