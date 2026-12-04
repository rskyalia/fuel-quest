import React, { useState, useEffect, useRef } from 'react'
import {
  Fuel, CheckCircle, XCircle, Lightbulb,
  Calculator, BookOpen, Microscope, Globe, Monitor, Compass,
  Star,
} from 'lucide-react'
import type { FC, SVGProps } from 'react'
import { useGameStore, FUEL_REWARD } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

type LIcon = FC<{ size?: number; color?: string; strokeWidth?: number; style?: React.CSSProperties } & SVGProps<SVGSVGElement>>

// Subject config — Lucide icon instead of emoji
const SUBJECT_META: Record<string, {
  color: string
  bg: string
  Icon: LIcon
  diffColors: { easy: string; medium: string; hard: string }
}> = {
  'Matematika':       { color: '#85B8D1', bg: 'rgba(133,184,209,0.10)', Icon: Calculator as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
  'Bahasa Indonesia': { color: '#A8CDBB', bg: 'rgba(168,205,187,0.10)', Icon: BookOpen   as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
  'IPA':              { color: '#F6D982', bg: 'rgba(246,217,130,0.10)', Icon: Microscope as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
  'Bahasa Inggris':   { color: '#E88C87', bg: 'rgba(232,140,135,0.10)', Icon: Globe      as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
  'Informatika':      { color: '#B8A8D8', bg: 'rgba(184,168,216,0.10)', Icon: Monitor    as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
  'Pengetahuan Umum': { color: '#F4B87A', bg: 'rgba(244,184,122,0.10)', Icon: Compass    as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } },
}

// Difficulty badge — dots + label, no emoji
function DifficultyBadge({ difficulty }: { difficulty: 'easy' | 'medium' | 'hard' }) {
  const dots = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3
  const color = difficulty === 'easy' ? '#A8CDBB' : difficulty === 'medium' ? '#F6D982' : '#E88C87'
  const label = difficulty === 'easy' ? 'Mudah' : difficulty === 'medium' ? 'Sedang' : 'Sulit'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {Array.from({ length: 3 }).map((_, i) => (
        <Star
          key={i}
          size={11}
          color={color}
          strokeWidth={1.5}
          fill={i < dots ? color : 'none'}
        />
      ))}
      <span style={{ fontSize: 11, fontWeight: 700, color: '#7A9099', marginLeft: 2, fontFamily: 'Nunito, sans-serif' }}>
        {label}
      </span>
    </div>
  )
}

// Answer card letter badge
function LetterBadge({ letter, state }: { letter: string; state: 'default' | 'selected' | 'correct' | 'wrong' }) {
  const bg    = state === 'correct' ? '#A8CDBB' : state === 'wrong' ? '#E88C87' : state === 'selected' ? 'rgba(221,226,224,0.9)' : 'rgba(221,226,224,0.6)'
  const color = state === 'correct' || state === 'wrong' ? '#fff' : '#48545A'
  return (
    <div style={{
      width: 28, height: 28, borderRadius: '50%',
      background: bg, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 11, fontWeight: 900, flexShrink: 0,
      transition: 'background 0.2s',
      fontFamily: 'Nunito, sans-serif',
    }}>
      {letter}
    </div>
  )
}

export default function QuizModal() {
  const gameState       = useGameStore((s) => s.gameState)
  const currentQuestion = useGameStore((s) => s.currentQuestion)
  const submitAnswer    = useGameStore((s) => s.submitAnswer)

  const [selected,        setSelected]        = useState<number | null>(null)
  const [result,          setResult]          = useState<'correct' | 'incorrect' | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const confirmedRef = useRef(false)

  // Reset on new question
  useEffect(() => {
    setSelected(null)
    setResult(null)
    setShowExplanation(false)
    confirmedRef.current = false
  }, [currentQuestion?.id])

  // Auto-advance after feedback delay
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

  const meta     = SUBJECT_META[currentQuestion.subject]
    ?? { color: '#A8CDBB', bg: 'rgba(168,205,187,0.10)', Icon: Compass as LIcon, diffColors: { easy: '#A8CDBB', medium: '#F6D982', hard: '#E88C87' } }
  const answered = result !== null
  const SubjectIcon = meta.Icon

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

  const getCardBorder = (idx: number): React.CSSProperties => {
    if (!answered) {
      return selected === idx
        ? { background: meta.color + '18', border: `2px solid ${meta.color}` }
        : { background: 'rgba(248,249,248,0.95)', border: '2px solid rgba(221,226,224,0.5)' }
    }
    if (idx === currentQuestion.correctAnswer)
      return { background: 'rgba(168,205,187,0.18)', border: '2px solid #A8CDBB' }
    if (idx === selected && result === 'incorrect')
      return { background: 'rgba(232,140,135,0.15)', border: '2px solid #E88C87' }
    return { background: 'rgba(248,249,248,0.5)', border: '2px solid rgba(221,226,224,0.3)', opacity: 0.5 }
  }

  const getLetterState = (idx: number): 'default' | 'selected' | 'correct' | 'wrong' => {
    if (!answered) return selected === idx ? 'selected' : 'default'
    if (idx === currentQuestion.correctAnswer) return 'correct'
    if (idx === selected && result === 'incorrect') return 'wrong'
    return 'default'
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div
        className="animate-scaleIn w-full max-w-lg mx-4"
        style={{ maxHeight: '92vh', overflowY: 'auto' }}
      >
        <div style={{
          background: 'rgba(255,255,255,0.97)',
          border: '1px solid rgba(221,226,224,0.6)',
          borderRadius: 24,
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          fontFamily: 'Nunito, sans-serif',
        }}>

          {/* ── Header strip ── */}
          <div style={{ padding: '20px 24px 16px', background: meta.bg, borderBottom: `1px solid ${meta.color}22` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              {/* Subject badge */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '5px 12px', borderRadius: 20,
                background: meta.color + '22',
                border: `1.5px solid ${meta.color}44`,
              }}>
                <SubjectIcon size={13} color={meta.color} strokeWidth={2.2} />
                <span style={{ fontSize: 12, fontWeight: 900, color: meta.color }}>
                  {currentQuestion.subject}
                </span>
              </div>
              <DifficultyBadge difficulty={currentQuestion.difficulty} />
            </div>

            {/* Fuel reward banner */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Fuel size={13} color="#85B8D1" strokeWidth={2.2} />
              <span style={{ fontSize: 11, fontWeight: 600, color: '#7A9099' }}>
                Jawab benar → <strong style={{ color: '#85B8D1' }}>+{FUEL_REWARD} Bensin</strong> &amp; <strong style={{ color: '#F6D982' }}>+10 XP</strong>
              </span>
            </div>
          </div>

          {/* ── Question ── */}
          <div style={{ padding: '20px 24px 8px' }}>
            <p style={{ fontWeight: 900, fontSize: 17, color: '#48545A', lineHeight: 1.45 }}>
              {currentQuestion.question}
            </p>
          </div>

          {/* ── Answer cards ── */}
          <div style={{ padding: '8px 24px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={answered}
                style={{
                  textAlign: 'left', padding: '11px 14px',
                  borderRadius: 16, fontWeight: 600, fontSize: 14,
                  color: '#48545A', cursor: answered ? 'default' : 'pointer',
                  transition: 'transform 0.12s ease, box-shadow 0.12s ease',
                  display: 'flex', alignItems: 'center', gap: 12,
                  ...getCardBorder(idx),
                }}
                onMouseEnter={(e) => { if (!answered) e.currentTarget.style.transform = 'translateY(-1px)' }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
              >
                <LetterBadge
                  letter={String.fromCharCode(65 + idx)}
                  state={getLetterState(idx)}
                />
                <span style={{ flex: 1 }}>{opt}</span>
                {/* Correct tick */}
                {answered && idx === currentQuestion.correctAnswer && (
                  <CheckCircle size={16} color="#A8CDBB" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                )}
                {/* Wrong cross */}
                {answered && idx === selected && result === 'incorrect' && idx !== currentQuestion.correctAnswer && (
                  <XCircle size={16} color="#E88C87" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                )}
              </button>
            ))}
          </div>

          {/* ── Feedback + explanation ── */}
          {answered && (
            <div style={{ padding: '0 24px 20px' }} className="animate-fadeIn">
              {/* Result banner */}
              {result === 'correct' ? (
                <div style={{
                  borderRadius: 16, padding: '14px 16px',
                  background: 'rgba(168,205,187,0.18)',
                  border: '1.5px solid rgba(168,205,187,0.4)',
                  display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10,
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: '#A8CDBB22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CheckCircle size={22} color="#7BB89E" strokeWidth={2} />
                  </div>
                  <div>
                    <p style={{ fontWeight: 900, fontSize: 14, color: '#48545A' }}>
                      Jawaban Benar!
                    </p>
                    <p style={{ fontSize: 12, color: '#7A9099', marginTop: 1 }}>
                      +{FUEL_REWARD} Bensin &amp; +10 XP — bensin sedang diisi…
                    </p>
                  </div>
                </div>
              ) : (
                <div style={{
                  borderRadius: 16, padding: '14px 16px',
                  background: 'rgba(232,140,135,0.12)',
                  border: '1.5px solid rgba(232,140,135,0.35)',
                  display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10,
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: '#E88C8722', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <XCircle size={22} color="#CF6B66" strokeWidth={2} />
                  </div>
                  <div>
                    <p style={{ fontWeight: 900, fontSize: 14, color: '#48545A' }}>
                      Belum tepat!
                    </p>
                    <p style={{ fontSize: 12, color: '#7A9099', marginTop: 1 }}>
                      Jangan menyerah — kamu pasti bisa!
                    </p>
                  </div>
                </div>
              )}

              {/* Explanation toggle */}
              {!showExplanation ? (
                <button
                  onClick={() => setShowExplanation(true)}
                  style={{
                    width: '100%', padding: '10px 0', borderRadius: 12,
                    background: 'rgba(246,217,130,0.12)',
                    border: '1px solid rgba(246,217,130,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    fontSize: 13, fontWeight: 700, color: '#7A9099',
                    cursor: 'pointer', transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(246,217,130,0.22)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(246,217,130,0.12)' }}
                >
                  <Lightbulb size={14} color="#E8B840" strokeWidth={2.2} />
                  Lihat Penjelasan
                </button>
              ) : (
                <div
                  className="animate-fadeIn"
                  style={{
                    padding: '12px 14px', borderRadius: 14,
                    background: 'rgba(246,217,130,0.14)',
                    border: '1px solid rgba(246,217,130,0.35)',
                    display: 'flex', gap: 10, alignItems: 'flex-start',
                  }}
                >
                  <Lightbulb size={15} color="#E8B840" strokeWidth={2.2} style={{ flexShrink: 0, marginTop: 1 }} />
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#48545A', lineHeight: 1.5 }}>
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
