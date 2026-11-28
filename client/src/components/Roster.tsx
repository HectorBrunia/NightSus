import { motion, AnimatePresence } from 'motion/react'
import { ROLE_META, type PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { PlayerAvatar } from './PlayerAvatar'
import { GameButton } from './ui'

/** Lista de jugadores con estado. El host puede sacar a alguien (por ejemplo, si se fue). */
export function Roster({ view, game, lobby }: { view: PlayerView; game: Game; lobby?: boolean }) {
  const kick = (id: string, name: string) => {
    const msg = lobby ? `¿Sacar a ${name} de la sala?` : `¿Sacar a ${name} de la partida? Va a contar como eliminado.`
    if (window.confirm(msg)) game.act({ type: 'kick', targetId: id })
  }
  return (
    <ul className="plist">
      <AnimatePresence initial={false}>
        {view.players.map((p) => (
          <motion.li
            key={p.id}
            layout
            initial={{ opacity: 0, x: -24, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className={`prow${p.alive ? '' : ' dead'}`}
          >
            <PlayerAvatar player={p} size="sm" show={{ host: true, status: !lobby }} />
            <span className="name">
              {p.name}
              {p.id === view.me.id && ' (vos)'}
            </span>
            {lobby && !p.isHost && <span className={`tag ${p.ready ? 'ok' : 'wait'}`}>{p.ready ? 'Listo' : 'Esperando…'}</span>}
            {lobby && p.isHost && <span className="tag wait">Anfitrión</span>}
            {!lobby && p.revealedRole && p.id !== view.me.id && <span className="tag role">{ROLE_META[p.revealedRole]?.name}</span>}
            {!lobby && !p.connected && p.alive && <span className="tag wait">Desconectado</span>}
            {view.me.isHost && p.id !== view.me.id && p.alive && view.phase !== 'ended' && (
              <GameButton variant="ghost" small onClick={() => kick(p.id, p.name)} aria-label={`Sacar a ${p.name}`}>
                Sacar
              </GameButton>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
