import { useState } from 'react'
import type { Game } from '../useGame'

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
      <div className="page">
        <h2>Esperando que el host te acepte…</h2>
        <p className="muted">Pedile que mire su celular.</p>
      </div>
    )
  }

  const canJoin = name.trim() && code.trim().length === 4

  return (
    <div className="page">
      <h1>MafioOcchi</h1>
      <p className="muted">El Mafia de siempre, con un celular por jugador. El debate sigue siendo en la mesa.</p>

      <div className="field">
        <label htmlFor="name">Tu nombre</label>
        <input id="name" className="input" value={name} maxLength={20} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
      </div>

      {!invited && (
        <>
          <button className="btn btn-primary" disabled={!name.trim()} onClick={() => game.create(name)}>
            Crear sala
          </button>
          <p className="or">o entrá a la de un amigo</p>
        </>
      )}

      <div className="field">
        <label htmlFor="code">Código de sala</label>
        <input
          id="code"
          className="input input-code"
          value={code}
          maxLength={4}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
      </div>
      <button className={invited ? 'btn btn-primary' : 'btn'} disabled={!canJoin} onClick={() => game.join(code, name)}>
        Unirse
      </button>

      {game.lastError === 'GAME_IN_PROGRESS' ? (
        <>
          <p className="error">La partida ya empezó. Si ya estabas jugando, podés volver a tu lugar.</p>
          <button className="btn" onClick={() => game.requestRejoin(code, name)}>
            Volver como {name.trim()}
          </button>
        </>
      ) : (
        game.error && <p className="error">{game.error}</p>
      )}
    </div>
  )
}
