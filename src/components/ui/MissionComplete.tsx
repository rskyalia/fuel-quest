import React, { useEffect, useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { sfx } from '../../systems/audio'

export default function MissionComplete() {
  const gameState = useGameStore((s) => s.gameState)
  const missions = useGameStore((s) => s.missions)
  const setGameState = useGameStore((s) => s.setGameState)
  const addXP = useGameStore((s) => s.addXP)
  const addCoins = useGameStore((s) => s.addCoins)
  const progress = useGameStore((s) => s.progress)

  const [rewarded, setRewarded] = useState(false)
  const [showStars, setShowStars] = useState(false)

  // Find the last completed mission
  const lastCompleted = missions.slice().reverse().find((m) => m.completed)
  const destination = lastCompleted
    ? DESTINATIONS.find((d) => d.id === lastCompleted.destinationId)
    : null

  const allDone = missions.every((m) => m.completed)
  const hasNext = missions.some((m) => !m.completed)

  useEffect(() => {
    if (gameState === 'MISSION_COMPLETE' && destination && !rewarded) {
      setRewarded(true)
      addXP(destination.xpReward)
      addCoins(destination.coinReward)
      sfx.arrive()
      setTimeout(() => setShowStars(true), 500)
    }
  }, [gameState])

  if (gameState !== 'MISSION_COMPLETE') return null

  const handleContinue = () => {
    setRewarded(false)
    setShowStars(false)
    setGameState('PLAYING')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop"
      style={{ background: 'rgba(41,51,58,0.65)' }}>
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-6 pt-8 pb-5 text-center"
            style={{ background: 'linear-gradient(135deg, #FFE58A, #FFD000)' }}>
            {/* Stars */}
            <div className="flex justify-center gap-3 mb-3">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="text-4xl"
                  style={{
                    animation: showStars ? `starSpin 0.6s ease-out ${i * 0.2}s forwards` : 'none',
                    opacity: showStars ? 1 : 0,
                    transform: 'scale(0)',
                  }}>
                  ⭐
                </span>
              ))}
            </div>
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="text-2xl font-black" style={{ color: '#29333A' }}>Misi Selesai!</h2>
            {destination && (
              <p className="text-sm font-bold mt-1 text-gray-600">
                Kamu telah tiba di {destination.name}!
              </p>
            )}
          </div>

          {/* Rewards */}
          {destination && (
            <div className="px-6 py-5">
              <p className="text-center font-black mb-4" style={{ color: '#29333A' }}>
                🎁 Hadiah Didapat:
              </p>
              <div className="flex gap-3 justify-center">
                <div className="flex-1 rounded-2xl p-4 text-center"
                  style={{ background: '#FFE58A' + '50' }}>
                  <p className="text-2xl">⭐</p>
                  <p className="font-black text-lg" style={{ color: '#29333A' }}>
                    +{destination.xpReward}
                  </p>
                  <p className="text-xs text-gray-500 font-bold">XP</p>
                </div>
                <div className="flex-1 rounded-2xl p-4 text-center"
                  style={{ background: '#A8DCC7' + '50' }}>
                  <p className="text-2xl">🪙</p>
                  <p className="font-black text-lg" style={{ color: '#29333A' }}>
                    +{destination.coinReward}
                  </p>
                  <p className="text-xs text-gray-500 font-bold">Koin</p>
                </div>
                <div className="flex-1 rounded-2xl p-4 text-center"
                  style={{ background: '#A9D9EE' + '50' }}>
                  <p className="text-2xl">🌟</p>
                  <p className="font-black text-lg" style={{ color: '#29333A' }}>3</p>
                  <p className="text-xs text-gray-500 font-bold">Bintang</p>
                </div>
              </div>

              {/* Total stats */}
              <div className="mt-4 rounded-2xl p-3 text-center"
                style={{ background: '#F7F8F7' }}>
                <p className="text-xs font-bold text-gray-500">
                  Total: ⭐ {progress.xp} XP · 🪙 {progress.coins} Koin
                </p>
              </div>
            </div>
          )}

          {/* Action */}
          <div className="px-6 pb-6">
            {allDone ? (
              <div>
                <div className="text-center mb-4">
                  <p className="text-2xl mb-1">🏆</p>
                  <p className="font-black" style={{ color: '#29333A' }}>Semua Misi Selesai!</p>
                  <p className="text-sm text-gray-500">Kamu adalah penjelajah EDUCITY terbaik!</p>
                </div>
                <button
                  onClick={handleContinue}
                  className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95"
                  style={{ background: 'linear-gradient(135deg, #FFE58A, #FFD000)' }}>
                  🎊 Selesai!
                </button>
              </div>
            ) : (
              <button
                onClick={handleContinue}
                className="w-full py-4 rounded-2xl font-black text-xl text-white shadow-lg transition-all active:scale-95 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #A8DCC7, #5BC49A)' }}>
                🗺️ Misi Berikutnya!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
