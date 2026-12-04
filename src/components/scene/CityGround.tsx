import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ROAD_LINES, ROAD_WIDTH, WORLD_HALF } from '../../systems/roadNetwork'
import {
  BLOCK_CENTERS,
  PROCEDURAL_BUILDINGS,
  getDistrictAt,
  isOnAnyRoadLine,
  type BuildingSpec,
} from '../../data/cityLayout'

// ── Shared palette (minimalist white & pastel architecture) ───────────────────
const C = {
  ground: '#E8ECEB',
  road: '#C8CECE',
  sidewalk: '#DDE2E0',
  roadLine: '#F4F5F3',
  white: '#F4F5F3',
  lightGray: '#DDE2E0',
  cyan: '#B9D6D9',
  mint: '#A8CDBB',
  coral: '#E88C87',
  yellow: '#F6D982',
  blue: '#85B8D1',
  dark: '#48545A',
  grass: '#C8DDD0',
  parkGrass: '#B8D6C2',
  trunk: '#8B7355',
  foliage1: '#9DC4A8',
  foliage2: '#B5D4BD',
  lamp: '#9AABAF',
}

// ── Shared unit geometries (created once) ─────────────────────────────────────
const boxGeo1 = new THREE.BoxGeometry(1, 1, 1)
const cylGeoTrunk = new THREE.CylinderGeometry(0.14, 0.2, 1.1, 5)
const coneGeoLow = new THREE.ConeGeometry(1.1, 1.5, 6)
const coneGeoHigh = new THREE.ConeGeometry(0.75, 1.1, 6)
const poleGeo = new THREE.CylinderGeometry(0.07, 0.11, 3.8, 6)
const bulbGeo = new THREE.SphereGeometry(0.19, 7, 6)

// ── Material cache ────────────────────────────────────────────────────────────
interface MatOpts {
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  roughness?: number
  metalness?: number
}

const matCache = new Map<string, THREE.MeshStandardMaterial>()

function mat(color: string, opts: MatOpts = {}) {
  const key = color + JSON.stringify(opts)
  let found = matCache.get(key)
  if (!found) {
    found = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.75,
      metalness: opts.metalness ?? 0.0,
    })
    if (opts.emissive) found.emissive.set(opts.emissive)
    if (opts.emissiveIntensity != null) found.emissiveIntensity = opts.emissiveIntensity
    if (opts.transparent) found.transparent = true
    if (opts.opacity != null) found.opacity = opts.opacity
    matCache.set(key, found)
  }
  return found
}

// ── Instanced road network (13×13 roads, sidewalks, dashes, intersections) ───
function InstancedRoads() {
  const roadCount = ROAD_LINES.length * 2 // 13 H + 13 V = 26
  const totalLen = (WORLD_HALF - 2) * 2   // 176 units

  const roadMeshRef = useRef<THREE.InstancedMesh>(null)
  const swLRef = useRef<THREE.InstancedMesh>(null)
  const swRRef = useRef<THREE.InstancedMesh>(null)
  const edgeLRef = useRef<THREE.InstancedMesh>(null)
  const edgeRRef = useRef<THREE.InstancedMesh>(null)
  const dashRef = useRef<THREE.InstancedMesh>(null)
  const interPadRef = useRef<THREE.InstancedMesh>(null)
  const zebraRef = useRef<THREE.InstancedMesh>(null)

  const dashesPerRoad = 44
  const dashCount = roadCount * dashesPerRoad
  const interCount = ROAD_LINES.length * ROAD_LINES.length
  const zebraCount = interCount * 16

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    // 1. Roads, sidewalks, edge lines
    let rIdx = 0
    for (const l of ROAD_LINES) {
      // Horizontal (along X at z = l)
      dummy.position.set(0, 0, l)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(totalLen, 0.06, ROAD_WIDTH)
      dummy.updateMatrix()
      roadMeshRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(0, 0.03, l + ROAD_WIDTH / 2 + 0.7)
      dummy.scale.set(totalLen, 0.06, 1.4)
      dummy.updateMatrix()
      swLRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(0, 0.03, l - (ROAD_WIDTH / 2 + 0.7))
      dummy.updateMatrix()
      swRRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(0, 0.04, l + ROAD_WIDTH / 2 - 0.08)
      dummy.scale.set(totalLen, 0.02, 0.12)
      dummy.updateMatrix()
      edgeLRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(0, 0.04, l - (ROAD_WIDTH / 2 - 0.08))
      dummy.updateMatrix()
      edgeRRef.current?.setMatrixAt(rIdx, dummy.matrix)
      rIdx++

      // Vertical (along Z at x = l)
      dummy.position.set(l, 0, 0)
      dummy.rotation.set(0, Math.PI / 2, 0)
      dummy.scale.set(totalLen, 0.06, ROAD_WIDTH)
      dummy.updateMatrix()
      roadMeshRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(l + ROAD_WIDTH / 2 + 0.7, 0.03, 0)
      dummy.scale.set(totalLen, 0.06, 1.4)
      dummy.updateMatrix()
      swLRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(l - (ROAD_WIDTH / 2 + 0.7), 0.03, 0)
      dummy.updateMatrix()
      swRRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(l + ROAD_WIDTH / 2 - 0.08, 0.04, 0)
      dummy.scale.set(totalLen, 0.02, 0.12)
      dummy.updateMatrix()
      edgeLRef.current?.setMatrixAt(rIdx, dummy.matrix)

      dummy.position.set(l - (ROAD_WIDTH / 2 - 0.08), 0.04, 0)
      dummy.updateMatrix()
      edgeRRef.current?.setMatrixAt(rIdx, dummy.matrix)
      rIdx++
    }

    // 2. Center dashes
    let dIdx = 0
    for (const l of ROAD_LINES) {
      for (let i = 0; i < dashesPerRoad; i++) {
        const offset = ((i + 0.5) / dashesPerRoad - 0.5) * totalLen
        // H
        dummy.position.set(offset, 0.045, l)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1.8, 0.02, 0.14)
        dummy.updateMatrix()
        dashRef.current?.setMatrixAt(dIdx++, dummy.matrix)
        // V
        dummy.position.set(l, 0.045, offset)
        dummy.rotation.set(0, Math.PI / 2, 0)
        dummy.updateMatrix()
        dashRef.current?.setMatrixAt(dIdx++, dummy.matrix)
      }
    }

    // 3. Intersections & zebra crossings
    let iIdx = 0
    let zIdx = 0
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const

    for (const z of ROAD_LINES) {
      for (const x of ROAD_LINES) {
        dummy.position.set(x, 0.028, z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(ROAD_WIDTH + 2.8, 0.065, ROAD_WIDTH + 2.8)
        dummy.updateMatrix()
        interPadRef.current?.setMatrixAt(iIdx++, dummy.matrix)

        for (const [dx, dz] of dirs) {
          const rotY = dx !== 0 ? Math.PI / 2 : 0
          for (let s = 0; s < 4; s++) {
            const t = (s - 1.5) * 0.48
            const ox = dx * (ROAD_WIDTH / 2 + 0.85) + dz * t
            const oz = dz * (ROAD_WIDTH / 2 + 0.85) + dx * t
            dummy.position.set(x + ox, 0.068, z + oz)
            dummy.rotation.set(0, rotY, 0)
            dummy.scale.set(0.32, 0.02, 1.0)
            dummy.updateMatrix()
            zebraRef.current?.setMatrixAt(zIdx++, dummy.matrix)
          }
        }
      }
    }

    ;[roadMeshRef, swLRef, swRRef, edgeLRef, edgeRRef, dashRef, interPadRef, zebraRef].forEach(
      (r) => {
        if (r.current) r.current.instanceMatrix.needsUpdate = true
      }
    )
  }, [totalLen])

  return (
    <group>
      <instancedMesh ref={roadMeshRef} args={[boxGeo1, mat(C.road, { roughness: 0.88 }), roadCount]} receiveShadow />
      <instancedMesh ref={swLRef} args={[boxGeo1, mat(C.sidewalk, { roughness: 0.85 }), roadCount]} receiveShadow />
      <instancedMesh ref={swRRef} args={[boxGeo1, mat(C.sidewalk, { roughness: 0.85 }), roadCount]} receiveShadow />
      <instancedMesh ref={edgeLRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), roadCount]} />
      <instancedMesh ref={edgeRRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), roadCount]} />
      <instancedMesh ref={dashRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), dashCount]} />
      <instancedMesh ref={interPadRef} args={[boxGeo1, mat(C.road, { roughness: 0.88 }), interCount]} receiveShadow />
      <instancedMesh ref={zebraRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), zebraCount]} />
    </group>
  )
}

// ── Instanced trees & street lamps ────────────────────────────────────────────
function InstancedProps() {
  const trees = useMemo(() => {
    const pts: { x: number; z: number; s: number }[] = []
    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        const district = getDistrictAt(bx, bz)
        const h = Math.abs(Math.imul(bx + 17, 374761393) ^ Math.imul(bz + 31, 668265263))
        if (district.id === 'park') {
          // Lush park trees
          const offsets = [
            [-2.5, -2.5],
            [2.5, -2.5],
            [-2.5, 2.5],
            [2.5, 2.5],
          ]
          for (let i = 0; i < offsets.length; i++) {
            if ((h + i) % 2 === 0) {
              const tx = bx + offsets[i][0]
              const tz = bz + offsets[i][1]
              if (!isOnAnyRoadLine(tx, 3.2) && !isOnAnyRoadLine(tz, 3.2)) {
                pts.push({ x: tx, z: tz, s: 0.9 + ((h + i) % 3) * 0.12 })
              }
            }
          }
        } else if (h % 3 === 0) {
          const tx = bx + ((h % 2 === 0) ? -3.1 : 3.1)
          const tz = bz + (((h >> 2) % 2 === 0) ? -3.1 : 3.1)
          if (!isOnAnyRoadLine(tx, 3.2) && !isOnAnyRoadLine(tz, 3.2)) {
            pts.push({ x: tx, z: tz, s: 0.8 + (h % 3) * 0.1 })
          }
        }
      }
    }
    return pts
  }, [])

  const lamps = useMemo(() => {
    const pts: { x: number; z: number; dir: number }[] = []
    for (let i = 0; i < ROAD_LINES.length; i += 2) {
      const r = ROAD_LINES[i]
      for (let j = 0; j < BLOCK_CENTERS.length; j += 2) {
        const c = BLOCK_CENTERS[j]
        pts.push({ x: r - 3.0, z: c, dir: 1 })
        pts.push({ x: c, z: r + 3.0, dir: -1 })
      }
    }
    return pts
  }, [])

  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const lowConeRef = useRef<THREE.InstancedMesh>(null)
  const highConeRef = useRef<THREE.InstancedMesh>(null)
  const poleRef = useRef<THREE.InstancedMesh>(null)
  const armRef = useRef<THREE.InstancedMesh>(null)
  const bulbRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    trees.forEach((t, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(t.x, 0.55 * t.s, t.z)
      dummy.scale.setScalar(t.s)
      dummy.updateMatrix()
      trunkRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 1.9 * t.s, t.z)
      dummy.updateMatrix()
      lowConeRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 2.9 * t.s, t.z)
      dummy.updateMatrix()
      highConeRef.current?.setMatrixAt(i, dummy.matrix)
    })

    lamps.forEach((l, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(l.x, 1.9, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      poleRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.4, 3.9, l.z)
      dummy.scale.set(0.8, 0.09, 0.09)
      dummy.updateMatrix()
      armRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.82, 3.86, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      bulbRef.current?.setMatrixAt(i, dummy.matrix)
    })

    ;[trunkRef, lowConeRef, highConeRef, poleRef, armRef, bulbRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true
    })
  }, [trees, lamps])

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[cylGeoTrunk, mat(C.trunk, { roughness: 0.9 }), trees.length]} />
      <instancedMesh ref={lowConeRef} args={[coneGeoLow, mat(C.foliage1, { roughness: 0.9 }), trees.length]} />
      <instancedMesh ref={highConeRef} args={[coneGeoHigh, mat(C.foliage2, { roughness: 0.9 }), trees.length]} />

      <instancedMesh ref={poleRef} args={[poleGeo, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh ref={armRef} args={[boxGeo1, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh
        ref={bulbRef}
        args={[bulbGeo, mat('#F5E8B8', { emissive: '#F5E8B8', emissiveIntensity: 0.55 }), lamps.length]}
      />
    </group>
  )
}

// ── MinimalistBuilding (uses shared unit boxGeo1 + cached materials) ──────────
function MinimalistBuilding({
  x,
  z,
  w,
  d,
  floors,
  accentColor = C.mint,
  roofStyle = 'flat',
  hasStorefront = false,
  hasBalcony = false,
  rotation = 0,
}: Omit<BuildingSpec, 'id' | 'district'>) {
  const h = floors * 2.8
  const cols = Math.max(1, Math.floor(w / 2.1))
  const windowRows = useMemo(() => {
    const list: { wx: number; wy: number; key: string }[] = []
    for (let fi = 0; fi < floors; fi++) {
      for (let ci = 0; ci < cols; ci++) {
        list.push({
          wx: (ci - (cols - 1) / 2) * (w / cols),
          wy: fi * 2.8 + 1.5,
          key: `${fi}-${ci}`,
        })
      }
    }
    return list
  }, [floors, cols, w])

  const whiteMat = mat(C.white, { roughness: 0.6 })
  const grayMat = mat(C.lightGray, { roughness: 0.65 })
  const glassMat = mat(C.cyan, { roughness: 0.08, metalness: 0.08, transparent: true, opacity: 0.8 })
  const accentMat = mat(accentColor, { roughness: 0.72 })

  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      <mesh position={[0, h / 2, 0]} scale={[w, h, d]} geometry={boxGeo1} material={whiteMat} castShadow receiveShadow />
      <mesh position={[0, 0.12, 0]} scale={[w + 0.1, 0.24, d + 0.1]} geometry={boxGeo1} material={grayMat} />
      <mesh position={[0, h + 0.18, 0]} scale={[w + 0.28, 0.3, d + 0.28]} geometry={boxGeo1} material={grayMat} />
      {roofStyle === 'equipment' && (
        <mesh position={[0, h + 0.5, 0]} scale={[w * 0.4, 0.5, d * 0.4]} geometry={boxGeo1} material={grayMat} />
      )}
      {roofStyle === 'parapet' && (
        <>
          <mesh position={[0, h + 0.5, d / 2 + 0.08]} scale={[w + 0.28, 0.55, 0.18]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.5, -(d / 2 + 0.08)]} scale={[w + 0.28, 0.55, 0.18]} geometry={boxGeo1} material={grayMat} />
        </>
      )}
      <mesh position={[0, h - 0.55, d / 2 + 0.02]} scale={[w, 0.22, 0.05]} geometry={boxGeo1} material={accentMat} />
      {windowRows.map(({ wx, wy, key }) => (
        <group key={key}>
          <mesh position={[wx, wy, d / 2 + 0.01]} scale={[0.74, 0.88, 0.06]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[wx, wy, d / 2 + 0.04]} scale={[0.56, 0.7, 0.04]} geometry={boxGeo1} material={glassMat} />
        </group>
      ))}
      {hasStorefront && (
        <>
          <mesh position={[0, 1.1, d / 2 + 0.02]} scale={[w * 0.7, 1.7, 0.07]} geometry={boxGeo1} material={glassMat} />
          <mesh position={[0, 2.25, d / 2 + 0.02]} scale={[w * 0.8, 0.45, 0.06]} geometry={boxGeo1} material={accentMat} />
        </>
      )}
      {hasBalcony && floors > 1 && (
        <mesh position={[0, 2.9, d / 2 + 0.42]} scale={[w * 0.58, 0.12, 0.84]} geometry={boxGeo1} material={grayMat} />
      )}
    </group>
  )
}

// ── Landmark Buildings ────────────────────────────────────────────────────────
function HospitalBuilding() {
  return (
    <group>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 7, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 7.2, 0]}>
        <boxGeometry args={[8.5, 0.4, 7.1]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 5.5, 3.42]}>
        <boxGeometry args={[8.2, 0.35, 0.08]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.5, 3.48]}>
        <boxGeometry args={[1.1, 0.32, 0.1]} />
        <meshStandardMaterial color="#E44" />
      </mesh>
      <mesh position={[0, 4.5, 3.48]}>
        <boxGeometry args={[0.32, 1.1, 0.1]} />
        <meshStandardMaterial color="#E44" />
      </mesh>
      <mesh position={[0, 1.3, 3.45]}>
        <boxGeometry args={[2.4, 2.6, 0.1]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 7.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.0, 16]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 7.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.7, 2.0, 16]} />
        <meshStandardMaterial color={C.yellow} roughness={0.8} />
      </mesh>
    </group>
  )
}

function MuseumBuilding() {
  return (
    <group>
      <mesh position={[0, 4.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.6, 8, 7.2]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      {[-3.2, -1.6, 0, 1.6, 3.2].map((cx, i) => (
        <mesh key={i} position={[cx, 2.5, 3.7]} castShadow>
          <cylinderGeometry args={[0.2, 0.25, 5, 8]} />
          <meshStandardMaterial color={C.lightGray} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 8.5, 0]}>
        <boxGeometry args={[9.0, 0.5, 7.6]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 9.3, 0]}>
        <coneGeometry args={[5.5, 1.8, 4]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 7.5, 3.62]}>
        <boxGeometry args={[6.6, 0.35, 0.08]} />
        <meshStandardMaterial color={C.yellow} roughness={0.8} />
      </mesh>
    </group>
  )
}

function MallBuilding() {
  return (
    <group>
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 6, 7.0]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.5, 3.52]}>
        <boxGeometry args={[8.2, 2.5, 0.1]} />
        <meshStandardMaterial color="#FAE0D0" />
      </mesh>
      {[-2.8, -0.9, 0.9, 2.8].map((gx, i) => (
        <mesh key={i} position={[gx, 1.5, 3.58]}>
          <boxGeometry args={[1.4, 2.1, 0.06]} />
          <meshStandardMaterial color={C.cyan} roughness={0.08} transparent opacity={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 5.2, 3.52]}>
        <boxGeometry args={[6.4, 0.7, 0.1]} />
        <meshStandardMaterial color={C.coral} roughness={0.75} />
      </mesh>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[8.5, 0.4, 7.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
    </group>
  )
}

function StadiumBuilding() {
  return (
    <group>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.2, 4.8, 3, 14]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[4.4, 4.4, 0.4, 14]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 3.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.1, 0.45, 6, 16]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
    </group>
  )
}

function PoliceBuilding() {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 5, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.1, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 3.8, 2.52]}>
        <boxGeometry args={[6.8, 0.3, 0.07]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.8, 2.58]}>
        <boxGeometry args={[3, 0.55, 0.08]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

function PostBuilding() {
  return (
    <group>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 4, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <boxGeometry args={[6.3, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 3.2, 2.52]}>
        <boxGeometry args={[6, 0.3, 0.07]} />
        <meshStandardMaterial color={C.yellow} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.4, 2.58]}>
        <boxGeometry args={[2.5, 0.5, 0.08]} />
        <meshStandardMaterial color="#F4B87A" />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

function CityHallBuilding() {
  return (
    <group>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 6.4, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[7.4, 0.4, 7.2]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 7.5, 0]}>
        <boxGeometry args={[2.2, 1.6, 2.2]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 8.6, 0]}>
        <coneGeometry args={[1.6, 1.2, 4]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      <mesh position={[0, 5.2, 3.43]}>
        <boxGeometry args={[7.0, 0.35, 0.08]} />
        <meshStandardMaterial color={C.mint} />
      </mesh>
      <mesh position={[0, 1.3, 3.44]}>
        <boxGeometry args={[2.2, 2.6, 0.08]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.82} />
      </mesh>
    </group>
  )
}

function Fountain({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[2.0, 2.2, 0.4, 12]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[1.75, 1.75, 0.08, 12]} />
        <meshStandardMaterial color={C.cyan} transparent opacity={0.78} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 1.2, 8]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.6, 0.65, 0.3, 10]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
    </group>
  )
}

function InstancedGrassBlocks() {
  const blocks = useMemo(() => {
    const res: { x: number; z: number; isPark: boolean }[] = []
    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        const d = getDistrictAt(bx, bz)
        res.push({ x: bx, z: bz, isPark: d.id === 'park' })
      }
    }
    return res
  }, [])

  const cityGrassRef = useRef<THREE.InstancedMesh>(null)
  const parkGrassRef = useRef<THREE.InstancedMesh>(null)

  const cityBlocks = useMemo(() => blocks.filter((b) => !b.isPark), [blocks])
  const parkBlocks = useMemo(() => blocks.filter((b) => b.isPark), [blocks])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    cityBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.012, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(8.8, 0.04, 8.8)
      dummy.updateMatrix()
      cityGrassRef.current?.setMatrixAt(i, dummy.matrix)
    })
    parkBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.015, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(9.0, 0.05, 9.0)
      dummy.updateMatrix()
      parkGrassRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (cityGrassRef.current) cityGrassRef.current.instanceMatrix.needsUpdate = true
    if (parkGrassRef.current) parkGrassRef.current.instanceMatrix.needsUpdate = true
  }, [cityBlocks, parkBlocks])

  return (
    <group>
      <instancedMesh ref={cityGrassRef} args={[boxGeo1, mat(C.grass, { roughness: 0.92 }), cityBlocks.length]} receiveShadow />
      <instancedMesh ref={parkGrassRef} args={[boxGeo1, mat(C.parkGrass, { roughness: 0.92 }), parkBlocks.length]} receiveShadow />
    </group>
  )
}

// ── Main CityGround ───────────────────────────────────────────────────────────
export default function CityGround() {
  const groundSize = WORLD_HALF * 2 + 30

  return (
    <group>
      {/* Ground base */}
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[groundSize, 0.24, groundSize]} />
        <meshStandardMaterial color={C.ground} roughness={0.9} />
      </mesh>

      {/* Instanced 13×13 roads, sidewalks, dashes, intersections */}
      <InstancedRoads />

      {/* Instanced block grass */}
      <InstancedGrassBlocks />

      {/* Landmarks */}
      <group position={[-63, 0, -63]}>
        <HospitalBuilding />
      </group>
      <group position={[63, 0, -63]}>
        <MuseumBuilding />
      </group>
      <group position={[-49, 0, 35]}>
        <MallBuilding />
      </group>
      <group position={[63, 0, 63]}>
        <StadiumBuilding />
      </group>
      <group position={[-21, 0, 7]}>
        <PoliceBuilding />
      </group>
      <group position={[7, 0, 21]}>
        <PostBuilding />
      </group>
      <group position={[7, 0, -7]}>
        <CityHallBuilding />
      </group>

      {/* Park & Plaza Fountains */}
      <Fountain x={-7} z={-35} />
      <Fountain x={-35} z={21} />
      <Fountain x={7} z={-49} />

      {/* Procedural District Buildings */}
      {PROCEDURAL_BUILDINGS.map((b) => (
        <MinimalistBuilding
          key={b.id}
          x={b.x}
          z={b.z}
          w={b.w}
          d={b.d}
          floors={b.floors}
          accentColor={b.accentColor}
          roofStyle={b.roofStyle}
          hasStorefront={b.hasStorefront}
          hasBalcony={b.hasBalcony}
          rotation={b.rotation}
        />
      ))}

      {/* Instanced Trees & Street Lamps */}
      <InstancedProps />
    </group>
  )
}
