import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'

export default function BreakdownModal() {
  const gameState       = useGameStore((s) => s.gameState)
  const breakdownReason = useGameStore((s) => s.breakdownReason)
  const retryQuiz       = useGameStore((s) => s.retryQuiz)
  const shakeRef        = useRef<HTMLDivElement>(null)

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
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.6)', backdropFilter: 'blur(6px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4" ref={shakeRef}>
        <div
          className="rounded-3xl shadow-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(221,226,224,0.6)' }}
        >

          {/* Header */}
          <div
            className="px-6 pt-8 pb-5 text-center"
            style={{
              background: outOfFuel
                ? 'linear-gradient(135deg, rgba(246,217,130,0.3), rgba(246,217,130,0.1))'
                : 'linear-gradient(135deg, rgba(232,140,135,0.3), rgba(232,140,135,0.1))',
              borderBottom: `1px solid ${outOfFuel ? 'rgba(246,217,130,0.4)' : 'rgba(232,140,135,0.3)'}`,
            }}
          >
            {/* Animated car + smoke */}
            <div className="relative inline-block mb-4">
              <div className="flex justify-center gap-1 absolute -top-5 left-1/2 -translate-x-1/2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      background: '#9AABAF',
                      animation: `smoke 1.6s ease-out ${i * 0.35}s infinite`,
                    }}
                  />
                ))}
              </div>
              <div className="text-6xl" style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.12))' }}>
                {outOfFuel ? '🛢️' : '🚗'}
              </div>
            </div>

            <h2 className="text-2xl font-black" style={{ color: '#48545A' }}>
              {outOfFuel ? 'Oops! Bensin Habis!' : 'Oops! Mobil Mogok!'}
            </h2>
            <p className="text-sm mt-1 font-semibold" style={{ color: '#7A9099' }}>
              {outOfFuel ? '🛢️ Tangki bensin kosong!' : '💨 Mesin berhenti mendadak!'}
            </p>
          </div>

          {/* Body */}
          <div className="px-6 py-5 text-center">
            <div className="text-3xl mb-3">{outOfFuel ? '😅' : '💪'}</div>
            <p className="font-bold text-base mb-2" style={{ color: '#48545A' }}>
              {outOfFuel
                ? 'Bensin habis di tengah jalan!'
                : 'Jawabanmu belum tepat.'}
            </p>
            <p className="text-sm" style={{ color: '#7A9099' }}>
              {outOfFuel
                ? 'Jawab satu soal di SPBU untuk mendapat bensin gratis. Kamu pasti bisa!'
                : 'Coba lagi agar mobil bisa melanjutkan perjalanan. Kamu pasti bisa! 💪'}
            </p>

            {/* Smoke visual */}
            <div className="flex justify-center gap-2 my-4 opacity-30">
              {[0, 0.4, 0.8].map((d) => (
                <span key={d} className="text-xl" style={{ animation: `smoke 2.2s ease-out ${d}s infinite` }}>
                  💨
                </span>
              ))}
            </div>
          </div>

          {/* Action */}
          <div className="px-6 pb-6 space-y-2.5">
            <button
              onClick={retryQuiz}
              className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #E88C87, #CF6B66)' }}
            >
              🔄 {outOfFuel ? 'Isi Bensin' : 'Coba Lagi'}
            </button>
            <p className="text-xs text-center font-semibold" style={{ color: '#7A9099' }}>
              Semua progres dan hadiahmu tetap aman. Semangat! 🌟
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
