import React, { useEffect, useState } from 'react'
import { Star, Coins, Trophy } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { sfx } from '../../systems/audio'

export default function MissionComplete() {
  const gameState    = useGameStore((s) => s.gameState)
  const missions     = useGameStore((s) => s.missions)
  const setGameState = useGameStore((s) => s.setGameState)
  const addXP        = useGameStore((s) => s.addXP)
  const addCoins     = useGameStore((s) => s.addCoins)
  const progress     = useGameStore((s) => s.progress)

  const [rewarded,   setRewarded]   = useState(false)
  const [showStars,  setShowStars]  = useState(false)

  const lastCompleted = missions.slice().reverse().find((m) => m.completed)
  const destination   = lastCompleted ? DESTINATIONS.find((d) => d.id === lastCompleted.destinationId) : null
  const allDone       = missions.every((m) => m.completed)

  useEffect(() => {
    if (gameState === 'MISSION_COMPLETE' && destination && !rewarded) {
      setRewarded(true)
      addXP(destination.xpReward)
      addCoins(destination.coinReward)
      sfx.arrive()
      setTimeout(() => setShowStars(true), 400)
    }
  }, [gameState])

  if (gameState !== 'MISSION_COMPLETE') return null

  const handleContinue = () => {
    sfx.click()
    setRewarded(false)
    setShowStars(false)
    setGameState('PLAYING')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div
          className="rounded-3xl shadow-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(221,226,224,0.6)' }}
        >

          {/* Header */}
          <div
            className="px-6 pt-8 pb-5 text-center"
            style={{
              background: 'linear-gradient(135deg, rgba(246,217,130,0.25), rgba(246,217,130,0.08))',
              borderBottom: '1px solid rgba(246,217,130,0.3)',
            }}
          >
            {/* Stars */}
            <div className="flex justify-center gap-3 mb-4 h-10">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="text-3xl"
                  style={{
                    display: 'inline-block',
                    animation: showStars ? `starSpin 0.6s ease-out ${i * 0.2}s forwards` : 'none',
                    opacity: showStars ? 1 : 0,
                    transform: 'scale(0)',
                  }}
                >
                  ⭐
                </span>
              ))}
            </div>
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="text-2xl font-black" style={{ color: '#48545A' }}>
              {allDone ? 'Semua Misi Selesai!' : 'Misi Selesai!'}
            </h2>
            {destination && (
              <p className="text-sm font-semibold mt-1" style={{ color: '#7A9099' }}>
                Kamu telah tiba di {destination.name}!
              </p>
            )}
          </div>

          {/* Rewards */}
          {destination && (
            <div className="px-6 py-5">
              <p className="text-center font-black text-sm mb-4" style={{ color: '#48545A' }}>
                Hadiah Didapat
              </p>
              <div className="flex gap-3 justify-center">
                {[
                  { Icon: Star,   value: `+${destination.xpReward}`,   label: 'XP',      bg: 'rgba(246,217,130,0.2)', border: 'rgba(246,217,130,0.4)', color: '#F6D982' },
                  { Icon: Coins,  value: `+${destination.coinReward}`,  label: 'Koin',    bg: 'rgba(168,205,187,0.2)', border: 'rgba(168,205,187,0.4)', color: '#A8CDBB' },
                  { Icon: Trophy, value: '3',                           label: 'Bintang', bg: 'rgba(133,184,209,0.2)', border: 'rgba(133,184,209,0.4)', color: '#85B8D1' },
                ].map(({ Icon, value, label, bg, border, color }) => (
                  <div
                    key={label}
                    className="flex-1 rounded-2xl p-3 text-center"
                    style={{ background: bg, border: `1.5px solid ${border}` }}
                  >
                    <Icon size={20} color={color} strokeWidth={2} style={{ display: 'block', margin: '0 auto 4px' }} />
                    <p className="font-black text-lg" style={{ color: '#48545A' }}>{value}</p>
                    <p className="text-xs font-semibold" style={{ color: '#7A9099' }}>{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl p-2.5 text-center" style={{ background: 'rgba(248,249,248,0.8)' }}>
                <p className="text-xs font-semibold" style={{ color: '#7A9099' }}>
                  Total: ⭐ {progress.xp} XP · 🪙 {progress.coins} Koin
                </p>
              </div>
            </div>
          )}

          {/* CTA */}
          <div className="px-6 pb-6">
            {allDone ? (
              <div>
                <div className="text-center mb-4">
                  <p className="text-3xl mb-2">🏆</p>
                  <p className="font-black" style={{ color: '#48545A' }}>
                    Kamu Penjelajah Terbaik EDUCITY!
                  </p>
                  <p className="text-sm mt-1" style={{ color: '#7A9099' }}>
                    Semua misi telah diselesaikan dengan luar biasa!
                  </p>
                </div>
                <button
                  onClick={handleContinue}
                  className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg, #F6D982, #E8B840)' }}
                >
                  🎊 Luar Biasa!
                </button>
              </div>
            ) : (
              <button
                onClick={handleContinue}
                className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)' }}
              >
                🗺️ Misi Berikutnya!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
