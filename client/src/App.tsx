import type { PlayerView } from '@mafioocchi/shared'
import { socket } from './socket'
import { useGame, type Game } from './useGame'
import { Home } from './screens/Home'
import { Lobby } from './screens/Lobby'
import { RejoinRequests } from './components/RejoinRequests'
import { Roster } from './components/Roster'
import { RoleReveal } from './screens/RoleReveal'
import { Night } from './screens/Night'
import { Day } from './screens/Day'
import { Voting } from './screens/Voting'
import { VoteResult } from './screens/VoteResult'
import { Ended } from './screens/Ended'

const DAY_PHASES = new Set(['day', 'voting', 'voteResult', 'ended'])

function Screen({ view, game }: { view: PlayerView; game: Game }) {
  switch (view.phase) {
    case 'lobby':
      return <Lobby view={view} game={game} />
    case 'roles':
      return <RoleReveal view={view} game={game} />
    case 'night':
      return <Night view={view} game={game} />
    case 'day':
      return <Day view={view} game={game} />
    case 'voting':
      return <Voting view={view} game={game} />
    case 'voteResult':
      return <VoteResult view={view} game={game} />
    case 'ended':
      return <Ended view={view} game={game} />
  }
}

export default function App() {
  const game = useGame(socket)
  const { view } = game
  const theme = view && DAY_PHASES.has(view.phase) ? 'theme-day' : 'theme-night'

  return (
    <div className={`app ${theme}`}>
      {view ? (
        <div className="page">
          <header className="topbar">
            <span className="brand">MafioOcchi</span>
            <span>
              Sala {view.code}
              {view.round > 0 && ` · Ronda ${view.round}`}
            </span>
          </header>
          <RejoinRequests view={view} game={game} />
          {!view.me.alive && view.phase !== 'ended' && (
            <div className="notice">Estás muerto. Seguí la partida en silencio.</div>
          )}
          <Screen view={view} game={game} key={`${view.phase}-${view.round}`} />
          {view.phase !== 'lobby' && view.phase !== 'ended' && (
            <details className="roster">
              <summary>Jugadores</summary>
              <Roster view={view} game={game} />
            </details>
          )}
          {view.phase !== 'lobby' && game.error && <p className="error">{game.error}</p>}
        </div>
      ) : (
        <>
          {game.notice && (
            <div className="page" style={{ paddingBottom: 0 }}>
              <div className="notice">
                <span>{game.notice}</span>
                <button className="btn btn-small" onClick={game.clearNotice}>
                  OK
                </button>
              </div>
            </div>
          )}
          <Home game={game} />
        </>
      )}
    </div>
  )
}
