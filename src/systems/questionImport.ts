import * as XLSX from 'xlsx'
import {
  SUPPORTED_SUBJECTS,
  type Difficulty,
  type ImportParseSummary,
  type ImportRowResult,
  type Question,
  type Subject,
} from '../types'

export const REQUIRED_COLUMNS = [
  'id',
  'subject',
  'grade',
  'difficulty',
  'question',
  'optionA',
  'optionB',
  'optionC',
  'optionD',
  'correctAnswer',
  'explanation',
] as const

const ALLOWED_DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

const ANSWER_MAP: Record<string, 0 | 1 | 2 | 3> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
}

/**
 * Normalizes untrusted spreadsheet cell values into plain text strings.
 * Strips null bytes/control characters; never executes formulas or HTML.
 */
export function sanitizeCellText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/\r\n/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

function normalizeHeader(header: string): string {
  const cleaned = sanitizeCellText(header).replace(/[\s_-]+/g, '').toLowerCase()
  const match = REQUIRED_COLUMNS.find((col) => col.toLowerCase() === cleaned)
  return match ?? sanitizeCellText(header)
}

function normalizeSubject(raw: string): Subject | null {
  const trimmed = sanitizeCellText(raw)
  const found = SUPPORTED_SUBJECTS.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  )
  return found ?? null
}

function normalizeDifficulty(raw: string): Difficulty | null {
  const lower = sanitizeCellText(raw).toLowerCase()
  if (lower === 'mudah') return 'easy'
  if (lower === 'sedang') return 'medium'
  if (lower === 'sulit') return 'hard'
  return ALLOWED_DIFFICULTIES.includes(lower as Difficulty)
    ? (lower as Difficulty)
    : null
}

/**
 * Validates a single plain-text record into a Question or list of Indonesian error messages.
 */
export function validateQuestionRecord(
  raw: Record<string, string>,
  rowNumber: number,
  seenIds: Set<string>,
  existingIds: Set<string> = new Set()
): ImportRowResult {
  const errors: string[] = []

  const id = sanitizeCellText(raw.id)
  const subjectRaw = sanitizeCellText(raw.subject)
  const gradeRaw = sanitizeCellText(raw.grade)
  const difficultyRaw = sanitizeCellText(raw.difficulty)
  const questionText = sanitizeCellText(raw.question)
  const optionA = sanitizeCellText(raw.optionA)
  const optionB = sanitizeCellText(raw.optionB)
  const optionC = sanitizeCellText(raw.optionC)
  const optionD = sanitizeCellText(raw.optionD)
  const correctRaw = sanitizeCellText(raw.correctAnswer).toUpperCase()
  const explanation = sanitizeCellText(raw.explanation)

  if (!id) {
    errors.push('Kolom "id" wajib diisi.')
  } else {
    const idKey = id.toLowerCase()
    if (seenIds.has(idKey)) {
      errors.push(`ID "${id}" duplikat di dalam file ini.`)
    } else {
      seenIds.add(idKey)
    }
    if (existingIds.has(idKey)) {
      errors.push(`ID "${id}" sudah ada di bank soal kustom.`)
    }
  }

  const subject = normalizeSubject(subjectRaw)
  if (!subject) {
    errors.push(
      `Mata pelajaran "${subjectRaw || '(kosong)'}" tidak didukung. Pilih: ${SUPPORTED_SUBJECTS.join(', ')}.`
    )
  }

  const gradeNum = Number(gradeRaw)
  if (!Number.isInteger(gradeNum) || gradeNum < 1 || gradeNum > 6) {
    errors.push(`Kelas "${gradeRaw || '(kosong)'}" harus berupa angka 1 sampai 6.`)
  }

  const difficulty = normalizeDifficulty(difficultyRaw)
  if (!difficulty) {
    errors.push(
      `Tingkat kesulitan "${difficultyRaw || '(kosong)'}" harus bernilai easy, medium, atau hard.`
    )
  }

  if (!questionText) {
    errors.push('Teks pertanyaan ("question") tidak boleh kosong.')
  }

  if (!optionA || !optionB || !optionC || !optionD) {
    errors.push('Keempat pilihan jawaban (optionA, optionB, optionC, optionD) wajib diisi.')
  }

  const answerIdx = ANSWER_MAP[correctRaw]
  if (answerIdx === undefined) {
    errors.push(`Jawaban benar "${correctRaw || '(kosong)'}" harus A, B, C, atau D.`)
  }

  const isValid = errors.length === 0
  const question: Question | null = isValid && subject && difficulty
    ? {
        id,
        subject,
        grade: gradeNum,
        difficulty,
        question: questionText,
        options: [optionA, optionB, optionC, optionD],
        correctAnswer: answerIdx,
        explanation: explanation || `Jawaban yang benar adalah ${correctRaw}.`,
      }
    : null

  return {
    rowNumber,
    raw: {
      id,
      subject: subject ?? subjectRaw,
      grade: gradeRaw,
      difficulty: difficulty ?? difficultyRaw,
      question: questionText,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer: correctRaw,
      explanation,
    },
    question,
    errors,
    isValid,
  }
}

/**
 * Parses an ArrayBuffer from an .xlsx or .csv file safely without evaluating formulas or HTML.
 */
export function parseQuestionSpreadsheet(
  data: ArrayBuffer,
  fileName: string,
  existingQuestions: Question[] = []
): ImportParseSummary {
  const workbook = XLSX.read(data, {
    type: 'array',
    cellFormula: false,
    cellHTML: false,
    cellNF: false,
    cellStyles: false,
  })

  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    return {
      fileName,
      totalRows: 0,
      validCount: 0,
      invalidCount: 0,
      missingColumns: [...REQUIRED_COLUMNS],
      rows: [],
    }
  }

  const sheet = workbook.Sheets[firstSheetName]
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
    blankrows: false,
  })

  if (matrix.length === 0) {
    return {
      fileName,
      totalRows: 0,
      validCount: 0,
      invalidCount: 0,
      missingColumns: [...REQUIRED_COLUMNS],
      rows: [],
    }
  }

  const rawHeaders = (matrix[0] ?? []).map((cell) => normalizeHeader(String(cell ?? '')))
  const headerSet = new Set(rawHeaders)
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !headerSet.has(col))

  const existingIds = new Set(existingQuestions.map((q) => q.id.toLowerCase()))
  const seenIds = new Set<string>()
  const rows: ImportRowResult[] = []

  for (let r = 1; r < matrix.length; r++) {
    const cells = matrix[r] ?? []
    const record: Record<string, string> = {}
    let hasAnyValue = false

    for (let c = 0; c < rawHeaders.length; c++) {
      const col = rawHeaders[c]
      if (!col) continue
      const val = sanitizeCellText(cells[c])
      record[col] = val
      if (val !== '') hasAnyValue = true
    }

    // Ignore completely empty rows
    if (!hasAnyValue) continue

    rows.push(validateQuestionRecord(record, r + 1, seenIds, existingIds))
  }

  const validCount = rows.filter((row) => row.isValid).length
  return {
    fileName,
    totalRows: rows.length,
    validCount,
    invalidCount: rows.length - validCount,
    missingColumns,
    rows,
  }
}

/** Re-validates edited rows in the preview table (used after inline fixes). */
export function revalidateImportRows(
  rows: ImportRowResult[],
  existingQuestions: Question[] = []
): ImportRowResult[] {
  const existingIds = new Set(existingQuestions.map((q) => q.id.toLowerCase()))
  const seenIds = new Set<string>()
  return rows.map((row) =>
    validateQuestionRecord(row.raw, row.rowNumber, seenIds, existingIds)
  )
}

function escapeCsvCell(val: string): string {
  // Neutralize spreadsheet formula triggers on export while preserving negative numbers
  const safe = /^[=+@\t\r]/.test(val) ? `'${val}` : val
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function questionsToSpreadsheetRows(questions: Question[]): Record<string, string | number>[] {
  const letters = ['A', 'B', 'C', 'D'] as const
  return questions.map((q) => ({
    id: q.id,
    subject: q.subject,
    grade: q.grade,
    difficulty: q.difficulty,
    question: q.question,
    optionA: q.options[0],
    optionB: q.options[1],
    optionC: q.options[2],
    optionD: q.options[3],
    correctAnswer: letters[q.correctAnswer] ?? 'A',
    explanation: q.explanation,
  }))
}

export function exportQuestionsToXlsx(questions: Question[], filename = 'bank-soal-fuel-quest.xlsx'): void {
  const data = questionsToSpreadsheetRows(questions)
  const ws = XLSX.utils.json_to_sheet(data, { header: [...REQUIRED_COLUMNS] })
  ws['!cols'] = [
    { wch: 14 }, { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 42 },
    { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 36 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Soal')
  XLSX.writeFile(wb, filename)
}

export function exportQuestionsToCsv(questions: Question[], filename = 'bank-soal-fuel-quest.csv'): void {
  const rows = questionsToSpreadsheetRows(questions)
  const headerLine = REQUIRED_COLUMNS.join(',')
  const bodyLines = rows.map((row) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvCell(String(row[col] ?? ''))).join(',')
  )
  const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
