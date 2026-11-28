import { useState } from 'react'
import type { PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { Progress } from '../components/Progress'
import { RoleCard } from '../components/RoleCard'
import { Dock, GameButton, PhaseBanner } from '../components/ui'

export function RoleReveal({ view, game }: { view: PlayerView; game: Game }) {
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState(false)
  const mates = view.players.filter((p) => view.teammates.includes(p.id)).map((p) => p.name)

  return (
    <>
      <PhaseBanner kind="wood" title="Tu rol" sub="Que nadie más vea tu pantalla" />
      <RoleCard roleId={view.me.roleId} flipped={shown} onFlip={() => setShown(true)} />
      {shown && mates.length > 0 && (
        <p className="parchment center enter">
          Tus cómplices: <strong>{mates.join(', ')}</strong>
        </p>
      )}
      {ready ? (
        <div className="parchment center">
          <Progress view={view} label="Esperando a los demás" />
        </div>
      ) : (
        <Dock>
          <GameButton
            variant="success"
            disabled={!shown}
            onClick={async () => {
              const r = await game.act({ type: 'ready' })
              if (r.ok) setReady(true)
            }}
          >
            Listo
          </GameButton>
        </Dock>
      )}
    </>
  )
}
