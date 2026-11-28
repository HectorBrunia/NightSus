import { describe, it, expect } from 'vitest'
import { submitNightAction } from '../src/engine/night'
import { mulberry32 } from '../src/engine/rng'
import { isAlive, killed, playNight, setupNight, unwrap } from './helpers'

const townSuspects = { U1: 'U2', U2: 'U3', U3: 'U1' }

describe('noche', () => {
  it('el ladrón mata si el doctor no salva a la víctima', () => {
    const s = playNight(setupNight(), { L1: 'U1', P: 'L1', D: 'U2', ...townSuspects })
    expect(isAlive(s, 'U1')).toBe(false)
    expect(s.lastNight).toEqual({ killedId: 'U1' })
    expect(s.phase).toBe('day')
    expect(s.nightActions).toEqual({})
    expect(s.lastDoctorTarget).toBe('U2')
  })

  it('el doctor salva a la víctima', () => {
    const s = playNight(setupNight(), { L1: 'U1', P: 'L1', D: 'U1', ...townSuspects })
    expect(s.players.every((p) => p.alive)).toBe(true)
    expect(s.lastNight).toEqual({ killedId: null })
  })

  it('el doctor no repite objetivo pero puede salvarse a sí mismo', () => {
    const s = setupNight()
    s.lastDoctorTarget = 'U1'
    expect(submitNightAction(s, 'D', 'U1', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(submitNightAction(s, 'D', 'D', mulberry32(1)).ok).toBe(true)
  })

  it('el policía ve el resultado apenas confirma', () => {
    const s = unwrap(submitNightAction(setupNight(), 'P', 'L1', mulberry32(1)))
    expect(s.phase).toBe('night')
    expect(s.policeResults).toEqual([{ policeId: 'P', round: 1, targetId: 'L1', isLadron: true }])
    const s2 = unwrap(submitNightAction(setupNight(), 'P', 'U1', mulberry32(1)))
    expect(s2.policeResults[0].isLadron).toBe(false)
  })

  it('objetivos inválidos', () => {
    const two = setupNight({ L1: 'ladron', L2: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo', U3: 'pueblo' })
    expect(submitNightAction(two, 'L1', 'L2', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
    const s = killed(setupNight(), 'U3')
    expect(submitNightAction(s, 'L1', 'U3', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(submitNightAction(s, 'U1', 'U1', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(submitNightAction(s, 'P', 'P', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(submitNightAction(s, 'L1', 'nadie', mulberry32(1))).toEqual({ ok: false, error: 'INVALID_TARGET' })
  })

  it('empate entre ladrones se resuelve al azar y de forma determinista', () => {
    const roles = { L1: 'ladron', L2: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo', U3: 'pueblo', U4: 'pueblo' }
    const acts = { L1: 'U1', L2: 'U2', P: 'U3', D: 'U3', U1: 'U2', U2: 'U3', U3: 'U4', U4: 'U1' }
    const victims = new Set<string | null>()
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const a = playNight(setupNight(roles), acts, seed)
      const b = playNight(setupNight(roles), acts, seed)
      expect(a.lastNight).toEqual(b.lastNight)
      expect(['U1', 'U2']).toContain(a.lastNight!.killedId)
      victims.add(a.lastNight!.killedId)
    }
    expect(victims.size).toBe(2)
  })

  it('no se puede actuar dos veces', () => {
    const s = unwrap(submitNightAction(setupNight(), 'U1', 'U2', mulberry32(1)))
    const before = structuredClone(s)
    expect(submitNightAction(s, 'U1', 'U3', mulberry32(1))).toEqual({ ok: false, error: 'ALREADY_ACTED' })
    expect(s).toEqual(before)
  })

  it('fase incorrecta y jugador muerto', () => {
    const day = setupNight()
    day.phase = 'day'
    expect(submitNightAction(day, 'L1', 'U1', mulberry32(1))).toEqual({ ok: false, error: 'WRONG_PHASE' })
    const s = killed(setupNight(), 'U3')
    expect(submitNightAction(s, 'U3', 'U1', mulberry32(1))).toEqual({ ok: false, error: 'DEAD_PLAYER' })
  })

  it('cada uno recibe un informe privado de lo que le pasó a la noche', () => {
    const s = playNight(setupNight(), { L1: 'U1', P: 'U1', D: 'U1', U1: 'U2', U2: 'U3', U3: 'U1' })
    expect(s.lastNightReport.U1).toEqual({ attacked: true, protected: true, investigated: true, killed: false })
    expect(s.lastNightReport.U2).toBeUndefined()
    const k = playNight(setupNight(), { L1: 'U1', P: 'U2', D: 'U3', U1: 'U2', U2: 'U3', U3: 'U1' })
    expect(k.lastNightReport.U1).toEqual({ attacked: true, protected: false, investigated: false, killed: true })
    expect(k.lastNightReport.U2).toEqual({ attacked: false, protected: false, investigated: true, killed: false })
    expect(k.lastNightReport.U3).toEqual({ attacked: false, protected: true, investigated: false, killed: false })
  })

  it('la noche espera a todos los vivos', () => {
    const s = playNight(setupNight(), { L1: 'U1', P: 'L1', D: 'U2', U1: 'U2', U2: 'U3' })
    expect(s.phase).toBe('night')
  })
})
