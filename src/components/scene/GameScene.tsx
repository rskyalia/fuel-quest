import React, { Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import CityGround from './CityGround'
import GasStation from './GasStation'
import Destinations from './Destinations'
import ThirdPersonCamera from './ThirdPersonCamera'
import PlayerCar from '../vehicle/PlayerCar'
import NavigationArrows from './NavigationArrows'
import BuildingLabels from './BuildingLabels'
import DirectionArrow from './DirectionArrow'
import TrafficManager from '../traffic/TrafficManager'
import ObstacleManager from '../obstacles/ObstacleManager'
import CollectibleManager from '../collectibles/CollectibleManager'
import TrafficLights from './TrafficLights'
import DayCycle from './DayCycle'
import WeatherEffects from './WeatherEffects'
import SkyDecorations from './SkyDecorations'
import { useGameStore } from '../../store/gameStore'
import { computeEnvironment } from '../../systems/weatherSystem'

// ── Loading fallback ──────────────────────────────────────────────────────────
function LoadingPlaceholder() {
  return (
    <mesh>
      <boxGeometry args={[2, 2, 2]} />
      <meshBasicMaterial color="#A8CDBB" />
    </mesh>
  )
}

function MenuCamera() {
  const still = React.useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useFrame(({ camera, clock, size }) => {
    const a = still || size.width < size.height ? 0 : Math.sin(clock.elapsedTime * 0.065) * 0.14
    camera.position.set(-11 + 37 * Math.sin(0.56 + a), 18, -23 + 37 * Math.cos(0.56 + a))
    camera.lookAt(-11, 5.6, -23)
  })
  return null
}

export default function GameScene() {
  const gameState = useGameStore((s) => s.gameState)
  const settings = useGameStore((s) => s.settings)

  const isHigh = settings.graphicsQuality === 'high'
  const isMedium = settings.graphicsQuality === 'medium'
  const isLow = settings.graphicsQuality === 'low'

  const shadowSize = isHigh ? 2048 : 1024

  // Compute initial environment for static background color
  const env = computeEnvironment(settings.weatherType, settings.timeOfDay)

  return (
    <Canvas
      className="game-canvas"
      camera={{ position: [42, 34, 48], fov: 50, near: 0.5, far: 600 }}
      shadows={!isLow}
      dpr={isHigh ? [1, 2] : isMedium ? [1, 1.5] : 1}
      gl={{
        antialias: !isLow,
        powerPreference: 'high-performance',
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isHigh ? 1.08 : 1.0,
      }}
    >
      {/* Background color (will be overridden by DayCycle) */}
      <color attach="background" args={[env.skyColor]} />

      {/* Dynamic lighting & weather */}
      <DayCycle shadowSize={shadowSize} shadowsEnabled={!isLow} />
      <WeatherEffects rainIntensity={env.rainIntensity} graphicsQuality={settings.graphicsQuality} />
      <SkyDecorations />

      <Suspense fallback={<LoadingPlaceholder />}>
        <CityGround />
        <TrafficLights />
        <TrafficManager />
        {gameState === 'MAIN_MENU' && <MenuCamera />}
        <GasStation />
        <Destinations />
        <BuildingLabels />
        <ObstacleManager />
        <CollectibleManager />

        {gameState !== 'MAIN_MENU' && (
          <>
            <PlayerCar />
            <NavigationArrows />
            <DirectionArrow />
            <ThirdPersonCamera />
          </>
        )}
      </Suspense>
    </Canvas>
  )
}
