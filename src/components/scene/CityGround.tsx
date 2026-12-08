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
import { useGameStore } from '../../store/gameStore'

// ── Vibrant Miniature City Palette ──────────────────────────────────────────
const C = {
  ground: '#B9DABF',
  road: '#737E88',
  sidewalk: '#EAEDE9',
  curb: '#D3D8D6',
  roadLine: '#F8F9F7',
  white: '#FAFBF9',
  lightGray: '#DCE2E0',
  stone: '#CFD6D4',
  cyan: '#88C8DC',
  mint: '#7FC3A8',
  coral: '#E88C87',
  yellow: '#F6D982',
  blue: '#70B0CE',
  dark: '#48545A',
  grass: '#A7D4AE',
  parkGrass: '#97C99E',
  urbanPlaza: '#E1E5E4',
  trunk: '#8B6F52',
  foliage1: '#7FB98E',
  foliage2: '#97CAA1',
  broadleaf1: '#86C292',
  broadleaf2: '#A2D49D',
  lamp: '#8E9CA1',
  hill1: '#A7CFAF',
  hill2: '#95C39F',
  water: '#7CC6DF',
}

// ── Shared unit geometries (created once) ─────────────────────────────────────
const boxGeo1 = new THREE.BoxGeometry(1, 1, 1)
const cylGeoTrunk = new THREE.CylinderGeometry(0.14, 0.22, 1.2, 6)
const coneGeoLow = new THREE.ConeGeometry(1.1, 1.55, 7)
const coneGeoHigh = new THREE.ConeGeometry(0.75, 1.1, 7)
const sphereGeoCanopy = new THREE.SphereGeometry(0.95, 10, 8)
const bushGeo = new THREE.SphereGeometry(0.45, 8, 6)
const poleGeo = new THREE.CylinderGeometry(0.07, 0.11, 3.9, 6)
const bulbGeo = new THREE.SphereGeometry(0.2, 8, 6)
const pitchedRoofGeo = new THREE.ConeGeometry(0.76, 1, 4)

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
      roughness: opts.roughness ?? 0.72,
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

// ── Instanced road network (13×13 seamless roads, per-block sidewalks & markings)
function InstancedRoads() {
  const roadCount = ROAD_LINES.length * 2 // 13 H + 13 V = 26
  const totalLen = (ROAD_LINES[ROAD_LINES.length - 1] - ROAD_LINES[0]) + ROAD_WIDTH // 172.6
  const spanLen = 14 - ROAD_WIDTH // 9.4 (clear span between intersections)
  const spanCount = ROAD_LINES.length * BLOCK_CENTERS.length * 2 // 13 * 12 * 2 = 312 spans
  const sideCount = spanCount * 2 // L + R sidewalk / edge line per span = 624
  const dashesPerSpan = 3
  const dashCount = spanCount * dashesPerSpan // 936
  const interCount = ROAD_LINES.length * ROAD_LINES.length // 169
  const zebraCount = interCount * 16 // 2704

  const roadMeshRef = useRef<THREE.InstancedMesh>(null)
  const swRef = useRef<THREE.InstancedMesh>(null)
  const edgeRef = useRef<THREE.InstancedMesh>(null)
  const dashRef = useRef<THREE.InstancedMesh>(null)
  const zebraRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const swOffset = ROAD_WIDTH / 2 + 0.625 // 2.3 + 0.625 = 2.925 (width 1.25)
    const edgeOffset = ROAD_WIDTH / 2 - 0.12

    // 1. Seamless flat asphalt grid (all top faces at y = 0.04)
    let rIdx = 0
    for (const l of ROAD_LINES) {
      // Horizontal
      dummy.position.set(0, 0.01, l)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(totalLen, 0.06, ROAD_WIDTH)
      dummy.updateMatrix()
      roadMeshRef.current?.setMatrixAt(rIdx++, dummy.matrix)

      // Vertical
      dummy.position.set(l, 0.01, 0)
      dummy.rotation.set(0, Math.PI / 2, 0)
      dummy.scale.set(totalLen, 0.06, ROAD_WIDTH)
      dummy.updateMatrix()
      roadMeshRef.current?.setMatrixAt(rIdx++, dummy.matrix)
    }

    // 2. Per-span sidewalks, edge lines, and dashes (never cross intersections)
    let sIdx = 0
    let dIdx = 0
    const dashOffsets = [-2.0, 0, 2.0]

    for (const r of ROAD_LINES) {
      for (const c of BLOCK_CENTERS) {
        // Horizontal span centered at (c, r)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(spanLen, 0.08, 1.25)
        dummy.position.set(c, 0.05, r + swOffset)
        dummy.updateMatrix()
        swRef.current?.setMatrixAt(sIdx, dummy.matrix)

        dummy.scale.set(spanLen, 0.015, 0.11)
        dummy.position.set(c, 0.043, r + edgeOffset)
        dummy.updateMatrix()
        edgeRef.current?.setMatrixAt(sIdx, dummy.matrix)
        sIdx++

        dummy.scale.set(spanLen, 0.08, 1.25)
        dummy.position.set(c, 0.05, r - swOffset)
        dummy.updateMatrix()
        swRef.current?.setMatrixAt(sIdx, dummy.matrix)

        dummy.scale.set(spanLen, 0.015, 0.11)
        dummy.position.set(c, 0.043, r - edgeOffset)
        dummy.updateMatrix()
        edgeRef.current?.setMatrixAt(sIdx, dummy.matrix)
        sIdx++

        for (const doff of dashOffsets) {
          dummy.scale.set(1.35, 0.015, 0.14)
          dummy.position.set(c + doff, 0.044, r)
          dummy.updateMatrix()
          dashRef.current?.setMatrixAt(dIdx++, dummy.matrix)
        }

        // Vertical span centered at (r, c)
        dummy.rotation.set(0, Math.PI / 2, 0)
        dummy.scale.set(spanLen, 0.08, 1.25)
        dummy.position.set(r + swOffset, 0.05, c)
        dummy.updateMatrix()
        swRef.current?.setMatrixAt(sIdx, dummy.matrix)

        dummy.scale.set(spanLen, 0.015, 0.11)
        dummy.position.set(r + edgeOffset, 0.043, c)
        dummy.updateMatrix()
        edgeRef.current?.setMatrixAt(sIdx, dummy.matrix)
        sIdx++

        dummy.scale.set(spanLen, 0.08, 1.25)
        dummy.position.set(r - swOffset, 0.05, c)
        dummy.updateMatrix()
        swRef.current?.setMatrixAt(sIdx, dummy.matrix)

        dummy.scale.set(spanLen, 0.015, 0.11)
        dummy.position.set(r - edgeOffset, 0.043, c)
        dummy.updateMatrix()
        edgeRef.current?.setMatrixAt(sIdx, dummy.matrix)
        sIdx++

        for (const doff of dashOffsets) {
          dummy.scale.set(1.35, 0.015, 0.14)
          dummy.position.set(r, 0.044, c + doff)
          dummy.updateMatrix()
          dashRef.current?.setMatrixAt(dIdx++, dummy.matrix)
        }
      }
    }

    // 3. Zebra crosswalks cleanly framed at each intersection approach
    let zIdx = 0
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const

    for (const z of ROAD_LINES) {
      for (const x of ROAD_LINES) {
        for (const [dx, dz] of dirs) {
          const rotY = dx !== 0 ? Math.PI / 2 : 0
          for (let s = 0; s < 4; s++) {
            const t = (s - 1.5) * 0.56
            const ox = dx * (ROAD_WIDTH / 2 + 0.52) + dz * t
            const oz = dz * (ROAD_WIDTH / 2 + 0.52) + dx * t
            dummy.position.set(x + ox, 0.045, z + oz)
            dummy.rotation.set(0, rotY, 0)
            dummy.scale.set(0.32, 0.016, 0.95)
            dummy.updateMatrix()
            zebraRef.current?.setMatrixAt(zIdx++, dummy.matrix)
          }
        }
      }
    }

    ;[roadMeshRef, swRef, edgeRef, dashRef, zebraRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true
    })
  }, [totalLen, spanLen])

  return (
    <group>
      <instancedMesh ref={roadMeshRef} args={[boxGeo1, mat(C.road, { roughness: 0.9 }), roadCount]} receiveShadow />
      <instancedMesh ref={swRef} args={[boxGeo1, mat(C.sidewalk, { roughness: 0.82 }), sideCount]} receiveShadow />
      <instancedMesh ref={edgeRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), sideCount]} />
      <instancedMesh ref={dashRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), dashCount]} />
      <instancedMesh ref={zebraRef} args={[boxGeo1, mat(C.roadLine, { roughness: 0.65 }), zebraCount]} />
    </group>
  )
}

// ── Instanced trees (pine + broadleaf), shrubs, flower beds, benches & lamps ─
function InstancedProps({ isEvening }: { isEvening: boolean }) {
  const { pineTrees, roundTrees, bushes, flowers, benches, lamps } = useMemo(() => {
    const pines: { x: number; z: number; s: number }[] = []
    const rounds: { x: number; z: number; s: number }[] = []
    const bushList: { x: number; z: number; s: number }[] = []
    const flowerList: { x: number; z: number; color: string }[] = []
    const benchList: { x: number; z: number; rot: number }[] = []
    const flowerColors = ['#F28C88', '#F6D982', '#C3A8E2', '#FFFFFF']

    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        const district = getDistrictAt(bx, bz)
        const h = Math.abs(Math.imul(bx + 17, 374761393) ^ Math.imul(bz + 31, 668265263))

        if (district.id === 'park') {
          const offsets = [
            [-2.7, -2.7],
            [2.7, -2.7],
            [-2.7, 2.7],
            [2.7, 2.7],
          ]
          for (let i = 0; i < offsets.length; i++) {
            const tx = bx + offsets[i][0]
            const tz = bz + offsets[i][1]
            if (!isOnAnyRoadLine(tx, 3.2) && !isOnAnyRoadLine(tz, 3.2)) {
              if ((h + i) % 2 === 0) {
                pines.push({ x: tx, z: tz, s: 0.92 + ((h + i) % 3) * 0.14 })
              } else {
                rounds.push({ x: tx, z: tz, s: 0.85 + ((h + i) % 3) * 0.12 })
              }
            }
          }
          // Park benches & flower patches
          if (h % 2 === 0) {
            benchList.push({ x: bx - 1.5, z: bz + 3.4, rot: 0 })
          }
          flowerList.push({
            x: bx + 1.8,
            z: bz - 1.2,
            color: flowerColors[h % flowerColors.length],
          })
          bushList.push({ x: bx - 3.3, z: bz, s: 0.75 })
        } else {
          // Corner trees & shrubs on non-park blocks
          if (h % 2 === 0) {
            const tx = bx + (h % 4 === 0 ? -3.3 : 3.3)
            const tz = bz + ((h >> 2) % 2 === 0 ? -3.3 : 3.3)
            if (!isOnAnyRoadLine(tx, 3.2) && !isOnAnyRoadLine(tz, 3.2)) {
              if (h % 4 === 0) {
                rounds.push({ x: tx, z: tz, s: 0.8 + (h % 3) * 0.08 })
              } else {
                pines.push({ x: tx, z: tz, s: 0.8 + (h % 3) * 0.08 })
              }
            }
          }
          if (h % 3 === 1) {
            bushList.push({ x: bx - 3.2, z: bz + 3.2, s: 0.7 })
            flowerList.push({
              x: bx + 3.1,
              z: bz - 3.1,
              color: flowerColors[(h >> 3) % flowerColors.length],
            })
          }
        }
      }
    }

    // Perimeter green valley forest outside city boundary
    for (let a = -98; a <= 98; a += 9) {
      const jitter = ((Math.abs(a * 31) % 7) - 3) * 0.8
      pines.push({ x: a, z: -96 + jitter, s: 1.25 + (Math.abs(a) % 3) * 0.2 })
      pines.push({ x: a, z: 96 + jitter, s: 1.25 + (Math.abs(a) % 3) * 0.2 })
      rounds.push({ x: -96 + jitter, z: a, s: 1.15 + (Math.abs(a) % 3) * 0.15 })
      rounds.push({ x: 96 + jitter, z: a, s: 1.15 + (Math.abs(a) % 3) * 0.15 })
    }

    const lampPts: { x: number; z: number; dir: number }[] = []
    for (let i = 0; i < ROAD_LINES.length; i += 2) {
      const r = ROAD_LINES[i]
      for (let j = 0; j < BLOCK_CENTERS.length; j += 2) {
        const c = BLOCK_CENTERS[j]
        lampPts.push({ x: r - 3.05, z: c, dir: 1 })
        lampPts.push({ x: c, z: r + 3.05, dir: -1 })
      }
    }

    return {
      pineTrees: pines,
      roundTrees: rounds,
      bushes: bushList,
      flowers: flowerList,
      benches: benchList,
      lamps: lampPts,
    }
  }, [])

  const pTrunkRef = useRef<THREE.InstancedMesh>(null)
  const pLowRef = useRef<THREE.InstancedMesh>(null)
  const pHighRef = useRef<THREE.InstancedMesh>(null)

  const rTrunkRef = useRef<THREE.InstancedMesh>(null)
  const rCanopyRef = useRef<THREE.InstancedMesh>(null)

  const bushRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)
  const benchSeatRef = useRef<THREE.InstancedMesh>(null)
  const benchBackRef = useRef<THREE.InstancedMesh>(null)

  const poleRef = useRef<THREE.InstancedMesh>(null)
  const armRef = useRef<THREE.InstancedMesh>(null)
  const bulbRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    pineTrees.forEach((t, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(t.x, 0.58 * t.s, t.z)
      dummy.scale.setScalar(t.s)
      dummy.updateMatrix()
      pTrunkRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 1.95 * t.s, t.z)
      dummy.updateMatrix()
      pLowRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 2.95 * t.s, t.z)
      dummy.updateMatrix()
      pHighRef.current?.setMatrixAt(i, dummy.matrix)
    })

    roundTrees.forEach((t, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(t.x, 0.7 * t.s, t.z)
      dummy.scale.set(t.s, t.s * 1.15, t.s)
      dummy.updateMatrix()
      rTrunkRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(t.x, 2.15 * t.s, t.z)
      dummy.scale.set(t.s * 1.05, t.s * 0.95, t.s * 1.05)
      dummy.updateMatrix()
      rCanopyRef.current?.setMatrixAt(i, dummy.matrix)
    })

    bushes.forEach((b, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(b.x, 0.28 * b.s, b.z)
      dummy.scale.set(b.s * 1.25, b.s * 0.85, b.s * 1.25)
      dummy.updateMatrix()
      bushRef.current?.setMatrixAt(i, dummy.matrix)
    })

    const colorObj = new THREE.Color()
    flowers.forEach((f, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(f.x, 0.14, f.z)
      dummy.scale.set(0.95, 0.22, 0.95)
      dummy.updateMatrix()
      flowerRef.current?.setMatrixAt(i, dummy.matrix)
      colorObj.set(f.color)
      flowerRef.current?.setColorAt(i, colorObj)
    })
    if (flowerRef.current?.instanceColor) flowerRef.current.instanceColor.needsUpdate = true

    benches.forEach((b, i) => {
      dummy.rotation.set(0, b.rot, 0)
      dummy.position.set(b.x, 0.38, b.z)
      dummy.scale.set(1.3, 0.1, 0.42)
      dummy.updateMatrix()
      benchSeatRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(b.x, 0.64, b.z - 0.16)
      dummy.scale.set(1.3, 0.36, 0.08)
      dummy.updateMatrix()
      benchBackRef.current?.setMatrixAt(i, dummy.matrix)
    })

    lamps.forEach((l, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(l.x, 1.95, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      poleRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.4, 3.92, l.z)
      dummy.scale.set(0.8, 0.09, 0.09)
      dummy.updateMatrix()
      armRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(l.x + l.dir * 0.82, 3.86, l.z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      bulbRef.current?.setMatrixAt(i, dummy.matrix)
    })

    ;[
      pTrunkRef,
      pLowRef,
      pHighRef,
      rTrunkRef,
      rCanopyRef,
      bushRef,
      flowerRef,
      benchSeatRef,
      benchBackRef,
      poleRef,
      armRef,
      bulbRef,
    ].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true
    })
  }, [pineTrees, roundTrees, bushes, flowers, benches, lamps])

  return (
    <group>
      <instancedMesh ref={pTrunkRef} args={[cylGeoTrunk, mat(C.trunk, { roughness: 0.9 }), pineTrees.length]} />
      <instancedMesh ref={pLowRef} args={[coneGeoLow, mat(C.foliage1, { roughness: 0.86 }), pineTrees.length]} castShadow />
      <instancedMesh ref={pHighRef} args={[coneGeoHigh, mat(C.foliage2, { roughness: 0.84 }), pineTrees.length]} castShadow />

      <instancedMesh ref={rTrunkRef} args={[cylGeoTrunk, mat(C.trunk, { roughness: 0.9 }), roundTrees.length]} />
      <instancedMesh ref={rCanopyRef} args={[sphereGeoCanopy, mat(C.broadleaf1, { roughness: 0.85 }), roundTrees.length]} castShadow />

      <instancedMesh ref={bushRef} args={[bushGeo, mat(C.broadleaf2, { roughness: 0.88 }), bushes.length]} />
      <instancedMesh ref={flowerRef} args={[boxGeo1, mat('#FFFFFF', { roughness: 0.7 }), flowers.length]} />

      <instancedMesh ref={benchSeatRef} args={[boxGeo1, mat('#C4976E', { roughness: 0.8 }), benches.length]} />
      <instancedMesh ref={benchBackRef} args={[boxGeo1, mat('#B5865D', { roughness: 0.8 }), benches.length]} />

      <instancedMesh ref={poleRef} args={[poleGeo, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh ref={armRef} args={[boxGeo1, mat(C.lamp, { roughness: 0.45, metalness: 0.35 }), lamps.length]} />
      <instancedMesh
        ref={bulbRef}
        args={[
          bulbGeo,
          mat('#FFF0B8', {
            emissive: '#FFD97A',
            emissiveIntensity: isEvening ? 1.25 : 0.45,
          }),
          lamps.length,
        ]}
      />
    </group>
  )
}

// ── 360° Architectural MinimalistBuilding ──────────────────────────────────────
function MinimalistBuilding({
  x,
  z,
  w,
  d,
  floors,
  bodyColor = C.white,
  accentColor = C.mint,
  roofColor = C.coral,
  roofStyle = 'flat',
  hasStorefront = false,
  hasBalcony = false,
  rotation = 0,
  isEvening = false,
}: Omit<BuildingSpec, 'id' | 'district'> & { isEvening: boolean }) {
  const h = floors * 2.8
  const colsF = Math.max(1, Math.floor(w / 1.9))
  const colsS = Math.max(1, Math.floor(d / 1.9))

  const bodyMat = mat(bodyColor, { roughness: 0.58 })
  const grayMat = mat(C.lightGray, { roughness: 0.65 })
  const stoneMat = mat(C.stone, { roughness: 0.72 })
  const roofMat = mat(roofColor, { roughness: 0.68 })
  const accentMat = mat(accentColor, { roughness: 0.68 })
  const glassMat = isEvening
    ? mat('#FBE29A', { emissive: '#F6C968', emissiveIntensity: 0.55, roughness: 0.25 })
    : mat(C.cyan, { roughness: 0.08, metalness: 0.12 })

  const startFloor = hasStorefront ? 1 : 0

  return (
    <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
      {/* Main tower/house body */}
      <mesh position={[0, h / 2, 0]} scale={[w, h, d]} geometry={boxGeo1} material={bodyMat} castShadow receiveShadow />

      {/* Ground plinth */}
      <mesh position={[0, 0.14, 0]} scale={[w + 0.14, 0.28, d + 0.14]} geometry={boxGeo1} material={stoneMat} />

      {/* Floor divider cornice bands */}
      {floors >= 2 &&
        Array.from({ length: floors - 1 }, (_, i) => (
          <mesh
            key={`band-${i}`}
            position={[0, (i + 1) * 2.8, 0]}
            scale={[w + 0.08, 0.1, d + 0.08]}
            geometry={boxGeo1}
            material={grayMat}
          />
        ))}

      {/* Colored fascia band near top */}
      <mesh position={[0, h - 0.35, 0]} scale={[w + 0.06, 0.22, d + 0.06]} geometry={boxGeo1} material={accentMat} />

      {/* Roof Variations */}
      {roofStyle === 'gabled' && (
        <group>
          <mesh position={[0, h + 0.12, 0]} scale={[w + 0.36, 0.2, d + 0.36]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh
            position={[0, h + 0.9, 0]}
            rotation={[0, Math.PI / 4, 0]}
            scale={[w * 0.96, 1.45, d * 0.96]}
            geometry={pitchedRoofGeo}
            material={roofMat}
            castShadow
          />
          {/* Cute chimney */}
          <mesh position={[w * 0.24, h + 1.15, -d * 0.18]} scale={[0.38, 0.9, 0.38]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'setback' && (
        <group>
          <mesh position={[0, h + 0.15, 0]} scale={[w + 0.28, 0.28, d + 0.28]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[0, h + 1.1, 0]} scale={[w * 0.66, 1.65, d * 0.66]} geometry={boxGeo1} material={bodyMat} castShadow />
          <mesh position={[0, h + 1.98, 0]} scale={[w * 0.72, 0.2, d * 0.72]} geometry={boxGeo1} material={accentMat} />
          <mesh position={[0, h + 2.6, 0]} scale={[0.08, 1.1, 0.08]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'terrace' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.26, 0.24, d + 0.26]} geometry={boxGeo1} material={grayMat} castShadow />
          {/* Rooftop green garden patch + AC unit */}
          <mesh position={[-w * 0.15, h + 0.3, 0]} scale={[w * 0.45, 0.12, d * 0.5]} geometry={boxGeo1} material={mat(C.grass)} />
          <mesh position={[w * 0.22, h + 0.44, d * 0.15]} scale={[0.7, 0.4, 0.55]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'parapet' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.26, 0.26, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.45, d / 2 + 0.05]} scale={[w + 0.26, 0.44, 0.16]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.45, -(d / 2 + 0.05)]} scale={[w + 0.26, 0.44, 0.16]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[w / 2 + 0.05, h + 0.45, 0]} scale={[0.16, 0.44, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[-(w / 2 + 0.05), h + 0.45, 0]} scale={[0.16, 0.44, d + 0.26]} geometry={boxGeo1} material={grayMat} />
          <mesh position={[0, h + 0.42, 0]} scale={[w * 0.36, 0.36, d * 0.36]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {roofStyle === 'flat' && (
        <group>
          <mesh position={[0, h + 0.14, 0]} scale={[w + 0.28, 0.26, d + 0.28]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[w * 0.18, h + 0.4, -d * 0.15]} scale={[0.75, 0.35, 0.6]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}

      {/* Windows on ALL 4 facades (front +Z, back -Z, left -X, right +X) */}
      {Array.from({ length: floors - startFloor }, (_, idx) => startFloor + idx).map((fi) => {
        const wy = fi * 2.8 + 1.5
        return (
          <React.Fragment key={`fl-${fi}`}>
            {Array.from({ length: colsF }, (_, ci) => {
              const wx = (ci - (colsF - 1) / 2) * (w / colsF)
              return (
                <React.Fragment key={`fb-${ci}`}>
                  <mesh position={[wx, wy, d / 2 + 0.015]} scale={[0.76, 0.92, 0.05]} geometry={boxGeo1} material={grayMat} />
                  <mesh position={[wx, wy, d / 2 + 0.04]} scale={[0.58, 0.74, 0.04]} geometry={boxGeo1} material={glassMat} />
                  <mesh position={[wx, wy, -(d / 2 + 0.015)]} scale={[0.76, 0.92, 0.05]} geometry={boxGeo1} material={grayMat} />
                  <mesh position={[wx, wy, -(d / 2 + 0.04)]} scale={[0.58, 0.74, 0.04]} geometry={boxGeo1} material={glassMat} />
                </React.Fragment>
              )
            })}
            {Array.from({ length: colsS }, (_, ci) => {
              const wz = (ci - (colsS - 1) / 2) * (d / colsS)
              return (
                <React.Fragment key={`lr-${ci}`}>
                  <mesh position={[w / 2 + 0.015, wy, wz]} scale={[0.05, 0.92, 0.76]} geometry={boxGeo1} material={grayMat} />
                  <mesh position={[w / 2 + 0.04, wy, wz]} scale={[0.04, 0.74, 0.58]} geometry={boxGeo1} material={glassMat} />
                  <mesh position={[-(w / 2 + 0.015), wy, wz]} scale={[0.05, 0.92, 0.76]} geometry={boxGeo1} material={grayMat} />
                  <mesh position={[-(w / 2 + 0.04), wy, wz]} scale={[0.04, 0.74, 0.58]} geometry={boxGeo1} material={glassMat} />
                </React.Fragment>
              )
            })}
          </React.Fragment>
        )
      })}

      {/* Storefront / Ground Floor Entrance */}
      {hasStorefront ? (
        <group>
          <mesh position={[0, 1.05, d / 2 + 0.025]} scale={[w * 0.74, 1.7, 0.07]} geometry={boxGeo1} material={glassMat} />
          {/* Protruding pastel shop awning */}
          <mesh position={[0, 2.15, d / 2 + 0.35]} rotation={[0.25, 0, 0]} scale={[w * 0.84, 0.14, 0.75]} geometry={boxGeo1} material={accentMat} castShadow />
        </group>
      ) : (
        <group>
          {/* Neat residential front door + canopy */}
          <mesh position={[0, 0.95, d / 2 + 0.02]} scale={[0.85, 1.6, 0.06]} geometry={boxGeo1} material={accentMat} />
          <mesh position={[0, 1.9, d / 2 + 0.25]} scale={[1.2, 0.12, 0.5]} geometry={boxGeo1} material={grayMat} />
        </group>
      )}

      {/* Balcony with railing */}
      {hasBalcony && floors > 1 && (
        <group position={[0, 2.88, d / 2 + 0.38]}>
          <mesh scale={[w * 0.6, 0.12, 0.76]} geometry={boxGeo1} material={grayMat} castShadow />
          <mesh position={[0, 0.24, 0.34]} scale={[w * 0.6, 0.36, 0.06]} geometry={boxGeo1} material={stoneMat} />
        </group>
      )}
    </group>
  )
}

// ── Upgraded Landmark Buildings ───────────────────────────────────────────────
function HospitalBuilding() {
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[9.0, 0.16, 8.2]} />
        <meshStandardMaterial color="#E5E8E7" roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 7, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 7.18, 0]}>
        <boxGeometry args={[8.5, 0.38, 7.1]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 5.5, 0]}>
        <boxGeometry args={[8.26, 0.34, 6.86]} />
        <meshStandardMaterial color={C.blue} roughness={0.6} />
      </mesh>
      {/* Red cross front + sides */}
      {[
        [0, 4.4, 3.45, 0],
        [4.15, 4.4, 0, Math.PI / 2],
      ].map(([cx, cy, cz, ry], i) => (
        <group key={i} position={[cx, cy, cz]} rotation={[0, ry, 0]}>
          <mesh>
            <boxGeometry args={[1.15, 0.34, 0.1]} />
            <meshStandardMaterial color="#E54D45" emissive="#E54D45" emissiveIntensity={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.34, 1.15, 0.1]} />
            <meshStandardMaterial color="#E54D45" emissive="#E54D45" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
      {/* Covered ER Entrance Canopy */}
      <mesh position={[0, 2.25, 3.9]} castShadow>
        <boxGeometry args={[3.2, 0.22, 1.4]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 1.15, 3.45]}>
        <boxGeometry args={[2.4, 2.2, 0.1]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Windows on front & back */}
      {[-2.8, -1.0, 1.0, 2.8].map((wx, i) =>
        [2.0, 4.2].map((wy, f) => (
          <React.Fragment key={`hw-${i}-${f}`}>
            <mesh position={[wx, wy, 3.43]}>
              <boxGeometry args={[0.8, 0.95, 0.06]} />
              <meshStandardMaterial color={C.cyan} roughness={0.1} />
            </mesh>
            <mesh position={[wx, wy, -3.43]}>
              <boxGeometry args={[0.8, 0.95, 0.06]} />
              <meshStandardMaterial color={C.cyan} roughness={0.1} />
            </mesh>
          </React.Fragment>
        ))
      )}
      {/* Rooftop Helipad with H */}
      <mesh position={[0, 7.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.1, 20]} />
        <meshStandardMaterial color="#7C878E" roughness={0.8} />
      </mesh>
      <mesh position={[0, 7.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.75, 2.05, 20]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      <mesh position={[-0.45, 7.45, 0]}>
        <boxGeometry args={[0.2, 0.04, 1.3]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0.45, 7.45, 0]}>
        <boxGeometry args={[0.2, 0.04, 1.3]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 7.45, 0]}>
        <boxGeometry args={[1.0, 0.04, 0.22]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
    </group>
  )
}

function MuseumBuilding() {
  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.28, 8.6]} />
        <meshStandardMaterial color="#D9DFDD" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.1, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[8.6, 7.8, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      {/* Classical Columns */}
      {[-3.1, -1.55, 0, 1.55, 3.1].map((cx, i) => (
        <mesh key={i} position={[cx, 2.7, 3.5]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 5.2, 10]} />
          <meshStandardMaterial color="#EEF1EF" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 8.25, -0.2]}>
        <boxGeometry args={[9.0, 0.5, 7.4]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      {/* Central copper-teal museum dome */}
      <mesh position={[0, 8.5, -0.2]} castShadow>
        <sphereGeometry args={[2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#75B5A7" roughness={0.4} metalness={0.15} />
      </mesh>
      <mesh position={[0, 7.45, 3.24]}>
        <boxGeometry args={[6.8, 0.35, 0.08]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      {/* Entrance portal */}
      <mesh position={[0, 1.5, 3.22]}>
        <boxGeometry args={[2.4, 2.8, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
    </group>
  )
}

function MallBuilding() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[9.0, 0.12, 8.2]} />
        <meshStandardMaterial color="#E4E7E6" />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 6, 7.0]} />
        <meshStandardMaterial color={C.white} roughness={0.56} />
      </mesh>
      {/* Pastel storefront gallery */}
      <mesh position={[0, 1.5, 3.52]}>
        <boxGeometry args={[8.2, 2.5, 0.1]} />
        <meshStandardMaterial color="#FCE4D6" />
      </mesh>
      {[-2.8, -0.9, 0.9, 2.8].map((gx, i) => (
        <React.Fragment key={i}>
          <mesh position={[gx, 1.4, 3.58]}>
            <boxGeometry args={[1.4, 2.0, 0.06]} />
            <meshStandardMaterial color={C.cyan} roughness={0.1} />
          </mesh>
          <mesh position={[gx, 2.6, 3.8]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[1.6, 0.12, 0.65]} />
            <meshStandardMaterial color={i % 2 === 0 ? C.coral : C.yellow} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[0, 5.2, 3.53]}>
        <boxGeometry args={[6.4, 0.72, 0.12]} />
        <meshStandardMaterial color={C.coral} />
      </mesh>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[8.5, 0.4, 7.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      {/* Glass skylight atrium */}
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[4.8, 0.5, 3.6]} />
        <meshStandardMaterial color={C.cyan} roughness={0.1} />
      </mesh>
    </group>
  )
}

function StadiumBuilding() {
  return (
    <group>
      {/* Outer bowl */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.4, 4.9, 3.1, 18]} />
        <meshStandardMaterial color={C.white} roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 0.35, 18]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.15, 0.44, 6, 20]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      {/* Visible lush soccer pitch inside */}
      <mesh position={[0, 3.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.7, 20]} />
        <meshStandardMaterial color="#7BC48A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.88, 18]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {/* 4 Floodlight towers */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <group key={i} position={[Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3]}>
            <mesh position={[0, 2.7, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 5.4, 6]} />
              <meshStandardMaterial color={C.stone} />
            </mesh>
            <mesh position={[0, 5.4, 0]}>
              <boxGeometry args={[0.65, 0.3, 0.25]} />
              <meshStandardMaterial color="#FFF6C9" emissive="#FFE38A" emissiveIntensity={0.65} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function PoliceBuilding() {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 5, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.1, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.8, 0]}>
        <boxGeometry args={[6.86, 0.32, 5.06]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 2.8, 2.56]}>
        <boxGeometry args={[3.2, 0.58, 0.08]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2.1, 2.5, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Police roof beacon */}
      <mesh position={[-0.35, 5.55, 1.8]}>
        <boxGeometry args={[0.6, 0.26, 0.3]} />
        <meshStandardMaterial color="#4B9CE2" emissive="#4B9CE2" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.35, 5.55, 1.8]}>
        <boxGeometry args={[0.6, 0.26, 0.3]} />
        <meshStandardMaterial color="#E8655E" emissive="#E8655E" emissiveIntensity={0.5} />
      </mesh>
    </group>
  )
}

function PostBuilding() {
  return (
    <group>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 4, 5]} />
        <meshStandardMaterial color={C.white} roughness={0.58} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <boxGeometry args={[6.3, 0.4, 5.3]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[6.06, 0.3, 5.06]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      <mesh position={[0, 2.4, 2.56]}>
        <boxGeometry args={[2.6, 0.52, 0.08]} />
        <meshStandardMaterial color="#F4A869" />
      </mesh>
      <mesh position={[0, 1.3, 2.54]}>
        <boxGeometry args={[2, 2.4, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Cute mailbox */}
      <mesh position={[2.2, 0.55, 2.9]} castShadow>
        <boxGeometry args={[0.42, 1.1, 0.42]} />
        <meshStandardMaterial color="#E88C87" />
      </mesh>
    </group>
  )
}

function CityHallBuilding() {
  return (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[8.4, 0.16, 8.2]} />
        <meshStandardMaterial color="#E4E7E6" />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 6.4, 6.8]} />
        <meshStandardMaterial color={C.white} roughness={0.56} />
      </mesh>
      <mesh position={[0, 6.6, 0]}>
        <boxGeometry args={[7.4, 0.4, 7.2]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      {/* Clock tower spire */}
      <mesh position={[0, 7.6, 0]} castShadow>
        <boxGeometry args={[2.2, 1.8, 2.2]} />
        <meshStandardMaterial color={C.white} />
      </mesh>
      <mesh position={[0, 8.8, 0]} castShadow>
        <coneGeometry args={[1.65, 1.3, 4]} />
        <meshStandardMaterial color={C.blue} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <boxGeometry args={[7.06, 0.35, 6.86]} />
        <meshStandardMaterial color={C.mint} />
      </mesh>
      <mesh position={[0, 1.3, 3.44]}>
        <boxGeometry args={[2.2, 2.6, 0.08]} />
        <meshStandardMaterial color={C.cyan} />
      </mesh>
      {/* Side & front tall windows */}
      {[-2.2, 2.2].map((wx, i) =>
        [2.1, 4.2].map((wy, f) => (
          <React.Fragment key={`ch-${i}-${f}`}>
            <mesh position={[wx, wy, 3.43]}>
              <boxGeometry args={[0.85, 1.1, 0.06]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
            <mesh position={[3.53, wy, wx]}>
              <boxGeometry args={[0.06, 1.1, 0.85]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
            <mesh position={[-3.53, wy, wx]}>
              <boxGeometry args={[0.06, 1.1, 0.85]} />
              <meshStandardMaterial color={C.cyan} />
            </mesh>
          </React.Fragment>
        ))
      )}
    </group>
  )
}

function Fountain({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.4, 3.5, 0.08, 16]} />
        <meshStandardMaterial color="#E5E8E7" />
      </mesh>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[2.1, 2.3, 0.42, 14]} />
        <meshStandardMaterial color={C.lightGray} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[1.82, 1.82, 0.08, 14]} />
        <meshStandardMaterial color={C.water} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 1.2, 8]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <cylinderGeometry args={[0.62, 0.68, 0.3, 10]} />
        <meshStandardMaterial color={C.lightGray} />
      </mesh>
    </group>
  )
}

function ParkPond({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {/* Pond water */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.6, 3.8, 0.08, 16]} />
        <meshStandardMaterial color={C.water} roughness={0.18} />
      </mesh>
      {/* Stone rim */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.5, 3.9, 16]} />
        <meshStandardMaterial color={C.stone} />
      </mesh>
      {/* Wooden footbridge */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[6.4, 0.14, 1.2]} />
        <meshStandardMaterial color="#C89B70" roughness={0.8} />
      </mesh>
    </group>
  )
}

function ParkGazebo({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[2.3, 2.5, 0.24, 8]} />
        <meshStandardMaterial color="#E5E8E7" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 1.8, 1.35, Math.sin(a) * 1.8]} castShadow>
            <cylinderGeometry args={[0.08, 0.09, 2.3, 6]} />
            <meshStandardMaterial color="#FAFBF9" />
          </mesh>
        )
      })}
      <mesh position={[0, 2.95, 0]} castShadow>
        <coneGeometry args={[2.7, 1.3, 6]} />
        <meshStandardMaterial color="#E88C87" roughness={0.7} />
      </mesh>
    </group>
  )
}

// ── Outer scenic valley hills surrounding the city ────────────────────────────
function OuterHills() {
  const hills = useMemo(() => {
    const list: { x: number; z: number; rx: number; ry: number; rz: number; color: string }[] = []
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      const dist = 122 + (i % 3) * 14
      list.push({
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        rx: 18 + (i % 4) * 5,
        ry: 6 + (i % 3) * 3.5,
        rz: 16 + ((i + 1) % 3) * 5,
        color: i % 2 === 0 ? C.hill1 : C.hill2,
      })
    }
    return list
  }, [])

  return (
    <group>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -1.2, h.z]} scale={[h.rx, h.ry, h.rz]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={h.color} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function InstancedBlockPads() {
  const { greenBlocks, parkBlocks, urbanBlocks } = useMemo(() => {
    const green: { x: number; z: number }[] = []
    const park: { x: number; z: number }[] = []
    const urban: { x: number; z: number }[] = []
    for (const bx of BLOCK_CENTERS) {
      for (const bz of BLOCK_CENTERS) {
        const d = getDistrictAt(bx, bz)
        if (d.id === 'park') {
          park.push({ x: bx, z: bz })
        } else if (d.id === 'center' || d.id === 'commercial' || d.id === 'gas_station') {
          urban.push({ x: bx, z: bz })
        } else {
          green.push({ x: bx, z: bz })
        }
      }
    }
    return { greenBlocks: green, parkBlocks: park, urbanBlocks: urban }
  }, [])

  const greenRef = useRef<THREE.InstancedMesh>(null)
  const parkRef = useRef<THREE.InstancedMesh>(null)
  const urbanRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    greenBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.03, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(7.1, 0.06, 7.1)
      dummy.updateMatrix()
      greenRef.current?.setMatrixAt(i, dummy.matrix)
    })
    parkBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.032, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(7.2, 0.065, 7.2)
      dummy.updateMatrix()
      parkRef.current?.setMatrixAt(i, dummy.matrix)
    })
    urbanBlocks.forEach((b, i) => {
      dummy.position.set(b.x, 0.03, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(7.1, 0.06, 7.1)
      dummy.updateMatrix()
      urbanRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (greenRef.current) greenRef.current.instanceMatrix.needsUpdate = true
    if (parkRef.current) parkRef.current.instanceMatrix.needsUpdate = true
    if (urbanRef.current) urbanRef.current.instanceMatrix.needsUpdate = true
  }, [greenBlocks, parkBlocks, urbanBlocks])

  return (
    <group>
      <instancedMesh ref={greenRef} args={[boxGeo1, mat(C.grass, { roughness: 0.92 }), greenBlocks.length]} receiveShadow />
      <instancedMesh ref={parkRef} args={[boxGeo1, mat(C.parkGrass, { roughness: 0.92 }), parkBlocks.length]} receiveShadow />
      <instancedMesh ref={urbanRef} args={[boxGeo1, mat(C.urbanPlaza, { roughness: 0.86 }), urbanBlocks.length]} receiveShadow />
    </group>
  )
}

// ── Main CityGround ───────────────────────────────────────────────────────────
export default function CityGround() {
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay)
  const isEvening = timeOfDay === 'night' || timeOfDay === 'sunset'
  const groundSize = WORLD_HALF * 2 + 120

  return (
    <group>
      {/* Lush valley ground base */}
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[groundSize, 0.24, groundSize]} />
        <meshStandardMaterial color={C.ground} roughness={0.94} />
      </mesh>

      {/* Outer rolling green hills */}
      <OuterHills />

      {/* Instanced 13×13 roads, sidewalks, dashes, intersections */}
      <InstancedRoads />

      {/* Instanced district block pads */}
      <InstancedBlockPads />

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

      {/* Park & Plaza Features */}
      <Fountain x={-7} z={-35} />
      <Fountain x={-35} z={21} />
      <ParkPond x={7} z={-49} />
      <ParkGazebo x={-7} z={-63} />

      {/* Procedural 360° District Buildings */}
      {PROCEDURAL_BUILDINGS.map((b) => (
        <MinimalistBuilding
          key={b.id}
          x={b.x}
          z={b.z}
          w={b.w}
          d={b.d}
          floors={b.floors}
          bodyColor={b.bodyColor}
          accentColor={b.accentColor}
          roofColor={b.roofColor}
          roofStyle={b.roofStyle}
          hasStorefront={b.hasStorefront}
          hasBalcony={b.hasBalcony}
          rotation={b.rotation}
          isEvening={isEvening}
        />
      ))}

      {/* Instanced Trees, Shrubs, Flowers, Benches & Street Lamps */}
      <InstancedProps isEvening={isEvening} />
    </group>
  )
}
