import { useGLTF } from '@react-three/drei'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { CrossingPedestrian } from '../../types'
import { Suspense, useEffect, useMemo, useRef } from 'react'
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

const MODELS = ['female-a', 'male-c', 'female-f', 'male-e', 'worker', 'male-b']

function Walker({ person, model }: { person: CrossingPedestrian; model: string }) {
  const { scene, animations } = useGLTF('/character/character-' + model + '.glb')
  const actor = useMemo(() => {
    const body = clone(scene)
    body.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = true })
    const mixer = new THREE.AnimationMixer(body)
    const action = (name: string) => mixer.clipAction(THREE.AnimationClip.findByName(animations, name)!).play()
    const idle = action('idle')
    const walk = action('walk')
    walk.timeScale = person.speed / 1.35
    return { body, mixer, idle, walk }
  }, [scene, animations, person])

  useFrame((_, dt) => {
    const state = useGameStore.getState().gameState
    if (state !== 'MAIN_MENU' && state !== 'PLAYING' && state !== 'APPROACHING_STATION') return
    actor.walk.weight = THREE.MathUtils.damp(actor.walk.weight, person.walking ? 1 : 0, 14, dt)
    actor.idle.weight = 1 - actor.walk.weight
    actor.mixer.update(Math.min(dt, 0.05))
  })

  return <primitive object={actor.body} scale={1.85} />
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

  useFrame((_, delta) => {
    if (gameState !== 'MAIN_MENU' && gameState !== 'PLAYING' && gameState !== 'APPROACHING_STATION') return
    stepCrossingPedestrians(pedestrians, Math.min(delta, 0.05))
    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i]
      const g = pedRefs.current[i]
      if (!g) continue
      g.position.set(p.x, 0.04, p.z)
      const turn = p.rotation - g.rotation.y
      g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, delta * 12)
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
          <Suspense fallback={null}>
            <Walker person={p} model={MODELS[i % MODELS.length]} />
          </Suspense>
        </group>
      ))}
    </group>
  )
}
