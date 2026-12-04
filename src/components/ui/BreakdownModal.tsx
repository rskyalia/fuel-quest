import React, { useEffect, useRef } from 'react'
import { Car, Fuel, Wind, RefreshCw, Flame, AlertOctagon } from 'lucide-react'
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

function SmokeDots() {
  return (
    <div style={{ display: 'flex', gap: 5, justifyContent: 'center', margin: '12px 0', opacity: 0.4 }}>
      {[0, 0.4, 0.8].map((delay) => (
        <div
          key={delay}
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: '#9AABAF',
            animation: `smoke 2s ease-out ${delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

export default function BreakdownModal() {
  const gameState = useGameStore((s) => s.gameState)
  const breakdownReason = useGameStore((s) => s.breakdownReason)
  const retryQuiz = useGameStore((s) => s.retryQuiz)
  const startGame = useGameStore((s) => s.startGame)
  const fuel = useGameStore((s) => s.fuel)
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
  const isCollision = breakdownReason === 'collision'
  const isWrongAnswer = breakdownReason === 'wrong_answer'

  const accentColor = outOfFuel ? '#F6D982' : '#E88C87'
  const accentBg = outOfFuel
    ? 'linear-gradient(135deg, rgba(246,217,130,0.22), rgba(246,217,130,0.06))'
    : 'linear-gradient(135deg, rgba(232,140,135,0.24), rgba(232,140,135,0.06))'
  const HeaderIcon = outOfFuel ? Fuel : isCollision ? AlertOctagon : Car

  const title = outOfFuel
    ? 'Bensin Habis!'
    : isCollision
      ? 'Tabrakan!'
      : 'Mobil Mogok!'

  const subtitle = outOfFuel
    ? 'Tangki bensin kosong di tengah jalan.'
    : isCollision
      ? 'Mobilmu menabrak kendaraan lain — bensin berkurang 10%!'
      : 'Mesin berhenti mendadak.'

  const headline = outOfFuel
    ? 'Jawab soal di SPBU untuk mendapat bensin gratis!'
    : isCollision
      ? `Bensinmu sekarang: ${Math.floor(fuel)}%. Ayo berkendara lebih hati-hati!`
      : 'Dua kali jawaban salah — coba lagi dari checkpoint!'

  const detail = outOfFuel
    ? 'Dekati SPBU terdekat, tekan E, dan jawab pertanyaan dengan benar.'
    : isCollision
      ? 'Tekan "Lanjutkan" untuk melanjutkan perjalanan. Isi bensin di SPBU jika perlu!'
      : 'Tekan "Coba Lagi" untuk memulai perjalanan baru dari awal.'

  const buttonLabel = outOfFuel
    ? 'Isi Bensin Sekarang'
    : isCollision
      ? 'Lanjutkan'
      : 'Coba Lagi'

  const handleAction = () => {
    sfx.click()
    if (isCollision) {
      // Continue playing after collision
      useGameStore.getState().setGameState('PLAYING')
    } else if (isWrongAnswer) {
      // Restart game after wrong answer
      sfx.engineStart()
      startGame()
    } else {
      // Out of fuel: retry quiz
      retryQuiz()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(72,84,90,0.35)', backdropFilter: 'blur(3px)', pointerEvents: 'none' }}
    >
      <div className="animate-scaleIn w-full max-w-xs sm:max-w-sm" ref={shakeRef} style={{ pointerEvents: 'auto' }}>
        <div style={panelStyle}>
          {/* Header */}
          <div
            style={{
              padding: '18px 20px 14px',
              textAlign: 'center',
              background: accentBg,
              borderBottom: `1px solid ${accentColor}40`,
            }}
          >
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 8 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: `${accentColor}22`,
                  border: `2px solid ${accentColor}50`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <HeaderIcon size={28} color={accentColor} strokeWidth={1.6} />
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: -3,
                  right: -3,
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  background: '#fff',
                  border: `1.5px solid ${accentColor}60`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {outOfFuel ? (
                  <Flame size={10} color={accentColor} strokeWidth={2} />
                ) : (
                  <Wind size={10} color={accentColor} strokeWidth={2} />
                )}
              </div>
            </div>

            <h2 style={{ fontWeight: 900, fontSize: 18, color: '#48545A', marginBottom: 2 }}>
              {title}
            </h2>
            <p style={{ fontSize: 11, fontWeight: 600, color: '#7A9099' }}>
              {subtitle}
            </p>
          </div>

          {/* Body */}
          <div style={{ padding: '14px 20px', textAlign: 'center' }}>
            <p style={{ fontWeight: 700, fontSize: 13, color: '#48545A', marginBottom: 6 }}>
              {headline}
            </p>
            <p style={{ fontSize: 11, color: '#7A9099', lineHeight: 1.4 }}>
              {detail}
            </p>
          </div>

          {/* Action */}
          <div style={{ padding: '0 20px 18px' }}>
            <button
              onClick={handleAction}
              style={{
                width: '100%',
                padding: '11px 0',
                borderRadius: 14,
                background: isCollision 
                  ? 'linear-gradient(135deg, #A8CDBB, #7BB89E)'
                  : 'linear-gradient(135deg, #E88C87, #CF6B66)',
                color: '#fff',
                fontWeight: 900,
                fontSize: 15,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: isCollision
                  ? '0 4px 14px rgba(168,205,187,0.35)'
                  : '0 4px 14px rgba(232,140,135,0.35)',
                transition: 'transform 0.12s ease',
              }}
            >
              <RefreshCw size={15} strokeWidth={2.5} />
              {buttonLabel}
            </button>

            <p style={{ fontSize: 10, color: '#9AABAF', textAlign: 'center', marginTop: 8, fontWeight: 600 }}>
              {isCollision
                ? 'Perhatikan kendaraan lain di persimpangan!'
                : isWrongAnswer
                  ? 'Semua progres tetap tersimpan. Semangat!'
                  : 'Semua progres tetap tersimpan. Semangat!'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
