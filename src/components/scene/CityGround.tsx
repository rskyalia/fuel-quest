import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

// ─── Road layout constants (MUST stay in sync with systems/roadNetwork.ts) ───
export const ROAD_WIDTH = 4
export const BLOCK_SIZE = 14

const ROAD_LINES = [-28, -14, 0, 14, 28]
const ROAD_SPAN = 33 // roads run from -ROAD_SPAN to +ROAD_SPAN
const FLOOR_H = 1.3

// ─── Minimalist white isometric palette ──────────────────────────────────────
const COL = {
  ground: '#E8ECEB',
  road: '#C8CECE',
  sidewalk: '#E2E6E5',
  white: '#F4F5F3',
  building: '#F4F5F3',
  roof: '#E8ECEB',
  trim: '#DDE2E0',
  pane: '#B9D6D9',
  dark: '#48545A',
  trunk: '#8B7355',
  foliageLow: '#9DC4A8',
  foliageTop: '#B5D4BD',
  pole: '#9AABAF',
  lamp: '#F5E8B8',
  mint: '#A8CDBB',
  yellow: '#F6D982',
  coral: '#E88C87',
  blue: '#85B8D1',
  skin: '#F5CFA0',
}

// ─── Shared materials (module-level, reused everywhere) ───────────────────────
const lambert = (color: string, emissive?: string, emissiveIntensity?: number) =>
  new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity })

const MAT = {
  ground: lambert(COL.ground),
  road: lambert(COL.road),
  sidewalk: lambert(COL.sidewalk),
  white: lambert(COL.white),
  building: lambert(COL.building),
  roof: lambert(COL.roof),
  trim: lambert(COL.trim),
  pane: lambert(COL.pane),
  frame: lambert(COL.trim),
  dark: lambert(COL.dark),
  trunk: lambert(COL.trunk),
  foliageLow: lambert(COL.foliageLow),
  foliageTop: lambert(COL.foliageTop),
  pole: lambert(COL.pole),
  lamp: lambert(COL.lamp, COL.lamp, 0.55),
  mint: lambert(COL.mint),
  yellow: lambert(COL.yellow),
  coral: lambert(COL.coral),
  blue: lambert(COL.blue),
  skin: lambert(COL.skin),
}

// ─── Shared geometries ────────────────────────────────────────────────────────
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  trunk: new THREE.CylinderGeometry(0.12, 0.18, 1.1, 5),
  coneLow: new THREE.ConeGeometry(0.85, 1.5, 6),
  coneTop: new THREE.ConeGeometry(0.5, 0.9, 6),
  sphere: new THREE.SphereGeometry(1, 10, 8),
  capsule: new THREE.CapsuleGeometry(0.3, 0.6, 4, 8),
  planter: new THREE.CylinderGeometry(0.35, 0.35, 0.3, 8),
}

// ─── Matrix helper ────────────────────────────────────────────────────────────
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
function boxMatrix(
  x: number, y: number, z: number,
  sx = 1, sy = 1, sz = 1, ry = 0,
): THREE.Matrix4 {
  _e.set(0, ry, 0)
  _q.setFromEuler(_e)
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    _q.clone(),
    new THREE.Vector3(sx, sy, sz),
  )
}

// ─── Generic instanced mesh renderer ──────────────────────────────────────────
function InstancedGroup({
  geometry, material, matrices,
}: {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  matrices: THREE.Matrix4[]
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [matrices])
  if (matrices.length === 0) return null
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} />
}

// ─── Roads ────────────────────────────────────────────────────────────────────
/** Horizontal road along z = zLine, vertical road along x = xLine. */
function RoadLine({ line, axis }: { line: number; axis: 'x' | 'z' }) {
  const half = ROAD_SPAN
  const len = half * 2
  // Dashes (instanced globally below via DASHES, rendered in CityGround)
  return (
    <group>
      {/* Road surface */}
      <mesh
        receiveShadow
        material={MAT.road}
        geometry={GEO.box}
        scale={axis === 'z' ? [len, 0.05, ROAD_WIDTH] : [ROAD_WIDTH, 0.05, len]}
        position={axis === 'z' ? [0, 0.025, line] : [line, 0.025, 0]}
      />
      {/* Sidewalks (both sides) */}
      {[1, -1].map((side) => (
        <mesh
          key={`sw${side}`}
          receiveShadow
          material={MAT.sidewalk}
          geometry={GEO.box}
          scale={axis === 'z' ? [len, 0.08, 1.2] : [1.2, 0.08, len]}
          position={
            axis === 'z'
              ? [0, 0.04, line + side * 2.6]
              : [line + side * 2.6, 0.04, 0]
          }
        />
      ))}
      {/* Edge lines */}
      {[1, -1].map((side) => (
        <mesh
          key={`el${side}`}
          material={MAT.white}
          geometry={GEO.box}
          scale={axis === 'z' ? [len, 0.012, 0.12] : [0.12, 0.012, len]}
          position={
            axis === 'z'
              ? [0, 0.055, line + side * 1.7]
              : [line + side * 1.7, 0.055, 0]
          }
        />
      ))}
    </group>
  )
}

// ─── Intersections with zebra crossings ───────────────────────────────────────
function IntersectionPads() {
  const pads = useMemo(() => {
    const list: [number, number][] = []
    for (const lx of ROAD_LINES) for (const lz of ROAD_LINES) list.push([lx, lz])
    return list
  }, [])
  return (
    <group>
      {pads.map(([x, z], i) => (
        <mesh
          key={i}
          receiveShadow
          material={MAT.road}
          geometry={GEO.box}
          scale={[ROAD_WIDTH, 0.05, ROAD_WIDTH]}
          position={[x, 0.045, z]}
        />
      ))}
    </group>
  )
}

/** All zebra stripes for the 9 interior intersections, as one instanced mesh. */
function ZebraCrossings() {
  const matrices = useMemo(() => {
    const mats: THREE.Matrix4[] = []
    const inner = [-14, 0, 14]
    for (const ix of inner) {
      for (const iz of inner) {
        // 4 crossings per intersection (one on each approach)
        for (const approach of [-1, 1]) {
          // Across the vertical road (stripes long in z, spread along x)
          for (let k = 0; k < 5; k++) {
            mats.push(
              boxMatrix(ix + (k - 2) * 0.78, 0.073, iz + approach * 3.3, 0.45, 0.012, 1.1),
            )
          }
          // Across the horizontal road (stripes long in x, spread along z)
          for (let k = 0; k < 5; k++) {
            mats.push(
              boxMatrix(ix + approach * 3.3, 0.073, iz + (k - 2) * 0.78, 1.1, 0.012, 0.45),
            )
          }
        }
      }
    }
    return mats
  }, [])
  return <InstancedGroup geometry={GEO.box} material={MAT.white} matrices={matrices} />
}

/** All center-line dashes for every road, as one instanced mesh. */
function CenterDashes() {
  const matrices = useMemo(() => {
    const mats: THREE.Matrix4[] = []
    for (const line of ROAD_LINES) {
      for (let p = -32; p <= 32; p += 2.5) {
        // Skip inside intersection pads
        const nearLine = ROAD_LINES.some((l) => Math.abs(p - l) < 3.2)
        if (nearLine) continue
        // Horizontal road (along x at z = line): dash long in x
        mats.push(boxMatrix(p, 0.056, line, 1.2, 0.012, 0.16))
        // Vertical road (along z at x = line): dash long in z
        mats.push(boxMatrix(line, 0.056, p, 0.16, 0.012, 1.2))
      }
    }
    return mats
  }, [])
  return <InstancedGroup geometry={GEO.box} material={MAT.white} matrices={matrices} />
}

// ─── Minimalist building ──────────────────────────────────────────────────────
export interface MinimalistBuildingProps {
  position: [number, number, number]
  width: number
  depth: number
  floors: number
  accentColor?: string
  hasStorefront?: boolean
  hasBalcony?: boolean
  /** 0 = flat, 1 = parapet, 2 = rooftop equipment */
  roofStyle?: 0 | 1 | 2
  rotationY?: number
}

function MinimalistBuilding({
  position,
  width,
  depth,
  floors,
  accentColor,
  hasStorefront = false,
  hasBalcony = false,
  roofStyle = 0,
  rotationY = 0,
}: MinimalistBuildingProps) {
  const height = floors * FLOOR_H

  // Window panes + frames, instanced per building (2 draw calls)
  const { panes, frames } = useMemo(() => {
    const panes: THREE.Matrix4[] = []
    const frames: THREE.Matrix4[] = []
    const faces = [
      { nx: 0, nz: 1, ry: 0, len: width },
      { nx: 0, nz: -1, ry: 0, len: width },
      { nx: 1, nz: 0, ry: Math.PI / 2, len: depth },
      { nx: -1, nz: 0, ry: Math.PI / 2, len: depth },
    ]
    for (let f = 0; f < floors; f++) {
      for (const face of faces) {
        // Storefront replaces ground-floor front windows
        if (hasStorefront && f === 0 && face.nz === 1) continue
        const cols = Math.max(1, Math.min(3, Math.round(face.len / 1.1)))
        for (let c = 0; c < cols; c++) {
          const off = (c - (cols - 1) / 2) * 1.05
          const y = f * FLOOR_H + 0.62
          let px = 0
          let pz = 0
          if (face.nz !== 0) {
            px = off
            pz = face.nz * (depth / 2 + 0.045)
          } else {
            px = face.nx * (width / 2 + 0.045)
            pz = off
          }
          panes.push(boxMatrix(px, y, pz, 0.55, 0.75, 0.06, face.ry))
          const fx = face.nz !== 0 ? px : face.nx * (width / 2 + 0.02)
          const fz = face.nz !== 0 ? face.nz * (depth / 2 + 0.02) : pz
          frames.push(boxMatrix(fx, y, fz, 0.68, 0.88, 0.05, face.ry))
        }
      }
    }
    return { panes, frames }
  }, [width, depth, floors, hasStorefront])

  const accentMat = useMemo(
    () => (accentColor ? new THREE.MeshLambertMaterial({ color: accentColor }) : null),
    [accentColor],
  )

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main body */}
      <mesh castShadow receiveShadow material={MAT.building} geometry={GEO.box}
        scale={[width, height, depth]} position={[0, height / 2, 0]} />
      {/* Base trim */}
      <mesh material={MAT.trim} geometry={GEO.box}
        scale={[width + 0.06, 0.18, depth + 0.06]} position={[0, 0.09, 0]} />
      {/* Roof slab (overhang 0.2) */}
      <mesh castShadow material={MAT.roof} geometry={GEO.box}
        scale={[width + 0.4, 0.3, depth + 0.4]} position={[0, height + 0.15, 0]} />
      {/* Roof details */}
      {roofStyle === 1 && (
        <group>
          <mesh material={MAT.trim} geometry={GEO.box}
            scale={[width + 0.4, 0.22, 0.12]} position={[0, height + 0.38, depth / 2 + 0.14]} />
          <mesh material={MAT.trim} geometry={GEO.box}
            scale={[width + 0.4, 0.22, 0.12]} position={[0, height + 0.38, -(depth / 2 + 0.14)]} />
          <mesh material={MAT.trim} geometry={GEO.box}
            scale={[0.12, 0.22, depth + 0.4]} position={[width / 2 + 0.14, height + 0.38, 0]} />
          <mesh material={MAT.trim} geometry={GEO.box}
            scale={[0.12, 0.22, depth + 0.4]} position={[-(width / 2 + 0.14), height + 0.38, 0]} />
        </group>
      )}
      {roofStyle === 2 && (
        <group>
          <mesh castShadow material={MAT.dark} geometry={GEO.box}
            scale={[0.8, 0.45, 0.6]} position={[width / 5, height + 0.52, -depth / 5]} />
          <mesh material={MAT.trim} geometry={GEO.box}
            scale={[0.3, 0.15, 0.3]} position={[-width / 4, height + 0.37, depth / 4]} />
        </group>
      )}

      {/* Windows (instanced) */}
      <InstancedGroup geometry={GEO.box} material={MAT.frame} matrices={frames} />
      <InstancedGroup geometry={GEO.box} material={MAT.pane} matrices={panes} />

      {/* Storefront */}
      {hasStorefront && (
        <group>
          {/* Wide glass */}
          <mesh material={MAT.pane} geometry={GEO.box}
            scale={[width - 0.7, 0.7, 0.06]} position={[0, 0.5, depth / 2 + 0.03]} />
          <mesh material={MAT.frame} geometry={GEO.box}
            scale={[width - 0.55, 0.85, 0.04]} position={[0, 0.5, depth / 2 + 0.015]} />
          {/* Awning */}
          {accentMat && (
            <mesh castShadow material={accentMat} geometry={GEO.box}
              scale={[width - 0.3, 0.06, 0.55]} position={[0, 1.05, depth / 2 + 0.26]}
              rotation={[-0.28, 0, 0]} />
          )}
          {/* Door */}
          <mesh material={MAT.dark} geometry={GEO.box}
            scale={[0.45, 0.75, 0.05]} position={[width / 2 - 0.55, 0.38, depth / 2 + 0.03]} />
        </group>
      )}

      {/* Accent sign (when no awning uses the accent) */}
      {accentMat && !hasStorefront && (
        <mesh material={accentMat} geometry={GEO.box}
          scale={[0.7, 0.28, 0.06]} position={[0, height + 0.02, depth / 2 + 0.05]} />
      )}

      {/* Balconies on upper floors (front face) */}
      {hasBalcony &&
        Array.from({ length: Math.max(0, floors - 1) }).map((_, i) => (
          <group key={`bal${i}`} position={[0, (i + 1) * FLOOR_H - 0.35, depth / 2 + 0.25]}>
            <mesh castShadow material={MAT.trim} geometry={GEO.box}
              scale={[1.3, 0.06, 0.45]} position={[0, -0.03, 0]} />
            <mesh material={MAT.trim} geometry={GEO.box}
              scale={[1.3, 0.05, 0.05]} position={[0, 0.28, 0.2]} />
            {[-0.6, 0, 0.6].map((bx) => (
              <mesh key={bx} material={MAT.trim} geometry={GEO.box}
                scale={[0.05, 0.32, 0.05]} position={[bx, 0.12, 0.2]} />
            ))}
          </group>
        ))}
    </group>
  )
}

// ─── Trees (instanced) ────────────────────────────────────────────────────────
function Trees({ positions }: { positions: [number, number][] }) {
  const { trunks, lows, tops } = useMemo(() => {
    const trunks: THREE.Matrix4[] = []
    const lows: THREE.Matrix4[] = []
    const tops: THREE.Matrix4[] = []
    positions.forEach(([x, z], i) => {
      const s = 0.9 + ((i * 37) % 5) * 0.06 // deterministic 0.9–1.14
      const ry = ((i * 61) % 12) * (Math.PI / 6)
      trunks.push(boxMatrix(x, 0.55 * s, z, s, s, s, ry))
      lows.push(boxMatrix(x, 1.55 * s, z, s, s, s, ry))
      tops.push(boxMatrix(x, 2.5 * s, z, s, s, s, ry))
    })
    return { trunks, lows, tops }
  }, [positions])
  return (
    <group>
      <InstancedGroup geometry={GEO.trunk} material={MAT.trunk} matrices={trunks} />
      <InstancedGroup geometry={GEO.coneLow} material={MAT.foliageLow} matrices={lows} />
      <InstancedGroup geometry={GEO.coneTop} material={MAT.foliageTop} matrices={tops} />
    </group>
  )
}

// ─── Street light ─────────────────────────────────────────────────────────────
function StreetLight({
  position, armDir,
}: {
  position: [number, number, number]
  /** Unit vector pointing from pole toward the road the arm reaches over */
  armDir: [number, number]
}) {
  // Rotation so local +x (arm) points along armDir in the XZ plane
  const ry = Math.atan2(-armDir[1], armDir[0])
  return (
    <group position={position} rotation={[0, ry, 0]}>
      {/* Base */}
      <mesh material={MAT.pole} geometry={GEO.planter}
        scale={[0.5, 0.4, 0.5]} position={[0, 0.08, 0]} />
      {/* Pole */}
      <mesh castShadow material={MAT.pole} geometry={GEO.trunk}
        scale={[0.5, 2.7, 0.5]} position={[0, 1.5, 0]} />
      {/* Arm */}
      <mesh material={MAT.pole} geometry={GEO.box}
        scale={[0.9, 0.06, 0.06]} position={[0.45, 2.92, 0]} />
      {/* Lamp head */}
      <mesh material={MAT.lamp} geometry={GEO.sphere}
        scale={[0.14, 0.14, 0.14]} position={[0.9, 2.84, 0]} />
    </group>
  )
}

// ─── Pedestrian NPC ───────────────────────────────────────────────────────────
const NPC_COLORS = ['#E8923A', '#7BC47F', '#5B9FD4', '#E8534A']
function NPC({
  position, color, rotationY = 0,
}: {
  position: [number, number, number]
  color: string
  rotationY?: number
}) {
  const jacket = useMemo(
    () => new THREE.MeshLambertMaterial({ color }),
    [color],
  )
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={0.38}>
      {/* Legs */}
      <mesh material={MAT.dark} geometry={GEO.box}
        scale={[0.13, 0.4, 0.13]} position={[-0.08, 0.2, 0]} />
      <mesh material={MAT.dark} geometry={GEO.box}
        scale={[0.13, 0.4, 0.13]} position={[0.08, 0.2, 0]} />
      {/* Body (bright jacket) */}
      <mesh castShadow material={jacket} geometry={GEO.capsule}
        scale={[0.95, 0.9, 0.95]} position={[0, 0.75, 0]} />
      {/* Head */}
      <mesh material={MAT.skin} geometry={GEO.sphere}
        scale={[0.22, 0.24, 0.22]} position={[0, 1.28, 0]} />
    </group>
  )
}

// ─── Small props ──────────────────────────────────────────────────────────────
function Bench({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow material={MAT.trim} geometry={GEO.box}
        scale={[1.2, 0.07, 0.38]} position={[0, 0.28, 0]} />
      <mesh material={MAT.trim} geometry={GEO.box}
        scale={[1.2, 0.3, 0.06]} position={[0, 0.45, -0.16]} />
      <mesh material={MAT.dark} geometry={GEO.box}
        scale={[0.08, 0.28, 0.32]} position={[-0.5, 0.14, 0]} />
      <mesh material={MAT.dark} geometry={GEO.box}
        scale={[0.08, 0.28, 0.32]} position={[0.5, 0.14, 0]} />
    </group>
  )
}

function Planter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh material={MAT.trim} geometry={GEO.planter} position={[0, 0.15, 0]} />
      <mesh material={MAT.mint} geometry={GEO.sphere}
        scale={[0.3, 0.18, 0.3]} position={[0, 0.38, 0]} />
    </group>
  )
}

// ─── Decorative building layout ───────────────────────────────────────────────
// Blocks kept CLEAR: SPBU (-7,7), School (-21,-21), Library (21,-21), Science (21,21).
// All positions stay ≥ ~3.5 units away from every road line (corridor ±2 + sidewalk 1.2).
const BUILDINGS: MinimalistBuildingProps[] = [
  // SW block (between x -28/-14, z 14/28) — 4 buildings
  { position: [-23, 0, 19], width: 3, depth: 3, floors: 2, accentColor: COL.coral, hasStorefront: true, roofStyle: 1 },
  { position: [-19, 0, 22.5], width: 2.5, depth: 2, floors: 1, accentColor: COL.yellow, roofStyle: 0 },
  { position: [-19, 0, 19.5], width: 3, depth: 2.5, floors: 3, accentColor: COL.blue, hasBalcony: true, roofStyle: 2 },
  { position: [-23.5, 0, 22.5], width: 2, depth: 2, floors: 2, roofStyle: 0 },

  // Mid-west strip (x -28/-14, z -14/0) — 3 buildings
  { position: [-23, 0, -9], width: 3, depth: 2.5, floors: 2, roofStyle: 1 },
  { position: [-18.5, 0, -4.5], width: 2.5, depth: 2, floors: 1, accentColor: COL.yellow, hasStorefront: true, roofStyle: 0 },
  { position: [-19, 0, -9.5], width: 2, depth: 2, floors: 1, accentColor: COL.blue, roofStyle: 2 },

  // Mid-west strip (x -28/-14, z 0/14) — 3 buildings
  { position: [-23, 0, 9], width: 3, depth: 2.5, floors: 2, accentColor: COL.mint, hasBalcony: true, roofStyle: 0 },
  { position: [-18.5, 0, 4.5], width: 2.5, depth: 2.5, floors: 1, roofStyle: 1 },
  { position: [-19, 0, 9.5], width: 2, depth: 2, floors: 3, roofStyle: 2 },

  // Mid-east strip (x 14/28, z -14/0) — 3 buildings
  { position: [23, 0, -9], width: 3, depth: 3, floors: 1, accentColor: COL.blue, hasStorefront: true, roofStyle: 1 },
  { position: [18.5, 0, -4.5], width: 2.5, depth: 2, floors: 2, roofStyle: 0 },
  { position: [19, 0, -9.5], width: 2, depth: 2, floors: 1, accentColor: COL.yellow, roofStyle: 2 },

  // Mid-east strip (x 14/28, z 0/14) — 3 buildings
  { position: [23, 0, 9], width: 3, depth: 2.5, floors: 2, accentColor: COL.coral, hasBalcony: true, roofStyle: 2 },
  { position: [18.5, 0, 4.5], width: 2.5, depth: 2, floors: 1, accentColor: COL.mint, hasStorefront: true, roofStyle: 1 },
  { position: [19, 0, 9.5], width: 2, depth: 2.5, floors: 2, roofStyle: 0 },

  // North mid-blocks (z -28/-14) — 2 + 2 buildings
  { position: [-9, 0, -23], width: 3, depth: 3, floors: 2, roofStyle: 1 },
  { position: [-5, 0, -19], width: 2.5, depth: 2, floors: 1, accentColor: COL.blue, roofStyle: 0 },
  { position: [5, 0, -23], width: 3, depth: 2.5, floors: 2, hasBalcony: true, roofStyle: 0 },
  { position: [9, 0, -19], width: 2, depth: 2, floors: 1, accentColor: COL.yellow, hasStorefront: true, roofStyle: 2 },

  // South mid-blocks (z 14/28) — 2 + 2 buildings
  { position: [-5, 0, 23], width: 3, depth: 2.5, floors: 1, roofStyle: 1 },
  { position: [-9, 0, 19], width: 2.5, depth: 2, floors: 2, roofStyle: 2 },
  { position: [5, 0, 23], width: 3, depth: 2.5, floors: 2, accentColor: COL.coral, roofStyle: 1 },
  { position: [9, 0, 19.5], width: 2, depth: 2, floors: 1, roofStyle: 0 },

  // Inner NW block — 2 small
  { position: [-9, 0, -9], width: 2.5, depth: 2, floors: 1, roofStyle: 0 },
  { position: [-5, 0, -5], width: 2, depth: 1.5, floors: 2, roofStyle: 2 },

  // Inner NE block — 2 small
  { position: [9, 0, -9], width: 2.5, depth: 2, floors: 2, roofStyle: 1 },
  { position: [5, 0, -4.5], width: 2, depth: 2, floors: 1, accentColor: COL.blue, roofStyle: 0 },

  // Inner SE block — 1 (SPBU occupies the SW twin at (-7,7))
  { position: [8.5, 0, 8.5], width: 2.5, depth: 2, floors: 1, roofStyle: 1 },
]

// Trees: on sidewalk strips flanking roads, never inside road corridors.
const TREE_POSITIONS: [number, number][] = [
  // West side of the x = -14 road (sidewalk fringe), mid-block z values
  [-17.4, -16.5], [-17.4, -11.5], [-17.4, 11.5], [-17.4, 16.5],
  // East side of the x = -14 road
  [-10.6, -19.5], [-10.6, -10], [-10.6, 10], [-10.6, 16.8],
  // Flanking the x = 0 road
  [-3.4, -22], [-3.4, 20], [3.4, -19.5], [3.4, 20],
  // Along horizontal road z = 0 (sides ±3.4), mid-block x
  [-7, -3.4], [-10, 3.4], [7, -3.4], [7, 3.4],
  // Near outer corner blocks
  [-24, -24], [24, 24],
]

// ─── Main component ───────────────────────────────────────────────────────────
export default function CityGround() {
  return (
    <group>
      {/* Ground base */}
      <mesh receiveShadow material={MAT.ground} geometry={GEO.box}
        scale={[92, 0.2, 92]} position={[0, -0.1, 0]} />

      {/* Roads */}
      {ROAD_LINES.map((line) => (
        <RoadLine key={`h${line}`} line={line} axis="z" />
      ))}
      {ROAD_LINES.map((line) => (
        <RoadLine key={`v${line}`} line={line} axis="x" />
      ))}

      {/* Intersections + markings */}
      <IntersectionPads />
      <ZebraCrossings />
      <CenterDashes />

      {/* Buildings */}
      {BUILDINGS.map((b, i) => (
        <MinimalistBuilding key={i} {...b} />
      ))}

      {/* Trees */}
      <Trees positions={TREE_POSITIONS} />

      {/* Street lights along major roads, every ~14 units */}
      {[-14, 0, 14].flatMap((lz) =>
        [-21, -7, 7, 21].map((x) => (
          <StreetLight key={`lh${lz}:${x}`} position={[x, 0.08, lz - 2.7]} armDir={[0, 1]} />
        )),
      )}
      {[-14, 0, 14].flatMap((lx) =>
        [-21, -7, 7, 21].map((z) => (
          <StreetLight key={`lv${lx}:${z}`} position={[lx - 2.7, 0.08, z]} armDir={[1, 0]} />
        )),
      )}

      {/* Pedestrians on sidewalks near intersections */}
      <NPC position={[-3.4, 0.08, -3.4]} color={NPC_COLORS[0]} rotationY={0.6} />
      <NPC position={[3.4, 0.08, 3.4]} color={NPC_COLORS[1]} rotationY={2.4} />
      <NPC position={[-10.6, 0.08, 5]} color={NPC_COLORS[2]} rotationY={1.1} />
      <NPC position={[10.6, 0.08, -5]} color={NPC_COLORS[3]} rotationY={3.6} />
      <NPC position={[-17.6, 0.08, 7.5]} color={NPC_COLORS[0]} rotationY={0.2} />
      <NPC position={[17.6, 0.08, -7.5]} color={NPC_COLORS[1]} rotationY={2.9} />
      <NPC position={[5, 0.08, -10.6]} color={NPC_COLORS[3]} rotationY={1.8} />
      <NPC position={[3.4, 0.08, 17.6]} color={NPC_COLORS[2]} rotationY={4.4} />

      {/* Benches & planters */}
      <Bench position={[10.5, 0.08, 3]} rotationY={-Math.PI / 2} />
      <Bench position={[-10.5, 0.08, -3]} rotationY={Math.PI / 2} />
      <Bench position={[4, 0.08, 10.5]} rotationY={Math.PI} />
      <Bench position={[-4, 0.08, -10.5]} />
      <Bench position={[16.8, 0.08, -3]} rotationY={-Math.PI / 2} />
      <Planter position={[10.5, 0.08, 4.6]} />
      <Planter position={[-10.5, 0.08, -4.6]} />
      <Planter position={[3, 0.08, 10.5]} />
      <Planter position={[-3, 0.08, -10.5]} />
      <Planter position={[19.6, 0.08, 3]} />
      <Planter position={[-19.6, 0.08, -3]} />
    </group>
  )
}
