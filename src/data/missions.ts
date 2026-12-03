import * as THREE from 'three'
import type { Destination, Mission, Achievement } from '../types'

// ─── Destinations — spread across the expanded 7×7 city ─────────────────────
// Block centers are at ±7, ±21, ±35 from each road line
export const DESTINATIONS: Destination[] = [
  {
    id: 'school',
    name: 'Sekolah Dasar',
    description: 'Antarkan buku pelajaran ke SD EDUCITY!',
    position: new THREE.Vector3(-21, 0, -21),   // NW inner block
    xpReward: 50,
    coinReward: 20,
    unlockOrder: 0,
  },
  {
    id: 'library',
    name: 'Perpustakaan Kota',
    description: 'Ambil buku baru di Perpustakaan EDUCITY!',
    position: new THREE.Vector3(21, 0, -21),    // NE inner block
    xpReward: 60,
    coinReward: 25,
    unlockOrder: 1,
  },
  {
    id: 'science',
    name: 'Pusat Sains',
    description: 'Ikuti demonstrasi sains keren di Pusat Sains!',
    position: new THREE.Vector3(21, 0, 21),     // SE inner block
    xpReward: 80,
    coinReward: 30,
    unlockOrder: 2,
  },
  {
    id: 'hospital',
    name: 'Rumah Sakit',
    description: 'Antarkan obat-obatan ke Rumah Sakit EDUCITY!',
    position: new THREE.Vector3(-35, 0, -35),   // NW outer block
    xpReward: 70,
    coinReward: 28,
    unlockOrder: 3,
  },
  {
    id: 'museum',
    name: 'Museum Sejarah',
    description: 'Kunjungi Museum Sejarah EDUCITY yang megah!',
    position: new THREE.Vector3(35, 0, -35),    // NE outer block
    xpReward: 90,
    coinReward: 35,
    unlockOrder: 4,
  },
]

export const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'mission-1',
    destinationId: 'school',
    title: 'Misi 1: Ke Sekolah Dasar',
    description: 'Antarkan buku ke Sekolah Dasar. Jangan lupa isi bensin!',
    completed: false,
    active: true,
  },
  {
    id: 'mission-2',
    destinationId: 'library',
    title: 'Misi 2: Ke Perpustakaan',
    description: 'Ambil buku baru di Perpustakaan Kota EDUCITY.',
    completed: false,
    active: false,
  },
  {
    id: 'mission-3',
    destinationId: 'science',
    title: 'Misi 3: Ke Pusat Sains',
    description: 'Ikuti demonstrasi sains di Pusat Sains EDUCITY.',
    completed: false,
    active: false,
  },
  {
    id: 'mission-4',
    destinationId: 'hospital',
    title: 'Misi 4: Ke Rumah Sakit',
    description: 'Antarkan obat-obatan ke Rumah Sakit EDUCITY!',
    completed: false,
    active: false,
  },
  {
    id: 'mission-5',
    destinationId: 'museum',
    title: 'Misi 5: Ke Museum Sejarah',
    description: 'Kunjungi Museum Sejarah megah di ujung kota!',
    completed: false,
    active: false,
  },
]

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-journey',
    name: 'Perjalanan Pertama',
    description: 'Selesaikan misi pertama.',
    icon: 'car',
    unlocked: false,
  },
  {
    id: 'smart-driver',
    name: 'Pengemudi Pintar',
    description: 'Jawab 3 soal benar berturut-turut.',
    icon: 'brain',
    unlocked: false,
  },
  {
    id: 'fuel-master',
    name: 'Master Bensin',
    description: 'Isi bensin sebanyak 5 kali.',
    icon: 'fuel',
    unlocked: false,
  },
  {
    id: 'city-explorer',
    name: 'Penjelajah Kota',
    description: 'Selesaikan semua misi.',
    icon: 'map',
    unlocked: false,
  },
  {
    id: 'long-distance',
    name: 'Penjelajah Jauh',
    description: 'Capai destinasi di ujung kota.',
    icon: 'navigation',
    unlocked: false,
  },
]

// ─── Point-of-interest labels shown above buildings ──────────────────────────
export interface BuildingLabel {
  id: string
  name: string
  subtitle?: string
  position: THREE.Vector3  // top of building
  iconKey: string          // lucide icon name
  color: string
}

export const BUILDING_LABELS: BuildingLabel[] = [
  // Destinations (always labeled)
  { id: 'school-label',   name: 'SD EDUCITY',         subtitle: 'Sekolah Dasar',     position: new THREE.Vector3(-21, 7, -21), iconKey: 'school',       color: '#E88C87' },
  { id: 'library-label',  name: 'Perpustakaan',        subtitle: 'Kota EDUCITY',      position: new THREE.Vector3(21, 8, -21),  iconKey: 'library',      color: '#85B8D1' },
  { id: 'science-label',  name: 'Pusat Sains',         subtitle: 'EDUCITY Science',   position: new THREE.Vector3(21, 7.5, 21), iconKey: 'flask-conical',color: '#A8CDBB' },
  { id: 'hospital-label', name: 'Rumah Sakit',         subtitle: 'EDUCITY Hospital',  position: new THREE.Vector3(-35, 8, -35), iconKey: 'hospital',     color: '#E88C87' },
  { id: 'museum-label',   name: 'Museum Sejarah',      subtitle: 'EDUCITY Museum',    position: new THREE.Vector3(35, 8, -35),  iconKey: 'landmark',     color: '#F6D982' },
  // SPBU
  { id: 'spbu-label',     name: 'SPBU EDUCITY',        subtitle: 'Isi Bensin Gratis', position: new THREE.Vector3(-7, 6.5, 7), iconKey: 'fuel',         color: '#F6D982' },
  // Dekoratif
  { id: 'mall-label',     name: 'EDUCITY Mall',        subtitle: 'Pusat Belanja',     position: new THREE.Vector3(-35, 6, 35), iconKey: 'shopping-bag', color: '#F4B87A' },
  { id: 'park-label',     name: 'Taman Kota',          subtitle: 'City Park',         position: new THREE.Vector3(0, 5, -35),  iconKey: 'trees',        color: '#A8CDBB' },
  { id: 'stadium-label',  name: 'Stadion EDUCITY',     subtitle: 'Sports Center',     position: new THREE.Vector3(35, 7, 35),  iconKey: 'trophy',       color: '#85B8D1' },
  { id: 'police-label',   name: 'Kantor Polisi',       subtitle: 'EDUCITY Police',    position: new THREE.Vector3(-35, 6, 7), iconKey: 'shield',       color: '#85B8D1' },
  { id: 'post-label',     name: 'Kantor Pos',          subtitle: 'EDUCITY Post',      position: new THREE.Vector3(7, 5.5, 35), iconKey: 'mail',         color: '#F4B87A' },
]
