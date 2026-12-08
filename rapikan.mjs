import { readFileSync, writeFileSync } from 'node:fs'

const files = {}
const missing = []

function edit(path, pairs) {
  let text = files[path] ?? readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
  for (const [from, to] of pairs) {
    const found = typeof from === 'string' ? text.includes(from) : text.search(from) >= 0
    if (!found) missing.push(`${path}: ${from}`)
    text = typeof from === 'string' ? text.replaceAll(from, () => to) : text.replace(from, () => to)
  }
  files[path] = text
}

const prompt = `{gameState === 'APPROACHING_STATION' && (
        <div className="absolute bottom-44 left-1/2 -translate-x-1/2">
          <button
            onClick={() => useGameStore.getState().openQuiz()}
            className="pointer-events-auto animate-bounce-slow whitespace-nowrap"
            style={{ ...chip, border: '3px solid #FFB703', borderRadius: 999, padding: '12px 26px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, fontWeight: 900, color: '#334155', cursor: 'pointer' }}
          >
            <Fuel size={26} color="#FB8500" strokeWidth={2.5} />
            Tekan E untuk isi bensin
          </button>
        </div>
      )}
    </div>
  )
}
`

edit('src/components/ui/HUD.tsx', [
  [/\{\/\* Speed & District chip \*\/\}[\s\S]*?(?=\{\/\* ── Top-right)/, '</div>\n\n      '],
  [/\['W \/ ↑'[\s\S]*\['ESC', 'Jeda'\],/, "['↑ ↓ ← →', 'Jalankan mobil'],\n            ['E', 'Isi bensin'],\n            ['C', 'Ganti kamera'],"],
  [/\{gameState === 'APPROACHING_STATION' && \([\s\S]*$/, prompt],
  ['fontSize: 10,', 'fontSize: 13,'],
  ['fontSize: 9,', 'fontSize: 12,'],
])

edit('src/components/scene/BuildingLabels.tsx', [
  ['isActive || d < MAX_LABEL_DIST', 'd < 30 && d > 14'],
  ['if (isCompleted || !visible)', 'if (isActive || isCompleted || !visible)'],
  ['distanceFactor={20}', 'distanceFactor={14} zIndexRange={[20, 0]}'],
])

edit('src/components/scene/GasStation.tsx', [
  [/\{isApproaching && \(\s*<Html[\s\S]*?<\/Html>\s*\)\}/, ''],
  ['<Html ', '<Html zIndexRange={[20, 0]} '],
])

edit('src/components/scene/Destinations.tsx', [
  ['<Html ', '<Html zIndexRange={[20, 0]} '],
])

edit('src/store/gameStore.ts', [
  [/fuel-quest-settings-v\d+/, 'fuel-quest-settings-v4'],
  ["cameraMode: 'chase',", "cameraMode: 'high-chase',"],
])

edit('src/index.css', [
  ['/* Scrollbar hide */', 'canvas { filter: saturate(1.45) contrast(1.06); }\n\n  /* Scrollbar hide */'],
])

if (missing.length) {
  console.error('Tidak ada file yang diubah. Pola berikut tidak ditemukan:\n' + missing.join('\n'))
  process.exit(1)
}

for (const [path, text] of Object.entries(files)) writeFileSync(path, text)
console.log('Tampilan sudah dirapikan. Jalankan: npm run dev')
