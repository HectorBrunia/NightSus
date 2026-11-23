import { describe, it, expect } from 'vitest'
import { openVoting, castVote, continueToNight, playAgain } from '../src/engine/day'
import type { GameState } from '../src/engine/types'
import { isAlive, setupNight, unwrap } from './helpers'

function voting(): GameState {
  const s = setupNight()
  s.phase = 'day'
  return unwrap(openVoting(s, 'L1'))
}

function voteAll(s: GameState, votes: Record<string, string>): GameState {
  for (const [a, t] of Object.entries(votes)) s = unwrap(castVote(s, a, t))
  return s
}

describe('votación', () => {
  it('se echa con más de la mitad de los vivos', () => {
    const s = voteAll(voting(), { L1: 'U1', P: 'U1', D: 'U1', U2: 'U1', U1: 'U2', U3: 'nadie' })
    expect(isAlive(s, 'U1')).toBe(false)
    expect(s.lastVote!.expelledId).toBe('U1')
    expect(s.phase).toBe('voteResult')
  })

  it('la mitad justa no alcanza', () => {
    const s = voteAll(voting(), { L1: 'U1', P: 'U1', D: 'U1', U1: 'nadie', U2: 'nadie', U3: 'nadie' })
    expect(s.lastVote!.expelledId).toBeNull()
    expect(s.players.every((p) => p.alive)).toBe(true)
  })

  it('empate: nadie', () => {
    const s = voteAll(voting(), { L1: 'U1', P: 'U1', U2: 'U1', D: 'U2', U1: 'U2', U3: 'U2' })
    expect(s.lastVote!.expelledId).toBeNull()
  })

  it('todos nadie', () => {
    const s = voteAll(voting(), { L1: 'nadie', P: 'nadie', D: 'nadie', U1: 'nadie', U2: 'nadie', U3: 'nadie' })
    expect(s.lastVote!.expelledId).toBeNull()
  })

  it('el resultado dice quién votó a quién', () => {
    const votes = { L1: 'U1', P: 'U1', D: 'U1', U2: 'U1', U1: 'U2', U3: 'nadie' }
    expect(voteAll(voting(), votes).lastVote!.votes).toEqual(votes)
  })

  it('echar al único ladrón da la victoria al pueblo', () => {
    const s = voteAll(voting(), { P: 'L1', D: 'L1', U1: 'L1', U2: 'L1', L1: 'U1', U3: 'nadie' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toEqual({ team: 'pueblo' })
  })

  it('errores', () => {
    const s = unwrap(castVote(voting(), 'U1', 'U2'))
    expect(castVote(s, 'U1', 'U3')).toEqual({ ok: false, error: 'ALREADY_ACTED' })
    expect(castVote(s, 'U2', 'U2')).toEqual({ ok: false, error: 'INVALID_TARGET' })
    const day = setupNight()
    day.phase = 'day'
    expect(castVote(day, 'U1', 'U2')).toEqual({ ok: false, error: 'WRONG_PHASE' })
    expect(openVoting(day, 'U1')).toEqual({ ok: false, error: 'NOT_HOST' })
  })

  it('continueToNight pasa a la noche siguiente', () => {
    const s = voteAll(voting(), { L1: 'nadie', P: 'nadie', D: 'nadie', U1: 'nadie', U2: 'nadie', U3: 'nadie' })
    expect(continueToNight(s, 'U1')).toEqual({ ok: false, error: 'NOT_HOST' })
    const n = unwrap(continueToNight(s, 'L1'))
    expect(n.phase).toBe('night')
    expect(n.round).toBe(2)
    expect(n.votes).toEqual({})
  })

  it('playAgain vuelve al lobby con los mismos jugadores', () => {
    let s = voteAll(voting(), { P: 'L1', D: 'L1', U1: 'L1', U2: 'L1', L1: 'U1', U3: 'nadie' })
    s.settings.revealRoleOnDeath = false
    s = unwrap(playAgain(s, 'L1'))
    expect(s.phase).toBe('lobby')
    expect(s.players).toHaveLength(6)
    expect(s.players.every((p) => p.alive && p.roleId === null)).toBe(true)
    expect(s.settings.revealRoleOnDeath).toBe(false)
    expect([s.winner, s.lastVote, s.lastNight, s.lastDoctorTarget]).toEqual([null, null, null, null])
    expect(s.policeResults).toEqual([])
  })
})
