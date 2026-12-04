# Phase 3 Changelog — Learning Analytics + UI Fixes

## ✅ Completed: Learning Analytics System

### New Files
- `src/systems/learningAnalytics.ts` — IndexedDB + localStorage persistence for quiz attempts
- `src/components/ui/LearningReport.tsx` — Student-facing analytics dashboard
- `src/components/ui/TeacherDashboard.tsx` — Teacher view with PIN gate (PIN: 1234)
- `src/data/characters.ts` — Documentation for character GLB models

### Modified Files
- `src/store/gameStore.ts`
  - Added `quizOpenTime` state to track quiz timing
  - `submitAnswer()` now calls `saveAttempt()` for both correct/incorrect answers
  - Accurate `timeTakenMs` calculation from quiz open to submit
  - Active mission ID captured in attempt records

- `src/components/ui/MainMenu.tsx`
  - Added "Laporan Belajar" button (student analytics)
  - Added "Dashboard Guru" button (teacher view with PIN)
  - Tidied UI: main actions visible, advanced features collapsed into "Fitur Lainnya" disclosure
  - Reduced logo size and improved spacing

### Features
- **Learning Report (Student)**
  - Total questions, accuracy %, correct/incorrect counts
  - Streak tracking (best & current)
  - Per-subject accuracy bars with color coding
  - Export to CSV

- **Teacher Dashboard**
  - PIN-protected access (default: `1234`)
  - Full subject breakdown table
  - Difficulty analysis (easy / medium / hard)
  - Export CSV + clear all data with confirmation

- **Data Persistence**
  - IndexedDB v2 with `question_attempts` store
  - Automatic localStorage fallback
  - Last 500 attempts retained to avoid quota issues

---

## ✅ Completed: UI/UX Bug Fixes

### 1. Quiz Modal Overlay Fix
**Issue:** Modal blocked quiz reading; text cut off or hidden behind overlay

**Fix:**
- Changed overlay from `rgba(72,84,90,0.4)` to `rgba(72,84,90,0.25)` — lighter, less obtrusive
- Reduced backdrop blur from `4px` to `2px`
- Changed vertical alignment from `items-end` (bottom) to `items-center` (center)
- Adjusted modal max-height to `calc(100vh - 80px)` for better viewport fit
- Improved shadow and contrast for better readability

**Files:** `src/components/ui/QuizModal.tsx`

### 2. Main Menu Tidying
**Issue:** 6 buttons felt crowded; too much vertical space

**Fix:**
- Reduced logo size from 44px to 40px; title from 34px to 30px
- Grouped "Cara Bermain" and "Pengaturan" into 2-column grid
- Moved "Bank Soal", "Laporan Belajar", "Dashboard Guru" into collapsible `<details>` disclosure ("Fitur Lainnya ▾")
- Reduced button font sizes (17px → 15px for primary, 16px → 15px/13px for secondary)
- Tightened gaps and padding throughout

**Files:** `src/components/ui/MainMenu.tsx`

### 3. Question Manager Spacing
**Issue:** Modal floating in center with large empty space; cramped interior

**Fix:**
- Changed max-width from `max-w-5xl` (1024px) to `1080px`
- Adjusted max-height from `92vh` to `calc(100vh - 32px)` for better vertical breathing room
- Increased body padding from `p-5` to `padding: 20px 24px`
- Increased header padding from `px-5 py-4` to `16px 24px`
- Improved border radius and shadow for cleaner appearance

**Files:** `src/components/ui/QuestionManager.tsx`

---

## 📝 Character Selection (Deferred to Post-Phase 4)

### Available Assets
- 42 character GLB models in `public/character/`
  - 7 male variants (a-g)
  - 6 female variants (a-f)
  - 8 special characters (worker, knight, soldier, robot, alien, zombie, raider, etc.)

### Implementation Plan
1. Add `selectedCharacter: string` to `GameSettings` in `types/index.ts`
2. Build character picker UI in settings screen (grid of thumbnails)
3. Load selected GLB in `PlayerCar.tsx` using `useGLTF` from `@react-three/drei`
4. Position character inside car mesh (scale/offset adjustments)
5. Persist selection via gameStore settings → localStorage

**Reference:** `src/data/characters.ts` documents all available models

---

## Build Status
✅ All builds pass: `npm run build` — no errors, no warnings

**Bundle sizes (Phase 3):**
- `index.js`: 226.97 kB (gzip: 57.94 kB)
- `r3f.js`: 1,145.43 kB (gzip: 313.35 kB)
- `xlsx.js`: 415.84 kB (gzip: 139.42 kB)
- Total CSS: 24.60 kB (gzip: 5.79 kB)

---

## Next: Phase 4 — Weather & Day Cycle

Planned features:
- Dynamic lighting (day/night cycle with sun position)
- Weather system (clear, rain, fog, overcast)
- Particle effects (rain drops, fog planes)
- Settings controls in pause menu + main menu
- Performance optimization for lower-end devices
