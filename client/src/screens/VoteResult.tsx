import { ArrowRight } from 'lucide-react'
import { ROLE_META, type PlayerView } from '@nightsus/shared'
import type { Game } from '../useGame'
import { PlayerAvatar } from '../components/PlayerAvatar'
import { Dock, GameButton, PhaseBanner } from '../components/ui'

export function VoteList({ view }: { view: PlayerView }) {
  const byId = (id: string) => view.players.find((p) => p.id === id)
  if (!view.lastVote) return null
  return (
    <ul className="plist" aria-label="Quién votó a quién">
      {Object.entries(view.lastVote.votes).map(([voter, target]) => {
        const v = byId(voter)
        const t = target === 'nadie' ? null : byId(target)
        return (
          <li key={voter} className="prow">
            {v && <PlayerAvatar player={v} size="sm" />}
            <span className="name">{v?.name ?? '?'}</span>
            <ArrowRight size={18} aria-label="votó a" style={{ flex: "none", color: "var(--wood)" }} />
            {t ? <PlayerAvatar player={t} size="sm" /> : <span className="tag wait">a nadie</span>}
            {t && <span style={{ fontWeight: 800, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</span>}
          </li>
        )
      })}
    </ul>
  )
}

export function VoteResult({ view, game }: { view: PlayerView; game: Game }) {
  const expelled = view.lastVote?.expelledId ? view.players.find((p) => p.id === view.lastVote!.expelledId) : null
  const role = expelled?.revealedRole ? ROLE_META[expelled.revealedRole]?.name : null

  return (
    <>
      <PhaseBanner kind="vote" title="Resultado" />
      <div className="parchment center stack enter" role="status">
        {expelled ? (
          <>
            <div style={{ position: 'relative', alignSelf: 'center', marginBottom: 22 }}>
              <PlayerAvatar player={expelled} size="xl" className="desaturate" />
              <div style={{ position: 'absolute', left: '50%', bottom: -6, transform: 'translateX(-50%)' }}>
                <span className="stamp">EXPULSADO</span>
              </div>
            </div>
            <p className="verdict bad">
              {expelled.id === view.me.id ? 'Te expulsaron del pueblo.' : `${expelled.name} fue expulsado del pueblo.`}
            </p>
            {role ? (
              <p>
                Su rol era: <strong style={{ color: 'var(--mafia)' }}>{role}</strong>.
              </p>
            ) : (
              <p className="muted">Su rol queda en secreto.</p>
            )}
          </>
        ) : (
          <>
            <div className="tomb" aria-hidden style={{ opacity: 0.35 }}>
              ?
            </div>
            <p className="verdict">El pueblo no se puso de acuerdo. Nadie fue expulsado.</p>
          </>
        )}
      </div>
      <section className="parchment stack">
        <h3>Quién votó a quién</h3>
        <VoteList view={view} />
      </section>
      <Dock>
        {view.me.isHost ? (
          <GameButton variant="night" onClick={() => game.act({ type: 'continueToNight' })}>
            Ir a la noche
          </GameButton>
        ) : (
          <p className="center progress">El anfitrión va a pasar a la noche.</p>
        )}
      </Dock>
    </>
  )
}
