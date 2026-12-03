import React, { useEffect } from 'react'
import { useGameStore } from '../../store/gameStore'
import { ACHIEVEMENTS } from '../../data/missions'
import { sfx } from '../../systems/audio'

export default function AchievementToast() {
  const showAchievement = useGameStore((s) => s.showAchievement)
  const dismissAchievement = useGameStore((s) => s.dismissAchievement)

  const achievement = showAchievement
    ? ACHIEVEMENTS.find((a) => a.id === showAchievement)
    : null

  useEffect(() => {
    if (achievement) {
      sfx.achievement()
      const t = setTimeout(dismissAchievement, 3500)
      return () => clearTimeout(t)
    }
  }, [achievement])

  if (!achievement) return null

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-scaleIn">
      <div className="bg-white rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-3 border-2"
        style={{ borderColor: '#FFE58A' }}>
        <span className="text-3xl">{achievement.icon}</span>
        <div>
          <p className="text-xs font-bold text-yellow-500">🏆 Pencapaian Terbuka!</p>
          <p className="font-black text-sm" style={{ color: '#29333A' }}>{achievement.name}</p>
          <p className="text-xs text-gray-500">{achievement.description}</p>
        </div>
      </div>
    </div>
  )
}
