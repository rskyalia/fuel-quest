import type { Subject, Difficulty } from '../types'

// ── Data model ────────────────────────────────────────────────────────────────
export interface QuestionAttempt {
  id: string
  questionId: string
  subject: Subject
  grade: number
  difficulty: Difficulty
  selectedAnswer: number
  correctAnswer: number
  isCorrect: boolean
  timestamp: number
  timeTakenMs: number
  missionId: string | null
}

export interface SubjectStats {
  subject: Subject
  total: number
  correct: number
  accuracy: number
}

export interface LearningStats {
  totalAttempts: number
  correctAttempts: number
  incorrectAttempts: number
  accuracy: number
  bySubject: SubjectStats[]
  byDifficulty: Record<Difficulty, { total: number; correct: number; accuracy: number }>
  xpEarned: number
  missionsCompleted: number
  longestStreak: number
  currentStreak: number
  sessionStartTime: number
  totalTimeMs: number
}

// ── IndexedDB persistence ────────────────────────────────────────────────────
const DB_NAME = 'fuel-quest-db'
const DB_VERSION = 2
const ATTEMPTS_STORE = 'question_attempts'

function openAnalyticsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('custom_questions')) {
        db.createObjectStore('custom_questions', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(ATTEMPTS_STORE)) {
        const store = db.createObjectStore(ATTEMPTS_STORE, { keyPath: 'id' })
        store.createIndex('subject', 'subject', { unique: false })
        store.createIndex('timestamp', 'timestamp', { unique: false })
        store.createIndex('isCorrect', 'isCorrect', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open DB'))
  })
}

// In-memory fallback if IndexedDB unavailable
let memAttempts: QuestionAttempt[] = []

function loadFromLocalStorage(): QuestionAttempt[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem('fuel-quest-attempts')
    if (raw) return JSON.parse(raw) as QuestionAttempt[]
  } catch {
    // ignore
  }
  return []
}

function saveToLocalStorage(attempts: QuestionAttempt[]): void {
  if (typeof localStorage === 'undefined') return
  try {
    // Keep only last 500 attempts to avoid quota issues
    const trimmed = attempts.slice(-500)
    localStorage.setItem('fuel-quest-attempts', JSON.stringify(trimmed))
  } catch {
    // ignore
  }
}

export async function saveAttempt(attempt: QuestionAttempt): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    memAttempts.push(attempt)
    saveToLocalStorage(memAttempts)
    return
  }
  try {
    const db = await openAnalyticsDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTEMPTS_STORE, 'readwrite')
      tx.objectStore(ATTEMPTS_STORE).put(attempt)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    memAttempts.push(attempt)
    saveToLocalStorage(memAttempts)
  }
}

export async function getAllAttempts(): Promise<QuestionAttempt[]> {
  if (typeof indexedDB === 'undefined') {
    if (memAttempts.length === 0) memAttempts = loadFromLocalStorage()
    return memAttempts
  }
  try {
    const db = await openAnalyticsDB()
    return await new Promise<QuestionAttempt[]>((resolve, reject) => {
      const tx = db.transaction(ATTEMPTS_STORE, 'readonly')
      const req = tx.objectStore(ATTEMPTS_STORE).getAll()
      req.onsuccess = () => resolve((req.result as QuestionAttempt[]) ?? [])
      req.onerror = () => reject(req.error)
    })
  } catch {
    if (memAttempts.length === 0) memAttempts = loadFromLocalStorage()
    return memAttempts
  }
}

export async function clearAllAttempts(): Promise<void> {
  memAttempts = []
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('fuel-quest-attempts')
  }
  if (typeof indexedDB === 'undefined') return
  try {
    const db = await openAnalyticsDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ATTEMPTS_STORE, 'readwrite')
      tx.objectStore(ATTEMPTS_STORE).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // ignore
  }
}

// ── Statistics computation ────────────────────────────────────────────────────
const ALL_SUBJECTS: Subject[] = [
  'Matematika', 'Bahasa Indonesia', 'IPA',
  'Bahasa Inggris', 'Informatika', 'Pengetahuan Umum',
]

export function computeLearningStats(
  attempts: QuestionAttempt[],
  xpEarned: number,
  missionsCompleted: number
): LearningStats {
  const totalAttempts = attempts.length
  const correctAttempts = attempts.filter((a) => a.isCorrect).length
  const incorrectAttempts = totalAttempts - correctAttempts
  const accuracy = totalAttempts > 0 ? (correctAttempts / totalAttempts) * 100 : 0

  // Per-subject
  const bySubject: SubjectStats[] = ALL_SUBJECTS.map((subject) => {
    const subset = attempts.filter((a) => a.subject === subject)
    const correct = subset.filter((a) => a.isCorrect).length
    return {
      subject,
      total: subset.length,
      correct,
      accuracy: subset.length > 0 ? (correct / subset.length) * 100 : 0,
    }
  })

  // Per-difficulty
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard']
  const byDifficulty = {} as LearningStats['byDifficulty']
  for (const d of difficulties) {
    const subset = attempts.filter((a) => a.difficulty === d)
    const correct = subset.filter((a) => a.isCorrect).length
    byDifficulty[d] = {
      total: subset.length,
      correct,
      accuracy: subset.length > 0 ? (correct / subset.length) * 100 : 0,
    }
  }

  // Streak calculation
  let longestStreak = 0
  let currentStreak = 0
  let tempStreak = 0
  for (const a of attempts) {
    if (a.isCorrect) {
      tempStreak++
      if (tempStreak > longestStreak) longestStreak = tempStreak
    } else {
      tempStreak = 0
    }
  }
  // Current streak from end
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].isCorrect) currentStreak++
    else break
  }

  const sessionStartTime = attempts.length > 0 ? attempts[0].timestamp : Date.now()
  const totalTimeMs = attempts.reduce((sum, a) => sum + (a.timeTakenMs || 0), 0)

  return {
    totalAttempts,
    correctAttempts,
    incorrectAttempts,
    accuracy,
    bySubject,
    byDifficulty,
    xpEarned,
    missionsCompleted,
    longestStreak,
    currentStreak,
    sessionStartTime,
    totalTimeMs,
  }
}

// ── Export to CSV ─────────────────────────────────────────────────────────────
export function exportAttemptsToCSV(attempts: QuestionAttempt[]): string {
  const header = 'No,Waktu,Mata Pelajaran,Kelas,Kesulitan,Benar,Waktu (detik)\n'
  const rows = attempts.map((a, i) => {
    const time = new Date(a.timestamp).toLocaleString('id-ID')
    const correct = a.isCorrect ? 'Ya' : 'Tidak'
    const secs = (a.timeTakenMs / 1000).toFixed(1)
    return `${i + 1},"${time}","${a.subject}",${a.grade},"${a.difficulty}","${correct}",${secs}`
  })
  return header + rows.join('\n')
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
