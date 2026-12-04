import React, { useState, useEffect, useRef } from 'react'
import {
  Fuel,
  CheckCircle,
  XCircle,
  Lightbulb,
  Calculator,
  BookOpen,
  Microscope,
  Globe,
  Monitor,
  Compass,
  Star,
} from 'lucide-react'
import type { FC, SVGProps } from 'react'
import { useGameStore, FUEL_REWARD } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import type { Question } from '../../types'

type LIcon = FC<{ size?: number; color?: string; strokeWidth?: number; style?: React.CSSProperties } & SVGProps<SVGSVGElement>>

const SUBJECT_META: Record<
  string,
  {
    color: string
    bg: string
    Icon: LIcon
  }
> = {
  Matematika: { color: '#85B8D1', bg: 'rgba(133,184,209,0.10)', Icon: Calculator as LIcon },
  'Bahasa Indonesia': { color: '#A8CDBB', bg: 'rgba(168,205,187,0.10)', Icon: BookOpen as LIcon },
  IPA: { color: '#E8B840', bg: 'rgba(246,217,130,0.14)', Icon: Microscope as LIcon },
  'Bahasa Inggris': { color: '#E88C87', bg: 'rgba(232,140,135,0.10)', Icon: Globe as LIcon },
  Informatika: { color: '#9D8AC7', bg: 'rgba(184,168,216,0.12)', Icon: Monitor as LIcon },
  'Pengetahuan Umum': { color: '#E89B54', bg: 'rgba(244,184,122,0.12)', Icon: Compass as LIcon },
}

function DifficultyBadge({ difficulty }: { difficulty: 'easy' | 'medium' | 'hard' }) {
  const dots = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3
  const color = difficulty === 'easy' ? '#A8CDBB' : difficulty === 'medium' ? '#F6D982' : '#E88C87'
  const label = difficulty === 'easy' ? 'Mudah' : difficulty === 'medium' ? 'Sedang' : 'Sulit'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {Array.from({ length: 3 }).map((_, i) => (
        <Star key={i} size={11} color={color} strokeWidth={1.5} fill={i < dots ? color : 'none'} />
      ))}
      <span style={{ fontSize: 11, fontWeight: 700, color: '#7A9099', marginLeft: 2, fontFamily: 'Nunito, sans-serif' }}>
        {label}
      </span>
    </div>
  )
}

function LetterBadge({ letter, state }: { letter: string; state: 'default' | 'selected' | 'correct' | 'wrong' }) {
  const bg =
    state === 'correct' ? '#A8CDBB'
    : state === 'wrong' ? '#E88C87'
    : state === 'selected' ? 'rgba(221,226,224,0.9)'
    : 'rgba(221,226,224,0.6)'
  const color = state === 'correct' || state === 'wrong' ? '#fff' : '#48545A'
  return (
    <div style={{
      width: 24, height: 24, borderRadius: '50%',
      background: bg, color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 10, fontWeight: 900, flexShrink: 0,
      transition: 'background 0.2s',
      fontFamily: 'Nunito, sans-serif',
    }}>
      {letter}
    </div>
  )
}

function QuizModalContent({ currentQuestion }: { currentQuestion: Question }) {
  const submitAnswer = useGameStore((s) => s.submitAnswer)
  const quizContext = useGameStore((s) => s.quizContext)
  const wrongAttempts = useGameStore((s) => s.wrongAttempts)

  const [selected, setSelected] = useState<number | null>(null)
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const confirmedRef = useRef(false)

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

  const meta = SUBJECT_META[currentQuestion.subject] ?? {
    color: '#A8CDBB',
    bg: 'rgba(168,205,187,0.10)',
    Icon: Compass as LIcon,
  }
  const answered = result !== null
  const SubjectIcon = meta.Icon

  const handleSelect = (idx: number) => {
    if (answered) return
    setSelected(idx)
    const outcome = submitAnswer(idx)
    if (outcome === 'correct') {
      sfx.correct()
      if (quizContext === 'gas_station') {
        setTimeout(() => sfx.refuel(), 500)
      }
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
    if (idx === currentQuestion.correctAnswer) {
      return { background: 'rgba(168,205,187,0.18)', border: '2px solid #A8CDBB' }
    }
    if (idx === selected && result === 'incorrect') {
      return { background: 'rgba(232,140,135,0.15)', border: '2px solid #E88C87' }
    }
    return { background: 'rgba(248,249,248,0.5)', border: '2px solid rgba(221,226,224,0.3)', opacity: 0.5 }
  }

  const getLetterState = (idx: number): 'default' | 'selected' | 'correct' | 'wrong' => {
    if (!answered) return selected === idx ? 'selected' : 'default'
    if (idx === currentQuestion.correctAnswer) return 'correct'
    if (idx === selected && result === 'incorrect') return 'wrong'
    return 'default'
  }

  const isDestinationQuiz = quizContext === 'destination'
  const fuelRewardText = isDestinationQuiz 
    ? 'Jawab benar → Misi Selesai!' 
    : `Jawab benar → +${FUEL_REWARD} Bensin & +10 XP`

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        padding: '16px',
        background: 'rgba(72,84,90,0.15)',
        backdropFilter: 'blur(1px)',
        pointerEvents: 'none',
      }}
    >
      <div
        className="animate-scaleIn"
        style={{
          width: '100%',
          maxWidth: 360,
          maxHeight: 'calc(100vh - 120px)',
          overflowY: 'auto',
          pointerEvents: 'auto',
          borderRadius: 18,
          boxShadow: '0 16px 48px rgba(0,0,0,0.25)',
        }}
      >
        <div
          style={{
            background: 'rgba(255,255,255,0.98)',
            border: '1px solid rgba(221,226,224,0.6)',
            borderRadius: 18,
            overflow: 'hidden',
            fontFamily: 'Nunito, sans-serif',
          }}
        >
          {/* Header */}
          <div style={{ padding: '10px 14px 8px', background: meta.bg, borderBottom: `1px solid ${meta.color}22` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '3px 9px',
                  borderRadius: 20,
                  background: meta.color + '22',
                  border: `1.5px solid ${meta.color}44`,
                }}
              >
                <SubjectIcon size={11} color={meta.color} strokeWidth={2.2} />
                <span style={{ fontSize: 11, fontWeight: 900, color: meta.color }}>{currentQuestion.subject}</span>
                <span style={{ fontSize: 9, fontWeight: 700, color: '#7A9099' }}>· Kls {currentQuestion.grade}</span>
              </div>
              <DifficultyBadge difficulty={currentQuestion.difficulty} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Fuel size={11} color="#85B8D1" strokeWidth={2.2} />
              <span style={{ fontSize: 10, fontWeight: 600, color: '#7A9099' }}>{fuelRewardText}</span>
            </div>

            {wrongAttempts > 0 && result === null && (
              <div style={{
                marginTop: 6,
                padding: '4px 8px',
                borderRadius: 6,
                background: 'rgba(232,140,135,0.12)',
                border: '1px solid rgba(232,140,135,0.25)',
              }}>
                <span style={{ fontSize: 9, fontWeight: 700, color: '#E88C87' }}>
                  ⚠️ Percobaan ke-{wrongAttempts + 1} dari 2 — Hati-hati!
                </span>
              </div>
            )}
          </div>

          {/* Question text */}
          <div style={{ padding: '10px 14px 4px' }}>
            <p style={{ fontWeight: 900, fontSize: 13, color: '#48545A', lineHeight: 1.35 }}>
              {currentQuestion.question}
            </p>
          </div>

          {/* Options */}
          <div style={{ padding: '4px 14px 10px', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={answered}
                style={{
                  textAlign: 'left',
                  padding: '7px 10px',
                  borderRadius: 11,
                  fontWeight: 600,
                  fontSize: 12,
                  color: '#48545A',
                  cursor: answered ? 'default' : 'pointer',
                  transition: 'transform 0.12s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  ...getCardBorder(idx),
                }}
              >
                <LetterBadge letter={String.fromCharCode(65 + idx)} state={getLetterState(idx)} />
                <span style={{ flex: 1 }}>{opt}</span>
                {answered && idx === currentQuestion.correctAnswer && (
                  <CheckCircle size={14} color="#A8CDBB" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                )}
                {answered && idx === selected && result === 'incorrect' && idx !== currentQuestion.correctAnswer && (
                  <XCircle size={14} color="#E88C87" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                )}
              </button>
            ))}
          </div>

          {/* Result feedback */}
          {answered && (
            <div style={{ padding: '0 14px 12px' }} className="animate-fadeIn">
              {result === 'correct' ? (
                <div style={{
                  borderRadius: 11,
                  padding: '8px 11px',
                  background: 'rgba(168,205,187,0.18)',
                  border: '1.5px solid rgba(168,205,187,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 6,
                }}>
                  <CheckCircle size={15} color="#7BB89E" strokeWidth={2} style={{ flexShrink: 0 }} />
                  <div>
                    <p style={{ fontWeight: 900, fontSize: 12, color: '#48545A' }}>Jawaban Benar!</p>
                    <p style={{ fontSize: 10, color: '#7A9099', marginTop: 1 }}>
                      {isDestinationQuiz ? '+10 XP — Misi selesai!' : `+${FUEL_REWARD} Bensin & +10 XP`}
                    </p>
                  </div>
                </div>
              ) : (
                <div style={{
                  borderRadius: 11,
                  padding: '8px 11px',
                  background: 'rgba(232,140,135,0.12)',
                  border: '1.5px solid rgba(232,140,135,0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 6,
                }}>
                  <XCircle size={15} color="#CF6B66" strokeWidth={2} style={{ flexShrink: 0 }} />
                  <div>
                    <p style={{ fontWeight: 900, fontSize: 12, color: '#48545A' }}>Belum tepat!</p>
                    <p style={{ fontSize: 10, color: '#7A9099', marginTop: 1 }}>
                      {wrongAttempts >= 1 ? 'Ini kesempatan terakhir — kamu pasti bisa!' : 'Jangan menyerah!'}
                    </p>
                  </div>
                </div>
              )}

              {!showExplanation ? (
                <button
                  onClick={() => setShowExplanation(true)}
                  style={{
                    width: '100%',
                    padding: '6px 0',
                    borderRadius: 8,
                    background: 'rgba(246,217,130,0.12)',
                    border: '1px solid rgba(246,217,130,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#7A9099',
                    cursor: 'pointer',
                  }}
                >
                  <Lightbulb size={11} color="#E8B840" strokeWidth={2.2} />
                  Lihat Penjelasan
                </button>
              ) : (
                <div className="animate-fadeIn" style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'rgba(246,217,130,0.14)',
                  border: '1px solid rgba(246,217,130,0.35)',
                  display: 'flex',
                  gap: 7,
                  alignItems: 'flex-start',
                }}>
                  <Lightbulb size={11} color="#E8B840" strokeWidth={2.2} style={{ flexShrink: 0, marginTop: 1 }} />
                  <p style={{ fontSize: 11, fontWeight: 600, color: '#48545A', lineHeight: 1.4 }}>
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

export default function QuizModal() {
  const gameState = useGameStore((s) => s.gameState)
  const currentQuestion = useGameStore((s) => s.currentQuestion)

  if (gameState !== 'QUIZ' || !currentQuestion) return null
  return <QuizModalContent key={currentQuestion.id} currentQuestion={currentQuestion} />
}
