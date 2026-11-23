import { useState } from 'react'
import { ROLE_META, type PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'
import { Progress } from '../components/Progress'

export function RoleReveal({ view, game }: { view: PlayerView; game: Game }) {
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false)
  const role = view.me.roleId ? ROLE_META[view.me.roleId] : null
  const mates = view.players.filter((p) => view.teammates.includes(p.id)).map((p) => p.name)

  return (
    <>
      <h1>Tu rol</h1>
      <p className="muted">Que nadie más vea tu pantalla.</p>
      {shown ? (
        <div className="role-card">
          <div className="role-name">{role?.name}</div>
          <p>{role?.description}</p>
          {mates.length > 0 && <p>Tus compañeros: {mates.join(', ')}.</p>}
        </div>
      ) : (
        <button className="btn" onClick={() => setShown(true)}>
          Tocá para ver tu rol
        </button>
      )}
      {ready ? (
        <Progress view={view} label="Esperando a los demás" />
      ) : (
        <div className="dock">
          <div>
            <button
              className="btn btn-primary"
              disabled={!shown}
              onClick={async () => {
                const r = await game.act({ type: 'ready' })
                if (r.ok) setReady(true)
              }}
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </>
  )
}
