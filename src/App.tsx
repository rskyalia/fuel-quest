import React, { useEffect, useCallback } from 'react'
import { useGameStore } from './store/gameStore'
import { startMusic, stopMusic } from './systems/audio'
import { keyBridgeRef } from './systems/vehicleState'
import GameScene from './components/scene/GameScene'
import MainMenu from './components/ui/MainMenu'
import HUD from './components/ui/HUD'
import QuizModal from './components/ui/QuizModal'
import BreakdownModal from './components/ui/BreakdownModal'
import MissionComplete from './components/ui/MissionComplete'
import PauseMenu from './components/ui/PauseMenu'
import AchievementToast from './components/ui/AchievementToast'
import MobileControls from './components/ui/MobileControls'
import Minimap from './components/ui/Minimap'

export default function App() {
  const gameState = useGameStore((s) => s.gameState)
  const musicVolume = useGameStore((s) => s.settings.musicVolume)

  const isPlaying = gameState !== 'MAIN_MENU'
  const showHUD = isPlaying && gameState !== 'MISSION_COMPLETE'
  const showMobileControls =
    isPlaying && (gameState === 'PLAYING' || gameState === 'APPROACHING_STATION')

  useEffect(() => {
    if (isPlaying && musicVolume > 0) {
      startMusic()
    } else {
      stopMusic()
    }
  }, [isPlaying, musicVolume])

  useEffect(() => () => stopMusic(), [])

  const handleKeyDown = useCallback((key: string) => {
    keyBridgeRef.current?.down(key)
  }, [])

  const handleKeyUp = useCallback((key: string) => {
    keyBridgeRef.current?.up(key)
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      <GameScene />

      {gameState === 'MAIN_MENU' && <MainMenu />}
      {showHUD && <HUD />}
      {showHUD && <Minimap />}
      {showMobileControls && (
        <MobileControls onKeyDown={handleKeyDown} onKeyUp={handleKeyUp} />
      )}

      <QuizModal />
      <BreakdownModal />
      <MissionComplete />
      <PauseMenu />
      <AchievementToast />
    </div>
  )
}
