import React, { useRef, useEffect, useMemo, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore, FUEL_CONSUMPTION_RATE } from '../../store/gameStore'
import { GAS_STATIONS, isBlockedByBuilding, isDrivableSurface } from '../../data/cityLayout'
import { DESTINATIONS } from '../../data/missions'
import { STARTING_POSITION, MAP_BOUND } from '../../systems/roadNetwork'
import { STATIC_OBSTACLES } from '../../systems/obstacleSystem'
import { sfx } from '../../systems/audio'
import {
  carPositionRef,
  carRotationRef,
  carSpeedRef,
  carSlowTimerRef,
  carShakeTimerRef,
  carStopTimerRef,
  crossingPedestriansRef,
  keyBridgeRef,
  npcVehiclesRef,
} from '../../systems/vehicleState'
import { AVAILABLE_CHARACTERS } from '../../data/characters'

// ── Shared input state (module-level, never triggers React re-renders) ────────
const keys: Record<string, boolean> = {}

const MAX_FWD_SPEED = 14.5
const MAX_REV_SPEED = 6.5
const ACCEL_RATE = 22.0
const BRAKE_RATE = 32.0
const COAST_DECEL = 10.5
const TURN_SPEED = 2.65
const WHEEL_RADIUS = 0.30
const CAR_RADIUS = 1.05
const ARRIVAL_RADIUS = 9.5
const APPROACHING_DESTINATION_RADIUS = 15.0 // Radius for showing "Press E" prompt

// ── Car colors ───────────────────────────────────────────────────────────────
const BODY_COLOR = '#E88C87'
const BODY_DARK = '#D47872'
const GLASS_COLOR = '#B9D6D9'
const TRIM_COLOR = '#DDE2E0'
const LIGHT_FRONT = '#F6D982'
const DARK = '#48545A'

// ── Character inside car ──────────────────────────────────────────────────────
function CharacterModel({ glbPath }: { glbPath: string }) {
  const { scene } = useGLTF(glbPath)

  const cloned = useMemo(() => {
    const c = scene.clone(true)

    // Freeze all transforms and strip animations so the
    // character doesn't walk out of the car via animation clips
    c.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        // Reset any morph targets / blend shapes
        if (mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences.fill(0)
        }
      }
      // Kill any AnimationAction references baked into the nodes
      const obj = node as THREE.Object3D & { animations?: THREE.AnimationClip[] }
      if (obj.animations) {
        obj.animations.length = 0
      }
    })

    return c
  }, [scene])

  // Karakter Kenney: origin di tengah badan, tinggi ~1.8 unit
  // Kabin mobil: Y = 0.56 (lantai) → 1.16 (atap)
  // Scale 0.38 → tinggi = 0.68 unit
  // Base karakter (kaki) = posY - 0.68/2 = posY - 0.34
  // Agar kaki di lantai kabin: posY = 0.56 + 0.34 = 0.90
  return (
    <primitive
      object={cloned}
      scale={0.38}
      position={[0, 0.90, 0.15]}
      rotation={[0, 0, 0]}
    />
  )
}

function CharacterInCar({ characterId }: { characterId: string }) {
  const charData = AVAILABLE_CHARACTERS.find((c) => c.id === characterId) ?? AVAILABLE_CHARACTERS[0]
  return (
    <Suspense fallback={null}>
      <CharacterModel glbPath={charData.glbPath} />
    </Suspense>
  )
}

// ── Car body geometry ─────────────────────────────────────────────────────────
function CarBody() {
  return (
    <group>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.46, 3.0]} />
        <meshStandardMaterial color={BODY_COLOR} roughness={0.3} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.86, -0.14]} castShadow>
        <boxGeometry args={[1.42, 0.6, 1.72]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.88, 0.75]}>
        <boxGeometry args={[1.22, 0.54, 0.07]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.1} transparent opacity={0.82} />
      </mesh>
      <mesh position={[0, 0.88, -0.98]}>
        <boxGeometry args={[1.22, 0.44, 0.07]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.1} transparent opacity={0.82} />
      </mesh>
      <mesh position={[-0.717, 0.88, -0.14]}>
        <boxGeometry args={[0.07, 0.44, 1.08]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.1} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0.717, 0.88, -0.14]}>
        <boxGeometry args={[0.07, 0.44, 1.08]} />
        <meshStandardMaterial color={GLASS_COLOR} roughness={0.05} metalness={0.1} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 1.19, -0.14]}>
        <boxGeometry args={[1.42, 0.08, 1.72]} />
        <meshStandardMaterial color={BODY_COLOR} roughness={0.3} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.26, -0.14]}>
        <boxGeometry args={[1.1, 0.06, 1.1]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.24, 1.52]}>
        <boxGeometry args={[1.6, 0.2, 0.16]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.24, -1.52]}>
        <boxGeometry args={[1.6, 0.2, 0.16]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.38, 1.515]}>
        <boxGeometry args={[0.9, 0.18, 0.05]} />
        <meshStandardMaterial color={DARK} roughness={0.65} />
      </mesh>
      <mesh position={[-0.56, 0.44, 1.52]}>
        <boxGeometry args={[0.3, 0.16, 0.06]} />
        <meshStandardMaterial color={LIGHT_FRONT} emissive={LIGHT_FRONT} emissiveIntensity={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.56, 0.44, 1.52]}>
        <boxGeometry args={[0.3, 0.16, 0.06]} />
        <meshStandardMaterial color={LIGHT_FRONT} emissive={LIGHT_FRONT} emissiveIntensity={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-0.56, 0.44, -1.52]}>
        <boxGeometry args={[0.26, 0.13, 0.06]} />
        <meshStandardMaterial color="#FF4422" emissive="#FF2200" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0.56, 0.44, -1.52]}>
        <boxGeometry args={[0.26, 0.13, 0.06]} />
        <meshStandardMaterial color="#FF4422" emissive="#FF2200" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[-0.95, 0.8, 0.52]}>
        <boxGeometry args={[0.16, 0.1, 0.22]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>
      <mesh position={[0.95, 0.8, 0.52]}>
        <boxGeometry args={[0.16, 0.1, 0.22]} />
        <meshStandardMaterial color={BODY_DARK} roughness={0.32} metalness={0.15} />
      </mesh>
      <mesh position={[-0.862, 0.44, -0.14]}>
        <boxGeometry args={[0.04, 0.06, 2.6]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0.862, 0.44, -0.14]}>
        <boxGeometry args={[0.04, 0.06, 2.6]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.55} metalness={0.1} />
      </mesh>
    </group>
  )
}

function Wheel({
  position,
  steerRef,
  spinRef,
}: {
  position: [number, number, number]
  steerRef?: React.RefObject<THREE.Group | null>
  spinRef: React.RefObject<THREE.Group | null>
}) {
  return (
    <group position={position} ref={steerRef}>
      <group ref={spinRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.22, 12]} />
          <meshStandardMaterial color="#2E3A3F" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.21, 0.21, 0.24, 8]} />
          <meshStandardMaterial color="#C8D0D2" roughness={0.4} metalness={0.55} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.25, 6]} />
          <meshStandardMaterial color="#9AABAF" roughness={0.35} metalness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

function CarMesh({
  breakdownShake,
  steerAngleRef,
  characterId,
}: {
  breakdownShake: boolean
  steerAngleRef: React.RefObject<number>
  characterId: string
}) {
  const groupRef = useRef<THREE.Group>(null)
  const bodyRef = useRef<THREE.Group>(null)
  const steerFL = useRef<THREE.Group>(null)
  const steerFR = useRef<THREE.Group>(null)
  const wheelFL = useRef<THREE.Group>(null)
  const wheelFR = useRef<THREE.Group>(null)
  const wheelRL = useRef<THREE.Group>(null)
  const wheelRR = useRef<THREE.Group>(null)
  const shakeTime = useRef(0)
  const suspTime = useRef(0)

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Breakdown or pothole shake
    const potholeShake = carShakeTimerRef.current > 0
    if (breakdownShake || potholeShake) {
      shakeTime.current += dt
      const amp = breakdownShake ? 0.07 : 0.055 * Math.min(1, carShakeTimerRef.current * 1.4)
      if (groupRef.current) {
        groupRef.current.position.x = Math.sin(shakeTime.current * 28) * amp
        groupRef.current.position.y = potholeShake ? Math.abs(Math.sin(shakeTime.current * 24)) * 0.14 : 0
        groupRef.current.rotation.z = Math.sin(shakeTime.current * 22) * (breakdownShake ? 0.025 : 0.045)
      }
    } else {
      shakeTime.current = 0
      if (groupRef.current) {
        groupRef.current.position.x = 0
        groupRef.current.position.y = 0
        groupRef.current.rotation.z = 0
      }
    }

    // Suspension pitch / bounce proportional to speed
    const spd = carSpeedRef.current
    if (Math.abs(spd) > 0.3 && bodyRef.current) {
      suspTime.current += dt * (4 + Math.abs(spd) * 0.45)
      bodyRef.current.position.y = Math.sin(suspTime.current) * 0.012
      bodyRef.current.rotation.z = Math.sin(suspTime.current) * 0.008 - steerAngleRef.current * (spd / MAX_FWD_SPEED) * 0.05
    } else if (bodyRef.current) {
      bodyRef.current.position.y *= 0.85
      bodyRef.current.rotation.z *= 0.85
    }

    // Front wheel steering angle
    const visualSteer = steerAngleRef.current * 0.38
    if (steerFL.current) steerFL.current.rotation.y = visualSteer
    if (steerFR.current) steerFR.current.rotation.y = visualSteer

    // Wheel spin driven by actual linear speed
    const spinDelta = (spd / WHEEL_RADIUS) * dt
    if (wheelFL.current) wheelFL.current.rotation.x += spinDelta
    if (wheelFR.current) wheelFR.current.rotation.x += spinDelta
    if (wheelRL.current) wheelRL.current.rotation.x += spinDelta
    if (wheelRR.current) wheelRR.current.rotation.x += spinDelta
  })

  return (
    <group ref={groupRef}>
      <group ref={bodyRef}>
        <CarBody />
        <CharacterInCar characterId={characterId} />
      </group>
      <Wheel position={[-0.97, 0.3, 0.9]} steerRef={steerFL} spinRef={wheelFL} />
      <Wheel position={[0.97, 0.3, 0.9]} steerRef={steerFR} spinRef={wheelFR} />
      <Wheel position={[-0.97, 0.3, -0.9]} spinRef={wheelRL} />
      <Wheel position={[0.97, 0.3, -0.9]} spinRef={wheelRR} />
    </group>
  )
}

function SmokeEffect() {
  const pointsRef = useRef<THREE.Points>(null)

  const geo = useMemo(() => {
    const arr = new Float32Array(60)
    for (let i = 0; i < 60; i += 3) {
      const idx = i / 3
      arr[i] = Math.sin(idx * 1.9) * 0.28
      arr[i + 1] = ((idx * 0.37) % 1.8)
      arr[i + 2] = Math.cos(idx * 2.3) * 0.28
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
        const idx = i / 3
        arr[i] = Math.sin(idx * 2.7 + arr[i + 1]) * 0.28
        arr[i + 1] = 0
        arr[i + 2] = Math.cos(idx * 3.1 + arr[i + 1]) * 0.28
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

function isBlockedBySolidObstacle(x: number, z: number): { blocked: boolean; label?: string } {
  for (let i = 0; i < STATIC_OBSTACLES.length; i++) {
    const obs = STATIC_OBSTACLES[i]
    if (!obs.active || obs.effect !== 'block') continue
    if (Math.hypot(x - obs.x, z - obs.z) < obs.radius + CAR_RADIUS * 0.65) {
      return { blocked: true, label: obs.label }
    }
  }
  return { blocked: false }
}

function canPlaceCar(x: number, z: number): boolean {
  if (Math.abs(x) > MAP_BOUND || Math.abs(z) > MAP_BOUND) return false
  if (!isDrivableSurface(x, z)) return false
  if (isBlockedByBuilding(x, z, CAR_RADIUS * 0.72)) return false
  if (isBlockedBySolidObstacle(x, z).blocked) return false
  return true
}

// ── Main vehicle controller ──────────────────────────────────────────────────
export default function PlayerCar() {
  const groupRef = useRef<THREE.Group>(null)
  const posRef = useRef(STARTING_POSITION.clone())
  const rotRef = useRef(0)
  const speedRef = useRef(0)
  const steerAngleRef = useRef(0)
  const prevPosRef = useRef(STARTING_POSITION.clone())
  const obstacleCooldownRef = useRef<Map<string, number>>(new Map())
  const destinationQuizOpenedRef = useRef(false)
  const lastActiveMissionIdRef = useRef<string | null>(null)

  const gameState = useGameStore((s) => s.gameState)
  const runId = useGameStore((s) => s.runId)
  const missions = useGameStore((s) => s.missions)
  const collisionCheckpoint = useGameStore((s) => s.collisionCheckpoint)
  const selectedCharacter = useGameStore((s) => s.settings.selectedCharacter)

  const isBreakdown = gameState === 'BREAKDOWN'

  // Track active mission changes to reset quiz flag
  useEffect(() => {
    const activeMission = missions.find((m) => m.active && !m.completed)
    const currentMissionId = activeMission?.id ?? null
    
    if (currentMissionId !== lastActiveMissionIdRef.current) {
      lastActiveMissionIdRef.current = currentMissionId
      destinationQuizOpenedRef.current = false
    }
  }, [missions])

  // Respawn from collision checkpoint (5 meters back)
  useEffect(() => {
    if (gameState === 'PLAYING' && collisionCheckpoint) {
      // Respawn 5 meters back from collision
      const angle = Math.atan2(
        posRef.current.x - collisionCheckpoint.x,
        posRef.current.z - collisionCheckpoint.z
      )
      const respawnX = collisionCheckpoint.x + Math.sin(angle) * 5
      const respawnZ = collisionCheckpoint.z + Math.cos(angle) * 5
      
      posRef.current.set(respawnX, STARTING_POSITION.y, respawnZ)
      prevPosRef.current.copy(posRef.current)
      speedRef.current = 0
      
      if (groupRef.current) {
        groupRef.current.position.copy(posRef.current)
      }
      
      // Clear checkpoint after respawn
      useGameStore.setState({ collisionCheckpoint: null })
    }
  }, [gameState, collisionCheckpoint])

  // Reset vehicle state whenever a new run starts
  useEffect(() => {
    posRef.current.copy(STARTING_POSITION)
    rotRef.current = 0
    speedRef.current = 0
    steerAngleRef.current = 0
    prevPosRef.current.copy(STARTING_POSITION)
    obstacleCooldownRef.current.clear()
    destinationQuizOpenedRef.current = false
    lastActiveMissionIdRef.current = null
    Object.keys(keys).forEach((k) => {
      keys[k] = false
    })
    if (groupRef.current) {
      groupRef.current.position.copy(STARTING_POSITION)
      groupRef.current.rotation.y = 0
    }
  }, [runId])

  // Keyboard input
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      const k = e.key.toLowerCase()
      const wasDown = keys[k]
      keys[k] = true

      // Nitro activation (Shift key)
      if ((k === 'shift') && !wasDown) {
        const st = useGameStore.getState()
        if (st.activateNitro()) {
          sfx.nitro()
        }
      }

      if (k === 'escape' && !wasDown) {
        const st = useGameStore.getState()
        if (st.gameState === 'PLAYING' || st.gameState === 'APPROACHING_STATION') {
          st.pauseGame()
        } else if (st.gameState === 'PAUSED') {
          st.resumeGame()
        }
      }
      if (k === 'c' && !wasDown) {
        const st = useGameStore.getState()
        if (st.gameState === 'PLAYING' || st.gameState === 'APPROACHING_STATION') {
          st.cycleCameraMode()
          sfx.cameraSwitch()
        }
      }
    }
    const onUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false
    }
    const onBlur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false
      })
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  // Mobile / touch key bridge
  useEffect(() => {
    keyBridgeRef.current = {
      down: (k: string) => {
        keys[k.toLowerCase()] = true
      },
      up: (k: string) => {
        keys[k.toLowerCase()] = false
      },
    }
    return () => {
      keyBridgeRef.current = null
    }
  }, [])

  // Auto-resume after refueling animation
  useEffect(() => {
    if (gameState !== 'REFUELING') return
    const t = setTimeout(() => {
      useGameStore.getState().setGameState('PLAYING')
    }, 2200)
    return () => clearTimeout(t)
  }, [gameState])

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current) return

    const dt = Math.min(rawDelta, 0.05)
    const elapsed = clock.getElapsedTime()
    const st = useGameStore.getState()

    if (st.gameState !== 'PLAYING' && st.gameState !== 'APPROACHING_STATION') {
      speedRef.current = 0
      carSpeedRef.current = 0
      groupRef.current.position.copy(posRef.current)
      groupRef.current.rotation.y = rotRef.current
      carPositionRef.current.copy(posRef.current)
      carRotationRef.current = rotRef.current
      return
    }

    // E interaction (keyboard or mobile button)
    if (keys['e']) {
      if (st.gameState === 'APPROACHING_STATION') {
        keys['e'] = false
        st.openQuiz()
        return
      }
    }

    // Update effect timers
    if (carSlowTimerRef.current > 0) carSlowTimerRef.current = Math.max(0, carSlowTimerRef.current - dt)
    if (carShakeTimerRef.current > 0) carShakeTimerRef.current = Math.max(0, carShakeTimerRef.current - dt)
    if (carStopTimerRef.current > 0) carStopTimerRef.current = Math.max(0, carStopTimerRef.current - dt)

    const fwd = Boolean(keys['w'] || keys['arrowup'])
    const bwd = Boolean(keys['s'] || keys['arrowdown'])
    const left = Boolean(keys['a'] || keys['arrowleft'])
    const rgt = Boolean(keys['d'] || keys['arrowright'])

    const isBriefStop = carStopTimerRef.current > 0
    const maxFwd = carSlowTimerRef.current > 0 ? MAX_FWD_SPEED * 0.55 : MAX_FWD_SPEED

    // Nitro boost multiplier
    const nitroActive = st.nitroActive
    const speedMultiplier = nitroActive ? 1.65 : 1.0

    // Update nitro state
    st.updateNitro(dt)

    // Smooth steering interpolation
    const targetSteer = (left ? 1 : 0) - (rgt ? 1 : 0)
    steerAngleRef.current += (targetSteer - steerAngleRef.current) * Math.min(1, 10 * dt)

    if (isBriefStop) {
      speedRef.current = 0
    } else if (fwd && !bwd) {
      const rate = speedRef.current < 0 ? BRAKE_RATE : ACCEL_RATE
      speedRef.current = Math.min(maxFwd * speedMultiplier, speedRef.current + rate * dt)
    } else if (bwd && !fwd) {
      const rate = speedRef.current > 0 ? BRAKE_RATE : ACCEL_RATE * 0.75
      speedRef.current = Math.max(-MAX_REV_SPEED, speedRef.current - rate * dt)
    } else {
      // Coasting deceleration
      if (Math.abs(speedRef.current) <= COAST_DECEL * dt) {
        speedRef.current = 0
      } else {
        speedRef.current -= Math.sign(speedRef.current) * COAST_DECEL * dt
      }
    }

    // Smooth turning (invert steer direction when reversing for intuitive car handling,
    // while allowing gentle pivot at low speed so young players never get stuck)
    const speedRatio = Math.abs(speedRef.current) / MAX_FWD_SPEED
    const turnFactor = 0.45 + 0.55 * Math.min(1, speedRatio * 2.2)
    const reverseSign = speedRef.current < -0.6 ? -1 : 1
    rotRef.current += steerAngleRef.current * TURN_SPEED * turnFactor * reverseSign * dt

    // Sub-stepped movement to prevent tunneling through obstacles or road boundaries
    const totalMove = speedRef.current * dt
    if (Math.abs(totalMove) > 0.0005) {
      const steps = Math.max(1, Math.ceil(Math.abs(totalMove) / 0.4))
      const stepLen = totalMove / steps
      const sinR = Math.sin(rotRef.current)
      const cosR = Math.cos(rotRef.current)

      for (let s = 0; s < steps; s++) {
        const nx = THREE.MathUtils.clamp(posRef.current.x + sinR * stepLen, -MAP_BOUND, MAP_BOUND)
        const nz = THREE.MathUtils.clamp(posRef.current.z + cosR * stepLen, -MAP_BOUND, MAP_BOUND)
        const px = posRef.current.x
        const pz = posRef.current.z

        if (canPlaceCar(nx, nz)) {
          posRef.current.x = nx
          posRef.current.z = nz
        } else if (canPlaceCar(nx, pz)) {
          posRef.current.x = nx
          speedRef.current *= 0.88
        } else if (canPlaceCar(px, nz)) {
          posRef.current.z = nz
          speedRef.current *= 0.88
        } else {
          // Check if blocked specifically by a road barrier to notify player
          const blk = isBlockedBySolidObstacle(nx, nz)
          if (blk.blocked) {
            const lastWarn = obstacleCooldownRef.current.get('barrier-warn') ?? -10
            if (elapsed - lastWarn > 3.0) {
              obstacleCooldownRef.current.set('barrier-warn', elapsed)
              sfx.bump()
              st.pushNotification(
                blk.label ? `${blk.label}! Cari jalan memutar.` : 'Jalan terhalang! Cari rute lain.',
                'warning'
              )
            }
          }
          speedRef.current = 0
          break
        }
      }
    }

    // ── Non-blocking static obstacles (cones, potholes) ──
    for (let i = 0; i < STATIC_OBSTACLES.length; i++) {
      const obs = STATIC_OBSTACLES[i]
      if (!obs.active || obs.effect === 'block') continue
      const d = Math.hypot(posRef.current.x - obs.x, posRef.current.z - obs.z)
      if (d < obs.radius + CAR_RADIUS * 0.7) {
        const lastHit = obstacleCooldownRef.current.get(obs.id) ?? -10
        if (elapsed - lastHit > 3.0) {
          obstacleCooldownRef.current.set(obs.id, elapsed)
          if (obs.effect === 'slow') {
            carSlowTimerRef.current = 2.4
            speedRef.current = Math.min(speedRef.current, MAX_FWD_SPEED * 0.5)
            sfx.coneHit()
            st.pushNotification('Kena kerucut! Kecepatan melambat sebentar.', 'warning')
          } else if (obs.effect === 'shake') {
            carShakeTimerRef.current = 0.9
            sfx.pothole()
            st.pushNotification('Jalan berlubang! Hati-hati mengemudi.', 'warning')
          }
        }
      }
    }

    // ── Crossing pedestrians yield check ──
    const peds = crossingPedestriansRef.current
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i]
      if (!p.active) continue
      const d = Math.hypot(posRef.current.x - p.x, posRef.current.z - p.z)
      if (d < 2.9) {
        carSlowTimerRef.current = Math.max(carSlowTimerRef.current, 1.2)
        speedRef.current = Math.min(speedRef.current, MAX_FWD_SPEED * 0.4)
        const lastPed = obstacleCooldownRef.current.get(p.id) ?? -10
        if (elapsed - lastPed > 4.0) {
          obstacleCooldownRef.current.set(p.id, elapsed)
          st.pushNotification('Pejalan kaki menyeberang! Pelan-pelan ya.', 'info')
        }
      }
    }

    // ── NPC vehicle collision (accurate local-box check -> Fuel Penalty) ──
    const npcs = npcVehiclesRef.current
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i]
      if (!npc.active) continue
      const dx = posRef.current.x - npc.x
      const dz = posRef.current.z - npc.z
      if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5) continue

      const sinNpc = Math.sin(npc.rotation)
      const cosNpc = Math.cos(npc.rotation)
      const along = Math.abs(dx * sinNpc + dz * cosNpc)
      const across = Math.abs(dx * cosNpc - dz * sinNpc)

      if (along < npc.length * 0.45 + 1.1 && across < npc.width * 0.45 + 0.72) {
        speedRef.current = 0
        carSpeedRef.current = 0
        sfx.wrong()
        st.triggerCrash(posRef.current.x, posRef.current.z)
        return
      }
    }

    // Sync rendered transform & shared refs
    groupRef.current.position.copy(posRef.current)
    groupRef.current.rotation.y = rotRef.current
    carPositionRef.current.copy(posRef.current)
    carRotationRef.current = rotRef.current
    carSpeedRef.current = speedRef.current

    // Fuel consumption strictly based on actual distance driven
    const dist = posRef.current.distanceTo(prevPosRef.current)
    prevPosRef.current.copy(posRef.current)
    if (dist > 0.001 && Math.abs(speedRef.current) > 0.05) {
      st.consumeFuel(dist * FUEL_CONSUMPTION_RATE)
    }

    // Gas station proximity across all SPBUs
    let nearAnyStation = false
    for (let i = 0; i < GAS_STATIONS.length; i++) {
      if (posRef.current.distanceTo(GAS_STATIONS[i].position) < GAS_STATIONS[i].radius) {
        nearAnyStation = true
        break
      }
    }
    if (nearAnyStation && st.gameState === 'PLAYING') {
      st.setGameState('APPROACHING_STATION')
    } else if (!nearAnyStation && st.gameState === 'APPROACHING_STATION') {
      st.setGameState('PLAYING')
    }

    // Destination arrival - require quiz before completing mission
    const activeMission = st.missions.find((m) => m.active && !m.completed)
    if (activeMission && !destinationQuizOpenedRef.current) {
      const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
      if (dest) {
        const distToDest = posRef.current.distanceTo(dest.position)
        if (distToDest < ARRIVAL_RADIUS) {
          // Player reached destination - open quiz once
          destinationQuizOpenedRef.current = true
          st.openDestinationQuiz()
        }
      }
    }
  })

  return (
    <group
      ref={groupRef}
      position={[STARTING_POSITION.x, STARTING_POSITION.y, STARTING_POSITION.z]}
    >
      <CarMesh breakdownShake={isBreakdown} steerAngleRef={steerAngleRef} characterId={selectedCharacter} />
      {isBreakdown && <SmokeEffect />}
    </group>
  )
}
