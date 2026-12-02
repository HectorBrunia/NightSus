import { describe, it, expect, beforeEach } from 'vitest'
import { RoomManager } from '../src/rooms'
import { mulberry32 } from '../src/engine/rng'

type Joined = { code: string; playerId: string; token: string }
function okJoin(r: Joined | { error: string }): Joined {
  if ('error' in r) throw new Error(r.error)
  return r
}

describe('RoomManager', () => {
  let now = 0
  let changes: string[] = []
  let rm: RoomManager
  beforeEach(() => {
    now = 1_000_000
    changes = []
    rm = new RoomManager({ rng: mulberry32(5), now: () => now, onChange: (c) => changes.push(c) })
  })

  function fullRoom(n = 5) {
    const host = okJoin(rm.create('Host'))
    const others = Array.from({ length: n - 1 }, (_, i) => okJoin(rm.join(host.code, `J${i + 2}`)))
    return { host, others }
  }

  it('crea códigos de 4 letras sin I ni O y acepta minúsculas', () => {
    for (let i = 0; i < 30; i++) expect(okJoin(rm.create(`H${i}`)).code).toMatch(/^[A-HJ-NP-Z]{4}$/)
    const { code } = okJoin(rm.create('Ana'))
    const j = okJoin(rm.join(`  ${code.toLowerCase()} `, 'Beto'))
    expect(j.code).toBe(code)
    expect(rm.join('ZZZZ', 'X')).toEqual({ error: 'ROOM_NOT_FOUND' })
    expect(rm.create('  ')).toEqual({ error: 'NAME_INVALID' })
  })

  it('reanuda con token', () => {
    const { host } = fullRoom()
    expect(rm.resume(host.code, host.token)).toEqual({ playerId: host.playerId })
    expect(rm.resume(host.code, 'otro')).toEqual({ error: 'INVALID_TOKEN' })
  })

  it('reingreso desde otro celular con aprobación del host', () => {
    const { host, others } = fullRoom()
    expect(rm.act(host.code, host.playerId, { type: 'start' })).toEqual({ ok: true })
    expect(rm.join(host.code, 'Tarde')).toEqual({ error: 'GAME_IN_PROGRESS' })
    expect(rm.requestRejoin(host.code, 'Nadie')).toEqual({ error: 'NOT_IN_GAME' })

    const req = rm.requestRejoin(host.code, 'j2')
    if ('error' in req) throw new Error(req.error)
    expect(rm.viewFor(host.code, host.playerId).pendingRejoins).toEqual([{ requestId: req.requestId, name: 'J2' }])
    expect(rm.viewFor(host.code, others[1].playerId).pendingRejoins).toEqual([])
    expect(rm.resolveRejoin(host.code, others[1].playerId, req.requestId, true)).toEqual({ error: 'NOT_HOST' })

    const r = rm.resolveRejoin(host.code, host.playerId, req.requestId, true)
    if ('error' in r || !r.approved) throw new Error('esperaba aprobación')
    expect(r.approved.playerId).toBe(others[0].playerId)
    expect(rm.resume(host.code, r.approved.token)).toEqual({ playerId: others[0].playerId })
    expect(rm.resume(host.code, others[0].token)).toEqual({ error: 'INVALID_TOKEN' })
    expect(rm.viewFor(host.code, host.playerId).pendingRejoins).toEqual([])

    const req2 = rm.requestRejoin(host.code, 'J3')
    if ('error' in req2) throw new Error(req2.error)
    expect(rm.resolveRejoin(host.code, host.playerId, req2.requestId, false)).toEqual({})
    expect(rm.resume(host.code, others[1].token)).toEqual({ playerId: others[1].playerId })
  })

  it('pedidos de reingreso: uno por jugador, con tope, y se pueden cancelar', () => {
    const { host } = fullRoom(8)
    rm.act(host.code, host.playerId, { type: 'start' })
    const ids = (r: { requestId: string } | { error: string }) => ('error' in r ? r.error : r.requestId)
    ids(rm.requestRejoin(host.code, 'J2'))
    const second = ids(rm.requestRejoin(host.code, 'J2'))
    expect(rm.viewFor(host.code, host.playerId).pendingRejoins).toEqual([{ requestId: second, name: 'J2' }])
    rm.cancelRejoin(host.code, second)
    expect(rm.viewFor(host.code, host.playerId).pendingRejoins).toEqual([])
    for (const n of ['J2', 'J3', 'J4', 'J5', 'J6', 'J7', 'J8']) rm.requestRejoin(host.code, n)
    expect(rm.viewFor(host.code, host.playerId).pendingRejoins.length).toBeLessThanOrEqual(5)
  })

  it('sprays: validan id, fase, vida y frecuencia', () => {
    const { host, others } = fullRoom(5)
    expect(rm.spray(host.code, host.playerId, 'risa')).toEqual({ ok: true, ghost: false })
    expect(rm.spray(host.code, host.playerId, 'risa')).toEqual({ error: 'TOO_FAST' })
    now += 2_600
    expect(rm.spray(host.code, host.playerId, 'risa')).toEqual({ ok: true, ghost: false })
    expect(rm.spray(host.code, others[0].playerId, 'dragon')).toEqual({ error: 'INVALID_TARGET' })
    rm.act(host.code, host.playerId, { type: 'start' })
    for (const p of [host, ...others]) rm.act(host.code, p.playerId, { type: 'ready' })
    now += 3_000
    expect(rm.spray(host.code, others[0].playerId, 'risa')).toEqual({ error: 'WRONG_PHASE' })
  })

  it('chat general: valida el texto, limita la frecuencia y lo ven todos', () => {
    const { host, others } = fullRoom(5)
    expect(rm.chat(host.code, host.playerId, '   ')).toEqual({ error: 'MESSAGE_INVALID' })
    expect(rm.chat(host.code, host.playerId, 'x'.repeat(201))).toEqual({ error: 'MESSAGE_INVALID' })
    expect(rm.chat(host.code, host.playerId, '  hola pueblo  ')).toEqual({ ok: true })
    expect(rm.chat(host.code, host.playerId, 'otra')).toEqual({ error: 'TOO_FAST' })
    const msg = rm.viewFor(host.code, others[0].playerId).chat
    expect(msg).toHaveLength(1)
    expect(msg[0]).toMatchObject({ playerId: host.playerId, name: 'Host', text: 'hola pueblo', channel: 'general' })
  })

  it('los eliminados escriben en el cementerio, que solo leen los eliminados hasta el final', () => {
    const { host, others } = fullRoom(5)
    rm.act(host.code, host.playerId, { type: 'start' })
    // Sacar a alguien que no sea de la mafia, para que la partida siga.
    const victim = others.find((o) => rm.viewFor(host.code, o.playerId).me.roleId !== 'ladron')!
    const alive = others.find((o) => o !== victim)!
    rm.act(host.code, host.playerId, { type: 'kick', targetId: victim.playerId })
    expect(rm.chat(host.code, victim.playerId, 'boo')).toEqual({ ok: true })
    expect(rm.viewFor(host.code, victim.playerId).chat.map((m) => m.channel)).toEqual(['cementerio'])
    expect(rm.viewFor(host.code, alive.playerId).chat).toEqual([])
  })

  it('el chat guarda los últimos 100 mensajes', () => {
    const { host } = fullRoom(5)
    for (let i = 0; i < 105; i++) {
      now += 1_000
      rm.chat(host.code, host.playerId, `m${i}`)
    }
    const chat = rm.viewFor(host.code, host.playerId).chat
    expect(chat).toHaveLength(100)
    expect(chat[0].text).toBe('m5')
  })

  it('sprays de eliminados son fantasmas', () => {
    const { host, others } = fullRoom(5)
    rm.act(host.code, host.playerId, { type: 'start' })
    // Sacar a alguien que no sea de la mafia, para que la partida siga.
    const victim = others.find((o) => rm.viewFor(host.code, o.playerId).me.roleId !== 'ladron')!
    const alive = others.find((o) => o !== victim)!
    rm.act(host.code, host.playerId, { type: 'kick', targetId: victim.playerId })
    for (const p of [host, ...others]) rm.act(host.code, p.playerId, { type: 'ready' })
    // De noche: los vivos no pueden reaccionar, los fantasmas sí (solo los ven otros eliminados).
    expect(rm.spray(host.code, alive.playerId, 'risa')).toEqual({ error: 'WRONG_PHASE' })
    expect(rm.spray(host.code, victim.playerId, 'risa')).toEqual({ ok: true, ghost: true })
    expect(alive).toBeDefined()
  })

  it('al salir se pierde la sesión, y si sale el último la sala se borra', () => {
    const { host, others } = fullRoom(2)
    expect(rm.act(host.code, others[0].playerId, { type: 'leave' })).toEqual({ ok: true })
    expect(rm.resume(host.code, others[0].token)).toEqual({ error: 'INVALID_TOKEN' })
    expect(rm.hasRoom(host.code)).toBe(true)
    expect(rm.act(host.code, host.playerId, { type: 'leave' })).toEqual({ ok: true })
    expect(rm.hasRoom(host.code)).toBe(false)
  })

  it('abandonar en plena partida también corta la sesión', () => {
    const { host, others } = fullRoom(5)
    rm.act(host.code, host.playerId, { type: 'start' })
    rm.act(host.code, others[0].playerId, { type: 'leave' })
    expect(rm.resume(host.code, others[0].token)).toEqual({ error: 'INVALID_TOKEN' })
  })

  it('acciones avisan cambios y devuelven errores del motor', () => {
    const { host, others } = fullRoom()
    changes = []
    expect(rm.act(host.code, others[0].playerId, { type: 'start' })).toEqual({ error: 'NOT_HOST' })
    expect(changes).toEqual([])
    rm.act(host.code, host.playerId, { type: 'start' })
    expect(changes).toEqual([host.code])
  })

  it('borra salas inactivas después de 2 h', () => {
    const { host } = fullRoom()
    now += 60 * 60 * 1000
    rm.sweep()
    expect(rm.resume(host.code, host.token)).toEqual({ playerId: host.playerId })
    now += 2 * 60 * 60 * 1000 + 1
    rm.sweep()
    expect(rm.resume(host.code, host.token)).toEqual({ error: 'ROOM_NOT_FOUND' })
  })

  it('pasa el host si está desconectado más de 60 s', () => {
    const { host, others } = fullRoom()
    rm.setConnected(host.code, host.playerId, false)
    now += 59_000
    rm.tickHosts()
    expect(rm.viewFor(host.code, host.playerId).me.isHost).toBe(true)
    now += 2_000
    rm.tickHosts()
    expect(rm.viewFor(host.code, others[0].playerId).me.isHost).toBe(true)
  })
})
