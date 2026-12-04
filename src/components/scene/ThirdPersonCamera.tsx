import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { carPositionRef, carRotationRef } from '../../systems/vehicleState'
import { isPointInsideBuilding } from '../../data/cityLayout'
import { useGameStore } from '../../store/gameStore'

const CHASE_PRESETS = {
  chase: {
    height: 7.5,
    distance: 13.0,
    lookAhead: 6.5,
    lookHeight: 1.2,
    posStiffness: 7.5,
    yawStiffness: 5.5,
  },
  'high-chase': {
    height: 11.5,
    distance: 16.5,
    lookAhead: 8.0,
    lookHeight: 1.0,
    posStiffness: 6.5,
    yawStiffness: 5.0,
  },
} as const

const _carAnchor = new THREE.Vector3()
const _desiredPos = new THREE.Vector3()
const _safePos = new THREE.Vector3()
const _lookTarget = new THREE.Vector3()
const _smoothLook = new THREE.Vector3()

export default function ThirdPersonCamera() {
  const camRef = useRef<THREE.PerspectiveCamera>(null)
  const { size } = useThree()

  const cameraFov = useGameStore((s) => s.settings.cameraFov)
  const cameraMode = useGameStore((s) => s.settings.cameraMode)
  const cameraResetTick = useGameStore((s) => s.cameraResetTick)
  const runId = useGameStore((s) => s.runId)

  const smoothYawRef = useRef(0)
  const initializedRef = useRef(false)

  // Snap camera behind car on new run or explicit camera reset
  useEffect(() => {
    initializedRef.current = false
  }, [runId, cameraResetTick])

  useFrame((_, rawDelta) => {
    const cam = camRef.current
    if (!cam) return

    const dt = Math.min(rawDelta, 0.05)
    const preset = CHASE_PRESETS[cameraMode]
    const carPos = carPositionRef.current
    const targetYaw = carRotationRef.current

    if (!initializedRef.current) {
      smoothYawRef.current = targetYaw
      const fwdX = Math.sin(targetYaw)
      const fwdZ = Math.cos(targetYaw)
      _desiredPos.set(
        carPos.x - fwdX * preset.distance,
        Math.max(1.4, carPos.y + preset.height),
        carPos.z - fwdZ * preset.distance
      )
      _smoothLook.set(
        carPos.x + fwdX * preset.lookAhead,
        carPos.y + preset.lookHeight,
        carPos.z + fwdZ * preset.lookAhead
      )
      cam.position.copy(_desiredPos)
      cam.lookAt(_smoothLook)
      initializedRef.current = true
      return
    }

    // Shortest-angle yaw interpolation
    const yawDiff = Math.atan2(
      Math.sin(targetYaw - smoothYawRef.current),
      Math.cos(targetYaw - smoothYawRef.current)
    )
    const yawAlpha = 1 - Math.exp(-preset.yawStiffness * dt)
    smoothYawRef.current += yawDiff * yawAlpha

    const fwdX = Math.sin(smoothYawRef.current)
    const fwdZ = Math.cos(smoothYawRef.current)

    _desiredPos.set(
      carPos.x - fwdX * preset.distance,
      Math.max(1.4, carPos.y + preset.height),
      carPos.z - fwdZ * preset.distance
    )

    // Prevent clipping through buildings along the car -> camera arm
    _carAnchor.set(carPos.x, carPos.y + 1.6, carPos.z)
    _safePos.copy(_desiredPos)
    const samples = 8
    for (let i = 1; i <= samples; i++) {
      const t = i / samples
      const sx = THREE.MathUtils.lerp(_carAnchor.x, _desiredPos.x, t)
      const sy = THREE.MathUtils.lerp(_carAnchor.y, _desiredPos.y, t)
      const sz = THREE.MathUtils.lerp(_carAnchor.z, _desiredPos.z, t)
      if (isPointInsideBuilding(sx, sy, sz, 0.75)) {
        const safeT = Math.max(0.28, (i - 1) / samples)
        _safePos.set(
          THREE.MathUtils.lerp(_carAnchor.x, _desiredPos.x, safeT),
          Math.max(2.0, THREE.MathUtils.lerp(_carAnchor.y, _desiredPos.y, safeT) + 1.2),
          THREE.MathUtils.lerp(_carAnchor.z, _desiredPos.z, safeT)
        )
        break
      }
    }
    _safePos.y = Math.max(1.4, _safePos.y)

    const posAlpha = 1 - Math.exp(-preset.posStiffness * dt)
    cam.position.lerp(_safePos, posAlpha)
    cam.position.y = Math.max(1.4, cam.position.y)

    _lookTarget.set(
      carPos.x + fwdX * preset.lookAhead,
      carPos.y + preset.lookHeight,
      carPos.z + fwdZ * preset.lookAhead
    )
    _smoothLook.lerp(_lookTarget, 1 - Math.exp(-9.0 * dt))
    cam.lookAt(_smoothLook)
  })

  return (
    <PerspectiveCamera
      ref={camRef}
      makeDefault
      fov={cameraFov}
      aspect={size.width / Math.max(1, size.height)}
      near={0.5}
      far={600}
      position={[0, 8, -7]}
    />
  )
}
