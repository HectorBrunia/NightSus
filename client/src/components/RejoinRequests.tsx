import type { PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'

export function RejoinRequests({ view, game }: { view: PlayerView; game: Game }) {
  if (!view.me.isHost || view.pendingRejoins.length === 0) return null
  return (
    <>
      {view.pendingRejoins.map((r) => (
        <div key={r.requestId} className="notice" role="alert">
          <span>
            <strong>{r.name}</strong> quiere volver desde otro celular.
          </span>
          <span style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-small btn-primary" onClick={() => game.resolveRejoin(r.requestId, true)}>
              Aceptar
            </button>
            <button className="btn btn-small" onClick={() => game.resolveRejoin(r.requestId, false)}>
              Rechazar
            </button>
          </span>
        </div>
      ))}
    </>
  )
}
