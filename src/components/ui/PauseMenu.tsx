import React from 'react'
import { PauseCircle, Play, Home, Cloud, Sun, CloudRain, Wind, Sunrise, Sunset, Moon } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import type { WeatherType, TimeOfDay } from '../../types'

const panelStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.97)',
  border: '1px solid rgba(221,226,224,0.6)',
  borderRadius: 24,
  boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
  fontFamily: 'Nunito, sans-serif',
}

const WEATHER_OPTIONS: { id: WeatherType; label: string; Icon: React.ElementType; color: string }[] = [
  { id: 'clear',    label: 'Cerah',    Icon: Sun,       color: '#E8B840' },
  { id: 'overcast', label: 'Mendung',  Icon: Cloud,     color: '#85B8D1' },
  { id: 'rain',     label: 'Hujan',    Icon: CloudRain, color: '#5A9ABF' },
  { id: 'fog',      label: 'Kabut',    Icon: Wind,      color: '#A8CDBB' },
]

const TIME_OPTIONS: { id: TimeOfDay; label: string; Icon: React.ElementType; color: string }[] = [
  { id: 'dawn',   label: 'Fajar',  Icon: Sunrise, color: '#F4C07A' },
  { id: 'day',    label: 'Siang',  Icon: Sun,     color: '#E8B840' },
  { id: 'sunset', label: 'Senja',  Icon: Sunset,  color: '#E88C87' },
  { id: 'night',  label: 'Malam',  Icon: Moon,    color: '#85B8D1' },
]

export default function PauseMenu() {
  const gameState    = useGameStore((s) => s.gameState)
  const resumeGame   = useGameStore((s) => s.resumeGame)
  const setGameState = useGameStore((s) => s.setGameState)
  const settings     = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  if (gameState !== 'PAUSED') return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.65)', backdropFilter: 'blur(8px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4" style={{ maxHeight: '95vh', overflowY: 'auto' }}>
        <div style={{ ...panelStyle, padding: '28px 24px' }}>

          {/* Icon */}
          <div style={{
            width: 56, height: 56, borderRadius: 18,
            background: 'rgba(133,184,209,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 12px',
          }}>
            <PauseCircle size={30} color="#85B8D1" strokeWidth={1.6} />
          </div>

          <h2 style={{ fontWeight: 900, fontSize: 20, color: '#48545A', marginBottom: 4, textAlign: 'center' }}>
            Game Dijeda
          </h2>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#7A9099', marginBottom: 20, textAlign: 'center' }}>
            Bensin tidak dikonsumsi saat dijeda.
          </p>

          {/* ── Weather section ── */}
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 11, fontWeight: 800, color: '#7A9099', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Cuaca
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6 }}>
              {WEATHER_OPTIONS.map(({ id, label, Icon, color }) => {
                const active = settings.weatherType === id
                return (
                  <button
                    key={id}
                    onClick={() => { sfx.click(); updateSettings({ weatherType: id }) }}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 12,
                      background: active ? `${color}22` : 'rgba(248,249,248,0.9)',
                      border: active ? `1.5px solid ${color}` : '1px solid rgba(221,226,224,0.7)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s',
                    }}
                  >
                    <Icon size={18} color={active ? color : '#7A9099'} strokeWidth={2} style={{ display: 'block', margin: '0 auto 4px' }} />
                    <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, fontWeight: 800, color: active ? color : '#7A9099' }}>
                      {label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Time of day section ── */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 11, fontWeight: 800, color: '#7A9099', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Waktu
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6 }}>
              {TIME_OPTIONS.map(({ id, label, Icon, color }) => {
                const active = settings.timeOfDay === id
                return (
                  <button
                    key={id}
                    onClick={() => { sfx.click(); updateSettings({ timeOfDay: id }) }}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 12,
                      background: active ? `${color}22` : 'rgba(248,249,248,0.9)',
                      border: active ? `1.5px solid ${color}` : '1px solid rgba(221,226,224,0.7)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s',
                    }}
                  >
                    <Icon size={18} color={active ? color : '#7A9099'} strokeWidth={2} style={{ display: 'block', margin: '0 auto 4px' }} />
                    <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, fontWeight: 800, color: active ? color : '#7A9099' }}>
                      {label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Dynamic weather toggle ── */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 14px', borderRadius: 12,
            background: 'rgba(248,249,248,0.9)', border: '1px solid rgba(221,226,224,0.7)',
            marginBottom: 20,
          }}>
            <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, fontWeight: 700, color: '#48545A' }}>
              Cuaca Dinamis (Otomatis)
            </span>
            <button
              onClick={() => { sfx.click(); updateSettings({ dynamicWeather: !settings.dynamicWeather }) }}
              style={{
                width: 42, height: 24, borderRadius: 999,
                background: settings.dynamicWeather ? '#A8CDBB' : 'rgba(221,226,224,0.7)',
                border: 'none', cursor: 'pointer', position: 'relative',
                transition: 'background 0.2s',
              }}
            >
              <div style={{
                position: 'absolute', top: 3, left: settings.dynamicWeather ? 20 : 3,
                width: 18, height: 18, borderRadius: '50%', background: '#fff',
                boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                transition: 'left 0.2s',
              }} />
            </button>
          </div>

          {/* Resume */}
          <button
            onClick={() => { sfx.click(); resumeGame() }}
            style={{
              width: '100%', padding: '13px 0', borderRadius: 16, marginBottom: 10,
              background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)',
              color: '#fff', fontWeight: 900, fontSize: 16,
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 4px 16px rgba(168,205,187,0.4)',
              transition: 'transform 0.12s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
          >
            <Play size={17} strokeWidth={3} /> Lanjutkan
          </button>

          {/* Back to menu */}
          <button
            onClick={() => { sfx.click(); setGameState('MAIN_MENU') }}
            style={{
              width: '100%', padding: '11px 0', borderRadius: 16,
              background: 'rgba(248,249,248,0.95)',
              color: '#48545A', fontWeight: 700, fontSize: 14,
              border: '1px solid rgba(221,226,224,0.7)',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'transform 0.12s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
          >
            <Home size={14} color="#7A9099" strokeWidth={2} /> Kembali ke Menu
          </button>
        </div>
      </div>
    </div>
  )
}
