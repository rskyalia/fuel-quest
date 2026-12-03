import React, { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

// Reusable glass-panel style
const glassPanel: React.CSSProperties = {
  background: 'rgba(255,255,255,0.88)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(221,226,224,0.7)',
}

export default function MainMenu() {
  const startGame      = useGameStore((s) => s.startGame)
  const settings       = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const [screen, setScreen] = useState<'main' | 'howto' | 'settings'>('main')

  const handleStart = () => {
    sfx.click()
    sfx.engineStart()
    startGame()
  }

  // ── HOW TO PLAY ────────────────────────────────────────────────────────────
  if (screen === 'howto') {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center z-50"
        style={{ background: 'rgba(214,232,242,0.72)', backdropFilter: 'blur(8px)' }}
      >
        <div className="animate-scaleIn rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4" style={glassPanel}>
          <h2 className="text-2xl font-black text-center mb-6" style={{ color: '#48545A' }}>
            🎮 Cara Bermain
          </h2>
          <div className="space-y-3 text-sm">
            {[
              { icon: '🚗', title: 'Kendalikan Mobil', desc: 'Gunakan W/A/S/D atau tombol panah untuk bergerak. Di HP, gunakan tombol arah di layar.' },
              { icon: '⛽', title: 'Isi Bensin di SPBU', desc: 'Dekati SPBU (tanda ⛽ kuning) dan tekan E. Jawab soal dengan benar untuk mendapat bensin.' },
              { icon: '🏫', title: 'Selesaikan Misi', desc: 'Ikuti penanda merah melayang dan kunjungi destinasi untuk menyelesaikan misi.' },
              { icon: '💡', title: 'Jika Jawaban Salah', desc: 'Mobil mogok! Tekan "Coba Lagi" untuk mencoba soal baru. Progresmu tetap aman.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex gap-3 items-start rounded-2xl p-3" style={{ background: 'rgba(248,249,248,0.8)' }}>
                <span className="text-2xl">{icon}</span>
                <div>
                  <p className="font-black" style={{ color: '#48545A' }}>{title}</p>
                  <p style={{ color: '#7A9099' }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => { sfx.click(); setScreen('main') }}
            className="mt-6 w-full py-3.5 rounded-2xl font-black text-lg text-white shadow-md transition-all active:scale-95"
            style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
          >
            Mengerti! ✓
          </button>
        </div>
      </div>
    )
  }

  // ── SETTINGS ───────────────────────────────────────────────────────────────
  if (screen === 'settings') {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center z-50"
        style={{ background: 'rgba(214,232,242,0.72)', backdropFilter: 'blur(8px)' }}
      >
        <div className="animate-scaleIn rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4" style={glassPanel}>
          <h2 className="text-2xl font-black text-center mb-6" style={{ color: '#48545A' }}>
            ⚙️ Pengaturan
          </h2>
          <div className="space-y-5">
            {[
              { label: '🎵 Volume Musik', key: 'musicVolume' as const },
              { label: '🔊 Efek Suara', key: 'sfxVolume' as const },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="font-bold text-sm mb-2 flex items-center justify-between" style={{ color: '#48545A' }}>
                  <span>{label}</span>
                  <span style={{ color: '#A8CDBB' }}>{Math.round(settings[key] * 100)}%</span>
                </label>
                <input
                  type="range" min="0" max="1" step="0.05"
                  value={settings[key]}
                  onChange={(e) => updateSettings({ [key]: parseFloat(e.target.value) })}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer"
                  style={{ accentColor: '#A8CDBB' }}
                />
              </div>
            ))}
            <div>
              <label className="font-bold text-sm mb-2 block" style={{ color: '#48545A' }}>
                🖥️ Kualitas Grafis
              </label>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => updateSettings({ graphicsQuality: q })}
                    className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95"
                    style={
                      settings.graphicsQuality === q
                        ? { background: '#A8CDBB', color: '#fff', boxShadow: '0 2px 8px rgba(168,205,187,0.4)' }
                        : { background: 'rgba(248,249,248,0.8)', color: '#7A9099' }
                    }
                  >
                    {q === 'low' ? 'Rendah' : q === 'medium' ? 'Sedang' : 'Tinggi'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => { sfx.click(); setScreen('main') }}
            className="mt-6 w-full py-3.5 rounded-2xl font-black text-lg text-white shadow-md transition-all active:scale-95"
            style={{ background: 'linear-gradient(135deg, #85B8D1, #5A9ABF)' }}
          >
            Simpan ✓
          </button>
        </div>
      </div>
    )
  }

  // ── MAIN MENU ──────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(214,232,242,0.65)', backdropFilter: 'blur(6px)' }}
    >
      {/* Floating decorative circles */}
      <div className="absolute top-12 left-12 w-28 h-28 rounded-full opacity-25 animate-float pointer-events-none"
        style={{ background: 'radial-gradient(circle, #E88C87, transparent)' }} />
      <div className="absolute bottom-16 right-16 w-20 h-20 rounded-full opacity-20 animate-bounce-slow pointer-events-none"
        style={{ background: 'radial-gradient(circle, #A8CDBB, transparent)' }} />
      <div className="absolute top-1/3 right-10 w-14 h-14 rounded-full opacity-25 animate-float pointer-events-none"
        style={{ background: 'radial-gradient(circle, #F6D982, transparent)', animationDelay: '0.8s' }} />

      <div className="animate-scaleIn text-center px-6 max-w-xs w-full">
        {/* Logo card */}
        <div className="mb-7 animate-float">
          <div className="inline-block rounded-3xl px-8 py-6 shadow-2xl" style={glassPanel}>
            <div className="text-5xl mb-2">⛽</div>
            <h1 className="text-4xl font-black tracking-tight" style={{ color: '#48545A' }}>
              FUEL QUEST
            </h1>
            <div className="mt-1 flex items-center justify-center gap-1">
              <div className="h-0.5 w-8 rounded-full" style={{ background: '#A8CDBB' }} />
              <p className="text-xs font-black px-2" style={{ color: '#85B8D1' }}>
                LEARN · DRIVE · EXPLORE
              </p>
              <div className="h-0.5 w-8 rounded-full" style={{ background: '#A8CDBB' }} />
            </div>
          </div>
        </div>

        {/* Tagline */}
        <p className="font-semibold text-sm mb-7 drop-shadow" style={{ color: 'rgba(72,84,90,0.85)' }}>
          Jelajahi kota miniatur, jawab soal, dan isi bensin! 🚗
        </p>

        {/* Action buttons */}
        <div className="space-y-3">
          <button
            onClick={handleStart}
            className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-xl transition-all active:scale-95 hover:shadow-2xl hover:-translate-y-0.5"
            style={{ background: 'linear-gradient(135deg, #E88C87, #CF6B66)' }}
          >
            🎮 Mulai Bermain
          </button>
          <button
            onClick={() => { sfx.click(); setScreen('howto') }}
            className="w-full py-3.5 rounded-2xl font-bold text-base transition-all active:scale-95 hover:-translate-y-0.5"
            style={glassPanel}
          >
            <span style={{ color: '#48545A' }}>📖 Cara Bermain</span>
          </button>
          <button
            onClick={() => { sfx.click(); setScreen('settings') }}
            className="w-full py-3.5 rounded-2xl font-bold text-base transition-all active:scale-95 hover:-translate-y-0.5"
            style={glassPanel}
          >
            <span style={{ color: '#48545A' }}>⚙️ Pengaturan</span>
          </button>
        </div>

        {/* Footer */}
        <p className="mt-7 text-xs font-semibold opacity-60" style={{ color: '#48545A' }}>
          Game Edukasi untuk Siswa SD 🏫
        </p>
      </div>
    </div>
  )
}
