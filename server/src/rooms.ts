import { randomUUID } from 'node:crypto'
import { SPRAY_COOLDOWN_MS, SPRAY_IDS, type ClientAction, type ErrorCode, type PlayerId, type PlayerView } from '@nightsus/shared'
import { applyAction } from './engine/engine'
import { createRoom, validName } from './engine/lobby'
import { transferHost, setConnected } from './engine/admin'
import type { GameAction, GameState, Rng } from './engine/types'
import { viewFor } from './engine/view'

export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
export const ROOM_TTL_MS = 2 * 60 * 60 * 1000
export const HOST_GRACE_MS = 60 * 1000
export const MAX_PENDING_REJOINS = 5

interface Room {
  state: GameState
  tokens: Map<string, PlayerId>
  lastActivity: number
  disconnectedAt: Map<PlayerId, number>
  rejoins: Map<string, { playerId: PlayerId; name: string }>
  lastSpray: Map<PlayerId, number>
}

type Joined = { code: string; playerId: PlayerId; token: string }
type Err = { error: ErrorCode }

export class RoomManager {
  private rooms = new Map<string, Room>()
  private rng: Rng
  private now: () => number
  private onChange: (code: string) => void

  constructor(opts: { rng?: Rng; now?: () => number; onChange: (code: string) => void }) {
    this.rng = opts.rng ?? Math.random
    this.now = opts.now ?? Date.now
    this.onChange = opts.onChange
  }

  normalizeCode(raw: string): string {
    return String(raw ?? '').trim().toUpperCase()
  }

  private room(code: string): Room | undefined {
    return this.rooms.get(this.normalizeCode(code))
  }

  private newCode(): string {
    for (;;) {
      let code = ''
      for (let i = 0; i < 4; i++) code += CODE_ALPHABET[Math.floor(this.rng() * CODE_ALPHABET.length)]
      if (!this.rooms.has(code)) return code
    }
  }

  private issueToken(room: Room, playerId: PlayerId): string {
    for (const [t, id] of room.tokens) if (id === playerId) room.tokens.delete(t)
    const token = randomUUID()
    room.tokens.set(token, playerId)
    return token
  }

  private commit(code: string, room: Room, state: GameState): void {
    room.state = state
    room.lastActivity = this.now()
    this.onChange(code)
  }

  create(name: string): Joined | Err {
    const clean = validName(String(name ?? ''))
    if (!clean) return { error: 'NAME_INVALID' }
    const code = this.newCode()
    const playerId = randomUUID()
    const room: Room = {
      state: createRoom(code, { id: playerId, name: clean }),
      tokens: new Map(),
      lastActivity: this.now(),
      disconnectedAt: new Map(),
      rejoins: new Map(),
      lastSpray: new Map(),
    }
    this.rooms.set(code, room)
    return { code, playerId, token: this.issueToken(room, playerId) }
  }

  join(rawCode: string, name: string): Joined | Err {
    const code = this.normalizeCode(rawCode)
    const room = this.rooms.get(code)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    const playerId = randomUUID()
    const r = applyAction(room.state, { type: 'join', id: playerId, name: String(name ?? '') }, this.rng)
    if (!r.ok) return { error: r.error }
    this.commit(code, room, r.state)
    return { code, playerId, token: this.issueToken(room, playerId) }
  }

  resume(rawCode: string, token: string): { playerId: PlayerId } | Err {
    const room = this.room(rawCode)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    const playerId = room.tokens.get(token)
    if (!playerId || !room.state.players.some((p) => p.id === playerId)) return { error: 'INVALID_TOKEN' }
    return { playerId }
  }

  requestRejoin(rawCode: string, name: string): { requestId: string } | Err {
    const code = this.normalizeCode(rawCode)
    const room = this.rooms.get(code)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    const wanted = String(name ?? '').trim().toLowerCase()
    const player = room.state.players.find((p) => p.name.toLowerCase() === wanted)
    if (!player) return { error: 'NOT_IN_GAME' }
    // Un pedido pendiente por jugador (el nuevo reemplaza al viejo) y un tope total.
    for (const [id, r] of room.rejoins) if (r.playerId === player.id) room.rejoins.delete(id)
    if (room.rejoins.size >= MAX_PENDING_REJOINS) return { error: 'ROOM_FULL' }
    const requestId = randomUUID()
    room.rejoins.set(requestId, { playerId: player.id, name: player.name })
    room.lastActivity = this.now()
    this.onChange(code)
    return { requestId }
  }

  /** El que pidió volver se desconectó antes de que el host respondiera. */
  cancelRejoin(rawCode: string, requestId: string): void {
    const code = this.normalizeCode(rawCode)
    if (this.rooms.get(code)?.rejoins.delete(requestId)) this.onChange(code)
  }

  resolveRejoin(
    rawCode: string,
    hostId: PlayerId,
    requestId: string,
    approve: boolean,
  ): { approved?: { playerId: PlayerId; token: string } } | Err {
    const code = this.normalizeCode(rawCode)
    const room = this.rooms.get(code)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    if (room.state.hostId !== hostId) return { error: 'NOT_HOST' }
    const req = room.rejoins.get(requestId)
    if (!req) return { error: 'NOT_IN_GAME' }
    room.rejoins.delete(requestId)
    room.lastActivity = this.now()
    this.onChange(code)
    if (!approve) return {}
    return { approved: { playerId: req.playerId, token: this.issueToken(room, req.playerId) } }
  }

  act(rawCode: string, playerId: PlayerId, action: ClientAction): { ok: true } | Err {
    const code = this.normalizeCode(rawCode)
    const room = this.rooms.get(code)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    const r = applyAction(room.state, { ...action, actorId: playerId } as GameAction, this.rng)
    if (!r.ok) return { error: r.error }
    // Un jugador sacado en el lobby pierde su sesión.
    for (const [t, id] of room.tokens) if (!r.state.players.some((p) => p.id === id)) room.tokens.delete(t)
    this.commit(code, room, r.state)
    return { ok: true }
  }

  setConnected(rawCode: string, playerId: PlayerId, connected: boolean): void {
    const code = this.normalizeCode(rawCode)
    const room = this.rooms.get(code)
    if (!room) return
    if (connected) room.disconnectedAt.delete(playerId)
    else room.disconnectedAt.set(playerId, this.now())
    room.state = setConnected(room.state, playerId, connected)
    this.onChange(code)
  }

  /** Valida una reacción: no de noche, no de muertos durante la partida, y con cooldown. */
  spray(rawCode: string, playerId: PlayerId, sprayId: string): { ok: true } | Err {
    const room = this.room(rawCode)
    if (!room) return { error: 'ROOM_NOT_FOUND' }
    const player = room.state.players.find((p) => p.id === playerId)
    if (!player) return { error: 'NOT_IN_GAME' }
    if (!(SPRAY_IDS as readonly string[]).includes(sprayId)) return { error: 'INVALID_TARGET' }
    const phase = room.state.phase
    if (phase === 'night' || phase === 'roles') return { error: 'WRONG_PHASE' }
    if (!player.alive && phase !== 'lobby' && phase !== 'ended') return { error: 'DEAD_PLAYER' }
    const last = room.lastSpray.get(playerId)
    if (last !== undefined && this.now() - last < SPRAY_COOLDOWN_MS) return { error: 'TOO_FAST' }
    room.lastSpray.set(playerId, this.now())
    return { ok: true }
  }

  viewFor(rawCode: string, playerId: PlayerId): PlayerView {
    const room = this.room(rawCode)
    if (!room) throw new Error('ROOM_NOT_FOUND')
    const view = viewFor(room.state, playerId)
    if (view.me.isHost) view.pendingRejoins = [...room.rejoins].map(([requestId, r]) => ({ requestId, name: r.name }))
    return view
  }

  playerIds(rawCode: string): PlayerId[] {
    return this.room(rawCode)?.state.players.map((p) => p.id) ?? []
  }

  hasRoom(rawCode: string): boolean {
    return this.rooms.has(this.normalizeCode(rawCode))
  }

  sweep(): void {
    for (const [code, room] of this.rooms) if (this.now() - room.lastActivity > ROOM_TTL_MS) this.rooms.delete(code)
  }

  tickHosts(): void {
    for (const [code, room] of this.rooms) {
      const since = room.disconnectedAt.get(room.state.hostId)
      if (since === undefined || this.now() - since <= HOST_GRACE_MS) continue
      const next = transferHost(room.state)
      if (next.hostId !== room.state.hostId) {
        room.state = next
        this.onChange(code)
      }
    }
  }
}
