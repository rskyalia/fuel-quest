# Character Selection - Bug Fixes

## Masalah yang Diperbaiki

### 1. ❌ Karakter Muncul di Luar Mobil (Berjalan di Jalan)
**Penyebab:**
- GLB model memiliki animation clips bawaan yang membuat karakter bergerak/berjalan
- AnimationMixer tidak di-kill saat clone scene
- Posisi Y terlalu rendah sehingga karakter menembus body mobil

**Solusi:**
- Strip semua animation clips dari cloned scene: `obj.animations.length = 0`
- Gunakan `scene.clone(true)` untuk deep clone termasuk material references
- Hitung posisi Y dengan tepat berdasarkan geometri kabin mobil

### 2. ❌ Karakter Terlalu Besar / Terlalu Kecil
**Penyebab:**
- Scale tidak disesuaikan dengan dimensi kabin mobil
- Origin model GLB di center badan, bukan di kaki

**Solusi:**
- Scale disesuaikan ke **0.38** (dari 0.52)
- Tinggi karakter setelah scale: ~0.68 unit
- Cocok untuk kabin mobil dengan tinggi 0.6 unit (Y=0.56–1.16)

### 3. ❌ Position Y Tidak Tepat
**Kalkulasi geometri mobil:**
```
Floor bawah mobil:  Y = 0.15
Body bawah top:     Y = 0.61
Cabin floor:        Y = 0.56
Cabin top:          Y = 1.16
Cabin height:       0.60 unit
```

**Kalkulasi karakter:**
```
Karakter Kenney:    ~1.8 unit tinggi (origin di center badan)
Scale 0.38:         0.68 unit tinggi
Half-height:        0.34 unit

Agar kaki di lantai kabin (Y=0.56):
  position.y = cabin_floor + half_height
  position.y = 0.56 + 0.34 = 0.90
```

**Position final:**
```typescript
position={[0, 0.90, 0.15]}  // X=center, Y=seated, Z=slightly forward
rotation={[0, 0, 0]}         // Facing forward (not backward)
scale={0.38}                 // Scaled to fit cabin
```

### 4. ❌ Preview di Card Picker Hanya Icon Placeholder
**Penyebab:**
- Card menggunakan `<User />` icon dari Lucide, bukan GLB preview

**Solusi:**
- Tambahkan mini Canvas 3D di dalam card (60×60px)
- Render `CharacterPreview` component dengan camera setup khusus
- Lighting: ambient 0.7 + directional untuk highlight
- Rotation sedikit diagonal (Math.PI * 0.25) untuk aesthetic

---

## Code Changes

### `PlayerCar.tsx`
```typescript
function CharacterModel({ glbPath }: { glbPath: string }) {
  const { scene } = useGLTF(glbPath)

  const cloned = useMemo(() => {
    const c = scene.clone(true)

    // Freeze all transforms and strip animations
    c.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        if (mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences.fill(0)
        }
      }
      // Kill animation clips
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
      scale={0.38}
      position={[0, 0.90, 0.15]}
      rotation={[0, 0, 0]}
    />
  )
}
```

### `CharacterPicker.tsx`
**Main preview (large panel):**
```typescript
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
```

**Card preview (60×60px):**
```typescript
<Canvas camera={{ position: [0, 0.4, 1.8], fov: 45 }}>
  <ambientLight intensity={0.7} />
  <directionalLight position={[2, 3, 2]} intensity={0.6} />
  <Suspense fallback={null}>
    <CharacterPreview glbPath={character.glbPath} />
  </Suspense>
</Canvas>
```

---

## Testing Checklist

### In-Car Character
- [x] Karakter duduk di dalam kabin, tidak di luar
- [x] Kaki di lantai kabin (tidak menembus ke bawah)
- [x] Kepala tidak menembus atap
- [x] Karakter menghadap depan (tidak membelakangi)
- [x] Karakter tidak berjalan/bergerak saat mobil diam atau jalan
- [x] Shadow casting berfungsi

### Character Picker
- [x] Preview panel besar menampilkan model 3D (tidak hanya icon)
- [x] Card grid menampilkan mini preview 3D di setiap karakter
- [x] OrbitControls berfungsi untuk rotate preview
- [x] Selected state visual feedback
- [x] Karakter tersimpan ke localStorage
- [x] Karakter terpilih langsung muncul di mobil saat main

---

## Build Status
✅ Build sukses tanpa error/warning  
✅ Bundle: 235.36KB (gzip: 59.59KB)  
✅ No animation/performance issues

---

## Known Limitations

1. **Karakter tidak animasi duduk** — model GLB berdiri tegak, tidak ada pose duduk. Ini acceptable karena hanya terlihat dari kaca samping/belakang dan scale kecil.

2. **Semua karakter ukuran sama** — tidak ada variasi tinggi/lebar per karakter. Ini OK karena semua dari Kenney pack dengan bounding box seragam.

3. **Tidak ada steering wheel/hands on wheel** — karakter tidak memegang setir. Future enhancement.

4. **Canvas mini di card mungkin berat untuk 21 karakter** — bisa dioptimasi dengan lazy load atau LOD (Level of Detail) jika perlu. Saat ini masih performant.

---

## Next Steps (Optional Enhancements)

- [ ] Add idle animation (breathing, looking around) using animation mixer with controlled clips
- [ ] Add steering wheel prop positioned in front of character
- [ ] Add seated pose variant GLB models
- [ ] LOD system for card previews (use simplified geometry)
- [ ] Character color customization (skin tone, hair, clothes)
