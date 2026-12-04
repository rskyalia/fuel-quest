import React, { useEffect, useRef, useState } from 'react'
import {
  Fuel,
  Star,
  CircleDollarSign,
  Pause,
  AlertTriangle,
  AlertCircle,
  Navigation,
  ChevronRight,
  Camera,
  RotateCcw,
  Gauge,
  Zap,
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import { carPositionRef, carSpeedRef } from '../../systems/vehicleState'
import { getDistrictAt } from '../../data/cityLayout'

const chip: React.CSSProperties = {
  background: 'rgba(255,255,255,0.93)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  border: '1px solid rgba(221,226,224,0.65)',
  borderRadius: 14,
  boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
  fontFamily: 'Nunito, sans-serif',
}

export default function HUD() {
  const fuel = useGameStore((s) => s.fuel)
  const maxFuel = useGameStore((s) => s.maxFuel)
  const progress = useGameStore((s) => s.progress)
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)
  const pauseGame = useGameStore((s) => s.pauseGame)
  const settings = useGameStore((s) => s.settings)
  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode)
  const triggerCameraReset = useGameStore((s) => s.triggerCameraReset)
  const notifications = useGameStore((s) => s.notifications)
  const dismissNotification = useGameStore((s) => s.dismissNotification)
  const nitroEnergy = useGameStore((s) => s.nitroEnergy)
  const nitroActive = useGameStore((s) => s.nitroActive)
  const nitroCooldown = useGameStore((s) => s.nitroCooldown)

  const prevFuelRef = useRef(fuel)
  const gaugeRef = useRef<HTMLDivElement>(null)
  const [speedKmh, setSpeedKmh] = useState(0)
  const [districtName, setDistrictName] = useState('Pusat Kota')

  const fuelPct = Math.max(0, (fuel / maxFuel) * 100)
  const isLow = fuelPct <= 25
  const isCrit = fuelPct <= 10
  const activeMission = missions.find((m) => m.active && !m.completed)

  // Poll speed & district lightly at 5Hz (no per-frame React re-render)
  useEffect(() => {
    const id = window.setInterval(() => {
      const kmh = Math.round(Math.abs(carSpeedRef.current) * 3.5)
      setSpeedKmh(kmh)
      const pos = carPositionRef.current
      setDistrictName(getDistrictAt(pos.x, pos.z).name)
    }, 200)
    return () => clearInterval(id)
  }, [])

  // Auto-dismiss HUD notifications
  useEffect(() => {
    if (notifications.length === 0) return
    const timers = notifications.map((n) =>
      window.setTimeout(() => dismissNotification(n.id), 2500)
    )
    return () => timers.forEach((t) => clearTimeout(t))
  }, [notifications, dismissNotification])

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
  const camLabel = settings.cameraMode === 'chase' ? 'Chase' : 'Tinggi'

  return (
    <div className="fixed inset-0 pointer-events-none z-30">
      {/* ── Top-left: Fuel gauge + Speed + District ── */}
      <div ref={gaugeRef} className="absolute top-3 left-3 md:top-4 md:left-4 pointer-events-auto flex flex-col gap-1.5">
        <div style={{ ...chip, padding: '9px 13px', minWidth: 164 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <FuelStatusIcon size={15} color={fuelBarColor} strokeWidth={2.5} />
            <span style={{ fontWeight: 900, fontSize: 12, color: '#48545A' }}>Bensin</span>
            <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 12, color: fuelBarColor }}>
              {Math.round(fuelPct)}%
            </span>
          </div>

          <div style={{ height: 7, borderRadius: 6, background: '#E8ECEB', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${fuelPct}%`,
                background: fuelBarColor,
                borderRadius: 6,
                transition: 'width 0.4s ease, background 0.4s ease',
              }}
            />
          </div>

          {isLow && (
            <p style={{ fontSize: 10, fontWeight: 800, color: isCrit ? '#CF6B66' : '#C4932A', marginTop: 4 }}>
              {isCrit ? 'Bensin hampir kosong!' : 'Segera isi bensin!'}
            </p>
          )}

          {/* Nitro Bar */}
          <div style={{ marginTop: 7, borderTop: '1px solid rgba(221,226,224,0.5)', paddingTop: 7 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <Zap
                size={12}
                color={nitroActive ? '#F6D982' : '#85B8D1'}
                strokeWidth={2.5}
                fill={nitroActive ? '#F6D982' : 'none'}
              />
              <span style={{ fontWeight: 900, fontSize: 10, color: '#48545A' }}>Nitro</span>
              <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 10, color: nitroActive ? '#E8B840' : '#7A9099' }}>
                {nitroCooldown > 0 ? `Cooldown ${Math.ceil(nitroCooldown)}s` : nitroActive ? 'AKTIF!' : `${Math.round(nitroEnergy)}%`}
              </span>
            </div>
            <div style={{ height: 5, borderRadius: 4, background: '#E8ECEB', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: nitroCooldown > 0 ? `${((8 - nitroCooldown) / 8) * 100}%` : `${nitroEnergy}%`,
                  background: nitroActive
                    ? 'linear-gradient(90deg, #F6D982, #E8B840)'
                    : nitroCooldown > 0
                    ? '#DDE2E0'
                    : 'linear-gradient(90deg, #85B8D1, #5A9ABF)',
                  borderRadius: 4,
                  transition: 'width 0.2s ease',
                  boxShadow: nitroActive ? '0 0 6px rgba(246,217,130,0.6)' : 'none',
                }}
              />
            </div>
            {nitroEnergy < 30 && nitroCooldown <= 0 && !nitroActive && (
              <p style={{ fontSize: 9, fontWeight: 800, color: '#7A9099', marginTop: 3 }}>
                Jawab soal untuk isi nitro!
              </p>
            )}
          </div>
        </div>

        {/* Speed & District chip */}
        <div
          style={{
            ...chip,
            padding: '5px 10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 11,
            fontWeight: 800,
            color: '#48545A',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Gauge size={13} color="#85B8D1" />
            {speedKmh} km/j
          </span>
          <span style={{ width: 1, height: 11, background: '#DDE2E0' }} />
          <span style={{ color: '#5D9E81' }}>{districtName}</span>
        </div>
      </div>

      {/* ── Top-right: XP · Coins · Camera · Reset · Pause ── */}
      <div className="absolute top-3 right-3 md:top-4 md:right-4 flex items-center gap-1.5 md:gap-2 pointer-events-auto">
        <div style={{ ...chip, padding: '7px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Star size={13} color="#F6D982" strokeWidth={0} fill="#F6D982" />
          <span style={{ fontWeight: 900, fontSize: 12, color: '#48545A' }}>{progress.xp}</span>
          <span style={{ fontSize: 9, color: '#9AABAF', fontWeight: 700 }}>XP</span>
        </div>

        <div style={{ ...chip, padding: '7px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
          <CircleDollarSign size={13} color="#A8CDBB" strokeWidth={2.2} />
          <span style={{ fontWeight: 900, fontSize: 12, color: '#48545A' }}>{progress.coins}</span>
        </div>

        <button
          onClick={() => {
            sfx.cameraSwitch()
            cycleCameraMode()
          }}
          title="Ganti Mode Kamera (C)"
          style={{
            ...chip,
            padding: '7px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
          }}
        >
          <Camera size={14} color="#85B8D1" strokeWidth={2.2} />
          <span className="hidden sm:inline" style={{ fontSize: 10, color: '#48545A', fontWeight: 800 }}>
            {camLabel}
          </span>
        </button>

        <button
          onClick={() => {
            sfx.click()
            triggerCameraReset()
          }}
          title="Reset Kamera ke Belakang Mobil"
          aria-label="Reset Kamera"
          style={{
            ...chip,
            padding: '7px 9px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={13} color="#7A9099" strokeWidth={2.2} />
        </button>

        <button
          onClick={() => {
            sfx.click()
            pauseGame()
          }}
          aria-label="Jeda Game"
          style={{
            ...chip,
            padding: '7px 10px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          <Pause size={14} color="#48545A" strokeWidth={2.2} />
        </button>
      </div>

      {/* ── Top-center notification feed (collectibles & obstacle alerts) ── */}
      {notifications.length > 0 && (
        <div className="fixed top-24 md:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none z-40">
          {notifications.map((n) => {
            const bg =
              n.tone === 'reward'
                ? 'rgba(244,250,247,0.96)'
                : n.tone === 'warning'
                  ? 'rgba(253,245,243,0.96)'
                  : 'rgba(255,255,255,0.96)'
            const border =
              n.tone === 'reward'
                ? '#A8CDBB'
                : n.tone === 'warning'
                  ? '#E88C87'
                  : '#85B8D1'
            return (
              <div
                key={n.id}
                className="animate-fadeIn"
                style={{
                  background: bg,
                  border: `1.5px solid ${border}`,
                  borderRadius: 999,
                  padding: '6px 14px',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 900,
                  fontSize: 12,
                  color: '#48545A',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.10)',
                  whiteSpace: 'nowrap',
                }}
              >
                {n.text}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Active mission card (top-left below fuel on mobile, bottom-center on desktop) ── */}
      {activeMission && (
        <div className="absolute top-[116px] left-3 w-[56vw] max-w-[235px] md:top-auto md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-xs md:px-4">
          <div style={{ ...chip, padding: '9px 12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  background: 'rgba(232,140,135,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Navigation size={14} color="#E88C87" strokeWidth={2.2} />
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

            <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 7 }}>
              {missions.map((m) => (
                <div
                  key={m.id}
                  style={{
                    width: m.active && !m.completed ? 16 : 7,
                    height: 6,
                    borderRadius: 4,
                    background: m.completed ? '#A8CDBB' : m.active ? '#E88C87' : '#DDE2E0',
                    transition: 'width 0.3s ease, background 0.3s ease',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom-left: Keyboard reference (desktop only, clear of minimap) ── */}
      <div className="absolute bottom-4 left-4 hidden md:block">
        <div
          style={{
            background: 'rgba(255,255,255,0.86)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(221,226,224,0.65)',
            borderRadius: 12,
            padding: '8px 11px',
            fontFamily: 'Nunito, sans-serif',
          }}
        >
          {[
            ['W / ↑', 'Gas Maju'],
            ['S / ↓', 'Rem / Mundur'],
            ['A / D', 'Belok Kiri / Kanan'],
            ['Shift', 'Nitro Boost'],
            ['C', 'Ganti Kamera'],
            ['E', 'Isi Bensin'],
            ['ESC', 'Jeda'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 9,
                  color: '#48545A',
                  background: '#E8ECEB',
                  borderRadius: 4,
                  padding: '2px 6px',
                  minWidth: 44,
                  textAlign: 'center',
                }}
              >
                {k}
              </span>
              <span style={{ fontSize: 9.5, color: '#6E828A', fontWeight: 700 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Center: SPBU prompt ── */}
      {gameState === 'APPROACHING_STATION' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className="animate-bounce-slow"
            style={{
              background: 'rgba(255,255,255,0.97)',
              border: '2px solid #F6D982',
              borderRadius: 18,
              padding: '15px 24px',
              textAlign: 'center',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
              fontFamily: 'Nunito, sans-serif',
            }}
          >
            <Fuel size={24} color="#E8B840" strokeWidth={2} style={{ display: 'block', margin: '0 auto 6px' }} />
            <p style={{ fontWeight: 900, fontSize: 13, color: '#48545A' }}>
              Tekan E untuk mengisi bensin
            </p>
            <p style={{ fontSize: 10, color: '#7A9099', marginTop: 2 }}>
              Jawab soal dengan benar untuk +30 Bensin!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
