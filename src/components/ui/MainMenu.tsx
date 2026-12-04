import React, { useState } from 'react'
import {
  Play,
  BookOpen,
  Settings,
  Car,
  Fuel,
  School,
  ChevronRight,
  Volume2,
  Monitor,
  Eye,
  Database,
  Camera,
  TrafficCone,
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
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import QuestionManager from './QuestionManager'
import LearningReport from './LearningReport'
import TeacherDashboard from './TeacherDashboard'
import CharacterPicker from './CharacterPicker'
import type { QuestionSource, TrafficDensity, WeatherType, TimeOfDay } from '../../types'

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.92)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(221,226,224,0.65)',
}

function PrimaryBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: '14px 0',
        borderRadius: 16,
        background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
        color: '#fff',
        fontFamily: 'Nunito, sans-serif',
        fontWeight: 900,
        fontSize: 17,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        boxShadow: '0 6px 20px rgba(232,140,135,0.35)',
        border: 'none',
        cursor: 'pointer',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-1px)'
        e.currentTarget.style.boxShadow = '0 8px 28px rgba(232,140,135,0.45)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = ''
        e.currentTarget.style.boxShadow = '0 6px 20px rgba(232,140,135,0.35)'
      }}
    >
      {children}
    </button>
  )
}

function SecondaryBtn({
  onClick,
  accent,
  children,
}: {
  onClick: () => void
  accent?: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: '12px 14px',
        borderRadius: 16,
        ...glass,
        background: accent ?? glass.background,
        fontFamily: 'Nunito, sans-serif',
        fontWeight: 800,
        fontSize: 15,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        color: '#48545A',
        cursor: 'pointer',
        transition: 'transform 0.15s ease',
        border: '1px solid rgba(221,226,224,0.75)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-1px)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = ''
      }}
    >
      {children}
    </button>
  )
}

export default function MainMenu() {
  const startGame = useGameStore((s) => s.startGame)
  const settings = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)
  const customQuestions = useGameStore((s) => s.customQuestions)
  const [screen, setScreen] = useState<'main' | 'howto' | 'settings' | 'questions' | 'report' | 'teacher' | 'character'>('main')

  const handleStart = () => {
    sfx.click()
    sfx.engineStart()
    startGame()
  }

  // ── MANAGE QUESTION BANK ───────────────────────────────────────────────────
  if (screen === 'questions') {
    return <QuestionManager onClose={() => setScreen('main')} />
  }

  // ── LEARNING REPORT ────────────────────────────────────────────────────────
  if (screen === 'report') {
    return <LearningReport onClose={() => setScreen('main')} />
  }

  // ── TEACHER DASHBOARD ──────────────────────────────────────────────────────
  if (screen === 'teacher') {
    return <TeacherDashboard onClose={() => setScreen('main')} />
  }

  // ── CHARACTER PICKER ───────────────────────────────────────────────────────
  if (screen === 'character') {
    return <CharacterPicker onClose={() => setScreen('main')} />
  }

  // ── HOW TO PLAY ────────────────────────────────────────────────────────────
  if (screen === 'howto') {
    const steps = [
      {
        Icon: Car,
        title: 'Kendalikan Mobil & Kamera',
        desc: 'Gunakan W/A/S/D atau tombol panah untuk mengemudi. Tekan C untuk mengubah sudut kamera kejar.',
      },
      {
        Icon: TrafficCone,
        title: 'Hindari Rintangan & Lalu Lintas',
        desc: 'Waspadai kerucut, lubang jalan, perbaikan jalan, pejalan kaki di zebra cross, serta kendaraan kota.',
      },
      {
        Icon: Fuel,
        title: 'Kumpulkan Hadiah & Isi Bensin',
        desc: 'Ambil koin, bintang XP, dan jerigen bensin di jalan. Dekati SPBU lalu tekan E untuk menjawab kuis.',
      },
      {
        Icon: School,
        title: 'Selesaikan Semua Misi',
        desc: 'Ikuti panah penunjuk di jalan dan Peta Kota untuk mencapai 5 destinasi di 7 distrik EDUCITY.',
      },
      {
        Icon: ChevronRight,
        title: 'Jika Jawaban Salah',
        desc: 'Mobil mogok sebentar! Tekan "Coba Lagi" untuk soal baru. Semua progresmu tetap aman.',
      },
    ]
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          background: 'rgba(214,232,242,0.75)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          style={{
            ...glass,
            borderRadius: 24,
            padding: 28,
            maxWidth: 460,
            width: '100%',
            margin: '0 16px',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
          className="animate-scaleIn"
        >
          <h2
            style={{
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 900,
              fontSize: 20,
              color: '#48545A',
              textAlign: 'center',
              marginBottom: 18,
            }}
          >
            Cara Bermain
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {steps.map(({ Icon, title, desc }, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'flex-start',
                  background: 'rgba(248,249,248,0.9)',
                  borderRadius: 12,
                  padding: '10px 12px',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(168,205,187,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={17} color="#5D9E81" strokeWidth={2.4} />
                </div>
                <div>
                  <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>
                    {title}
                  </p>
                  <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#7A9099', marginTop: 2 }}>
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              sfx.click()
              setScreen('main')
            }}
            style={{
              marginTop: 20,
              width: '100%',
              padding: '12px 0',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)',
              color: '#fff',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 900,
              fontSize: 15,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Mengerti!
          </button>
        </div>
      </div>
    )
  }

  // ── SETTINGS ───────────────────────────────────────────────────────────────
  if (screen === 'settings') {
    const fovLabel = settings.cameraFov <= 54 ? 'Dekat' : settings.cameraFov <= 65 ? 'Normal' : 'Lebar'
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          background: 'rgba(214,232,242,0.75)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          style={{
            ...glass,
            borderRadius: 24,
            padding: 28,
            maxWidth: 460,
            width: '100%',
            margin: '0 16px',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
          className="animate-scaleIn"
        >
          <h2
            style={{
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 900,
              fontSize: 20,
              color: '#48545A',
              textAlign: 'center',
              marginBottom: 20,
            }}
          >
            Pengaturan
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Music & SFX */}
            {[
              { key: 'musicVolume' as const, label: 'Volume Musik', Icon: Volume2, color: '#A8CDBB' },
              { key: 'sfxVolume' as const, label: 'Efek Suara', Icon: Volume2, color: '#85B8D1' },
            ].map(({ key, label, Icon, color }) => (
              <div key={key}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Icon size={14} color={color} strokeWidth={2.5} />
                    <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                      {label}
                    </span>
                  </div>
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 12, color }}>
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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Eye size={14} color="#E88C87" strokeWidth={2.5} />
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                    Sudut Pandang Kamera ({settings.cameraFov}°)
                  </span>
                </div>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 11, color: '#E88C87' }}>
                  {fovLabel}
                </span>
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

            {/* Camera Mode */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                <Camera size={14} color="#85B8D1" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                  Mode Kamera Default
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['chase', 'high-chase'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => updateSettings({ cameraMode: m })}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 12,
                      background: settings.cameraMode === m ? '#85B8D1' : 'rgba(248,249,248,0.9)',
                      color: settings.cameraMode === m ? '#fff' : '#7A9099',
                      fontFamily: 'Nunito, sans-serif',
                      fontWeight: 700,
                      fontSize: 12,
                      border: `1px solid ${settings.cameraMode === m ? '#85B8D1' : 'rgba(221,226,224,0.7)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {m === 'chase' ? 'Chase Normal' : 'High Chase'}
                  </button>
                ))}
              </div>
            </div>

            {/* Traffic Density */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                <Car size={14} color="#E88C87" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                  Kepadatan Lalu Lintas NPC
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['low', 'medium', 'high'] as TrafficDensity[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => updateSettings({ trafficDensity: d })}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 12,
                      background: settings.trafficDensity === d ? '#E88C87' : 'rgba(248,249,248,0.9)',
                      color: settings.trafficDensity === d ? '#fff' : '#7A9099',
                      fontFamily: 'Nunito, sans-serif',
                      fontWeight: 700,
                      fontSize: 12,
                      border: `1px solid ${settings.trafficDensity === d ? '#E88C87' : 'rgba(221,226,224,0.7)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {d === 'low' ? 'Sepi' : d === 'medium' ? 'Sedang' : 'Ramai'}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Source */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Database size={14} color="#5D9E81" strokeWidth={2.5} />
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                    Sumber Soal Kuis
                  </span>
                </div>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 11, fontWeight: 700, color: '#7A9099' }}>
                  {customQuestions.length} soal kustom
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(
                  [
                    { id: 'default', label: 'Bawaan' },
                    { id: 'custom', label: 'Kustom' },
                    { id: 'both', label: 'Gabungan' },
                  ] as { id: QuestionSource; label: string }[]
                ).map((src) => (
                  <button
                    key={src.id}
                    onClick={() => updateSettings({ questionSource: src.id })}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 12,
                      background: settings.questionSource === src.id ? '#A8CDBB' : 'rgba(248,249,248,0.9)',
                      color: settings.questionSource === src.id ? '#fff' : '#7A9099',
                      fontFamily: 'Nunito, sans-serif',
                      fontWeight: 700,
                      fontSize: 12,
                      border: `1px solid ${settings.questionSource === src.id ? '#A8CDBB' : 'rgba(221,226,224,0.7)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {src.label}
                  </button>
                ))}
              </div>
              {settings.questionSource === 'custom' && customQuestions.length === 0 && (
                <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 11, color: '#CF6B66', marginTop: 5, fontWeight: 700 }}>
                  Bank soal kustom masih kosong — game akan memakai soal bawaan sampai soal diimpor.
                </p>
              )}
            </div>

            {/* Weather */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                <Cloud size={14} color="#85B8D1" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                  Cuaca
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6 }}>
                {(
                  [
                    { id: 'clear' as WeatherType,    label: 'Cerah',   Icon: Sun,       color: '#E8B840' },
                    { id: 'overcast' as WeatherType, label: 'Mendung', Icon: Cloud,     color: '#85B8D1' },
                    { id: 'rain' as WeatherType,     label: 'Hujan',   Icon: CloudRain, color: '#5A9ABF' },
                    { id: 'fog' as WeatherType,      label: 'Kabut',   Icon: Wind,      color: '#A8CDBB' },
                  ]
                ).map(({ id, label, Icon, color }) => {
                  const active = settings.weatherType === id
                  return (
                    <button
                      key={id}
                      onClick={() => updateSettings({ weatherType: id })}
                      style={{
                        padding: '8px 4px',
                        borderRadius: 12,
                        background: active ? `${color}22` : 'rgba(248,249,248,0.9)',
                        border: active ? `1.5px solid ${color}` : '1px solid rgba(221,226,224,0.7)',
                        cursor: 'pointer', textAlign: 'center', transition: 'all 0.15s',
                      }}
                    >
                      <Icon size={16} color={active ? color : '#7A9099'} strokeWidth={2} style={{ display: 'block', margin: '0 auto 3px' }} />
                      <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, fontWeight: 800, color: active ? color : '#7A9099' }}>
                        {label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Time of Day */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                <Sun size={14} color="#E8B840" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                  Waktu
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6 }}>
                {(
                  [
                    { id: 'dawn' as TimeOfDay,   label: 'Fajar',  Icon: Sunrise, color: '#F4C07A' },
                    { id: 'day' as TimeOfDay,    label: 'Siang',  Icon: Sun,     color: '#E8B840' },
                    { id: 'sunset' as TimeOfDay, label: 'Senja',  Icon: Sunset,  color: '#E88C87' },
                    { id: 'night' as TimeOfDay,  label: 'Malam',  Icon: Moon,    color: '#85B8D1' },
                  ]
                ).map(({ id, label, Icon, color }) => {
                  const active = settings.timeOfDay === id
                  return (
                    <button
                      key={id}
                      onClick={() => updateSettings({ timeOfDay: id })}
                      style={{
                        padding: '8px 4px',
                        borderRadius: 12,
                        background: active ? `${color}22` : 'rgba(248,249,248,0.9)',
                        border: active ? `1.5px solid ${color}` : '1px solid rgba(221,226,224,0.7)',
                        cursor: 'pointer', textAlign: 'center', transition: 'all 0.15s',
                      }}
                    >
                      <Icon size={16} color={active ? color : '#7A9099'} strokeWidth={2} style={{ display: 'block', margin: '0 auto 3px' }} />
                      <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, fontWeight: 800, color: active ? color : '#7A9099' }}>
                        {label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Graphics quality */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                <Monitor size={14} color="#E8B840" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>
                  Kualitas Grafis
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => updateSettings({ graphicsQuality: q })}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 12,
                      background: settings.graphicsQuality === q ? '#A8CDBB' : 'rgba(248,249,248,0.9)',
                      color: settings.graphicsQuality === q ? '#fff' : '#7A9099',
                      fontFamily: 'Nunito, sans-serif',
                      fontWeight: 700,
                      fontSize: 12,
                      border: `1px solid ${settings.graphicsQuality === q ? '#A8CDBB' : 'rgba(221,226,224,0.7)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    {q === 'low' ? 'Rendah' : q === 'medium' ? 'Sedang' : 'Tinggi'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              sfx.click()
              setScreen('main')
            }}
            style={{
              marginTop: 22,
              width: '100%',
              padding: '12px 0',
              borderRadius: 14,
              background: 'linear-gradient(135deg, #85B8D1, #5A9ABF)',
              color: '#fff',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 900,
              fontSize: 15,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Simpan
          </button>
        </div>
      </div>
    )
  }

  // ── MAIN MENU ──────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        background: 'rgba(214,232,242,0.60)',
        backdropFilter: 'blur(5px)',
      }}
    >
      <div className="animate-scaleIn" style={{ textAlign: 'center', padding: '0 20px', maxWidth: 380, width: '100%' }}>
        {/* Logo card */}
        <div className="animate-float" style={{ marginBottom: 18 }}>
          <div style={{ ...glass, borderRadius: 22, padding: '18px 28px', display: 'inline-block' }}>
            <Fuel size={40} color="#E88C87" strokeWidth={1.8} style={{ display: 'block', margin: '0 auto 8px' }} />
            <h1
              style={{
                fontFamily: 'Nunito, sans-serif',
                fontWeight: 900,
                fontSize: 30,
                color: '#48545A',
                letterSpacing: '-0.5px',
                lineHeight: 1,
              }}
            >
              FUEL QUEST
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 5 }}>
              <div style={{ height: 1.5, width: 18, background: '#A8CDBB', borderRadius: 2 }} />
              <span
                style={{
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 800,
                  fontSize: 8.5,
                  color: '#85B8D1',
                  letterSpacing: '0.12em',
                }}
              >
                EDUKASI · 3D · SD
              </span>
              <div style={{ height: 1.5, width: 18, background: '#A8CDBB', borderRadius: 2 }} />
            </div>
          </div>
        </div>

        <p
          style={{
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 700,
            fontSize: 12,
            color: 'rgba(72,84,90,0.8)',
            marginBottom: 16,
            lineHeight: 1.3,
          }}
        >
          Jelajahi kota, hindari rintangan, kumpulkan hadiah, dan jawab kuis di SPBU!
        </p>

        {/* Main action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <PrimaryBtn onClick={handleStart}>
            <Play size={17} strokeWidth={3} /> Mulai Bermain
          </PrimaryBtn>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <SecondaryBtn onClick={() => { sfx.click(); setScreen('howto') }}>
              <BookOpen size={15} color="#48545A" strokeWidth={2.5} /> Cara Bermain
            </SecondaryBtn>
            <SecondaryBtn onClick={() => { sfx.click(); setScreen('settings') }}>
              <Settings size={15} color="#48545A" strokeWidth={2.5} /> Pengaturan
            </SecondaryBtn>
          </div>

          {/* Additional features - collapsed into smaller cards */}
          <details style={{ marginTop: 4 }}>
            <summary
              style={{
                fontFamily: 'Nunito, sans-serif',
                fontSize: 11,
                fontWeight: 800,
                color: '#7A9099',
                cursor: 'pointer',
                textAlign: 'center',
                padding: '6px 0',
                listStyle: 'none',
                userSelect: 'none',
              }}
            >
              Fitur Lainnya ▾
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 7 }}>
              <SecondaryBtn
                accent="rgba(252,243,245,0.95)"
                onClick={() => {
                  sfx.click()
                  setScreen('character')
                }}
              >
                <User size={14} color="#E88C87" strokeWidth={2.5} />
                <span style={{ fontSize: 13 }}>Pilih Karakter</span>
              </SecondaryBtn>
              <SecondaryBtn
                accent="rgba(244,250,247,0.95)"
                onClick={() => {
                  sfx.click()
                  setScreen('questions')
                }}
              >
                <FileSpreadsheet size={14} color="#5D9E81" strokeWidth={2.5} />
                <span style={{ fontSize: 13 }}>Bank Soal</span>
                {customQuestions.length > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 900,
                      padding: '2px 6px',
                      borderRadius: 999,
                      background: '#A8CDBB',
                      color: '#fff',
                    }}
                  >
                    {customQuestions.length}
                  </span>
                )}
              </SecondaryBtn>
              <SecondaryBtn
                accent="rgba(243,248,252,0.95)"
                onClick={() => {
                  sfx.click()
                  setScreen('report')
                }}
              >
                <BarChart3 size={14} color="#5A9ABF" strokeWidth={2.5} />
                <span style={{ fontSize: 13 }}>Laporan Belajar</span>
              </SecondaryBtn>
              <SecondaryBtn
                accent="rgba(252,245,244,0.95)"
                onClick={() => {
                  sfx.click()
                  setScreen('teacher')
                }}
              >
                <GraduationCap size={14} color="#CF6B66" strokeWidth={2.5} />
                <span style={{ fontSize: 13 }}>Dashboard Guru</span>
              </SecondaryBtn>
            </div>
          </details>
        </div>

        <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 9, color: 'rgba(72,84,90,0.5)', marginTop: 14, fontWeight: 700 }}>
          Game Edukasi 3D untuk Siswa SD · v1.0
        </p>
      </div>
    </div>
  )
}
