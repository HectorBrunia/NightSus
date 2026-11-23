import type { PlayerId, RoleId, TeamId } from '@mafioocchi/shared'
import type { GameState, Rng } from '../types'

export interface NightContext {
  /** Copia de trabajo: los hooks pueden mutarla. */
  state: GameState
  protectedIds: PlayerId[]
  killVotes: Record<PlayerId, PlayerId>
  deaths: PlayerId[]
  rng: Rng
}

export interface PhaseHook {
  /** Menor = se aplica antes. */
  priority: number
  validTarget(s: GameState, actorId: PlayerId, targetId: PlayerId): boolean
  /** Efecto inmediato al confirmar la acción (muta `s`, que ya es una copia). */
  onSubmit?(s: GameState, actorId: PlayerId, targetId: PlayerId): void
  apply(ctx: NightContext, actorId: PlayerId, targetId: PlayerId): void
  /** Una vez por rol, después de todos sus `apply`. */
  resolve?(ctx: NightContext): void
}

export interface WinCondition {
  team: TeamId
  check(s: GameState): boolean
}

export interface RoleDefinition {
  id: RoleId
  team: TeamId
  knowsTeammates: boolean
  night?: PhaseHook
  /** Reservado para roles futuros con acciones de día; no se usa en v1. */
  day?: unknown
  /** Reservado para roles futuros que afectan la votación; no se usa en v1. */
  vote?: unknown
  winCondition?: WinCondition
}

export function isAliveId(s: GameState, id: PlayerId): boolean {
  return s.players.some((p) => p.id === id && p.alive)
}
