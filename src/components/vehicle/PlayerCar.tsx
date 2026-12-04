import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore, FUEL_CONSUMPTION_RATE } from '../../store/gameStore'
import { GAS_STATION_POSITION, GAS_STATION_RADIUS } from '../scene/GasStation'
import { DESTINATIONS } from '../../data/missions'
import { STARTING_POSITION, isOnRoad, MAP_BOUND } from '../../systems/roadNetwork'

// â”€â”€ Shared input state (module-level, never triggers React re-renders) â”€â”€â”€â”€â”€â”€â”€â”€
const keys: Record<string, boolean> = {}

// â”€â”€ Car position shared with the camera â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const carPositionRef = { current: STARTING_POSITION.clone() }

const CAR_SPEED      = 10
const TURN_SPEED     = 2.6
const ARRIVAL_RADIUS = 9

// â”€â”€ Upgraded low-poly car body (white minimalist, coral player car) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Matches the reference: compact rounded-box SUV silhouette, white/pastel palette
const BODY_COLOR   = '#E88C87'  // coral â€“ player car stands out on white city
const BODY_DARK    = '#D47872'  // slightly darker for cabin
const GLASS_COLOR  = '#B9D6D9'  // cyan windows
const TRIM_COLOR   = '#DDE2E0'  // light gray bumpers / trim
const LIGHT_FRONT  = '#F6D982'  // yellow headlights
const LIGHT_REAR   = '#E88C87'  // coral taillights (emissive red)
const DARK         = '#48545A'  // dark details

function CarBody() {
  return (
    <group>
      {/* â”€â”€ Lower body / chassis â”€â”€ */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.46, 3.0]} />
        <meshStandardMaterial color={BODY_COLOR} roughness={0.30} metalness={0.18} />
      </mesh>

      {/* â”€â”€ Cabin / greenhouse â”€â”€ */}
      <mesh position={[0, 0.86, -0.14]} castShadow>
        <boxGeometry args={[1.42, 0.60, 1.72]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>

      {/* â”€â”€ Windshield (front) â”€â”€ */}
      <mesh position={[0, 0.88, 0.75]}>
        <boxGeometry args={[1.22, 0.54, 0.07]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.10} transparent opacity={0.82} />
      </mesh>

      {/* â”€â”€ Rear windshield â”€â”€ */}
      <mesh position={[0, 0.88, -0.98]}>
        <boxGeometry args={[1.22, 0.44, 0.07]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.10} transparent opacity={0.82} />
      </mesh>

      {/* â”€â”€ Side windows (left) â”€â”€ */}
      <mesh position={[-0.717, 0.88, -0.14]}>
        <boxGeometry args={[0.07, 0.44, 1.08]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.10} transparent opacity={0.75} />
      </mesh>

      {/* â”€â”€ Side windows (right) â”€â”€ */}
      <mesh position={[0.717, 0.88, -0.14]}>
        <boxGeometry args={[0.07, 0.44, 1.08]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.10} transparent opacity={0.75} />
      </mesh>

      {/* â”€â”€ Roof â”€â”€ */}
      <mesh position={[0, 1.19, -0.14]}>
        <boxGeometry args={[1.42, 0.08, 1.72]} />
        <meshStandardMaterial color={BODY_COLOR} roughness={0.30} metalness={0.18} />
      </mesh>

      {/* â”€â”€ Roof rack (decorative bar) â”€â”€ */}
      <mesh position={[0, 1.26, -0.14]}>
        <boxGeometry args={[1.1, 0.06, 1.1]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.10} />
      </mesh>

      {/* â”€â”€ Front bumper â”€â”€ */}
      <mesh position={[0, 0.24, 1.52]}>
        <boxGeometry args={[1.6, 0.20, 0.16]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.10} />
      </mesh>

      {/* â”€â”€ Rear bumper â”€â”€ */}
      <mesh position={[0, 0.24, -1.52]}>
        <boxGeometry args={[1.6, 0.20, 0.16]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.10} />
      </mesh>

      {/* â”€â”€ Front grille â”€â”€ */}
      <mesh position={[0, 0.38, 1.515]}>
        <boxGeometry args={[0.9, 0.18, 0.05]} />
        <meshStandardMaterial color={DARK} roughness={0.65} metalness={0.0} />
      </mesh>

      {/* â”€â”€ Headlights (L) â”€â”€ */}
      <mesh position={[-0.56, 0.44, 1.52]}>
        <boxGeometry args={[0.30, 0.16, 0.06]} />
        <meshStandardMaterial color={LIGHT_FRONT} emissive={LIGHT_FRONT} emissiveIntensity={0.8} roughness={0.20} metalness={0.0} />
      </mesh>
      {/* â”€â”€ Headlights (R) â”€â”€ */}
      <mesh position={[0.56, 0.44, 1.52]}>
        <boxGeometry args={[0.30, 0.16, 0.06]} />
        <meshStandardMaterial color={LIGHT_FRONT} emissive={LIGHT_FRONT} emissiveIntensity={0.8} roughness={0.20} metalness={0.0} />
      </mesh>

      {/* â”€â”€ Taillights (L) â”€â”€ */}
      <mesh position={[-0.56, 0.44, -1.52]}>
        <boxGeometry args={[0.26, 0.13, 0.06]} />
        <meshStandardMaterial color="#FF4422" emissive="#FF2200" emissiveIntensity={0.6} roughness={0.20} metalness={0.0} />
      </mesh>
      {/* â”€â”€ Taillights (R) â”€â”€ */}
      <mesh position={[0.56, 0.44, -1.52]}>
        <boxGeometry args={[0.26, 0.13, 0.06]} />
        <meshStandardMaterial color="#FF4422" emissive="#FF2200" emissiveIntensity={0.6} roughness={0.20} metalness={0.0} />
      </mesh>

      {/* â”€â”€ Side mirrors (L) â”€â”€ */}
      <mesh position={[-0.95, 0.80, 0.52]}>
        <boxGeometry args={[0.16, 0.10, 0.22]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>
      {/* â”€â”€ Side mirrors (R) â”€â”€ */}
      <mesh position={[0.95, 0.80, 0.52]}>
        <boxGeometry args={[0.16, 0.10, 0.22]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>

      {/* â”€â”€ Door line trim (L) â”€â”€ */}
      <mesh position={[-0.862, 0.44, -0.14]}>
        <boxGeometry args={[0.04, 0.06, 2.6]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.10} />
      </mesh>
      {/* â”€â”€ Door line trim (R) â”€â”€ */}
      <mesh position={[0.862, 0.44, -0.14]}>
        <boxGeometry args={[0.04, 0.06, 2.6]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.10} />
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
      {/* Tire */}
      <mesh ref={wheelRef} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.30, 0.30, 0.22, 10]} />
        <meshStandardMaterial color="#2E3A3F" roughness={0.90} metalness={0.0} />
      </mesh>
      {/* Rim outer ring */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.21, 0.21, 0.24, 8]} />
        <meshStandardMaterial color="#C8D0D2" roughness={0.40} metalness={0.55} />
      </mesh>
      {/* Center hub */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 0.25, 6]} />
        <meshStandardMaterial color="#9AABAF" roughness={0.35} metalness={0.50} />
      </mesh>
    </group>
  )
}

function CarMesh({ breakdownShake }: { breakdownShake: boolean }) {
  const groupRef  = useRef<THREE.Group>(null)
  const bodyRef   = useRef<THREE.Group>(null)
  const wheelFL   = useRef<THREE.Mesh>(null)
  const wheelFR   = useRef<THREE.Mesh>(null)
  const wheelRL   = useRef<THREE.Mesh>(null)
  const wheelRR   = useRef<THREE.Mesh>(null)
  const shakeTime = useRef(0)
  const suspTime  = useRef(0)

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()

    // Breakdown shake
    if (breakdownShake) {
      shakeTime.current += delta
      if (groupRef.current) {
        groupRef.current.position.x = Math.sin(shakeTime.current * 28) * 0.07
        groupRef.current.rotation.z = Math.sin(shakeTime.current * 22) * 0.025
      }
    } else {
      shakeTime.current = 0
      if (groupRef.current) {
        groupRef.current.position.x = 0
        groupRef.current.rotation.z = 0
      }
    }

    // Idle suspension bob
    const fwd = keys['w'] || keys['arrowup']
    const bwd = keys['s'] || keys['arrowdown']
    if ((fwd || bwd) && bodyRef.current) {
      suspTime.current += delta
      bodyRef.current.position.y = Math.sin(suspTime.current * 8) * 0.012
      bodyRef.current.rotation.z = Math.sin(suspTime.current * 8) * 0.008
    } else if (bodyRef.current) {
      bodyRef.current.position.y *= 0.85 // settle
    }

    // Wheel spin
    if (fwd || bwd) {
      const spin = delta * (fwd ? 5.5 : -5.5)
      if (wheelFL.current) wheelFL.current.rotation.x += spin
      if (wheelFR.current) wheelFR.current.rotation.x += spin
      if (wheelRL.current) wheelRL.current.rotation.x += spin
      if (wheelRR.current) wheelRR.current.rotation.x += spin
    }
  })

  return (
    <group ref={groupRef}>
      <group ref={bodyRef}>
        <CarBody />
      </group>
      <Wheel position={[-0.97, 0.30, 0.90]} wheelRef={wheelFL} />
      <Wheel position={[ 0.97, 0.30, 0.90]} wheelRef={wheelFR} />
      <Wheel position={[-0.97, 0.30, -0.90]} wheelRef={wheelRL} />
      <Wheel position={[ 0.97, 0.30, -0.90]} wheelRef={wheelRR} />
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

// â”€â”€ Main vehicle controller â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

  // â”€â”€ Keyboard input â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

  // â”€â”€ Mobile / touch key bridge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    ;(window as any).__fqKeyDown = (k: string) => {
      keys[k] = true
    }
    ;(window as any).__fqKeyUp = (k: string) => {
      keys[k] = false
    }
  }, [])

  // â”€â”€ Auto-resume after the refueling animation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

    // â”€â”€ Movement with road-corridor collision â”€â”€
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
      // else: blocked by buildings â€” stay put
    }

    groupRef.current.position.lerp(posRef.current, 0.35)
    groupRef.current.rotation.y = rotRef.current
    carPositionRef.current.copy(groupRef.current.position)

    // â”€â”€ Fuel consumption (only while actually moving) â”€â”€
    const dist = groupRef.current.position.distanceTo(prevPosRef.current)
    prevPosRef.current.copy(groupRef.current.position)
    if (moved && dist > 0.001) {
      st.consumeFuel(dist * FUEL_CONSUMPTION_RATE)
    }

    // â”€â”€ Gas station proximity â”€â”€
    const dStation = groupRef.current.position.distanceTo(GAS_STATION_POSITION)
    if (dStation < GAS_STATION_RADIUS && st.gameState === 'PLAYING') {
      st.setGameState('APPROACHING_STATION')
    } else if (dStation >= GAS_STATION_RADIUS && st.gameState === 'APPROACHING_STATION') {
      st.setGameState('PLAYING')
    }

    // â”€â”€ Destination arrival (verified by vehicle position) â”€â”€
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


