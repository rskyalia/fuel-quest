import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { carPositionRef } from '../../systems/vehicleState'
import {
  computeEnvironment,
  updateDynamicWeather,
} from '../../systems/weatherSystem'
import type { WeatherType } from '../../types'

// Smoothly lerp a hex string color
function lerpColor(a: string, b: string, t: number): string {
  const ca = new THREE.Color(a)
  const cb = new THREE.Color(b)
  ca.lerp(cb, t)
  return '#' + ca.getHexString()
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

interface DayCycleProps {
  shadowSize: number
  shadowsEnabled: boolean
}

export default function DayCycle({ shadowSize, shadowsEnabled }: DayCycleProps) {
  const { scene } = useThree()
  const settings = useGameStore((s) => s.settings)
  const updateSettings = useGameStore((s) => s.updateSettings)

  const sunRef = useRef<THREE.DirectionalLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)
  const targetObj = useMemo(() => new THREE.Object3D(), [])

  // Track current blended values for smooth transitions
  const currentEnvRef = useRef(computeEnvironment(settings.weatherType, settings.timeOfDay))
  const prevEnvRef = useRef(currentEnvRef.current)
  const transitionRef = useRef(1) // 0→1, 1 = fully at target
  const dynamicTimerRef = useRef(0)

  useEffect(() => {
    if (sunRef.current) {
      sunRef.current.target = targetObj
      scene.add(targetObj)
    }
    return () => { scene.remove(targetObj) }
  }, [scene, targetObj])

  // When settings change, start transition to new environment
  useEffect(() => {
    prevEnvRef.current = currentEnvRef.current
    currentEnvRef.current = computeEnvironment(settings.weatherType, settings.timeOfDay)
    transitionRef.current = 0
  }, [settings.weatherType, settings.timeOfDay])

  useFrame((state, dt) => {
    const { sun, ambient, hemi, fill, target } = {
      sun: sunRef.current,
      ambient: ambientRef.current,
      hemi: hemiRef.current,
      fill: fillRef.current,
      target: targetObj,
    }
    if (!sun || !ambient || !hemi || !fill) return

    // Advance transition
    if (transitionRef.current < 1) {
      transitionRef.current = Math.min(1, transitionRef.current + dt * 0.6)
    }
    const t = transitionRef.current
    const prev = prevEnvRef.current
    const next = currentEnvRef.current

    // Blend values
    const sunIntensity = lerpNum(prev.sunIntensity, next.sunIntensity, t)
    const ambientIntensity = lerpNum(prev.ambientIntensity, next.ambientIntensity, t)
    const sunColor = lerpColor(prev.sunColor, next.sunColor, t)
    const ambientColor = lerpColor(prev.ambientColor, next.ambientColor, t)
    const skyColor = lerpColor(prev.skyColor, next.skyColor, t)

    // Apply to lights
    sun.intensity = sunIntensity
    sun.color.set(sunColor)
    ambient.intensity = ambientIntensity
    ambient.color.set(ambientColor)

    // Sun follows car + offset from time-of-day position
    const car = carPositionRef.current
    const sp = next.sunPosition
    sun.position.set(car.x + sp[0], sp[1], car.z + sp[2])
    target.position.set(car.x, 0, car.z)
    target.updateMatrixWorld()

    // Hemi light blends sky/ground colors
    hemi.color.set(skyColor)
    hemi.groundColor.set(lerpColor(prev.fogColor, next.fogColor, t))
    hemi.intensity = lerpNum(0.4, 0.55, ambientIntensity / 1.1)

    // Background & fog color
    state.scene.background = new THREE.Color(lerpColor(prev.skyColor, next.skyColor, t))

    const fogNear = lerpNum(prev.fogNear, next.fogNear, t)
    const fogFar = lerpNum(prev.fogFar, next.fogFar, t)
    const fogColor = lerpColor(prev.fogColor, next.fogColor, t)
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color.set(fogColor)
      state.scene.fog.near = fogNear
      state.scene.fog.far = fogFar
    } else {
      state.scene.fog = new THREE.Fog(fogColor, fogNear, fogFar)
    }

    // Dynamic weather cycle
    if (settings.dynamicWeather) {
      dynamicTimerRef.current += dt
      if (dynamicTimerRef.current >= 120) {
        dynamicTimerRef.current = 0
        const types: WeatherType[] = ['clear', 'overcast', 'rain', 'fog']
        const next = types[Math.floor(Math.random() * types.length)]
        if (next !== settings.weatherType) {
          updateSettings({ weatherType: next })
        }
      }
    }
  })

  return (
    <>
      <primitive object={targetObj} />

      {/* Main sun light */}
      <directionalLight
        ref={sunRef}
        position={[35, 55, 25]}
        intensity={1.6}
        color="#FFF6E8"
        castShadow={shadowsEnabled}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Ambient fill */}
      <ambientLight ref={ambientRef} intensity={1.1} color="#F5F8FA" />

      {/* Hemisphere for sky/ground gradient */}
      <hemisphereLight ref={hemiRef} args={['#B8D8F0', '#D0E8D8', 0.55]} />

      {/* Soft fill from opposite side */}
      <directionalLight
        ref={fillRef}
        position={[-40, 35, -30]}
        intensity={0.6}
        color="#C8DDEF"
      />
    </>
  )
}
