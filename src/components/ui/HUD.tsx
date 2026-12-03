import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

export default function HUD() {
  const fuel        = useGameStore((s) => s.fuel)
  const maxFuel     = useGameStore((s) => s.maxFuel)
  const progress    = useGameStore((s) => s.progress)
  const missions    = useGameStore((s) => s.missions)
  const gameState   = useGameStore((s) => s.gameState)
  const pauseGame   = useGameStore((s) => s.pauseGame)

  const prevFuelRef = useRef(fuel)
  const gaugeRef    = useRef<HTMLDivElement>(null)

  const fuelPct  = Math.max(0, (fuel / maxFuel) * 100)
  const isLow    = fuelPct <= 25
  const isCrit   = fuelPct <= 10

  const activeMission = missions.find((m) => m.active && !m.completed)
  const doneCount     = missions.filter((m) => m.completed).length

  // Shake gauge when fuel drops low
  useEffect(() => {
    if (fuel < prevFuelRef.current && gaugeRef.current && isLow) {
      gaugeRef.current.classList.add('animate-shake')
      setTimeout(() => gaugeRef.current?.classList.remove('animate-shake'), 500)
    }
    prevFuelRef.current = fuel
  }, [fuel, isLow])

  const fuelBarColor = isCrit
    ? '#E88C87'
    : isLow
    ? '#F6D982'
    : '#A8CDBB'

  return (
    <div className="fixed inset-0 pointer-events-none z-30">

      {/* ── Top-left: Fuel gauge ── */}
      <div
        ref={gaugeRef}
        className="absolute top-4 left-4 pointer-events-auto"
      >
        <div
          className="rounded-2xl shadow-lg px-4 py-3"
          style={{
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(221,226,224,0.6)',
            minWidth: 170,
          }}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-lg">{isCrit ? '🚨' : isLow ? '⚠️' : '⛽'}</span>
            <span className="font-black text-sm" style={{ color: '#48545A' }}>Bensin</span>
            <span className="ml-auto font-bold text-xs" style={{ color: fuelBarColor === '#A8CDBB' ? '#48545A' : fuelBarColor }}>
              {Math.round(fuelPct)}%
            </span>
          </div>
          {/* Bar track */}
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: '#E8ECEB' }}>
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${fuelPct}%`, background: fuelBarColor }}
            />
          </div>
          {isLow && (
            <p className="text-xs mt-1 font-bold" style={{ color: isCrit ? '#E88C87' : '#C4932A' }}>
              {isCrit ? '🔴 Hampir kosong!' : '🟡 Segera isi bensin!'}
            </p>
          )}
        </div>
      </div>

      {/* ── Top-right: Stats + Pause ── */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        {/* XP */}
        <div
          className="rounded-2xl shadow-lg px-3 py-2.5 flex items-center gap-1.5"
          style={{
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(221,226,224,0.6)',
          }}
        >
          <span className="text-base">⭐</span>
          <span className="font-black text-sm" style={{ color: '#48545A' }}>{progress.xp}</span>
          <span className="text-xs text-gray-400 font-semibold">XP</span>
        </div>
        {/* Coins */}
        <div
          className="rounded-2xl shadow-lg px-3 py-2.5 flex items-center gap-1.5"
          style={{
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(221,226,224,0.6)',
          }}
        >
          <span className="text-base">🪙</span>
          <span className="font-black text-sm" style={{ color: '#48545A' }}>{progress.coins}</span>
        </div>
        {/* Pause */}
        <button
          onClick={() => { sfx.click(); pauseGame() }}
          className="rounded-2xl shadow-lg px-3 py-2.5 flex items-center gap-1 transition-all active:scale-95 hover:bg-white"
          style={{
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(221,226,224,0.6)',
          }}
        >
          <span className="text-base">⏸</span>
        </button>
      </div>

      {/* ── Bottom-center: Mission card ── */}
      {activeMission && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-xs w-full px-4">
          <div
            className="rounded-2xl shadow-lg px-4 py-3"
            style={{
              background: 'rgba(255,255,255,0.92)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(221,226,224,0.6)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xl">🗺️</span>
              <div className="flex-1 min-w-0">
                <p className="font-black text-xs truncate" style={{ color: '#48545A' }}>
                  {activeMission.title}
                </p>
                <p className="text-xs truncate" style={{ color: '#7A9099' }}>
                  {activeMission.description}
                </p>
              </div>
            </div>
            {/* Mission dots */}
            <div className="flex gap-1.5 mt-2 justify-center">
              {missions.map((m) => (
                <div
                  key={m.id}
                  className="w-2 h-2 rounded-full transition-all"
                  style={{
                    background: m.completed ? '#A8CDBB' : m.active ? '#E88C87' : '#DDE2E0',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom-right: Controls hint (desktop only) ── */}
      <div className="absolute bottom-6 right-4 hidden md:block">
        <div
          className="rounded-2xl px-3 py-2 text-xs font-semibold space-y-0.5"
          style={{
            background: 'rgba(255,255,255,0.75)',
            backdropFilter: 'blur(8px)',
            color: '#7A9099',
            border: '1px solid rgba(221,226,224,0.5)',
          }}
        >
          <p>W/↑ Maju &nbsp;·&nbsp; S/↓ Mundur</p>
          <p>A/← Kiri &nbsp;·&nbsp; D/→ Kanan</p>
          <p>E = Interaksi &nbsp;·&nbsp; ESC = Jeda</p>
        </div>
      </div>

      {/* ── Center: Approaching station hint ── */}
      {gameState === 'APPROACHING_STATION' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className="animate-bounce-slow rounded-2xl shadow-xl px-6 py-4 text-center"
            style={{
              background: 'rgba(255,255,255,0.96)',
              border: '2px solid #F6D982',
            }}
          >
            <p className="text-2xl mb-1">⛽</p>
            <p className="font-black text-sm" style={{ color: '#48545A' }}>
              Tekan E untuk mengisi bensin
            </p>
            <p className="text-xs mt-0.5" style={{ color: '#7A9099' }}>
              Jawab soal dengan benar!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
