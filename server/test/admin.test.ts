import { describe, it, expect } from 'vitest'
import { kickPlayer, transferHost, setConnected } from '../src/engine/admin'
import { applyAction } from '../src/engine/engine'
import { submitNightAction } from '../src/engine/night'
import { openVoting, castVote, confirmVote } from '../src/engine/day'
import { mulberry32 } from '../src/engine/rng'
import { isAlive, lobbyWith, setupNight, unwrap } from './helpers'

const rng = mulberry32(1)

describe('sacar jugador y host', () => {
  it('permisos', () => {
    const s = setupNight()
    expect(kickPlayer(s, 'L1', 'L1', rng)).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(kickPlayer(s, 'U1', 'U2', rng)).toEqual({ ok: false, error: 'NOT_HOST' })
  })

  it('en el lobby lo quita de la sala', () => {
    const s = unwrap(kickPlayer(lobbyWith(5), 'p1', 'p3', rng))
    expect(s.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p4', 'p5'])
  })

  it('de noche, sacar al único que faltaba resuelve la noche', () => {
    let s = setupNight()
    for (const [a, t] of Object.entries({ L1: 'U1', P: 'L1', D: 'U2', U1: 'U2', U2: 'U1' }))
      s = unwrap(submitNightAction(s, a, t, rng))
    s = unwrap(kickPlayer(s, 'L1', 'U3', rng))
    expect(isAlive(s, 'U3')).toBe(false)
    expect(s.phase).toBe('day')
    expect(s.lastNight).toEqual({ killedId: 'U1' })
  })

  it('si sacan al objetivo de alguien, ese jugador vuelve a elegir', () => {
    let s = setupNight()
    s = unwrap(submitNightAction(s, 'L1', 'U3', rng))
    s = unwrap(submitNightAction(s, 'U1', 'U3', rng))
    s = unwrap(kickPlayer(s, 'L1', 'U3', rng))
    expect(s.phase).toBe('night')
    expect(s.nightActions).toEqual({})
    for (const [a, t] of Object.entries({ L1: 'U2', P: 'L1', D: 'P', U1: 'U2', U2: 'U1' })) s = unwrap(submitNightAction(s, a, t, rng))
    expect(s.lastNight).toEqual({ killedId: 'U2' })
  })

  it('en votación, los votos al sacado se anulan y esos jugadores vuelven a votar', () => {
    const d = setupNight()
    d.phase = 'day'
    let s = unwrap(openVoting(d, 'L1'))
    for (const [a, t] of Object.entries({ P: 'U3', D: 'U3', U1: 'U3' })) s = unwrap(confirmVote(unwrap(castVote(s, a, t)), a))
    s = unwrap(kickPlayer(s, 'L1', 'U3', rng))
    expect(s.phase).toBe('voting')
    expect(s.votes).toEqual({})
    expect(s.confirmedVotes).toEqual([])
  })

  it('sacar al único ladrón le da la victoria al pueblo', () => {
    const s = setupNight({ P: 'policia', L1: 'ladron', D: 'doctor', U1: 'pueblo', U2: 'pueblo', U3: 'pueblo' })
    s.phase = 'day'
    const r = unwrap(kickPlayer(s, 'P', 'L1', rng))
    expect(r.phase).toBe('ended')
    expect(r.winner).toEqual({ team: 'pueblo' })
  })

  it('en votación, sacar al que faltaba resuelve con los vivos restantes', () => {
    const d = setupNight()
    d.phase = 'day'
    let s = unwrap(openVoting(d, 'L1'))
    for (const [a, t] of Object.entries({ L1: 'U1', P: 'U1', D: 'U1', U2: 'nadie', U1: 'nadie' }))
      s = unwrap(confirmVote(unwrap(castVote(s, a, t)), a))
    s = unwrap(kickPlayer(s, 'L1', 'U3', rng))
    // 5 vivos: 3 votos > 2.5 -> echan a U1
    expect(s.lastVote!.expelledId).toBe('U1')
    expect(s.phase).toBe('voteResult')
  })

  it('transferHost pasa al siguiente conectado por orden de ingreso', () => {
    let s = setupNight()
    s = setConnected(s, 'L1', false)
    s = setConnected(s, 'P', false)
    expect(transferHost(s).hostId).toBe('D')
    expect(transferHost(setConnected(s, 'P', true)).hostId).toBe('P')
  })

  it('applyAction rechaza acciones fuera de fase', () => {
    expect(applyAction(setupNight(), { type: 'vote', targetId: 'U1', actorId: 'U2' }, rng)).toEqual({
      ok: false,
      error: 'WRONG_PHASE',
    })
    const r = unwrap(applyAction(setupNight(), { type: 'nightAction', targetId: 'U2', actorId: 'U1' }, rng))
    expect(r.nightActions).toEqual({ U1: 'U2' })
  })
})
