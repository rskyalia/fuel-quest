import type { Question, QuestionSource } from '../types'
import { QUESTIONS as DEFAULT_QUESTIONS } from '../data/questions'

/**
 * Abstraction over custom question persistence so IndexedDB can be swapped
 * for a remote API repository in the future without touching UI or store code.
 */
export interface QuestionRepository {
  getAll(): Promise<Question[]>
  saveAll(questions: Question[]): Promise<void>
  upsertMany(questions: Question[]): Promise<Question[]>
  upsertOne(question: Question): Promise<Question[]>
  deleteById(id: string): Promise<Question[]>
  clear(): Promise<void>
}

const DB_NAME = 'fuel-quest-db'
const DB_VERSION = 1
const STORE_NAME = 'custom_questions'
const FALLBACK_STORAGE_KEY = 'fuel-quest-custom-questions'

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka IndexedDB'))
  })
}

// Memory fallback for SSR / Vitest
let memoryFallback: Question[] = []

function readFallback(): Question[] {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(FALLBACK_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) return parsed
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return [...memoryFallback]
}

function writeFallback(questions: Question[]): void {
  memoryFallback = [...questions]
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(questions))
    } catch {
      // ignore quota errors
    }
  }
}

export class IndexedDBQuestionRepository implements QuestionRepository {
  async getAll(): Promise<Question[]> {
    if (!hasIndexedDB()) return readFallback()
    try {
      const db = await openDB()
      return await new Promise<Question[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const store = tx.objectStore(STORE_NAME)
        const req = store.getAll()
        req.onsuccess = () => resolve((req.result as Question[]) ?? [])
        req.onerror = () => reject(req.error ?? new Error('Gagal membaca soal kustom'))
      })
    } catch {
      return readFallback()
    }
  }

  async saveAll(questions: Question[]): Promise<void> {
    if (!hasIndexedDB()) {
      writeFallback(questions)
      return
    }
    try {
      const db = await openDB()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        store.clear()
        for (const q of questions) {
          store.put(q)
        }
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan soal kustom'))
      })
    } catch {
      writeFallback(questions)
    }
  }

  async upsertMany(incoming: Question[]): Promise<Question[]> {
    const existing = await this.getAll()
    const map = new Map<string, Question>()
    for (const q of existing) map.set(q.id, q)
    for (const q of incoming) map.set(q.id, q)
    const merged = Array.from(map.values())
    await this.saveAll(merged)
    return merged
  }

  async upsertOne(question: Question): Promise<Question[]> {
    return this.upsertMany([question])
  }

  async deleteById(id: string): Promise<Question[]> {
    const existing = await this.getAll()
    const next = existing.filter((q) => q.id !== id)
    await this.saveAll(next)
    return next
  }

  async clear(): Promise<void> {
    if (!hasIndexedDB()) {
      writeFallback([])
      return
    }
    try {
      const db = await openDB()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        const store = tx.objectStore(STORE_NAME)
        store.clear()
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus bank soal kustom'))
      })
    } catch {
      writeFallback([])
    }
  }
}

export const questionRepository: QuestionRepository = new IndexedDBQuestionRepository()

/**
 * Resolves the active gameplay question pool according to user settings,
 * safely falling back to default questions if custom bank is empty.
 */
export function selectQuestionPool(
  source: QuestionSource,
  customQuestions: Question[]
): Question[] {
  if (source === 'custom') {
    return customQuestions.length > 0 ? customQuestions : DEFAULT_QUESTIONS
  }
  if (source === 'both') {
    return customQuestions.length > 0
      ? [...DEFAULT_QUESTIONS, ...customQuestions]
      : DEFAULT_QUESTIONS
  }
  return DEFAULT_QUESTIONS
}

export function pickNextQuestion(
  source: QuestionSource,
  customQuestions: Question[],
  excludeIds: string[] = []
): Question {
  const all = selectQuestionPool(source, customQuestions)
  const easy = all.filter((q) => q.grade <= 3 && q.difficulty === 'easy')
  const pool = easy.length >= 4 ? easy : all
  const fresh = pool.filter((q) => !excludeIds.includes(q.id))
  const candidates = fresh.length > 0 ? fresh : pool
  return candidates[Math.floor(Math.random() * candidates.length)]
}
