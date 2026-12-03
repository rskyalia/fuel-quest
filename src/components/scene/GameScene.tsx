import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import CityGround from './CityGround'
import GasStation from './GasStation'
import Destinations from './Destinations'
import IsometricCamera from './IsometricCamera'
import PlayerCar from '../vehicle/PlayerCar'
import { useGameStore } from '../../store/gameStore'

function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.75} color="#EEF4F7" />
      <directionalLight
        position={[25, 35, 20]}
        intensity={1.3}
        color="#FFF6E0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />
      {/* Fill light from opposite side */}
      <directionalLight position={[-15, 20, -10]} intensity={0.35} color="#B8DCF0" />
    </>
  )
}

// Sky gradient mesh (simple hemisphere)
function SkyDome() {
  return (
    <mesh scale={[1, 1, 1]}>
      <sphereGeometry args={[200, 16, 8]} />
      <meshBasicMaterial color="#A9D9EE" side={2} />
    </mesh>
  )
}

function LoadingPlaceholder() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#A8DCC7" />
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
      camera={{ position: [26, 20, 26], fov: 28, near: 0.5, far: 400 }}
      shadows={shadowsEnabled}
      gl={{
        antialias: settings.graphicsQuality === 'high',
        powerPreference: 'high-performance',
        alpha: false,
      }}
      style={{ background: '#A9D9EE' }}
    >
      <color attach="background" args={['#A9D9EE']} />

      <SceneLights />
      <SkyDome />

      {settings.graphicsQuality !== 'low' && (
        <fogExp2 attach="fog" args={['#A9D9EE', 0.011]} />
      )}

      <Suspense fallback={<LoadingPlaceholder />}>
        <CityGround />
        <GasStation />
        <Destinations />

        {gameState !== 'MAIN_MENU' && (
          <>
            <PlayerCar />
            <IsometricCamera />
          </>
        )}
      </Suspense>
    </Canvas>
  )
}
