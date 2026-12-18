import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore, INITIAL_FUEL, MAX_FUEL, FUEL_REWARD } from '../store/gameStore'
import { QUESTIONS } from '../data/questions'

// Reset the store before each test
beforeEach(() => {
  useGameStore.getState().startGame()
})

describe('Question database', () => {
  it('has at least 20 questions', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(20)
  })

  it('has unique IDs', () => {
    const ids = QUESTIONS.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('each question has 4 options and a valid correctAnswer', () => {
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4)
      expect(q.correctAnswer).toBeGreaterThanOrEqual(0)
      expect(q.correctAnswer).toBeLessThanOrEqual(3)
      expect(q.explanation.length).toBeGreaterThan(0)
    }
  })
})

describe('Fuel system (TEST 1, 3, 6)', () => {
  it('starts with a full tank', () => {
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)
    expect(INITIAL_FUEL).toBe(MAX_FUEL)
  })

  it('consumes fuel while driving', () => {
    const s = useGameStore.getState()
    s.consumeFuel(5)
    expect(useGameStore.getState().fuel).toBe(INITIAL_FUEL - 5)
  })

  it('does not consume fuel during QUIZ / BREAKDOWN / PAUSED', () => {
    const s = useGameStore.getState()
    s.setGameState('QUIZ')
    s.consumeFuel(10)
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)

    s.setGameState('BREAKDOWN')
    s.consumeFuel(10)
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)

    s.setGameState('PAUSED')
    s.consumeFuel(10)
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)
  })

  it('triggers BREAKDOWN (out_of_fuel) when fuel reaches zero', () => {
    const s = useGameStore.getState()
    s.consumeFuel(INITIAL_FUEL - 0.1)
    expect(useGameStore.getState().fuel).toBeCloseTo(0.1)
    s.consumeFuel(1)
    expect(useGameStore.getState().gameState).toBe('BREAKDOWN')
    expect(useGameStore.getState().breakdownReason).toBe('out_of_fuel')
  })

  it('clamps fuel to MAX_FUEL after a correct answer', () => {
    const s = useGameStore.getState()
    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    const q = useGameStore.getState().currentQuestion!
    s.submitAnswer(q.correctAnswer)
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)

    // Refuel again → clamped to 100
    s.confirmAnswerOutcome() // → REFUELING
    useGameStore.getState().setGameState('APPROACHING_STATION')
    useGameStore.getState().openQuiz()
    const q2 = useGameStore.getState().currentQuestion!
    useGameStore.getState().submitAnswer(q2.correctAnswer)
    expect(useGameStore.getState().fuel).toBe(MAX_FUEL)
  })
})

describe('Quiz flow (TEST 2, 3, 4, 5)', () => {
  it('opens a quiz only while approaching the station', () => {
    const s = useGameStore.getState()
    s.openQuiz() // state is PLAYING → ignored
    expect(useGameStore.getState().gameState).toBe('PLAYING')

    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    expect(useGameStore.getState().gameState).toBe('QUIZ')
    expect(useGameStore.getState().currentQuestion).not.toBeNull()
  })

  it('correct answer awards +10 XP, +50 fuel, and REFUELING after confirm', () => {
    const s = useGameStore.getState()
    s.consumeFuel(70)
    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    const q = useGameStore.getState().currentQuestion!
    const xpBefore = useGameStore.getState().progress.xp

    const result = s.submitAnswer(q.correctAnswer)
    expect(result).toBe('correct')
    expect(useGameStore.getState().progress.xp).toBe(xpBefore + 10)
    expect(useGameStore.getState().fuel).toBe(INITIAL_FUEL - 70 + FUEL_REWARD)

    s.confirmAnswerOutcome()
    expect(useGameStore.getState().gameState).toBe('REFUELING')
  })

  it('incorrect answer lets the player retry the same question', () => {
    const s = useGameStore.getState()
    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    const q = useGameStore.getState().currentQuestion!
    const wrongIdx = (q.correctAnswer + 1) % 4

    const result = s.submitAnswer(wrongIdx)
    expect(result).toBe('incorrect')

    s.confirmAnswerOutcome()
    expect(useGameStore.getState().gameState).toBe('QUIZ')
    expect(useGameStore.getState().currentQuestion).toBe(q)
    expect(s.submitAnswer(q.correctAnswer)).toBe('correct')
  })

  it('prevents multiple submissions for the same question', () => {
    const s = useGameStore.getState()
    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    const q = useGameStore.getState().currentQuestion!
    s.submitAnswer(q.correctAnswer)
    const again = s.submitAnswer((q.correctAnswer + 1) % 4)
    expect(again).toBe('correct') // second submission is ignored
  })

  it('retry after breakdown returns to QUIZ and keeps XP/coins earned', () => {
    const s = useGameStore.getState()
    // Earn some XP first
    s.setGameState('APPROACHING_STATION')
    s.openQuiz()
    const q = useGameStore.getState().currentQuestion!
    s.submitAnswer(q.correctAnswer)
    s.confirmAnswerOutcome()
    useGameStore.getState().setGameState('PLAYING')

    // XP should be 10 now
    expect(useGameStore.getState().progress.xp).toBe(10)

    s.consumeFuel(MAX_FUEL)
    expect(useGameStore.getState().gameState).toBe('BREAKDOWN')

    // Retry
    useGameStore.getState().retryQuiz()
    expect(useGameStore.getState().gameState).toBe('QUIZ')
    // Progress intact
    expect(useGameStore.getState().progress.xp).toBe(10)
  })
})

describe('Pause (TEST 9)', () => {
  it('pauses from PLAYING and APPROACHING_STATION, resumes to PLAYING', () => {
    const s = useGameStore.getState()
    s.pauseGame()
    expect(useGameStore.getState().gameState).toBe('PAUSED')
    s.resumeGame()
    expect(useGameStore.getState().gameState).toBe('PLAYING')

    s.setGameState('APPROACHING_STATION')
    s.pauseGame()
    expect(useGameStore.getState().gameState).toBe('PAUSED')
    s.resumeGame()
    expect(useGameStore.getState().gameState).toBe('PLAYING')
  })
})

describe('Mission system (TEST 7)', () => {
  it('completes a mission, activates the next, and blocks completion outside PLAYING', () => {
    const s = useGameStore.getState()

    // Cannot complete from MAIN_MENU-ish states — currently PLAYING, so it works
    s.completeMission()
    const st = useGameStore.getState()
    expect(st.gameState).toBe('MISSION_COMPLETE')
    expect(st.missions[0].completed).toBe(true)
    expect(st.missions[1].active).toBe(true)
    expect(st.progress.completedMissions).toHaveLength(1)

    // While MISSION_COMPLETE, completing again is blocked
    s.completeMission()
    expect(useGameStore.getState().missions[1].completed).toBe(false)
  })

  it('unlocks first-journey achievement on first completion', () => {
    const s = useGameStore.getState()
    s.completeMission()
    expect(useGameStore.getState().progress.achievements).toContain('first-journey')
  })

  it('startGame resets mission progress (TEST 10)', () => {
    const s = useGameStore.getState()
    s.completeMission()
    useGameStore.getState().startGame()
    const st = useGameStore.getState()
    expect(st.missions.every((m) => !m.completed)).toBe(true)
    expect(st.missions[0].active).toBe(true)
    expect(st.fuel).toBe(MAX_FUEL)
    expect(st.progress.xp).toBe(0)
  })

  it('triggers collision game over and allows restart via startGame', () => {
    const s = useGameStore.getState()
    s.triggerCrash()
    expect(useGameStore.getState().gameState).toBe('BREAKDOWN')
    expect(useGameStore.getState().breakdownReason).toBe('collision')

    useGameStore.getState().startGame()
    expect(useGameStore.getState().gameState).toBe('PLAYING')
    expect(useGameStore.getState().breakdownReason).toBeNull()
  })
})

describe('Question-driven routes', () => {
  it('visits each imported question exactly once, including repeat destinations', () => {
    const state = useGameStore.getState
    const bank = QUESTIONS.slice(0, 13).map(q => ({ ...q, id: 'custom-' + q.id }))
    state().setCustomQuestions(bank)
    state().updateSettings({ questionSource: 'custom' })
    state().startGame()
    expect(state().missions).toHaveLength(bank.length)
    expect(new Set(state().missions.map(m => m.destinationId)).size).toBe(10)
    for (const [i, q] of bank.entries()) {
      state().setGameState('PLAYING')
      state().openDestinationQuiz()
      expect(state().currentQuestion).toBe(q)
      state().submitAnswer((q.correctAnswer + 1) % 4)
      state().confirmAnswerOutcome()
      expect(state().currentQuestion).toBe(q)
      expect(state().progress.completedMissions).toHaveLength(i)
      state().submitAnswer(q.correctAnswer)
      state().confirmAnswerOutcome()
      expect(state().gameState).toBe('MISSION_COMPLETE')
      expect(state().progress.completedMissions).toHaveLength(i + 1)
    }
    expect(state().progress.achievements).toContain('city-explorer')
    expect(state().refuelCount).toBe(0)
    state().updateSettings({ questionSource: 'both' })
    state().startGame()
    expect(state().missions.map(m => m.question)).toEqual([...bank, ...QUESTIONS])
    state().setCustomQuestions([])
  })
})
