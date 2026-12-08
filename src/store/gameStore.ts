import { create } from 'zustand'
import type {
  GameState,
  PlayerProgress,
  GameSettings,
  Question,
  Mission,
  FeedbackNotification,
} from '../types'
import { INITIAL_MISSIONS } from '../data/missions'
import { pickNextQuestion, questionRepository } from '../systems/questionStorage'
import { resetVehicleRuntimeState } from '../systems/vehicleState'
import { saveAttempt } from '../systems/learningAnalytics'

// ─── Constants ────────────────────────────────────────────────────────────────
export const MAX_FUEL = 100
export const INITIAL_FUEL = 100
export const FUEL_REWARD = 50
export const FUEL_CONSUMPTION_RATE = 0.08 // fuel per world-unit driven (reduced so focus is on quiz)
export const FUEL_PENALTY_COLLISION = 10 // 10% fuel loss on collision

const SETTINGS_STORAGE_KEY = 'fuel-quest-settings-v4'

export type BreakdownReason = 'wrong_answer' | 'out_of_fuel' | 'collision' | null
export type AnswerResult = 'correct' | 'incorrect' | null

const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.4,
  sfxVolume: 0.7,
  graphicsQuality: 'medium',
  cameraFov: 60,
  cameraMode: 'high-chase',
  trafficDensity: 'low',
  questionSource: 'both',
  selectedCharacter: 'male-a',
  weatherType: 'clear',
  timeOfDay: 'day',
  dynamicWeather: false,
}

function loadSavedSettings(): GameSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<GameSettings>
    const fov =
      typeof parsed.cameraFov === 'number' && parsed.cameraFov >= 45 && parsed.cameraFov <= 80
        ? parsed.cameraFov
        : DEFAULT_SETTINGS.cameraFov
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      cameraFov: fov,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function saveSettings(settings: GameSettings): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage quota errors
  }
}

let nextNotificationId = 1

interface GameStore {
  // ── Core state ──
  gameState: GameState
  fuel: number
  maxFuel: number
  runId: number
  progress: PlayerProgress
  settings: GameSettings
  missions: Mission[]
  cameraResetTick: number

  // ── Quiz & Custom Question Bank ──
  currentQuestion: Question | null
  answerResult: AnswerResult
  lastQuestionIds: string[]
  consecutiveCorrect: number
  refuelCount: number
  customQuestions: Question[]
  customQuestionsLoaded: boolean
  wrongAttempts: number // Track wrong attempts for quiz retry system
  quizContext: 'gas_station' | 'destination' | null // Track where quiz is happening
  collisionCheckpoint: { x: number; z: number } | null // Store collision position for respawn
  quizOpenTime: number | null // Track when quiz was opened to compute time taken

  // ── Breakdown state ──
  breakdownReason: BreakdownReason

  // ── Achievements & HUD Notifications ──
  showAchievement: string | null
  notifications: FeedbackNotification[]

  // ── Nitro Boost ──
  nitroEnergy: number
  nitroActive: boolean
  nitroCooldown: number

  // ── Actions ──
  setGameState: (state: GameState) => void
  startGame: () => void
  pauseGame: () => void
  resumeGame: () => void
  backToMenu: () => void

  consumeFuel: (amount: number) => void
  addFuel: (amount: number) => void

  openQuiz: () => void
  openDestinationQuiz: () => void
  submitAnswer: (answerIndex: number) => AnswerResult
  confirmAnswerOutcome: () => void
  retryQuiz: () => void
  triggerCrash: (posX?: number, posZ?: number) => void

  loadCustomQuestions: () => Promise<void>
  setCustomQuestions: (questions: Question[]) => void

  completeMission: () => void
  addXP: (amount: number) => void
  addCoins: (amount: number) => void
  addStars: (amount: number) => void

  updateSettings: (settings: Partial<GameSettings>) => void
  cycleCameraMode: () => void
  triggerCameraReset: () => void
  dismissAchievement: () => void
  pushNotification: (text: string, tone?: FeedbackNotification['tone']) => void
  dismissNotification: (id: number) => void
  
  // Nitro actions
  activateNitro: () => boolean
  updateNitro: (dt: number) => void
  addNitroEnergy: (amount: number) => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  gameState: 'MAIN_MENU',
  fuel: INITIAL_FUEL,
  maxFuel: MAX_FUEL,
  runId: 0,
  progress: {
    xp: 0,
    coins: 0,
    stars: 0,
    achievements: [],
    completedMissions: [],
    currentMissionIndex: 0,
  },
  settings: loadSavedSettings(),
  missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
  cameraResetTick: 0,

  currentQuestion: null,
  answerResult: null,
  lastQuestionIds: [],
  consecutiveCorrect: 0,
  refuelCount: 0,
  customQuestions: [],
  customQuestionsLoaded: false,
  wrongAttempts: 0,
  quizContext: null,
  collisionCheckpoint: null,
  quizOpenTime: null,

  breakdownReason: null,
  showAchievement: null,
  notifications: [],
  nitroEnergy: 0,
  nitroActive: false,
  nitroCooldown: 0,

  // ── State transitions ──────────────────────────────────────────────────────
  setGameState: (state) => set({ gameState: state }),

  startGame: () => {
    resetVehicleRuntimeState()
    set((s) => ({
      gameState: 'PLAYING',
      runId: s.runId + 1,
      fuel: INITIAL_FUEL,
      progress: {
        xp: 0,
        coins: 0,
        stars: 0,
        achievements: [],
        completedMissions: [],
        currentMissionIndex: 0,
      },
      missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
      currentQuestion: null,
      answerResult: null,
      lastQuestionIds: [],
      consecutiveCorrect: 0,
      refuelCount: 0,
      breakdownReason: null,
      showAchievement: null,
      notifications: [],
      wrongAttempts: 0,
      quizContext: null,
      collisionCheckpoint: null,
      quizOpenTime: null,
      nitroEnergy: 50,
      nitroActive: false,
      nitroCooldown: 0,
    }))
  },

  pauseGame: () => {
    const { gameState } = get()
    if (gameState === 'PLAYING' || gameState === 'APPROACHING_STATION') {
      set({ gameState: 'PAUSED' })
    }
  },

  resumeGame: () => {
    if (get().gameState === 'PAUSED') set({ gameState: 'PLAYING' })
  },

  backToMenu: () => set({ gameState: 'MAIN_MENU', notifications: [] }),

  // ── Fuel ──────────────────────────────────────────────────────────────────
  consumeFuel: (amount) => {
    const { fuel, gameState } = get()
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    const next = Math.max(0, fuel - amount)
    if (next <= 0) {
      if (fuel > 0) {
        set({ fuel: 0, gameState: 'BREAKDOWN', breakdownReason: 'out_of_fuel' })
      }
    } else {
      set({ fuel: next })
    }
  },

  addFuel: (amount) => {
    const { fuel, maxFuel } = get()
    set({ fuel: Math.min(maxFuel, fuel + amount) })
  },

  // ── Quiz ──────────────────────────────────────────────────────────────────
  openQuiz: () => {
    const { lastQuestionIds, gameState, settings, customQuestions } = get()
    if (gameState !== 'APPROACHING_STATION') return
    const question = pickNextQuestion(settings.questionSource, customQuestions, lastQuestionIds)
    set({
      gameState: 'QUIZ',
      currentQuestion: question,
      answerResult: null,
      lastQuestionIds: [...lastQuestionIds, question.id].slice(-6),
      wrongAttempts: 0,
      quizContext: 'gas_station',
      quizOpenTime: Date.now(),
    })
  },

  openDestinationQuiz: () => {
    const { lastQuestionIds, settings, customQuestions } = get()
    const question = pickNextQuestion(settings.questionSource, customQuestions, lastQuestionIds)
    set({
      gameState: 'QUIZ',
      currentQuestion: question,
      answerResult: null,
      lastQuestionIds: [...lastQuestionIds, question.id].slice(-6),
      wrongAttempts: 0,
      quizContext: 'destination',
      quizOpenTime: Date.now(),
    })
  },

  submitAnswer: (answerIndex) => {
    const { currentQuestion, answerResult, consecutiveCorrect, refuelCount, fuel, maxFuel, quizContext, quizOpenTime, progress, missions } = get()
    if (!currentQuestion || answerResult !== null) return answerResult

    const timeTakenMs = quizOpenTime ? Date.now() - quizOpenTime : 0
    const activeMission = missions.find((m) => m.active && !m.completed)

    if (answerIndex === currentQuestion.correctAnswer) {
      const newConsec = consecutiveCorrect + 1
      const newRefuel = refuelCount + 1

      const achievements = [...get().progress.achievements]
      let toast: string | null = null
      if (newConsec >= 3 && !achievements.includes('smart-driver')) {
        achievements.push('smart-driver')
        toast = 'smart-driver'
      }
      if (newRefuel >= 5 && !achievements.includes('fuel-master')) {
        achievements.push('fuel-master')
        toast = toast ?? 'fuel-master'
      }

      // Add fuel only for gas station quiz, not destination quiz
      const fuelGain = quizContext === 'gas_station' ? FUEL_REWARD : 0

      set((state) => ({
        answerResult: 'correct',
        consecutiveCorrect: newConsec,
        refuelCount: newRefuel,
        fuel: Math.min(maxFuel, fuel + fuelGain),
        // Award 25 nitro energy on correct quiz answer
        nitroEnergy: Math.min(100, state.nitroEnergy + 25),
        progress: { ...state.progress, xp: state.progress.xp + 10, achievements },
        showAchievement: toast,
        wrongAttempts: 0,
        quizOpenTime: null,
      }))

      // Save attempt to analytics
      void saveAttempt({
        id: crypto.randomUUID(),
        questionId: currentQuestion.id,
        subject: currentQuestion.subject,
        grade: currentQuestion.grade,
        difficulty: currentQuestion.difficulty,
        selectedAnswer: answerIndex,
        correctAnswer: currentQuestion.correctAnswer,
        isCorrect: true,
        timestamp: Date.now(),
        timeTakenMs,
        missionId: activeMission?.id ?? null,
      })

      return 'correct'
    }

    // Wrong answer
    const newWrongAttempts = get().wrongAttempts + 1
    set({ answerResult: 'incorrect', consecutiveCorrect: 0, wrongAttempts: newWrongAttempts, quizOpenTime: null })

    // Save incorrect attempt to analytics
    void saveAttempt({
      id: crypto.randomUUID(),
      questionId: currentQuestion.id,
      subject: currentQuestion.subject,
      grade: currentQuestion.grade,
      difficulty: currentQuestion.difficulty,
      selectedAnswer: answerIndex,
      correctAnswer: currentQuestion.correctAnswer,
      isCorrect: false,
      timestamp: Date.now(),
      timeTakenMs,
      missionId: activeMission?.id ?? null,
    })

    return 'incorrect'
  },

  confirmAnswerOutcome: () => {
    const { answerResult, wrongAttempts, quizContext } = get()
    
    if (answerResult === 'correct') {
      if (quizContext === 'gas_station') {
        // Gas station quiz: refuel and continue
        set({ gameState: 'REFUELING', currentQuestion: null, answerResult: null, wrongAttempts: 0, quizContext: null, quizOpenTime: null })
      } else if (quizContext === 'destination') {
        // Destination quiz: complete mission and continue
        set({ currentQuestion: null, answerResult: null, wrongAttempts: 0, quizContext: null, quizOpenTime: null })
        get().completeMission()
        // Reset destination quiz flag in vehicle state so next mission can trigger quiz
        // This is handled through the runId increment in completeMission flow
      }
    } else if (answerResult === 'incorrect') {
      if (wrongAttempts >= Number.MAX_SAFE_INTEGER) {
        // Failed twice: restart from checkpoint
        set({
          gameState: 'BREAKDOWN',
          breakdownReason: 'wrong_answer',
          currentQuestion: null,
          answerResult: null,
          wrongAttempts: 0,
          quizContext: null,
          quizOpenTime: null,
        })
      } else {
        // Give one more chance: load new question
        const { lastQuestionIds, settings, customQuestions } = get()
        const question = pickNextQuestion(settings.questionSource, customQuestions, lastQuestionIds)
        set({
          currentQuestion: question,
          answerResult: null,
          lastQuestionIds: [...lastQuestionIds, question.id].slice(-6),
          quizOpenTime: Date.now(),
        })
      }
    }
  },

  retryQuiz: () => {
    const { lastQuestionIds, settings, customQuestions } = get()
    const question = pickNextQuestion(settings.questionSource, customQuestions, lastQuestionIds)
    set({
      gameState: 'QUIZ',
      currentQuestion: question,
      answerResult: null,
      breakdownReason: null,
      lastQuestionIds: [...lastQuestionIds, question.id].slice(-6),
      wrongAttempts: 0,
      quizContext: 'gas_station',
      quizOpenTime: Date.now(),
    })
  },

  triggerCrash: (posX?: number, posZ?: number) => {
    const { gameState, fuel, maxFuel } = get()
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    
    // Reduce fuel by 10%
    const fuelLoss = maxFuel * 0
    const newFuel = Math.max(0, fuel - fuelLoss)
    
    set({
      gameState: 'BREAKDOWN',
      breakdownReason: 'collision',
      currentQuestion: null,
      answerResult: null,
      fuel: newFuel,
      collisionCheckpoint: posX !== undefined && posZ !== undefined
        ? { x: posX, z: posZ }
        : null,
    })
  },

  // ── Custom Questions ──────────────────────────────────────────────────────
  loadCustomQuestions: async () => {
    const loaded = await questionRepository.getAll()
    set({ customQuestions: loaded, customQuestionsLoaded: true })
  },

  setCustomQuestions: (questions) => {
    set({ customQuestions: questions, customQuestionsLoaded: true })
  },

  // ── Mission ───────────────────────────────────────────────────────────────
  completeMission: () => {
    const { missions, progress } = get()
    const activeMission = missions.find((m) => m.active && !m.completed)
    if (!activeMission) return

    const updatedMissions = missions.map((m) =>
      m.id === activeMission.id ? { ...m, completed: true, active: false } : { ...m }
    )

    const idx = missions.indexOf(activeMission)
    if (idx + 1 < missions.length) {
      updatedMissions[idx + 1] = { ...updatedMissions[idx + 1], active: true }
    }

    const newCompleted = [...progress.completedMissions, activeMission.id]
    const achievements = [...progress.achievements]
    let toast: string | null = null

    if (newCompleted.length === 1 && !achievements.includes('first-journey')) {
      achievements.push('first-journey')
      toast = 'first-journey'
    }
    if (
      (activeMission.destinationId === 'hospital' || activeMission.destinationId === 'museum') &&
      !achievements.includes('long-distance')
    ) {
      achievements.push('long-distance')
      toast = toast ?? 'long-distance'
    }
    if (newCompleted.length >= missions.length && !achievements.includes('city-explorer')) {
      achievements.push('city-explorer')
      toast = toast ?? 'city-explorer'
    }

    set({
      missions: updatedMissions,
      gameState: 'MISSION_COMPLETE',
      showAchievement: toast,
      progress: {
        ...progress,
        completedMissions: newCompleted,
        currentMissionIndex: Math.min(progress.currentMissionIndex + 1, missions.length - 1),
        achievements,
      },
    })
  },

  addXP: (amount) =>
    set((state) => ({ progress: { ...state.progress, xp: state.progress.xp + amount } })),

  addCoins: (amount) =>
    set((state) => ({ progress: { ...state.progress, coins: state.progress.coins + amount } })),

  addStars: (amount) =>
    set((state) => ({ progress: { ...state.progress, stars: state.progress.stars + amount } })),

  updateSettings: (newSettings) =>
    set((state) => {
      const merged = { ...state.settings, ...newSettings }
      saveSettings(merged)
      return { settings: merged }
    }),

  cycleCameraMode: () =>
    set((state) => {
      const nextMode: GameSettings['cameraMode'] =
        state.settings.cameraMode === 'chase' ? 'high-chase' : 'chase'
      const merged: GameSettings = { ...state.settings, cameraMode: nextMode }
      saveSettings(merged)
      return { settings: merged }
    }),

  triggerCameraReset: () => set((state) => ({ cameraResetTick: state.cameraResetTick + 1 })),

  dismissAchievement: () => set({ showAchievement: null }),

  pushNotification: (text, tone = 'info') =>
    set((state) => {
      const id = nextNotificationId++
      return {
        notifications: [...state.notifications.slice(-2), { id, text, tone }],
      }
    }),

  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  // ── Nitro Boost ───────────────────────────────────────────────────────────
  activateNitro: () => {
    const { nitroEnergy, nitroActive, nitroCooldown, gameState } = get()
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return false
    if (nitroActive || nitroCooldown > 0 || nitroEnergy < 30) return false
    
    set({ nitroActive: true })
    return true
  },

  updateNitro: (dt) => {
    const { nitroActive, nitroCooldown } = get()
    if (nitroActive) {
      set((state) => {
        const newEnergy = Math.max(0, state.nitroEnergy - dt * 15) // Consume 15 energy/sec
        const stillActive = newEnergy > 0
        return {
          nitroEnergy: newEnergy,
          nitroActive: stillActive,
          nitroCooldown: stillActive ? 0 : 8, // 8 sec cooldown after use
        }
      })
    } else if (nitroCooldown > 0) {
      set({ nitroCooldown: Math.max(0, nitroCooldown - dt) })
    }
  },

  addNitroEnergy: (amount) => {
    set((state) => ({ nitroEnergy: Math.min(100, state.nitroEnergy + amount) }))
  },
}))

// Eagerly load custom questions from IndexedDB in browser environments
if (typeof window !== 'undefined') {
  void useGameStore.getState().loadCustomQuestions()
}
