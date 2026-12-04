import React, { useEffect, useRef } from 'react'
import {
  Fuel, Star, CircleDollarSign, Pause,
  AlertTriangle, AlertCircle,
  Navigation, ChevronRight,
  ZoomIn, ZoomOut, Maximize2,
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

const chip: React.CSSProperties = {
  background: 'rgba(255,255,255,0.93)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  border: '1px solid rgba(221,226,224,0.55)',
  borderRadius: 14,
  boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
  fontFamily: 'Nunito, sans-serif',
}

// 3 zoom levels cycling: Close → Normal → Far
const ZOOM_STEPS = [12, 18, 26]
const ZOOM_LABELS = ['Dekat', 'Normal', 'Jauh']
const ZOOM_ICONS  = [ZoomIn, Maximize2, ZoomOut]

export default function HUD() {
  const fuel           = useGameStore((s) => s.fuel)
  const maxFuel        = useGameStore((s) => s.maxFuel)
  const progress       = useGameStore((s) => s.progress)
  const missions       = useGameStore((s) => s.missions)
  const gameState      = useGameStore((s) => s.gameState)
  const pauseGame      = useGameStore((s) => s.pauseGame)
  const settings       = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const prevFuelRef = useRef(fuel)
  const gaugeRef    = useRef<HTMLDivElement>(null)

  const fuelPct = Math.max(0, (fuel / maxFuel) * 100)
  const isLow   = fuelPct <= 25
  const isCrit  = fuelPct <= 10

  const activeMission = missions.find((m) => m.active && !m.completed)

  // Shake gauge when fuel drops low
  useEffect(() => {
    if (fuel < prevFuelRef.current && gaugeRef.current && isLow) {
      gaugeRef.current.classList.add('animate-shake')
      setTimeout(() => gaugeRef.current?.classList.remove('animate-shake'), 500)
    }
    prevFuelRef.current = fuel
  }, [fuel, isLow])

  const fuelBarColor = isCrit ? '#E88C87' : isLow ? '#F6D982' : '#A8CDBB'
  const FuelStatusIcon = isCrit ? AlertCircle : isLow ? AlertTriangle : Fuel

  const curFov   = settings.cameraFov
  const zoomIdx  = curFov <= 14 ? 0 : curFov <= 21 ? 1 : 2
  const ZoomIcon = ZOOM_ICONS[zoomIdx]

  const cycleZoom = () => {
    const nextIdx = (zoomIdx + 1) % ZOOM_STEPS.length
    updateSettings({ cameraFov: ZOOM_STEPS[nextIdx] })
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-30">

      {/* ── Top-left: Fuel gauge ── */}
      <div ref={gaugeRef} className="absolute top-4 left-4 pointer-events-auto">
        <div style={{ ...chip, padding: '10px 14px', minWidth: 182 }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 7 }}>
            <FuelStatusIcon
              size={15}
              color={fuelBarColor}
              strokeWidth={2.5}
            />
            <span style={{ fontWeight: 900, fontSize: 13, color: '#48545A' }}>
              Bensin
            </span>
            <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 12, color: fuelBarColor }}>
              {Math.round(fuelPct)}%
            </span>
          </div>

          {/* Bar track */}
          <div style={{ height: 7, borderRadius: 6, background: '#E8ECEB', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${fuelPct}%`,
              background: fuelBarColor,
              borderRadius: 6,
              transition: 'width 0.5s ease, background 0.5s ease',
            }} />
          </div>

          {/* Warning text */}
          {isLow && (
            <p style={{ fontSize: 10, fontWeight: 700, color: isCrit ? '#E88C87' : '#C4932A', marginTop: 5 }}>
              {isCrit ? 'Bensin hampir kosong!' : 'Segera isi bensin!'}
            </p>
          )}
        </div>
      </div>

      {/* ── Top-right: XP · Coins · Zoom · Pause ── */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">

        {/* XP chip */}
        <div style={{ ...chip, padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Star size={13} color="#F6D982" strokeWidth={0} fill="#F6D982" />
          <span style={{ fontWeight: 900, fontSize: 13, color: '#48545A' }}>{progress.xp}</span>
          <span style={{ fontSize: 9, color: '#9AABAF', fontWeight: 700, letterSpacing: '0.05em' }}>XP</span>
        </div>

        {/* Coins chip */}
        <div style={{ ...chip, padding: '8px 11px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <CircleDollarSign size={13} color="#A8CDBB" strokeWidth={2} />
          <span style={{ fontWeight: 900, fontSize: 13, color: '#48545A' }}>{progress.coins}</span>
        </div>

        {/* Camera zoom toggle */}
        <button
          onClick={cycleZoom}
          title={`Kamera: ${ZOOM_LABELS[zoomIdx]} — klik untuk ubah`}
          style={{
            ...chip,
            padding: '8px 11px',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
            transition: 'transform 0.12s ease',
          }}
          onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.93)' }}
          onMouseUp={(e)   => { e.currentTarget.style.transform = '' }}
          onMouseLeave={(e)=> { e.currentTarget.style.transform = '' }}
        >
          <ZoomIcon size={14} color="#85B8D1" strokeWidth={2} />
          <span style={{ fontSize: 10, color: '#7A9099', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {ZOOM_LABELS[zoomIdx]}
          </span>
        </button>

        {/* Pause */}
        <button
          onClick={() => { sfx.click(); pauseGame() }}
          style={{
            ...chip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'transform 0.12s ease',
          }}
          onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.93)' }}
          onMouseUp={(e)   => { e.currentTarget.style.transform = '' }}
          onMouseLeave={(e)=> { e.currentTarget.style.transform = '' }}
        >
          <Pause size={14} color="#48545A" strokeWidth={2.2} />
        </button>
      </div>

      {/* ── Bottom-center: Active mission card ── */}
      {activeMission && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-xs px-4">
          <div style={{ ...chip, padding: '10px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Nav icon */}
              <div style={{
                width: 30, height: 30, borderRadius: 9,
                background: 'rgba(232,140,135,0.12)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Navigation size={15} color="#E88C87" strokeWidth={2.2} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 900, fontSize: 11, color: '#48545A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeMission.title}
                </p>
                <p style={{ fontSize: 10, color: '#7A9099', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>
                  {activeMission.description}
                </p>
              </div>
              <ChevronRight size={13} color="#DDE2E0" strokeWidth={2.5} style={{ flexShrink: 0 }} />
            </div>

            {/* Progress dots */}
            <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 8 }}>
              {missions.map((m) => (
                <div key={m.id} style={{
                  width: m.active && !m.completed ? 16 : 7,
                  height: 7,
                  borderRadius: 4,
                  background: m.completed ? '#A8CDBB' : m.active ? '#E88C87' : '#DDE2E0',
                  transition: 'width 0.3s ease, background 0.3s ease',
                }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom-right: Keyboard reference (desktop only) ── */}
      <div className="absolute bottom-6 right-4 hidden md:block">
        <div style={{
          background: 'rgba(255,255,255,0.80)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(221,226,224,0.5)',
          borderRadius: 10,
          padding: '7px 10px',
          fontFamily: 'Nunito, sans-serif',
        }}>
          {[
            ['W / ↑', 'Maju'],
            ['S / ↓', 'Mundur'],
            ['A / ←  D / →', 'Belok'],
            ['E', 'Interaksi'],
            ['ESC', 'Jeda'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
              <span style={{
                fontWeight: 800, fontSize: 9, color: '#48545A',
                background: '#E8ECEB', borderRadius: 4,
                padding: '2px 6px', minWidth: 42, textAlign: 'center',
              }}>
                {k}
              </span>
              <span style={{ fontSize: 9, color: '#7A9099', fontWeight: 600 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Center: SPBU prompt ── */}
      {gameState === 'APPROACHING_STATION' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="animate-bounce-slow" style={{
            background: 'rgba(255,255,255,0.97)',
            border: '2px solid #F6D982',
            borderRadius: 18,
            padding: '16px 26px',
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
            fontFamily: 'Nunito, sans-serif',
          }}>
            <Fuel
              size={24}
              color="#F6D982"
              strokeWidth={1.8}
              style={{ display: 'block', margin: '0 auto 8px' }}
            />
            <p style={{ fontWeight: 900, fontSize: 13, color: '#48545A' }}>
              Tekan E untuk mengisi bensin
            </p>
            <p style={{ fontSize: 10, color: '#7A9099', marginTop: 3 }}>
              Jawab soal dengan benar!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
