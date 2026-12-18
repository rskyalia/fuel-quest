import { Target, CheckCircle2, XCircle, TrendingUp } from 'lucide-react'
import type { LearningStats } from '../../systems/learningAnalytics'

export default function ReportSummary({ stats }: { stats: LearningStats }) {
  const tiles = [
    [Target, 'Percobaan', stats.totalAttempts],
    [CheckCircle2, 'Benar', stats.correctAttempts],
    [XCircle, 'Salah', stats.incorrectAttempts],
    [TrendingUp, 'Akurasi', stats.totalAttempts ? stats.accuracy.toFixed(1) + '%' : '—'],
  ] as const
  return (
    <div className="report-summary">
      {tiles.map(([Icon, name, value]) => (
        <div className="panel-card" key={name}><Icon size={21} /><div>{name}<strong>{value}</strong></div></div>
      ))}
    </div>
  )
}
