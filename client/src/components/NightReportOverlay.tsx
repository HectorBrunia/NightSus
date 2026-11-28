import { useState, type ReactNode } from 'react'
import { Footprints, HeartPulse, Shield, Moon } from 'lucide-react'
import type { NightReport } from '@nightsus/shared'
import { GameButton } from './ui'

type Line = { kind: 'killed' | 'saved' | 'protected' | 'investigated'; icon: ReactNode; title: string; text: string }

/** Qué contarle al jugador sobre su noche, en orden de importancia. */
export function reportLines(r: NightReport): Line[] {
  const lines: Line[] = []
  if (r.killed) {
    lines.push({
      kind: 'killed',
      icon: <Moon size={44} />,
      title: 'Una sombra te visitó',
      text: 'La mafia te eligió esta noche. Ya no podés votar, pero seguís mirando desde el cementerio.',
    })
    return lines
  }
  if (r.attacked && r.protected) {
    lines.push({ kind: 'saved', icon: <HeartPulse size={44} />, title: '¡Salvado!', text: 'La mafia te atacó, pero el médico te salvó.' })
  } else if (r.protected) {
    lines.push({ kind: 'protected', icon: <Shield size={44} />, title: 'Dormiste tranquilo', text: 'El médico te cuidó esta noche.' })
  }
  if (r.investigated) {
    lines.push({ kind: 'investigated', icon: <Footprints size={44} />, title: 'Te siguieron', text: 'Alguien investigó tus pasos durante la noche.' })
  }
  return lines
}

/** Aviso privado al amanecer: solo lo ve el jugador al que le pasó. */
export function NightReportOverlay({ report }: { report: NightReport | null }) {
  const [open, setOpen] = useState(true)
  const lines = report ? reportLines(report) : []
  if (!open || lines.length === 0) return null
  return (
    <div className="report-backdrop" role="dialog" aria-modal="true" aria-label="Lo que te pasó anoche">
      <div className="parchment report stack center">
        {lines.map((l) => (
          <div key={l.kind} className={`report-line ${l.kind}`}>
            <div className="report-icon" aria-hidden>
              {l.icon}
            </div>
            <h2>{l.title}</h2>
            <p>{l.text}</p>
          </div>
        ))}
        <GameButton variant="secondary" onClick={() => setOpen(false)}>
          Seguir
        </GameButton>
      </div>
    </div>
  )
}
