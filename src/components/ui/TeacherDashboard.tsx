import { useState } from 'react'
import { GraduationCap, Download, Trash2, LockKeyhole, ChartColumn, BookOpen } from 'lucide-react'
import { sfx } from '../../systems/audio'
import { getAllAttempts, clearAllAttempts, computeLearningStats, exportAttemptsToCSV, downloadCSV, type QuestionAttempt } from '../../systems/learningAnalytics'
import MenuPanel from './MenuPanel'
import ReportSummary from './ReportSummary'

const TEACHER_PIN = '1234'

export default function TeacherDashboard({ onClose }: { onClose: () => void }) {
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState(false)
  const [attempts, setAttempts] = useState<QuestionAttempt[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [cleared, setCleared] = useState(false)

  async function unlock() {
    if (pin !== TEACHER_PIN) {
      setPinError(true)
      setPin('')
      return
    }
    sfx.click()
    setLoading(true)
    setAttempts(await getAllAttempts())
    setLoading(false)
  }

  if (!attempts) return (
    <MenuPanel title="Dashboard Guru" icon={GraduationCap} variant="teacher-login" onClose={onClose}>
      <form className="panel-card" onSubmit={e => { e.preventDefault(); void unlock() }}>
        <LockKeyhole size={28} />
        <h3>Masuk sebagai guru</h3>
        <p>Masukkan PIN untuk melihat rekap kuis dan mengelola riwayat belajar.</p>
        <input type="password" inputMode="numeric" placeholder="Masukkan PIN" aria-label="PIN guru"
          maxLength={6} value={pin} required aria-invalid={pinError}
          onChange={e => { setPin(e.target.value); setPinError(false) }} />
        {pinError && <p role="alert">PIN salah. Coba lagi.</p>}
        <button className="fq-btn primary" disabled={loading}>{loading ? 'Memuat data…' : 'Masuk'}</button>
      </form>
    </MenuPanel>
  )

  const stats = computeLearningStats(attempts, 0, 0)
  return (
    <MenuPanel title="Dashboard Guru" icon={GraduationCap} onClose={onClose} subtitle="Rekap semua percobaan kuis di perangkat ini.">
      <div className="report">
        <ReportSummary stats={stats} />
        <div className="report-detail">
          <section className="panel-card">
            <h3><BookOpen /> Rekap mata pelajaran</h3>
            <div className="teacher-table">
              <table>
                <thead><tr>{['Pelajaran', 'Total', 'Benar', 'Salah', 'Akurasi'].map(h => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{stats.bySubject.map(s => (
                  <tr key={s.subject}>
                    <th scope="row">{s.subject}</th><td>{s.total}</td><td>{s.correct}</td>
                    <td>{s.total - s.correct}</td><td>{s.total ? s.accuracy.toFixed(1) + '%' : '—'}</td>
                  </tr>
                ))}</tbody>
                <tfoot><tr><th>Total</th><td>{stats.totalAttempts}</td><td>{stats.correctAttempts}</td>
                  <td>{stats.incorrectAttempts}</td><td>{attempts.length ? stats.accuracy.toFixed(1) + '%' : '—'}</td></tr></tfoot>
              </table>
            </div>
          </section>
          <section className="panel-card">
            <h3><ChartColumn /> Tingkat kesulitan</h3>
            {([['easy','Mudah'], ['medium','Sedang'], ['hard','Sulit']] as const).map(([id, label]) => {
              const diff = stats.byDifficulty[id]
              return (
                <div key={id} className="subject-result">
                  <strong>{label}</strong><span>{diff.total} percobaan</span>
                  <b>{diff.total ? diff.accuracy.toFixed(0) + '% benar' : '—'}</b>
                  <progress aria-label={'Akurasi ' + label} max={100} value={diff.accuracy} />
                </div>
              )
            })}
          </section>
        </div>
        {!attempts.length && <p role="status">{cleared ? 'Riwayat belajar sudah dihapus.' : 'Belum ada jawaban kuis di perangkat ini.'}</p>}
        {confirmClear ? <footer className="report-confirm">
          <p>Hapus semua riwayat belajar? Tindakan ini tidak bisa dibatalkan.</p>
          <button className="fq-btn" onClick={() => setConfirmClear(false)}>Batal</button>
          <button className="fq-btn danger" onClick={async () => {
            await clearAllAttempts()
            setAttempts([])
            setConfirmClear(false)
            setCleared(true)
          }}>Ya, hapus riwayat</button>
        </footer> : <footer>
          <button className="fq-btn danger" disabled={!attempts.length} onClick={() => setConfirmClear(true)}>
            <Trash2 size={16} /> Hapus Data
          </button>
          <button className="fq-btn primary" disabled={!attempts.length} onClick={() => {
            downloadCSV(exportAttemptsToCSV(attempts), 'fuel-quest-teacher-' + new Date().toISOString().slice(0,10) + '.csv')
            sfx.click()
          }}><Download size={16} /> Ekspor CSV</button>
        </footer>}
      </div>
    </MenuPanel>
  )
}
