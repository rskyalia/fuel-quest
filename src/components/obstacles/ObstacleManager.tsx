import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import {
  STATIC_OBSTACLES,
  createCrossingPedestrians,
  stepCrossingPedestrians,
} from '../../systems/obstacleSystem'
import { crossingPedestriansRef } from '../../systems/vehicleState'
import Obstacle from './Obstacle'

const legGeo = new THREE.BoxGeometry(0.1, 0.42, 0.1)
const bodyGeo = new THREE.BoxGeometry(0.26, 0.38, 0.18)
const headGeo = new THREE.SphereGeometry(0.14, 8, 7)

const darkMat = new THREE.MeshStandardMaterial({ color: '#48545A', roughness: 0.7 })
const headMat = new THREE.MeshStandardMaterial({ color: '#F5CFA0', roughness: 0.8 })
const coatMatCache = new Map<string, THREE.MeshStandardMaterial>()

function getCoatMat(color: string): THREE.MeshStandardMaterial {
  let m = coatMatCache.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.75 })
    coatMatCache.set(color, m)
  }
  return m
}

export default function ObstacleManager() {
  const gameState = useGameStore((s) => s.gameState)
  const runId = useGameStore((s) => s.runId)

  const pedestrians = useMemo(() => createCrossingPedestrians(), [])
  const pedRefs = useRef<(THREE.Group | null)[]>([])

  useEffect(() => {
    crossingPedestriansRef.current = pedestrians
    return () => {
      crossingPedestriansRef.current = []
    }
  }, [pedestrians, runId])

  useFrame(({ clock }) => {
    if (gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    const t = clock.getElapsedTime()
    stepCrossingPedestrians(pedestrians, t)
    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i]
      const g = pedRefs.current[i]
      if (!g) continue
      g.position.set(p.x, 0.04, p.z)
      g.rotation.y = p.rotation
    }
  })

  return (
    <group>
      {/* Static city road obstacles */}
      {STATIC_OBSTACLES.map((obs) => (
        <Obstacle key={obs.id} obstacle={obs} />
      ))}

      {/* Dynamic crossing pedestrians at zebra crossings */}
      {pedestrians.map((p, i) => (
        <group
          key={p.id}
          ref={(el) => {
            pedRefs.current[i] = el
          }}
          position={[p.x, 0.04, p.z]}
        >
          <mesh position={[-0.06, 0.21, 0]} geometry={legGeo} material={darkMat} />
          <mesh position={[0.06, 0.21, 0]} geometry={legGeo} material={darkMat} />
          <mesh position={[0, 0.6, 0]} geometry={bodyGeo} material={getCoatMat(p.coatColor)} castShadow />
          <mesh position={[0, 0.92, 0]} geometry={headGeo} material={headMat} />
        </group>
      ))}
    </group>
  )
}
