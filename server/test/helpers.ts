import type { GameState } from '../src/engine/types'
import { createRoom, joinRoom } from '../src/engine/lobby'
import { submitNightAction } from '../src/engine/night'
import { mulberry32 } from '../src/engine/rng'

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

export const DEFAULT_ROLES: Record<string, string> = { L1: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo', U3: 'pueblo' }

/** Partida en fase noche, ronda 1, con roles fijos (el primero es host). */
export function setupNight(roles: Record<string, string> = DEFAULT_ROLES): GameState {
  const ids = Object.keys(roles)
  const s = createRoom('ABCD', { id: ids[0], name: ids[0] })
  s.players = ids.map((id, i) => ({ id, name: id, roleId: roles[id], alive: true, connected: true, joinOrder: i, avatarId: 'panadera', lobbyReady: false }))
  s.phase = 'night'
  s.round = 1
  return s
}

export function killed(s: GameState, ...ids: string[]): GameState {
  for (const id of ids) s.players.find((p) => p.id === id)!.alive = false
  return s
}

export function playNight(s: GameState, actions: Record<string, string>, seed = 1): GameState {
  const rng = mulberry32(seed)
  for (const [actor, target] of Object.entries(actions)) s = unwrap(submitNightAction(s, actor, target, rng))
  return s
}

export function isAlive(s: GameState, id: string): boolean {
  return s.players.find((p) => p.id === id)!.alive
}
