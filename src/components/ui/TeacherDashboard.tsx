import React, { useEffect, useState } from 'react'
import {
  X,
  GraduationCap,
  Download,
  Trash2,
  BookOpen,
  TrendingUp,
  Users,
  Lock,
} from 'lucide-react'
import { sfx } from '../../systems/audio'
import {
  getAllAttempts,
  clearAllAttempts,
  computeLearningStats,
  exportAttemptsToCSV,
  downloadCSV,
  type QuestionAttempt,
  type LearningStats,
  type SubjectStats,
} from '../../systems/learningAnalytics'

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.92)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(221,226,224,0.65)',
}

const TEACHER_PIN = '1234' // Simple PIN gate for teacher view

interface TeacherDashboardProps {
  onClose: () => void
}

export default function TeacherDashboard({ onClose }: TeacherDashboardProps) {
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([])
  const [stats, setStats] = useState<LearningStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [cleared, setCleared] = useState(false)

  useEffect(() => {
    if (unlocked) void loadData()
  }, [unlocked])

  async function loadData() {
    setLoading(true)
    try {
      const data = await getAllAttempts()
      setAttempts(data)
      setStats(computeLearningStats(data, 0, 0))
    } catch {
      setStats(computeLearningStats([], 0, 0))
    }
    setLoading(false)
  }

  function handleUnlock() {
    if (pin === TEACHER_PIN) {
      sfx.click()
      setUnlocked(true)
      setPinError(false)
    } else {
      setPinError(true)
      setPin('')
    }
  }

  function handleExport() {
    if (attempts.length === 0) return
    const csv = exportAttemptsToCSV(attempts)
    const filename = `fuel-quest-teacher-${new Date().toISOString().split('T')[0]}.csv`
    downloadCSV(csv, filename)
    sfx.click()
  }

  async function handleClear() {
    await clearAllAttempts()
    sfx.click()
    setAttempts([])
    setStats(computeLearningStats([], 0, 0))
    setConfirmClear(false)
    setCleared(true)
    setTimeout(() => setCleared(false), 2500)
  }

  // ── PIN screen ─────────────────────────────────────────────────────────────
  if (!unlocked) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 60,
          background: 'rgba(214,232,242,0.75)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          style={{ ...glass, borderRadius: 24, padding: 28, maxWidth: 340, width: '100%', margin: '0 16px' }}
          className="animate-scaleIn"
        >
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <GraduationCap size={26} color="#fff" strokeWidth={2} />
            </div>
            <h2 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A' }}>
              Dashboard Guru
            </h2>
            <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#7A9099', marginTop: 6 }}>
              Masukkan PIN untuk melihat laporan lengkap
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Lock size={16} color="#7A9099" strokeWidth={2.5} />
            <input
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => { setPin(e.target.value); setPinError(false) }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleUnlock() }}
              placeholder="Masukkan PIN"
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 12,
                border: `1.5px solid ${pinError ? '#CF6B66' : 'rgba(221,226,224,0.7)'}`,
                background: 'rgba(248,249,248,0.9)',
                fontFamily: 'Nunito, sans-serif',
                fontWeight: 700,
                fontSize: 15,
                color: '#48545A',
                outline: 'none',
                letterSpacing: 4,
                textAlign: 'center',
              }}
            />
          </div>

          {pinError && (
            <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#CF6B66', textAlign: 'center', marginBottom: 10, fontWeight: 700 }}>
              PIN salah. Coba lagi.
            </p>
          )}

          <button
            onClick={handleUnlock}
            style={{
              width: '100%',
              padding: '12px 0',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
              color: '#fff',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 900,
              fontSize: 15,
              border: 'none',
              cursor: 'pointer',
              marginBottom: 10,
            }}
          >
            Masuk
          </button>

          <button
            onClick={() => { sfx.click(); onClose() }}
            style={{
              width: '100%',
              padding: '10px 0',
              borderRadius: 14,
              background: 'rgba(248,249,248,0.9)',
              color: '#7A9099',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 800,
              fontSize: 14,
              border: '1px solid rgba(221,226,224,0.7)',
              cursor: 'pointer',
            }}
          >
            Kembali
          </button>

          <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: 'rgba(72,84,90,0.4)', textAlign: 'center', marginTop: 12 }}>
            PIN default: 1234
          </p>
        </div>
      </div>
    )
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        background: 'rgba(214,232,242,0.75)',
        backdropFilter: 'blur(8px)',
        overflowY: 'auto',
        padding: '20px 0',
      }}
    >
      <div
        style={{ ...glass, borderRadius: 24, padding: 28, maxWidth: 620, width: '100%', margin: '0 16px' }}
        className="animate-scaleIn"
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GraduationCap size={20} color="#fff" strokeWidth={2} />
            </div>
            <h2 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A' }}>
              Dashboard Guru
            </h2>
          </div>
          <button
            onClick={() => { sfx.click(); onClose() }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: 'rgba(248,249,248,0.9)',
              border: '1px solid rgba(221,226,224,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} color="#7A9099" strokeWidth={2.5} />
          </button>
        </div>

        {loading ? (
          <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 14, color: '#7A9099', textAlign: 'center', padding: '40px 0' }}>
            Memuat data siswa...
          </p>
        ) : stats ? (
          <>
            {/* Overview */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
              <OverviewCard Icon={BookOpen} label="Total Percobaan" value={stats.totalAttempts.toString()} color="#85B8D1" />
              <OverviewCard Icon={TrendingUp} label="Akurasi" value={`${stats.accuracy.toFixed(1)}%`} color="#A8CDBB" />
              <OverviewCard Icon={Users} label="Soal Benar" value={stats.correctAttempts.toString()} color="#7BB89E" />
            </div>

            {/* Subject Table */}
            <div
              style={{
                background: 'rgba(248,249,248,0.9)',
                borderRadius: 16,
                padding: 16,
                marginBottom: 20,
                overflowX: 'auto',
              }}
            >
              <h3 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 14, color: '#48545A', marginBottom: 12 }}>
                Rekapitulasi per Mata Pelajaran
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontFamily: 'Nunito, sans-serif' }}>
                <thead>
                  <tr>
                    {['Mata Pelajaran', 'Total Soal', 'Benar', 'Salah', 'Akurasi'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '6px 10px',
                          textAlign: h === 'Mata Pelajaran' ? 'left' : 'center',
                          color: '#7A9099',
                          fontWeight: 800,
                          borderBottom: '1px solid rgba(221,226,224,0.5)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stats.bySubject.map((s: SubjectStats) => (
                    <SubjectRow key={s.subject} data={s} />
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '1.5px solid rgba(221,226,224,0.7)' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 900, color: '#48545A' }}>Total</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 900, color: '#48545A' }}>{stats.totalAttempts}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 900, color: '#7BB89E' }}>{stats.correctAttempts}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 900, color: '#CF6B66' }}>{stats.incorrectAttempts}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 900, color: '#48545A' }}>
                      {stats.accuracy.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Difficulty Breakdown */}
            <div style={{ background: 'rgba(248,249,248,0.9)', borderRadius: 16, padding: 16, marginBottom: 20 }}>
              <h3 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 14, color: '#48545A', marginBottom: 12 }}>
                Tingkat Kesulitan
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                {(['easy', 'medium', 'hard'] as const).map((d) => {
                  const diff = stats.byDifficulty[d]
                  const labels = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' }
                  const colors = { easy: '#7BB89E', medium: '#E8B840', hard: '#CF6B66' }
                  return (
                    <div
                      key={d}
                      style={{
                        background: `${colors[d]}11`,
                        borderRadius: 12,
                        padding: '12px 10px',
                        textAlign: 'center',
                        border: `1px solid ${colors[d]}33`,
                      }}
                    >
                      <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 11, color: colors[d], marginBottom: 4 }}>
                        {labels[d]}
                      </p>
                      <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 18, color: '#48545A' }}>
                        {diff.total}
                      </p>
                      <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099' }}>
                        {diff.total > 0 ? `${diff.accuracy.toFixed(0)}% benar` : '—'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handleExport}
                disabled={attempts.length === 0}
                style={{
                  flex: 1,
                  padding: '12px 0',
                  borderRadius: 14,
                  background: attempts.length > 0 ? 'linear-gradient(135deg, #85B8D1, #5A9ABF)' : 'rgba(221,226,224,0.5)',
                  color: '#fff',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 900,
                  fontSize: 14,
                  border: 'none',
                  cursor: attempts.length > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: attempts.length > 0 ? 1 : 0.5,
                }}
              >
                <Download size={15} strokeWidth={2.5} /> Ekspor CSV
              </button>

              {!confirmClear ? (
                <button
                  onClick={() => setConfirmClear(true)}
                  disabled={attempts.length === 0}
                  style={{
                    flex: 1,
                    padding: '12px 0',
                    borderRadius: 14,
                    background: 'rgba(248,249,248,0.9)',
                    color: '#CF6B66',
                    fontFamily: 'Nunito, sans-serif',
                    fontWeight: 900,
                    fontSize: 14,
                    border: '1.5px solid rgba(207,107,102,0.3)',
                    cursor: attempts.length > 0 ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    opacity: attempts.length > 0 ? 1 : 0.5,
                  }}
                >
                  <Trash2 size={15} strokeWidth={2.5} /> Hapus Data
                </button>
              ) : (
                <button
                  onClick={() => void handleClear()}
                  style={{
                    flex: 1,
                    padding: '12px 0',
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
                    color: '#fff',
                    fontFamily: 'Nunito, sans-serif',
                    fontWeight: 900,
                    fontSize: 13,
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <Trash2 size={15} strokeWidth={2.5} /> Konfirmasi Hapus
                </button>
              )}
            </div>

            {cleared && (
              <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#7BB89E', textAlign: 'center', marginTop: 10, fontWeight: 800 }}>
                ✓ Semua data berhasil dihapus
              </p>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}

// ── Helper Components ──────────────────────────────────────────────────────────

interface OverviewCardProps {
  Icon: React.ElementType
  label: string
  value: string
  color: string
}

function OverviewCard({ Icon, label, value, color }: OverviewCardProps) {
  return (
    <div
      style={{
        background: `${color}11`,
        borderRadius: 14,
        padding: 14,
        textAlign: 'center',
        border: `1px solid ${color}33`,
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: `${color}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 8px',
        }}
      >
        <Icon size={16} color={color} strokeWidth={2.5} />
      </div>
      <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A' }}>{value}</p>
      <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099', marginTop: 2 }}>{label}</p>
    </div>
  )
}

function SubjectRow({ data }: { data: SubjectStats }) {
  const color = getSubjectColor(data.subject)
  return (
    <tr style={{ borderBottom: '1px solid rgba(221,226,224,0.3)' }}>
      <td style={{ padding: '8px 10px', fontWeight: 700, color: '#48545A' }}>
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            marginRight: 8,
          }}
        />
        {data.subject}
      </td>
      <td style={{ padding: '8px 10px', textAlign: 'center', color: '#48545A' }}>{data.total}</td>
      <td style={{ padding: '8px 10px', textAlign: 'center', color: '#7BB89E', fontWeight: 700 }}>{data.correct}</td>
      <td style={{ padding: '8px 10px', textAlign: 'center', color: '#CF6B66', fontWeight: 700 }}>
        {data.total - data.correct}
      </td>
      <td style={{ padding: '8px 10px', textAlign: 'center' }}>
        {data.total > 0 ? (
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 999,
              background: `${color}22`,
              color,
              fontWeight: 800,
              fontSize: 11,
            }}
          >
            {data.accuracy.toFixed(1)}%
          </span>
        ) : (
          <span style={{ color: '#7A9099', fontSize: 11 }}>—</span>
        )}
      </td>
    </tr>
  )
}

function getSubjectColor(subject: string): string {
  const colorMap: Record<string, string> = {
    Matematika: '#E88C87',
    'Bahasa Indonesia': '#A8CDBB',
    IPA: '#85B8D1',
    'Bahasa Inggris': '#E8B840',
    Informatika: '#9BA8D4',
    'Pengetahuan Umum': '#CF6B66',
  }
  return colorMap[subject] ?? '#7A9099'
}
