import React, { useState } from 'react'
import { Play, BookOpen, Settings, Car, Fuel, School, ChevronRight, Volume2, Monitor, Eye } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.90)',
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
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 28px rgba(232,140,135,0.45)' }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 6px 20px rgba(232,140,135,0.35)' }}
    >
      {children}
    </button>
  )
}

function SecondaryBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: '12px 0',
        borderRadius: 16,
        ...glass,
        fontFamily: 'Nunito, sans-serif',
        fontWeight: 700,
        fontSize: 15,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        color: '#48545A',
        cursor: 'pointer',
        transition: 'transform 0.15s ease',
        border: '1px solid rgba(221,226,224,0.65)',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = '' }}
    >
      {children}
    </button>
  )
}

export default function MainMenu() {
  const startGame      = useGameStore((s) => s.startGame)
  const settings       = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)
  const [screen, setScreen] = useState<'main' | 'howto' | 'settings'>('main')

  const handleStart = () => { sfx.click(); sfx.engineStart(); startGame() }

  // ── HOW TO PLAY ────────────────────────────────────────────────────────────
  if (screen === 'howto') {
    const steps = [
      { Icon: Car,    title: 'Kendalikan Mobil', desc: 'Gunakan W/A/S/D atau tombol panah. Di HP, gunakan tombol arah di layar.' },
      { Icon: Fuel,   title: 'Isi Bensin di SPBU', desc: 'Dekati SPBU dan tekan E. Jawab soal dengan benar untuk mendapat bensin.' },
      { Icon: School, title: 'Selesaikan Misi', desc: 'Ikuti panah merah di jalan dan kunjungi destinasi untuk menyelesaikan misi.' },
      { Icon: ChevronRight, title: 'Jika Jawaban Salah', desc: 'Mobil mogok! Tekan "Coba Lagi" untuk mencoba soal baru. Progresmu tetap aman.' },
    ]
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, background: 'rgba(214,232,242,0.72)', backdropFilter: 'blur(8px)' }}>
        <div style={{ ...glass, borderRadius: 24, padding: 32, maxWidth: 420, width: '100%', margin: '0 16px' }} className="animate-scaleIn">
          <h2 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A', textAlign: 'center', marginBottom: 20 }}>
            Cara Bermain
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {steps.map(({ Icon, title, desc }, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: 'rgba(248,249,248,0.85)', borderRadius: 12, padding: '10px 12px' }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#A8CDBB20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={16} color="#A8CDBB" strokeWidth={2.5} />
                </div>
                <div>
                  <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 13, color: '#48545A' }}>{title}</p>
                  <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 12, color: '#7A9099', marginTop: 2 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => { sfx.click(); setScreen('main') }}
            style={{ marginTop: 20, width: '100%', padding: '12px 0', borderRadius: 14, background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)', color: '#fff', fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 15, border: 'none', cursor: 'pointer' }}
          >
            Mengerti!
          </button>
        </div>
      </div>
    )
  }

  // ── SETTINGS ───────────────────────────────────────────────────────────────
  if (screen === 'settings') {
    const fovLabel = settings.cameraFov <= 4 ? 'Sempit (Dekat)' : settings.cameraFov <= 7 ? 'Normal' : 'Lebar (Jauh)'
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, background: 'rgba(214,232,242,0.72)', backdropFilter: 'blur(8px)' }}>
        <div style={{ ...glass, borderRadius: 24, padding: 32, maxWidth: 420, width: '100%', margin: '0 16px' }} className="animate-scaleIn">
          <h2 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 20, color: '#48545A', textAlign: 'center', marginBottom: 24 }}>
            Pengaturan
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Music volume */}
            {[
              { key: 'musicVolume' as const, label: 'Volume Musik', Icon: Volume2, color: '#A8CDBB' },
              { key: 'sfxVolume' as const, label: 'Efek Suara', Icon: Volume2, color: '#85B8D1' },
            ].map(({ key, label, Icon, color }) => (
              <div key={key}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Icon size={14} color={color} strokeWidth={2.5} />
                    <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>{label}</span>
                  </div>
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 12, color }}>{Math.round(settings[key] * 100)}%</span>
                </div>
                <input type="range" min="0" max="1" step="0.05" value={settings[key]}
                  onChange={(e) => updateSettings({ [key]: parseFloat(e.target.value) })}
                  style={{ width: '100%', accentColor: color }} />
              </div>
            ))}

            {/* Camera FOV */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Eye size={14} color="#E88C87" strokeWidth={2.5} />
                  <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>Jarak Pandang Kamera</span>
                </div>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 11, color: '#E88C87' }}>{fovLabel}</span>
              </div>
              <input type="range" min="2" max="13" step="0.5" value={settings.cameraFov}
                onChange={(e) => updateSettings({ cameraFov: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#E88C87' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099' }}>Sempit (Dekat)</span>
                <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: '#7A9099' }}>Lebar (Jauh)</span>
              </div>
            </div>

            {/* Graphics quality */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Monitor size={14} color="#F6D982" strokeWidth={2.5} />
                <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 13, color: '#48545A' }}>Kualitas Grafis</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button key={q}
                    onClick={() => updateSettings({ graphicsQuality: q })}
                    style={{
                      flex: 1, padding: '9px 0', borderRadius: 12,
                      background: settings.graphicsQuality === q ? '#A8CDBB' : 'rgba(248,249,248,0.85)',
                      color: settings.graphicsQuality === q ? '#fff' : '#7A9099',
                      fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: 12,
                      border: `1px solid ${settings.graphicsQuality === q ? '#A8CDBB' : 'rgba(221,226,224,0.6)'}`,
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}>
                    {q === 'low' ? 'Rendah' : q === 'medium' ? 'Sedang' : 'Tinggi'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => { sfx.click(); setScreen('main') }}
            style={{ marginTop: 24, width: '100%', padding: '12px 0', borderRadius: 14, background: 'linear-gradient(135deg, #85B8D1, #5A9ABF)', color: '#fff', fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 15, border: 'none', cursor: 'pointer' }}
          >
            Simpan
          </button>
        </div>
      </div>
    )
  }

  // ── MAIN MENU ──────────────────────────────────────────────────────────────
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, background: 'rgba(214,232,242,0.60)', backdropFilter: 'blur(5px)' }}>
      <div className="animate-scaleIn" style={{ textAlign: 'center', padding: '0 24px', maxWidth: 320, width: '100%' }}>

        {/* Logo */}
        <div className="animate-float" style={{ marginBottom: 24 }}>
          <div style={{ ...glass, borderRadius: 24, padding: '20px 32px', display: 'inline-block' }}>
            <Fuel size={44} color="#E88C87" strokeWidth={1.8} style={{ display: 'block', margin: '0 auto 8px' }} />
            <h1 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 34, color: '#48545A', letterSpacing: '-0.5px', lineHeight: 1 }}>
              FUEL QUEST
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 6 }}>
              <div style={{ height: 1.5, width: 24, background: '#A8CDBB', borderRadius: 2 }} />
              <span style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 800, fontSize: 10, color: '#85B8D1', letterSpacing: '0.12em' }}>
                LEARN · DRIVE · EXPLORE
              </span>
              <div style={{ height: 1.5, width: 24, background: '#A8CDBB', borderRadius: 2 }} />
            </div>
          </div>
        </div>

        {/* Tagline */}
        <p style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 600, fontSize: 13, color: 'rgba(72,84,90,0.80)', marginBottom: 24 }}>
          Jelajahi kota miniatur, jawab soal, dan isi bensin!
        </p>

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <PrimaryBtn onClick={handleStart}>
            <Play size={18} strokeWidth={3} /> Mulai Bermain
          </PrimaryBtn>
          <SecondaryBtn onClick={() => { sfx.click(); setScreen('howto') }}>
            <BookOpen size={16} color="#48545A" strokeWidth={2.5} /> Cara Bermain
          </SecondaryBtn>
          <SecondaryBtn onClick={() => { sfx.click(); setScreen('settings') }}>
            <Settings size={16} color="#48545A" strokeWidth={2.5} /> Pengaturan
          </SecondaryBtn>
        </div>

        <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: 10, color: 'rgba(72,84,90,0.5)', marginTop: 20, fontWeight: 600 }}>
          Game Edukasi untuk Siswa SD
        </p>
      </div>
    </div>
  )
}
