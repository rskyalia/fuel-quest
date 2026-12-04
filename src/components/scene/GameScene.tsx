import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import CityGround from './CityGround'
import GasStation from './GasStation'
import Destinations from './Destinations'
import IsometricCamera from './IsometricCamera'
import PlayerCar from '../vehicle/PlayerCar'
import NavigationArrows from './NavigationArrows'
import BuildingLabels from './BuildingLabels'
import { useGameStore } from '../../store/gameStore'

// ── Lighting rig ─────────────────────────────────────────────────────────────
// Goal: crisp white architecture with soft isometric shadows, no fog blindness.
function SceneLights() {
  return (
    <>
      {/* Broad ambient — keeps white surfaces visible from all angles */}
      <ambientLight intensity={1.1} color="#F5F8FA" />

      {/* Primary sun — NW-high, casts crisp isometric shadows */}
      <directionalLight
        position={[40, 60, 30]}
        intensity={1.6}
        color="#FFF6E8"
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-near={1}
        shadow-camera-far={220}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />

      {/* SE fill — eliminates harsh black shadows on white walls */}
      <directionalLight
        position={[-30, 35, -20]}
        intensity={0.65}
        color="#C8DDEF"
      />

      {/* Warm bounce from ground */}
      <directionalLight
        position={[0, -8, 0]}
        intensity={0.22}
        color="#E8F2EC"
      />

      {/* Sky hemisphere — rich sky-to-ground gradient */}
      <hemisphereLight
        args={['#B8D8F0', '#D0E8D8', 0.55]}
      />
    </>
  )
}

// Sky dome — large enough to never clip at any camera position
function SkyDome() {
  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[300, 24, 10]} />
      <meshBasicMaterial color="#C8DFF0" side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}

function LoadingPlaceholder() {
  return (
    <mesh>
      <boxGeometry args={[2, 2, 2]} />
      <meshBasicMaterial color="#A8CDBB" />
    </mesh>
  )
}

export default function GameScene() {
  const gameState = useGameStore((s) => s.gameState)
  const settings  = useGameStore((s) => s.settings)

  const isHigh   = settings.graphicsQuality === 'high'
  const isMedium = settings.graphicsQuality === 'medium'
  const isLow    = settings.graphicsQuality === 'low'

  return (
    <Canvas
      className="game-canvas"
      // Initial camera — IsometricCamera overrides this every frame
      camera={{ position: [65, 50, 65], fov: 18, near: 0.5, far: 600 }}
      shadows={!isLow}
      gl={{
        antialias: !isLow,
        powerPreference: 'high-performance',
        alpha: false,
        // ACESFilmic gives rich, slightly warm tone — perfect for the pastel city
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isHigh ? 1.1 : 1.0,
        // High pixel ratio for sharp rendering on retina displays
        ...(isHigh && { pixelRatio: Math.min(window.devicePixelRatio, 2) }),
      }}
    >
      <color attach="background" args={['#C8DFF0']} />

      <SceneLights />
      <SkyDome />

      {/*
        ── FOG ──
        Fog start/end must be BEYOND the camera distance (90 units).
        We only add it to soften the very edges of the map — not the city itself.
        Low quality: no fog. Medium: start 180, end 320. High: start 220, end 400.
      */}
      {isMedium && <fog attach="fog" args={['#C8DFF0', 180, 320]} />}
      {isHigh   && <fog attach="fog" args={['#C8DFF0', 220, 400]} />}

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
