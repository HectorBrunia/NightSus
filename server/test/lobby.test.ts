import { describe, it, expect } from 'vitest'
import { createRoom, joinRoom, updateSettings, effectiveLadrones, startGame, markReady, setAvatar, toggleReady } from '../src/engine/lobby'
import { AVATAR_IDS } from '@nightsus/shared'
import { mulberry32 } from '../src/engine/rng'
import { lobbyWith, unwrap } from './helpers'

describe('lobby', () => {
  it('createRoom arma sala en lobby con el host', () => {
    const s = createRoom('ABCD', { id: 'h', name: 'Host' })
    expect(s.phase).toBe('lobby')
    expect(s.players).toHaveLength(1)
    expect(s.hostId).toBe('h')
    expect(s.settings).toEqual({ ladrones: null, revealRoleOnDeath: true })
  })

  it('valida nombres', () => {
    let s = createRoom('ABCD', { id: 'h', name: 'Host' })
    s = unwrap(joinRoom(s, { id: 'a', name: '  ana ' }))
    expect(s.players[1].name).toBe('ana')
    expect(joinRoom(s, { id: 'b', name: 'ANA' })).toEqual({ ok: false, error: 'NAME_TAKEN' })
    expect(joinRoom(s, { id: 'b', name: '   ' })).toEqual({ ok: false, error: 'NAME_INVALID' })
    expect(joinRoom(s, { id: 'b', name: 'x'.repeat(21) })).toEqual({ ok: false, error: 'NAME_INVALID' })
  })

  it('sala llena con 20', () => {
    const s = lobbyWith(20)
    expect(joinRoom(s, { id: 'z', name: 'Otro' })).toEqual({ ok: false, error: 'ROOM_FULL' })
  })

  it('ladrones automáticos', () => {
    expect(effectiveLadrones(lobbyWith(5))).toBe(1)
    expect(effectiveLadrones(lobbyWith(7))).toBe(1)
    expect(effectiveLadrones(lobbyWith(8))).toBe(2)
    expect(effectiveLadrones(lobbyWith(12))).toBe(3)
  })

  it('startGame valida', () => {
    const rng = mulberry32(1)
    expect(startGame(lobbyWith(4), 'p1', rng)).toEqual({ ok: false, error: 'NOT_ENOUGH_PLAYERS' })
    expect(startGame(lobbyWith(6), 'p2', rng)).toEqual({ ok: false, error: 'NOT_HOST' })
    const s = unwrap(updateSettings(lobbyWith(6), 'p1', { ladrones: 3 }))
    expect(startGame(s, 'p1', rng)).toEqual({ ok: false, error: 'INVALID_SETTINGS' })
  })

  it('updateSettings solo host', () => {
    expect(updateSettings(lobbyWith(5), 'p2', { revealRoleOnDeath: false })).toEqual({ ok: false, error: 'NOT_HOST' })
    const s = unwrap(updateSettings(lobbyWith(5), 'p1', { revealRoleOnDeath: false }))
    expect(s.settings.revealRoleOnDeath).toBe(false)
  })

  it('reparte roles de forma determinista', () => {
    const s = unwrap(startGame(lobbyWith(8), 'p1', mulberry32(1)))
    const count = (r: string) => s.players.filter((p) => p.roleId === r).length
    expect([count('ladron'), count('policia'), count('doctor'), count('pueblo')]).toEqual([2, 1, 1, 4])
    expect(s.phase).toBe('roles')
    expect(s.round).toBe(1)
    const s2 = unwrap(startGame(lobbyWith(8), 'p1', mulberry32(1)))
    expect(s2.players.map((p) => p.roleId)).toEqual(s.players.map((p) => p.roleId))
  })

  it('no se puede unir con la partida empezada', () => {
    const s = unwrap(startGame(lobbyWith(5), 'p1', mulberry32(1)))
    expect(joinRoom(s, { id: 'z', name: 'Tarde' })).toEqual({ ok: false, error: 'GAME_IN_PROGRESS' })
  })

  it('cuando todos están listos empieza la noche', () => {
    let s = unwrap(startGame(lobbyWith(8), 'p1', mulberry32(1)))
    for (let i = 1; i <= 7; i++) s = unwrap(markReady(s, `p${i}`))
    expect(s.phase).toBe('roles')
    s = unwrap(markReady(s, 'p8'))
    expect(s.phase).toBe('night')
  })

  it('updateSettings rechaza payloads malformados y claves desconocidas', () => {
    const s = lobbyWith(5)
    for (const bad of [undefined, null, 'x', { ladrones: 'dos' }, { ladrones: 1.5 }, { revealRoleOnDeath: 'si' }])
      expect(updateSettings(s, 'p1', bad as never)).toEqual({ ok: false, error: 'INVALID_SETTINGS' })
    const r = unwrap(updateSettings(s, 'p1', { ladrones: 1, hack: 'x'.repeat(10) } as never))
    expect(r.settings).toEqual({ ladrones: 1, revealRoleOnDeath: true })
  })

  it('cada jugador recibe un avatar al entrar, rotando entre los disponibles', () => {
    const s = lobbyWith(10)
    expect(s.players.slice(0, 8).map((p) => p.avatarId)).toEqual([...AVATAR_IDS])
    expect(s.players[8].avatarId).toBe(AVATAR_IDS[0])
  })

  it('se puede elegir avatar en el lobby', () => {
    const s = unwrap(setAvatar(lobbyWith(5), 'p2', 'herrero'))
    expect(s.players[1].avatarId).toBe('herrero')
    expect(setAvatar(s, 'p2', 'dragon')).toEqual({ ok: false, error: 'INVALID_TARGET' })
    expect(setAvatar(s, 'p2', undefined as never)).toEqual({ ok: false, error: 'INVALID_TARGET' })
    const started = unwrap(startGame(s, 'p1', mulberry32(1)))
    expect(setAvatar(started, 'p2', 'abuela')).toEqual({ ok: false, error: 'WRONG_PHASE' })
  })

  it('listo en el lobby se activa y desactiva, y se reinicia al empezar', () => {
    let s = unwrap(toggleReady(lobbyWith(5), 'p2'))
    expect(s.players[1].lobbyReady).toBe(true)
    s = unwrap(toggleReady(s, 'p2'))
    expect(s.players[1].lobbyReady).toBe(false)
    s = unwrap(toggleReady(s, 'p3'))
    const started = unwrap(startGame(s, 'p1', mulberry32(1)))
    expect(started.players.every((p) => !p.lobbyReady)).toBe(true)
    expect(toggleReady(started, 'p2')).toEqual({ ok: false, error: 'WRONG_PHASE' })
  })

  it('no muta el estado original', () => {
    const s = lobbyWith(5)
    const before = structuredClone(s)
    joinRoom(s, { id: 'z', name: 'Nuevo' })
    updateSettings(s, 'p1', { ladrones: 1 })
    startGame(s, 'p1', mulberry32(3))
    expect(s).toEqual(before)
  })
})
