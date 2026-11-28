import { pick } from '../rng'
import { isAliveId, mark, type RoleDefinition } from './types'

export const ladron: RoleDefinition = {
  id: 'ladron',
  team: 'ladrones',
  knowsTeammates: true,
  night: {
    priority: 50,
    validTarget: (s, _actor, target) =>
      isAliveId(s, target) && s.players.find((p) => p.id === target)!.roleId !== 'ladron',
    apply: (ctx, actor, target) => {
      ctx.killVotes[actor] = target
    },
    resolve: (ctx) => {
      const tally: Record<string, number> = {}
      for (const t of Object.values(ctx.killVotes)) tally[t] = (tally[t] ?? 0) + 1
      const max = Math.max(0, ...Object.values(tally))
      if (max === 0) return
      // Orden estable (orden de jugadores) para que el azar sea reproducible.
      const tied = ctx.state.players.map((p) => p.id).filter((id) => tally[id] === max)
      const victim = tied.length === 1 ? tied[0] : pick(tied, ctx.rng)
      mark(ctx, victim, 'attacked')
      if (!ctx.protectedIds.includes(victim)) ctx.deaths.push(victim)
    },
  },
}

export const policia: RoleDefinition = {
  id: 'policia',
  team: 'pueblo',
  knowsTeammates: false,
  night: {
    priority: 10,
    validTarget: (s, actor, target) => isAliveId(s, target) && target !== actor,
    onSubmit: (s, actor, target) => {
      s.policeResults.push({
        policeId: actor,
        round: s.round,
        targetId: target,
        isLadron: s.players.find((p) => p.id === target)!.roleId === 'ladron',
      })
    },
    apply: (ctx, _actor, target) => mark(ctx, target, 'investigated'),
  },
}

export const doctor: RoleDefinition = {
  id: 'doctor',
  team: 'pueblo',
  knowsTeammates: false,
  night: {
    priority: 0,
    validTarget: (s, _actor, target) => isAliveId(s, target) && target !== s.lastDoctorTarget,
    apply: (ctx, _actor, target) => {
      ctx.protectedIds.push(target)
      mark(ctx, target, 'protected')
      ctx.state.lastDoctorTarget = target
    },
  },
}

export const pueblo: RoleDefinition = {
  id: 'pueblo',
  team: 'pueblo',
  knowsTeammates: false,
  night: {
    priority: 100,
    // "¿De quién sospechás?": no tiene efecto, existe para que todos toquen el celular de noche.
    validTarget: (s, actor, target) => isAliveId(s, target) && target !== actor,
    apply: () => {},
  },
}
