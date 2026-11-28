import { useState } from 'react'
import { DoorOpen, Plus } from 'lucide-react'
import type { Game } from '../useGame'
import { GameButton } from '../components/ui'

function initialCode(): string {
  try {
    return new URLSearchParams(location.search).get('sala')?.toUpperCase() ?? ''
  } catch {
    return ''
  }
}

export function Home({ game }: { game: Game }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState(initialCode)
  const invited = initialCode() !== ''

  if (game.rejoinPending) {
    return (
      <div className="screen">
        <div className="spacer" />
        <div className="parchment center stack enter">
          <h2>Esperando al anfitrión…</h2>
          <p>Pedile que mire su celular y acepte tu regreso.</p>
        </div>
      </div>
    )
  }

  const canJoin = name.trim() && code.trim().length === 4

  return (
    <div className="screen">
      <div className="spacer" />
      <div className="enter">
        <div className="wood sign">
          <h1>Night Sus</h1>
          <p>Juego de deducción del pueblo</p>
        </div>
        <div className="sign-posts" aria-hidden>
          <span />
          <span />
        </div>
      </div>

      <div className="parchment stack enter">
        <p className="center">Un celular por jugador. El debate, en la mesa.</p>
        <div className="field">
          <label htmlFor="name">Tu nombre</label>
          <input
            id="name"
            className="ginput"
            value={name}
            maxLength={20}
            autoComplete="nickname"
            placeholder="¿Cómo te llaman en el pueblo?"
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {!invited && (
          <GameButton variant="success" disabled={!name.trim()} onClick={() => game.create(name)}>
            <Plus size={20} /> Crear sala
          </GameButton>
        )}

        <div className="field">
          <label htmlFor="code">{invited ? 'Te invitaron a la sala' : 'o entrá a la sala de un amigo'}</label>
          <input
            id="code"
            className="ginput code"
            value={code}
            maxLength={4}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABCD"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>
        <GameButton variant={invited ? 'success' : 'secondary'} disabled={!canJoin} onClick={() => game.join(code, name)}>
          <DoorOpen size={20} /> Unirse a la sala
        </GameButton>

        {game.lastError === 'GAME_IN_PROGRESS' ? (
          <>
            <p className="error">La partida ya empezó. Si ya estabas jugando, podés volver a tu lugar.</p>
            <GameButton variant="secondary" onClick={() => game.requestRejoin(code, name)}>
              Volver como {name.trim()}
            </GameButton>
          </>
        ) : (
          game.error && <p className="error">{game.error}</p>
        )}
      </div>
    </div>
  )
}
