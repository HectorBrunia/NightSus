import type { ClientAction, ErrorCode, NightReport, Phase, PlayerId, RoleId, RoomSettings, TeamId } from '@nightsus/shared'

export type Rng = () => number

export interface Player {
  id: PlayerId
  name: string
  roleId: RoleId | null
  alive: boolean
  connected: boolean
  joinOrder: number
  avatarId: string
  lobbyReady: boolean
}

export interface PoliceResult {
  policeId: PlayerId
  round: number
  targetId: PlayerId
  isLadron: boolean
}

export interface GameState {
  code: string
  hostId: PlayerId
  settings: RoomSettings
  players: Player[]
  phase: Phase
  round: number
  readyIds: PlayerId[]
  nightActions: Record<PlayerId, PlayerId>
  lastDoctorTarget: PlayerId | null
  lastNight: { killedId: PlayerId | null } | null
  /** Informe privado de la última noche, por jugador. */
  lastNightReport: Record<PlayerId, NightReport>
  /** Voto actual de cada uno; se puede cambiar hasta confirmarlo. */
  votes: Record<PlayerId, PlayerId | 'nadie'>
  confirmedVotes: PlayerId[]
  lastVote: { votes: Record<PlayerId, PlayerId | 'nadie'>; expelledId: PlayerId | null } | null
  policeResults: PoliceResult[]
  winner: { team: TeamId } | null
}

export type Result = { ok: true; state: GameState } | { ok: false; error: ErrorCode }

export type GameAction =
  | (ClientAction & { actorId: PlayerId })
  | { type: 'join'; id: PlayerId; name: string }
  | { type: 'setConnected'; playerId: PlayerId; connected: boolean }
  | { type: 'transferHost' }

export const ok = (state: GameState): Result => ({ ok: true, state })
export const fail = (error: ErrorCode): Result => ({ ok: false, error })

export function findPlayer(s: GameState, id: PlayerId): Player | undefined {
  return s.players.find((p) => p.id === id)
}

export function alivePlayers(s: GameState): Player[] {
  return s.players.filter((p) => p.alive)
}
