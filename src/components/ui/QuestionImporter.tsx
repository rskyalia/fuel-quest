import React, { useRef, useState } from 'react'
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import type { ImportParseSummary, Question } from '../../types'
import { parseQuestionSpreadsheet, revalidateImportRows } from '../../systems/questionImport'
import { downloadCsvTemplate, downloadExcelTemplate } from '../../data/questionTemplate'
import QuestionPreview from './QuestionPreview'

interface QuestionImporterProps {
  existingQuestions: Question[]
  onConfirmImport: (validQuestions: Question[]) => Promise<void>
}

export default function QuestionImporter({
  existingQuestions,
  onConfirmImport,
}: QuestionImporterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [summary, setSummary] = useState<ImportParseSummary | null>(null)
  const [fileSizeText, setFileSizeText] = useState('')
  const [parseError, setParseError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const processFile = async (file: File) => {
    setParseError(null)
    const lowerName = file.name.toLowerCase()
    if (!lowerName.endsWith('.xlsx') && !lowerName.endsWith('.csv')) {
      setParseError('Format file belum didukung. Gunakan file Excel (.xlsx) atau CSV (.csv).')
      return
    }
    try {
      const buffer = await file.arrayBuffer()
      const parsed = parseQuestionSpreadsheet(buffer, file.name, existingQuestions)
      setSummary(parsed)
      setFileSizeText(`${Math.max(1, Math.round(file.size / 1024))} KB`)
    } catch {
      setParseError('File tidak dapat dibaca. Pastikan file tidak rusak dan sesuai template.')
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void processFile(file)
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void processFile(file)
  }

  const handleUpdateRow = (rowNumber: number, updatedRaw: Record<string, string>) => {
    if (!summary) return
    const updated = summary.rows.map((r) =>
      r.rowNumber === rowNumber ? { ...r, raw: updatedRaw } : r
    )
    const revalidated = revalidateImportRows(updated, existingQuestions)
    const validCount = revalidated.filter((r) => r.isValid).length
    setSummary({
      ...summary,
      rows: revalidated,
      totalRows: revalidated.length,
      validCount,
      invalidCount: revalidated.length - validCount,
    })
  }

  const handleRemoveRow = (rowNumber: number) => {
    if (!summary) return
    const filtered = summary.rows.filter((r) => r.rowNumber !== rowNumber)
    const revalidated = revalidateImportRows(filtered, existingQuestions)
    const validCount = revalidated.filter((r) => r.isValid).length
    setSummary({
      ...summary,
      rows: revalidated,
      totalRows: revalidated.length,
      validCount,
      invalidCount: revalidated.length - validCount,
    })
  }

  const handleImportValid = async () => {
    if (!summary) return
    const validQuestions = summary.rows
      .filter((r) => r.isValid && r.question !== null)
      .map((r) => r.question!)
    if (validQuestions.length === 0) return
    setImporting(true)
    try {
      await onConfirmImport(validQuestions)
      setSummary(null)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-4" style={{ fontFamily: 'Nunito, sans-serif' }}>
      {/* Step 1: Download template */}
      <div className="rounded-2xl bg-[#F4F9F6] border border-[#A8CDBB]/45 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="font-black text-sm text-[#48545A]">
            1. Unduh Template Soal (Untuk Guru / Orang Tua)
          </p>
          <p className="text-xs text-[#7A9099] mt-0.5">
            Sudah lengkap dengan 2 contoh soal dan panduan pengisian yang mudah diikuti.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadExcelTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#A8CDBB] text-[#3B6E56] font-extrabold text-xs hover:bg-[#A8CDBB]/15 cursor-pointer"
          >
            <Download size={14} /> Template Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDE2E0] text-[#48545A] font-extrabold text-xs hover:bg-[#F4F5F3] cursor-pointer"
          >
            <Download size={14} /> Template CSV
          </button>
        </div>
      </div>

      {/* Step 2: Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        className="rounded-2xl border-2 border-dashed p-6 text-center transition-all cursor-pointer"
        style={{
          borderColor: isDragging ? '#7BB89E' : '#A8CDBB',
          background: isDragging ? 'rgba(168,205,187,0.16)' : '#FAFDFB',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-2xl bg-[#A8CDBB]/20 flex items-center justify-center mx-auto mb-3">
          <UploadCloud size={24} color="#5D9E81" />
        </div>
        <p className="font-black text-sm text-[#48545A]">
          2. Klik atau seret file Excel (.xlsx) / CSV (.csv) ke sini
        </p>
        <p className="text-xs text-[#7A9099] mt-1">
          Semua isi file diperiksa otomatis sebelum dimasukkan ke dalam permainan.
        </p>
      </div>

      {parseError && (
        <div className="rounded-xl bg-[#FDF2F1] border border-[#E88C87]/50 p-3 flex items-center gap-2 text-xs font-bold text-[#A8433E]">
          <AlertCircle size={16} className="shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Step 3: File summary & preview */}
      {summary && (
        <div className="space-y-3 rounded-2xl border border-[#DDE2E0] bg-[#FAFBFB] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#A8CDBB]/20 flex items-center justify-center">
                <FileSpreadsheet size={18} color="#5D9E81" />
              </div>
              <div>
                <p className="font-black text-sm text-[#48545A]">{summary.fileName}</p>
                <p className="text-xs text-[#7A9099]">
                  {fileSizeText} · {summary.totalRows} baris soal terbaca
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#A8CDBB]/25 text-[#3B6E56]">
                <CheckCircle2 size={13} /> {summary.validCount} Valid
              </span>
              {summary.invalidCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E88C87]/25 text-[#A8433E]">
                  <AlertCircle size={13} /> {summary.invalidCount} Perlu Perbaikan
                </span>
              )}
            </div>
          </div>

          {summary.missingColumns.length > 0 && (
            <div className="rounded-xl bg-[#FDF2F1] border border-[#E88C87]/50 p-3 text-xs text-[#A8433E] font-bold">
              Kolom wajib belum lengkap: {summary.missingColumns.join(', ')}. Unduh template agar nama kolom sesuai.
            </div>
          )}

          <QuestionPreview
            rows={summary.rows}
            onUpdateRow={handleUpdateRow}
            onRemoveRow={handleRemoveRow}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#7A9099] font-semibold">
              {summary.invalidCount > 0
                ? 'Baris yang berwarna merah dapat diperbaiki langsung, dihapus, atau dilewati saat impor.'
                : 'Semua baris siap disimpan ke Bank Soal!'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSummary(null)}
                className="px-4 py-2 rounded-xl border border-[#DDE2E0] bg-white text-[#48545A] text-xs font-extrabold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={summary.validCount === 0 || importing}
                onClick={handleImportValid}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-black cursor-pointer disabled:opacity-45"
                style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
              >
                <Sparkles size={14} />
                {importing ? 'Menyimpan...' : `Impor ${summary.validCount} Soal Valid`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
