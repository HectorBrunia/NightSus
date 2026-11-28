import type { PlayerId } from '@nightsus/shared'
import { getRole, type NightContext } from './roles/registry'
import { mark } from './roles/types'
import { fail, findPlayer, ok, type GameState, type Result, type Rng } from './types'
import { applyWinner } from './win'

export function submitNightAction(s: GameState, actorId: PlayerId, targetId: PlayerId, rng: Rng): Result {
  if (s.phase !== 'night') return fail('WRONG_PHASE')
  const actor = findPlayer(s, actorId)
  if (!actor) return fail('NOT_IN_GAME')
  if (!actor.alive) return fail('DEAD_PLAYER')
  if (actorId in s.nightActions) return fail('ALREADY_ACTED')
  const hook = getRole(actor.roleId!).night
  if (!hook) return fail('WRONG_PHASE')
  if (!findPlayer(s, targetId) || !hook.validTarget(s, actorId, targetId)) return fail('INVALID_TARGET')
  const next = structuredClone(s)
  next.nightActions[actorId] = targetId
  hook.onSubmit?.(next, actorId, targetId)
  return ok(advanceNight(next, rng))
}

export function nightPending(s: GameState): PlayerId[] {
  return s.players.filter((p) => p.alive && !(p.id in s.nightActions)).map((p) => p.id)
}

/** Si todos los vivos actuaron, resuelve la noche. Muta y devuelve `s`. */
export function advanceNight(s: GameState, rng: Rng): GameState {
  return s.phase === 'night' && nightPending(s).length === 0 ? resolveNight(s, rng) : s
}

export function resolveNight(s: GameState, rng: Rng): GameState {
  const ctx: NightContext = { state: structuredClone(s), protectedIds: [], killVotes: {}, deaths: [], rng, report: {} }
  const actors = ctx.state.players.filter((p) => p.alive && p.id in s.nightActions)
  const roleIds = [...new Set(actors.map((p) => p.roleId!))]
    .filter((id) => getRole(id).night)
    .sort((a, b) => getRole(a).night!.priority - getRole(b).night!.priority)
  for (const roleId of roleIds) {
    const hook = getRole(roleId).night!
    for (const p of actors.filter((a) => a.roleId === roleId)) hook.apply(ctx, p.id, s.nightActions[p.id])
    hook.resolve?.(ctx)
  }
  const next = ctx.state
  for (const id of ctx.deaths) {
    findPlayer(next, id)!.alive = false
    mark(ctx, id, 'killed')
  }
  next.lastNightReport = ctx.report
  next.lastNight = { killedId: ctx.deaths[0] ?? null }
  next.nightActions = {}
  next.phase = 'day'
  return applyWinner(next)
}
