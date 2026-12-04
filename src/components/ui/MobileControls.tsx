import React from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Camera, Fuel, Zap } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'

interface MobileControlsProps {
  onKeyDown: (key: string) => void
  onKeyUp: (key: string) => void
}

function TouchBtn({
  label,
  ariaLabel,
  bg,
  color = '#48545A',
  size = 'lg',
  onDown,
  onUp,
  children,
}: {
  label?: string
  ariaLabel: string
  bg: string
  color?: string
  size?: 'md' | 'lg'
  onDown: () => void
  onUp: () => void
  children?: React.ReactNode
}) {
  const dims = size === 'lg' ? 'w-16 h-16' : 'w-12 h-12'
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`${dims} rounded-2xl flex flex-col items-center justify-center font-black shadow-lg transition-transform active:scale-90 select-none`}
      style={{
        background: bg,
        color,
        border: '1.5px solid rgba(255,255,255,0.8)',
        backdropFilter: 'blur(8px)',
        touchAction: 'none',
        userSelect: 'none',
        fontFamily: 'Nunito, sans-serif',
      }}
      onTouchStart={(e) => {
        e.preventDefault()
        onDown()
      }}
      onTouchEnd={(e) => {
        e.preventDefault()
        onUp()
      }}
      onTouchCancel={(e) => {
        e.preventDefault()
        onUp()
      }}
      onMouseDown={onDown}
      onMouseUp={onUp}
      onMouseLeave={onUp}
    >
      {children}
      {label && <span className="text-[10px] font-black mt-0.5">{label}</span>}
    </button>
  )
}

export default function MobileControls({ onKeyDown, onKeyUp }: MobileControlsProps) {
  const gameState = useGameStore((s) => s.gameState)
  const cycleCameraMode = useGameStore((s) => s.cycleCameraMode)
  const activateNitro = useGameStore((s) => s.activateNitro)
  const nitroEnergy = useGameStore((s) => s.nitroEnergy)
  const nitroActive = useGameStore((s) => s.nitroActive)
  const nitroCooldown = useGameStore((s) => s.nitroCooldown)
  const isNearSpbu = gameState === 'APPROACHING_STATION'

  const canUseNitro = nitroEnergy >= 30 && nitroCooldown <= 0 && !nitroActive

  return (
    <div className="fixed inset-x-0 bottom-4 px-4 z-30 md:hidden flex items-end justify-between pointer-events-none select-none">
      {/* Left: Large steering buttons */}
      <div className="flex gap-3 pointer-events-auto">
        <TouchBtn
          ariaLabel="Belok Kiri"
          bg="rgba(255,255,255,0.88)"
          onDown={() => onKeyDown('a')}
          onUp={() => onKeyUp('a')}
        >
          <ArrowLeft size={26} strokeWidth={2.8} />
        </TouchBtn>
        <TouchBtn
          ariaLabel="Belok Kanan"
          bg="rgba(255,255,255,0.88)"
          onDown={() => onKeyDown('d')}
          onUp={() => onKeyUp('d')}
        >
          <ArrowRight size={26} strokeWidth={2.8} />
        </TouchBtn>
      </div>

      {/* Right: Camera / Interact + Gas / Brake pedals */}
      <div className="flex flex-col items-end gap-2.5 pointer-events-auto">
        <div className="flex gap-2.5">
          <button
            type="button"
            aria-label="Nitro Boost"
            disabled={!canUseNitro}
            onClick={() => {
              if (activateNitro()) {
                sfx.nitro()
              }
            }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg active:scale-90 disabled:opacity-40"
            style={{
              background: nitroActive
                ? 'linear-gradient(135deg, #F6D982, #E8B840)'
                : canUseNitro
                ? 'rgba(246,217,130,0.95)'
                : 'rgba(255,255,255,0.75)',
              border: `1.5px solid ${nitroActive ? '#E8B840' : canUseNitro ? '#F6D982' : '#DDE2E0'}`,
              color: nitroActive ? '#FFFFFF' : '#48545A',
              cursor: canUseNitro ? 'pointer' : 'not-allowed',
            }}
          >
            <Zap size={20} strokeWidth={2.4} fill={nitroActive ? '#FFFFFF' : 'none'} />
          </button>

          <button
            type="button"
            aria-label="Ganti Mode Kamera"
            onClick={() => {
              sfx.cameraSwitch()
              cycleCameraMode()
            }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg active:scale-90"
            style={{
              background: 'rgba(255,255,255,0.9)',
              border: '1.5px solid #85B8D1',
              color: '#48545A',
            }}
          >
            <Camera size={20} color="#5A9ABF" strokeWidth={2.4} />
          </button>

          <TouchBtn
            ariaLabel="Interaksi SPBU"
            size="md"
            bg={isNearSpbu ? '#F6D982' : 'rgba(255,255,255,0.85)'}
            color="#48545A"
            onDown={() => onKeyDown('e')}
            onUp={() => onKeyUp('e')}
          >
            <Fuel size={20} strokeWidth={2.4} />
          </TouchBtn>
        </div>

        <div className="flex gap-3">
          <TouchBtn
            ariaLabel="Rem atau Mundur"
            label="Mundur"
            bg="rgba(232,140,135,0.92)"
            color="#FFFFFF"
            onDown={() => onKeyDown('s')}
            onUp={() => onKeyUp('s')}
          >
            <ArrowDown size={22} strokeWidth={2.8} />
          </TouchBtn>
          <TouchBtn
            ariaLabel="Gas Maju"
            label="Maju"
            bg="rgba(168,205,187,0.95)"
            color="#FFFFFF"
            onDown={() => onKeyDown('w')}
            onUp={() => onKeyUp('w')}
          >
            <ArrowUp size={22} strokeWidth={2.8} />
          </TouchBtn>
        </div>
      </div>
    </div>
  )
}
