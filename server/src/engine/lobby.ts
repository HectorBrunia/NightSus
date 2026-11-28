import { AVATAR_IDS, type PlayerId, type RoleId, type RoomSettings } from '@nightsus/shared'
import { fail, ok, type GameState, type Result, type Rng } from './types'
import { shuffle } from './rng'

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 20
export const MAX_NAME = 20

export function createRoom(code: string, host: { id: PlayerId; name: string }): GameState {
  return {
    code,
    hostId: host.id,
    settings: { ladrones: null, revealRoleOnDeath: true },
    players: [
      { id: host.id, name: host.name.trim(), roleId: null, alive: true, connected: true, joinOrder: 0, avatarId: AVATAR_IDS[0], lobbyReady: false },
    ],
    phase: 'lobby',
    round: 0,
    readyIds: [],
    nightActions: {},
    lastDoctorTarget: null,
    lastNight: null,
    lastNightReport: {},
    votes: {},
    confirmedVotes: [],
    lastVote: null,
    policeResults: [],
    winner: null,
  }
}

export function validName(raw: string): string | null {
  const name = raw.trim()
  return name.length === 0 || name.length > MAX_NAME ? null : name
}

export function joinRoom(s: GameState, p: { id: PlayerId; name: string }): Result {
  if (s.phase !== 'lobby') return fail('GAME_IN_PROGRESS')
  if (s.players.length >= MAX_PLAYERS) return fail('ROOM_FULL')
  const name = validName(p.name)
  if (!name) return fail('NAME_INVALID')
  if (s.players.some((x) => x.name.toLowerCase() === name.toLowerCase())) return fail('NAME_TAKEN')
  const next = structuredClone(s)
  const joinOrder = Math.max(...s.players.map((x) => x.joinOrder), -1) + 1
  const avatarId = AVATAR_IDS[joinOrder % AVATAR_IDS.length]
  next.players.push({ id: p.id, name, roleId: null, alive: true, connected: true, joinOrder, avatarId, lobbyReady: false })
  return ok(next)
}

export function updateSettings(s: GameState, actorId: PlayerId, partial: Partial<RoomSettings>): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  if (s.phase !== 'lobby') return fail('WRONG_PHASE')
  // Viene de un cliente: validar forma y tipos, y copiar solo las claves conocidas.
  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) return fail('INVALID_SETTINGS')
  const { ladrones, revealRoleOnDeath } = partial
  if (ladrones !== undefined && ladrones !== null && (!Number.isInteger(ladrones) || ladrones < 1 || ladrones > 20))
    return fail('INVALID_SETTINGS')
  if (revealRoleOnDeath !== undefined && typeof revealRoleOnDeath !== 'boolean') return fail('INVALID_SETTINGS')
  const next = structuredClone(s)
  if (ladrones !== undefined) next.settings.ladrones = ladrones
  if (revealRoleOnDeath !== undefined) next.settings.revealRoleOnDeath = revealRoleOnDeath
  return ok(next)
}

export function effectiveLadrones(s: GameState): number {
  return s.settings.ladrones ?? Math.max(1, Math.floor(s.players.length / 4))
}

export function startGame(s: GameState, actorId: PlayerId, rng: Rng): Result {
  if (actorId !== s.hostId) return fail('NOT_HOST')
  if (s.phase !== 'lobby') return fail('WRONG_PHASE')
  const n = s.players.length
  if (n < MIN_PLAYERS) return fail('NOT_ENOUGH_PLAYERS')
  const k = effectiveLadrones(s)
  if (k < 1 || k >= n / 2) return fail('INVALID_SETTINGS')
  const roles: RoleId[] = [
    ...Array<RoleId>(k).fill('ladron'),
    'policia',
    'doctor',
    ...Array<RoleId>(n - k - 2).fill('pueblo'),
  ]
  const order = shuffle(s.players.map((p) => p.id), rng)
  const next = structuredClone(s)
  for (const p of next.players) {
    p.roleId = roles[order.indexOf(p.id)]
    p.alive = true
    p.lobbyReady = false
  }
  next.phase = 'roles'
  next.round = 1
  next.readyIds = []
  return ok(next)
}

export function setAvatar(s: GameState, actorId: PlayerId, avatarId: string): Result {
  if (s.phase !== 'lobby') return fail('WRONG_PHASE')
  if (!(AVATAR_IDS as readonly string[]).includes(avatarId)) return fail('INVALID_TARGET')
  const next = structuredClone(s)
  const p = next.players.find((x) => x.id === actorId)
  if (!p) return fail('NOT_IN_GAME')
  p.avatarId = avatarId
  return ok(next)
}

/** "Listo" del lobby: solo informativo, no bloquea el inicio. */
export function toggleReady(s: GameState, actorId: PlayerId): Result {
  if (s.phase !== 'lobby') return fail('WRONG_PHASE')
  const next = structuredClone(s)
  const p = next.players.find((x) => x.id === actorId)
  if (!p) return fail('NOT_IN_GAME')
  p.lobbyReady = !p.lobbyReady
  return ok(next)
}

export function markReady(s: GameState, actorId: PlayerId): Result {
  if (s.phase !== 'roles') return fail('WRONG_PHASE')
  if (!s.players.some((p) => p.id === actorId)) return fail('INVALID_TARGET')
  if (s.readyIds.includes(actorId)) return fail('ALREADY_ACTED')
  const next = structuredClone(s)
  next.readyIds.push(actorId)
  return ok(advanceRoles(next))
}

/** Si todos los vivos están listos, pasa a la noche. Muta y devuelve `s`. */
export function advanceRoles(s: GameState): GameState {
  if (s.phase === 'roles' && s.players.filter((p) => p.alive).every((p) => s.readyIds.includes(p.id))) {
    s.phase = 'night'
    s.readyIds = []
  }
  return s
}
