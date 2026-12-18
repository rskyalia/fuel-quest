import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as THREE from 'three'
import type { NPCVehicleType } from '../../types'

const shellGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12)
const boxGeo = new THREE.BoxGeometry(1, 1, 1)
const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.18, 10)
const glassMat = new THREE.MeshStandardMaterial({
  color: '#27435D',
  roughness: 0.1,
  metalness: 0.25,
})
const trimMat = new THREE.MeshStandardMaterial({ color: '#DDE2E0', roughness: 0.6 })
const wheelMat = new THREE.MeshStandardMaterial({ color: '#2E3A3F', roughness: 0.9 })
const headlightMat = new THREE.MeshStandardMaterial({
  color: '#FFF4C2',
  emissive: '#F6D982',
  emissiveIntensity: 0.65,
})
const taillightMat = new THREE.MeshStandardMaterial({
  color: '#FF5A4E',
  emissive: '#E84A3E',
  emissiveIntensity: 0.55,
})
const bodyMatCache = new Map<string, THREE.MeshStandardMaterial>()

function getBodyMat(color: string): THREE.MeshStandardMaterial {
  let m = bodyMatCache.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 })
    bodyMatCache.set(color, m)
  }
  return m
}

interface TrafficVehicleProps {
  type: NPCVehicleType
  color: string
  groupRef: (el: THREE.Group | null) => void
}

export default function TrafficVehicle({ type, color, groupRef }: TrafficVehicleProps) {
  const bodyMat = getBodyMat(color)

  const isBus = type === 'bus'
  const isVan = type === 'van'
  const isTaxi = type === 'taxi'
  const isFamily = type === 'family'

  const bodyLen = isBus ? 4.0 : isVan ? 3.2 : isFamily ? 2.9 : 2.65
  const bodyW = isBus ? 1.65 : isVan ? 1.58 : 1.48
  const bodyH = isBus ? 0.95 : isVan ? 0.85 : 0.44
  const cabinLen = isBus ? 3.6 : isVan ? 2.5 : isFamily ? 1.9 : 1.5
  const cabinH = isBus ? 0.65 : isVan ? 0.6 : 0.52
  const cabinZ = isBus ? -0.1 : isVan ? -0.25 : -0.12
  const wheelZ = bodyLen * 0.34
  const wheelX = bodyW * 0.52

  return (
    <group ref={groupRef} visible={false}>
      {/* Lower body */}
      <mesh
        position={[0, 0.24 + bodyH / 2, 0]}
        scale={[bodyW, bodyH, bodyLen]}
        geometry={shellGeo}
        material={bodyMat}
        castShadow
      />

      {/* Cabin / upper body */}
      <mesh
        position={[0, 0.24 + bodyH + cabinH / 2 - 0.04, cabinZ]}
        scale={[bodyW * 0.88, cabinH, cabinLen]}
        geometry={shellGeo}
        material={bodyMat}
        castShadow
      />

      {/* Front windshield */}
      <mesh
        position={[0, 0.24 + bodyH + cabinH * 0.45, cabinZ + cabinLen / 2 + 0.01]}
        scale={[bodyW * 0.76, cabinH * 0.72, 0.05]}
        geometry={boxGeo}
        material={glassMat}
      />

      {/* Rear window */}
      <mesh
        position={[0, 0.24 + bodyH + cabinH * 0.45, cabinZ - cabinLen / 2 - 0.01]}
        scale={[bodyW * 0.74, cabinH * 0.65, 0.05]}
        geometry={boxGeo}
        material={glassMat}
      />

      {/* Side windows */}
      <mesh
        position={[-bodyW * 0.445, 0.24 + bodyH + cabinH * 0.45, cabinZ]}
        scale={[0.05, cabinH * 0.62, cabinLen * 0.78]}
        geometry={boxGeo}
        material={glassMat}
      />
      <mesh
        position={[bodyW * 0.445, 0.24 + bodyH + cabinH * 0.45, cabinZ]}
        scale={[0.05, cabinH * 0.62, cabinLen * 0.78]}
        geometry={boxGeo}
        material={glassMat}
      />

      {[-1, 1].map(side => (
        <group key={side}>
          {(isBus ? [-1, -0.5, 0, 0.5, 1] : [0]).map(t => (
            <mesh key={t} geometry={boxGeo} material={bodyMat}
              position={[side * bodyW * 0.45, 0.24 + bodyH + cabinH * 0.45, cabinZ + t * cabinLen * 0.31]}
              scale={[0.065, cabinH * 0.7, 0.085]} />
          ))}
          <mesh geometry={shellGeo} material={wheelMat}
            position={[side * bodyW * 0.52, bodyH + 0.31, cabinZ + cabinLen * 0.35]} scale={[0.22, 0.12, 0.13]} />
        </group>
      ))}
      <mesh geometry={boxGeo} material={wheelMat} position={[0, 0.41, bodyLen / 2]} scale={[0.58, 0.18, 0.04]} />
      <mesh geometry={boxGeo} material={trimMat} position={[0, 0.41, -bodyLen / 2]} scale={[0.4, 0.14, 0.04]} />
      {/* Taxi roof sign */}
      {isTaxi && (
        <mesh
          position={[0, 0.24 + bodyH + cabinH + 0.08, 0]}
          scale={[0.55, 0.16, 0.28]}
          geometry={boxGeo}
          material={trimMat}
        />
      )}

      {/* Bus dark stripe */}
      {isBus && (
        <mesh
          position={[0, 0.62, 0]}
          scale={[bodyW + 0.03, 0.12, bodyLen + 0.02]}
          geometry={boxGeo}
          material={wheelMat}
        />
      )}

      {/* Headlights (+Z front) */}
      <mesh
        position={[-bodyW * 0.34, 0.42, bodyLen / 2 + 0.02]}
        scale={[0.24, 0.14, 0.04]}
        geometry={boxGeo}
        material={headlightMat}
      />
      <mesh
        position={[bodyW * 0.34, 0.42, bodyLen / 2 + 0.02]}
        scale={[0.24, 0.14, 0.04]}
        geometry={boxGeo}
        material={headlightMat}
      />

      {/* Taillights (-Z rear) */}
      <mesh
        position={[-bodyW * 0.34, 0.42, -bodyLen / 2 - 0.02]}
        scale={[0.22, 0.12, 0.04]}
        geometry={boxGeo}
        material={taillightMat}
      />
      <mesh
        position={[bodyW * 0.34, 0.42, -bodyLen / 2 - 0.02]}
        scale={[0.22, 0.12, 0.04]}
        geometry={boxGeo}
        material={taillightMat}
      />

      {/* Wheels */}
      {[
        [-wheelX, 0.26, wheelZ],
        [wheelX, 0.26, wheelZ],
        [-wheelX, 0.26, -wheelZ],
        [wheelX, 0.26, -wheelZ],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          position={[wx, wy, wz]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={wheelGeo}
          material={wheelMat}
        />
      ))}
    </group>
  )
}
