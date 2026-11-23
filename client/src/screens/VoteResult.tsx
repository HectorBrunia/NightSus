import { ROLE_META, type PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'

export function VoteList({ view }: { view: PlayerView }) {
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  if (!view.lastVote) return null
  return (
    <ul className="list" aria-label="Quién votó a quién">
      {Object.entries(view.lastVote.votes).map(([voter, target]) => (
        <li key={voter} className="row">
          <span className="name">{nameOf(voter)}</span>
          <span>{target === 'nadie' ? 'a nadie' : nameOf(target)}</span>
        </li>
      ))}
    </ul>
  )
}

export function VoteResult({ view, game }: { view: PlayerView; game: Game }) {
  const expelled = view.lastVote?.expelledId ? view.players.find((p) => p.id === view.lastVote!.expelledId) : null
  const role = expelled?.revealedRole ? ROLE_META[expelled.revealedRole]?.name : null

  return (
    <>
      <h1>Resultado</h1>
      {expelled ? (
        <p className="verdict bad">
          Echaron a {expelled.id === view.me.id ? 'vos' : expelled.name}.{role && ` Era ${role.toLowerCase()}.`}
        </p>
      ) : (
        <p className="verdict">No echaron a nadie.</p>
      )}
      <VoteList view={view} />
      {view.me.isHost ? (
        <div className="dock">
          <div>
            <button className="btn btn-primary" onClick={() => game.act({ type: 'continueToNight' })}>
              Ir a la noche
            </button>
          </div>
        </div>
      ) : (
        <p className="muted">El host va a pasar a la noche.</p>
      )}
    </>
  )
}
