import { Suspense, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { useGLTF, View } from '@react-three/drei'
import { AnimationMixer } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Check, Rotate3D, User } from 'lucide-react'
import { sfx } from '../../systems/audio'
import { useGameStore } from '../../store/gameStore'
import { AVAILABLE_CHARACTERS } from '../../data/characters'
import MenuPanel, { Segments } from './MenuPanel'

function Figure({ path, angle = 0.18 }: { path: string; angle?: number }) {
  const { scene, animations } = useGLTF(path)
  const body = useMemo(() => {
    const model = clone(scene)
    const idle = animations.find(clip => clip.name === 'idle')
    if (idle) {
      const mixer = new AnimationMixer(model)
      mixer.clipAction(idle).play()
      mixer.update(0.15)
    }
    return model
  }, [scene, animations])

  return (
    <>
      <hemisphereLight intensity={1.7} groundColor="#cbdbef" />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <primitive object={body} scale={1.42} position={[0, -0.55, 0]} rotation={[0, angle, 0]} />
    </>
  )
}

export default function CharacterPicker({ onClose }: { onClose: () => void }) {
  const id = useGameStore(s => s.settings.selectedCharacter)
  const update = useGameStore(s => s.updateSettings)
  const current = AVAILABLE_CHARACTERS.find(c => c.id === id) ?? AVAILABLE_CHARACTERS[0]
  const [category, setCategory] = useState(current.category)
  const [angle, setAngle] = useState(0.3)
  const drag = useRef(0)

  return (
    <MenuPanel title="Pilih Karakter" icon={User} onClose={onClose} subtitle="Ketuk karakter untuk memilih pengemudi. Pilihan langsung tersimpan.">
      <div className="drivers">
        <div className="driver-preview">
          <div className="driver-stage" role="slider" aria-label="Putar karakter" tabIndex={0}
            aria-valuemin={0} aria-valuemax={359} aria-valuenow={(Math.round(angle * 180 / Math.PI) % 360 + 360) % 360}
            onKeyDown={e => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') setAngle(a => a + (e.key === 'ArrowLeft' ? -0.3 : 0.3))
            }}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = e.clientX }}
            onPointerMove={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
              const delta = e.clientX - drag.current
              drag.current = e.clientX
              setAngle(a => a + delta * 0.02)
            }}>
            <View className="driver-view"><Suspense fallback={null}><Figure path={current.glbPath} angle={angle} /></Suspense></View>
          </div>
          <div><strong>{current.name}</strong><p><Rotate3D size={16} /> Geser untuk memutar</p></div>
        </div>
        <div className="driver-options">
          <Segments label="Kategori karakter" value={category} onChange={setCategory}
            options={[['male','Pria'], ['female','Wanita'], ['special','Spesial']]} />
          <div className="driver-grid">
            {AVAILABLE_CHARACTERS.filter(c => c.category === category).map(c => (
              <button key={c.id} aria-pressed={id === c.id} onClick={() => {
                sfx.click()
                setAngle(0.3)
                update({ selectedCharacter: c.id })
              }}>
                <View as="span" className="driver-view">
                  <Suspense fallback={null}><Figure path={c.glbPath} /></Suspense>
                </View>
                {c.name}
                {c.id === id && <Check size={18} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>
        {/* The preview and all visible tiles share one WebGL context. */}
        <div className="driver-canvas" aria-hidden="true">
          {/* View culls against viewport coordinates, including the dialog's top offset. */}
          <Canvas style={{ width: '100vw', height: 'max(100dvh, 100%)' }} camera={{ position: [0, 0, 2.5], fov: 32 }} dpr={[1, 1.5]}><View.Port /></Canvas>
        </div>
      </div>
    </MenuPanel>
  )
}
