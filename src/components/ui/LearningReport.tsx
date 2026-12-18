import { useEffect, useState } from 'react'
import { BarChart3, Download, Award, Clock, Flame, BookOpen } from 'lucide-react'
import { sfx } from '../../systems/audio'
import { getAllAttempts, computeLearningStats, exportAttemptsToCSV, downloadCSV, type QuestionAttempt } from '../../systems/learningAnalytics'
import MenuPanel from './MenuPanel'
import ReportSummary from './ReportSummary'

export default function LearningReport({ onClose }: { onClose: () => void }) {
  const [attempts, setAttempts] = useState<QuestionAttempt[] | null>(null)
  useEffect(() => { void getAllAttempts().then(setAttempts) }, [])
  const stats = computeLearningStats(attempts ?? [], 0, 0)
  const subjects = stats.bySubject.filter(s => s.total > 0).sort((a, b) => b.accuracy - a.accuracy)
  const seconds = Math.floor(stats.totalTimeMs / 1000)

  return (
    <MenuPanel title="Laporan Belajar" icon={BarChart3} onClose={onClose} subtitle="Riwayat jawaban kuis yang tersimpan di perangkat ini.">
      {!attempts ? <p role="status">Memuat laporan…</p> : <div className="report">
        <ReportSummary stats={stats} />
        <div className="report-detail">
          <section className="panel-card">
            <h3><BookOpen /> Akurasi per mata pelajaran</h3>
            {subjects.length === 0 && <div className="report-empty"><BarChart3 />
              <h4>Belum ada jawaban</h4>
              <p>Jawab kuis di tujuan misi atau di SPBU untuk melihat hasilnya di sini.</p>
            </div>}
            {subjects.map(s => (
              <div key={s.subject} className="subject-result">
                <strong>{s.subject}</strong><span>{s.correct} dari {s.total} benar</span>
                <b>{s.accuracy.toFixed(1)}%</b>
                <progress aria-label={s.subject} max={100} value={s.accuracy} />
              </div>
            ))}
          </section>
          <section className="panel-card report-streak">
            <h3><Award /> Pencapaian</h3>
            <div><Award /> Rekor benar beruntun<strong>{stats.longestStreak}</strong></div>
            <div><Flame /> Beruntun saat ini<strong>{stats.currentStreak}</strong></div>
            <div><Clock /> Waktu menjawab<strong>{Math.floor(seconds / 60)} m {seconds % 60} d</strong></div>
          </section>
        </div>
        <footer><button className="fq-btn primary" disabled={!attempts.length} onClick={() => {
          downloadCSV(exportAttemptsToCSV(attempts), 'fuel-quest-report-' + new Date().toISOString().slice(0,10) + '.csv')
          sfx.click()
        }}><Download size={17} /> Ekspor CSV</button></footer>
      </div>}
    </MenuPanel>
  )
}
