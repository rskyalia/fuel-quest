# 🚀 Quick Start - Testing Guide

## Langkah Testing Cepat

### 1️⃣ **Start Development Server**

```bash
cd "F:\Coding\Game Edukasi\fuel-quest"
npm run dev
```

Buka browser di `http://localhost:5173`

---

## 2️⃣ **Test Checklist - HUD Controller**

### Visual Elements ✨

#### **Top-Left Corner** (Fuel & Status)
```
✅ Checklist:
[ ] Background gradient terlihat smooth
[ ] Fuel icon ada background warna
[ ] Fuel percentage bold dan besar (18px)
[ ] Detail "45/100L" terlihat
[ ] Fuel bar ada glow effect
[ ] Warning dot berkedip saat bensin low
[ ] Nitro section terpisah dengan divider
[ ] Nitro icon ada background
[ ] Shimmer animation saat nitro aktif ⚡
[ ] Speed meter dengan icon background
[ ] District name terlihat jelas
```

**How to Test:**
1. Main game, perhatikan fuel bar
2. Gunakan bensin sampai < 25% → warning muncul
3. Gunakan sampai < 10% → critical warning
4. Jawab soal untuk isi nitro
5. Tekan Shift untuk aktifkan nitro → lihat shimmer effect
6. Berkendara, perhatikan speed meter update

---

#### **Top-Right Corner** (Stats & Controls)
```
✅ Checklist:
[ ] XP chip dengan icon background gradient
[ ] Coins chip dengan icon background gradient
[ ] Camera button dengan label (desktop)
[ ] Hover camera button → scale 1.05x ⬆️
[ ] Reset button rotate -15° saat hover 🔄
[ ] Pause button hover effect
[ ] Semua button smooth transition
```

**How to Test:**
1. Hover mouse di tiap button
2. Click camera button (C) → mode berubah
3. Click reset → kamera reset ke belakang
4. Click pause → pause menu muncul
5. Collect XP/coins, angka berubah

---

#### **Bottom-Center** (Mission Card)
```
✅ Checklist:
[ ] Mission icon ada background gradient
[ ] Title dan description terlihat jelas
[ ] Distance indicator muncul
[ ] Distance dot berubah warna (<15m = hijau)
[ ] Text "Ikuti panah di atas mobil" muncul
[ ] Progress dots animated smooth
[ ] Active mission dot lebih lebar + glow
```

**How to Test:**
1. Start mission dari menu
2. Perhatikan mission card di bottom-center (desktop) atau top-left (mobile)
3. Berkendara mendekati tujuan → distance berkurang
4. Jarak <15m → dot hijau, text hijau
5. Selesaikan mission → dot completed hijau gradient

---

#### **Bottom-Left** (Keyboard Controls - Desktop Only)
```
✅ Checklist:
[ ] Control list terlihat rapi
[ ] Key badges dengan gradient background
[ ] Text label jelas terbaca
[ ] Spacing konsisten
```

---

## 3️⃣ **Test Checklist - Navigation System**

### 3D Direction Arrow 🎯

```
✅ Checklist:
[ ] Arrow muncul di atas mobil (3 unit height)
[ ] Arrow mengarah ke destinasi
[ ] Rotasi arrow smooth mengikuti movement
[ ] Arrow BIRU saat jarak > 15m
[ ] Arrow MERAH saat jarak < 15m
[ ] Pulsing animation terlihat
[ ] Floating effect (naik-turun) smooth
[ ] Glow effect di bawah arrow terlihat
[ ] Ring indicator di bawah arrow visible
[ ] Arrow hilang saat tidak ada misi
```

**How to Test:**
1. Start mission apapun
2. Lihat ke atas mobil → arrow muncul ↑
3. Stir mobil → arrow tetap point ke destinasi
4. Berkendara mendekati tujuan:
   - Jauh: arrow biru, pulse lambat
   - Dekat (<15m): arrow merah, pulse cepat
5. Complete mission → arrow hilang

---

### Minimap Removal Confirmation ❌

```
✅ Checklist:
[ ] NO minimap di top-right corner
[ ] NO minimap di bottom-right corner  
[ ] NO "PETA KOTA 13×13" label
[ ] Screen lebih bersih
```

---

### Distance Indicator in HUD 📏

```
✅ Checklist:
[ ] Jarak muncul di mission card
[ ] Update real-time (tiap detik)
[ ] Angka akurat dengan posisi
[ ] Dot indicator berubah warna
[ ] Text "Ikuti panah di atas mobil"
```

**How to Test:**
1. Check mission card saat ada active mission
2. Drive around → distance berubah
3. Drive towards → distance menurun
4. Drive away → distance meningkat

---

## 4️⃣ **Performance Test**

### FPS Check
```bash
# Di browser:
1. Tekan F12 → Console
2. Ketik: setInterval(() => console.log('FPS:', Math.round(1000/performance.now())), 1000)
3. Target: 60 FPS stabil
```

### Visual Smoothness
```
✅ Checklist:
[ ] No stuttering saat berkendara
[ ] Arrow rotation smooth
[ ] Fuel bar animation smooth
[ ] Nitro shimmer tidak lag
[ ] HUD hover effects instant
[ ] No frame drops saat collect items
```

---

## 5️⃣ **Responsive Test (Mobile/Desktop)**

### Desktop (> 768px)
```
✅ Checklist:
[ ] All elements positioned correctly
[ ] Keyboard controls visible
[ ] Camera label visible
[ ] Mission card di bottom-center
[ ] Hover effects working
```

### Mobile (< 768px)
```
✅ Checklist:
[ ] HUD elements tidak overlap
[ ] Mission card di top-left (below fuel)
[ ] Touch controls visible
[ ] No hover effects (touch device)
[ ] Text readable di screen kecil
```

**How to Test:**
1. Browser → F12 → Toggle Device Toolbar
2. Test di berbagai ukuran:
   - Mobile: 375x667 (iPhone SE)
   - Tablet: 768x1024 (iPad)
   - Desktop: 1920x1080

---

## 6️⃣ **Edge Cases**

### Fuel Critical
```
Test:
1. Set fuel < 10% (via game)
2. ✅ Bensin hampir kosong! text muncul
3. ✅ Warning dot berkedip
4. ✅ Fuel bar merah
```

### Nitro States
```
Test:
1. Nitro 100% → Tekan Shift
   ✅ Bar gradient + shimmer
   ✅ Text "AKTIF!"
   ✅ Glow effect

2. Setelah habis (cooldown 8s)
   ✅ Bar abu-abu
   ✅ Text "Cooldown 8s" countdown
   
3. Nitro < 30%
   ✅ Text "💡 Jawab soal untuk isi nitro"
```

### Mission States
```
Test:
1. No active mission
   ✅ No arrow
   ✅ No mission card
   ✅ No distance indicator

2. Active mission
   ✅ Arrow visible
   ✅ Mission card visible
   ✅ Distance updating

3. Mission completed
   ✅ Arrow hilang
   ✅ Progress dot hijau
   ✅ Next mission activated
```

---

## 🐛 **Bug Report Template**

Jika menemukan bug, catat:

```markdown
**Bug**: [Deskripsi singkat]
**Component**: HUD / Navigation / Both
**Steps to Reproduce**:
1. 
2. 
3. 

**Expected**: [Apa yang seharusnya terjadi]
**Actual**: [Apa yang terjadi]
**Screenshot**: [Jika ada]
**Console Errors**: [Jika ada]
```

---

## ✅ **Success Criteria**

Revisi dianggap sukses jika:

### HUD Controller
- [ ] Semua gradient terlihat smooth
- [ ] Semua hover effects work
- [ ] Animations tidak lag
- [ ] Responsive di mobile & desktop
- [ ] No console errors

### Navigation System
- [ ] Arrow visible dan point correctly
- [ ] No minimap visible
- [ ] Distance indicator accurate
- [ ] Performance sama/lebih baik
- [ ] Intuitif untuk new players

### Overall
- [ ] Build success
- [ ] 60 FPS stable
- [ ] No breaking bugs
- [ ] User experience improved

---

## 📞 **Need Help?**

Jika ada masalah:

1. Check browser console (F12) untuk errors
2. Check file `NAVIGATION_REVISION.md` untuk technical details
3. Check file `REVISIONS_SUMMARY.md` untuk overview
4. Check file `HUD_IMPROVEMENTS.md` untuk HUD specifics

---

**Happy Testing! 🎮✨**
