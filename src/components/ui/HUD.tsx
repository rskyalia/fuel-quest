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
import { DESTINATIONS } from '../../data/missions'

const chip: React.CSSProperties = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(248,250,252,0.95))',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '1px solid rgba(226,232,240,0.8)',
  borderRadius: 16,
  boxShadow: '0 4px 20px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.05)',
  fontFamily: 'Nunito, sans-serif',
}

const compactChip: React.CSSProperties = {
  background: 'rgba(255,255,255,0.92)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  border: '1px solid rgba(226,232,240,0.7)',
  borderRadius: 12,
  boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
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
  const [distanceToTarget, setDistanceToTarget] = useState<number | null>(null)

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

      // Calculate distance to active mission target
      const activeMission = missions.find((m) => m.active && !m.completed)
      if (activeMission) {
        const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
        if (dest) {
          const dx = dest.position.x - pos.x
          const dz = dest.position.z - pos.z
          const dist = Math.sqrt(dx * dx + dz * dz)
          setDistanceToTarget(Math.round(dist))
        } else {
          setDistanceToTarget(null)
        }
      } else {
        setDistanceToTarget(null)
      }
    }, 200)
    return () => clearInterval(id)
  }, [missions])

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
      <div ref={gaugeRef} className="absolute top-3 left-3 md:top-5 md:left-5 pointer-events-auto flex flex-col gap-2">
        {/* Main Status Card */}
        <div style={{ ...chip, padding: '12px 16px', minWidth: 200 }}>
          {/* Fuel Section */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 7 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: isCrit
                    ? 'linear-gradient(135deg, rgba(232,140,135,0.2), rgba(232,140,135,0.1))'
                    : isLow
                    ? 'linear-gradient(135deg, rgba(246,217,130,0.2), rgba(246,217,130,0.1))'
                    : 'linear-gradient(135deg, rgba(168,205,187,0.2), rgba(168,205,187,0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <FuelStatusIcon size={16} color={fuelBarColor} strokeWidth={2.5} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontWeight: 900, fontSize: 13, color: '#334155' }}>Bensin</span>
                  <span style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700 }}>
                    {fuel.toFixed(0)}/{maxFuel}L
                  </span>
                </div>
                <span style={{ fontWeight: 900, fontSize: 18, color: fuelBarColor, lineHeight: 1 }}>
                  {Math.round(fuelPct)}%
                </span>
              </div>
            </div>

            <div
              style={{
                height: 8,
                borderRadius: 8,
                background: 'linear-gradient(90deg, #F1F5F9, #E2E8F0)',
                overflow: 'hidden',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.08)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${fuelPct}%`,
                  background: isCrit
                    ? 'linear-gradient(90deg, #E88C87, #CF6B66)'
                    : isLow
                    ? 'linear-gradient(90deg, #F6D982, #E8B840)'
                    : 'linear-gradient(90deg, #A8CDBB, #7CB89F)',
                  borderRadius: 8,
                  transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1), background 0.4s ease',
                  boxShadow: fuelPct > 10 ? `0 0 12px ${fuelBarColor}40` : 'none',
                }}
              />
            </div>

            {isLow && (
              <p
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: isCrit ? '#CF6B66' : '#C4932A',
                  marginTop: 5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: 'currentColor',
                    animation: 'pulse 1.5s ease-in-out infinite',
                  }}
                />
                {isCrit ? 'Bensin hampir kosong!' : 'Segera isi bensin!'}
              </p>
            )}
          </div>

          {/* Nitro Section */}
          <div
            style={{
              borderTop: '1px solid rgba(226,232,240,0.6)',
              paddingTop: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  background: nitroActive
                    ? 'linear-gradient(135deg, rgba(246,217,130,0.3), rgba(246,217,130,0.15))'
                    : 'linear-gradient(135deg, rgba(133,184,209,0.2), rgba(133,184,209,0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Zap
                  size={14}
                  color={nitroActive ? '#E8B840' : '#5A9ABF'}
                  strokeWidth={2.5}
                  fill={nitroActive ? '#E8B840' : 'none'}
                />
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 900, fontSize: 11, color: '#334155' }}>Nitro Boost</span>
              </div>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 11,
                  color: nitroActive ? '#E8B840' : nitroCooldown > 0 ? '#94A3B8' : '#5A9ABF',
                }}
              >
                {nitroCooldown > 0 ? `${Math.ceil(nitroCooldown)}s` : nitroActive ? 'AKTIF!' : `${Math.round(nitroEnergy)}%`}
              </span>
            </div>

            <div
              style={{
                height: 6,
                borderRadius: 6,
                background: 'linear-gradient(90deg, #F1F5F9, #E2E8F0)',
                overflow: 'hidden',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.06)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: nitroCooldown > 0 ? `${((8 - nitroCooldown) / 8) * 100}%` : `${nitroEnergy}%`,
                  background: nitroActive
                    ? 'linear-gradient(90deg, #F6D982, #E8B840, #F6D982)'
                    : nitroCooldown > 0
                    ? 'linear-gradient(90deg, #CBD5E1, #94A3B8)'
                    : 'linear-gradient(90deg, #85B8D1, #5A9ABF)',
                  borderRadius: 6,
                  transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: nitroActive ? '0 0 10px rgba(246,217,130,0.7)' : 'none',
                  backgroundSize: nitroActive ? '200% 100%' : '100% 100%',
                  animation: nitroActive ? 'shimmer 1s linear infinite' : 'none',
                }}
              />
            </div>

            {nitroEnergy < 30 && nitroCooldown <= 0 && !nitroActive && (
              <p
                style={{
                  fontSize: 9,
                  fontWeight: 800,
                  color: '#64748B',
                  marginTop: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                💡 Jawab soal untuk isi nitro
              </p>
            )}
          </div>
        </div>

        {/* Speed & District chip */}
        <div
          style={{
            ...compactChip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 8,
                background: 'linear-gradient(135deg, rgba(133,184,209,0.2), rgba(133,184,209,0.1))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Gauge size={13} color="#5A9ABF" strokeWidth={2.5} />
            </div>
            <span style={{ fontWeight: 900, fontSize: 13, color: '#334155' }}>{speedKmh}</span>
            <span style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700 }}>km/j</span>
          </div>
          <div style={{ width: 1, height: 14, background: 'linear-gradient(180deg, transparent, #E2E8F0, transparent)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ color: '#5D9E81', fontWeight: 800, fontSize: 11 }}>{districtName}</span>
          </div>
        </div>
      </div>

      {/* ── Top-right: XP · Coins · Camera · Reset · Pause ── */}
      <div className="absolute top-3 right-3 md:top-5 md:right-5 flex items-center gap-2 pointer-events-auto">
        {/* XP Chip */}
        <div
          style={{
            ...compactChip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 8,
              background: 'linear-gradient(135deg, rgba(246,217,130,0.25), rgba(246,217,130,0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Star size={12} color="#E8B840" strokeWidth={0} fill="#E8B840" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
            <span style={{ fontWeight: 900, fontSize: 13, color: '#334155' }}>{progress.xp}</span>
            <span style={{ fontSize: 9, color: '#94A3B8', fontWeight: 700 }}>XP</span>
          </div>
        </div>

        {/* Coins Chip */}
        <div
          style={{
            ...compactChip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 8,
              background: 'linear-gradient(135deg, rgba(168,205,187,0.25), rgba(168,205,187,0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CircleDollarSign size={13} color="#7CB89F" strokeWidth={2.2} />
          </div>
          <span style={{ fontWeight: 900, fontSize: 13, color: '#334155' }}>{progress.coins}</span>
        </div>

        {/* Camera Mode Button */}
        <button
          onClick={() => {
            sfx.cameraSwitch()
            cycleCameraMode()
          }}
          title="Ganti Mode Kamera (C)"
          style={{
            ...compactChip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.05)'
            e.currentTarget.style.borderColor = '#85B8D1'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)'
            e.currentTarget.style.borderColor = 'rgba(226,232,240,0.7)'
          }}
        >
          <Camera size={14} color="#5A9ABF" strokeWidth={2.2} />
          <span className="hidden sm:inline" style={{ fontSize: 10, color: '#334155', fontWeight: 800 }}>
            {camLabel}
          </span>
        </button>

        {/* Camera Reset Button */}
        <button
          onClick={() => {
            sfx.click()
            triggerCameraReset()
          }}
          title="Reset Kamera ke Belakang Mobil"
          aria-label="Reset Kamera"
          style={{
            ...compactChip,
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.05) rotate(-15deg)'
            e.currentTarget.style.borderColor = '#7A9099'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1) rotate(0deg)'
            e.currentTarget.style.borderColor = 'rgba(226,232,240,0.7)'
          }}
        >
          <RotateCcw size={13} color="#64748B" strokeWidth={2.2} />
        </button>

        {/* Pause Button */}
        <button
          onClick={() => {
            sfx.click()
            pauseGame()
          }}
          aria-label="Jeda Game"
          style={{
            ...compactChip,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.05)'
            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(248,250,252,0.98), rgba(255,255,255,0.98))'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)'
            e.currentTarget.style.background = 'rgba(255,255,255,0.92)'
          }}
        >
          <Pause size={14} color="#334155" strokeWidth={2.2} />
        </button>
      </div>

      {/* ── Top-center notification feed (collectibles & obstacle alerts) ── */}
      {notifications.length > 0 && (
        <div className="fixed top-24 md:top-20 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-40">
          {notifications.map((n) => {
            const bg =
              n.tone === 'reward'
                ? 'linear-gradient(135deg, rgba(244,250,247,0.98), rgba(240,253,244,0.98))'
                : n.tone === 'warning'
                  ? 'linear-gradient(135deg, rgba(254,242,242,0.98), rgba(254,226,226,0.98))'
                  : 'linear-gradient(135deg, rgba(255,255,255,0.98), rgba(248,250,252,0.98))'
            const border =
              n.tone === 'reward'
                ? '#7CB89F'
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
                  padding: '8px 18px',
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 900,
                  fontSize: 12,
                  color: '#334155',
                  boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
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
        <div className="absolute top-[210px] left-3 w-[56vw] max-w-[240px] md:top-auto md:bottom-5 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-sm md:px-4">
          <div style={{ ...chip, padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, rgba(232,140,135,0.2), rgba(232,140,135,0.1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Navigation size={15} color="#E88C87" strokeWidth={2.5} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontWeight: 900,
                    fontSize: 12,
                    color: '#334155',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginBottom: 2,
                  }}
                >
                  {activeMission.title}
                </p>
                <p
                  style={{
                    fontSize: 10,
                    color: '#64748B',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeMission.description}
                </p>
                {/* Distance indicator */}
                {distanceToTarget !== null && (
                  <div
                    style={{
                      marginTop: 4,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: distanceToTarget < 15 ? '#7CB89F' : '#85B8D1',
                      }}
                    />
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: distanceToTarget < 15 ? '#7CB89F' : '#5A9ABF',
                      }}
                    >
                      {distanceToTarget}m • Ikuti panah di atas mobil
                    </span>
                  </div>
                )}
              </div>
              <ChevronRight size={14} color="#CBD5E1" strokeWidth={2.5} style={{ flexShrink: 0 }} />
            </div>

            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10 }}>
              {missions.map((m) => (
                <div
                  key={m.id}
                  style={{
                    width: m.active && !m.completed ? 18 : 8,
                    height: 6,
                    borderRadius: 4,
                    background: m.completed
                      ? 'linear-gradient(90deg, #A8CDBB, #7CB89F)'
                      : m.active
                      ? 'linear-gradient(90deg, #E88C87, #CF6B66)'
                      : '#E2E8F0',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: m.active && !m.completed ? '0 2px 8px rgba(232,140,135,0.3)' : 'none',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom-left: Keyboard reference (desktop only, clear of minimap) ── */}
      <div className="absolute bottom-5 left-5 hidden md:block">
        <div
          style={{
            ...compactChip,
            padding: '10px 12px',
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
            <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 4 }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 9,
                  color: '#334155',
                  background: 'linear-gradient(135deg, #F8FAFC, #F1F5F9)',
                  border: '1px solid #E2E8F0',
                  borderRadius: 6,
                  padding: '3px 8px',
                  minWidth: 50,
                  textAlign: 'center',
                }}
              >
                {k}
              </span>
              <span style={{ fontSize: 10, color: '#64748B', fontWeight: 700 }}>{v}</span>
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
              background: 'linear-gradient(135deg, rgba(255,255,255,0.98), rgba(254,252,232,0.98))',
              border: '2px solid #E8B840',
              borderRadius: 20,
              padding: '18px 28px',
              textAlign: 'center',
              boxShadow: '0 12px 40px rgba(0,0,0,0.15), 0 0 20px rgba(246,217,130,0.3)',
              fontFamily: 'Nunito, sans-serif',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'linear-gradient(135deg, rgba(246,217,130,0.3), rgba(246,217,130,0.15))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px',
              }}
            >
              <Fuel size={26} color="#E8B840" strokeWidth={2.5} />
            </div>
            <p style={{ fontWeight: 900, fontSize: 14, color: '#334155', marginBottom: 4 }}>
              Tekan E untuk mengisi bensin
            </p>
            <p style={{ fontSize: 11, color: '#64748B' }}>
              Jawab soal dengan benar untuk +50 Bensin!
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
