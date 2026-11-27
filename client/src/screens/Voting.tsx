import { useState } from 'react'
import type { PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { PlayerPicker } from '../components/PlayerPicker'
import { Progress } from '../components/Progress'

export function Voting({ view, game }: { view: PlayerView; game: Game }) {
  const [confirmed, setConfirmed] = useState(false)
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  const vote = view.myVote

  if (!view.me.alive || confirmed || view.myVoteConfirmed) {
    return (
      <>
        <h1>Votación</h1>
        {vote && <p>Votaste {vote === 'nadie' ? 'a nadie' : `a ${nameOf(vote)}`}.</p>}
        <Progress view={view} label="Confirmaron" />
        <p className="muted">Se cuentan los votos cuando confirmen todos.</p>
      </>
    )
  }

  return (
    <>
      <h1>Votación</h1>
      <h2>¿A quién echan?</h2>
      <p className="muted">
        Podés cambiar tu voto mientras siguen debatiendo. Cuando estés seguro, confirmalo. Se echa a alguien solo si lo
        vota más de la mitad de los vivos.
      </p>
      <PlayerPicker
        players={view.players.filter((p) => p.alive)}
        meId={view.me.id}
        disabledIds={[view.me.id]}
        allowNadie
        initialSelected={vote}
        confirmLabel="Confirmar voto"
        onSelect={(targetId) => game.act({ type: 'vote', targetId })}
        onConfirm={async () => {
          const r = await game.act({ type: 'confirmVote' })
          if (r.ok) setConfirmed(true)
          return r.ok
        }}
      />
      <Progress view={view} label="Confirmaron" />
    </>
  )
}
