import { create } from 'zustand'
import type { GameState, PlayerProgress, GameSettings, Question, Mission } from '../types'
import { INITIAL_MISSIONS } from '../data/missions'
import { getRandomQuestion } from '../data/questions'

// ─── Constants ────────────────────────────────────────────────────────────────
export const MAX_FUEL = 100
export const INITIAL_FUEL = 60
export const FUEL_REWARD = 30
export const FUEL_CONSUMPTION_RATE = 0.012 // fuel per world-unit driven

export type BreakdownReason = 'wrong_answer' | 'out_of_fuel' | null
export type AnswerResult = 'correct' | 'incorrect' | null

interface GameStore {
  // ── Core state ──
  gameState: GameState
  fuel: number
  maxFuel: number
  runId: number
  progress: PlayerProgress
  settings: GameSettings
  missions: Mission[]

  // ── Quiz state ──
  currentQuestion: Question | null
  answerResult: AnswerResult
  lastQuestionIds: string[]
  consecutiveCorrect: number
  refuelCount: number

  // ── Breakdown state ──
  breakdownReason: BreakdownReason

  // ── Achievements ──
  showAchievement: string | null

  // ── Actions ──
  setGameState: (state: GameState) => void
  startGame: () => void
  pauseGame: () => void
  resumeGame: () => void
  backToMenu: () => void

  consumeFuel: (amount: number) => void
  addFuel: (amount: number) => void

  openQuiz: () => void
  submitAnswer: (answerIndex: number) => AnswerResult
  confirmAnswerOutcome: () => void
  retryQuiz: () => void

  completeMission: () => void
  addXP: (amount: number) => void
  addCoins: (amount: number) => void

  updateSettings: (settings: Partial<GameSettings>) => void
  dismissAchievement: () => void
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
  settings: {
    musicVolume: 0.4,
    sfxVolume: 0.7,
    graphicsQuality: 'medium',
    cameraFov: 18,
  },
  missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
  currentQuestion: null,
  answerResult: null,
  lastQuestionIds: [],
  consecutiveCorrect: 0,
  refuelCount: 0,
  breakdownReason: null,
  showAchievement: null,

  // ── State transitions ──────────────────────────────────────────────────────
  setGameState: (state) => set({ gameState: state }),

  startGame: () =>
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
    })),

  pauseGame: () => {
    const { gameState } = get()
    if (gameState === 'PLAYING' || gameState === 'APPROACHING_STATION') {
      set({ gameState: 'PAUSED' })
    }
  },

  resumeGame: () => {
    if (get().gameState === 'PAUSED') set({ gameState: 'PLAYING' })
  },

  backToMenu: () => set({ gameState: 'MAIN_MENU' }),

  // ── Fuel ──────────────────────────────────────────────────────────────────
  consumeFuel: (amount) => {
    const { fuel, gameState } = get()
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    const next = Math.max(0, fuel - amount)
    if (next <= 0) {
      if (fuel > 0) {
        // Just ran dry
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
    const { lastQuestionIds, gameState } = get()
    if (gameState !== 'APPROACHING_STATION') return
    const question = getRandomQuestion(lastQuestionIds)
    set({
      gameState: 'QUIZ',
      currentQuestion: question,
      answerResult: null,
      lastQuestionIds: [...lastQuestionIds, question.id].slice(-5),
    })
  },

  /**
   * Evaluates the chosen answer. Awards fuel + XP immediately on a correct
   * pick, but leaves `gameState` as QUIZ so the UI can show feedback.
   * The UI then calls `confirmAnswerOutcome()` to advance the state machine.
   */
  submitAnswer: (answerIndex) => {
    const { currentQuestion, answerResult, consecutiveCorrect, refuelCount, fuel, maxFuel } = get()
    if (!currentQuestion || answerResult !== null) return answerResult

    if (answerIndex === currentQuestion.correctAnswer) {
      const newConsec = consecutiveCorrect + 1
      const newRefuel = refuelCount + 1

      // Achievements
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

      set((state) => ({
        answerResult: 'correct',
        consecutiveCorrect: newConsec,
        refuelCount: newRefuel,
        fuel: Math.min(maxFuel, fuel + FUEL_REWARD),
        progress: { ...state.progress, xp: state.progress.xp + 10, achievements },
        showAchievement: toast,
      }))
      return 'correct'
    }

    set({ answerResult: 'incorrect', consecutiveCorrect: 0 })
    return 'incorrect'
  },

  /** Advances out of the quiz, after the UI has shown its feedback. */
  confirmAnswerOutcome: () => {
    const { answerResult } = get()
    if (answerResult === 'correct') {
      set({ gameState: 'REFUELING', currentQuestion: null, answerResult: null })
    } else if (answerResult === 'incorrect') {
      set({
        gameState: 'BREAKDOWN',
        breakdownReason: 'wrong_answer',
        currentQuestion: null,
        answerResult: null,
      })
    }
  },

  retryQuiz: () => {
    const { lastQuestionIds } = get()
    const question = getRandomQuestion(lastQuestionIds)
    set({
      gameState: 'QUIZ',
      currentQuestion: question,
      answerResult: null,
      breakdownReason: null,
      lastQuestionIds: [...lastQuestionIds, question.id].slice(-5),
    })
  },

  // ── Mission ───────────────────────────────────────────────────────────────
  completeMission: () => {
    const { missions, progress, gameState } = get()
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    const activeMission = missions.find((m) => m.active && !m.completed)
    if (!activeMission) return

    const updatedMissions = missions.map((m) =>
      m.id === activeMission.id ? { ...m, completed: true, active: false } : { ...m }
    )

    // Activate the next mission if any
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

  updateSettings: (newSettings) =>
    set((state) => ({ settings: { ...state.settings, ...newSettings } })),

  dismissAchievement: () => set({ showAchievement: null }),
}))
