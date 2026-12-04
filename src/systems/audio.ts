import { useGameStore } from '../store/gameStore'

/**
 * Lightweight WebAudio manager — no external assets.
 * Generates child-friendly chimes/bloops with oscillators.
 * Volumes are read live from the game store settings.
 */

let ctx: AudioContext | null = null
let masterGain: GainNode | null = null
let musicGain: GainNode | null = null
let musicTimer: number | null = null

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext
}

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const win = window as WindowWithWebkitAudio
    const AC = window.AudioContext || win.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    masterGain = ctx.createGain()
    masterGain.gain.value = 1
    masterGain.connect(ctx.destination)
    musicGain = ctx.createGain()
    musicGain.gain.value = 0
    musicGain.connect(masterGain)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function volumes() {
  const { sfxVolume, musicVolume } = useGameStore.getState().settings
  return { sfx: sfxVolume, music: musicVolume }
}

interface ToneOpts {
  freq: number
  dur?: number
  type?: OscillatorType
  vol?: number
  delay?: number
  slideTo?: number
}

function tone({ freq, dur = 0.15, type = 'sine', vol = 0.5, delay = 0, slideTo }: ToneOpts) {
  const c = ensureCtx()
  if (!c || !masterGain) return
  const { sfx: sfxVol } = volumes()
  if (sfxVol <= 0) return

  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)

  const peak = vol * sfxVol
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain)
  gain.connect(masterGain)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

// ── Public SFX ──────────────────────────────────────────────────────────────
export const sfx = {
  click: () => tone({ freq: 520, dur: 0.08, type: 'triangle', vol: 0.35 }),

  cameraSwitch: () => tone({ freq: 620, dur: 0.09, type: 'sine', vol: 0.28, slideTo: 780 }),

  coin: () => {
    tone({ freq: 880, dur: 0.08, type: 'triangle', vol: 0.38 })
    tone({ freq: 1175, dur: 0.14, type: 'triangle', vol: 0.38, delay: 0.06 })
  },

  star: () => {
    tone({ freq: 659, dur: 0.09, type: 'sine', vol: 0.4 })
    tone({ freq: 880, dur: 0.1, type: 'sine', vol: 0.4, delay: 0.07 })
    tone({ freq: 1318, dur: 0.18, type: 'sine', vol: 0.4, delay: 0.14 })
  },

  fuelPickup: () => {
    tone({ freq: 392, dur: 0.1, type: 'sine', vol: 0.4, slideTo: 587 })
    tone({ freq: 659, dur: 0.16, type: 'triangle', vol: 0.35, delay: 0.09 })
  },

  coneHit: () => {
    tone({ freq: 240, dur: 0.12, type: 'triangle', vol: 0.35, slideTo: 150 })
  },

  pothole: () => {
    tone({ freq: 150, dur: 0.16, type: 'sine', vol: 0.42, slideTo: 85 })
  },

  bump: () => {
    tone({ freq: 190, dur: 0.18, type: 'triangle', vol: 0.4, slideTo: 110 })
  },

  correct: () => {
    tone({ freq: 523, dur: 0.12, type: 'triangle', vol: 0.5 })
    tone({ freq: 659, dur: 0.12, type: 'triangle', vol: 0.5, delay: 0.1 })
    tone({ freq: 784, dur: 0.22, type: 'triangle', vol: 0.5, delay: 0.2 })
  },

  wrong: () => {
    tone({ freq: 220, dur: 0.3, type: 'sawtooth', vol: 0.35, slideTo: 110 })
    tone({ freq: 180, dur: 0.35, type: 'square', vol: 0.2, delay: 0.12, slideTo: 90 })
  },

  refuel: () => {
    ;[330, 392, 494, 587].forEach((f, i) =>
      tone({ freq: f, dur: 0.14, type: 'sine', vol: 0.4, delay: i * 0.12 })
    )
  },

  arrive: () => {
    tone({ freq: 392, dur: 0.15, type: 'triangle', vol: 0.45 })
    tone({ freq: 523, dur: 0.15, type: 'triangle', vol: 0.45, delay: 0.12 })
    tone({ freq: 659, dur: 0.15, type: 'triangle', vol: 0.45, delay: 0.24 })
    tone({ freq: 784, dur: 0.3, type: 'triangle', vol: 0.5, delay: 0.36 })
  },

  achievement: () => {
    tone({ freq: 660, dur: 0.1, type: 'sine', vol: 0.4 })
    tone({ freq: 880, dur: 0.18, type: 'sine', vol: 0.4, delay: 0.1 })
  },

  engineStart: () => {
    tone({ freq: 140, dur: 0.4, type: 'sawtooth', vol: 0.25, slideTo: 200 })
  },

  nitro: () => {
    tone({ freq: 300, dur: 0.5, type: 'sawtooth', vol: 0.35, slideTo: 500 })
    tone({ freq: 150, dur: 0.6, type: 'triangle', vol: 0.25, delay: 0.1 })
  },

  powerUp: () => {
    tone({ freq: 523, dur: 0.08, type: 'sine', vol: 0.4 })
    tone({ freq: 659, dur: 0.08, type: 'sine', vol: 0.4, delay: 0.07 })
    tone({ freq: 784, dur: 0.1, type: 'sine', vol: 0.4, delay: 0.14 })
    tone({ freq: 1046, dur: 0.15, type: 'sine', vol: 0.4, delay: 0.22 })
  },
}

// ── Ambient music loop (soft pentatonic arpeggio) ───────────────────────────
const MELODY = [262, 330, 392, 523, 392, 330, 440, 349, 294, 392, 494, 392]

export function startMusic() {
  const c = ensureCtx()
  if (!c || !musicGain) return
  if (musicTimer !== null) return

  let step = 0
  musicGain.gain.value = volumes().music * 0.12

  musicTimer = window.setInterval(() => {
    const cc = ensureCtx()
    if (!cc || !musicGain) return
    const { music: m } = volumes()
    musicGain.gain.value = m * 0.12

    const freq = MELODY[step % MELODY.length]
    const t0 = cc.currentTime
    const osc = cc.createOscillator()
    const gain = cc.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1)
    osc.connect(gain)
    gain.connect(musicGain)
    osc.start(t0)
    osc.stop(t0 + 1.2)
    step++
  }, 600)
}

export function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer)
    musicTimer = null
  }
  if (musicGain) musicGain.gain.value = 0
}

export function setMusicVolume(v: number) {
  if (musicGain && ctx) {
    musicGain.gain.setTargetAtTime(v * 0.12, ctx.currentTime, 0.1)
  }
}
