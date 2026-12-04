import React from 'react'
import { PauseCircle, Play, Home } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

const panelStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.97)',
  border: '1px solid rgba(221,226,224,0.6)',
  borderRadius: 24,
  boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
  fontFamily: 'Nunito, sans-serif',
}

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
      <div className="animate-scaleIn w-full max-w-xs mx-4">
        <div style={{ ...panelStyle, padding: '32px 28px', textAlign: 'center' }}>

          {/* Icon */}
          <div style={{
            width: 64, height: 64, borderRadius: 20,
            background: 'rgba(133,184,209,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <PauseCircle size={34} color="#85B8D1" strokeWidth={1.6} />
          </div>

          <h2 style={{ fontWeight: 900, fontSize: 22, color: '#48545A', marginBottom: 6 }}>
            Game Dijeda
          </h2>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#7A9099', marginBottom: 28 }}>
            Bensin tidak dikonsumsi saat dijeda.
          </p>

          {/* Resume */}
          <button
            onClick={() => { sfx.click(); resumeGame() }}
            style={{
              width: '100%', padding: '14px 0', borderRadius: 16, marginBottom: 10,
              background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)',
              color: '#fff', fontWeight: 900, fontSize: 17,
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 4px 16px rgba(168,205,187,0.4)',
              transition: 'transform 0.12s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
          >
            <Play size={18} strokeWidth={3} /> Lanjutkan
          </button>

          {/* Back to menu */}
          <button
            onClick={() => { sfx.click(); setGameState('MAIN_MENU') }}
            style={{
              width: '100%', padding: '12px 0', borderRadius: 16,
              background: 'rgba(248,249,248,0.95)',
              color: '#48545A', fontWeight: 700, fontSize: 15,
              border: '1px solid rgba(221,226,224,0.7)',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'transform 0.12s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
          >
            <Home size={15} color="#7A9099" strokeWidth={2} /> Kembali ke Menu
          </button>
        </div>
      </div>
    </div>
  )
}
