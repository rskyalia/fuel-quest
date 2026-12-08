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

const source = `<div className="px-6 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black text-[#48545A]">Soal yang muncul di game:</span>
            {([['default', 'Bawaan game'], ['custom', 'Buatan saya'], ['both', 'Gabungan']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={questionSource === value}
                onClick={() => updateSettings({ questionSource: value })}
                className={\`px-4 py-2 rounded-xl border-2 text-sm font-black cursor-pointer \${questionSource === value ? 'bg-[#2F855A] border-[#2F855A] text-white' : 'bg-white border-[#DDE2E0] text-[#48545A]'}\`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs font-semibold text-[#7A9099]">
            Jika ada minimal 4 soal Mudah kelas 1 sampai 3, hanya soal itu yang dipakai.
          </p>
        </div>

        {/* Status banner */}`

const options = `{(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                      <div
                        key={letter}
                        className={\`rounded-xl border-2 p-3 text-sm font-bold text-[#48545A] \${editing.correctAnswer === idx ? 'border-[#2F855A] bg-[#E6F6EC]' : 'border-[#DDE2E0] bg-white'}\`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>Pilihan {letter}</span>
                          <button
                            type="button"
                            aria-pressed={editing.correctAnswer === idx}
                            onClick={() => setEditing({ ...editing, correctAnswer: idx as 0 | 1 | 2 | 3 })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#DDE2E0] bg-white cursor-pointer"
                          >
                            {editing.correctAnswer === idx && <Check size={14} />}
                            {editing.correctAnswer === idx ? 'Jawaban benar' : 'Pilih sebagai benar'}
                          </button>
                        </div>
                        <input
                          aria-label={\`Pilihan \${letter}\`}
                          value={editing.options[idx]}
                          onChange={(e) => {
                            const nextOpts = [...editing.options] as [string, string, string, string]
                            nextOpts[idx] = e.target.value
                            setEditing({ ...editing, options: nextOpts })
                          }}
                          className="mt-2 w-full px-3 py-2 rounded-lg border border-[#DDE2E0] bg-white"
                        />
                      </div>
                    ))}`

const again = `{isNew && (
                      <button
                        type="submit"
                        value="again"
                        className="px-4 py-2 rounded-xl bg-[#2F855A] text-white text-sm font-black cursor-pointer"
                      >
                        Simpan dan tambah lagi
                      </button>
                    )}
                    <button
                      type="submit"`

edit('src/index.css', [[/\*\s*\{\s*margin: 0;\s*padding: 0;\s*box-sizing: border-box;\s*\}/, '']])

edit('src/components/ui/QuestionManager.tsx', [
  [
    'const setCustomQuestions = useGameStore((s) => s.setCustomQuestions)\n',
    'const setCustomQuestions = useGameStore((s) => s.setCustomQuestions)\n  const questionSource = useGameStore((s) => s.settings.questionSource)\n  const updateSettings = useGameStore((s) => s.updateSettings)\n',
  ],
  ['{/* Status banner */}', source],
  ['id: `soal-${Date.now().toString().slice(-5)}`', 'id: `soal-${Date.now()}`'],
  [
    'setEditing(null)\n    setStatusBanner(isNew',
    "const again = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'again'\n    setEditing(again ? { ...EMPTY_QUESTION, subject: cleaned.subject, grade: cleaned.grade, difficulty: cleaned.difficulty, id: `soal-${Date.now()}` } : null)\n    setFormError(null)\n    setStatusBanner(isNew",
  ],
  ['onSubmit={saveForm}', 'key={editing.id}\n                  onSubmit={saveForm}'],
  [/<label className="text-xs font-bold text-\[#48545A\]">\s*ID Soal[\s\S]*?<\/label>/, ''],
  ['sm:grid-cols-4', 'sm:grid-cols-3'],
  ['rows={2}', 'rows={3}\n                      autoFocus\n                      placeholder="Contoh: Berapakah 6 + 4?"'],
  [/\{\(\['A', 'B', 'C', 'D'\] as const\)\.map[\s\S]*?<\/label>\s*\)\)\}/, options],
  [/<label className="text-xs font-bold text-\[#48545A\]">\s*Jawaban Benar[\s\S]*?<\/label>/, ''],
  ['sm:col-span-2', 'sm:col-span-3'],
  [/<button\s+type="submit"\s+className="inline-flex/, `${again}\n                      className="inline-flex`],
  ["padding: '20px 24px'", "padding: '20px max(24px, calc((100% - 960px) / 2))'"],
  ['text-xs', 'text-sm'],
  ['text-[11px]', 'text-xs'],
])

if (missing.length) {
  console.error('Tidak ada file yang diubah. Pola berikut tidak ditemukan:\n' + missing.join('\n'))
  process.exit(1)
}

for (const [path, text] of Object.entries(files)) writeFileSync(path, text)
console.log('Bank soal sudah diperbarui. Jalankan: npm run dev')
