import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { carPositionRef } from '../vehicle/PlayerCar'

const CAMERA_HEIGHT  = 20
const CAMERA_DIST    = 26
const ISO_ANGLE      = Math.PI / 4   // 45° around Y axis
const LERP_SPEED     = 0.07

// Fixed isometric offset (south-east viewpoint)
const CAM_OFFSET = new THREE.Vector3(
  CAMERA_DIST * Math.sin(ISO_ANGLE),
  CAMERA_HEIGHT,
  CAMERA_DIST * Math.cos(ISO_ANGLE)
)

const _desired  = new THREE.Vector3()
const _lookAt   = new THREE.Vector3()

export default function IsometricCamera() {
  const { camera } = useThree()

  // Apply narrow FOV once to simulate orthographic feel
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.fov  = 28
    cam.near = 0.5
    cam.far  = 400
    cam.updateProjectionMatrix()
  }, [camera])

  useFrame(() => {
    const car = carPositionRef.current

    _desired.set(
      car.x + CAM_OFFSET.x,
      CAM_OFFSET.y,
      car.z + CAM_OFFSET.z
    )
    camera.position.lerp(_desired, LERP_SPEED)

    _lookAt.set(car.x, 0.5, car.z)
    camera.lookAt(_lookAt)
  })

  return null
}
