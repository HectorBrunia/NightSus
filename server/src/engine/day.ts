import type { PlayerId } from '@mafioocchi/shared'
import { fail, findPlayer, ok, type GameState, type Result } from './types'
import { applyWinner } from './win'

export function openVoting(s: GameState, actorId: PlayerId): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  if (s.phase !== 'day') return fail('WRONG_PHASE')
  const next = structuredClone(s)
  next.phase = 'voting'
  next.votes = {}
  return ok(next)
}

export function castVote(s: GameState, actorId: PlayerId, targetId: PlayerId | 'nadie'): Result {
  if (s.phase !== 'voting') return fail('WRONG_PHASE')
  const actor = findPlayer(s, actorId)
  if (!actor) return fail('NOT_IN_GAME')
  if (!actor.alive) return fail('DEAD_PLAYER')
  if (actorId in s.votes) return fail('ALREADY_ACTED')
  if (targetId !== 'nadie') {
    const target = findPlayer(s, targetId)
    if (!target || !target.alive || targetId === actorId) return fail('INVALID_TARGET')
  }
  const next = structuredClone(s)
  next.votes[actorId] = targetId
  return ok(advanceVoting(next))
}

export function votingPending(s: GameState): PlayerId[] {
  return s.players.filter((p) => p.alive && !(p.id in s.votes)).map((p) => p.id)
}

/** Si votaron todos los vivos, resuelve. Muta y devuelve `s`. */
export function advanceVoting(s: GameState): GameState {
  return s.phase === 'voting' && votingPending(s).length === 0 ? resolveVote(s) : s
}

export function resolveVote(s: GameState): GameState {
  const aliveCount = s.players.filter((p) => p.alive).length
  const tally: Record<string, number> = {}
  for (const t of Object.values(s.votes)) if (t !== 'nadie') tally[t] = (tally[t] ?? 0) + 1
  const expelledId = Object.keys(tally).find((id) => tally[id] > aliveCount / 2) ?? null
  if (expelledId) findPlayer(s, expelledId)!.alive = false
  s.lastVote = { votes: s.votes, expelledId }
  s.votes = {}
  s.phase = 'voteResult'
  return applyWinner(s)
}

export function continueToNight(s: GameState, actorId: PlayerId): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  if (s.phase !== 'voteResult') return fail('WRONG_PHASE')
  const next = structuredClone(s)
  next.phase = 'night'
  next.round += 1
  return ok(next)
}

export function playAgain(s: GameState, actorId: PlayerId): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  if (s.phase !== 'ended') return fail('WRONG_PHASE')
  const next = structuredClone(s)
  for (const p of next.players) {
    p.roleId = null
    p.alive = true
  }
  Object.assign(next, {
    phase: 'lobby',
    round: 0,
    readyIds: [],
    nightActions: {},
    votes: {},
    lastNight: null,
    lastVote: null,
    lastDoctorTarget: null,
    policeResults: [],
    winner: null,
  } satisfies Partial<GameState>)
  return ok(next)
}
