import { useState } from 'react'
import type { PlayerView } from '@mafioocchi/shared'
import type { Game } from '../useGame'
import { PlayerPicker } from '../components/PlayerPicker'
import { Progress } from '../components/Progress'

export function Voting({ view, game }: { view: PlayerView; game: Game }) {
  const [submitted, setSubmitted] = useState(false)
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  const vote = view.myVote

  if (!view.me.alive || submitted || vote !== null) {
    return (
      <>
        <h1>Votación</h1>
        {vote && <p>Votaste {vote === 'nadie' ? 'a nadie' : `a ${nameOf(vote)}`}.</p>}
        <Progress view={view} label="Votaron" />
        <p className="muted">Se echa a alguien solo si lo vota más de la mitad de los vivos.</p>
      </>
    )
  }

  return (
    <>
      <h1>Votación</h1>
      <h2>¿A quién echan?</h2>
      <p className="muted">Hace falta más de la mitad de los votos de los vivos. Si no, no se echa a nadie.</p>
      <PlayerPicker
        players={view.players.filter((p) => p.alive)}
        meId={view.me.id}
        disabledIds={[view.me.id]}
        allowNadie
        confirmLabel="Votar"
        onConfirm={async (targetId) => {
          const r = await game.act({ type: 'vote', targetId })
          if (r.ok) setSubmitted(true)
          return r.ok
        }}
      />
    </>
  )
}
