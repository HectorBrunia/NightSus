import { describe, it, expect } from 'vitest'
import { kickPlayer, leaveRoom, transferHost, setConnected } from '../src/engine/admin'
import { applyAction } from '../src/engine/engine'
import { submitNightAction } from '../src/engine/night'
import { openVoting, castVote, confirmVote } from '../src/engine/day'
import { mulberry32 } from '../src/engine/rng'
import { isAlive, killed, lobbyWith, setupNight, unwrap } from './helpers'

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

  it('salir en la sala de espera te saca de la lista', () => {
    const s = unwrap(leaveRoom(lobbyWith(5), 'p3', rng))
    expect(s.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p4', 'p5'])
  })

  it('si sale el anfitrión, el rol pasa al siguiente por orden de ingreso', () => {
    const s = unwrap(leaveRoom(lobbyWith(5), 'p1', rng))
    expect(s.players.map((p) => p.id)).toEqual(['p2', 'p3', 'p4', 'p5'])
    expect(s.hostId).toBe('p2')
  })

  it('el último en salir deja la sala vacía', () => {
    let s = lobbyWith(2)
    s = unwrap(leaveRoom(s, 'p1', rng))
    s = unwrap(leaveRoom(s, 'p2', rng))
    expect(s.players).toEqual([])
  })

  it('abandonar en plena partida te elimina y la partida sigue', () => {
    let s = setupNight()
    for (const [a, t] of Object.entries({ L1: 'U3', P: 'L1', D: 'U2', U1: 'U2', U2: 'U1' })) s = unwrap(submitNightAction(s, a, t, rng))
    s = unwrap(leaveRoom(s, 'U3', rng))
    expect(isAlive(s, 'U3')).toBe(false)
    expect(s.players.some((p) => p.id === 'U3')).toBe(true)
    // La mafia había elegido a U3: vuelve a elegir, así que la noche sigue abierta.
    expect(s.phase).toBe('night')
    expect(s.nightActions.L1).toBeUndefined()
  })

  it('si el anfitrión abandona en plena partida, el rol pasa a otro', () => {
    const s = unwrap(leaveRoom(setupNight(), 'L1', rng))
    expect(s.hostId).toBe('P')
    expect(s.phase).toBe('ended') // era el único de la mafia
  })

  it('al terminar la partida, salir te saca de la lista', () => {
    const e = setupNight()
    e.phase = 'ended'
    const s = unwrap(leaveRoom(e, 'U2', rng))
    expect(s.players.map((p) => p.id)).not.toContain('U2')
  })

  it('un eliminado puede salir', () => {
    const s = unwrap(leaveRoom(killed(setupNight(), 'U2'), 'U2', rng))
    expect(isAlive(s, 'U2')).toBe(false)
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
