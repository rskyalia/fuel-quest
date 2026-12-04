import React, { useEffect, useRef } from 'react'
import { Car, Fuel, Wind, RefreshCw, Flame } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

const panelStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.97)',
  border: '1px solid rgba(221,226,224,0.6)',
  borderRadius: 24,
  overflow: 'hidden',
  boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
  fontFamily: 'Nunito, sans-serif',
}

// Animated smoke dots
function SmokeDots() {
  return (
    <div style={{ display: 'flex', gap: 5, justifyContent: 'center', margin: '12px 0', opacity: 0.4 }}>
      {[0, 0.4, 0.8].map((delay) => (
        <div
          key={delay}
          style={{
            width: 10, height: 10, borderRadius: '50%',
            background: '#9AABAF',
            animation: `smoke 2s ease-out ${delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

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

  // Colors vary by breakdown type
  const accentColor  = outOfFuel ? '#F6D982' : '#E88C87'
  const accentBg     = outOfFuel
    ? 'linear-gradient(135deg, rgba(246,217,130,0.22), rgba(246,217,130,0.06))'
    : 'linear-gradient(135deg, rgba(232,140,135,0.22), rgba(232,140,135,0.06))'
  const HeaderIcon   = outOfFuel ? Fuel : Car

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.6)', backdropFilter: 'blur(6px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4" ref={shakeRef}>
        <div style={panelStyle}>

          {/* ── Header ── */}
          <div style={{
            padding: '28px 24px 20px',
            textAlign: 'center',
            background: accentBg,
            borderBottom: `1px solid ${accentColor}40`,
          }}>
            {/* Smoke above icon */}
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 12 }}>
              {/* Floating smoke particles */}
              <div style={{ position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 5 }}>
                {[0, 0.3, 0.6].map((d) => (
                  <div key={d} style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: '#9AABAF',
                    animation: `smoke 1.5s ease-out ${d}s infinite`,
                  }} />
                ))}
              </div>

              {/* Main icon in colored circle */}
              <div style={{
                width: 72, height: 72, borderRadius: 22,
                background: `${accentColor}22`,
                border: `2px solid ${accentColor}50`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <HeaderIcon size={34} color={accentColor} strokeWidth={1.6} />
              </div>

              {/* Wind/flame badge */}
              <div style={{
                position: 'absolute', bottom: -4, right: -4,
                width: 24, height: 24, borderRadius: 8,
                background: '#fff',
                border: `1.5px solid ${accentColor}60`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {outOfFuel
                  ? <Flame size={12} color={accentColor} strokeWidth={2} />
                  : <Wind size={12} color={accentColor} strokeWidth={2} />
                }
              </div>
            </div>

            <h2 style={{ fontWeight: 900, fontSize: 20, color: '#48545A', marginBottom: 4 }}>
              {outOfFuel ? 'Bensin Habis!' : 'Mobil Mogok!'}
            </h2>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#7A9099' }}>
              {outOfFuel ? 'Tangki bensin kosong di tengah jalan.' : 'Mesin berhenti mendadak.'}
            </p>
          </div>

          {/* ── Body ── */}
          <div style={{ padding: '20px 24px', textAlign: 'center' }}>
            <p style={{ fontWeight: 700, fontSize: 15, color: '#48545A', marginBottom: 8 }}>
              {outOfFuel
                ? 'Jawab soal di SPBU untuk mendapat bensin gratis!'
                : 'Jawabanmu belum tepat — coba lagi, kamu pasti bisa!'}
            </p>
            <p style={{ fontSize: 12, color: '#7A9099', lineHeight: 1.5 }}>
              {outOfFuel
                ? 'Dekati SPBU terdekat, tekan E, dan jawab pertanyaan dengan benar.'
                : 'Soal baru akan muncul. Semua progres dan hadiahmu tetap aman.'}
            </p>

            <SmokeDots />
          </div>

          {/* ── Action ── */}
          <div style={{ padding: '0 24px 24px' }}>
            <button
              onClick={() => { sfx.click(); retryQuiz() }}
              style={{
                width: '100%', padding: '14px 0', borderRadius: 16,
                background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
                color: '#fff', fontWeight: 900, fontSize: 17,
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9,
                boxShadow: '0 4px 16px rgba(232,140,135,0.35)',
                transition: 'transform 0.12s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
            >
              <RefreshCw size={17} strokeWidth={2.5} />
              {outOfFuel ? 'Isi Bensin Sekarang' : 'Coba Lagi'}
            </button>

            <p style={{ fontSize: 11, color: '#9AABAF', textAlign: 'center', marginTop: 10, fontWeight: 600 }}>
              Semua progres tetap tersimpan. Semangat!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
