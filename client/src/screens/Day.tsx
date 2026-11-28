import { ROLE_META, type PlayerView } from '@nightsus/shared'
import { assets } from '../assets'
import type { Game } from '../useGame'
import { PlayerAvatar } from '../components/PlayerAvatar'
import { Dock, GameButton, PhaseBanner } from '../components/ui'
import { NightReportOverlay } from '../components/NightReportOverlay'

/** Amanecer + plaza: qué pasó a la noche y quiénes siguen en el pueblo. */
export function Day({ view, game }: { view: PlayerView; game: Game }) {
  const killed = view.lastNight?.killedId ? view.players.find((p) => p.id === view.lastNight!.killedId) : null
  const killedRole = killed?.revealedRole ? ROLE_META[killed.revealedRole]?.name : null
  const alive = view.players.filter((p) => p.alive)
  const dead = view.players.filter((p) => !p.alive)

  return (
    <>
      <div className="dawn" aria-hidden>
        <img src={assets.icons.sol} alt="" />
      </div>
      <NightReportOverlay report={view.myNightReport} />
      <PhaseBanner kind="day" title="Día" sub={`Ronda ${view.round} · ${alive.length} vivos`} />

      <div className="parchment center stack reveal-in" role="status">
        {killed ? (
          <>
            <p>El pueblo despierta. Sin embargo, uno de sus habitantes no regresó anoche…</p>
            <PlayerAvatar player={killed} size="lg" className="desaturate" />
            <p className="verdict bad">{killed.id === view.me.id ? 'Te eliminaron a vos.' : `${killed.name} fue eliminado.`}</p>
            {killedRole && (
              <p>
                Era <strong>{killedRole}</strong>.
              </p>
            )}
          </>
        ) : (
          <p className="verdict">Contra todo pronóstico, todos los habitantes sobrevivieron a la noche.</p>
        )}
      </div>

      <section className="parchment stack">
        <h3>¡Es momento de discutir!</h3>
        <p>Conversen en la mesa, analicen las pistas y decidan a quién votar.</p>
        <div className="cards" style={{ marginTop: 6 }}>
          {alive.map((p) => (
            <div key={p.id} className="stack" style={{ alignItems: 'center', gap: 4 }}>
              <PlayerAvatar player={p} show={{ status: true }} />
              <span style={{ fontWeight: 800, fontSize: 14 }}>{p.name}</span>
            </div>
          ))}
        </div>
      </section>

      {dead.length > 0 && (
        <section className="parchment stack graveyard">
          <h3>En el cementerio</h3>
          <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
            {dead.map((p) => (
              <div key={p.id} className="stack" style={{ alignItems: 'center', gap: 2 }}>
                <PlayerAvatar player={p} size="sm" show={{ status: true }} />
                <span style={{ fontSize: 12, fontWeight: 800 }}>{p.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <Dock>
        {view.me.isHost ? (
          <GameButton variant="danger" onClick={() => game.act({ type: 'openVoting' })}>
            Abrir votación
          </GameButton>
        ) : (
          <p className="center progress">Cuando estén listos, el anfitrión abre la votación.</p>
        )}
      </Dock>
    </>
  )
}
