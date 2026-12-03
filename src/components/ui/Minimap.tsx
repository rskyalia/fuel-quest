import React, { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { DESTINATIONS } from '../../data/missions'
import { carPositionRef } from '../vehicle/PlayerCar'
import { ROAD_LINES } from '../../systems/roadNetwork'

const MAP_SIZE   = 130  // px
const WORLD_HALF = 48   // world units from center to edge
const SCALE      = MAP_SIZE / (WORLD_HALF * 2)

function worldToMap(wx: number, wz: number): [number, number] {
  return [
    (wx + WORLD_HALF) * SCALE,
    (wz + WORLD_HALF) * SCALE,
  ]
}

// Destination icon colors
const DEST_COLORS: Record<string, string> = {
  school:   '#E88C87',
  library:  '#85B8D1',
  science:  '#A8CDBB',
  hospital: '#E88C87',
  museum:   '#F6D982',
}

export default function Minimap() {
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const missions    = useGameStore((s) => s.missions)
  const gameState   = useGameStore((s) => s.gameState)

  useEffect(() => {
    if (gameState === 'MAIN_MENU') return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const draw = () => {
      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE)

      // ── Background ──
      ctx.fillStyle = 'rgba(248,249,248,0.96)'
      ctx.beginPath()
      ctx.roundRect(0, 0, MAP_SIZE, MAP_SIZE, 10)
      ctx.fill()

      // ── Road grid ──
      ctx.strokeStyle = '#C8CECE'
      ctx.lineWidth = 2.5
      for (const line of ROAD_LINES) {
        const [mx] = worldToMap(line, 0)
        const [, mz0] = worldToMap(0, -WORLD_HALF)
        const [, mz1] = worldToMap(0, WORLD_HALF)
        ctx.beginPath()
        ctx.moveTo(mx, mz0)
        ctx.lineTo(mx, mz1)
        ctx.stroke()

        const [mx0] = worldToMap(-WORLD_HALF, 0)
        const [mx1] = worldToMap(WORLD_HALF, 0)
        const [, mz] = worldToMap(0, line)
        ctx.beginPath()
        ctx.moveTo(mx0, mz)
        ctx.lineTo(mx1, mz)
        ctx.stroke()
      }

      // ── SPBU marker ──
      const [sx, sz] = worldToMap(-7, 7)
      ctx.fillStyle = '#F6D982'
      ctx.beginPath()
      ctx.arc(sx, sz, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#E8B840'
      ctx.lineWidth = 1
      ctx.stroke()

      // ── Destination markers ──
      for (const dest of DESTINATIONS) {
        const mission = missions.find((m) => m.destinationId === dest.id)
        if (mission?.completed) continue

        const [dx, dz] = worldToMap(dest.position.x, dest.position.z)
        const color = DEST_COLORS[dest.id] ?? '#E88C87'
        const isActive = mission?.active && !mission?.completed

        // Outer ring for active
        if (isActive) {
          ctx.strokeStyle = color
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(dx, dz, 7, 0, Math.PI * 2)
          ctx.stroke()
        }

        // Fill
        ctx.fillStyle = color
        ctx.globalAlpha = isActive ? 1 : 0.5
        ctx.beginPath()
        ctx.arc(dx, dz, isActive ? 5 : 3.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // ── Active route line ──
      const activeMission = missions.find((m) => m.active && !m.completed)
      if (activeMission) {
        const dest = DESTINATIONS.find((d) => d.id === activeMission.destinationId)
        if (dest) {
          const car = carPositionRef.current
          const [cx, cz] = worldToMap(car.x, car.z)
          const [dx, dz] = worldToMap(dest.position.x, dest.position.z)

          ctx.strokeStyle = '#E88C87'
          ctx.lineWidth = 1
          ctx.setLineDash([3, 3])
          ctx.globalAlpha = 0.6
          ctx.beginPath()
          ctx.moveTo(cx, cz)
          ctx.lineTo(dx, dz)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      }

      // ── Player car ──
      const car = carPositionRef.current
      const [cx, cz] = worldToMap(car.x, car.z)

      // Car dot with direction indicator
      ctx.fillStyle = '#E88C87'
      ctx.beginPath()
      ctx.arc(cx, cz, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // ── Border ──
      ctx.strokeStyle = 'rgba(221,226,224,0.8)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(0, 0, MAP_SIZE, MAP_SIZE, 10)
      ctx.stroke()

      requestAnimationFrame(draw)
    }

    const raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [gameState, missions])

  if (gameState === 'MAIN_MENU') return null

  return (
    <div
      className="absolute bottom-24 right-4 pointer-events-none"
      style={{ zIndex: 30 }}
    >
      {/* Label */}
      <div
        className="text-center mb-1 text-xs font-black"
        style={{ color: '#7A9099', letterSpacing: '0.08em', fontSize: 9 }}
      >
        PETA KOTA
      </div>
      <canvas
        ref={canvasRef}
        width={MAP_SIZE}
        height={MAP_SIZE}
        style={{
          borderRadius: 10,
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          display: 'block',
        }}
      />
      {/* Legend */}
      <div
        className="mt-1 flex items-center justify-center gap-2 text-xs"
        style={{ fontSize: 8, color: '#7A9099', fontFamily: 'Nunito, sans-serif', fontWeight: 700 }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#E88C87', display: 'inline-block' }} />
          Kamu
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F6D982', display: 'inline-block' }} />
          SPBU
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#85B8D1', display: 'inline-block' }} />
          Tujuan
        </span>
      </div>
    </div>
  )
}
