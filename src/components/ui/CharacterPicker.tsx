import React, { Suspense, useState, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { X, User, Users } from 'lucide-react'
import { sfx } from '../../systems/audio'
import { useGameStore } from '../../store/gameStore'
import { AVAILABLE_CHARACTERS, type CharacterOption } from '../../data/characters'

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.92)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(221,226,224,0.65)',
}

interface CharacterPickerProps {
  onClose: () => void
}

function CharacterPreview({ glbPath }: { glbPath: string }) {
  const { scene } = useGLTF(glbPath)
  const cloned = useMemo(() => {
    const c = scene.clone(true)
    c.traverse((node) => {
      const obj = node as THREE.Object3D & { animations?: THREE.AnimationClip[] }
      if (obj.animations) {
        obj.animations.length = 0
      }
    })
    return c
  }, [scene])

  return (
    <primitive
      object={cloned}
      scale={1.8}
      position={[0, -0.9, 0]}
      rotation={[0, Math.PI * 0.25, 0]}
    />
  )
}

export default function CharacterPicker({ onClose }: CharacterPickerProps) {
  const selectedCharacter = useGameStore((s) => s.settings.selectedCharacter)
  const updateSettings = useGameStore((s) => s.updateSettings)
  const [previewCharacter, setPreviewCharacter] = useState<string>(selectedCharacter)

  const handleSelect = (characterId: string) => {
    sfx.click()
    setPreviewCharacter(characterId)
    updateSettings({ selectedCharacter: characterId })
  }

  const previewChar = AVAILABLE_CHARACTERS.find((c) => c.id === previewCharacter) ?? AVAILABLE_CHARACTERS[0]

  const maleChars = AVAILABLE_CHARACTERS.filter((c) => c.category === 'male')
  const femaleChars = AVAILABLE_CHARACTERS.filter((c) => c.category === 'female')
  const specialChars = AVAILABLE_CHARACTERS.filter((c) => c.category === 'special')

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        background: 'rgba(214,232,242,0.85)',
        backdropFilter: 'blur(10px)',
        padding: '16px',
      }}
    >
      <div
        style={{
          ...glass,
          borderRadius: 24,
          maxWidth: 920,
          width: '100%',
          maxHeight: 'calc(100vh - 32px)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        className="animate-scaleIn"
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid rgba(221,226,224,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #E88C87, #CF6B66)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={20} color="#fff" strokeWidth={2} />
            </div>
            <h2
              style={{
                fontFamily: 'Nunito, sans-serif',
                fontWeight: 900,
                fontSize: 20,
                color: '#48545A',
              }}
            >
              Pilih Karakter
            </h2>
          </div>
          <button
            onClick={() => {
              sfx.click()
              onClose()
            }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: 'rgba(248,249,248,0.9)',
              border: '1px solid rgba(221,226,224,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} color="#7A9099" strokeWidth={2.5} />
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Preview panel */}
          <div
            style={{
              width: '40%',
              borderRight: '1px solid rgba(221,226,224,0.5)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              background: 'rgba(248,249,248,0.5)',
            }}
          >
            <div
              style={{
                width: '100%',
                height: 320,
                borderRadius: 20,
                background: 'linear-gradient(180deg, rgba(214,232,242,0.4), rgba(248,249,248,0.6))',
                border: '1px solid rgba(221,226,224,0.6)',
                overflow: 'hidden',
              }}
            >
              <Canvas camera={{ position: [0, 0.5, 2.5], fov: 50 }}>
                <ambientLight intensity={0.6} />
                <directionalLight position={[5, 5, 5]} intensity={0.8} />
                <directionalLight position={[-5, 3, -5]} intensity={0.3} />
                <Suspense fallback={null}>
                  <CharacterPreview glbPath={previewChar.glbPath} />
                </Suspense>
                <OrbitControls
                  enableZoom={false}
                  enablePan={false}
                  minPolarAngle={Math.PI / 3}
                  maxPolarAngle={Math.PI / 2}
                />
              </Canvas>
            </div>
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <p
                style={{
                  fontFamily: 'Nunito, sans-serif',
                  fontWeight: 900,
                  fontSize: 18,
                  color: '#48545A',
                }}
              >
                {previewChar.name}
              </p>
              <p
                style={{
                  fontFamily: 'Nunito, sans-serif',
                  fontSize: 12,
                  color: '#7A9099',
                  marginTop: 2,
                }}
              >
                Putar dengan mouse untuk melihat detail
              </p>
            </div>
          </div>

          {/* Selection grid */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
            {/* Male */}
            <CategorySection
              title="Pria"
              icon={<User size={14} color="#85B8D1" strokeWidth={2.5} />}
              characters={maleChars}
              selectedId={selectedCharacter}
              onSelect={handleSelect}
            />

            {/* Female */}
            <CategorySection
              title="Wanita"
              icon={<User size={14} color="#E88C87" strokeWidth={2.5} />}
              characters={femaleChars}
              selectedId={selectedCharacter}
              onSelect={handleSelect}
            />

            {/* Special */}
            <CategorySection
              title="Spesial"
              icon={<Users size={14} color="#A8CDBB" strokeWidth={2.5} />}
              characters={specialChars}
              selectedId={selectedCharacter}
              onSelect={handleSelect}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

interface CategorySectionProps {
  title: string
  icon: React.ReactNode
  characters: CharacterOption[]
  selectedId: string
  onSelect: (id: string) => void
}

function CategorySection({ title, icon, characters, selectedId, onSelect }: CategorySectionProps) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        {icon}
        <h3
          style={{
            fontFamily: 'Nunito, sans-serif',
            fontWeight: 800,
            fontSize: 13,
            color: '#48545A',
          }}
        >
          {title}
        </h3>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
          gap: 10,
        }}
      >
        {characters.map((char) => (
          <CharacterCard
            key={char.id}
            character={char}
            isSelected={char.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  )
}

interface CharacterCardProps {
  character: CharacterOption
  isSelected: boolean
  onSelect: (id: string) => void
}

function CharacterCard({ character, isSelected, onSelect }: CharacterCardProps) {
  return (
    <button
      onClick={() => onSelect(character.id)}
      style={{
        padding: 10,
        borderRadius: 14,
        background: isSelected ? 'linear-gradient(135deg, #A8CDBB, #7BB89E)' : 'rgba(248,249,248,0.9)',
        border: isSelected ? '2px solid #7BB89E' : '1px solid rgba(221,226,224,0.7)',
        cursor: 'pointer',
        textAlign: 'center',
        transition: 'all 0.2s ease',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
      }}
      onMouseEnter={(e) => {
        if (!isSelected) {
          e.currentTarget.style.background = 'rgba(168,205,187,0.15)'
          e.currentTarget.style.borderColor = '#A8CDBB'
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          e.currentTarget.style.background = 'rgba(248,249,248,0.9)'
          e.currentTarget.style.borderColor = 'rgba(221,226,224,0.7)'
        }
      }}
    >
      {/* Mini 3D preview canvas */}
      <div
        style={{
          width: 60,
          height: 60,
          borderRadius: 12,
          background: isSelected ? 'rgba(255,255,255,0.3)' : 'rgba(221,226,224,0.3)',
          overflow: 'hidden',
        }}
      >
        <Canvas camera={{ position: [0, 0.4, 1.8], fov: 45 }}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[2, 3, 2]} intensity={0.6} />
          <Suspense fallback={null}>
            <CharacterPreview glbPath={character.glbPath} />
          </Suspense>
        </Canvas>
      </div>
      <span
        style={{
          fontFamily: 'Nunito, sans-serif',
          fontWeight: 800,
          fontSize: 11,
          color: isSelected ? '#fff' : '#48545A',
        }}
      >
        {character.name}
      </span>
    </button>
  )
}
