import type { TeamId } from '@mafioocchi/shared'
import { allRoles, getRole, type WinCondition } from './roles/registry'
import type { GameState } from './types'

function teamOf(s: GameState, id: string): TeamId {
  return getRole(s.players.find((p) => p.id === id)!.roleId!).team
}

const BASE_CONDITIONS: WinCondition[] = [
  {
    team: 'pueblo',
    check: (s) => !s.players.some((p) => p.alive && teamOf(s, p.id) === 'ladrones'),
  },
  {
    team: 'ladrones',
    check: (s) => {
      const alive = s.players.filter((p) => p.alive)
      const ladrones = alive.filter((p) => teamOf(s, p.id) === 'ladrones').length
      return ladrones >= alive.length - ladrones
    },
  },
]

/** Primero las condiciones propias de roles en juego, después las base. */
export function checkWinner(s: GameState): { team: TeamId } | null {
  const inGame = new Set(s.players.map((p) => p.roleId))
  const roleConditions = allRoles()
    .filter((r) => r.winCondition && inGame.has(r.id))
    .map((r) => r.winCondition!)
  for (const c of [...roleConditions, ...BASE_CONDITIONS]) if (c.check(s)) return { team: c.team }
  return null
}

/** Si alguien ganó, termina la partida. Muta y devuelve `s`. */
export function applyWinner(s: GameState): GameState {
  const w = checkWinner(s)
  if (w) {
    s.winner = w
    s.phase = 'ended'
  }
  return s
}
