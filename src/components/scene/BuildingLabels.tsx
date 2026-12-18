import React, { useRef, useState } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  School, Library, FlaskConical, Hospital, Landmark,
  Fuel, ShoppingBag, Trees, Trophy, Shield, Mail,
} from 'lucide-react'
import type { FC, SVGProps } from 'react'
import { BUILDING_LABELS, missionForDestination } from '../../data/missions'
import { useGameStore } from '../../store/gameStore'
import { carPositionRef } from '../../systems/vehicleState'

type LIcon = FC<{ size?: number; color?: string; strokeWidth?: number } & SVGProps<SVGSVGElement>>

const ICON_MAP: Record<string, LIcon> = {
  school: School as LIcon,
  library: Library as LIcon,
  'flask-conical': FlaskConical as LIcon,
  hospital: Hospital as LIcon,
  landmark: Landmark as LIcon,
  fuel: Fuel as LIcon,
  'shopping-bag': ShoppingBag as LIcon,
  trees: Trees as LIcon,
  trophy: Trophy as LIcon,
  shield: Shield as LIcon,
  mail: Mail as LIcon,
}

interface LabelProps {
  name: string
  subtitle?: string
  position: THREE.Vector3
  iconKey: string
  color: string
  isActive: boolean
  isCompleted: boolean
}

const MAX_LABEL_DIST = 48

function BuildingLabel({ name, subtitle, position, iconKey, color, isActive, isCompleted }: LabelProps) {
  const groupRef = useRef<THREE.Group>(null)
  const [visible, setVisible] = useState(isActive)
  const checkAcc = useRef(0)

  useFrame(({ clock }, delta) => {
    if (groupRef.current && isActive) {
      groupRef.current.position.y = position.y + Math.sin(clock.getElapsedTime() * 2) * 0.15
    }
    checkAcc.current += delta
    if (checkAcc.current >= 0.35) {
      checkAcc.current = 0
      const d = carPositionRef.current.distanceTo(position)
      const shouldShow = d < 30 && d > 14
      if (shouldShow !== visible) setVisible(shouldShow)
    }
  })

  const Icon = (ICON_MAP[iconKey] ?? School) as LIcon
  if (isActive || isCompleted || !visible) return null

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      <Html center distanceFactor={14} zIndexRange={[20, 0]} occlude={false} style={{ pointerEvents: 'none' }}>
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              background: isActive ? 'rgba(255,255,255,0.97)' : 'rgba(255,255,255,0.88)',
              border: `1.5px solid ${isActive ? color : 'rgba(221,226,224,0.6)'}`,
              borderRadius: 10,
              padding: '4px 8px',
              boxShadow: isActive
                ? `0 4px 16px rgba(0,0,0,0.14), 0 0 0 3px ${color}22`
                : '0 2px 8px rgba(0,0,0,0.10)',
              transform: isActive ? 'scale(1.08)' : 'scale(1)',
            }}
          >
            <Icon size={12} color={color} strokeWidth={2.5} style={{ flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: 10, fontWeight: 900, color: '#48545A', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                {name}
              </p>
              {subtitle && (
                <p style={{ fontSize: 8, fontWeight: 600, color: '#7A9099', lineHeight: 1, whiteSpace: 'nowrap' }}>
                  {subtitle}
                </p>
              )}
            </div>
            {isActive && (
              <div
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: color,
                  flexShrink: 0,
                }}
              />
            )}
          </div>

          <div
            style={{
              width: 1.5,
              height: isActive ? 14 : 10,
              background: isActive ? color : 'rgba(154,171,175,0.5)',
              borderRadius: 2,
            }}
          />
          <div
            style={{
              width: isActive ? 7 : 5,
              height: isActive ? 7 : 5,
              borderRadius: '50%',
              background: isActive ? color : 'rgba(154,171,175,0.5)',
            }}
          />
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
        const mission = missionForDestination(missions, label.id.replace('-label', ''))
        const isActive = Boolean(mission?.active && !mission?.completed)
        const isCompleted = mission?.completed ?? false

        return (
          <BuildingLabel
            key={label.id}
            name={label.name}
            subtitle={label.subtitle}
            position={label.position}
            iconKey={label.iconKey}
            color={label.color}
            isActive={isActive}
            isCompleted={isCompleted}
          />
        )
      })}
    </group>
  )
}
