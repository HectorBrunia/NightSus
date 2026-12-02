import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { AddressInfo } from 'node:net'
import { io as ioc, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, PlayerView, ServerToClientEvents } from '@nightsus/shared'
import { createServer } from '../src/socket'
import { mulberry32 } from '../src/engine/rng'

type CSocket = Socket<ServerToClientEvents, ClientToServerEvents>

class TestClient {
  socket: CSocket
  states: PlayerView[] = []
  code = ''
  token = ''
  playerId = ''
  constructor(url: string) {
    this.socket = ioc(url, { transports: ['websocket'], forceNew: true })
    this.socket.on('state', (v) => this.states.push(v))
  }
  get view(): PlayerView {
    return this.states[this.states.length - 1]
  }
  emit(event: string, payload: unknown): Promise<any> {
    return new Promise((resolve) => (this.socket.emit as any)(event, payload, resolve))
  }
  async enter(event: 'room:create' | 'room:join' | 'room:resume', payload: object) {
    const r = await this.emit(event, payload)
    if (!r.ok) throw new Error(r.error)
    Object.assign(this, { code: r.code, token: r.token, playerId: r.playerId })
    return r
  }
  waitFor(pred: (v: PlayerView) => boolean, ms = 2000): Promise<PlayerView> {
    return new Promise((resolve, reject) => {
      const check = () => {
        if (this.view && pred(this.view)) {
          clearInterval(timer)
          clearTimeout(timeout)
          resolve(this.view)
        }
      }
      const timer = setInterval(check, 10)
      const timeout = setTimeout(() => {
        clearInterval(timer)
        reject(new Error(`timeout esperando estado; último: ${JSON.stringify(this.view?.phase)}`))
      }, ms)
      check()
    })
  }
  act(action: object) {
    return this.emit('game:action', action)
  }
}

/** Elige un objetivo válido según la vista del propio jugador. */
function nightTarget(v: PlayerView): string {
  if (v.me.roleId === 'doctor') return v.me.id
  return v.players.find(
    (p) => p.alive && p.id !== v.me.id && !v.blockedTargets.includes(p.id) && !v.teammates.includes(p.id),
  )!.id
}

/** Roles ajenos visibles sin derecho a verlos. */
function leaks(v: PlayerView): string[] {
  return v.players
    .filter((p) => p.id !== v.me.id && p.revealedRole !== null)
    .filter((p) => {
      if (v.phase === 'ended') return false
      if (!p.alive && v.settings.revealRoleOnDeath) return false
      if (v.teammates.includes(p.id)) return false
      return true
    })
    .map((p) => p.id)
}

describe('partida completa por sockets', () => {
  let srv: ReturnType<typeof createServer>
  let url: string
  const clients: TestClient[] = []

  beforeAll(async () => {
    srv = createServer({ rng: mulberry32(7) })
    await new Promise<void>((r) => srv.httpServer.listen(0, r))
    url = `http://localhost:${(srv.httpServer.address() as AddressInfo).port}`
  })
  afterAll(async () => {
    for (const c of clients) c.socket.disconnect()
    await srv.close()
  })

  it('mensajes malformados no tiran el servidor', async () => {
    const evil = new TestClient(url)
    clients.push(evil)
    await evil.enter('room:create', { name: 'Malo' })
    const garbage: [string, unknown][] = [
      ['game:action', { type: 'updateSettings' }],
      ['game:action', { type: 'updateSettings', settings: null }],
      ['game:action', null],
      ['game:action', { type: 'nightAction' }],
      ['game:action', { type: 'kick', targetId: { x: 1 } }],
      ['room:join', null],
      ['room:create', null],
      ['room:resume', null],
      ['room:requestRejoin', null],
      ['host:resolveRejoin', null],
    ]
    for (const [event, payload] of garbage) {
      const r = await Promise.race([evil.emit(event, payload), new Promise((res) => setTimeout(() => res('sin respuesta'), 500))])
      expect(r).toMatchObject({ ok: false })
    }
    const probe = new TestClient(url)
    clients.push(probe)
    expect((await probe.emit('room:create', { name: 'Sigo' })).ok).toBe(true)
  })

  it('un spray llega a todos los de la sala', async () => {
    const a = new TestClient(url)
    const b = new TestClient(url)
    clients.push(a, b)
    await a.enter('room:create', { name: 'Ana' })
    await b.enter('room:join', { code: a.code, name: 'Beto' })
    const got = new Promise<{ playerId: string; sprayId: string }>((res) => b.socket.on('spray' as never, res as never))
    expect(await a.emit('spray:send', { sprayId: 'sospecha' })).toEqual({ ok: true })
    expect(await got).toEqual({ playerId: a.playerId, sprayId: 'sospecha', ghost: false })
  })

  it('un mensaje de chat llega en la vista de todos', async () => {
    const a = new TestClient(url)
    const b = new TestClient(url)
    clients.push(a, b)
    await a.enter('room:create', { name: 'Ana' })
    await b.enter('room:join', { code: a.code, name: 'Beto' })
    expect(await a.emit('chat:send', { text: 'buenas' })).toEqual({ ok: true })
    const v = await b.waitFor((v) => (v as any).chat?.length === 1)
    expect((v as any).chat[0]).toMatchObject({ name: 'Ana', text: 'buenas' })
  })

  it('salir de la sala no avisa "te sacaron" y los demás ven la lista actualizada', async () => {
    const a = new TestClient(url)
    const b = new TestClient(url)
    clients.push(a, b)
    await a.enter('room:create', { name: 'Ana' })
    await b.enter('room:join', { code: a.code, name: 'Beto' })
    await a.waitFor((v) => v.players.length === 2)
    let kicked = false
    b.socket.on('kicked', () => (kicked = true))
    expect(await b.act({ type: 'leave' })).toEqual({ ok: true })
    await a.waitFor((v) => v.players.length === 1)
    await new Promise((r) => setTimeout(r, 100))
    expect(kicked).toBe(false)
  })

  it('se juega de punta a punta sin filtrar roles y sobrevive a una recarga', async () => {
    const game: TestClient[] = []
    for (let i = 0; i < 6; i++) game.push(new TestClient(url))
    clients.push(...game)
    const [host, ...rest] = game
    await host.enter('room:create', { name: 'Host' })
    for (const [i, c] of rest.entries()) await c.enter('room:join', { code: host.code.toLowerCase(), name: `J${i + 2}` })
    await host.waitFor((v) => v.players.length === 6)

    expect(await host.act({ type: 'start' })).toEqual({ ok: true })
    await Promise.all(game.map((c) => c.waitFor((v) => v.phase === 'roles' && v.me.roleId !== null)))
    for (const c of game) await c.act({ type: 'ready' })
    await Promise.all(game.map((c) => c.waitFor((v) => v.phase === 'night')))

    // Un jugador no-ladrón y no-host actúa, "recarga" y vuelve con su token.
    const reloader = rest.find((c) => c.view.me.roleId !== 'ladron')!
    const target = nightTarget(reloader.view)
    expect(await reloader.act({ type: 'nightAction', targetId: target })).toEqual({ ok: true })
    reloader.socket.disconnect()
    const fresh = new TestClient(url)
    clients.push(fresh)
    game.push(fresh)
    await fresh.enter('room:resume', { code: reloader.code, token: reloader.token })
    const resumed = await fresh.waitFor((v) => v.phase === 'night')
    expect(resumed.myNightTarget).toBe(target)
    expect(await fresh.act({ type: 'nightAction', targetId: target })).toEqual({ ok: false, error: 'ALREADY_ACTED' })

    const active = game.filter((c) => c !== reloader)
    for (const c of active.filter((c) => c !== fresh)) {
      expect(await c.act({ type: 'nightAction', targetId: nightTarget(c.view) })).toEqual({ ok: true })
    }
    await Promise.all(active.map((c) => c.waitFor((v) => v.phase === 'day')))
    expect(host.view.lastNight).not.toBeNull()

    expect(await host.act({ type: 'openVoting' })).toEqual({ ok: true })
    await Promise.all(active.map((c) => c.waitFor((v) => v.phase === 'voting')))
    const ladron = active.find((c) => c.view.me.roleId === 'ladron')!
    for (const c of active.filter((c) => c.view.me.alive)) {
      const vote = c === ladron ? 'nadie' : ladron.playerId
      // Primero vota otra cosa y cambia de opinión antes de confirmar.
      expect(await c.act({ type: 'vote', targetId: 'nadie' })).toEqual({ ok: true })
      expect(await c.act({ type: 'vote', targetId: vote })).toEqual({ ok: true })
      expect(await c.act({ type: 'confirmVote' })).toEqual({ ok: true })
    }
    const end = await host.waitFor((v) => v.phase === 'ended')
    expect(end.winner).toEqual({ team: 'pueblo' })
    expect(end.lastVote!.expelledId).toBe(ladron.playerId)

    for (const c of clients) for (const v of c.states) expect(leaks(v)).toEqual([])
  })
})
