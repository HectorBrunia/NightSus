import type { PlayerView } from '@nightsus/shared'
import { PRELOAD } from './assets'
import { socket } from './socket'
import { useGame, type Game } from './useGame'
import { SprayProvider, useSprays } from './useSprays'
import { Home } from './screens/Home'
import { Lobby } from './screens/Lobby'
import { RoleReveal } from './screens/RoleReveal'
import { Night } from './screens/Night'
import { Day } from './screens/Day'
import { Voting } from './screens/Voting'
import { VoteResult } from './screens/VoteResult'
import { Ended } from './screens/Ended'
import { RejoinRequests } from './components/RejoinRequests'
import { GameNav } from './components/GameNav'
import { LoadingScreen, useImagePreload } from './components/LoadingScreen'
import { VillageBackground, type Theme } from './components/VillageBackground'
import { GameButton } from './components/ui'
import { LeaveButton } from './components/LeaveButton'

/** La ambientación sale del estado real de la partida. */
export function themeFor(view: PlayerView | null): Theme {
  if (!view) return 'night'
  switch (view.phase) {
    case 'lobby':
      return 'tavern'
    case 'day':
    case 'voting':
    case 'voteResult':
      return 'day'
    case 'ended':
      return view.winner?.team === 'pueblo' ? 'day' : 'blood'
    default:
      return 'night'
  }
}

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
  const sprays = useSprays(socket)
  const progress = useImagePreload(PRELOAD)
  const { view } = game
  const theme = themeFor(view)
  const loading = progress < 1

  return (
    <SprayProvider value={sprays.active}>
      <div className="game" data-theme={theme}>
        <VillageBackground theme={theme} />
        {loading ? (
          <LoadingScreen progress={progress} />
        ) : view ? (
          <main className="screen">
            <header className="topbar">
              <span className="row" style={{ gap: 10 }}>
                <LeaveButton view={view} game={game} />
                {view.phase !== 'lobby' && <span className="brand">Night Sus</span>}
              </span>
              <span className="chip">Sala {view.code}</span>
            </header>
            <div className="spacer" style={{ height: 'calc(min(100vw, 560px) * 0.12)' }} />
            <RejoinRequests view={view} game={game} />
            {!view.me.alive && view.phase !== 'ended' && (
              <div className="parchment notice">Fuiste eliminado. Seguí la partida en silencio.</div>
            )}
            <Screen view={view} game={game} key={`${view.phase}-${view.round}`} />
            <GameNav view={view} game={game} sprays={sprays} />
            {view.phase !== 'lobby' && game.error && <p className="error center">{game.error}</p>}
          </main>
        ) : (
          <>
            {game.notice && (
              <div className="screen" style={{ minHeight: 0, paddingBottom: 0 }}>
                <div className="parchment notice">
                  <span>{game.notice}</span>
                  <GameButton variant="secondary" small onClick={game.clearNotice}>
                    OK
                  </GameButton>
                </div>
              </div>
            )}
            <Home game={game} />
          </>
        )}
      </div>
    </SprayProvider>
  )
}
