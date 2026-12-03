import React, { useState, useEffect, useRef } from 'react'
import { Fuel, CheckCircle, XCircle, Lightbulb } from 'lucide-react'
import { useGameStore, FUEL_REWARD } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

// Subject metadata
const SUBJECT_META: Record<string, { color: string; icon: string; bg: string }> = {
  'Matematika':        { color: '#85B8D1', icon: '🔢', bg: 'rgba(133,184,209,0.12)' },
  'Bahasa Indonesia':  { color: '#A8CDBB', icon: '📝', bg: 'rgba(168,205,187,0.12)' },
  'IPA':               { color: '#F6D982', icon: '🔬', bg: 'rgba(246,217,130,0.12)' },
  'Bahasa Inggris':    { color: '#E88C87', icon: '🌍', bg: 'rgba(232,140,135,0.12)' },
  'Informatika':       { color: '#B8A8D8', icon: '💻', bg: 'rgba(184,168,216,0.12)' },
  'Pengetahuan Umum':  { color: '#F4B87A', icon: '🧠', bg: 'rgba(244,184,122,0.12)' },
}

const DIFFICULTY_LABEL: Record<string, string> = {
  easy:   '⭐ Mudah',
  medium: '⭐⭐ Sedang',
  hard:   '⭐⭐⭐ Sulit',
}

export default function QuizModal() {
  const gameState       = useGameStore((s) => s.gameState)
  const currentQuestion = useGameStore((s) => s.currentQuestion)
  const submitAnswer    = useGameStore((s) => s.submitAnswer)

  const [selected,        setSelected]        = useState<number | null>(null)
  const [result,          setResult]          = useState<'correct' | 'incorrect' | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const confirmedRef = useRef(false)

  // Reset state whenever a fresh question arrives
  useEffect(() => {
    setSelected(null)
    setResult(null)
    setShowExplanation(false)
    confirmedRef.current = false
  }, [currentQuestion?.id])

  // Auto-advance state after showing feedback
  useEffect(() => {
    if (!result) return
    const delay = result === 'correct' ? 2000 : 2600
    const t = setTimeout(() => {
      if (!confirmedRef.current) {
        confirmedRef.current = true
        useGameStore.getState().confirmAnswerOutcome()
      }
    }, delay)
    return () => clearTimeout(t)
  }, [result])

  if (gameState !== 'QUIZ' || !currentQuestion) return null

  const meta     = SUBJECT_META[currentQuestion.subject] ?? { color: '#A8CDBB', icon: '❓', bg: 'rgba(168,205,187,0.12)' }
  const answered = result !== null

  const handleSelect = (idx: number) => {
    if (answered) return
    setSelected(idx)
    const outcome = submitAnswer(idx)
    if (outcome === 'correct') {
      sfx.correct()
      setTimeout(() => sfx.refuel(), 500)
    } else {
      sfx.wrong()
    }
    setResult(outcome)
  }

  const getCardStyle = (idx: number): React.CSSProperties => {
    if (!answered) {
      return selected === idx
        ? { background: meta.color + '28', border: `2px solid ${meta.color}` }
        : { background: 'rgba(248,249,248,0.9)', border: '2px solid rgba(221,226,224,0.6)' }
    }
    if (idx === currentQuestion.correctAnswer) {
      return { background: 'rgba(168,205,187,0.25)', border: '2px solid #A8CDBB' }
    }
    if (idx === selected && result === 'incorrect') {
      return { background: 'rgba(232,140,135,0.25)', border: '2px solid #E88C87' }
    }
    return { background: 'rgba(248,249,248,0.6)', border: '2px solid rgba(221,226,224,0.3)', opacity: 0.5 }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div className="animate-scaleIn w-full max-w-lg mx-4 max-h-[92vh] overflow-y-auto scrollbar-hide">
        <div
          className="rounded-3xl shadow-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(221,226,224,0.6)' }}
        >

          {/* ── Header ── */}
          <div className="px-6 pt-6 pb-4" style={{ background: meta.bg }}>
            <div className="flex items-center justify-between mb-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-black"
                style={{ background: meta.color + '28', color: meta.color, border: `1.5px solid ${meta.color}40` }}
              >
                {meta.icon} {currentQuestion.subject}
              </span>
              <span className="text-xs font-semibold" style={{ color: '#7A9099' }}>
                {DIFFICULTY_LABEL[currentQuestion.difficulty]}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-base">⛽</span>
              <p className="text-xs font-semibold" style={{ color: '#85B8D1' }}>
                Jawab benar → +{FUEL_REWARD} Bensin &amp; +10 XP!
              </p>
            </div>
          </div>

          {/* ── Question text ── */}
          <div className="px-6 py-5">
            <p className="font-black text-lg leading-snug" style={{ color: '#48545A' }}>
              {currentQuestion.question}
            </p>
          </div>

          {/* ── Answer options ── */}
          <div className="px-6 pb-4 grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={answered}
                className="answer-card text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all"
                style={{ color: '#48545A', ...getCardStyle(idx) }}
              >
                <span className="inline-flex items-center gap-3 w-full">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0"
                    style={{ background: 'rgba(221,226,224,0.6)', color: '#48545A' }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && idx === currentQuestion.correctAnswer && (
                    <span className="font-black" style={{ color: '#A8CDBB' }}>✓</span>
                  )}
                  {answered && idx === selected && result === 'incorrect' && idx !== currentQuestion.correctAnswer && (
                    <span className="font-black" style={{ color: '#E88C87' }}>✗</span>
                  )}
                </span>
              </button>
            ))}
          </div>

          {/* ── Feedback ── */}
          {answered && (
            <div className="px-6 pb-6 animate-fadeIn">
              {result === 'correct' ? (
                <div className="rounded-2xl p-4 text-center" style={{ background: 'rgba(168,205,187,0.18)', border: '1.5px solid #A8CDBB40' }}>
                  <CheckCircle size={28} color="#A8CDBB" strokeWidth={2} style={{ display: 'block', margin: '0 auto 6px' }} />
                  <p className="font-black" style={{ color: '#48545A' }}>
                    Jawaban Benar! +{FUEL_REWARD} Bensin &amp; +10 XP
                  </p>
                  <p className="text-sm mt-0.5" style={{ color: '#7A9099' }}>
                    Bensin sedang diisi ulang…
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl p-4 text-center" style={{ background: 'rgba(232,140,135,0.15)', border: '1.5px solid #E88C8740' }}>
                  <XCircle size={28} color="#E88C87" strokeWidth={2} style={{ display: 'block', margin: '0 auto 6px' }} />
                  <p className="font-black" style={{ color: '#48545A' }}>
                    Jawabanmu belum tepat!
                  </p>
                  <p className="text-sm mt-0.5" style={{ color: '#7A9099' }}>
                    Jangan menyerah — kamu pasti bisa!
                  </p>
                </div>
              )}

              {!showExplanation ? (
                <button
                  onClick={() => setShowExplanation(true)}
                  className="mt-3 w-full py-2 rounded-xl text-sm font-semibold transition-colors"
                  style={{ color: '#7A9099', background: 'rgba(248,249,248,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <Lightbulb size={13} color="#F6D982" strokeWidth={2.5} /> Lihat Penjelasan
                </button>
              ) : (
                <div
                  className="mt-3 rounded-2xl p-3 text-sm font-semibold animate-fadeIn"
                  style={{ background: 'rgba(246,217,130,0.2)', color: '#48545A', border: '1px solid rgba(246,217,130,0.4)' }}
                >
                  💡 {currentQuestion.explanation}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
