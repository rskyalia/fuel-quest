import { BookOpen, CarFront, Navigation, Fuel, Lightbulb, Keyboard, Smartphone, Zap } from 'lucide-react'
import MenuPanel from './MenuPanel'

const steps = [
  [Navigation, 'Ikuti panah', 'Arahkan mobil ke tujuan. Ketuk nama tujuan untuk membaca tugas lengkap.'],
  [CarFront, 'Berkendara dengan aman', 'Jaga jarak, ikuti lampu lalu lintas, dan beri jalan kepada pejalan kaki.'],
  [Fuel, 'Isi bensin di SPBU', 'Dekati SPBU lalu jawab kuis dengan benar untuk menambah bensin.'],
  [Lightbulb, 'Selesaikan misi', 'Jawab soal saat tiba di tujuan. Jika salah, baca penjelasan dan coba lagi.'],
] as const

export default function PlayGuide({ onClose }: { onClose: () => void }) {
  return (
    <MenuPanel title="Cara Bermain" icon={BookOpen} onClose={onClose} subtitle="Jelajahi EDUCITY dan jawab satu soal di setiap tujuan.">
      <div className="guide-layout">
        <div className="panel-card guide-path">
          <h3>Langkah perjalanan</h3>
          {steps.map(([Icon, title, text]) => (
            <div key={title}><span><Icon /></span><div><h4>{title}</h4><p>{text}</p></div></div>
          ))}
        </div>
        <div className="guide-controls">
          <div className="panel-card">
            <h3><Keyboard /> Papan ketik</h3>
            {[
              ['Kemudi', 'WASD / ↑↓←→'], ['Isi bensin', 'E'], ['Nitro', 'Shift'],
              ['Ganti kamera', 'C'], ['Jeda / lanjut', 'Esc'],
            ].map(([action, key]) => <div key={key}>{action}<kbd>{key}</kbd></div>)}
          </div>
          <div className="panel-card"><h3><Smartphone /> Layar sentuh</h3>
            <p>Gunakan panah kiri dan kanan untuk berbelok. Tahan tombol Maju atau Mundur untuk mengatur laju mobil.</p>
            <p><Zap size={16} /> Jawaban benar mengisi nitro.</p>
          </div>
        </div>
      </div>
    </MenuPanel>
  )
}
