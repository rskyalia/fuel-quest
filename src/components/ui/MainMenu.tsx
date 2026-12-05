import React, { useState } from 'react'
import {
  Play,
  BookOpen,
  Settings,
  Fuel,
  FileSpreadsheet,
  BarChart3,
  GraduationCap,
  User,
  Cloud,
  Sun,
  CloudRain,
  Wind,
  Sunrise,
  Sunset,
  Moon,
  ArrowLeft,
  Volume2,
  Eye,
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import QuestionManager from './QuestionManager'
import LearningReport from './LearningReport'
import TeacherDashboard from './TeacherDashboard'
import CharacterPicker from './CharacterPicker'
import type { QuestionSource, TrafficDensity, WeatherType, TimeOfDay } from '../../types'

const ff = 'Nunito, sans-serif'

// ── Back button ───────────────────────────────────────────────────────────────
function BackBtn({ onClick, label = 'Kembali' }: { onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 16px',
        borderRadius: 12,
        background: 'rgba(248,249,248,0.9)',
        border: '1px solid rgba(221,226,224,0.7)',
        fontFamily: ff,
        fontWeight: 800,
        fontSize: 13,
        color: '#7A9099',
        cursor: 'pointer',
      }}
    >
      <ArrowLeft size={15} strokeWidth={2.5} /> {label}
    </button>
  )
}

// ── Section label ─────────────────────────────────────────────────────────────
function SectionLabel({ label }: { label: string }) {
  return (
    <p
      style={{
        fontFamily: ff,
        fontWeight: 800,
        fontSize: 10,
        color: '#9AABAF',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        marginBottom: 8,
      }}
    >
      {label}
    </p>
  )
}

// ── Segment buttons ───────────────────────────────────────────────────────────
function SegmentGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {options.map(({ id, label }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          style={{
            flex: 1,
            padding: '8px 0',
            borderRadius: 11,
            background: value === id ? 'rgba(168,205,187,0.25)' : 'rgba(255,255,255,0.05)',
            color: value === id ? '#A8CDBB' : 'rgba(255,255,255,0.5)',
            fontFamily: ff,
            fontWeight: 700,
            fontSize: 12,
            border: `1px solid ${value === id ? 'rgba(168,205,187,0.4)' : 'rgba(255,255,255,0.1)'}`,
            cursor: 'pointer',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// ── Icon grid buttons ─────────────────────────────────────────────────────────
function IconGrid<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; Icon: React.ElementType; color: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, 1fr)`, gap: 6 }}>
      {options.map(({ id, label, Icon, color }) => {
        const active = value === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            style={{
              padding: '8px 4px',
              borderRadius: 11,
              textAlign: 'center',
              background: active ? `${color}20` : 'rgba(255,255,255,0.05)',
              border: active ? `1.5px solid ${color}` : '1px solid rgba(255,255,255,0.1)',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            <Icon
              size={16}
              color={active ? color : 'rgba(255,255,255,0.4)'}
              strokeWidth={2}
              style={{ display: 'block', margin: '0 auto 4px' }}
            />
            <span
              style={{
                fontFamily: ff,
                fontSize: 10,
                fontWeight: 700,
                color: active ? color : 'rgba(255,255,255,0.5)',
              }}
            >
              {label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default function MainMenu() {
  const startGame = useGameStore((s) => s.startGame)
  const settings = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)
  const customQuestions = useGameStore((s) => s.customQuestions)
  const [screen, setScreen] = useState<'main' | 'howto' | 'settings' | 'questions' | 'report' | 'teacher' | 'character'>(
    'main'
  )

  const handleStart = () => {
    sfx.click()
    sfx.engineStart()
    startGame()
  }
  const goMain = () => {
    sfx.click()
    setScreen('main')
  }

  // ── Delegate full-screen sub-screens ─────────────────────────────────────
  if (screen === 'questions') return <QuestionManager onClose={goMain} />
  if (screen === 'report') return <LearningReport onClose={goMain} />
  if (screen === 'teacher') return <TeacherDashboard onClose={goMain} />
  if (screen === 'character') return <CharacterPicker onClose={goMain} />

  // ── HOW TO PLAY ───────────────────────────────────────────────────────────
  if (screen === 'howto') {
    const steps = [
      { title: 'Kendalikan Mobil', desc: 'W/A/S/D atau tombol panah. Tekan C untuk ganti kamera.' },
      { title: 'Hindari Rintangan', desc: 'Kerucut, lubang, perbaikan jalan, pejalan kaki, dan kendaraan NPC.' },
      { title: 'Isi Bensin di SPBU', desc: 'Dekati SPBU → tekan E → jawab kuis → bensin terisi.' },
      { title: 'Selesaikan Misi', desc: 'Ikuti panah ke 5 destinasi di 7 distrik EDUCITY.' },
      { title: 'Jawaban Salah?', desc: '2 kesempatan per soal. Jawab benar untuk lanjut misi.' },
    ]
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          className="animate-scaleIn"
          style={{
            background: 'rgba(20,25,30,0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '32px 36px',
            maxWidth: 520,
            width: '100%',
            maxHeight: 'calc(100vh - 80px)',
            overflowY: 'auto',
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <button
              onClick={goMain}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 0',
                background: 'transparent',
                border: 'none',
                fontFamily: ff,
                fontWeight: 700,
                fontSize: 13,
                color: 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                marginBottom: 12,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#A8CDBB')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.6)')}
            >
              <ArrowLeft size={16} strokeWidth={2.5} /> Kembali
            </button>
            <h2 style={{ fontFamily: ff, fontWeight: 900, fontSize: 24, color: '#fff', marginBottom: 6 }}>
              Cara Bermain
            </h2>
            <p style={{ fontFamily: ff, fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
              Panduan kontrol & aturan main
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {steps.map(({ title, desc }, i) => (
              <div
                key={i}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 12,
                  padding: '14px 16px',
                }}
              >
                <p style={{ fontFamily: ff, fontWeight: 800, fontSize: 14, color: '#A8CDBB', marginBottom: 4 }}>
                  {title}
                </p>
                <p style={{ fontFamily: ff, fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 1.5 }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── SETTINGS ─────────────────────────────────────────────────────────────
  if (screen === 'settings') {
    const fovLabel = settings.cameraFov <= 54 ? 'Dekat' : settings.cameraFov <= 65 ? 'Normal' : 'Lebar'
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          className="animate-scaleIn"
          style={{
            background: 'rgba(20,25,30,0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            padding: '32px 36px',
            maxWidth: 580,
            width: '100%',
            maxHeight: 'calc(100vh - 80px)',
            overflowY: 'auto',
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <button
              onClick={goMain}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 0',
                background: 'transparent',
                border: 'none',
                fontFamily: ff,
                fontWeight: 700,
                fontSize: 13,
                color: 'rgba(255,255,255,0.6)',
                cursor: 'pointer',
                marginBottom: 12,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#A8CDBB')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.6)')}
            >
              <ArrowLeft size={16} strokeWidth={2.5} /> Kembali
            </button>
            <h2 style={{ fontFamily: ff, fontWeight: 900, fontSize: 24, color: '#fff', marginBottom: 6 }}>
              Pengaturan
            </h2>
            <p style={{ fontFamily: ff, fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
              Audio, kamera, grafis, cuaca & waktu
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Volume sliders */}
            {[
              { key: 'musicVolume' as const, label: 'Volume Musik', color: '#A8CDBB' },
              { key: 'sfxVolume' as const, label: 'Efek Suara', color: '#85B8D1' },
            ].map(({ key, label, color }) => (
              <div key={key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontFamily: ff, fontWeight: 700, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
                    {label}
                  </span>
                  <span style={{ fontFamily: ff, fontWeight: 800, fontSize: 12, color }}>
                    {Math.round(settings[key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings[key]}
                  onChange={(e) => updateSettings({ [key]: parseFloat(e.target.value) })}
                  style={{ width: '100%', accentColor: color }}
                />
              </div>
            ))}

            {/* Camera FOV */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontFamily: ff, fontWeight: 700, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
                  Sudut Pandang ({settings.cameraFov}°)
                </span>
                <span style={{ fontFamily: ff, fontWeight: 800, fontSize: 12, color: '#E88C87' }}>{fovLabel}</span>
              </div>
              <input
                type="range"
                min="48"
                max="75"
                step="1"
                value={settings.cameraFov}
                onChange={(e) => updateSettings({ cameraFov: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#E88C87' }}
              />
            </div>

            {/* Two-column grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <p
                  style={{
                    fontFamily: ff,
                    fontWeight: 700,
                    fontSize: 11,
                    color: 'rgba(255,255,255,0.5)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  Mode Kamera
                </p>
                <SegmentGroup
                  options={[
                    { id: 'chase', label: 'Normal' },
                    { id: 'high-chase', label: 'High' },
                  ]}
                  value={settings.cameraMode}
                  onChange={(v) => updateSettings({ cameraMode: v })}
                />
              </div>
              <div>
                <p
                  style={{
                    fontFamily: ff,
                    fontWeight: 700,
                    fontSize: 11,
                    color: 'rgba(255,255,255,0.5)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  Lalu Lintas
                </p>
                <SegmentGroup
                  options={[
                    { id: 'low' as TrafficDensity, label: 'Sepi' },
                    { id: 'medium' as TrafficDensity, label: 'Sedang' },
                    { id: 'high' as TrafficDensity, label: 'Ramai' },
                  ]}
                  value={settings.trafficDensity}
                  onChange={(v) => updateSettings({ trafficDensity: v })}
                />
              </div>
              <div>
                <p
                  style={{
                    fontFamily: ff,
                    fontWeight: 700,
                    fontSize: 11,
                    color: 'rgba(255,255,255,0.5)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  Kualitas Grafis
                </p>
                <SegmentGroup
                  options={[
                    { id: 'low' as const, label: 'Rendah' },
                    { id: 'medium' as const, label: 'Sedang' },
                    { id: 'high' as const, label: 'Tinggi' },
                  ]}
                  value={settings.graphicsQuality}
                  onChange={(v) => updateSettings({ graphicsQuality: v })}
                />
              </div>
              <div>
                <p
                  style={{
                    fontFamily: ff,
                    fontWeight: 700,
                    fontSize: 11,
                    color: 'rgba(255,255,255,0.5)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  Sumber Soal
                </p>
                <SegmentGroup
                  options={[
                    { id: 'default' as QuestionSource, label: 'Bawaan' },
                    { id: 'custom' as QuestionSource, label: 'Kustom' },
                    { id: 'both' as QuestionSource, label: 'Semua' },
                  ]}
                  value={settings.questionSource}
                  onChange={(v) => updateSettings({ questionSource: v })}
                />
              </div>
            </div>

            {/* Weather */}
            <div>
              <p
                style={{
                  fontFamily: ff,
                  fontWeight: 700,
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.5)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                Cuaca
              </p>
              <IconGrid
                options={[
                  { id: 'clear' as WeatherType, label: 'Cerah', Icon: Sun, color: '#E8B840' },
                  { id: 'overcast' as WeatherType, label: 'Mendung', Icon: Cloud, color: '#85B8D1' },
                  { id: 'rain' as WeatherType, label: 'Hujan', Icon: CloudRain, color: '#5A9ABF' },
                  { id: 'fog' as WeatherType, label: 'Kabut', Icon: Wind, color: '#A8CDBB' },
                ]}
                value={settings.weatherType}
                onChange={(v) => updateSettings({ weatherType: v })}
              />
            </div>

            {/* Time */}
            <div>
              <p
                style={{
                  fontFamily: ff,
                  fontWeight: 700,
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.5)',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                Waktu
              </p>
              <IconGrid
                options={[
                  { id: 'dawn' as TimeOfDay, label: 'Fajar', Icon: Sunrise, color: '#F4C07A' },
                  { id: 'day' as TimeOfDay, label: 'Siang', Icon: Sun, color: '#E8B840' },
                  { id: 'sunset' as TimeOfDay, label: 'Senja', Icon: Sunset, color: '#E88C87' },
                  { id: 'night' as TimeOfDay, label: 'Malam', Icon: Moon, color: '#85B8D1' },
                ]}
                value={settings.timeOfDay}
                onChange={(v) => updateSettings({ timeOfDay: v })}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── MAIN MENU ─────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        background: 'transparent',
      }}
    >
      {/* Left panel - Menu */}
      <div
        style={{
          width: 320,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          padding: '48px 32px',
          background: 'linear-gradient(90deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.5) 80%, transparent 100%)',
        }}
      >
        {/* Logo */}
        <div className="animate-float" style={{ marginBottom: 56 }}>
          <h1
            style={{
              fontFamily: ff,
              fontWeight: 900,
              fontSize: 32,
              color: '#fff',
              letterSpacing: '-0.5px',
              lineHeight: 1.1,
              marginBottom: 4,
              textShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}
          >
            FUEL QUEST
          </h1>
          <p
            style={{
              fontFamily: ff,
              fontWeight: 600,
              fontSize: 11,
              color: 'rgba(255,255,255,0.65)',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Bridge of Knowledge
          </p>
        </div>

        {/* Menu items */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button
            onClick={handleStart}
            style={{
              width: '100%',
              padding: '14px 0',
              background: 'transparent',
              border: 'none',
              fontFamily: ff,
              fontWeight: 700,
              fontSize: 16,
              color: '#fff',
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.paddingLeft = '12px'
              e.currentTarget.style.color = '#A8CDBB'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.paddingLeft = '0'
              e.currentTarget.style.color = '#fff'
            }}
          >
            Mulai Permainan
          </button>

          {[
            { label: 'Cara Bermain', action: () => setScreen('howto') },
            { label: 'Pengaturan', action: () => setScreen('settings') },
            { label: 'Pilih Karakter', action: () => setScreen('character') },
            { label: 'Kelola Bank Soal', action: () => setScreen('questions') },
            { label: 'Laporan Belajar', action: () => setScreen('report') },
            { label: 'Dashboard Guru', action: () => setScreen('teacher') },
          ].map(({ label, action }, i) => (
            <button
              key={i}
              onClick={() => {
                sfx.click()
                action()
              }}
              style={{
                width: '100%',
                padding: '14px 0',
                background: 'transparent',
                border: 'none',
                fontFamily: ff,
                fontWeight: 700,
                fontSize: 16,
                color: 'rgba(255,255,255,0.75)',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textShadow: '0 2px 4px rgba(0,0,0,0.5)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.paddingLeft = '12px'
                e.currentTarget.style.color = '#A8CDBB'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.paddingLeft = '0'
                e.currentTarget.style.color = 'rgba(255,255,255,0.75)'
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Version */}
        <p
          style={{
            fontFamily: ff,
            fontSize: 9,
            color: 'rgba(255,255,255,0.4)',
            fontWeight: 600,
            letterSpacing: '0.05em',
          }}
        >
          Version 1.04
        </p>
      </div>

      {/* Right side - 3D scene visible through */}
    </div>
  )
}
