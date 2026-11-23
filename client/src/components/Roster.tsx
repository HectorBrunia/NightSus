import type { PlayerView } from '@mafioocchi/shared'
import { ROLE_META } from '@mafioocchi/shared'
import type { Game } from '../useGame'

/** Lista de jugadores. El host puede sacar a alguien (por ejemplo, si se fue). */
export function Roster({ view, game }: { view: PlayerView; game: Game }) {
  const kick = (id: string, name: string) => {
    const msg =
      view.phase === 'lobby'
        ? `¿Sacar a ${name} de la sala?`
        : `¿Sacar a ${name} de la partida? Va a contar como muerto.`
    if (window.confirm(msg)) game.act({ type: 'kick', targetId: id })
  }
  return (
    <ul className="list">
      {view.players.map((p) => (
        <li key={p.id} className={`row${p.alive ? '' : ' dead'}`}>
          <span className={`dot${p.connected ? '' : ' off'}`} aria-label={p.connected ? 'conectado' : 'desconectado'} />
          <span className="name">
            {p.name}
            {p.id === view.me.id && ' (vos)'}
          </span>
          {p.revealedRole && p.id !== view.me.id && <span className="tag">{ROLE_META[p.revealedRole]?.name}</span>}
          {p.isHost && <span className="tag">host</span>}
          {view.me.isHost && p.id !== view.me.id && p.alive && view.phase !== 'ended' && (
            <button className="btn btn-small btn-danger" onClick={() => kick(p.id, p.name)}>
              Sacar
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
