import type { GameState } from '../src/engine/types'
import { createRoom, joinRoom } from '../src/engine/lobby'

export function unwrap(r: { ok: true; state: GameState } | { ok: false; error: string }): GameState {
  if (!r.ok) throw new Error(`esperaba ok, vino ${r.error}`)
  return r.state
}

/** Sala en lobby con jugadores p1..pn (p1 es host). */
export function lobbyWith(n: number): GameState {
  let s = createRoom('ABCD', { id: 'p1', name: 'Jugador1' })
  for (let i = 2; i <= n; i++) s = unwrap(joinRoom(s, { id: `p${i}`, name: `Jugador${i}` }))
  return s
}
