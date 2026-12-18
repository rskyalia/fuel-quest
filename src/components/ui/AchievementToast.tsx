import React, { useEffect } from 'react'
import { Car, Brain, Fuel, Map, Navigation, Award } from 'lucide-react'
import type { FC, SVGProps } from 'react'
import { useGameStore } from '../../store/gameStore'
import { ACHIEVEMENTS } from '../../data/missions'
import { sfx } from '../../systems/audio'

type LIcon = FC<{ size?: number; color?: string; strokeWidth?: number } & SVGProps<SVGSVGElement>>

const ICON_MAP: Record<string, LIcon> = {
  car: Car as LIcon,
  brain: Brain as LIcon,
  fuel: Fuel as LIcon,
  map: Map as LIcon,
  navigation: Navigation as LIcon,
}

export default function AchievementToast() {
  const showAchievement = useGameStore((s) => s.showAchievement)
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
  }, [achievement, dismissAchievement])

  const inMenu = useGameStore(s => s.gameState === 'MAIN_MENU')
  if (!achievement || inMenu) return null

  const Icon = (ICON_MAP[achievement.icon] ?? Award) as LIcon

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 fq-achievement animate-scaleIn pointer-events-none">
      <div
        style={{
          background: 'rgba(255,255,255,0.97)',
          border: '1.5px solid rgba(246,217,130,0.6)',
          borderRadius: 14,
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 0 0 4px rgba(246,217,130,0.15)',
          fontFamily: 'Nunito, sans-serif',
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'rgba(246,217,130,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={18} color="#C4932A" strokeWidth={2.5} />
        </div>
        <div>
          <p style={{ fontSize: 10, fontWeight: 900, color: '#C4932A' }}>Pencapaian Terbuka!</p>
          <p style={{ fontSize: 13, fontWeight: 900, color: '#48545A' }}>{achievement.name}</p>

        </div>
        <Award size={16} color="#F6D982" strokeWidth={2} />
      </div>
    </div>
  )
}
