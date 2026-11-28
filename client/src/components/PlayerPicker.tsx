import { useState, type ReactNode } from 'react'
import type { PlayerId, PlayerSummary } from '@nightsus/shared'
import { PlayerAvatar } from './PlayerAvatar'
import { Dock, GameButton } from './ui'

interface Props {
  players: PlayerSummary[]
  meId: PlayerId
  disabledIds: PlayerId[]
  hints?: Record<PlayerId, string>
  allowNadie?: boolean
  confirmLabel?: string
  confirmVariant?: 'primary' | 'danger' | 'night' | 'success'
  /** Elección con la que arranca (por ejemplo, un voto guardado antes de recargar). */
  initialSelected?: PlayerId | 'nadie' | null
  /** Se llama en cada toque, antes de confirmar (para guardar una elección que se puede cambiar). */
  onSelect?: (targetId: PlayerId | 'nadie') => void
  /** Contenido extra dentro de cada tarjeta (por ejemplo, los votos que tiene). */
  extra?: (id: PlayerId | 'nadie') => ReactNode
  /** Devuelve si la acción salió bien; si no, se puede volver a elegir. */
  onConfirm: (targetId: PlayerId | 'nadie') => Promise<boolean>
}

/** Tarjetas de personajes para elegir a uno, con el botón de confirmar fijo abajo. */
export function PlayerPicker({
  players,
  meId,
  disabledIds,
  hints = {},
  allowNadie,
  confirmLabel = 'Confirmar',
  confirmVariant = 'primary',
  initialSelected = null,
  onSelect,
  extra,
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
      <div className="cards">
        {players.map((p) => {
          const isMe = p.id === meId
          const hint = isMe ? 'vos' : hints[p.id]
          return (
            <button
              key={p.id}
              className="pick"
              disabled={disabledIds.includes(p.id)}
              aria-pressed={selected === p.id}
              onClick={() => setSelected(p.id)}
            >
              <PlayerAvatar player={p} selected={selected === p.id} />
              <span className="pname">{p.name}</span>
              {hint && <span className="hint">{hint}</span>}
              {extra?.(p.id)}
            </button>
          )
        })}
        {allowNadie && (
          <button className="pick" aria-pressed={selected === 'nadie'} onClick={() => setSelected('nadie')}>
            <span className="nadie" aria-hidden>
              ✕
            </span>
            <span className="pname">Nadie</span>
            {extra?.('nadie')}
          </button>
        )}
      </div>
      <Dock>
        <GameButton
          variant={confirmVariant}
          disabled={selected === null}
          loading={sending}
          onClick={async () => {
            if (selected === null) return
            setSending(true)
            if (!(await onConfirm(selected))) setSending(false)
          }}
        >
          {confirmLabel}
        </GameButton>
      </Dock>
    </>
  )
}
