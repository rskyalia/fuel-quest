import React, { useEffect, useState } from 'react'
import {
  X,
  BarChart3,
  Download,
  TrendingUp,
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  Target,
} from 'lucide-react'
import { sfx } from '../../systems/audio'
import { useGameStore } from '../../store/gameStore'
import {
  getAllAttempts,
  computeLearningStats,
  exportAttemptsToCSV,
  downloadCSV,
  type QuestionAttempt,
  type LearningStats,
} from '../../systems/learningAnalytics'

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.92)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(221,226,224,0.65)',
}

interface LearningReportProps {
  onClose: () => void
}

export default function LearningReport({ onClose }: LearningReportProps) {
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([])
  const [stats, setStats] = useState<LearningStats | null>(null)
  const [loading, setLoading] = useState(true)
  const progress = useGameStore((s) => s.progress)

  useEffect(() => {
    void loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const data = await getAllAttempts()
      setAttempts(data)
      const computed = computeLearningStats(data, progress.xp, progress.completedMissions.length)
      setStats(computed)
    } catch {
      // fallback
      setStats(computeLearningStats([], progress.xp, 0))
    }
    setLoading(false)
  }

  function handleExport() {
    if (attempts.length === 0) return
    const csv = exportAttemptsToCSV(attempts)
    const filename = `fuel-quest-report-${new Date().toISOString().split('T')[0]}.csv`
    downloadCSV(csv, filename)
    sfx.click()
  }

  if (loading) {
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
        <div style={{ ...glass, borderRadius: 24, padding: 40, textAlign: 'center' }}>
          <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 15, color: '#7A9099' }}>
            Memuat data...
          </p>
        </div>
      </div>
    )
  }

  if (!stats) return null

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
        style={{
          ...glass,
          borderRadius: 24,
          padding: 28,
          maxWidth: 580,
          width: '100%',
          margin: '0 16px',
        }}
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
                background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BarChart3 size={20} color="#fff" strokeWidth={2.5} />
            </div>
            <h2
              style={{
                fontFamily: 'Nunito, sans-serif',
                fontWeight: 900,
                fontSize: 20,
                color: '#48545A',
              }}
            >
              Laporan Belajar
            </h2>
          </div>
          <button
            onClick={() => {
              sfx.click()
              onClose()
            }}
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

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
          <SummaryCard
            Icon={Target}
            label="Total Soal"
            value={stats.totalAttempts.toString()}
            color="#A8CDBB"
          />
          <SummaryCard
            Icon={TrendingUp}
            label="Akurasi"
            value={`${stats.accuracy.toFixed(1)}%`}
            color="#85B8D1"
          />
          <SummaryCard
            Icon={CheckCircle2}
            label="Benar"
            value={stats.correctAttempts.toString()}
            color="#7BB89E"
          />
          <SummaryCard
            Icon={XCircle}
            label="Salah"
            value={stats.incorrectAttempts.toString()}
            color="#CF6B66"
          />
        </div>

        {/* Streak & XP */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
          <MiniCard Icon={Award} label="Streak Terbaik" value={stats.longestStreak.toString()} color="#E8B840" />
          <MiniCard Icon={TrendingUp} label="Streak Aktif" value={stats.currentStreak.toString()} color="#A8CDBB" />
          <MiniCard Icon={Clock} label="Total Waktu" value={formatTime(stats.totalTimeMs)} color="#85B8D1" />
        </div>

        {/* Subject Breakdown */}
        <div
          style={{
            background: 'rgba(248,249,248,0.9)',
            borderRadius: 16,
            padding: 16,
            marginBottom: 20,
          }}
        >
          <h3
            style={{
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 800,
              fontSize: 14,
              color: '#48545A',
              marginBottom: 12,
            }}
          >
            Akurasi per Mata Pelajaran
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stats.bySubject
              .filter((s) => s.total > 0)
              .sort((a, b) => b.accuracy - a.accuracy)
              .map((s) => (
                <SubjectBar key={s.subject} subject={s.subject} accuracy={s.accuracy} total={s.total} />
              ))}
            {stats.bySubject.every((s) => s.total === 0) && (
              <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#7A9099', textAlign: 'center' }}>
                Belum ada data percobaan soal
              </p>
            )}
          </div>
        </div>

        {/* Export Button */}
        <button
          onClick={handleExport}
          disabled={attempts.length === 0}
          style={{
            width: '100%',
            padding: '12px 0',
            borderRadius: 14,
            background: attempts.length > 0 ? 'linear-gradient(135deg, #85B8D1, #5A9ABF)' : 'rgba(221,226,224,0.5)',
            color: '#fff',
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 900,
            fontSize: 15,
            border: 'none',
            cursor: attempts.length > 0 ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            opacity: attempts.length > 0 ? 1 : 0.5,
          }}
        >
          <Download size={16} strokeWidth={2.5} /> Ekspor ke CSV
        </button>

        <p
          style={{
            fontFamily: 'Nunito, sans-serif',
            fontSize: 11,
            color: '#7A9099',
            textAlign: 'center',
            marginTop: 12,
          }}
        >
          Data tersimpan otomatis di perangkat Anda
        </p>
      </div>
    </div>
  )
}

// ── Helper Components ──────────────────────────────────────────────────────────

interface SummaryCardProps {
  Icon: React.ElementType
  label: string
  value: string
  color: string
}

function SummaryCard({ Icon, label, value, color }: SummaryCardProps) {
  return (
    <div
      style={{
        background: 'rgba(248,249,248,0.9)',
        borderRadius: 14,
        padding: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          background: `${color}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={18} color={color} strokeWidth={2.5} />
      </div>
      <div>
        <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 11, color: '#7A9099', marginBottom: 2 }}>{label}</p>
        <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A' }}>{value}</p>
      </div>
    </div>
  )
}

function MiniCard({ Icon, label, value, color }: SummaryCardProps) {
  return (
    <div
      style={{
        background: 'rgba(248,249,248,0.9)',
        borderRadius: 12,
        padding: 10,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: `${color}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 6px',
        }}
      >
        <Icon size={14} color={color} strokeWidth={2.5} />
      </div>
      <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099', marginBottom: 2 }}>{label}</p>
      <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 15, color: '#48545A' }}>{value}</p>
    </div>
  )
}

interface SubjectBarProps {
  subject: string
  accuracy: number
  total: number
}

function SubjectBar({ subject, accuracy, total }: SubjectBarProps) {
  const color = getSubjectColor(subject)
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 12, color: '#48545A' }}>
          {subject}
        </span>
        <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 11, color }}>
          {accuracy.toFixed(1)}% ({total} soal)
        </span>
      </div>
      <div
        style={{
          width: '100%',
          height: 8,
          background: 'rgba(221,226,224,0.5)',
          borderRadius: 999,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${accuracy}%`,
            height: '100%',
            background: color,
            borderRadius: 999,
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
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

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (mins === 0) return `${secs}d`
  return `${mins}m ${secs}d`
}
