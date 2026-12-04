import React, { useState } from 'react'
import { CheckCircle2, AlertTriangle, Trash2, Edit3, Check, X } from 'lucide-react'
import { SUPPORTED_SUBJECTS, type ImportRowResult } from '../../types'

interface QuestionPreviewProps {
  rows: ImportRowResult[]
  onUpdateRow: (rowNumber: number, updatedRaw: Record<string, string>) => void
  onRemoveRow: (rowNumber: number) => void
}

export default function QuestionPreview({
  rows,
  onUpdateRow,
  onRemoveRow,
}: QuestionPreviewProps) {
  const [editingRow, setEditingRow] = useState<number | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})

  const startEdit = (row: ImportRowResult) => {
    setEditingRow(row.rowNumber)
    setDraft({ ...row.raw })
  }

  const saveEdit = (rowNumber: number) => {
    onUpdateRow(rowNumber, draft)
    setEditingRow(null)
  }

  if (rows.length === 0) return null

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Pratinjau baris soal hasil impor"
      className="rounded-2xl border border-[#DDE2E0] bg-white overflow-auto"
      style={{ maxHeight: '340px', fontFamily: 'Nunito, sans-serif' }}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead className="sticky top-0 z-10 bg-[#F4F8F6] text-[#48545A] border-b border-[#DDE2E0]">
          <tr>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Baris</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Status</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">ID</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Mata Pelajaran</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Kelas</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Tingkat</th>
            <th className="py-2.5 px-3 font-black min-w-[220px]">Pertanyaan &amp; Pilihan</th>
            <th className="py-2.5 px-3 font-black whitespace-nowrap">Kunci</th>
            <th className="py-2.5 px-3 font-black text-right whitespace-nowrap">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isEditing = editingRow === row.rowNumber
            return (
              <tr
                key={row.rowNumber}
                className="border-b border-[#ECEFEF] transition-colors"
                style={{
                  background: row.isValid ? '#FFFFFF' : 'rgba(232,140,135,0.10)',
                }}
              >
                <td className="py-2.5 px-3 font-bold text-[#7A9099] align-top">
                  #{row.rowNumber}
                </td>

                <td className="py-2.5 px-3 align-top">
                  {row.isValid ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#A8CDBB]/25 text-[#3B6E56] font-extrabold whitespace-nowrap">
                      <CheckCircle2 size={12} /> Valid
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E88C87]/25 text-[#A8433E] font-extrabold whitespace-nowrap">
                        <AlertTriangle size={12} /> Perlu Perbaikan
                      </span>
                      <ul className="text-[11px] text-[#A8433E] font-semibold space-y-0.5 max-w-[220px]">
                        {row.errors.map((err, i) => (
                          <li key={i}>• {err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-3 align-top font-bold text-[#48545A]">
                  {isEditing ? (
                    <input
                      value={draft.id ?? ''}
                      onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                      className="w-24 px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                    />
                  ) : (
                    row.raw.id || '—'
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-[#48545A]">
                  {isEditing ? (
                    <select
                      value={draft.subject ?? ''}
                      onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                      className="px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                    >
                      <option value="">Pilih...</option>
                      {SUPPORTED_SUBJECTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    row.raw.subject || '—'
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-[#48545A]">
                  {isEditing ? (
                    <select
                      value={draft.grade ?? ''}
                      onChange={(e) => setDraft({ ...draft, grade: e.target.value })}
                      className="w-16 px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6].map((g) => (
                        <option key={g} value={String(g)}>{g}</option>
                      ))}
                    </select>
                  ) : (
                    row.raw.grade || '—'
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-[#48545A]">
                  {isEditing ? (
                    <select
                      value={draft.difficulty ?? ''}
                      onChange={(e) => setDraft({ ...draft, difficulty: e.target.value })}
                      className="px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                    >
                      <option value="easy">easy</option>
                      <option value="medium">medium</option>
                      <option value="hard">hard</option>
                    </select>
                  ) : (
                    row.raw.difficulty || '—'
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-[#48545A]">
                  {isEditing ? (
                    <div className="space-y-1.5 min-w-[230px]">
                      <input
                        value={draft.question ?? ''}
                        onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                        placeholder="Pertanyaan"
                        className="w-full px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                      />
                      <div className="grid grid-cols-2 gap-1">
                        {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map((k, idx) => (
                          <input
                            key={k}
                            value={draft[k] ?? ''}
                            onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                            placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                            className="px-2 py-1 rounded-lg border border-[#DDE2E0] bg-white text-xs"
                          />
                        ))}
                      </div>
                      <input
                        value={draft.explanation ?? ''}
                        onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
                        placeholder="Penjelasan singkat"
                        className="w-full px-2 py-1 rounded-lg border border-[#DDE2E0] bg-white text-xs"
                      />
                    </div>
                  ) : (
                    <div>
                      <p className="font-bold text-[#48545A]">{row.raw.question || '(kosong)'}</p>
                      <p className="text-[11px] text-[#7A9099] mt-0.5">
                        A: {row.raw.optionA || '—'} · B: {row.raw.optionB || '—'} · C: {row.raw.optionC || '—'} · D: {row.raw.optionD || '—'}
                      </p>
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-3 align-top font-black text-[#48545A]">
                  {isEditing ? (
                    <select
                      value={draft.correctAnswer ?? 'A'}
                      onChange={(e) => setDraft({ ...draft, correctAnswer: e.target.value })}
                      className="w-16 px-2 py-1 rounded-lg border border-[#A8CDBB] bg-white text-xs"
                    >
                      {['A', 'B', 'C', 'D'].map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  ) : (
                    row.raw.correctAnswer || '—'
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                  {isEditing ? (
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => saveEdit(row.rowNumber)}
                        title="Simpan perbaikan"
                        className="p-1.5 rounded-lg bg-[#A8CDBB] text-white hover:opacity-90 cursor-pointer"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRow(null)}
                        title="Batal"
                        className="p-1.5 rounded-lg bg-[#E8ECEB] text-[#48545A] hover:opacity-90 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(row)}
                        title="Perbaiki baris ini"
                        className="p-1.5 rounded-lg bg-[#F0F4F2] text-[#48545A] hover:bg-[#A8CDBB]/30 cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRow(row.rowNumber)}
                        title="Hapus baris ini"
                        className="p-1.5 rounded-lg bg-[#FDF2F1] text-[#CF6B66] hover:bg-[#E88C87]/25 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
