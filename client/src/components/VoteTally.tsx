import type { PlayerId, PlayerView } from '@nightsus/shared'
import { avatarSrc } from '../assets'

/** Agrupa los votos en vivo por candidato. */
export function tallyVotes(view: PlayerView): Record<string, PlayerId[]> {
  const out: Record<string, PlayerId[]> = {}
  for (const [voter, target] of Object.entries(view.liveVotes)) (out[target] ??= []).push(voter)
  return out
}

/** "2 votos" + las caritas de quienes votan (con tilde si ya confirmaron). */
export function VoteTally({ view, voters }: { view: PlayerView; voters: PlayerId[] | undefined }) {
  if (!voters?.length) return null
  return (
    <span className="tally">
      <span className="count">
        {voters.length} {voters.length === 1 ? 'voto' : 'votos'}
      </span>
      <span className="voters">
        {voters.map((id) => {
          const p = view.players.find((x) => x.id === id)
          if (!p) return null
          const confirmed = view.confirmedVoters.includes(id)
          return (
            <img
              key={id}
              className={`voter${confirmed ? ' confirmed' : ''}`}
              src={avatarSrc(p.avatarId)}
              alt={p.name}
              title={`${p.name}${confirmed ? ' (confirmado)' : ''}`}
            />
          )
        })}
      </span>
    </span>
  )
}
