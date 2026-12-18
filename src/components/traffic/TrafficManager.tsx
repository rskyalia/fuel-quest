import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import {
  TRAFFIC_COUNTS,
  createInitialTrafficPool,
  stepTrafficPool,
} from '../../systems/trafficSystem'
import { carPositionRef, npcVehiclesRef } from '../../systems/vehicleState'
import { getBlockedTrafficEdges } from '../../systems/obstacleSystem'
import TrafficVehicle from './TrafficVehicle'

const menuCenter = new THREE.Vector3(0, 0, -13)

export default function TrafficManager() {
  const gameState = useGameStore((s) => s.gameState)
  const trafficDensity = useGameStore((s) => s.settings.trafficDensity)
  const runId = useGameStore((s) => s.runId)

  const menu = gameState === 'MAIN_MENU'
  const targetCount = TRAFFIC_COUNTS[trafficDensity]
  const focus = menu ? menuCenter : carPositionRef.current
  const groupRefs = useRef<(THREE.Group | null)[]>([])

  const blockedEdges = useMemo(() => getBlockedTrafficEdges(), [])

  const pool = useMemo(() => {
    // Re-seeded per runId; starting count uses MAX so pool slots remain stable
    return createInitialTrafficPool(focus, targetCount, blockedEdges)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, menu])

  useEffect(() => {
    npcVehiclesRef.current = pool
    return () => {
      npcVehiclesRef.current = []
    }
  }, [pool])

  useFrame((_, delta) => {
    if (!menu && gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') {
      // Freeze NPCs during pause/quiz/breakdown/modals, keep visible positions
      for (let i = 0; i < pool.length; i++) {
        const g = groupRefs.current[i]
        if (g) g.visible = pool[i].active
      }
      return
    }

    stepTrafficPool(pool, targetCount, focus, delta, blockedEdges)

    for (let i = 0; i < pool.length; i++) {
      const npc = pool[i]
      const g = groupRefs.current[i]
      if (!g) continue
      g.visible = npc.active
      if (npc.active) {
        g.position.set(npc.x, 0.05, npc.z)
        g.rotation.y = npc.rotation
      }
    }
  })

  return (
    <group>
      {pool.map((npc, i) => (
        <TrafficVehicle
          key={npc.id}
          type={npc.type}
          color={npc.color}
          groupRef={(el) => {
            groupRefs.current[i] = el
          }}
        />
      ))}
    </group>
  )
}
