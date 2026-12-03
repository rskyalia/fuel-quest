import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

export default function HUD() {
  const fuel = useGameStore((s) => s.fuel)
  const maxFuel = useGameStore((s) => s.maxFuel)
  const progress = useGameStore((s) => s.progress)
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)
  const pauseGame = useGameStore((s) => s.pauseGame)
  const prevFuelRef = useRef(fuel)
  const lowFuelRef = useRef<HTMLDivElement>(null)

  const fuelPct = (fuel / maxFuel) * 100
  const isLow = fuelPct <= 20
  const isCritical = fuelPct <= 10

  const activeMission = missions.find((m) => m.active && !m.completed)
  const completedCount = missions.filter((m) => m.completed).length

  useEffect(() => {
    if (fuel < prevFuelRef.current && lowFuelRef.current && isLow) {
      lowFuelRef.current.classList.add('animate-shake')
      setTimeout(() => lowFuelRef.current?.classList.remove('animate-shake'), 500)
    }
    prevFuelRef.current = fuel
  }, [fuel, isLow])

  const fuelColor =
    isCritical ? '#F28D82' : isLow ? '#FFE58A' : '#A8DCC7'

  return (
    <div className="fixed inset-0 pointer-events-none z-30">
      {/* Top-left: Fuel gauge */}
      <div className="absolute top-4 left-4 pointer-events-auto" ref={lowFuelRef}>
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-4 py-3 min-w-[160px]">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xl">{isCritical ? '🚨' : isLow ? '⚠️' : '⛽'}</span>
            <span className="font-black text-sm" style={{ color: '#29333A' }}>
              Bensin
            </span>
            <span className="ml-auto font-bold text-xs" style={{ color: fuelColor === '#A8DCC7' ? '#29333A' : fuelColor }}>
              {Math.round(fuelPct)}%
            </span>
          </div>
          {/* Bar */}
          <div className="h-3 rounded-full overflow-hidden" style={{ background: '#DCE2E1' }}>
            <div
              className="h-full rounded-full fuel-bar-fill"
              style={{ width: `${fuelPct}%`, background: fuelColor, transition: 'width 0.4s ease' }}
            />
          </div>
          {isLow && (
            <p className="text-xs mt-1 font-bold" style={{ color: isCritical ? '#F28D82' : '#E8A020' }}>
              {isCritical ? '🔴 Bensin hampir habis!' : '🟡 Segera isi bensin!'}
            </p>
          )}
        </div>
      </div>

      {/* Top-right: Stats */}
      <div className="absolute top-4 right-4 flex gap-2">
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-3 py-2 flex items-center gap-1.5">
          <span className="text-lg">⭐</span>
          <span className="font-black text-sm" style={{ color: '#29333A' }}>{progress.xp} XP</span>
        </div>
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-3 py-2 flex items-center gap-1.5">
          <span className="text-lg">🪙</span>
          <span className="font-black text-sm" style={{ color: '#29333A' }}>{progress.coins}</span>
        </div>
        <button
          onClick={() => { sfx.click(); pauseGame() }}
          className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-3 py-2 flex items-center gap-1.5 pointer-events-auto transition-all active:scale-95 hover:bg-white"
          style={{ color: '#29333A' }}>
          <span className="text-lg">⏸</span>
        </button>
      </div>

      {/* Bottom-center: Mission info */}
      {activeMission && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-xs w-full px-4">
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">🗺️</span>
              <div className="flex-1 min-w-0">
                <p className="font-black text-xs truncate" style={{ color: '#29333A' }}>
                  {activeMission.title}
                </p>
                <p className="text-xs text-gray-500 truncate">{activeMission.description}</p>
              </div>
            </div>
            {/* Progress dots */}
            <div className="flex gap-1.5 mt-2 justify-center">
              {missions.map((m, i) => (
                <div
                  key={m.id}
                  className="w-2 h-2 rounded-full"
                  style={{
                    background: m.completed
                      ? '#A8DCC7'
                      : m.active
                      ? '#F28D82'
                      : '#DCE2E1',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-right: Controls hint (desktop) */}
      <div className="absolute bottom-4 right-4 hidden md:block">
        <div className="bg-white/70 backdrop-blur-sm rounded-2xl px-3 py-2 text-xs font-bold space-y-0.5"
          style={{ color: '#29333A' }}>
          <p>W/↑ = Maju &nbsp; S/↓ = Mundur</p>
          <p>A/← = Kiri &nbsp; D/→ = Kanan</p>
          <p>E = Interaksi &nbsp; ESC = Pause</p>
        </div>
      </div>

      {/* Approaching station hint */}
      {gameState === 'APPROACHING_STATION' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="animate-bounce-slow bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl px-6 py-4 text-center">
            <p className="text-2xl mb-1">⛽</p>
            <p className="font-black" style={{ color: '#29333A' }}>Tekan E untuk mengisi bensin</p>
          </div>
        </div>
      )}
    </div>
  )
}
