import { ROLE_META, type PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'

export function Day({ view, game }: { view: PlayerView; game: Game }) {
  const killed = view.lastNight?.killedId ? view.players.find((p) => p.id === view.lastNight!.killedId) : null
  const killedRole = killed?.revealedRole ? ROLE_META[killed.revealedRole]?.name : null

  return (
    <>
      <h1>Se hizo de día</h1>
      {killed ? (
        <p className="verdict bad">
          Esta noche mataron a {killed.id === view.me.id ? 'vos' : killed.name}.
          {killedRole && ` Era ${killedRole.toLowerCase()}.`}
        </p>
      ) : (
        <p className="verdict">Esta noche no murió nadie.</p>
      )}
      <p>Debatan en la mesa quién puede ser ladrón. Cuando estén listos, el host abre la votación.</p>
      {view.me.isHost && (
        <div className="dock">
          <div>
            <button className="btn btn-primary" onClick={() => game.act({ type: 'openVoting' })}>
              Abrir votación
            </button>
          </div>
        </div>
      )}
    </>
  )
}
