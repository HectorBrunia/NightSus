import type { PlayerView } from '@mafioocchi/shared'
import { socket } from './socket'
import { useGame, type Game } from './useGame'
import { Home } from './screens/Home'
import { Lobby } from './screens/Lobby'
import { RejoinRequests } from './components/RejoinRequests'

const DAY_PHASES = new Set(['day', 'voting', 'voteResult', 'ended'])

function Screen({ view, game }: { view: PlayerView; game: Game }) {
  switch (view.phase) {
    case 'lobby':
      return <Lobby view={view} game={game} />
    default:
      return <p className="muted">La partida está en curso.</p>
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
          <Screen view={view} game={game} />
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
