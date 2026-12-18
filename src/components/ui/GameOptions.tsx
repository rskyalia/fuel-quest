import { Camera, Cloud, CloudRain, Moon, Settings, Sunrise, Sunset, Sun, Volume2, Wind, SlidersHorizontal, CloudSun } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import MenuPanel, { Segments } from './MenuPanel'

export default function GameOptions({ onClose }: { onClose: () => void }) {
  const settings = useGameStore(s => s.settings)
  const update = useGameStore(s => s.updateSettings)
  return (
    <MenuPanel icon={Settings} title="Pengaturan" onClose={onClose} subtitle="Perubahan langsung tersimpan di perangkat ini.">
      <div className="settings-layout">
        <section className="panel-card">
          <h3><Volume2 /> Audio</h3>
          {([['musicVolume', 'Musik'], ['sfxVolume', 'Efek suara']] as const).map(([key, label]) => (
            <label key={key}>{label}<output>{Math.round(settings[key] * 100)}%</output>
              <input aria-label={label} type="range" min={0} max={1} step={0.05} value={settings[key]}
                onChange={e => update({ [key]: e.target.valueAsNumber })} />
            </label>
          ))}
        </section>
        <section className="panel-card">
          <h3><Camera /> Kamera</h3>
          <label>Sudut pandang<output>{settings.cameraFov}°</output>
            <input type="range" aria-label="Sudut pandang" min={45} max={80} value={settings.cameraFov}
              onChange={e => update({ cameraFov: e.target.valueAsNumber })} />
          </label>
          <div>Posisi kamera
            <Segments label="Posisi kamera" value={settings.cameraMode} options={[['chase', 'Normal'], ['high-chase', 'Tinggi']]}
              onChange={cameraMode => update({ cameraMode })} />
          </div>
        </section>
        <section className="panel-card">
          <h3><SlidersHorizontal /> Permainan</h3>
          <div>Kualitas grafis
            <Segments label="Kualitas grafis" value={settings.graphicsQuality} options={[['low','Rendah'], ['medium','Sedang'], ['high','Tinggi']]}
              onChange={graphicsQuality => update({ graphicsQuality })} />
          </div>
          <div>Lalu lintas
            <Segments label="Lalu lintas" value={settings.trafficDensity} options={[['low','Sepi'], ['medium','Sedang'], ['high','Ramai']]}
              onChange={trafficDensity => update({ trafficDensity })} />
          </div>
          <div>Sumber soal
            <Segments label="Sumber soal" value={settings.questionSource} options={[['default','Bawaan'], ['custom','Buatan saya'], ['both','Gabungan']]}
              onChange={questionSource => update({ questionSource })} />
          </div>
        </section>
        <section className="panel-card">
          <h3><CloudSun /> Suasana kota</h3>
          <div>Cuaca
            <Segments label="Cuaca" value={settings.weatherType} onChange={weatherType => update({ weatherType })}
              options={[['clear','Cerah',Sun], ['overcast','Mendung',Cloud], ['rain','Hujan',CloudRain], ['fog','Kabut',Wind]]} />
          </div>
          <div>Waktu
            <Segments label="Waktu" value={settings.timeOfDay} onChange={timeOfDay => update({ timeOfDay })}
              options={[['dawn','Fajar',Sunrise], ['day','Siang',Sun], ['sunset','Senja',Sunset], ['night','Malam',Moon]]} />
          </div>
          <label className="weather-switch">Cuaca berubah otomatis
            <input type="checkbox" role="switch" checked={settings.dynamicWeather} onChange={e => update({ dynamicWeather: e.target.checked })} />
          </label>
        </section>
      </div>
    </MenuPanel>
  )
}
