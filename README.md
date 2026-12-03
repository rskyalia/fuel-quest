# ⛽ Fuel Quest — Learn, Drive & Explore!

Game edukasi 3D berbasis browser untuk siswa Sekolah Dasar (SD).

## 🎮 Cara Bermain

| Aksi              | Desktop                | Mobile        |
|-------------------|------------------------|---------------|
| Maju              | W / ↑                  | Tombol ↑      |
| Mundur            | S / ↓                  | Tombol ↓      |
| Belok Kiri        | A / ←                  | Tombol ←      |
| Belok Kanan       | D / →                  | Tombol →      |
| Isi Bensin (SPBU) | E (saat dekat SPBU)    | Tombol E      |
| Pause             | Escape                 | Tombol ⏸      |

## 🏗️ Teknologi

- **Vite 8** + **React 19** + **TypeScript**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **Zustand** (state management)
- **Tailwind CSS v4** (UI styling)
- **GSAP** (tersedia untuk animasi)

## 🚀 Jalankan Lokal

```bash
npm install
npm run dev
```

Buka http://localhost:5173

## 🏗️ Build Produksi

```bash
npm run build
npm run preview
```

## 📁 Struktur Proyek

```
src/
├── components/
│   ├── scene/        # Three.js / R3F — kota, kamera, SPBU, destinasi
│   ├── vehicle/      # Mobil pemain + sistem kendali
│   └── ui/           # Semua overlay React (HUD, modal, menu)
├── data/
│   ├── questions.ts  # 24 soal dari 6 mata pelajaran
│   └── missions.ts   # Data misi & destinasi
├── store/
│   └── gameStore.ts  # Zustand — state terpusat
├── systems/
│   └── roadNetwork.ts # Graf jalan & A* pathfinding
└── types/
    └── index.ts      # TypeScript interfaces
```

## 🎯 Fitur

- **Dunia 3D isometrik** — miniatur kota EDUCITY low-poly
- **Sistem bensin** — habis saat bergerak, diisi di SPBU
- **24 soal pendidikan** — Matematika, B. Indonesia, IPA, B. Inggris, Informatika, Pengetahuan Umum
- **Animasi mogok** — asap + getaran saat jawaban salah
- **Animasi refueling** — visual saat pengisian berhasil
- **3 misi** — Sekolah Dasar, Perpustakaan, Pusat Sains
- **Sistem XP & koin** — reward setiap jawaban benar & misi selesai
- **Pencapaian** — Perjalanan Pertama, Pengemudi Pintar, Master Bensin, Penjelajah Kota
- **Responsif** — desktop & mobile (touch controls)
- **Pengaturan** — volume musik, efek suara, kualitas grafis (Low/Medium/High)

## 🗺️ State Machine

```
MAIN_MENU → PLAYING ↔ APPROACHING_STATION → QUIZ → REFUELING → PLAYING
                                                  ↘ BREAKDOWN → QUIZ (retry)
PLAYING → PAUSED → PLAYING
PLAYING → MISSION_COMPLETE → PLAYING
```
