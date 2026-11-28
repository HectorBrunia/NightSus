import type { PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { GameButton } from './ui'

export function RejoinRequests({ view, game }: { view: PlayerView; game: Game }) {
  if (!view.me.isHost || view.pendingRejoins.length === 0) return null
  return (
    <>
      {view.pendingRejoins.map((r) => (
        <div key={r.requestId} className="parchment notice enter" role="alert">
          <span>
            <strong>{r.name}</strong> quiere volver desde otro celular.
          </span>
          <span className="row">
            <GameButton variant="success" small onClick={() => game.resolveRejoin(r.requestId, true)}>
              Aceptar
            </GameButton>
            <GameButton variant="secondary" small onClick={() => game.resolveRejoin(r.requestId, false)}>
              Rechazar
            </GameButton>
          </span>
        </div>
      ))}
    </>
  )
}
