import React, { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

export default function MainMenu() {
  const startGame = useGameStore((s) => s.startGame)
  const [screen, setScreen] = useState<'main' | 'howto' | 'settings'>('main')
  const settings = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const handleStart = () => {
    sfx.click()
    sfx.engineStart()
    startGame()
  }

  if (screen === 'howto') {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50"
        style={{ background: 'linear-gradient(135deg, #A9D9EE 0%, #A8DCC7 100%)' }}>
        <div className="animate-scaleIn bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4">
          <h2 className="text-2xl font-black text-center mb-6" style={{ color: '#29333A' }}>
            🎮 Cara Bermain
          </h2>
          <div className="space-y-4 text-sm" style={{ color: '#29333A' }}>
            <div className="flex gap-3 items-start bg-blue-50 rounded-2xl p-3">
              <span className="text-2xl">🚗</span>
              <div>
                <p className="font-bold">Kendalikan Mobil</p>
                <p className="text-gray-600">Gunakan <strong>W/A/S/D</strong> atau tombol panah untuk bergerak. Di HP, gunakan tombol arah di layar.</p>
              </div>
            </div>
            <div className="flex gap-3 items-start bg-yellow-50 rounded-2xl p-3">
              <span className="text-2xl">⛽</span>
              <div>
                <p className="font-bold">Isi Bensin</p>
                <p className="text-gray-600">Dekati SPBU dan tekan <strong>E</strong> untuk mengisi bensin. Jawab soal dengan benar!</p>
              </div>
            </div>
            <div className="flex gap-3 items-start bg-green-50 rounded-2xl p-3">
              <span className="text-2xl">🏫</span>
              <div>
                <p className="font-bold">Selesaikan Misi</p>
                <p className="text-gray-600">Ikuti penanda navigasi dan kunjungi semua destinasi untuk menyelesaikan misi.</p>
              </div>
            </div>
            <div className="flex gap-3 items-start bg-red-50 rounded-2xl p-3">
              <span className="text-2xl">💡</span>
              <div>
                <p className="font-bold">Jawab Soal</p>
                <p className="text-gray-600">Jika jawaban salah, mobil mogok. Klik <strong>Coba Lagi</strong> untuk mencoba soal baru.</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setScreen('main')}
            className="mt-6 w-full py-3 rounded-2xl font-bold text-white text-lg transition-all active:scale-95"
            style={{ background: 'linear-gradient(135deg, #A8DCC7, #5BC49A)' }}>
            Mengerti! ✓
          </button>
        </div>
      </div>
    )
  }

  if (screen === 'settings') {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50"
        style={{ background: 'linear-gradient(135deg, #A9D9EE 0%, #A8DCC7 100%)' }}>
        <div className="animate-scaleIn bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4">
          <h2 className="text-2xl font-black text-center mb-6" style={{ color: '#29333A' }}>
            ⚙️ Pengaturan
          </h2>
          <div className="space-y-5">
            <div>
              <label className="font-bold text-sm mb-2 block" style={{ color: '#29333A' }}>
                🎵 Volume Musik: {Math.round(settings.musicVolume * 100)}%
              </label>
              <input type="range" min="0" max="1" step="0.1" value={settings.musicVolume}
                onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
                className="w-full accent-teal-400" />
            </div>
            <div>
              <label className="font-bold text-sm mb-2 block" style={{ color: '#29333A' }}>
                🔊 Volume Efek Suara: {Math.round(settings.sfxVolume * 100)}%
              </label>
              <input type="range" min="0" max="1" step="0.1" value={settings.sfxVolume}
                onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
                className="w-full accent-teal-400" />
            </div>
            <div>
              <label className="font-bold text-sm mb-2 block" style={{ color: '#29333A' }}>
                🖥️ Kualitas Grafis
              </label>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button key={q}
                    onClick={() => updateSettings({ graphicsQuality: q })}
                    className={`flex-1 py-2 rounded-xl font-bold text-sm capitalize transition-all ${settings.graphicsQuality === q ? 'text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}
                    style={settings.graphicsQuality === q ? { background: 'linear-gradient(135deg, #A9D9EE, #6BB5D8)' } : {}}>
                    {q === 'low' ? 'Rendah' : q === 'medium' ? 'Sedang' : 'Tinggi'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => setScreen('main')}
            className="mt-6 w-full py-3 rounded-2xl font-bold text-white text-lg transition-all active:scale-95"
            style={{ background: 'linear-gradient(135deg, #A9D9EE, #6BB5D8)' }}>
            Simpan ✓
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 modal-backdrop"
      style={{ background: 'linear-gradient(135deg, rgba(169,217,238,0.82) 0%, rgba(168,220,199,0.78) 50%, rgba(255,229,138,0.72) 100%)', backdropFilter: 'blur(4px)' }}>
      {/* Decorative circles */}
      <div className="absolute top-10 left-10 w-32 h-32 rounded-full opacity-20 animate-bounce-slow"
        style={{ background: '#F28D82' }} />
      <div className="absolute bottom-20 right-16 w-24 h-24 rounded-full opacity-20 animate-float"
        style={{ background: '#A8DCC7' }} />
      <div className="absolute top-1/3 right-8 w-16 h-16 rounded-full opacity-20 animate-bounce-slow"
        style={{ background: '#FFE58A', animationDelay: '0.5s' }} />

      <div className="animate-scaleIn text-center px-6 max-w-sm w-full">
        {/* Logo */}
        <div className="mb-6 animate-float">
          <div className="inline-block bg-white rounded-3xl px-8 py-6 shadow-2xl">
            <div className="text-6xl mb-2">⛽</div>
            <h1 className="text-4xl font-black tracking-tight" style={{ color: '#29333A' }}>
              FUEL QUEST
            </h1>
            <p className="text-sm font-bold mt-1" style={{ color: '#6BB5D8' }}>
              Learn, Drive & Explore!
            </p>
          </div>
        </div>

        {/* Tagline */}
        <p className="text-white font-bold text-lg mb-8 drop-shadow-md">
          Jelajahi kota, jawab soal, dan isi bensin! 🚗
        </p>

        {/* Buttons */}
        <div className="space-y-3">
          <button
            onClick={handleStart}
            className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:shadow-xl hover:-translate-y-1"
            style={{ background: 'linear-gradient(135deg, #F28D82, #E8604A)' }}>
            🎮 Mulai Bermain
          </button>
          <button
            onClick={() => { sfx.click(); setScreen('howto') }}
            className="w-full py-3 rounded-2xl font-bold text-lg text-white shadow-md transition-all active:scale-95 hover:-translate-y-0.5"
            style={{ background: 'rgba(255,255,255,0.3)', backdropFilter: 'blur(8px)' }}>
            📖 Cara Bermain
          </button>
          <button
            onClick={() => { sfx.click(); setScreen('settings') }}
            className="w-full py-3 rounded-2xl font-bold text-lg text-white shadow-md transition-all active:scale-95 hover:-translate-y-0.5"
            style={{ background: 'rgba(255,255,255,0.3)', backdropFilter: 'blur(8px)' }}>
            ⚙️ Pengaturan
          </button>
        </div>

        {/* Footer */}
        <p className="mt-8 text-white text-xs opacity-70">
          Game Edukasi untuk Siswa SD 🏫
        </p>
      </div>
    </div>
  )
}
