import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import './MenuPanel.css'

interface PanelProps {
  title: string
  icon: LucideIcon
  onClose: () => void
  children: ReactNode
  variant?: string
  subtitle?: string
}

export default function MenuPanel({ title, icon: Icon, subtitle, onClose, variant = '', children }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const panel = ref.current!
    panel.showModal()
    return () => panel.close()
  }, [])

  return (
    <dialog ref={ref} className={'fq-panel ' + variant} aria-labelledby="panel-heading"
      onCancel={e => { e.preventDefault(); onClose() }}>
      <header className="panel-head">
        <div className="panel-symbol"><Icon size={26} /></div>
        <div>
          <h2 id="panel-heading">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button className="panel-back" aria-label="Kembali ke Menu Utama" onClick={onClose}>
          <ArrowLeft size={18} /><span>Kembali</span>
        </button>
      </header>
      <div className="panel-content">{children}</div>
    </dialog>
  )
}

export function Segments<T extends string>({ label, options, value, onChange }: {
  label: string
  options: readonly (readonly [T, string, LucideIcon?])[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="fq-segments">
      {options.map(([id, name, Icon]) => (
        <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          {Icon && <Icon size={18} />}{name}
        </button>
      ))}
    </div>
  )
}
