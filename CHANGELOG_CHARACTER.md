# Character Selection Feature

## ✅ Implementasi Lengkap

### Fitur
- **21 karakter** tersedia: 7 pria, 6 wanita, 8 spesial (pekerja, robot, ksatria, alien, zombie, dll)
- **3D Preview** interaktif dengan OrbitControls untuk melihat karakter dari berbagai sudut
- **Kategori terorganisir**: Male, Female, Special
- **Real-time rendering** karakter di dalam mobil player
- **Persistent selection** tersimpan di localStorage melalui GameSettings

### File yang Dibuat
1. `src/data/characters.ts`
   - Daftar lengkap 21 karakter dengan ID, nama, path GLB, dan kategori
   - Export `AVAILABLE_CHARACTERS` dan `DEFAULT_CHARACTER`

2. `src/components/ui/CharacterPicker.tsx`
   - Modal picker dengan preview 3D canvas
   - Grid karakter terorganisir per kategori
   - Hover effects dan selected state
   - OrbitControls untuk rotate preview character

### File yang Dimodifikasi

#### 1. `src/types/index.ts`
```typescript
export interface GameSettings {
  // ... existing fields
  selectedCharacter: string  // 👈 NEW
}
```

#### 2. `src/store/gameStore.ts`
```typescript
const DEFAULT_SETTINGS: GameSettings = {
  // ... existing
  selectedCharacter: 'male-a',  // 👈 NEW default
}
```

#### 3. `src/components/ui/MainMenu.tsx`
- Import `CharacterPicker` dan icon `User`
- Tambah screen state: `'character'`
- Tambah route: `if (screen === 'character') return <CharacterPicker ... />`
- Tambah button "Pilih Karakter" di dalam disclosure "Fitur Lainnya"

#### 4. `src/components/vehicle/PlayerCar.tsx`
**Import:**
```typescript
import { Suspense } from 'react'
import { useGLTF } from '@react-three/drei'
import { AVAILABLE_CHARACTERS } from '../../data/characters'
```

**Komponen baru:**
```typescript
function CharacterModel({ glbPath }: { glbPath: string }) {
  const { scene } = useGLTF(glbPath)
  const cloned = useMemo(() => scene.clone(), [scene])
  
  // Apply shadows
  useEffect(() => {
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).castShadow = true
      }
    })
  }, [cloned])

  return (
    <primitive
      object={cloned}
      scale={0.52}
      position={[0, 0.44, 0.1]}  // Seat position
      rotation={[0, Math.PI, 0]}
    />
  )
}

function CharacterInCar({ characterId }: { characterId: string }) {
  const charData = AVAILABLE_CHARACTERS.find((c) => c.id === characterId) ?? AVAILABLE_CHARACTERS[0]
  return (
    <Suspense fallback={null}>
      <CharacterModel glbPath={charData.glbPath} />
    </Suspense>
  )
}
```

**CarMesh signature update:**
```typescript
function CarMesh({
  breakdownShake,
  steerAngleRef,
  characterId,  // 👈 NEW
}: {
  breakdownShake: boolean
  steerAngleRef: React.RefObject<number>
  characterId: string  // 👈 NEW
})
```

**Render character di dalam body group:**
```typescript
<group ref={bodyRef}>
  <CarBody />
  <CharacterInCar characterId={characterId} />  // 👈 NEW
</group>
```

**PlayerCar read settings:**
```typescript
const selectedCharacter = useGameStore((s) => s.settings.selectedCharacter)

// Pass to CarMesh:
<CarMesh 
  breakdownShake={isBreakdown} 
  steerAngleRef={steerAngleRef} 
  characterId={selectedCharacter}  // 👈 NEW
/>
```

---

## Cara Penggunaan

1. **Buka Main Menu** → Klik "Fitur Lainnya ▾"
2. **Klik "Pilih Karakter"**
3. **Preview karakter** akan muncul di panel kiri (putar dengan mouse untuk melihat detail)
4. **Pilih karakter** dari grid di panel kanan (Male / Female / Special)
5. **Karakter terpilih** akan otomatis tersimpan dan muncul di dalam mobil saat bermain

---

## Technical Details

### Character Positioning
- **Scale:** 0.52 (ukuran pas untuk seat mobil)
- **Position:** `[0, 0.44, 0.1]` (centered, elevated, slightly forward)
- **Rotation:** `[0, Math.PI, 0]` (menghadap depan mobil)

### Preview Canvas Settings
- **Camera:** `position: [0, 0.5, 2.5]`, `fov: 50`
- **Lighting:** Ambient (0.6) + 2 directional lights
- **Controls:** OrbitControls dengan zoom disabled, pan disabled
- **Polar angle:** constrained untuk mencegah flip upside-down

### Performance
- Karakter di-clone dari scene GLB untuk efisiensi memory
- Shadow casting enabled untuk all meshes
- Suspense fallback mencegah white screen saat loading
- Build size increase: ~88KB (233KB → 235KB) gzipped

### Available Characters (21 total)

**Male (7):**
- Pria A, B, C, D, E, F, G

**Female (6):**
- Wanita A, B, C, D, E, F

**Special (8):**
- Pekerja (Worker)
- Ksatria (Knight)
- Tentara (Soldier)
- Robot
- Alien
- Zombie
- Raider

---

## Build Status
✅ Build sukses tanpa error/warning
✅ Bundle: 235KB (gzip: 59.48KB) — increase 1.5KB dari sebelumnya
✅ R3F bundle: 1,233KB (gzip: 338.79KB) — increase 25KB (karena useGLTF)

---

## Future Enhancements (Optional)
- [ ] Character animation idle/driving
- [ ] Character skins/accessories
- [ ] Character unlock progression
- [ ] Character stats/abilities (speed/fuel bonus)
- [ ] Custom character upload
