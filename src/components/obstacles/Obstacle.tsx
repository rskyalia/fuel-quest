import React from 'react'
import * as THREE from 'three'
import type { StaticObstacle } from '../../types'

const coneGeo = new THREE.ConeGeometry(0.32, 0.72, 10)
const coneBaseGeo = new THREE.BoxGeometry(0.7, 0.08, 0.7)
const coneStripeGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.16, 10)

const barrierBarGeo = new THREE.BoxGeometry(3.2, 0.34, 0.18)
const barrierLegGeo = new THREE.BoxGeometry(0.16, 0.95, 0.45)

const potholeGeo = new THREE.CylinderGeometry(0.95, 0.85, 0.04, 12)
const potholeRimGeo = new THREE.RingGeometry(0.85, 1.05, 12)

const fallenGeo = new THREE.BoxGeometry(1.15, 0.55, 0.85)

const orangeMat = new THREE.MeshStandardMaterial({ color: '#F28D52', roughness: 0.55 })
const whiteMat = new THREE.MeshStandardMaterial({ color: '#F4F5F3', roughness: 0.55 })
const darkMat = new THREE.MeshStandardMaterial({ color: '#48545A', roughness: 0.8 })
const yellowMat = new THREE.MeshStandardMaterial({ color: '#F6D982', roughness: 0.55 })
const coralMat = new THREE.MeshStandardMaterial({ color: '#E88C87', roughness: 0.6 })
const potholeMat = new THREE.MeshStandardMaterial({ color: '#5A656B', roughness: 0.95 })
const potholeRimMat = new THREE.MeshStandardMaterial({ color: '#8E989C', side: THREE.DoubleSide })
const crateMat = new THREE.MeshStandardMaterial({ color: '#C9A27E', roughness: 0.85 })

export default function Obstacle({ obstacle }: { obstacle: StaticObstacle }) {
  if (!obstacle.active) return null

  const { type, x, z, rotation } = obstacle

  if (type === 'cone') {
    return (
      <group position={[x, 0.04, z]} rotation={[0, rotation, 0]}>
        <mesh position={[0, 0.04, 0]} geometry={coneBaseGeo} material={darkMat} />
        <mesh position={[0, 0.4, 0]} geometry={coneGeo} material={orangeMat} castShadow />
        <mesh position={[0, 0.38, 0]} geometry={coneStripeGeo} material={whiteMat} />
      </group>
    )
  }

  if (type === 'pothole') {
    return (
      <group position={[x, 0.045, z]} rotation={[0, rotation, 0]}>
        <mesh geometry={potholeGeo} material={potholeMat} />
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={potholeRimGeo} material={potholeRimMat} />
      </group>
    )
  }

  if (type === 'barrier') {
    return (
      <group position={[x, 0.04, z]} rotation={[0, rotation, 0]}>
        <mesh position={[-1.2, 0.48, 0]} geometry={barrierLegGeo} material={darkMat} castShadow />
        <mesh position={[1.2, 0.48, 0]} geometry={barrierLegGeo} material={darkMat} castShadow />
        <mesh position={[0, 0.72, 0]} geometry={barrierBarGeo} material={coralMat} castShadow />
        <mesh position={[0, 0.72, 0.02]} scale={[0.5, 1.02, 1.02]} geometry={barrierBarGeo} material={whiteMat} />
      </group>
    )
  }

  if (type === 'construction') {
    return (
      <group position={[x, 0.04, z]} rotation={[0, rotation, 0]}>
        <mesh position={[-1.2, 0.48, 0]} geometry={barrierLegGeo} material={darkMat} />
        <mesh position={[1.2, 0.48, 0]} geometry={barrierLegGeo} material={darkMat} />
        <mesh position={[0, 0.75, 0]} geometry={barrierBarGeo} material={yellowMat} castShadow />
        <mesh position={[-1.3, 0.4, 0.7]} geometry={coneGeo} material={orangeMat} />
        <mesh position={[1.3, 0.4, -0.7]} geometry={coneGeo} material={orangeMat} />
      </group>
    )
  }

  // 'fallen' object
  return (
    <group position={[x, 0.31, z]} rotation={[0, rotation, 0]}>
      <mesh geometry={fallenGeo} material={crateMat} castShadow />
    </group>
  )
}
