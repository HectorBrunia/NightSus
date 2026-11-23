import { useState } from 'react'
import type { PlayerId, PlayerSummary } from '@mafioocchi/shared'

interface Props {
  players: PlayerSummary[]
  meId: PlayerId
  disabledIds: PlayerId[]
  hints?: Record<PlayerId, string>
  allowNadie?: boolean
  confirmLabel?: string
  onConfirm: (targetId: PlayerId | 'nadie') => void
}

/** Lista de jugadores para elegir uno, con un botón de confirmar fijo abajo. */
export function PlayerPicker({ players, meId, disabledIds, hints = {}, allowNadie, confirmLabel = 'Confirmar', onConfirm }: Props) {
  const [selected, setSelected] = useState<PlayerId | 'nadie' | null>(null)
  const [sending, setSending] = useState(false)

  return (
    <>
      <div>
        {players.map((p) => {
          const isMe = p.id === meId
          const disabled = disabledIds.includes(p.id)
          return (
            <button
              key={p.id}
              className="pick"
              disabled={disabled}
              aria-pressed={selected === p.id}
              onClick={() => setSelected(p.id)}
            >
              <span className="avatar" aria-hidden>
                {p.name.slice(0, 1).toUpperCase()}
              </span>
              <span>{p.name}</span>
              {(isMe || hints[p.id]) && <span className="hint">{isMe ? 'vos' : hints[p.id]}</span>}
            </button>
          )
        })}
        {allowNadie && (
          <button className="pick" aria-pressed={selected === 'nadie'} onClick={() => setSelected('nadie')}>
            <span className="avatar" aria-hidden>
              –
            </span>
            <span>Nadie</span>
          </button>
        )}
      </div>
      <div className="dock">
        <div>
          <button
            className="btn btn-primary"
            disabled={selected === null || sending}
            onClick={() => {
              if (selected === null) return
              setSending(true)
              onConfirm(selected)
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  )
}
