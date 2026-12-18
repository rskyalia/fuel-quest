import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CROSSING_OFFSET } from '../../systems/roadNetwork'
import { TRAFFIC_LIGHTS } from '../../data/trafficLightLayout'
import {
  trafficLightStates,
  stepTrafficLights,
  syncPhaseCache,
  getFaceColor,
} from '../../systems/trafficLightSystem'
import { useGameStore } from '../../store/gameStore'

// ── Shared geometries & materials (created once) ───────────────────────────
const poleGeo  = new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8)
const armGeo   = new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8)
const boxGeo   = new THREE.BoxGeometry(0.42, 1.0, 0.36)
const lensGeo  = new THREE.SphereGeometry(0.11, 10, 8)
const visorGeo = new THREE.BoxGeometry(0.44, 0.08, 0.26)

const poleMat  = new THREE.MeshStandardMaterial({ color: '#B0B8BC', roughness: 0.6, metalness: 0.4 })
const boxMat   = new THREE.MeshStandardMaterial({ color: '#2E3A3F', roughness: 0.7 })

// Pre-create lens materials for each state (reused across all lights)
const matOff    = new THREE.MeshStandardMaterial({ color: '#2E3A3F', roughness: 0.5 })
const matRed    = new THREE.MeshStandardMaterial({ color: '#E88C87', emissive: '#CF3030', emissiveIntensity: 1.1, roughness: 0.3 })
const matYellow = new THREE.MeshStandardMaterial({ color: '#F6D982', emissive: '#D4A010', emissiveIntensity: 1.0, roughness: 0.3 })
const matGreen  = new THREE.MeshStandardMaterial({ color: '#A8CDBB', emissive: '#1A9444', emissiveIntensity: 1.1, roughness: 0.3 })

function getLensMat(needed: 'red' | 'yellow' | 'green', slot: 'red' | 'yellow' | 'green') {
  if (needed !== slot) return matOff
  if (slot === 'red') return matRed
  if (slot === 'yellow') return matYellow
  return matGreen
}

/** One traffic-light head (3 lenses in a box, mounted on a pole arm) */
function LightHead({
  position,
  rotation,
  stateIndex,
  direction,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  stateIndex: number
  direction: 'north' | 'south' | 'east' | 'west'
}) {
  const redRef    = useRef<THREE.Mesh>(null)
  const yellowRef = useRef<THREE.Mesh>(null)
  const greenRef  = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const phase = trafficLightStates[stateIndex]?.phase ?? 'green_ns'
    const color = getFaceColor(phase, direction)
    if (redRef.current)    redRef.current.material    = getLensMat(color, 'red')
    if (yellowRef.current) yellowRef.current.material = getLensMat(color, 'yellow')
    if (greenRef.current)  greenRef.current.material  = getLensMat(color, 'green')
  })

  return (
    <group position={position} rotation={rotation}>
      {/* Housing */}
      <mesh geometry={boxGeo} material={boxMat} castShadow />
      {/* Visor shades */}
      {[-0.3, 0.0, 0.3].map((dy, i) => (
        <mesh key={i} position={[0, dy, 0.22]} geometry={visorGeo} material={poleMat} />
      ))}
      {/* Lenses */}
      <mesh ref={redRef}    position={[0,  0.3, 0.19]} geometry={lensGeo} material={matOff} />
      <mesh ref={yellowRef} position={[0,  0.0, 0.19]} geometry={lensGeo} material={matOff} />
      <mesh ref={greenRef}  position={[0, -0.3, 0.19]} geometry={lensGeo} material={matOff} />
    </group>
  )
}

/** One full traffic-light pole with two heads (NS + EW) */
function TrafficLightPole({
  x,
  z,
  stateIndex,
}: {
  x: number
  z: number
  stateIndex: number
}) {
  return (
    <group position={[x + CROSSING_OFFSET + 0.62, 0, z + CROSSING_OFFSET + 0.62]}>
      {/* Vertical pole */}
      <mesh position={[0, 2.1, 0]} geometry={poleGeo} material={poleMat} castShadow />

      {/* Horizontal arm pointing west (for N/S traffic) */}
      <group position={[-1.1, 4.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh position={[0, 0, 0]} geometry={armGeo} material={poleMat} />
      </group>
      {/* Head for N/S traffic (faces south — looking at northbound) */}
      <LightHead
        position={[-2.2, 4.1, 0]}
        rotation={[0, 0, 0]}
        stateIndex={stateIndex}
        direction="north"
      />

      <LightHead position={[-2.2, 4.1, -0.38]} rotation={[0, Math.PI, 0]} stateIndex={stateIndex} direction="south" />
      <LightHead position={[-0.38, 3.6, -2.2]} rotation={[0, -Math.PI / 2, 0]} stateIndex={stateIndex} direction="west" />
      {/* Horizontal arm pointing south (for E/W traffic) */}
      <group position={[0, 3.6, -1.1]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0, 0]} geometry={armGeo} material={poleMat} />
      </group>
      {/* Head for E/W traffic (faces east — looking at westbound) */}
      <LightHead
        position={[0, 3.6, -2.2]}
        rotation={[0, Math.PI / 2, 0]}
        stateIndex={stateIndex}
        direction="east"
      />
    </group>
  )
}

/** Main component: renders all traffic lights and drives the timer */
export default function TrafficLights() {
  const gameState = useGameStore((s) => s.gameState)
  const isActive = gameState === 'MAIN_MENU' || gameState === 'PLAYING' || gameState === 'APPROACHING_STATION'

  useFrame((_, rawDelta) => {
    if (!isActive) return
    const dt = Math.min(rawDelta, 0.05)
    stepTrafficLights(dt)
    syncPhaseCache()
  })

  return (
    <group>
      {TRAFFIC_LIGHTS.map((tl, i) => (
        <TrafficLightPole
          key={tl.id}
          x={tl.position.x}
          z={tl.position.z}
          stateIndex={i}
        />
      ))}
    </group>
  )
}
