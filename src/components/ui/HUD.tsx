import React, { useEffect, useRef } from 'react'
import { Fuel, Star, Coins, Pause, AlertTriangle, AlertCircle, Map, ChevronRight } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

// Reusable glass chip
const chip: React.CSSProperties = {
  background: 'rgba(255,255,255,0.93)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  border: '1px solid rgba(221,226,224,0.55)',
  borderRadius: 14,
  boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
}

export default function HUD() {
  const fuel      = useGameStore((s) => s.fuel)
  const maxFuel   = useGameStore((s) => s.maxFuel)
  const progress  = useGameStore((s) => s.progress)
  const missions  = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)
  const pauseGame = useGameStore((s) => s.pauseGame)
  const settings  = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const prevFuelRef = useRef(fuel)
  const gaugeRef    = useRef<HTMLDivElement>(null)

  const fuelPct = Math.max(0, (fuel / maxFuel) * 100)
  const isLow   = fuelPct <= 25
  const isCrit  = fuelPct <= 10

  const activeMission = missions.find((m) => m.active && !m.completed)
  const doneCount     = missions.filter((m) => m.completed).length

  useEffect(() => {
    if (fuel < prevFuelRef.current && gaugeRef.current && isLow) {
      gaugeRef.current.classList.add('animate-shake')
      setTimeout(() => gaugeRef.current?.classList.remove('animate-shake'), 500)
    }
    prevFuelRef.current = fuel
  }, [fuel, isLow])

  const fuelColor = isCrit ? '#E88C87' : isLow ? '#F6D982' : '#A8CDBB'
  const FuelIcon  = isCrit ? AlertCircle : isLow ? AlertTriangle : Fuel

  return (
    <div className="fixed inset-0 pointer-events-none z-30">

      {/* ── Top-left: Fuel gauge ── */}
      <div ref={gaugeRef} className="absolute top-4 left-4 pointer-events-auto">
        <div style={{ ...chip, padding: '10px 14px', minWidth: 180 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 7 }}>
            <FuelIcon size={15} color={fuelColor} strokeWidth={2.5} />
            <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>
              Bensin
            </span>
            <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 12, color: fuelColor }}>
              {Math.round(fuelPct)}%
            </span>
          </div>
          {/* Bar track */}
          <div style={{ height: 8, borderRadius: 6, background: '#E8ECEB', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${fuelPct}%`,
                background: fuelColor,
                borderRadius: 6,
                transition: 'width 0.5s ease, background 0.5s ease',
              }}
            />
          </div>
          {isLow && (
            <p style={{ fontSize: 10, fontWeight: 700, color: isCrit ? '#E88C87' : '#C4932A', marginTop: 4, fontFamily: 'Nunito, sans-serif' }}>
              {isCrit ? 'Bensin hampir kosong!' : 'Segera isi bensin!'}
            </p>
          )}
        </div>
      </div>

      {/* ── Top-right: Stats + Camera + Pause ── */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        {/* XP */}
        <div style={{ ...chip, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Star size={14} color="#F6D982" strokeWidth={2.5} fill="#F6D982" />
          <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>
            {progress.xp}
          </span>
          <span style={{ fontSize: 10, color: '#7A9099', fontWeight: 700 }}>XP</span>
        </div>
        {/* Coins */}
        <div style={{ ...chip, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Coins size={14} color="#A8CDBB" strokeWidth={2.5} />
          <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>
            {progress.coins}
          </span>
        </div>
        {/* Camera FOV quick toggle */}
        <button
          onClick={() => {
            const cur = settings.cameraFov
            const next = cur <= 4 ? 7 : cur <= 7 ? 11 : 4
            updateSettings({ cameraFov: next })
          }}
          title={`Jarak Pandang: ${settings.cameraFov <= 4 ? 'Sempit' : settings.cameraFov <= 7 ? 'Normal' : 'Lebar'}`}
          style={{ ...chip, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', transition: 'all 0.15s ease' }}
        >
          <Map size={14} color="#85B8D1" strokeWidth={2.5} />
          <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 10, color: '#7A9099' }}>
            {settings.cameraFov <= 4 ? 'Sempit' : settings.cameraFov <= 7 ? 'Normal' : 'Lebar'}
          </span>
        </button>
        {/* Pause */}
        <button
          onClick={() => { sfx.click(); pauseGame() }}
          style={{ ...chip, padding: '8px 12px', display: 'flex', alignItems: 'center', cursor: 'pointer', transition: 'all 0.15s ease' }}
        >
          <Pause size={15} color="#48545A" strokeWidth={2.5} />
        </button>
      </div>

      {/* ── Bottom-center: Mission card ── */}
      {activeMission && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-xs w-full px-4">
          <div style={{ ...chip, padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: '#E88C8720', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ChevronRight size={15} color="#E88C87" strokeWidth={2.5} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 11, color: '#48545A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeMission.title}
                </p>
                <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeMission.description}
                </p>
              </div>
            </div>
            {/* Progress dots */}
            <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 7 }}>
              {missions.map((m) => (
                <div
                  key={m.id}
                  style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: m.completed ? '#A8CDBB' : m.active ? '#E88C87' : '#DDE2E0',
                    transition: 'background 0.3s',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom-right: Controls hint ── */}
      <div className="absolute bottom-6 right-4 hidden md:block">
        <div style={{
          background: 'rgba(255,255,255,0.78)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(221,226,224,0.5)',
          borderRadius: 10,
          padding: '6px 10px',
        }}>
          {[
            ['W/↑', 'Maju'], ['S/↓', 'Mundur'],
            ['A/← D/→', 'Belok'], ['E', 'Interaksi'],
            ['ESC', 'Jeda'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 2 }}>
              <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 9, color: '#48545A', background: '#DDE2E0', borderRadius: 4, padding: '1px 5px', minWidth: 36, textAlign: 'center' }}>{k}</span>
              <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 9, color: '#7A9099', fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Center: Approaching station hint ── */}
      {gameState === 'APPROACHING_STATION' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="animate-bounce-slow" style={{
            background: 'rgba(255,255,255,0.97)',
            border: '2px solid #F6D982',
            borderRadius: 16,
            padding: '14px 22px',
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          }}>
            <Fuel size={22} color="#F6D982" strokeWidth={2} style={{ display: 'block', margin: '0 auto 6px' }} />
            <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>
              Tekan E untuk mengisi bensin
            </p>
            <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099', marginTop: 2 }}>
              Jawab soal dengan benar!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
