import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import CityGround from './CityGround'
import GasStation from './GasStation'
import Destinations from './Destinations'
import IsometricCamera from './IsometricCamera'
import PlayerCar from '../vehicle/PlayerCar'
import NavigationArrows from './NavigationArrows'
import BuildingLabels from './BuildingLabels'
import { useGameStore } from '../../store/gameStore'

// ── Lighting tuned for white minimalist city ──────────────────────────────────
// Key: soft directional sun from NW-high, fill from SE, strong ambient
function SceneLights() {
  return (
    <>
      {/* Sky ambient — warm daylight */}
      <ambientLight intensity={0.90} color="#F0F4F7" />

      {/* Sun — primary shadows, NW-high angle */}
      <directionalLight
        position={[30, 45, 25]}
        intensity={1.4}
        color="#FFF8F0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-bias={-0.0005}
      />

      {/* Fill light from SE — softens harsh shadows on white surfaces */}
      <directionalLight
        position={[-20, 25, -15]}
        intensity={0.55}
        color="#D8EAF5"
      />

      {/* Bounce light from ground plane */}
      <directionalLight
        position={[0, -5, 0]}
        intensity={0.18}
        color="#E8F0EC"
      />
    </>
  )
}

// Sky hemisphere — warm sky top, cool ground bottom
function SkyHemisphere() {
  return (
    <hemisphereLight
      args={['#C8DFF0', '#DDE8E2', 0.45]}
    />
  )
}

// Very soft background sphere (not a bright blue box)
function SkyDome() {
  return (
    <mesh>
      <sphereGeometry args={[220, 16, 8]} />
      <meshBasicMaterial color="#D6E8F2" side={2} />
    </mesh>
  )
}

function LoadingPlaceholder() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#A8CDBB" />
    </mesh>
  )
}

export default function GameScene() {
  const gameState = useGameStore((s) => s.gameState)
  const settings  = useGameStore((s) => s.settings)

  const shadowsEnabled = settings.graphicsQuality !== 'low'

  return (
    <Canvas
      className="game-canvas"
      camera={{ position: [60, 60, 60], fov: 5, near: 1, far: 500 }}
      shadows={shadowsEnabled}
      gl={{
        antialias: settings.graphicsQuality !== 'low',
        powerPreference: 'high-performance',
        alpha: false,
        toneMapping: 1, // ACESFilmicToneMapping = 4 is vivid; LinearToneMapping = 1 keeps whites clean
        toneMappingExposure: 1.0,
      }}
    >
      <color attach="background" args={['#D6E8F2']} />

      <SceneLights />
      <SkyHemisphere />
      <SkyDome />

      {/* Very subtle fog — just enough to fade distant edges */}
      {settings.graphicsQuality !== 'low' && (
        <fog attach="fog" args={['#D6E8F2', 80, 160]} />
      )}

      <Suspense fallback={<LoadingPlaceholder />}>
        <CityGround />
        <GasStation />
        <Destinations />
        <BuildingLabels />

        {gameState !== 'MAIN_MENU' && (
          <>
            <PlayerCar />
            <NavigationArrows />
            <IsometricCamera />
          </>
        )}
      </Suspense>
    </Canvas>
  )
}
