import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { carPositionRef } from '../vehicle/PlayerCar'
import { useGameStore } from '../../store/gameStore'

// ── True isometric (dimetric) angles ─────────────────────────────────────────
const ISO_AZIMUTH   = Math.PI / 4                   // 45° azimuth
const ISO_ELEVATION = Math.atan(1 / Math.sqrt(2))   // ≈ 35.26° elevation

// Distance from target — calibrated so the city fills the screen nicely
// at the default FOV (18°). Zoom steps change FOV, not distance.
const CAM_DISTANCE = 90

const VIEW_DIR = new THREE.Vector3(
  -Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH),
  -Math.sin(ISO_ELEVATION),
  -Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH)
).normalize()

const BASE_OFFSET = VIEW_DIR.clone().multiplyScalar(-CAM_DISTANCE)

const LERP_SPEED = 0.08
const _desired   = new THREE.Vector3()
const _target    = new THREE.Vector3()

export default function IsometricCamera() {
  const { camera, size } = useThree()
  const prevFov = useRef(-1)

  const cameraFov = useGameStore((s) => s.settings.cameraFov)

  useEffect(() => {
    if (cameraFov === prevFov.current) return
    prevFov.current = cameraFov
    const cam = camera as THREE.PerspectiveCamera
    cam.fov  = cameraFov
    cam.near = 0.5
    cam.far  = 600
    cam.updateProjectionMatrix()
  }, [camera, cameraFov])

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.aspect = size.width / size.height
    cam.updateProjectionMatrix()
  }, [camera, size])

  useFrame(() => {
    const car = carPositionRef.current
    _target.set(car.x, 0, car.z)
    _desired.addVectors(BASE_OFFSET, _target)
    camera.position.lerp(_desired, LERP_SPEED)
    camera.lookAt(_target)
  })

  return null
}
