import type { RoleId, TeamId } from './roles'

export type PlayerId = string

export interface RoomSettings {
  /** null = automático: max(1, floor(n / 4)) */
  ladrones: number | null
  revealRoleOnDeath: boolean
}

export type Phase = 'lobby' | 'roles' | 'night' | 'day' | 'voting' | 'voteResult' | 'ended'

export type ClientAction =
  | { type: 'updateSettings'; settings: Partial<RoomSettings> }
  | { type: 'start' }
  | { type: 'ready' }
  | { type: 'nightAction'; targetId: PlayerId }
  | { type: 'openVoting' }
  | { type: 'vote'; targetId: PlayerId | 'nadie' }
  | { type: 'confirmVote' }
  | { type: 'continueToNight' }
  | { type: 'kick'; targetId: PlayerId }
  | { type: 'playAgain' }
  | { type: 'setAvatar'; avatarId: string }
  | { type: 'toggleReady' }
  /** Salir de la sala (con la partida en curso, cuenta como abandonar). */
  | { type: 'leave' }

export type ErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'NAME_INVALID'
  | 'NAME_TAKEN'
  | 'ROOM_FULL'
  | 'GAME_IN_PROGRESS'
  | 'NOT_HOST'
  | 'WRONG_PHASE'
  | 'NOT_ENOUGH_PLAYERS'
  | 'INVALID_SETTINGS'
  | 'INVALID_TARGET'
  | 'ALREADY_ACTED'
  | 'DEAD_PLAYER'
  | 'INVALID_TOKEN'
  | 'NOT_IN_GAME'
  | 'NO_VOTE'
  | 'TOO_FAST'
  | 'MESSAGE_INVALID'

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  ROOM_NOT_FOUND: 'No existe una sala con ese código.',
  NAME_INVALID: 'Poné un nombre de hasta 20 letras.',
  NAME_TAKEN: 'Ya hay alguien con ese nombre en la sala.',
  ROOM_FULL: 'La sala está llena.',
  GAME_IN_PROGRESS: 'La partida ya empezó.',
  NOT_HOST: 'Solo el host puede hacer eso.',
  WRONG_PHASE: 'Ahora no se puede hacer eso.',
  NOT_ENOUGH_PLAYERS: 'Se necesitan al menos 5 jugadores.',
  INVALID_SETTINGS: 'Esa configuración no es válida.',
  INVALID_TARGET: 'No podés elegir a ese jugador.',
  ALREADY_ACTED: 'Ya hiciste tu jugada.',
  DEAD_PLAYER: 'Estás muerto: solo podés mirar.',
  INVALID_TOKEN: 'Tu sesión ya no es válida.',
  NOT_IN_GAME: 'No hay nadie con ese nombre en la partida.',
  NO_VOTE: 'Elegí a alguien antes de confirmar.',
  TOO_FAST: 'Esperá un momento antes de mandar otra cosa.',
  MESSAGE_INVALID: 'El mensaje tiene que tener entre 1 y 200 letras.',
}

export interface PlayerSummary {
  id: PlayerId
  name: string
  alive: boolean
  connected: boolean
  isHost: boolean
  revealedRole: RoleId | null
  /** Avatar público, elegido en el lobby. No dice nada del rol. */
  avatarId: string
  /** "Listo" del lobby. */
  ready: boolean
}

/** Lo que le pasó a un jugador durante la noche. Solo lo ve ese jugador. */
export interface NightReport {
  attacked: boolean
  protected: boolean
  investigated: boolean
  killed: boolean
}

export type ChatChannel = 'general' | 'cementerio'

export interface ChatMessage {
  id: string
  playerId: PlayerId
  name: string
  avatarId: string
  text: string
  channel: ChatChannel
  at: number
}

export interface PlayerView {
  code: string
  phase: Phase
  round: number
  settings: RoomSettings
  me: { id: PlayerId; name: string; roleId: RoleId | null; alive: boolean; isHost: boolean }
  players: PlayerSummary[]
  teammates: PlayerId[]
  teammateTargets: Record<PlayerId, PlayerId>
  myNightTarget: PlayerId | null
  myVote: PlayerId | 'nadie' | null
  myVoteConfirmed: boolean
  /** Durante la votación: el voto actual de cada uno (cambia hasta que confirma). */
  liveVotes: Record<PlayerId, PlayerId | 'nadie'>
  confirmedVoters: PlayerId[]
  /** De día: qué te pasó a vos anoche. */
  myNightReport: NightReport | null
  /** Mensajes que este jugador puede leer. */
  chat: ChatMessage[]
  blockedTargets: PlayerId[]
  policeResults: { round: number; targetId: PlayerId; isLadron: boolean }[]
  progress: { done: number; total: number } | null
  lastNight: { killedId: PlayerId | null } | null
  lastVote: { votes: Record<PlayerId, PlayerId | 'nadie'>; expelledId: PlayerId | null } | null
  winner: { team: TeamId } | null
  pendingRejoins: { requestId: string; name: string }[]
}

export type RoomAck = (
  r: { ok: true; code: string; playerId: PlayerId; token: string } | { ok: false; error: ErrorCode },
) => void
export type ActionAck = (r: { ok: true } | { ok: false; error: ErrorCode }) => void
export type RejoinAck = (r: { ok: true; requestId: string } | { ok: false; error: ErrorCode }) => void

export interface ClientToServerEvents {
  'room:create': (p: { name: string }, ack: RoomAck) => void
  'room:join': (p: { code: string; name: string }, ack: RoomAck) => void
  'room:resume': (p: { code: string; token: string }, ack: RoomAck) => void
  'room:requestRejoin': (p: { code: string; name: string }, ack: RejoinAck) => void
  'host:resolveRejoin': (p: { requestId: string; approve: boolean }, ack: ActionAck) => void
  'game:action': (a: ClientAction, ack: ActionAck) => void
  'spray:send': (p: { sprayId: string }, ack: ActionAck) => void
  'chat:send': (p: { text: string }, ack: ActionAck) => void
}

export interface ServerToClientEvents {
  state: (v: PlayerView) => void
  'rejoin:approved': (p: { code: string; playerId: PlayerId; token: string }) => void
  'rejoin:rejected': () => void
  /** El host te sacó de la sala en el lobby. */
  kicked: () => void
  /** Alguien de la sala mandó una reacción. */
  spray: (p: { playerId: PlayerId; sprayId: string; ghost: boolean }) => void
}
