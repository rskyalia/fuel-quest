// Available character models from public/character/
// This file documents available character GLB models for future character selection feature

export interface CharacterOption {
  id: string
  name: string
  glbPath: string
  category: 'male' | 'female' | 'special'
}

export const AVAILABLE_CHARACTERS: CharacterOption[] = [
  // Male characters
  { id: 'male-a', name: 'Pria A', glbPath: '/character/character-male-a.glb', category: 'male' },
  { id: 'male-b', name: 'Pria B', glbPath: '/character/character-male-b.glb', category: 'male' },
  { id: 'male-c', name: 'Pria C', glbPath: '/character/character-male-c.glb', category: 'male' },
  { id: 'male-d', name: 'Pria D', glbPath: '/character/character-male-d.glb', category: 'male' },
  { id: 'male-e', name: 'Pria E', glbPath: '/character/character-male-e.glb', category: 'male' },
  { id: 'male-f', name: 'Pria F', glbPath: '/character/character-male-f.glb', category: 'male' },
  { id: 'male-g', name: 'Pria G', glbPath: '/character/character-male-g.glb', category: 'male' },

  // Female characters
  { id: 'female-a', name: 'Wanita A', glbPath: '/character/character-female-a.glb', category: 'female' },
  { id: 'female-b', name: 'Wanita B', glbPath: '/character/character-female-b.glb', category: 'female' },
  { id: 'female-c', name: 'Wanita C', glbPath: '/character/character-female-c.glb', category: 'female' },
  { id: 'female-d', name: 'Wanita D', glbPath: '/character/character-female-d.glb', category: 'female' },
  { id: 'female-e', name: 'Wanita E', glbPath: '/character/character-female-e.glb', category: 'female' },
  { id: 'female-f', name: 'Wanita F', glbPath: '/character/character-female-f.glb', category: 'female' },

  // Special characters
  { id: 'worker', name: 'Pekerja', glbPath: '/character/character-worker.glb', category: 'special' },
  { id: 'knight', name: 'Ksatria', glbPath: '/character/character-knight.glb', category: 'special' },
  { id: 'soldier', name: 'Tentara', glbPath: '/character/character-soldier.glb', category: 'special' },
  { id: 'robot', name: 'Robot', glbPath: '/character/character-robot.glb', category: 'special' },
  { id: 'alien', name: 'Alien', glbPath: '/character/character-alien.glb', category: 'special' },
  { id: 'zombie', name: 'Zombie', glbPath: '/character/character-zombie.glb', category: 'special' },
  { id: 'raider', name: 'Raider', glbPath: '/character/character-raider.glb', category: 'special' },
]

export const DEFAULT_CHARACTER = 'male-a'

// TODO: Integration steps for character selection feature:
// 1. Add `selectedCharacter: string` to GameSettings in types/index.ts
// 2. Add character picker UI in MainMenu settings screen
// 3. Load selected character GLB in PlayerCar.tsx using useGLTF from @react-three/drei
// 4. Position character model inside car mesh (scale + offset as needed)
// 5. Persist selection in localStorage via gameStore settings
