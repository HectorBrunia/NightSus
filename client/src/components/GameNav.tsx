import { useState } from 'react'
import { Smile, Users, ScrollText } from 'lucide-react'
import { SPRAY_IDS, SPRAY_NAMES, ERROR_MESSAGES, type PlayerView } from '@nightsus/shared'
import { spraySrc } from '../assets'
import type { Game } from '../useGame'
import type { Sprays } from '../useSprays'
import { BottomSheet } from './ui'
import { Roster } from './Roster'
import { RoleCard } from './RoleCard'

/** Reacciones permitidas: no de noche ni al ver el rol, y los eliminados solo en el lobby o al final. */
export function canSpray(view: PlayerView): boolean {
  if (view.phase === 'night' || view.phase === 'roles') return false
  return view.me.alive || view.phase === 'lobby' || view.phase === 'ended'
}

export function SprayPicker({ sprays, open, onClose }: { sprays: Sprays; open: boolean; onClose: () => void }) {
  return (
    <BottomSheet title="Reacciones" open={open} onClose={onClose}>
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
  const [open, setOpen] = useState<'players' | 'sprays' | 'role' | null>(null)
  const close = () => setOpen(null)
  // En 'roles' la carta se descubre en la pantalla; acá recién después.
  const inGame = view.phase !== 'lobby' && view.phase !== 'roles'
  return (
    <>
      <nav className="navbar" aria-label="Acciones">
        <button className="icon-btn" onClick={() => setOpen('players')}>
          <Users size={20} /> Jugadores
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
      <SprayPicker sprays={sprays} open={open === 'sprays'} onClose={close} />
      <BottomSheet title="Tu rol" open={open === 'role'} onClose={close}>
        <p className="muted center" style={{ marginBottom: 12 }}>Que nadie más vea tu pantalla.</p>
        <RoleCard roleId={view.me.roleId} flipped />
      </BottomSheet>
    </>
  )
}
