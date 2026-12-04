import { describe, it, expect } from 'vitest'
import * as XLSX from 'xlsx'
import {
  parseQuestionSpreadsheet,
  revalidateImportRows,
  sanitizeCellText,
} from '../systems/questionImport'
import { buildTemplateWorkbook, buildCsvTemplateString } from '../data/questionTemplate'
import { pickNextQuestion, selectQuestionPool } from '../systems/questionStorage'
import type { Question } from '../types'

function workbookToArrayBuffer(wb: XLSX.WorkBook): ArrayBuffer {
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  if (out instanceof ArrayBuffer) return out
  const view = new Uint8Array(out as ArrayLike<number>)
  return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength) as ArrayBuffer
}

describe('Question spreadsheet template & import', () => {
  it('generates valid Excel template that parses with 2 valid rows and 0 errors', () => {
    const wb = buildTemplateWorkbook()
    expect(wb.SheetNames).toContain('Soal')
    expect(wb.SheetNames).toContain('Petunjuk')

    const buf = workbookToArrayBuffer(wb)
    const parsed = parseQuestionSpreadsheet(buf, 'template.xlsx', [])
    expect(parsed.missingColumns).toHaveLength(0)
    expect(parsed.totalRows).toBe(2)
    expect(parsed.validCount).toBe(2)
    expect(parsed.invalidCount).toBe(0)
    expect(parsed.rows[0].question?.subject).toBe('Matematika')
    expect(parsed.rows[0].question?.correctAnswer).toBe(1) // B
  })

  it('parses CSV template cleanly and ignores blank lines', () => {
    const csv = buildCsvTemplateString() + '\r\n,,,,,,,,,,\r\n'
    const encoded = new TextEncoder().encode(csv)
    const parsed = parseQuestionSpreadsheet(
      encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength) as ArrayBuffer,
      'template.csv',
      []
    )
    expect(parsed.missingColumns).toHaveLength(0)
    expect(parsed.totalRows).toBe(2)
    expect(parsed.validCount).toBe(2)
  })

  it('detects missing required columns, invalid grade, invalid answer, and duplicate IDs', () => {
    const csv = [
      'id,subject,grade,difficulty,question,optionA,optionB,optionC,optionD,correctAnswer,explanation',
      'q1,Matematika,3,easy,1+1=?,1,2,3,4,B,Dua',
      'q1,Fisika,9,impossible,,A,B,,D,Z,',
    ].join('\n')
    const encoded = new TextEncoder().encode(csv)
    const parsed = parseQuestionSpreadsheet(
      encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength) as ArrayBuffer,
      'bad.csv',
      []
    )
    expect(parsed.validCount).toBe(1)
    expect(parsed.invalidCount).toBe(1)
    const bad = parsed.rows[1]
    expect(bad.isValid).toBe(false)
    expect(bad.errors.some((e) => e.includes('duplikat'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('Mata pelajaran'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('Kelas'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('Tingkat kesulitan'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('pertanyaan'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('Keempat pilihan'))).toBe(true)
    expect(bad.errors.some((e) => e.includes('Jawaban benar'))).toBe(true)

    // Revalidating after inline fix turns it valid
    const fixed = revalidateImportRows(
      [
        parsed.rows[0],
        {
          ...bad,
          raw: {
            id: 'q2',
            subject: 'IPA',
            grade: '4',
            difficulty: 'medium',
            question: 'Air mendidih pada suhu?',
            optionA: '50C',
            optionB: '80C',
            optionC: '100C',
            optionD: '120C',
            correctAnswer: 'C',
            explanation: 'Titik didih air 100C.',
          },
        },
      ],
      []
    )
    expect(fixed.every((r) => r.isValid)).toBe(true)
  })

  it('sanitizes control characters and treats HTML/formulas as plain text', () => {
    expect(sanitizeCellText('  <b>1+1</b>\u0000  ')).toBe('<b>1+1</b>')
  })

  it('selects question pools according to questionSource with safe fallback', () => {
    const custom: Question[] = [
      {
        id: 'c-1',
        subject: 'Matematika',
        grade: 2,
        difficulty: 'easy',
        question: '2+2=?',
        options: ['2', '3', '4', '5'],
        correctAnswer: 2,
        explanation: '4',
      },
    ]
    expect(selectQuestionPool('custom', custom)).toHaveLength(1)
    expect(selectQuestionPool('custom', []).length).toBeGreaterThanOrEqual(20)
    expect(selectQuestionPool('both', custom).length).toBeGreaterThan(20)
    const picked = pickNextQuestion('custom', custom, [])
    expect(picked.id).toBe('c-1')
  })
})
