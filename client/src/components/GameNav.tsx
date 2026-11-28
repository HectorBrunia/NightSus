import { useEffect, useState } from 'react'
import { MessageCircle, Smile, Users, ScrollText } from 'lucide-react'
import { SPRAY_IDS, SPRAY_NAMES, ERROR_MESSAGES, type PlayerView } from '@nightsus/shared'
import { spraySrc } from '../assets'
import type { Game } from '../useGame'
import type { Sprays } from '../useSprays'
import { BottomSheet } from './ui'
import { Roster } from './Roster'
import { RoleCard } from './RoleCard'
import { ChatPanel } from './ChatSheet'

/** Eliminado con la partida en curso: habla y reacciona solo con otros eliminados. */
export function isGhost(view: PlayerView): boolean {
  return !view.me.alive && view.phase !== 'lobby' && view.phase !== 'ended'
}

/** Reacciones permitidas: nunca al ver el rol; de noche, solo los fantasmas. */
export function canSpray(view: PlayerView): boolean {
  if (view.phase === 'roles') return false
  if (view.phase === 'night') return isGhost(view)
  return true
}

export function SprayPicker({ sprays, open, onClose, ghost }: { sprays: Sprays; open: boolean; onClose: () => void; ghost?: boolean }) {
  return (
    <BottomSheet title={ghost ? 'Reacciones fantasma' : 'Reacciones'} open={open} onClose={onClose}>
      {ghost && (
        <p className="muted center" style={{ marginBottom: 10 }}>
          Solo las ven los otros eliminados.
        </p>
      )}
      <div className="sprays-grid">
        {SPRAY_IDS.map((id) => (
          <button
            key={id}
            className="spray-btn"
            disabled={sprays.coolingDown}
            onClick={() => {
              sprays.send(id)
              onClose()
            }}
          >
            <img src={spraySrc(id) ?? ''} alt="" />
            {SPRAY_NAMES[id]}
          </button>
        ))}
      </div>
      {sprays.error && <p className="error center" style={{ marginTop: 10 }}>{ERROR_MESSAGES[sprays.error]}</p>}
    </BottomSheet>
  )
}

/** Navegación inferior: jugadores, reacciones y volver a mirar el rol propio. */
export function GameNav({ view, game, sprays }: { view: PlayerView; game: Game; sprays: Sprays }) {
  const [open, setOpen] = useState<'players' | 'sprays' | 'role' | 'chat' | null>(null)
  const close = () => setOpen(null)
  // Mensajes sin leer: los que llegaron mientras el chat estaba cerrado.
  const [seen, setSeen] = useState(view.chat.length)
  useEffect(() => {
    if (open === 'chat') setSeen(view.chat.length)
  }, [open, view.chat.length])
  const unread = Math.max(0, view.chat.length - seen)
  const ghost = isGhost(view)
  // En 'roles' la carta se descubre en la pantalla; acá recién después.
  const inGame = view.phase !== 'lobby' && view.phase !== 'roles'
  return (
    <>
      <nav className="navbar" aria-label="Acciones">
        <button className="icon-btn" onClick={() => setOpen('players')}>
          <Users size={20} /> Jugadores
        </button>
        <button className="icon-btn" onClick={() => setOpen('chat')} aria-label={unread ? `Chat, ${unread} sin leer` : 'Chat'}>
          <MessageCircle size={20} /> Chat
          {unread > 0 && <span className="unread">{unread > 9 ? '9+' : unread}</span>}
        </button>
        {canSpray(view) && (
          <button className="icon-btn" onClick={() => setOpen('sprays')} disabled={sprays.coolingDown}>
            <Smile size={20} /> Reaccionar
          </button>
        )}
        {inGame && view.me.roleId && (
          <button className="icon-btn" onClick={() => setOpen('role')}>
            <ScrollText size={20} /> Mi rol
          </button>
        )}
      </nav>
      <BottomSheet title={`Jugadores (${view.players.filter((p) => p.alive).length} vivos)`} open={open === 'players'} onClose={close}>
        <Roster view={view} game={game} lobby={view.phase === 'lobby'} />
      </BottomSheet>
      <SprayPicker sprays={sprays} open={open === 'sprays'} onClose={close} ghost={ghost} />
      <BottomSheet title={ghost ? 'Chat · cementerio' : 'Chat del pueblo'} open={open === 'chat'} onClose={close}>
        <ChatPanel messages={view.chat} meId={view.me.id} ghost={ghost} send={game.sendChat} />
      </BottomSheet>
      <BottomSheet title="Tu rol" open={open === 'role'} onClose={close}>
        <p className="muted center" style={{ marginBottom: 12 }}>Que nadie más vea tu pantalla.</p>
        <RoleCard roleId={view.me.roleId} flipped />
      </BottomSheet>
    </>
  )
}
