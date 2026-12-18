import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../../store/gameStore'
import { carPositionRef } from '../../systems/vehicleState'
import { computeEnvironment } from '../../systems/weatherSystem'
import type { WeatherType } from '../../types'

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

  const initialEnv = useMemo(
    () => computeEnvironment(settings.weatherType, settings.timeOfDay),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const currentEnvRef = useRef(initialEnv)
  const prevEnvRef = useRef(initialEnv)
  const transitionRef = useRef(1)
  const dynamicTimerRef = useRef(0)

  useEffect(() => {
    if (sunRef.current) {
      sunRef.current.target = targetObj
      scene.add(targetObj)
    }
    return () => {
      scene.remove(targetObj)
    }
  }, [scene, targetObj])

  useEffect(() => {
    prevEnvRef.current = currentEnvRef.current
    currentEnvRef.current = computeEnvironment(settings.weatherType, settings.timeOfDay)
    transitionRef.current = 0
  }, [settings.weatherType, settings.timeOfDay])

  useFrame((state, dt) => {
    const sun = sunRef.current
    const ambient = ambientRef.current
    const hemi = hemiRef.current
    const fill = fillRef.current
    if (!sun || !ambient || !hemi || !fill) return

    if (transitionRef.current < 1) {
      transitionRef.current = Math.min(1, transitionRef.current + dt * 0.8)
    }
    const t = transitionRef.current
    const prev = prevEnvRef.current
    const next = currentEnvRef.current

    const sunIntensity = lerpNum(prev.sunIntensity, next.sunIntensity, t)
    const ambientIntensity = lerpNum(prev.ambientIntensity, next.ambientIntensity, t)
    const sunColor = lerpColor(prev.sunColor, next.sunColor, t)
    const ambientColor = lerpColor(prev.ambientColor, next.ambientColor, t)
    const skyColor = lerpColor(prev.skyColor, next.skyColor, t)

    sun.intensity = sunIntensity
    sun.color.set(sunColor)
    ambient.intensity = ambientIntensity
    ambient.color.set(ambientColor)

    const car = useGameStore.getState().gameState === 'MAIN_MENU' ? { x: 0, z: -20 } : carPositionRef.current
    const sp = next.sunPosition
    sun.position.set(car.x + sp[0], sp[1], car.z + sp[2])
    targetObj.position.set(car.x, 0, car.z)
    targetObj.updateMatrixWorld()

    hemi.color.set(skyColor)
    hemi.groundColor.set('#96B89A')
    hemi.intensity = lerpNum(0.42, 0.6, ambientIntensity / 1.1)

    state.scene.background = new THREE.Color(lerpColor(prev.skyHorizonColor, next.skyHorizonColor, t))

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

    if (settings.dynamicWeather) {
      dynamicTimerRef.current += dt
      if (dynamicTimerRef.current >= 120) {
        dynamicTimerRef.current = 0
        const types: WeatherType[] = ['clear', 'overcast', 'rain', 'fog']
        const nextWeather = types[Math.floor(Math.random() * types.length)]
        if (nextWeather !== settings.weatherType) {
          updateSettings({ weatherType: nextWeather })
        }
      }
    }
  })

  return (
    <>
      <primitive object={targetObj} />

      <directionalLight
        ref={sunRef}
        position={[42, 62, 28]}
        intensity={1.65}
        color="#FFF8EA"
        castShadow={shadowsEnabled}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={170}
        shadow-camera-left={-52}
        shadow-camera-right={52}
        shadow-camera-top={52}
        shadow-camera-bottom={-52}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      <ambientLight ref={ambientRef} intensity={1.05} color="#F3F7FB" />
      <hemisphereLight ref={hemiRef} args={['#A4D6F3', '#96B89A', 0.55]} />
      <directionalLight ref={fillRef} position={[-42, 36, -32]} intensity={0.43} color="#D4E6F5" />
    </>
  )
}
