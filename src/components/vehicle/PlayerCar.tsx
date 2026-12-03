import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore, FUEL_CONSUMPTION_RATE } from '../../store/gameStore'
import { GAS_STATION_POSITION, GAS_STATION_RADIUS } from '../scene/GasStation'
import { DESTINATIONS } from '../../data/missions'
import { STARTING_POSITION, isOnRoad } from '../../systems/roadNetwork'

// ── Shared input state (module-level, never triggers React re-renders) ────────
const keys: Record<string, boolean> = {}

// ── Car position shared with the camera ───────────────────────────────────────
export const carPositionRef = { current: STARTING_POSITION.clone() }

const CAR_SPEED      = 9
const TURN_SPEED     = 2.6
const ARRIVAL_RADIUS = 8
const MAP_BOUND      = 33

// ── Low-poly car body ────────────────────────────────────────────────────────
function CarBody() {
  return (
    <group>
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.65, 0.48, 2.9]} />
        <meshLambertMaterial color="#F28D82" />
      </mesh>
      <mesh position={[0, 0.88, -0.08]} castShadow>
        <boxGeometry args={[1.3, 0.62, 1.65]} />
        <meshLambertMaterial color="#E07268" />
      </mesh>
      <mesh position={[0, 0.92, 0.72]}>
        <boxGeometry args={[1.1, 0.52, 0.07]} />
        <meshLambertMaterial color="#A9D9EE" transparent opacity={0.82} />
      </mesh>
      <mesh position={[0, 0.92, -0.9]}>
        <boxGeometry args={[1.1, 0.42, 0.07]} />
        <meshLambertMaterial color="#A9D9EE" transparent opacity={0.82} />
      </mesh>
      <mesh position={[-0.656, 0.92, -0.08]}>
        <boxGeometry args={[0.07, 0.42, 1.0]} />
        <meshLambertMaterial color="#A9D9EE" transparent opacity={0.72} />
      </mesh>
      <mesh position={[0.656, 0.92, -0.08]}>
        <boxGeometry args={[0.07, 0.42, 1.0]} />
        <meshLambertMaterial color="#A9D9EE" transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, 0.26, 1.46]}>
        <boxGeometry args={[1.5, 0.22, 0.14]} />
        <meshLambertMaterial color="#DCE2E1" />
      </mesh>
      <mesh position={[0, 0.26, -1.46]}>
        <boxGeometry args={[1.5, 0.22, 0.14]} />
        <meshLambertMaterial color="#DCE2E1" />
      </mesh>
      <mesh position={[-0.52, 0.44, 1.465]}>
        <boxGeometry args={[0.32, 0.18, 0.06]} />
        <meshLambertMaterial color="#FFE58A" emissive="#FFE58A" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0.52, 0.44, 1.465]}>
        <boxGeometry args={[0.32, 0.18, 0.06]} />
        <meshLambertMaterial color="#FFE58A" emissive="#FFE58A" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[-0.52, 0.44, -1.465]}>
        <boxGeometry args={[0.28, 0.14, 0.06]} />
        <meshLambertMaterial color="#F28D82" emissive="#FF2200" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.52, 0.44, -1.465]}>
        <boxGeometry args={[0.28, 0.14, 0.06]} />
        <meshLambertMaterial color="#F28D82" emissive="#FF2200" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 1.22, -0.08]}>
        <boxGeometry args={[1.1, 0.07, 1.25]} />
        <meshLambertMaterial color="#DCE2E1" />
      </mesh>
    </group>
  )
}

function Wheel({
  position,
  wheelRef,
}: {
  position: [number, number, number]
  wheelRef: React.RefObject<THREE.Mesh | null>
}) {
  return (
    <group position={position}>
      <mesh ref={wheelRef} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.21, 10]} />
        <meshLambertMaterial color="#29333A" />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.23, 6]} />
        <meshLambertMaterial color="#B0B8B4" />
      </mesh>
    </group>
  )
}

function CarMesh({ breakdownShake }: { breakdownShake: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const wheelFL = useRef<THREE.Mesh>(null)
  const wheelFR = useRef<THREE.Mesh>(null)
  const wheelRL = useRef<THREE.Mesh>(null)
  const wheelRR = useRef<THREE.Mesh>(null)
  const shakeTime = useRef(0)

  useFrame((_, delta) => {
    if (breakdownShake) {
      shakeTime.current += delta
      if (groupRef.current) {
        groupRef.current.position.x = Math.sin(shakeTime.current * 28) * 0.07
      }
    } else {
      shakeTime.current = 0
      if (groupRef.current) groupRef.current.position.x = 0
    }

    const fwd = keys['w'] || keys['arrowup']
    const bwd = keys['s'] || keys['arrowdown']
    if (fwd || bwd) {
      const spin = delta * (fwd ? 5 : -5)
      if (wheelFL.current) wheelFL.current.rotation.x += spin
      if (wheelFR.current) wheelFR.current.rotation.x += spin
      if (wheelRL.current) wheelRL.current.rotation.x += spin
      if (wheelRR.current) wheelRR.current.rotation.x += spin
    }
  })

  return (
    <group ref={groupRef}>
      <CarBody />
      <Wheel position={[-0.93, 0.29, 0.9]} wheelRef={wheelFL} />
      <Wheel position={[0.93, 0.29, 0.9]} wheelRef={wheelFR} />
      <Wheel position={[-0.93, 0.29, -0.9]} wheelRef={wheelRL} />
      <Wheel position={[0.93, 0.29, -0.9]} wheelRef={wheelRR} />
    </group>
  )
}

// Smoke particle system (breakdown)
function SmokeEffect() {
  const pointsRef = useRef<THREE.Points>(null)

  const geo = useMemo(() => {
    const arr = new Float32Array(60)
    for (let i = 0; i < 60; i += 3) {
      arr[i] = (Math.random() - 0.5) * 0.6
      arr[i + 1] = Math.random() * 1.8
      arr[i + 2] = (Math.random() - 0.5) * 0.6
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [])

  useFrame((_, delta) => {
    if (!pointsRef.current) return
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < 60; i += 3) {
      arr[i + 1] += delta * 1.5
      if (arr[i + 1] > 2.6) {
        arr[i] = (Math.random() - 0.5) * 0.6
        arr[i + 1] = 0
        arr[i + 2] = (Math.random() - 0.5) * 0.6
      }
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={pointsRef} geometry={geo} position={[0, 0.9, -0.4]}>
      <pointsMaterial size={0.32} color="#999999" transparent opacity={0.55} sizeAttenuation depthWrite={false} />
    </points>
  )
}

// ── Main vehicle controller ──────────────────────────────────────────────────
export default function PlayerCar() {
  const groupRef = useRef<THREE.Group>(null)
  const posRef = useRef(STARTING_POSITION.clone())
  const rotRef = useRef(0)
  const prevPosRef = useRef(STARTING_POSITION.clone())

  const gameState = useGameStore((s) => s.gameState)
  const runId = useGameStore((s) => s.runId)

  const isBreakdown = gameState === 'BREAKDOWN'
  const canMove = gameState === 'PLAYING' || gameState === 'APPROACHING_STATION'

  // Reset the vehicle whenever a new run starts
  useEffect(() => {
    posRef.current.copy(STARTING_POSITION)
    rotRef.current = 0
    prevPosRef.current.copy(STARTING_POSITION)
    Object.keys(keys).forEach((k) => (keys[k] = false))
  }, [runId])

  // ── Keyboard input ─────────────────────────────────────────────────────────
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      keys[k] = true
      if (k === 'escape') {
        useGameStore.getState().pauseGame()
      }
    }
    const onUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])

  // ── Mobile / touch key bridge ──────────────────────────────────────────────
  useEffect(() => {
    ;(window as any).__fqKeyDown = (k: string) => {
      keys[k] = true
    }
    ;(window as any).__fqKeyUp = (k: string) => {
      keys[k] = false
    }
  }, [])

  // ── Auto-resume after the refueling animation ──────────────────────────────
  useEffect(() => {
    if (gameState !== 'REFUELING') return
    const t = setTimeout(() => {
      useGameStore.getState().setGameState('PLAYING')
    }, 2200)
    return () => clearTimeout(t)
  }, [gameState])

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const st = useGameStore.getState()

    if (st.gameState !== 'PLAYING' && st.gameState !== 'APPROACHING_STATION') {
      groupRef.current.position.copy(posRef.current)
      groupRef.current.rotation.y = rotRef.current
      carPositionRef.current.copy(posRef.current)
      return
    }

    // E interaction (works for both keyboard hold and mobile button)
    if (keys['e']) {
      if (st.gameState === 'APPROACHING_STATION') {
        keys['e'] = false // consume the press so it doesn't re-trigger
        st.openQuiz()
        return
      }
    }

    // ── Movement with road-corridor collision ──
    const fwd = keys['w'] || keys['arrowup']
    const bwd = keys['s'] || keys['arrowdown']
    const left = keys['a'] || keys['arrowleft']
    const rgt = keys['d'] || keys['arrowright']

    // Steering only while rolling feels better, but allow tank-turn when stopped
    if (left) rotRef.current += TURN_SPEED * delta
    if (rgt) rotRef.current -= TURN_SPEED * delta

    let moved = 0
    if (fwd || bwd) {
      const dir = fwd ? 1 : -1
      const step = CAR_SPEED * delta * dir
      const nx = posRef.current.x + Math.sin(rotRef.current) * step
      const nz = posRef.current.z + Math.cos(rotRef.current) * step

      // Clamp to map, then validate against the road network with axis slide
      const cx = THREE.MathUtils.clamp(nx, -MAP_BOUND, MAP_BOUND)
      const cz = THREE.MathUtils.clamp(nz, -MAP_BOUND, MAP_BOUND)
      const px = posRef.current.x
      const pz = posRef.current.z

      if (isOnRoad(cx, cz)) {
        posRef.current.x = cx
        posRef.current.z = cz
        moved = 1
      } else if (isOnRoad(cx, pz)) {
        posRef.current.x = cx
        moved = 1
      } else if (isOnRoad(px, cz)) {
        posRef.current.z = cz
        moved = 1
      }
      // else: blocked by buildings — stay put
    }

    groupRef.current.position.lerp(posRef.current, 0.35)
    groupRef.current.rotation.y = rotRef.current
    carPositionRef.current.copy(groupRef.current.position)

    // ── Fuel consumption (only while actually moving) ──
    const dist = groupRef.current.position.distanceTo(prevPosRef.current)
    prevPosRef.current.copy(groupRef.current.position)
    if (moved && dist > 0.001) {
      st.consumeFuel(dist * FUEL_CONSUMPTION_RATE)
    }

    // ── Gas station proximity ──
    const dStation = groupRef.current.position.distanceTo(GAS_STATION_POSITION)
    if (dStation < GAS_STATION_RADIUS && st.gameState === 'PLAYING') {
      st.setGameState('APPROACHING_STATION')
    } else if (dStation >= GAS_STATION_RADIUS && st.gameState === 'APPROACHING_STATION') {
      st.setGameState('PLAYING')
    }

    // ── Destination arrival (verified by vehicle position) ──
    const activeMission = st.missions.find((m) => m.active && !m.completed)
    if (activeMission) {
      const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
      if (dest && groupRef.current.position.distanceTo(dest.position) < ARRIVAL_RADIUS) {
        st.completeMission()
      }
    }
  })

  return (
    <group ref={groupRef} position={[posRef.current.x, posRef.current.y, posRef.current.z]}>
      <CarMesh breakdownShake={isBreakdown} />
      {isBreakdown && <SmokeEffect />}
    </group>
  )
}
