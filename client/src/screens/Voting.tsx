import { useState } from 'react'
import type { PlayerView } from '@nightsus/shared'
import { assets } from '../assets'
import type { Game } from '../useGame'
import { PlayerPicker } from '../components/PlayerPicker'
import { Progress } from '../components/Progress'
import { PhaseBanner } from '../components/ui'
import { tallyVotes, VoteTally } from '../components/VoteTally'

export function Voting({ view, game }: { view: PlayerView; game: Game }) {
  const [confirmed, setConfirmed] = useState(false)
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?'
  const vote = view.myVote
  const banner = <PhaseBanner kind="vote" title="Votación" sub="Asamblea del pueblo" />
  const tally = tallyVotes(view)

  if (!view.me.alive || confirmed || view.myVoteConfirmed) {
    return (
      <>
        {banner}
        <div className="parchment center stack enter">
          {view.me.alive && (
            <div className="urna" aria-hidden>
              <span className="ballot" />
              <img className="box" src={assets.icons.urna} alt="" />
            </div>
          )}
          {vote && <p>Votaste {vote === 'nadie' ? 'a nadie' : `a ${nameOf(vote)}`}.</p>}
          {!view.me.alive && <p>Fuiste eliminado: no votás en esta asamblea.</p>}
          <Progress view={view} label="Confirmaron" />
          <p className="muted">Se cuentan los votos cuando confirmen todos.</p>
        </div>
        <section className="parchment stack">
          <h3>Así viene la votación</h3>
          <ul className="plist">
            {[...view.players.filter((p) => p.alive).map((p) => ({ id: p.id, name: p.name })), { id: 'nadie', name: 'Nadie' }]
              .filter((c) => tally[c.id]?.length)
              .sort((a, b) => tally[b.id].length - tally[a.id].length)
              .map((c) => (
                <li key={c.id} className="prow">
                  <span className="name">{c.name}</span>
                  <VoteTally view={view} voters={tally[c.id]} />
                </li>
              ))}
          </ul>
        </section>
      </>
    )
  }

  return (
    <>
      {banner}
      <div className="parchment center stack">
        <h2>¿A quién debería expulsar el pueblo?</h2>
        <p style={{ fontSize: 15 }}>
          Podés cambiar tu voto mientras siguen debatiendo. Cuando estés seguro, confirmalo. Se expulsa a alguien solo si lo vota
          más de la mitad de los vivos.
        </p>
        <Progress view={view} label="Confirmaron" />
      </div>
      <PlayerPicker
        players={view.players.filter((p) => p.alive)}
        meId={view.me.id}
        disabledIds={[view.me.id]}
        allowNadie
        initialSelected={vote}
        confirmLabel="Confirmar voto"
        confirmVariant="danger"
        onSelect={(targetId) => game.act({ type: 'vote', targetId })}
        extra={(id) => <VoteTally view={view} voters={tally[id]} />}
        onConfirm={async () => {
          const r = await game.act({ type: 'confirmVote' })
          if (r.ok) setConfirmed(true)
          return r.ok
        }}
      />
    </>
  )
}
