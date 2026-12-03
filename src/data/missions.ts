import * as THREE from 'three'
import type { Destination, Mission, Achievement } from '../types'

export const DESTINATIONS: Destination[] = [
  {
    id: 'school',
    name: 'Sekolah Dasar',
    description: 'Antarkan buku pelajaran ke Sekolah Dasar EDUCITY!',
    position: new THREE.Vector3(-21, 0, -21), // NW block center
    xpReward: 50,
    coinReward: 20,
    unlockOrder: 0,
  },
  {
    id: 'library',
    name: 'Perpustakaan Kota',
    description: 'Ambil buku baru di Perpustakaan Kota EDUCITY!',
    position: new THREE.Vector3(21, 0, -21), // NE block center
    xpReward: 60,
    coinReward: 25,
    unlockOrder: 1,
  },
  {
    id: 'science',
    name: 'Pusat Sains',
    description: 'Ikuti demonstrasi sains keren di Pusat Sains!',
    position: new THREE.Vector3(21, 0, 21), // SE block center
    xpReward: 80,
    coinReward: 30,
    unlockOrder: 2,
  },
]

export const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'mission-1',
    destinationId: 'school',
    title: 'Misi 1: Ke Sekolah Dasar',
    description: 'Antarkan buku ke Sekolah Dasar. Jangan lupa isi bensin jika habis!',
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
]

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-journey',
    name: 'Perjalanan Pertama',
    description: 'Selesaikan misi pertama.',
    icon: '🚗',
    unlocked: false,
  },
  {
    id: 'smart-driver',
    name: 'Pengemudi Pintar',
    description: 'Jawab 3 soal dengan benar berturut-turut.',
    icon: '🧠',
    unlocked: false,
  },
  {
    id: 'fuel-master',
    name: 'Master Bensin',
    description: 'Isi bensin sebanyak 5 kali.',
    icon: '⛽',
    unlocked: false,
  },
  {
    id: 'city-explorer',
    name: 'Penjelajah Kota',
    description: 'Selesaikan semua misi.',
    icon: '🗺️',
    unlocked: false,
  },
]
