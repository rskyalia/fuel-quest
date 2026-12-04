import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { carPositionRef } from '../vehicle/PlayerCar'
import { useGameStore } from '../../store/gameStore'

// ── True isometric angles ────────────────────────────────────────────────────
const ISO_AZIMUTH   = Math.PI / 4
const ISO_ELEVATION = Math.atan(1 / Math.sqrt(2))  // ~35.26°

// Camera sits further back so more city is visible at any FOV
const CAM_DISTANCE  = 160

const VIEW_DIR = new THREE.Vector3(
  -Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH),
  -Math.sin(ISO_ELEVATION),
  -Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH)
).normalize()

const BASE_OFFSET = VIEW_DIR.clone().multiplyScalar(-CAM_DISTANCE)
const LERP_SPEED  = 0.07

const _desired = new THREE.Vector3()
const _target  = new THREE.Vector3()

export default function IsometricCamera() {
  const { camera, size } = useThree()
  const prevFov = useRef(-1)

  // cameraFov slider: 5 = narrow/close, 25 = wide/far overview
  const cameraFov = useGameStore((s) => s.settings.cameraFov)

  // Apply FOV whenever it changes
  useEffect(() => {
    if (cameraFov === prevFov.current) return
    prevFov.current = cameraFov
    const cam = camera as THREE.PerspectiveCamera
    cam.fov  = cameraFov
    cam.near = 1
    cam.far  = 800
    cam.updateProjectionMatrix()
  }, [camera, cameraFov])

  // Adjust aspect on resize
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.aspect = size.width / size.height
    cam.updateProjectionMatrix()
  }, [camera, size])

  useFrame(() => {
    const car = carPositionRef.current
    _target.set(car.x, 0, car.z)
    _desired.copy(BASE_OFFSET).add(_target)
    camera.position.lerp(_desired, LERP_SPEED)
    camera.lookAt(_target)
  })

  return null
}
