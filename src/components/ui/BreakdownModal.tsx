import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'

export default function BreakdownModal() {
  const gameState = useGameStore((s) => s.gameState)
  const breakdownReason = useGameStore((s) => s.breakdownReason)
  const retryQuiz = useGameStore((s) => s.retryQuiz)
  const shakeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (gameState !== 'BREAKDOWN') return
    const el = shakeRef.current
    if (!el) return
    el.classList.add('animate-shake')
    const t = setTimeout(() => el.classList.remove('animate-shake'), 600)
    return () => clearTimeout(t)
  }, [gameState])

  if (gameState !== 'BREAKDOWN') return null

  const outOfFuel = breakdownReason === 'out_of_fuel'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop"
      style={{ background: 'rgba(41,51,58,0.65)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden" ref={shakeRef}>

          {/* Header */}
          <div
            className="px-6 pt-8 pb-4 text-center"
            style={{
              background: outOfFuel
                ? 'linear-gradient(135deg, #FFE58A, #FFC94A)'
                : 'linear-gradient(135deg, #F28D82, #FFAA99)',
            }}
          >
            <div className="relative inline-block mb-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="absolute -top-6 left-0 w-3 h-3 rounded-full bg-gray-400 opacity-70"
                  style={{ animation: `smoke 1.5s ease-out ${i * 0.3}s infinite`, left: `${i * 10}px` }}
                />
              ))}
              <div className="text-7xl" style={{ animation: 'shake 0.6s ease-in-out 2' }}>
                {outOfFuel ? '🛢️' : '🚗'}
              </div>
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-2xl animate-bounce-slow">
                💨
              </div>
            </div>
            <h2 className="text-2xl font-black text-white drop-shadow">
              {outOfFuel ? 'Oops! Bensin Habis!' : 'Oops! Mobil Mogok!'}
            </h2>
          </div>

          {/* Body */}
          <div className="px-6 py-5 text-center">
            <div className="text-4xl mb-3">{outOfFuel ? '😅' : '💪'}</div>
            <p className="font-bold text-base mb-2" style={{ color: '#29333A' }}>
              {outOfFuel
                ? 'Bensinmob habis di tengah jalan.'
                : 'Ups, jawabanmu belum tepat.'}
            </p>
            <p className="text-sm text-gray-500">
              {outOfFuel
                ? 'Jawab satu soal di SPBU terdekat untuk mendapatkan bensin gratis. Kamu pasti bisa!'
                : 'Coba lagi agar mobil bisa melanjutkan perjalanan! Kamu pasti bisa!'}
            </p>

            <div className="flex justify-center gap-2 my-4 text-2xl opacity-40">
              <span style={{ animation: 'smoke 2s ease-out 0s infinite' }}>💨</span>
              <span style={{ animation: 'smoke 2s ease-out 0.4s infinite' }}>💨</span>
              <span style={{ animation: 'smoke 2s ease-out 0.8s infinite' }}>💨</span>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 space-y-3">
            <button
              onClick={retryQuiz}
              className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5 animate-pulse-glow"
              style={{ background: 'linear-gradient(135deg, #F28D82, #E05A4A)' }}
            >
              🔄 {outOfFuel ? 'Isi Bensin' : 'Coba Lagi'}
            </button>
            <p className="text-xs text-center text-gray-400">
              Semua progres dan hadiahmu tetap aman. Semangat ya! 🌟
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
