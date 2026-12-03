import React, { useState, useEffect, useRef } from 'react'
import { useGameStore, FUEL_REWARD } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

const SUBJECT_COLORS: Record<string, string> = {
  'Matematika':        '#A9D9EE',
  'Bahasa Indonesia':  '#A8DCC7',
  'IPA':               '#FFE58A',
  'Bahasa Inggris':    '#F28D82',
  'Informatika':       '#C8B8F0',
  'Pengetahuan Umum':  '#FFD6A5',
}

const SUBJECT_ICONS: Record<string, string> = {
  'Matematika':        '🔢',
  'Bahasa Indonesia':  '📝',
  'IPA':               '🔬',
  'Bahasa Inggris':    '🌍',
  'Informatika':       '💻',
  'Pengetahuan Umum':  '🧠',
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

  // Reset when a new question arrives
  useEffect(() => {
    setSelected(null)
    setResult(null)
    setShowExplanation(false)
    confirmedRef.current = false
  }, [currentQuestion?.id])

  // Once answered, let the player read the feedback, then advance the state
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

  const bgColor = SUBJECT_COLORS[currentQuestion.subject] ?? '#A9D9EE'
  const icon    = SUBJECT_ICONS[currentQuestion.subject]  ?? '❓'
  const answered = result !== null

  const handleSelect = (idx: number) => {
    if (answered) return
    setSelected(idx)
    const outcome = submitAnswer(idx)
    if (outcome === 'correct') {
      sfx.correct()
      setTimeout(() => sfx.refuel(), 500)
    } else if (outcome === 'incorrect') {
      sfx.wrong()
    }
    setResult(outcome)
  }

  const getCardStyle = (idx: number): React.CSSProperties => {
    if (!answered) {
      return selected === idx
        ? { background: bgColor, border: `2px solid ${bgColor}` }
        : { background: '#F7F8F7', border: '2px solid transparent' }
    }
    if (idx === currentQuestion.correctAnswer) {
      return { background: '#A8DCC7', border: '2px solid #5BC49A' }
    }
    if (idx === selected && result === 'incorrect') {
      return { background: '#F28D82', border: '2px solid #E05A4A', color: '#fff' }
    }
    return { background: '#F7F8F7', border: '2px solid transparent', opacity: 0.45 }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop"
      style={{ background: 'rgba(41,51,58,0.65)' }}
    >
      <div className="animate-scaleIn w-full max-w-lg mx-4 max-h-[92vh] overflow-y-auto scrollbar-hide">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="px-6 pt-6 pb-4" style={{ background: bgColor + '30' }}>
            <div className="flex items-center justify-between mb-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-black"
                style={{ background: bgColor, color: '#29333A' }}
              >
                {icon} {currentQuestion.subject}
              </span>
              <span className="text-xs font-bold text-gray-500">
                {DIFFICULTY_LABEL[currentQuestion.difficulty]}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl">⛽</span>
              <p className="text-xs font-bold" style={{ color: '#6BB5D8' }}>
                Jawab benar → +{FUEL_REWARD} Bensin &amp; +10 XP!
              </p>
            </div>
          </div>

          {/* Question */}
          <div className="px-6 py-4">
            <p className="font-black text-lg leading-snug" style={{ color: '#29333A' }}>
              {currentQuestion.question}
            </p>
          </div>

          {/* Options */}
          <div className="px-6 pb-4 grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={answered}
                className="answer-card text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all"
                style={{ color: '#29333A', ...getCardStyle(idx) }}
              >
                <span className="inline-flex items-center gap-3 w-full">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0"
                    style={{ background: '#DCE2E1' }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && idx === currentQuestion.correctAnswer && (
                    <span className="text-green-600 font-black">✓</span>
                  )}
                  {answered && idx === selected && result === 'incorrect' && idx !== currentQuestion.correctAnswer && (
                    <span className="font-black" style={{ color: '#fff' }}>✗</span>
                  )}
                </span>
              </button>
            ))}
          </div>

          {/* Feedback + explanation */}
          {answered && (
            <div className="px-6 pb-6 animate-fadeIn">
              {result === 'correct' ? (
                <div className="rounded-2xl p-4 text-center" style={{ background: '#A8DCC750' }}>
                  <p className="text-2xl mb-1">🎉</p>
                  <p className="font-black" style={{ color: '#29333A' }}>
                    Jawaban Benar! +{FUEL_REWARD} Bensin &amp; +10 XP
                  </p>
                  <p className="text-sm text-gray-500">Bensin sedang diisi ulang…</p>
                </div>
              ) : (
                <div className="rounded-2xl p-4 text-center" style={{ background: '#F28D8230' }}>
                  <p className="text-2xl mb-1">😥</p>
                  <p className="font-black" style={{ color: '#29333A' }}>
                    Jawabanmu belum tepat!
                  </p>
                  <p className="text-sm text-gray-500">
                    Mobil mogok — tapi kamu pasti bisa mencoba lagi!
                  </p>
                </div>
              )}

              {!showExplanation ? (
                <button
                  onClick={() => setShowExplanation(true)}
                  className="mt-3 w-full py-2 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                >
                  💡 Lihat Penjelasan
                </button>
              ) : (
                <div
                  className="mt-3 rounded-2xl p-3 text-sm font-semibold animate-fadeIn"
                  style={{ background: '#FFE58A50', color: '#29333A' }}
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
