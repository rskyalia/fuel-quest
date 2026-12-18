import React, { useEffect, useRef, useState } from 'react'
import {
  Star,
  CircleDollarSign,
  Trophy,
  MapPin,
  ArrowRight,
  PartyPopper,
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { sfx } from '../../systems/audio'

const panelStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.97)',
  border: '1px solid rgba(221,226,224,0.6)',
  borderRadius: 24,
  overflow: 'hidden',
  boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
  fontFamily: 'Nunito, sans-serif',
}

function StarBurst({ show, index }: { show: boolean; index: number }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 36,
        height: 36,
      }}
    >
      <Star
        size={28}
        color="#F6D982"
        strokeWidth={1.5}
        fill={show ? '#F6D982' : 'none'}
        style={{
          animation: show ? `starSpin 0.6s ease-out ${index * 0.2}s forwards` : 'none',
          opacity: show ? 1 : 0,
          transform: show ? undefined : 'scale(0)',
          transition: 'opacity 0.2s',
          filter: show ? 'drop-shadow(0 2px 6px rgba(246,217,130,0.6))' : 'none',
        }}
      />
    </div>
  )
}

export default function MissionComplete() {
  const gameState = useGameStore((s) => s.gameState)
  const missions = useGameStore((s) => s.missions)
  const setGameState = useGameStore((s) => s.setGameState)
  const addXP = useGameStore((s) => s.addXP)
  const addCoins = useGameStore((s) => s.addCoins)
  const progress = useGameStore((s) => s.progress)

  const runId = useGameStore(s => s.runId)
  const rewardedMissionIdRef = useRef<string | null>(null)
  const [showStars, setShowStars] = useState(false)

  const lastCompleted = missions[progress.completedMissions.length - 1]
  const destination = lastCompleted
    ? DESTINATIONS.find((d) => d.id === lastCompleted.destinationId)
    : null
  const allDone = missions.every((m) => m.completed)

  useEffect(() => {
    if (gameState !== 'MISSION_COMPLETE' || !lastCompleted || !destination) return
    if (rewardedMissionIdRef.current !== runId + lastCompleted.id) {
      rewardedMissionIdRef.current = runId + lastCompleted.id
      addXP(destination.xpReward)
      addCoins(destination.coinReward)
      sfx.arrive()
    }
    const timer = window.setTimeout(() => setShowStars(true), 350)
    return () => clearTimeout(timer)
  }, [runId, gameState, lastCompleted, destination, addXP, addCoins])

  if (gameState !== 'MISSION_COMPLETE') return null

  const handleContinue = () => {
    sfx.click()
    setShowStars(false)
    setGameState('PLAYING')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(72,84,90,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div className="animate-scaleIn w-full max-w-sm mx-4">
        <div style={panelStyle}>
          <div
            style={{
              padding: '28px 24px 20px',
              textAlign: 'center',
              background: 'linear-gradient(135deg, rgba(246,217,130,0.22), rgba(246,217,130,0.06))',
              borderBottom: '1px solid rgba(246,217,130,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 16 }}>
              {[0, 1, 2].map((i) => (
                <StarBurst key={i} show={showStars} index={i} />
              ))}
            </div>

            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                background: 'rgba(246,217,130,0.18)',
                border: '2px solid rgba(246,217,130,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px',
              }}
            >
              <PartyPopper size={30} color="#E8B840" strokeWidth={1.8} />
            </div>

            <h2 style={{ fontWeight: 900, fontSize: 22, color: '#48545A', marginBottom: 4 }}>
              {allDone ? 'Semua Misi Selesai!' : 'Misi Selesai!'}
            </h2>

            {destination && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 4 }}>
                <MapPin size={13} color="#E88C87" strokeWidth={2.5} />
                <p style={{ fontSize: 13, fontWeight: 700, color: '#7A9099' }}>
                  {progress.completedMissions.length} / {missions.length} misi · Tiba di {destination.name}
                </p>
              </div>
            )}
          </div>

          {destination && (
            <div style={{ padding: '20px 24px' }}>
              <p
                style={{
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: 12,
                  color: '#9AABAF',
                  letterSpacing: '0.08em',
                  marginBottom: 14,
                  textTransform: 'uppercase',
                }}
              >
                Hadiah Didapat
              </p>

              <div style={{ display: 'flex', gap: 10 }}>
                {[
                  { Icon: Star, value: `+${destination.xpReward}`, label: 'XP', bg: 'rgba(246,217,130,0.18)', border: '#F6D98240', color: '#E8B840', fill: '#F6D982' },
                  { Icon: CircleDollarSign, value: `+${destination.coinReward}`, label: 'Koin', bg: 'rgba(168,205,187,0.18)', border: '#A8CDBB40', color: '#7BB89E', fill: undefined },
                  { Icon: Trophy, value: '3', label: 'Bintang', bg: 'rgba(133,184,209,0.18)', border: '#85B8D140', color: '#5A9ABF', fill: undefined },
                ].map(({ Icon, value, label, bg, border, color, fill }) => (
                  <div
                    key={label}
                    style={{
                      flex: 1,
                      borderRadius: 16,
                      padding: '12px 8px',
                      textAlign: 'center',
                      background: bg,
                      border: `1.5px solid ${border}`,
                    }}
                  >
                    <Icon
                      size={22}
                      color={color}
                      strokeWidth={1.8}
                      fill={fill ?? 'none'}
                      style={{ display: 'block', margin: '0 auto 6px' }}
                    />
                    <p style={{ fontWeight: 900, fontSize: 18, color: '#48545A', lineHeight: 1 }}>{value}</p>
                    <p style={{ fontSize: 10, fontWeight: 700, color: '#9AABAF', marginTop: 2 }}>{label}</p>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 12,
                  borderRadius: 12,
                  padding: '8px 12px',
                  background: 'rgba(248,249,248,0.9)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#7A9099', fontWeight: 700 }}>
                  <Star size={11} color="#F6D982" fill="#F6D982" strokeWidth={1} />
                  Total: {progress.xp} XP
                </span>
                <div style={{ width: 1, height: 12, background: '#DDE2E0' }} />
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#7A9099', fontWeight: 700 }}>
                  <CircleDollarSign size={11} color="#A8CDBB" strokeWidth={1.8} />
                  {progress.coins} Koin
                </span>
              </div>
            </div>
          )}

          <div style={{ padding: '0 24px 24px' }}>
            {allDone ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 16,
                      background: 'rgba(133,184,209,0.15)',
                      border: '2px solid rgba(133,184,209,0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 10px',
                    }}
                  >
                    <Trophy size={26} color="#85B8D1" strokeWidth={1.6} />
                  </div>
                  <p style={{ fontWeight: 900, fontSize: 16, color: '#48545A' }}>
                    Kamu Penjelajah Terbaik EDUCITY!
                  </p>
                  <p style={{ fontSize: 12, color: '#7A9099', marginTop: 4 }}>
                    Semua misi telah diselesaikan dengan luar biasa!
                  </p>
                </div>
                <button
                  onClick={handleContinue}
                  style={{
                    width: '100%',
                    padding: '14px 0',
                    borderRadius: 16,
                    background: 'linear-gradient(135deg, #F6D982, #E8B840)',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 17,
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 4px 16px rgba(246,217,130,0.4)',
                  }}
                >
                  <PartyPopper size={18} strokeWidth={2} /> Luar Biasa!
                </button>
              </>
            ) : (
              <button
                onClick={handleContinue}
                style={{
                  width: '100%',
                  padding: '14px 0',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #A8CDBB, #7BB89E)',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 17,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 4px 16px rgba(168,205,187,0.4)',
                }}
              >
                Misi Berikutnya <ArrowRight size={17} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
