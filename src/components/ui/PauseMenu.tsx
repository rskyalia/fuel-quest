import React from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

export default function PauseMenu() {
  const gameState = useGameStore((s) => s.gameState)
  const resumeGame = useGameStore((s) => s.resumeGame)
  const setGameState = useGameStore((s) => s.setGameState)

  if (gameState !== 'PAUSED') return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop"
      style={{ background: 'rgba(41,51,58,0.7)' }}>
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 text-center">
          <div className="text-5xl mb-4">⏸️</div>
          <h2 className="text-2xl font-black mb-2" style={{ color: '#29333A' }}>Game Dijeda</h2>
          <p className="text-sm text-gray-500 mb-6">Bensin tidak dikonsumsi saat dijeda.</p>

          <div className="space-y-3">
            <button
              onClick={() => { sfx.click(); resumeGame() }}
              className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #A8DCC7, #5BC49A)' }}>
              ▶ Lanjutkan
            </button>
            <button
              onClick={() => { sfx.click(); setGameState('MAIN_MENU') }}
              className="w-full py-3 rounded-2xl font-bold text-base transition-all active:scale-95"
              style={{ background: '#F7F8F7', color: '#29333A' }}>
              🏠 Kembali ke Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
