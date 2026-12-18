import { useEffect, useState } from 'react'
import { Fuel, Star, CircleDollarSign, Pause, AlertTriangle, Navigation, ChevronDown, Camera, RotateCcw, Keyboard, Zap } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { sfx } from '../../systems/audio'
import { carPositionRef } from '../../systems/vehicleState'
import { DESTINATIONS } from '../../data/missions'
import './HUD.css'

function VehicleMeters() {
  const fuel = useGameStore(s => Math.ceil(s.fuel * 100 / s.maxFuel))
  const nitro = useGameStore(s => Math.round(s.nitroEnergy))
  const cooldown = useGameStore(s => Math.ceil(s.nitroCooldown))
  const active = useGameStore(s => s.nitroActive)
  const warning = fuel <= 10 ? 'critical' : fuel <= 25 ? 'low' : ''
  return (
    <div className="hud-meters hud-glass">
      <div className={warning} title="Bensin">
        {warning ? <AlertTriangle /> : <Fuel />}
        <span>Bensin</span><i><b style={{width: fuel + '%'}} /></i><strong>{fuel}%</strong>
      </div>
      <div className={active ? 'boost' : 'nitro'} title="Nitro">
        <Zap fill={active ? 'currentColor' : 'none'} /><span>Nitro</span>
        <i><b style={{width: (cooldown ? (8 - cooldown) * 12.5 : nitro) + '%'}} /></i>
        <strong>{cooldown ? cooldown + ' d' : nitro + '%'}</strong>
      </div>
      {warning && <small role="status">{fuel <= 10 ? 'Bensin hampir habis!' : 'Cari SPBU terdekat'}</small>}
    </div>
  )
}

export default function HUD() {
  const progress = useGameStore(s => s.progress)
  const missions = useGameStore(s => s.missions)
  const gameState = useGameStore(s => s.gameState)
  const canRefuel = useGameStore(s => s.fuel < s.maxFuel)
  const camera = useGameStore(s => s.settings.cameraMode === 'chase' ? 'Normal' : 'Tinggi')
  const notice = useGameStore(s => s.notifications.at(-1))
  const dismiss = useGameStore(s => s.dismissNotification)
  const [expanded, setExpanded] = useState<'mission' | 'keys' | null>(null)
  const [distance, setDistance] = useState(0)
  const mission = missions[progress.currentMissionIndex]
  const destination = DESTINATIONS.find(d => d.id === mission?.destinationId)

  useEffect(() => {
    const refresh = () => {
      if (destination) setDistance(Math.round(carPositionRef.current.distanceTo(destination.position)))
    }
    const id = window.setInterval(refresh, 200)
    return () => clearInterval(id)
  }, [destination])

  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => dismiss(notice.id), 2400)
    return () => window.clearTimeout(id)
  }, [notice, dismiss])

  useEffect(() => {
    if (!expanded) return
    const timer = window.setTimeout(() => setExpanded(null), 6000)
    return () => window.clearTimeout(timer)
  }, [expanded])

  function toggle(section: 'mission' | 'keys') {
    setExpanded(open => open === section ? null : section)
  }

  if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return null
  return (
    <div className="fq-hud">
      <VehicleMeters />
      <div className="hud-tools">
        <div className="hud-score hud-glass">
          <Star fill="currentColor" />{progress.xp} XP
          <CircleDollarSign aria-label="Koin" />{progress.coins}
        </div>
        <div className="hud-actions hud-glass">
          <button aria-label={'Ganti kamera, posisi ' + camera} title={'Kamera ' + camera + ' (C)'} onClick={() => {
            sfx.cameraSwitch()
            useGameStore.getState().cycleCameraMode()
          }}><Camera /><span>{camera}</span></button>
          <button aria-label="Reset kamera" title="Kembalikan posisi kamera" onClick={() => {
            sfx.click()
            useGameStore.getState().triggerCameraReset()
          }}><RotateCcw /></button>
          <button aria-label="Jeda permainan" title="Jeda (Esc)" onClick={() => {
            sfx.click()
            useGameStore.getState().pauseGame()
          }}><Pause fill="currentColor" /></button>
        </div>
      </div>
      {mission?.active && <div className="hud-mission hud-glass">
        <button aria-expanded={expanded === 'mission'} onClick={() => toggle('mission')}>
          <Navigation fill="currentColor" />
          <span><small>Misi {progress.currentMissionIndex + 1} / {missions.length}</small>
            <strong>{mission.title}</strong></span>
          <b>{distance} m</b><ChevronDown />
        </button>
        {expanded === 'mission' && <div className="hud-description">
          <p>{mission.description}</p>
          <progress aria-label="Misi selesai" value={progress.completedMissions.length} max={missions.length} />
        </div>}
      </div>}
      <div className="hud-shortcuts">
        {expanded === 'keys' && <div className="hud-keylist hud-glass">
          <p>Kemudi <kbd>WASD / ↑↓←→</kbd></p>
          <p>Isi bensin <kbd>E</kbd></p>
          <p>Nitro <kbd>Shift</kbd></p>
          <p>Kamera <kbd>C</kbd></p>
          <p>Jeda <kbd>Esc</kbd></p>
        </div>}
        <div>
          {gameState === 'APPROACHING_STATION' && canRefuel &&
            <button className="hud-fuel" onClick={() => useGameStore.getState().openQuiz()}>
              <Fuel /> Isi bensin <kbd>E</kbd>
            </button>}
          <button className="hud-glass" aria-label="Panduan tombol" title="Panduan tombol"
            aria-expanded={expanded === 'keys'} onClick={() => toggle('keys')}><Keyboard /></button>
        </div>
      </div>
      {notice && <div className={'hud-notice hud-glass ' + notice.tone} role="status">{notice.text}</div>}
    </div>
  )
}
