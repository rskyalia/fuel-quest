import { getBlockedTrafficEdges } from '../../systems/obstacleSystem'
import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS, missionForDestination } from '../../data/missions'
import { GAS_STATIONS } from '../../data/cityLayout'
import {
  CURVED_ROADS,
  ROUNDABOUTS,
  STRAIGHT_ROAD_SPANS,
  WORLD_HALF,
  findPath,
  getNearestNodeId,
} from '../../systems/roadNetwork'

import {
  carPositionRef,
  carRotationRef,
  npcVehiclesRef,
} from '../../systems/vehicleState'

const closedRoads = getBlockedTrafficEdges()

const MAP_SIZE = 148 // logical canvas px

function worldToMap(wx: number, wz: number): [number, number] {
  const scale = MAP_SIZE / (WORLD_HALF * 2)
  return [(wx + WORLD_HALF) * scale, (wz + WORLD_HALF) * scale]
}

const DEST_COLORS: Record<string, string> = {
  school: '#E88C87',
  library: '#85B8D1',
  science: '#A8CDBB',
  hospital: '#E88C87',
  museum: '#F6D982',
}

const LANDMARKS: { x: number; z: number; color: string }[] = [
  { x: 7, z: -7, color: '#85B8D1' },    // City Hall
  { x: -49, z: 35, color: '#F4B87A' },  // Mall
  { x: 63, z: 63, color: '#85B8D1' },   // Stadium
  { x: -7, z: -35, color: '#9DC4A8' },  // Park
]

export default function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  useEffect(() => {
    if (gameState === 'MAIN_MENU') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0

    const draw = () => {
      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE)

      // Background
      ctx.fillStyle = 'rgba(248,249,248,0.96)'
      ctx.beginPath()
      ctx.roundRect(0, 0, MAP_SIZE, MAP_SIZE, 12)
      ctx.fill()

      // Park tint
      const [px0, pz0] = worldToMap(-28, -84)
      const [px1, pz1] = worldToMap(28, -28)
      ctx.fillStyle = 'rgba(168,205,187,0.18)'
      ctx.fillRect(px0, pz0, px1 - px0, pz1 - pz0)

      // Hybrid road network (straight spans + curved roads/S-curves/U-turns + roundabouts)
      ctx.strokeStyle = '#CBD2D2'
      ctx.lineWidth = 2.0
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      for (const sp of STRAIGHT_ROAD_SPANS) {
        const [x0, z0] = worldToMap(sp.visAx, sp.visAz)
        const [x1, z1] = worldToMap(sp.visBx, sp.visBz)
        ctx.beginPath()
        ctx.moveTo(x0, z0)
        ctx.lineTo(x1, z1)
        ctx.stroke()
      }

      for (const cr of CURVED_ROADS) {
        if (cr.points.length < 2) continue
        ctx.beginPath()
        const [sx, sz] = worldToMap(cr.points[0].x, cr.points[0].z)
        ctx.moveTo(sx, sz)
        for (let i = 1; i < cr.points.length; i++) {
          const [px, pz] = worldToMap(cr.points[i].x, cr.points[i].z)
          ctx.lineTo(px, pz)
        }
        ctx.stroke()
      }

      const scale = MAP_SIZE / (WORLD_HALF * 2)
      for (const rb of ROUNDABOUTS) {
        const [rx, rz] = worldToMap(rb.x, rb.z)
        ctx.beginPath()
        ctx.arc(rx, rz, rb.midRadius * scale, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = '#A8CDBB'
        ctx.beginPath()
        ctx.arc(rx, rz, rb.innerRadius * scale, 0, Math.PI * 2)
        ctx.fill()
      }

      // Landmarks
      for (const lm of LANDMARKS) {
        const [lx, lz] = worldToMap(lm.x, lm.z)
        ctx.fillStyle = lm.color
        ctx.globalAlpha = 0.5
        ctx.fillRect(lx - 2.2, lz - 2.2, 4.4, 4.4)
      }
      ctx.globalAlpha = 1

      // Gas stations (all SPBUs)
      for (const gs of GAS_STATIONS) {
        const [sx, sz] = worldToMap(gs.position.x, gs.position.z)
        ctx.fillStyle = '#F6D982'
        ctx.beginPath()
        ctx.arc(sx, sz, 3.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#D9A82E'
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // NPC traffic dots
      const npcs = npcVehiclesRef.current
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i]
        if (!npc.active) continue
        const [nx, nz] = worldToMap(npc.x, npc.z)
        ctx.fillStyle = '#6C7A80'
        ctx.beginPath()
        ctx.arc(nx, nz, 1.7, 0, Math.PI * 2)
        ctx.fill()
      }

      // Active route along road network
      const car = carPositionRef.current
      const activeMission = missions.find((m) => m.active && !m.completed)
      if (activeMission) {
        const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
        if (dest) {
          const path = findPath(getNearestNodeId(car), getNearestNodeId(dest.position), closedRoads)
          if (path.length >= 2) {
            ctx.strokeStyle = '#E88C87'
            ctx.lineWidth = 1.6
            ctx.setLineDash([3, 2])
            ctx.globalAlpha = 0.75
            ctx.beginPath()
            const [sx, sz] = worldToMap(car.x, car.z)
            ctx.moveTo(sx, sz)
            for (const pt of path) {
              const [rx, rz] = worldToMap(pt.x, pt.z)
              ctx.lineTo(rx, rz)
            }
            ctx.stroke()
            ctx.setLineDash([])
            ctx.globalAlpha = 1
          }
        }
      }

      // Destinations
      for (const dest of DESTINATIONS) {
        const mission = missionForDestination(missions, dest.id)
        if (!mission || mission.completed) continue

        const [dx, dz] = worldToMap(dest.position.x, dest.position.z)
        const color = DEST_COLORS[dest.id] ?? '#E88C87'
        const isActive = Boolean(mission?.active && !mission?.completed)

        if (isActive) {
          ctx.strokeStyle = color
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(dx, dz, 6.2, 0, Math.PI * 2)
          ctx.stroke()
        }

        ctx.fillStyle = color
        ctx.globalAlpha = isActive ? 1 : 0.48
        ctx.beginPath()
        ctx.arc(dx, dz, isActive ? 4.2 : 2.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // Player car arrow oriented to heading
      const [cx, cz] = worldToMap(car.x, car.z)
      const rot = carRotationRef.current
      ctx.save()
      ctx.translate(cx, cz)
      // In canvas: +X is right, +Y is down (+Z in world). Forward is (sin(rot), cos(rot))
      ctx.rotate(-rot)
      ctx.fillStyle = '#E88C87'
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(0, 5.2)    // nose (+Z)
      ctx.lineTo(-3.8, -3.8)
      ctx.lineTo(0, -2.0)
      ctx.lineTo(3.8, -3.8)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Outer border
      ctx.strokeStyle = 'rgba(221,226,224,0.9)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(0, 0, MAP_SIZE, MAP_SIZE, 12)
      ctx.stroke()

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [gameState, missions])

  if (gameState === 'MAIN_MENU') return null

  return (
    <div
      className="fixed top-16 right-3 md:top-auto md:bottom-4 md:right-4 pointer-events-none z-30"
      style={{ fontFamily: 'Nunito, sans-serif' }}
    >
      <div
        className="text-center mb-1 font-black hidden md:block"
        style={{ color: '#48545A', letterSpacing: '0.08em', fontSize: 9 }}
      >
        PETA KOTA 13×13
      </div>
      <canvas
        ref={canvasRef}
        width={MAP_SIZE}
        height={MAP_SIZE}
        className="w-[108px] h-[108px] md:w-[148px] md:h-[148px]"
        style={{
          borderRadius: 12,
          boxShadow: '0 4px 16px rgba(0,0,0,0.14)',
          display: 'block',
        }}
      />
      <div
        className="mt-1 hidden md:flex items-center justify-center gap-2"
        style={{ fontSize: 9, color: '#48545A', fontWeight: 700 }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#E88C87', display: 'inline-block' }} />
          Kamu
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F6D982', display: 'inline-block' }} />
          SPBU
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#85B8D1', display: 'inline-block' }} />
          Tujuan
        </span>
      </div>
    </div>
  )
}
