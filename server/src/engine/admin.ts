import type { PlayerId } from '@nightsus/shared'
import { advanceVoting } from './day'
import { advanceRoles } from './lobby'
import { advanceNight } from './night'
import { getRole } from './roles/registry'
import { fail, findPlayer, ok, type GameState, type Result, type Rng } from './types'
import { applyWinner } from './win'

export function kickPlayer(s: GameState, actorId: PlayerId, targetId: PlayerId, rng: Rng): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  const target = findPlayer(s, targetId)
  if (!target || targetId === actorId) return fail('INVALID_TARGET')
  const next = structuredClone(s)
  if (next.phase === 'lobby') {
    next.players = next.players.filter((p) => p.id !== targetId)
    return ok(next)
  }
  if (!target.alive || next.phase === 'ended') return fail('INVALID_TARGET')
  findPlayer(next, targetId)!.alive = false
  delete next.nightActions[targetId]
  delete next.votes[targetId]
  // Quien había elegido al sacado vuelve a elegir. Excepción: acciones con efecto
  // inmediato (el policía ya vio su resultado) quedan como están.
  for (const [actor, t] of Object.entries(next.nightActions)) {
    const role = findPlayer(next, actor)!.roleId
    if (t === targetId && !(role && getRole(role).night?.onSubmit)) delete next.nightActions[actor]
  }
  for (const [actor, t] of Object.entries(next.votes)) if (t === targetId) delete next.votes[actor]
  next.confirmedVotes = next.confirmedVotes.filter((id) => id !== targetId && id in next.votes)
  next.readyIds = next.readyIds.filter((id) => id !== targetId)
  applyWinner(next)
  return ok(maybeAdvance(next, rng))
}

/** Si la fase actual ya no espera a ningún vivo, avanza. Muta y devuelve `s`. */
export function maybeAdvance(s: GameState, rng: Rng): GameState {
  switch (s.phase) {
    case 'roles':
      return advanceRoles(s)
    case 'night':
      return advanceNight(s, rng)
    case 'voting':
      return advanceVoting(s)
    default:
      return s
  }
}

export function setConnected(s: GameState, playerId: PlayerId, connected: boolean): GameState {
  const next = structuredClone(s)
  const p = findPlayer(next, playerId)
  if (p) p.connected = connected
  return next
}

export function transferHost(s: GameState): GameState {
  const candidate = s.players
    .filter((p) => p.connected && p.id !== s.hostId)
    .sort((a, b) => a.joinOrder - b.joinOrder)[0]
  if (!candidate) return s
  const next = structuredClone(s)
  next.hostId = candidate.id
  return next
}
