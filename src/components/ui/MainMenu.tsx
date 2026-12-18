import { useState } from 'react'
import {
  Play, ChevronRight, MapPin, Flag,
  BookOpen,
  Settings,
  FileSpreadsheet,
  BarChart3,
  GraduationCap,
  User,
} from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import './MainMenu.css'
import { selectQuestionPool } from '../../systems/questionStorage'
import { sfx } from '../../systems/audio'
import QuestionManager from './QuestionManager'
import LearningReport from './LearningReport'
import TeacherDashboard from './TeacherDashboard'
import CharacterPicker from './CharacterPicker'
import GameOptions from './GameOptions'
import PlayGuide from './PlayGuide'

export default function MainMenu() {
  const startGame = useGameStore((s) => s.startGame)
  const settings = useGameStore((s) => s.settings)
  const customQuestions = useGameStore((s) => s.customQuestions)
  const ready = useGameStore(s => s.customQuestionsLoaded)
  const [screen, setScreen] = useState<'main' | 'howto' | 'settings' | 'questions' | 'report' | 'teacher' | 'character'>(
    'main'
  )

  const handleStart = () => {
    sfx.click()
    sfx.engineStart()
    startGame()
  }
  const goMain = () => {
    sfx.click()
    setScreen('main')
  }

  // ── Delegate full-screen sub-screens ─────────────────────────────────────
  if (screen === 'questions') return <QuestionManager onClose={goMain} />
  if (screen === 'report') return <LearningReport onClose={goMain} />
  if (screen === 'teacher') return <TeacherDashboard onClose={goMain} />
  if (screen === 'character') return <CharacterPicker onClose={goMain} />

  if (screen === 'settings') return <GameOptions onClose={goMain} />
  if (screen === 'howto') return <PlayGuide onClose={goMain} />

  const count = selectQuestionPool(settings.questionSource, customQuestions).length
  const imported = customQuestions.length > 0 && settings.questionSource !== 'default'
  const source = imported ? settings.questionSource === 'both' ? 'Impor + bawaan' : 'Soal impor' : 'Soal bawaan'
  const actions = [
    { id: 'character', label: 'Pilih Karakter', Icon: User },
    { id: 'howto', label: 'Cara Bermain', Icon: BookOpen },
    { id: 'settings', label: 'Pengaturan', Icon: Settings },
  ] as const
  const tools = [
    { id: 'questions', label: 'Bank Soal', Icon: FileSpreadsheet },
    { id: 'report', label: 'Laporan Belajar', Icon: BarChart3 },
    { id: 'teacher', label: 'Dashboard Guru', Icon: GraduationCap },
  ] as const
  function open(id: (typeof actions | typeof tools)[number]['id']) {
    sfx.click()
    setScreen(id)
  }

  return (
    <main className="fq-menu">
      <section className="fq-start">
        <header>
          <h1 aria-label="Fuel Quest"><span>FUEL</span> QUEST</h1>
          <p>Bridge of Knowledge</p>
        </header>
        <div className="fq-stats"><Flag size={16} />{ready ? count + ' misi' : 'Memuat misi…'}<i />{source}</div>
        <button className="fq-play" disabled={!ready} onClick={handleStart}>
          <Play fill="currentColor" size={23} />Mulai Permainan<ChevronRight />
        </button>
        {actions.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => open(id)}><Icon />{label}<ChevronRight /></button>
        ))}
      </section>
      <div className="fq-location"><MapPin size={17} /> EDUCITY</div>
      <nav aria-label="Belajar">
        {tools.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => open(id)}><Icon />{label}</button>
        ))}
      </nav>
    </main>
  )
}
