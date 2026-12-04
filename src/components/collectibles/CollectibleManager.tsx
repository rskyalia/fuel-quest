import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { createInitialCollectibles } from '../../systems/obstacleSystem'
import { carPositionRef } from '../../systems/vehicleState'
import { sfx } from '../../systems/audio'

const COLLECT_RADIUS = 2.15
const RESPAWN_SECONDS = 35

const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14)
const starGeo = new THREE.OctahedronGeometry(0.45, 0)
const canBodyGeo = new THREE.BoxGeometry(0.54, 0.62, 0.34)
const canCapGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8)
const ringGeo = new THREE.RingGeometry(0.55, 0.72, 16)

const coinMat = new THREE.MeshStandardMaterial({
  color: '#F6D982',
  emissive: '#E8B840',
  emissiveIntensity: 0.35,
  roughness: 0.25,
  metalness: 0.35,
})
const starMat = new THREE.MeshStandardMaterial({
  color: '#85B8D1',
  emissive: '#5A9ABF',
  emissiveIntensity: 0.4,
  roughness: 0.2,
  metalness: 0.2,
})
const fuelMat = new THREE.MeshStandardMaterial({
  color: '#E88C87',
  emissive: '#CF6B66',
  emissiveIntensity: 0.28,
  roughness: 0.35,
})
const fuelCapMat = new THREE.MeshStandardMaterial({
  color: '#F6D982',
  roughness: 0.4,
})
const glowRingMat = new THREE.MeshBasicMaterial({
  color: '#FFFFFF',
  transparent: true,
  opacity: 0.35,
  side: THREE.DoubleSide,
})

interface CollectibleRuntimeState {
  active: boolean
  respawnAt: number
}

export default function CollectibleManager() {
  const gameState = useGameStore((s) => s.gameState)
  const runId = useGameStore((s) => s.runId)

  const items = useMemo(() => createInitialCollectibles(), [])
  const runtimeStateRef = useRef<CollectibleRuntimeState[]>(
    items.map(() => ({ active: true, respawnAt: 0 }))
  )
  const itemRefs = useRef<(THREE.Group | null)[]>([])

  // Reset all collectibles on new game run
  useEffect(() => {
    const states = runtimeStateRef.current
    for (let i = 0; i < states.length; i++) {
      states[i].active = true
      states[i].respawnAt = 0
    }
  }, [runId])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const canCollect = gameState === 'PLAYING' || gameState === 'APPROACHING_STATION'
    const car = carPositionRef.current
    const states = runtimeStateRef.current

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const st = states[i]
      const g = itemRefs.current[i]

      if (!st.active && canCollect && st.respawnAt > 0 && t >= st.respawnAt) {
        if (Math.hypot(car.x - item.x, car.z - item.z) > 6) {
          st.active = true
          st.respawnAt = 0
        }
      }

      if (g) {
        g.visible = st.active
        if (st.active) {
          g.position.y = 0.65 + Math.sin(t * 2.6 + i * 0.7) * 0.14
          g.rotation.y = t * 1.8 + i * 0.5
        }
      }

      if (!st.active || !canCollect) continue

      const dist = Math.hypot(car.x - item.x, car.z - item.z)
      if (dist <= COLLECT_RADIUS) {
        st.active = false
        st.respawnAt = t + RESPAWN_SECONDS

        const store = useGameStore.getState()
        if (item.type === 'coin') {
          store.addCoins(5)
          store.pushNotification('+5 Koin!', 'reward')
          sfx.coin()
        } else if (item.type === 'star') {
          store.addXP(10)
          store.addStars(1)
          store.pushNotification('+10 XP Bintang!', 'reward')
          sfx.star()
        } else {
          store.addFuel(5)
          store.pushNotification('+5 Bensin Darurat! Isi penuh di SPBU.', 'reward')
          sfx.fuelPickup()
        }
      }
    }
  })

  if (gameState === 'MAIN_MENU') return null

  return (
    <group>
      {items.map((item, i) => (
        <group
          key={item.id}
          ref={(el) => {
            itemRefs.current[i] = el
          }}
          position={[item.x, 0.65, item.z]}
        >
          <mesh position={[0, -0.58, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={ringGeo} material={glowRingMat} />
          {item.type === 'coin' && (
            <mesh rotation={[Math.PI / 2, 0, 0]} geometry={coinGeo} material={coinMat} castShadow />
          )}
          {item.type === 'star' && (
            <mesh geometry={starGeo} material={starMat} castShadow />
          )}
          {item.type === 'fuel' && (
            <group>
              <mesh geometry={canBodyGeo} material={fuelMat} castShadow />
              <mesh position={[0.14, 0.36, 0]} geometry={canCapGeo} material={fuelCapMat} />
            </group>
          )}
        </group>
      ))}
    </group>
  )
}
