import { readFileSync, writeFileSync } from 'node:fs'

const files = {}
const missing = []

function edit(path, pairs) {
  let text = files[path] ?? readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
  for (const [from, to] of pairs) {
    const found = typeof from === 'string' ? text.includes(from) : from.test(text)
    if (!found) missing.push(`${path}: ${from}`)
    text = typeof from === 'string' ? text.replaceAll(from, () => to) : text.replace(from, () => to)
  }
  files[path] = text
}

edit('src/store/gameStore.ts', [
  ['INITIAL_FUEL = 60', 'INITIAL_FUEL = 100'],
  ['FUEL_REWARD = 30', 'FUEL_REWARD = 50'],
  ['FUEL_CONSUMPTION_RATE = 0.18', 'FUEL_CONSUMPTION_RATE = 0.08'],
  ['fuel-quest-settings-v2', 'fuel-quest-settings-v3'],
  ["trafficDensity: 'medium'", "trafficDensity: 'low'"],
  ['maxFuel * 0.10', 'maxFuel * 0'],
  ['wrongAttempts >= 2', 'wrongAttempts >= Number.MAX_SAFE_INTEGER'],
  ['slice(-12)', 'slice(-6)'],
])

edit('src/systems/questionStorage.ts', [
  [
    'const pool = selectQuestionPool(source, customQuestions)\n',
    "const all = selectQuestionPool(source, customQuestions)\n  const easy = all.filter((q) => q.grade <= 3 && q.difficulty === 'easy')\n  const pool = easy.length >= 4 ? easy : all\n",
  ],
])

edit('src/components/ui/QuizModal.tsx', [
  ["result === 'correct' ? 2000 : 2600", "result === 'correct' ? 3500 : 8000"],
  ['[showExplanation, setShowExplanation] = useState(false)', '[showExplanation, setShowExplanation] = useState(true)'],
  [/alignItems: 'flex-end',\s+justifyContent: 'flex-end',/, "alignItems: 'center',\n        justifyContent: 'center',"],
  ['maxWidth: 360', 'maxWidth: 520'],
  ['fontSize: 13, color', 'fontSize: 22, color'],
  [/fontWeight: 600,\s+fontSize: 12,/, 'fontWeight: 800,\n                  fontSize: 18,'],
  ["padding: '7px 10px'", "padding: '14px 16px'"],
  ['onClick={() => handleSelect(idx)}', 'className="answer-card"\n                onClick={() => handleSelect(idx)}'],
  [
    "background: 'rgba(248,249,248,0.95)', border: '2px solid rgba(221,226,224,0.5)'",
    "background: ['#FFE3E0', '#DDF0FF', '#FFF3C4', '#DFF5E1'][idx % 4], border: '3px solid #fff'",
  ],
  [/\S+ Percobaan ke-[^\n]*/, 'Tidak apa-apa, ayo coba soal yang baru!'],
  [/\{wrongAttempts >= 1 \?[^\n]*\}/, 'Baca penjelasannya, lalu coba lagi ya!'],
])

edit('src/components/ui/BreakdownModal.tsx', [
  ["'Tabrakan!'", "'Ups, Senggolan!'"],
  ['Mobilmu menabrak kendaraan lain — bensin berkurang 10%!', 'Tenang, bensinmu tidak berkurang.'],
  ['fontSize: 11, fontWeight: 600', 'fontSize: 15, fontWeight: 700'],
  ['fontSize: 11, color', 'fontSize: 14, color'],
])

edit('src/index.css', [
  [
    '/* Scrollbar hide */',
    'button { transition: transform 0.15s ease; }\n  button:active:not(:disabled) { transform: scale(0.94); }\n  button:focus-visible { outline: 4px solid #FB8500; outline-offset: 2px; }\n\n  /* Scrollbar hide */',
  ],
])

edit('src/components/ui/HUD.tsx', [
  ['+30 Bensin!', '+50 Bensin!'],
  ['top-[160px]', 'top-[210px]'],
])

edit('src/components/scene/NavigationArrows.tsx', [
  ["import * as THREE from 'three'\n", "import * as THREE from 'three'\nimport { Line } from '@react-three/drei'\n"],
  [
    /<group>[\s\S]*<\/group>/,
    '<group>\n      <Line points={pathPoints} color="#FF6B9D" lineWidth={10} transparent opacity={0.85} depthWrite={false} />\n    </group>',
  ],
])

if (missing.length) {
  console.error('Tidak ada file yang diubah. Pola berikut tidak ditemukan:\n' + missing.join('\n'))
  process.exit(1)
}

for (const [path, text] of Object.entries(files)) writeFileSync(path, text)
console.log('Mode anak aktif. Jalankan: npm run dev')
