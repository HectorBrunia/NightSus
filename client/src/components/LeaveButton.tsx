import { useState } from 'react'
import { LogOut } from 'lucide-react'
import type { PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { ConfirmDialog } from './ui'

/** Qué decirle al jugador antes de irse, según el momento de la partida. */
export function leaveCopy(view: PlayerView): { title: string; text: string; confirm: string } {
  const inGame = view.phase !== 'lobby' && view.phase !== 'ended'
  if (inGame && view.me.alive) {
    return {
      title: '¿Abandonar la partida?',
      text: 'Vas a quedar eliminado y la partida sigue sin vos.',
      confirm: 'Abandonar',
    }
  }
  return { title: '¿Salir de la sala?', text: 'Vas a volver a la pantalla de inicio.', confirm: 'Salir' }
}

export function LeaveButton({ view, game }: { view: PlayerView; game: Game }) {
  const [asking, setAsking] = useState(false)
  const copy = leaveCopy(view)
  return (
    <>
      <button className="icon-btn" onClick={() => setAsking(true)} aria-label="Salir de la sala">
        <LogOut size={20} />
      </button>
      <ConfirmDialog
        open={asking}
        title={copy.title}
        text={copy.text}
        confirmLabel={copy.confirm}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void game.leave()
        }}
      />
    </>
  )
}
