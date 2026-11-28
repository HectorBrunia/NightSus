import type { PlayerId, PlayerView, RoleId } from '@nightsus/shared'
import { getRole } from './roles/registry'
import type { GameState, Player } from './types'

/**
 * Lo único que el servidor le manda a un jugador. Todo lo secreto se filtra acá:
 * nunca mandar el GameState completo.
 */
export function viewFor(s: GameState, playerId: PlayerId): PlayerView {
  const me = s.players.find((p) => p.id === playerId)
  if (!me) throw new Error(`Jugador ${playerId} no está en la sala ${s.code}`)
  const role = me.roleId ? getRole(me.roleId) : null
  const teammates =
    role?.knowsTeammates && s.phase !== 'lobby'
      ? s.players.filter((p) => p.id !== me.id && p.roleId === me.roleId).map((p) => p.id)
      : []

  const revealedRole = (p: Player): RoleId | null => {
    if (!p.roleId) return null
    if (p.id === me.id) return p.roleId
    if (s.phase === 'ended') return p.roleId
    if (!p.alive && s.settings.revealRoleOnDeath) return p.roleId
    if (teammates.includes(p.id)) return p.roleId
    return null
  }

  const teammateTargets: Record<PlayerId, PlayerId> = {}
  if (s.phase === 'night') for (const id of teammates) if (id in s.nightActions) teammateTargets[id] = s.nightActions[id]

  const hook = role?.night
  const blockedTargets =
    hook && me.alive
      ? s.players.filter((p) => p.alive && !hook.validTarget(s, me.id, p.id)).map((p) => p.id)
      : []

  const alive = s.players.filter((p) => p.alive)
  const doneBy: Record<string, (id: PlayerId) => boolean> = {
    roles: (id) => s.readyIds.includes(id),
    night: (id) => id in s.nightActions,
    voting: (id) => s.confirmedVotes.includes(id),
  }
  const done = doneBy[s.phase]
  const progress = done ? { done: alive.filter((p) => done(p.id)).length, total: alive.length } : null

  return {
    code: s.code,
    phase: s.phase,
    round: s.round,
    settings: { ...s.settings },
    me: { id: me.id, name: me.name, roleId: me.roleId, alive: me.alive, isHost: me.id === s.hostId },
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      connected: p.connected,
      isHost: p.id === s.hostId,
      revealedRole: revealedRole(p),
      avatarId: p.avatarId,
      ready: p.lobbyReady,
    })),
    teammates,
    teammateTargets,
    myNightTarget: s.phase === 'night' ? (s.nightActions[me.id] ?? null) : null,
    myVote: s.phase === 'voting' ? (s.votes[me.id] ?? null) : null,
    myVoteConfirmed: s.phase === 'voting' && s.confirmedVotes.includes(me.id),
    // Votar es público, como levantar la mano en la mesa: se ve en vivo.
    liveVotes: s.phase === 'voting' ? { ...s.votes } : {},
    confirmedVoters: s.phase === 'voting' ? [...s.confirmedVotes] : [],
    myNightReport: s.phase === 'day' ? (s.lastNightReport[me.id] ?? null) : null,
    chat: [],
    blockedTargets,
    policeResults: s.policeResults
      .filter((r) => r.policeId === me.id)
      .map(({ round, targetId, isLadron }) => ({ round, targetId, isLadron })),
    progress,
    lastNight: s.lastNight,
    lastVote: s.lastVote,
    winner: s.winner,
    pendingRejoins: [],
  }
}
