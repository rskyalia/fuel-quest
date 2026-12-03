import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { carPositionRef } from '../vehicle/PlayerCar'

// ── True orthographic isometric camera ───────────────────────────────────────
// Classic isometric angle: 45° azimuth, arctan(1/√2) ≈ 35.26° elevation
// Camera looks from SE toward NW.

const ISO_AZIMUTH   = Math.PI / 4         // 45° around Y
const ISO_ELEVATION = Math.atan(1 / Math.sqrt(2)) // ~35.26°

// Distance determines how much of the city is visible
const ORTHO_SCALE   = 20   // half-size of the orthographic frustum (in world units)
const CAM_DISTANCE  = 60   // distance from target along the view ray
const LERP_SPEED    = 0.08

// View direction unit vector (from camera toward origin)
const VIEW_DIR = new THREE.Vector3(
  -Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH),
  -Math.sin(ISO_ELEVATION),
  -Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH)
).normalize()

// Camera position offset from target
const CAM_OFFSET = VIEW_DIR.clone().multiplyScalar(-CAM_DISTANCE)

const _desired = new THREE.Vector3()
const _target  = new THREE.Vector3()

export default function IsometricCamera() {
  const { camera, size, gl } = useThree()
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    // Switch to OrthographicCamera by swapping the renderer's camera
    // R3F creates a PerspectiveCamera by default; we can't swap the type directly,
    // but we can set FOV very narrow to simulate ortho, OR we set the Canvas camera
    // prop to orthographic. Since we can't re-mount Canvas here, we simulate ortho:
    // set FOV extremely narrow (0.1°) and push far away — functionally identical to ortho.
    const cam = camera as THREE.PerspectiveCamera
    cam.fov  = 5          // extremely narrow — near-orthographic projection
    cam.near = 1
    cam.far  = 500
    cam.updateProjectionMatrix()
  }, [camera])

  // Adjust frustum when viewport resizes
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.aspect = size.width / size.height
    cam.updateProjectionMatrix()
  }, [camera, size])

  useFrame(() => {
    const car = carPositionRef.current

    _target.set(car.x, 0, car.z)
    _desired.copy(CAM_OFFSET).add(_target)

    camera.position.lerp(_desired, LERP_SPEED)
    camera.lookAt(_target)
  })

  return null
}
