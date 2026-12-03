import React from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

export default function PauseMenu() {
  const gameState    = useGameStore((s) => s.gameState)
  const resumeGame   = useGameStore((s) => s.resumeGame)
  const setGameState = useGameStore((s) => s.setGameState)

  if (gameState !== 'PAUSED') return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.65)', backdropFilter: 'blur(8px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div
          className="rounded-3xl shadow-2xl p-8 text-center"
          style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(221,226,224,0.6)' }}
        >
          <div className="text-5xl mb-4">⏸️</div>
          <h2 className="text-2xl font-black mb-1" style={{ color: '#48545A' }}>
            Game Dijeda
          </h2>
          <p className="text-sm mb-6 font-semibold" style={{ color: '#7A9099' }}>
            Bensin tidak dikonsumsi saat dijeda.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => { sfx.click(); resumeGame() }}
              className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
            >
              ▶ Lanjutkan
            </button>
            <button
              onClick={() => { sfx.click(); setGameState('MAIN_MENU') }}
              className="w-full py-3 rounded-2xl font-bold text-base transition-all active:scale-95"
              style={{ background: 'rgba(248,249,248,0.9)', color: '#48545A', border: '1px solid rgba(221,226,224,0.6)' }}
            >
              🏠 Kembali ke Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
