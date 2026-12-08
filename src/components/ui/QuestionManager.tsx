import React, { useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Search,
  Trash2,
  Edit3,
  Download,
  Plus,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react'
import {
  SUPPORTED_SUBJECTS,
  type Difficulty,
  type Question,
  type Subject,
} from '../../types'
import { useGameStore } from '../../store/gameStore'
import { questionRepository } from '../../systems/questionStorage'
import { exportQuestionsToCsv, exportQuestionsToXlsx } from '../../systems/questionImport'
import { sfx } from '../../systems/audio'
import QuestionImporter from './QuestionImporter'

interface QuestionManagerProps {
  onClose: () => void
}

const EMPTY_QUESTION: Question = {
  id: '',
  subject: 'Matematika',
  grade: 3,
  difficulty: 'easy',
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  explanation: '',
}

export default function QuestionManager({ onClose }: QuestionManagerProps) {
  const customQuestions = useGameStore((s) => s.customQuestions)
  const setCustomQuestions = useGameStore((s) => s.setCustomQuestions)
  const questionSource = useGameStore((s) => s.settings.questionSource)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const [tab, setTab] = useState<'bank' | 'import'>('bank')
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL')
  const [gradeFilter, setGradeFilter] = useState<string>('ALL')
  const [editing, setEditing] = useState<Question | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [statusBanner, setStatusBanner] = useState<string | null>(null)

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase()
    return customQuestions.filter((item) => {
      if (subjectFilter !== 'ALL' && item.subject !== subjectFilter) return false
      if (gradeFilter !== 'ALL' && String(item.grade) !== gradeFilter) return false
      if (!qLower) return true
      return (
        item.question.toLowerCase().includes(qLower) ||
        item.id.toLowerCase().includes(qLower) ||
        item.explanation.toLowerCase().includes(qLower)
      )
    })
  }, [customQuestions, search, subjectFilter, gradeFilter])

  const handleConfirmImport = async (validQuestions: Question[]) => {
    const next = await questionRepository.upsertMany(validQuestions)
    setCustomQuestions(next)
    sfx.correct()
    setStatusBanner(`Berhasil mengimpor ${validQuestions.length} soal ke Bank Soal Kustom.`)
    setTab('bank')
  }

  const handleDelete = async (id: string) => {
    sfx.click()
    const next = await questionRepository.deleteById(id)
    setCustomQuestions(next)
    setStatusBanner('Soal dihapus dari Bank Soal Kustom.')
  }

  const handleClearAll = async () => {
    sfx.click()
    await questionRepository.clear()
    setCustomQuestions([])
    setConfirmClear(false)
    setStatusBanner('Semua soal kustom berhasil dikosongkan.')
  }

  const startCreate = () => {
    setIsNew(true)
    setFormError(null)
    setEditing({
      ...EMPTY_QUESTION,
      id: `soal-${Date.now()}`,
    })
  }

  const startEdit = (q: Question) => {
    setIsNew(false)
    setFormError(null)
    setEditing({ ...q, options: [...q.options] as [string, string, string, string] })
  }

  const saveForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    if (!editing.id.trim()) {
      setFormError('Kode ID soal wajib diisi.')
      return
    }
    if (!editing.question.trim()) {
      setFormError('Teks pertanyaan tidak boleh kosong.')
      return
    }
    if (editing.options.some((o) => !o.trim())) {
      setFormError('Keempat pilihan jawaban wajib diisi.')
      return
    }
    if (
      isNew &&
      customQuestions.some((q) => q.id.toLowerCase() === editing.id.trim().toLowerCase())
    ) {
      setFormError(`ID "${editing.id.trim()}" sudah digunakan.`)
      return
    }

    const cleaned: Question = {
      ...editing,
      id: editing.id.trim(),
      question: editing.question.trim(),
      options: editing.options.map((o) => o.trim()) as [string, string, string, string],
      explanation:
        editing.explanation.trim() ||
        `Jawaban yang benar adalah ${String.fromCharCode(65 + editing.correctAnswer)}.`,
    }

    const next = await questionRepository.upsertOne(cleaned)
    setCustomQuestions(next)
    sfx.correct()
    const again = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'again'
    setEditing(again ? { ...EMPTY_QUESTION, subject: cleaned.subject, grade: cleaned.grade, difficulty: cleaned.difficulty, id: `soal-${Date.now()}` } : null)
    setFormError(null)
    setStatusBanner(isNew ? 'Soal baru ditambahkan!' : 'Perubahan soal disimpan!')
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(190,215,230,0.65)',
        backdropFilter: 'blur(12px)',
        fontFamily: 'Nunito, sans-serif',
      }}
    >
      <div
        className="animate-scaleIn"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          margin: '16px',
          background: '#fff',
          borderRadius: 20,
          boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
          border: '1px solid rgba(221,226,224,0.7)',
          overflow: 'hidden',
          minHeight: 0,
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            background: '#F4F9F6',
            borderBottom: '1px solid rgba(221,226,224,0.7)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sfx.click()
                onClose()
              }}
              aria-label="Kembali ke Menu Utama"
              className="w-10 h-10 rounded-xl bg-white border border-[#DDE2E0] flex items-center justify-center text-[#48545A] hover:bg-[#F4F5F3] cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="font-black text-lg sm:text-xl text-[#48545A] flex items-center gap-2">
                <BookOpen size={20} color="#7BB89E" /> Kelola Bank Soal
              </h1>
              <p className="text-sm text-[#7A9099] font-semibold">
                Impor soal Excel/CSV untuk dipakai saat mengisi bensin di SPBU.
              </p>
            </div>
          </div>

          {/* Mode tabs */}
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-[#DDE2E0]">
            <button
              type="button"
              onClick={() => setTab('bank')}
              className="px-3.5 py-1.5 rounded-lg text-sm font-extrabold cursor-pointer transition-colors"
              style={{
                background: tab === 'bank' ? '#A8CDBB' : 'transparent',
                color: tab === 'bank' ? '#FFFFFF' : '#48545A',
              }}
            >
              Daftar Soal ({customQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('import')}
              className="px-3.5 py-1.5 rounded-lg text-sm font-extrabold cursor-pointer transition-colors"
              style={{
                background: tab === 'import' ? '#A8CDBB' : 'transparent',
                color: tab === 'import' ? '#FFFFFF' : '#48545A',
              }}
            >
              Impor Excel / CSV
            </button>
          </div>
        </div>

        <div className="px-6 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black text-[#48545A]">Soal yang muncul di game:</span>
            {([['default', 'Bawaan game'], ['custom', 'Buatan saya'], ['both', 'Gabungan']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={questionSource === value}
                onClick={() => updateSettings({ questionSource: value })}
                className={`px-4 py-2 rounded-xl border-2 text-sm font-black cursor-pointer ${questionSource === value ? 'bg-[#2F855A] border-[#2F855A] text-white' : 'bg-white border-[#DDE2E0] text-[#48545A]'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-sm font-semibold text-[#7A9099]">
            Jika ada minimal 4 soal Mudah kelas 1 sampai 3, hanya soal itu yang dipakai.
          </p>
        </div>

        {/* Status banner */}
        {statusBanner && (
          <div className="mx-5 mt-3 px-4 py-2.5 rounded-xl bg-[#A8CDBB]/20 border border-[#A8CDBB]/50 text-sm font-extrabold text-[#3B6E56] flex items-center justify-between">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-[#3B6E56] cursor-pointer"
              aria-label="Tutup pesan"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4" style={{ padding: '20px max(24px, calc((100% - 960px) / 2))' }}>
          {tab === 'import' ? (
            <QuestionImporter
              existingQuestions={customQuestions}
              onConfirmImport={handleConfirmImport}
            />
          ) : (
            <>
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AABAF]" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari pertanyaan atau kode ID..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDE2E0] bg-[#FAFBFB] text-sm font-semibold text-[#48545A]"
                    />
                  </div>

                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    aria-label="Filter mata pelajaran"
                    className="px-3 py-2 rounded-xl border border-[#DDE2E0] bg-white text-sm font-bold text-[#48545A]"
                  >
                    <option value="ALL">Semua Mapel</option>
                    {SUPPORTED_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>

                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                    aria-label="Filter kelas"
                    className="px-3 py-2 rounded-xl border border-[#DDE2E0] bg-white text-sm font-bold text-[#48545A]"
                  >
                    <option value="ALL">Semua Kelas</option>
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={String(g)}>Kelas {g}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={startCreate}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-sm font-black cursor-pointer"
                    style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
                  >
                    <Plus size={14} /> Tambah Soal
                  </button>
                  <button
                    type="button"
                    disabled={customQuestions.length === 0}
                    onClick={() => exportQuestionsToXlsx(customQuestions)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE2E0] bg-white text-[#48545A] text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                  >
                    <Download size={14} /> Ekspor Excel
                  </button>
                  <button
                    type="button"
                    disabled={customQuestions.length === 0}
                    onClick={() => exportQuestionsToCsv(customQuestions)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DDE2E0] bg-white text-[#48545A] text-sm font-extrabold disabled:opacity-40 cursor-pointer"
                  >
                    <Download size={14} /> Ekspor CSV
                  </button>
                  {customQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E88C87]/50 bg-[#FDF2F1] text-[#CF6B66] text-sm font-extrabold cursor-pointer"
                    >
                      <Trash2 size={14} /> Kosongkan
                    </button>
                  )}
                </div>
              </div>

              {/* Confirm clear banner */}
              {confirmClear && (
                <div className="rounded-2xl bg-[#FDF2F1] border border-[#E88C87] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#A8433E]">
                    <AlertTriangle size={16} />
                    <span>Yakin ingin menghapus semua {customQuestions.length} soal kustom? Soal bawaan game tetap aman.</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DDE2E0] text-sm font-extrabold text-[#48545A] cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="px-3.5 py-1.5 rounded-xl bg-[#E88C87] text-white text-sm font-black cursor-pointer"
                    >
                      Ya, Hapus Semua
                    </button>
                  </div>
                </div>
              )}

              {/* Add / Edit modal form */}
              {editing && (
                <form
                  key={editing.id}
                  onSubmit={saveForm}
                  className="rounded-2xl border-2 border-[#A8CDBB] bg-[#F8FCFA] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-black text-sm text-[#48545A]">
                      {isNew ? 'Tambah Soal Baru' : `Edit Soal (${editing.id})`}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="text-[#7A9099] cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {formError && (
                    <p className="text-sm font-bold text-[#CF6B66]">{formError}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    
                    <label className="text-sm font-bold text-[#48545A]">
                      Mata Pelajaran
                      <select
                        value={editing.subject}
                        onChange={(e) => setEditing({ ...editing, subject: e.target.value as Subject })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-[#DDE2E0] bg-white"
                      >
                        {SUPPORTED_SUBJECTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-bold text-[#48545A]">
                      Kelas
                      <select
                        value={editing.grade}
                        onChange={(e) => setEditing({ ...editing, grade: Number(e.target.value) })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-[#DDE2E0] bg-white"
                      >
                        {[1, 2, 3, 4, 5, 6].map((g) => (
                          <option key={g} value={g}>Kelas {g}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-bold text-[#48545A]">
                      Kesulitan
                      <select
                        value={editing.difficulty}
                        onChange={(e) => setEditing({ ...editing, difficulty: e.target.value as Difficulty })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-[#DDE2E0] bg-white"
                      >
                        <option value="easy">Mudah (easy)</option>
                        <option value="medium">Sedang (medium)</option>
                        <option value="hard">Sulit (hard)</option>
                      </select>
                    </label>
                  </div>

                  <label className="block text-sm font-bold text-[#48545A]">
                    Pertanyaan
                    <textarea
                      rows={3}
                      autoFocus
                      placeholder="Contoh: Berapakah 6 + 4?"
                      value={editing.question}
                      onChange={(e) => setEditing({ ...editing, question: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DDE2E0] bg-white"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                      <div
                        key={letter}
                        className={`rounded-xl border-2 p-3 text-sm font-bold text-[#48545A] ${editing.correctAnswer === idx ? 'border-[#2F855A] bg-[#E6F6EC]' : 'border-[#DDE2E0] bg-white'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>Pilihan {letter}</span>
                          <button
                            type="button"
                            aria-pressed={editing.correctAnswer === idx}
                            onClick={() => setEditing({ ...editing, correctAnswer: idx as 0 | 1 | 2 | 3 })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#DDE2E0] bg-white cursor-pointer"
                          >
                            {editing.correctAnswer === idx && <Check size={14} />}
                            {editing.correctAnswer === idx ? 'Jawaban benar' : 'Pilih sebagai benar'}
                          </button>
                        </div>
                        <input
                          aria-label={`Pilihan ${letter}`}
                          value={editing.options[idx]}
                          onChange={(e) => {
                            const nextOpts = [...editing.options] as [string, string, string, string]
                            nextOpts[idx] = e.target.value
                            setEditing({ ...editing, options: nextOpts })
                          }}
                          className="mt-2 w-full px-3 py-2 rounded-lg border border-[#DDE2E0] bg-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    
                    <label className="text-sm font-bold text-[#48545A] sm:col-span-3">
                      Penjelasan (Opsional)
                      <input
                        value={editing.explanation}
                        onChange={(e) => setEditing({ ...editing, explanation: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-xl border border-[#DDE2E0] bg-white"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="px-4 py-2 rounded-xl border border-[#DDE2E0] bg-white text-sm font-extrabold text-[#48545A] cursor-pointer"
                    >
                      Batal
                    </button>
                    {isNew && (
                      <button
                        type="submit"
                        value="again"
                        className="px-4 py-2 rounded-xl bg-[#2F855A] text-white text-sm font-black cursor-pointer"
                      >
                        Simpan dan tambah lagi
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A8CDBB] text-white text-sm font-black cursor-pointer"
                    >
                      <Check size={14} /> Simpan Soal
                    </button>
                  </div>
                </form>
              )}

              {/* Question cards / list */}
              {customQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#A8CDBB] bg-[#FAFDFB] p-8 text-center">
                  <p className="font-black text-base text-[#48545A]">
                    Belum Ada Soal Kustom Tersimpan
                  </p>
                  <p className="text-sm text-[#7A9099] mt-1 max-w-md mx-auto">
                    Klik tab <strong>Impor Excel / CSV</strong> untuk mengunggah daftar soal dari spreadsheet, atau klik <strong>Tambah Soal</strong> untuk membuat soal satu per satu.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('import')}
                    className="mt-4 px-5 py-2.5 rounded-xl text-white text-sm font-black cursor-pointer"
                    style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
                  >
                    Buka Impor Excel / CSV
                  </button>
                </div>
              ) : filteredQuestions.length === 0 ? (
                <div className="rounded-2xl border border-[#DDE2E0] bg-[#FAFBFB] p-6 text-center text-sm font-bold text-[#7A9099]">
                  Tidak ada soal yang cocok dengan pencarian atau filter saat ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-[#DDE2E0] bg-white p-4 flex flex-col justify-between gap-3 hover:border-[#A8CDBB] transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#A8CDBB]/25 text-[#3B6E56] text-xs font-black">
                              {q.subject}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#85B8D1]/20 text-[#3F6E88] text-xs font-extrabold">
                              Kelas {q.grade}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#F4F5F3] text-[#7A9099] text-xs font-bold">
                              {q.difficulty}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-[#9AABAF]">{q.id}</span>
                        </div>

                        <p className="font-black text-sm text-[#48545A] leading-snug mb-2">
                          {q.question}
                        </p>

                        <div className="grid grid-cols-2 gap-1.5 text-sm">
                          {q.options.map((opt, idx) => {
                            const isCorrect = idx === q.correctAnswer
                            return (
                              <div
                                key={idx}
                                className="px-2.5 py-1 rounded-lg border text-xs font-semibold"
                                style={{
                                  background: isCorrect ? 'rgba(168,205,187,0.2)' : '#FAFBFB',
                                  borderColor: isCorrect ? '#A8CDBB' : '#ECEFEF',
                                  color: '#48545A',
                                }}
                              >
                                <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#F0F2F1]">
                        <p className="text-xs text-[#7A9099] truncate pr-2" title={q.explanation}>
                          {q.explanation}
                        </p>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(q)}
                            className="p-1.5 rounded-lg bg-[#F4F9F6] text-[#48545A] hover:bg-[#A8CDBB]/30 cursor-pointer"
                            title="Edit soal"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(q.id)}
                            className="p-1.5 rounded-lg bg-[#FDF2F1] text-[#CF6B66] hover:bg-[#E88C87]/25 cursor-pointer"
                            title="Hapus soal"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
