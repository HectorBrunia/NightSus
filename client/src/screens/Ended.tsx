import { useMemo } from 'react'
import { ROLE_META, TEAM_NAMES, type PlayerView } from '@nightsus/shared'
import { assets, roleArt } from '../assets'
import type { Game } from '../useGame'
import { PlayerAvatar } from '../components/PlayerAvatar'
import { Dock, GameButton, PhaseBanner } from '../components/ui'

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 9) * 0.18}s`,
        duration: `${2.6 + (i % 5) * 0.4}s`,
        color: ['#e9b554', '#f4dfb7', '#657b45', '#a34232'][i % 4],
      })),
    [],
  )
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <i key={i} style={{ left: p.left, animationDelay: p.delay, animationDuration: p.duration, background: p.color }} />
      ))}
    </div>
  )
}

export function Ended({ view, game }: { view: PlayerView; game: Game }) {
  const team = view.winner?.team ?? ''
  const myTeam = view.me.roleId ? ROLE_META[view.me.roleId]?.team : null
  const won = myTeam === team
  const town = team === 'pueblo'

  return (
    <>
      {town && <Confetti />}
      {town && (
        <div className="bunting" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      )}
      <PhaseBanner kind={town ? 'day' : 'vote'} icon={town ? undefined : assets.icons.farol} title={won ? '¡Ganaste!' : 'Perdiste'} />
      <div className="parchment center stack enter">
        <p className={town ? 'verdict' : 'verdict bad'}>
          {town ? 'El pueblo descubrió a la mafia.' : 'La mafia se adueñó del pueblo.'}
        </p>
        <p className="muted">Ganó {(TEAM_NAMES[team] ?? team).toLowerCase()}.</p>
      </div>
      <section className="parchment stack">
        <h2>Los roles</h2>
        <ul className="plist">
          {view.players.map((p) => (
            <li key={p.id} className={`prow${p.alive ? '' : ' dead'}`}>
              <PlayerAvatar player={p} size="sm" show={{ status: true }} />
              <span className="name">
                {p.name}
                {p.id === view.me.id && ' (vos)'}
              </span>
              {p.revealedRole && (
                <>
                  <img src={roleArt(p.revealedRole)} alt="" width={34} height={34} style={{ objectFit: 'contain' }} />
                  <span className={`tag ${p.revealedRole === 'ladron' ? 'danger' : 'role'}`}>{ROLE_META[p.revealedRole]?.name}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
      <Dock>
        {view.me.isHost ? (
          <GameButton variant="success" onClick={() => game.act({ type: 'playAgain' })}>
            Jugar de nuevo
          </GameButton>
        ) : (
          <p className="center progress">El anfitrión puede arrancar otra partida con la misma sala.</p>
        )}
      </Dock>
    </>
  )
}
