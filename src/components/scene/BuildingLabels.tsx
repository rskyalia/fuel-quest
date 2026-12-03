import React, { useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  School, Library, FlaskConical, Hospital, Landmark,
  Fuel, ShoppingBag, Trees, Trophy, Shield, Mail,
} from 'lucide-react'
import type { FC, SVGProps } from 'react'
import { BUILDING_LABELS } from '../../data/missions'
import { useGameStore } from '../../store/gameStore'

type LIcon = FC<{ size?: number; color?: string; strokeWidth?: number } & SVGProps<SVGSVGElement>>

const ICON_MAP: Record<string, LIcon> = {
  school:          School as LIcon,
  library:         Library as LIcon,
  'flask-conical': FlaskConical as LIcon,
  hospital:        Hospital as LIcon,
  landmark:        Landmark as LIcon,
  fuel:            Fuel as LIcon,
  'shopping-bag':  ShoppingBag as LIcon,
  trees:           Trees as LIcon,
  trophy:          Trophy as LIcon,
  shield:          Shield as LIcon,
  mail:            Mail as LIcon,
}

interface LabelProps {
  id: string
  name: string
  subtitle?: string
  position: THREE.Vector3
  iconKey: string
  color: string
  isDestination: boolean
  isActive: boolean
  isCompleted: boolean
}

function BuildingLabel({ id, name, subtitle, position, iconKey, color, isDestination, isActive, isCompleted }: LabelProps) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!groupRef.current || !isActive) return
    groupRef.current.position.y = position.y + Math.sin(clock.getElapsedTime() * 2) * 0.15
  })

  const Icon = (ICON_MAP[iconKey] ?? School) as LIcon

  // Completed destinations don't need a label
  if (isCompleted) return null

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      <Html
        center
        distanceFactor={18}
        occlude={false}
        style={{ pointerEvents: 'none' }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            userSelect: 'none',
            fontFamily: 'Nunito, sans-serif',
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              background: isActive
                ? `rgba(255,255,255,0.97)`
                : 'rgba(255,255,255,0.88)',
              border: `1.5px solid ${isActive ? color : 'rgba(221,226,224,0.6)'}`,
              borderRadius: 10,
              padding: '4px 8px',
              boxShadow: isActive
                ? `0 4px 16px rgba(0,0,0,0.14), 0 0 0 3px ${color}22`
                : '0 2px 8px rgba(0,0,0,0.10)',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
              transition: 'transform 0.3s ease',
            }}
          >
            <Icon
              size={12}
              color={color}
              strokeWidth={2.5}
              style={{ flexShrink: 0 }}
            />
            <div>
              <p style={{
                fontSize: 10,
                fontWeight: 900,
                color: '#48545A',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
              }}>
                {name}
              </p>
              {subtitle && (
                <p style={{
                  fontSize: 8,
                  fontWeight: 600,
                  color: '#7A9099',
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}>
                  {subtitle}
                </p>
              )}
            </div>
            {/* Active indicator dot */}
            {isActive && (
              <div style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: color,
                flexShrink: 0,
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            )}
          </div>

          {/* Stem line */}
          <div style={{
            width: 1.5,
            height: isActive ? 14 : 10,
            background: isActive ? color : 'rgba(154,171,175,0.5)',
            borderRadius: 2,
          }} />

          {/* Base dot */}
          <div style={{
            width: isActive ? 7 : 5,
            height: isActive ? 7 : 5,
            borderRadius: '50%',
            background: isActive ? color : 'rgba(154,171,175,0.5)',
          }} />
        </div>
      </Html>
    </group>
  )
}

export default function BuildingLabels() {
  const missions = useGameStore((s) => s.missions)
  const gameState = useGameStore((s) => s.gameState)

  if (gameState === 'MAIN_MENU') return null

  return (
    <group>
      {BUILDING_LABELS.map((label) => {
        const mission = missions.find((m) => m.destinationId === label.id.replace('-label', ''))
        const isDestination = !!mission
        const isActive = mission?.active && !mission?.completed ? true : false
        const isCompleted = mission?.completed ?? false

        return (
          <BuildingLabel
            key={label.id}
            {...label}
            isDestination={isDestination}
            isActive={isActive}
            isCompleted={isCompleted}
          />
        )
      })}
    </group>
  )
}
