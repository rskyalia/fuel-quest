import * as THREE from 'three'
import type { Destination, Mission, Achievement, Question } from '../types'

// ─── Destinations — spread across the expanded 13×13 city ────────────────────
// Block centers are at odd multiples of 7: ±7, ±21, ±35, ±49, ±63, ±77
export const DESTINATIONS: Destination[] = [
  {
    id: 'school',
    name: 'Sekolah Dasar',
    description: 'Antarkan buku pelajaran ke SD EDUCITY di Distrik Sekolah!',
    position: new THREE.Vector3(-35, 0, -35),
    xpReward: 50,
    coinReward: 20,
    unlockOrder: 0,
  },
  {
    id: 'library',
    name: 'Perpustakaan Kota',
    description: 'Ambil buku baru di Perpustakaan Kota EDUCITY!',
    position: new THREE.Vector3(35, 0, -21),
    xpReward: 60,
    coinReward: 25,
    unlockOrder: 1,
  },
  {
    id: 'science',
    name: 'Pusat Sains',
    description: 'Ikuti demonstrasi sains keren di Distrik Sains!',
    position: new THREE.Vector3(49, 0, 7),
    xpReward: 80,
    coinReward: 30,
    unlockOrder: 2,
  },
  {
    id: 'hospital',
    name: 'Rumah Sakit',
    description: 'Antarkan obat-obatan ke Rumah Sakit EDUCITY!',
    position: new THREE.Vector3(-63, 0, -63),
    xpReward: 70,
    coinReward: 28,
    unlockOrder: 3,
  },
  {
    id: 'museum',
    name: 'Museum Sejarah',
    description: 'Kunjungi Museum Sejarah EDUCITY di timur laut kota!',
    position: new THREE.Vector3(63, 0, -63),
    xpReward: 90,
    coinReward: 35,
    unlockOrder: 4,
  },
  { id: 'stadium', name: 'Stadion EDUCITY', description: 'Bawa medali lomba antarsekolah.', position: new THREE.Vector3(63, 0, 63), xpReward: 70, coinReward: 30, unlockOrder: 5 },
  { id: 'post', name: 'Kantor Pos', description: 'Kirim undangan pameran kelas.', position: new THREE.Vector3(7, 0, 21), xpReward: 50, coinReward: 20, unlockOrder: 6 },
  { id: 'mall', name: 'EDUCITY Mall', description: 'Ambil perlengkapan prakarya.', position: new THREE.Vector3(-49, 0, 35), xpReward: 60, coinReward: 25, unlockOrder: 7 },
  { id: 'police', name: 'Kantor Polisi', description: 'Pelajari rambu lalu lintas.', position: new THREE.Vector3(-21, 0, 7), xpReward: 60, coinReward: 25, unlockOrder: 8 },
  { id: 'cityhall', name: 'Balai Kota', description: 'Serahkan laporan kegiatan kelas.', position: new THREE.Vector3(7, 0, -7), xpReward: 70, coinReward: 30, unlockOrder: 9 },
]

export function createMissions(questions: Question[]): Mission[] {
  return questions.map((question, index) => {
    const destination = DESTINATIONS[index % DESTINATIONS.length]
    return {
      id: 'mission-' + (index + 1),
      question,
      destinationId: destination.id,
      title: destination.name,
      description: question.subject + ' · Kelas ' + question.grade + ' — ' + destination.description,
      completed: false,
      active: index === 0,
    }
  })
}

export function missionForDestination(missions: Mission[], destinationId: string) {
  return missions.find(m => m.destinationId === destinationId && !m.completed)
    ?? missions.find(m => m.destinationId === destinationId)
}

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
  position: THREE.Vector3
  iconKey: string
  color: string
}

export const BUILDING_LABELS: BuildingLabel[] = [
  // Destinations
  { id: 'school-label', name: 'SD EDUCITY', subtitle: 'Sekolah Dasar', position: new THREE.Vector3(-35, 6.5, -35), iconKey: 'school', color: '#E88C87' },
  { id: 'library-label', name: 'Perpustakaan', subtitle: 'Kota EDUCITY', position: new THREE.Vector3(35, 7.5, -21), iconKey: 'library', color: '#85B8D1' },
  { id: 'science-label', name: 'Pusat Sains', subtitle: 'Distrik Sains', position: new THREE.Vector3(49, 7.5, 7), iconKey: 'flask-conical', color: '#A8CDBB' },
  { id: 'hospital-label', name: 'Rumah Sakit', subtitle: 'EDUCITY Hospital', position: new THREE.Vector3(-63, 8.5, -63), iconKey: 'hospital', color: '#E88C87' },
  { id: 'museum-label', name: 'Museum Sejarah', subtitle: 'EDUCITY Museum', position: new THREE.Vector3(63, 9.5, -63), iconKey: 'landmark', color: '#F6D982' },
  // SPBUs
  { id: 'spbu-central-label', name: 'SPBU Pusat', subtitle: 'Isi Bensin Gratis', position: new THREE.Vector3(-7, 5.5, 7), iconKey: 'fuel', color: '#F6D982' },
  { id: 'spbu-ne-label', name: 'SPBU Timur Laut', subtitle: 'Isi Bensin Gratis', position: new THREE.Vector3(49, 5.5, -49), iconKey: 'fuel', color: '#F6D982' },
  { id: 'spbu-sw-label', name: 'SPBU Barat Daya', subtitle: 'Isi Bensin Gratis', position: new THREE.Vector3(-49, 5.5, 49), iconKey: 'fuel', color: '#F6D982' },
  // Civic & Districts
  { id: 'cityhall-label', name: 'Balai Kota', subtitle: 'Pusat Kota', position: new THREE.Vector3(7, 8, -7), iconKey: 'landmark', color: '#85B8D1' },
  { id: 'mall-label', name: 'EDUCITY Mall', subtitle: 'Distrik Komersial', position: new THREE.Vector3(-49, 7, 35), iconKey: 'shopping-bag', color: '#F4B87A' },
  { id: 'park-label', name: 'Taman Kota', subtitle: 'Distrik Taman', position: new THREE.Vector3(-7, 5, -35), iconKey: 'trees', color: '#A8CDBB' },
  { id: 'stadium-label', name: 'Stadion EDUCITY', subtitle: 'Sports Center', position: new THREE.Vector3(63, 6.5, 63), iconKey: 'trophy', color: '#85B8D1' },
  { id: 'police-label', name: 'Kantor Polisi', subtitle: 'EDUCITY Police', position: new THREE.Vector3(-21, 6, 7), iconKey: 'shield', color: '#85B8D1' },
  { id: 'post-label', name: 'Kantor Pos', subtitle: 'EDUCITY Post', position: new THREE.Vector3(7, 5.5, 21), iconKey: 'mail', color: '#F4B87A' },
]
