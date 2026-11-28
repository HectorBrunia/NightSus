import { describe, it, expect } from 'vitest'
import type { PlayerView } from '@nightsus/shared'
import { viewFor } from '../src/engine/view'
import { submitNightAction } from '../src/engine/night'
import { mulberry32 } from '../src/engine/rng'
import type { GameState } from '../src/engine/types'
import { killed, setupNight, unwrap } from './helpers'

const EIGHT = { L1: 'ladron', L2: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo', U3: 'pueblo', U4: 'pueblo' }

/** Jugadores cuyo rol aparece en la vista sin que el que mira tenga derecho a verlo. */
function leakedRoles(view: PlayerView, s: GameState, viewerId: string): string[] {
  const viewer = s.players.find((p) => p.id === viewerId)!
  const allowed = (id: string) => {
    const p = s.players.find((x) => x.id === id)!
    if (s.phase === 'ended') return true
    if (!p.alive && s.settings.revealRoleOnDeath) return true
    return viewer.roleId === 'ladron' && p.roleId === 'ladron'
  }
  const leaks = view.players.filter((p) => p.id !== viewerId && p.revealedRole !== null && !allowed(p.id)).map((p) => p.id)
  // Ningún otro campo puede llevar roles ajenos.
  const json = JSON.stringify({ ...view, me: undefined, players: undefined })
  if (/"roleId"|"revealedRole"/.test(json)) leaks.push('extra-field')
  return leaks
}

describe('viewFor', () => {
  it('nadie ve roles que no le corresponden', () => {
    const rng = mulberry32(1)
    let s = setupNight(EIGHT)
    s = unwrap(submitNightAction(s, 'L1', 'U1', rng))
    s = unwrap(submitNightAction(s, 'P', 'L2', rng))
    for (const p of s.players) expect(leakedRoles(viewFor(s, p.id), s, p.id)).toEqual([])
  })

  it('los ladrones se conocen y ven a quién eligen sus compañeros', () => {
    const s = unwrap(submitNightAction(setupNight(EIGHT), 'L1', 'U1', mulberry32(1)))
    const v = viewFor(s, 'L2')
    expect(v.teammates).toEqual(['L1'])
    expect(v.teammateTargets).toEqual({ L1: 'U1' })
    expect(v.players.find((p) => p.id === 'L1')!.revealedRole).toBe('ladron')
    for (const id of ['P', 'D', 'U1']) {
      expect(viewFor(s, id).teammates).toEqual([])
      expect(viewFor(s, id).teammateTargets).toEqual({})
    }
    expect(viewFor(s, 'L1').myNightTarget).toBe('U1')
    expect(viewFor(s, 'U1').myNightTarget).toBeNull()
  })

  it('el resultado del policía es solo para el policía', () => {
    const s = unwrap(submitNightAction(setupNight(EIGHT), 'P', 'L1', mulberry32(1)))
    expect(viewFor(s, 'P').policeResults).toEqual([{ round: 1, targetId: 'L1', isLadron: true }])
    expect(viewFor(s, 'U1').policeResults).toEqual([])
    expect(viewFor(s, 'L1').policeResults).toEqual([])
  })

  it('revelar rol al morir es configurable', () => {
    const s = killed(setupNight(EIGHT), 'U1')
    s.settings.revealRoleOnDeath = false
    expect(viewFor(s, 'U2').players.find((p) => p.id === 'U1')!.revealedRole).toBeNull()
    s.settings.revealRoleOnDeath = true
    expect(viewFor(s, 'U2').players.find((p) => p.id === 'U1')!.revealedRole).toBe('pueblo')
  })

  it('un muerto no ve roles de los vivos', () => {
    const s = killed(setupNight(EIGHT), 'U1')
    const v = viewFor(s, 'U1')
    expect(v.me.alive).toBe(false)
    expect(leakedRoles(v, s, 'U1')).toEqual([])
    expect(v.players.filter((p) => p.alive).every((p) => p.revealedRole === null)).toBe(true)
  })

  it('progress cuenta cuántos actuaron, no quiénes', () => {
    const rng = mulberry32(1)
    let s = setupNight()
    for (const [a, t] of Object.entries({ L1: 'U1', P: 'L1', U1: 'U2' })) s = unwrap(submitNightAction(s, a, t, rng))
    const v = viewFor(s, 'U2')
    expect(v.progress).toEqual({ done: 3, total: 6 })
    expect(JSON.stringify(v)).not.toMatch(/"L1":"U1"|hasActed|acted/)
  })

  it('en la votación se ven en vivo los votos de todos y quién ya confirmó', () => {
    const s = setupNight()
    s.phase = 'voting'
    s.votes = { U1: 'U2', U2: 'U3' }
    s.confirmedVotes = ['U2']
    const v = viewFor(s, 'U3')
    expect(v.liveVotes).toEqual({ U1: 'U2', U2: 'U3' })
    expect(v.confirmedVoters).toEqual(['U2'])
    expect(viewFor(s, 'U1').myVote).toBe('U2')
    expect(viewFor(s, 'U2').myVoteConfirmed).toBe(true)
    expect(v.progress).toEqual({ done: 1, total: 6 })
    s.phase = 'day'
    expect(viewFor(s, 'U3').liveVotes).toEqual({})
  })

  it('el informe nocturno es solo del propio jugador y solo de día', () => {
    const s = setupNight()
    s.phase = 'day'
    s.lastNightReport = { U1: { attacked: true, protected: true, investigated: false, killed: false } }
    expect(viewFor(s, 'U1').myNightReport).toEqual({ attacked: true, protected: true, investigated: false, killed: false })
    expect(viewFor(s, 'U2').myNightReport).toBeNull()
    expect(JSON.stringify(viewFor(s, 'U2'))).not.toContain('attacked')
    s.phase = 'voting'
    expect(viewFor(s, 'U1').myNightReport).toBeNull()
  })

  it('el avatar y el listo son públicos', () => {
    const s = setupNight()
    s.players[1].avatarId = 'herrero'
    s.players[1].lobbyReady = true
    const p = viewFor(s, 'U1').players[1]
    expect(p.avatarId).toBe('herrero')
    expect(p.ready).toBe(true)
  })

  it('al terminar se ven todos los roles', () => {
    const s = setupNight(EIGHT)
    s.phase = 'ended'
    s.winner = { team: 'pueblo' }
    expect(viewFor(s, 'U1').players.every((p) => p.revealedRole !== null)).toBe(true)
  })

  it('el doctor ve a quién no puede salvar', () => {
    const s = setupNight()
    s.lastDoctorTarget = 'U2'
    // El doctor puede salvarse a sí mismo; el pueblo no puede elegirse.
    expect(viewFor(s, 'D').blockedTargets).toEqual(['U2'])
    expect(viewFor(s, 'U1').blockedTargets).toEqual(['U1'])
  })
})
