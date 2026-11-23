import { ROLE_META, TEAM_NAMES, type PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'

export function Ended({ view, game }: { view: PlayerView; game: Game }) {
  const team = view.winner?.team ?? ''
  const myTeam = view.me.roleId ? ROLE_META[view.me.roleId]?.team : null
  const won = myTeam === team

  return (
    <>
      <h1>{won ? 'Ganaste' : 'Perdiste'}</h1>
      <p className="verdict">Ganaron {(TEAM_NAMES[team] ?? team).toLowerCase()}.</p>
      <h2>Los roles</h2>
      <ul className="list">
        {view.players.map((p) => (
          <li key={p.id} className={`row${p.alive ? '' : ' dead'}`}>
            <span className="name">
              {p.name}
              {p.id === view.me.id && ' (vos)'}
            </span>
            <span>{p.revealedRole ? ROLE_META[p.revealedRole]?.name : ''}</span>
          </li>
        ))}
      </ul>
      {view.me.isHost ? (
        <div className="dock">
          <div>
            <button className="btn btn-primary" onClick={() => game.act({ type: 'playAgain' })}>
              Jugar de nuevo
            </button>
          </div>
        </div>
      ) : (
        <p className="muted">El host puede arrancar otra partida con la misma sala.</p>
      )}
    </>
  )
}
