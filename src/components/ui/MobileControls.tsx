import React from 'react'

interface MobileControlsProps {
  onKeyDown: (key: string) => void
  onKeyUp: (key: string) => void
}

function ControlBtn({
  label,
  onDown,
  onUp,
}: {
  label: string
  onDown: () => void
  onUp: () => void
}) {
  return (
    <button
      className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg transition-all active:scale-90 select-none"
      style={{ background: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(8px)', userSelect: 'none' }}
      onTouchStart={(e) => { e.preventDefault(); onDown() }}
      onTouchEnd={(e) => { e.preventDefault(); onUp() }}
      onMouseDown={onDown}
      onMouseUp={onUp}
      onMouseLeave={onUp}>
      {label}
    </button>
  )
}

export default function MobileControls({ onKeyDown, onKeyUp }: MobileControlsProps) {
  return (
    <div className="fixed bottom-24 left-4 z-30 md:hidden select-none">
      <div className="flex flex-col items-center gap-2">
        {/* Up */}
        <ControlBtn label="↑" onDown={() => onKeyDown('w')} onUp={() => onKeyUp('w')} />
        {/* Middle row */}
        <div className="flex gap-2">
          <ControlBtn label="←" onDown={() => onKeyDown('a')} onUp={() => onKeyUp('a')} />
          <ControlBtn label="↓" onDown={() => onKeyDown('s')} onUp={() => onKeyUp('s')} />
          <ControlBtn label="→" onDown={() => onKeyDown('d')} onUp={() => onKeyUp('d')} />
        </div>
      </div>

      {/* Interact button */}
      <div className="fixed bottom-24 right-4">
        <ControlBtn label="E" onDown={() => onKeyDown('e')} onUp={() => onKeyUp('e')} />
      </div>
    </div>
  )
}
