import React, { useEffect } from 'react'
import { useGameStore } from '../../store/gameStore'
import { ACHIEVEMENTS } from '../../data/missions'
import { sfx } from '../../systems/audio'

export default function AchievementToast() {
  const showAchievement  = useGameStore((s) => s.showAchievement)
  const dismissAchievement = useGameStore((s) => s.dismissAchievement)

  const achievement = showAchievement
    ? ACHIEVEMENTS.find((a) => a.id === showAchievement)
    : null

  useEffect(() => {
    if (achievement) {
      sfx.achievement()
      const t = setTimeout(dismissAchievement, 3800)
      return () => clearTimeout(t)
    }
  }, [achievement])

  if (!achievement) return null

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-scaleIn pointer-events-none">
      <div
        className="rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-3"
        style={{
          background: 'rgba(255,255,255,0.97)',
          border: '1.5px solid rgba(246,217,130,0.6)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 0 0 4px rgba(246,217,130,0.15)',
        }}
      >
        <span className="text-3xl">{achievement.icon}</span>
        <div>
          <p className="text-xs font-black" style={{ color: '#C4932A' }}>🏆 Pencapaian Terbuka!</p>
          <p className="font-black text-sm" style={{ color: '#48545A' }}>{achievement.name}</p>
          <p className="text-xs" style={{ color: '#7A9099' }}>{achievement.description}</p>
        </div>
      </div>
    </div>
  )
}
