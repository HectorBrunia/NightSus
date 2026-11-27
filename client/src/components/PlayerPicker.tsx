import { useState } from 'react'
import type { PlayerId, PlayerSummary } from '@nightsus/shared'

interface Props {
  players: PlayerSummary[]
  meId: PlayerId
  disabledIds: PlayerId[]
  hints?: Record<PlayerId, string>
  allowNadie?: boolean
  confirmLabel?: string
  /** Elección con la que arranca (por ejemplo, un voto guardado antes de recargar). */
  initialSelected?: PlayerId | 'nadie' | null
  /** Se llama en cada toque, antes de confirmar (para guardar una elección que se puede cambiar). */
  onSelect?: (targetId: PlayerId | 'nadie') => void
  /** Devuelve si la acción salió bien; si no, se puede volver a elegir. */
  onConfirm: (targetId: PlayerId | 'nadie') => Promise<boolean>
}

/** Lista de jugadores para elegir uno, con un botón de confirmar fijo abajo. */
export function PlayerPicker({
  players,
  meId,
  disabledIds,
  hints = {},
  allowNadie,
  confirmLabel = 'Confirmar',
  initialSelected = null,
  onSelect,
  onConfirm,
}: Props) {
  const [selected, setSelectedState] = useState<PlayerId | 'nadie' | null>(initialSelected)
  const [sending, setSending] = useState(false)
  const setSelected = (id: PlayerId | 'nadie') => {
    setSelectedState(id)
    onSelect?.(id)
  }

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
            onClick={async () => {
              if (selected === null) return
              setSending(true)
              if (!(await onConfirm(selected))) setSending(false)
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  )
}
