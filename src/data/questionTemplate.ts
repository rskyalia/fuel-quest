import * as XLSX from 'xlsx'
import { SUPPORTED_SUBJECTS } from '../types'
import { REQUIRED_COLUMNS } from '../systems/questionImport'

export const TEMPLATE_SAMPLE_ROWS = [
  {
    id: 'kustom-001',
    subject: 'Matematika',
    grade: 3,
    difficulty: 'easy',
    question: 'Ibu membeli 4 kotak pensil. Setiap kotak berisi 5 pensil. Berapa jumlah semua pensil?',
    optionA: '15',
    optionB: '20',
    optionC: '24',
    optionD: '25',
    correctAnswer: 'B',
    explanation: '4 kotak dikali 5 pensil sama dengan 20 pensil.',
  },
  {
    id: 'kustom-002',
    subject: 'IPA',
    grade: 4,
    difficulty: 'medium',
    question: 'Bagian tumbuhan yang berfungsi menyerap air dan mineral dari dalam tanah adalah...',
    optionA: 'Daun',
    optionB: 'Batang',
    optionC: 'Akar',
    optionD: 'Bunga',
    correctAnswer: 'C',
    explanation: 'Akar menyerap air dan zat hara dari tanah untuk pertumbuhan tumbuhan.',
  },
] as const

export const TEMPLATE_INSTRUCTIONS = [
  ['PANDUAN PENGISIAN TEMPLATE SOAL FUEL QUEST'],
  [''],
  ['Kolom', 'Wajib?', 'Aturan & Nilai yang Diizinkan', 'Contoh'],
  ['id', 'Ya', 'Kode unik setiap soal (tidak boleh sama antar baris)', 'kustom-001'],
  ['subject', 'Ya', `Pilih salah satu: ${SUPPORTED_SUBJECTS.join(', ')}`, 'Matematika'],
  ['grade', 'Ya', 'Angka kelas SD dari 1 sampai 6', '3'],
  ['difficulty', 'Ya', 'Tingkat kesulitan: easy, medium, atau hard', 'easy'],
  ['question', 'Ya', 'Teks pertanyaan untuk siswa (tidak boleh kosong)', 'Berapa hasil 4 x 5?'],
  ['optionA', 'Ya', 'Pilihan jawaban A', '15'],
  ['optionB', 'Ya', 'Pilihan jawaban B', '20'],
  ['optionC', 'Ya', 'Pilihan jawaban C', '24'],
  ['optionD', 'Ya', 'Pilihan jawaban D', '25'],
  ['correctAnswer', 'Ya', 'Huruf jawaban benar: A, B, C, atau D', 'B'],
  ['explanation', 'Opsional', 'Penjelasan singkat jawaban benar untuk siswa', '4 x 5 = 20'],
  [''],
  ['Catatan untuk Bapak/Ibu Guru:'],
  ['1. Isi soal pada sheet "Soal" mulai dari baris ke-2 (di bawah baris judul kolom).'],
  ['2. Jangan mengubah nama judul kolom pada baris pertama.'],
  ['3. Baris kosong akan diabaikan otomatis saat diimpor.'],
]

export function buildTemplateWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()

  const soalSheet = XLSX.utils.json_to_sheet([...TEMPLATE_SAMPLE_ROWS], {
    header: [...REQUIRED_COLUMNS],
  })
  soalSheet['!cols'] = [
    { wch: 14 }, { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 48 },
    { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 42 },
  ]
  XLSX.utils.book_append_sheet(wb, soalSheet, 'Soal')

  const guideSheet = XLSX.utils.aoa_to_sheet(TEMPLATE_INSTRUCTIONS)
  guideSheet['!cols'] = [{ wch: 18 }, { wch: 10 }, { wch: 62 }, { wch: 24 }]
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Petunjuk')

  return wb
}

export function downloadExcelTemplate(): void {
  const wb = buildTemplateWorkbook()
  XLSX.writeFile(wb, 'template-bank-soal-fuel-quest.xlsx')
}

export function buildCsvTemplateString(): string {
  const header = REQUIRED_COLUMNS.join(',')
  const lines = TEMPLATE_SAMPLE_ROWS.map((row) =>
    REQUIRED_COLUMNS.map((col) => {
      const val = String(row[col] ?? '')
      return /[",\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val
    }).join(',')
  )
  return '\uFEFF' + [header, ...lines].join('\r\n')
}

export function downloadCsvTemplate(): void {
  const csv = buildCsvTemplateString()
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'template-bank-soal-fuel-quest.csv'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
