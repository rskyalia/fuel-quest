const DB_NAME = 'fuel-quest-db'
const DB_VERSION = 2
export const ATTEMPTS_STORE = 'question_attempts'

export function openGameDB(): Promise<IDBDatabase> {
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
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
    req.onblocked = () => reject(new Error('Tutup tab Fuel Quest versi lama untuk memperbarui data.'))
    req.onerror = () => reject(req.error ?? new Error('Failed to open DB'))
  })
}

