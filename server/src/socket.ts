import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import { Server, type Socket } from 'socket.io'
import type { ActionAck, ClientAction, ClientToServerEvents, PlayerId, ServerToClientEvents } from '@nightsus/shared'
import { RoomManager } from './rooms'
import type { Rng } from './engine/types'

type IOSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, { code?: string; playerId?: PlayerId }>

const ACTION_TYPES = new Set<ClientAction['type']>([
  'updateSettings',
  'start',
  'ready',
  'nightAction',
  'openVoting',
  'vote',
  'confirmVote',
  'continueToNight',
  'kick',
  'playAgain',
  'setAvatar',
  'toggleReady',
  'leave',
])

const channel = (code: string, playerId: PlayerId) => `player:${code}:${playerId}`
const safeAck = <T extends (...a: any[]) => void>(ack: unknown): T => (typeof ack === 'function' ? ack : () => {}) as T

export function createServer(opts: { rng?: Rng; staticDir?: string } = {}) {
  const app = express()
  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    app.use(express.static(opts.staticDir))
    app.get('*', (_req, res) => res.sendFile(path.join(opts.staticDir!, 'index.html')))
  }
  const httpServer = http.createServer(app)
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer)

  const members = new Map<string, Set<PlayerId>>()
  const sockets = new Map<string, number>() // canal -> sockets abiertos
  const rejoinSockets = new Map<string, string>() // requestId -> socket.id

  const rooms = new RoomManager({
    rng: opts.rng,
    onChange: (code) => {
      const now = new Set(rooms.playerIds(code))
      for (const id of members.get(code) ?? []) if (!now.has(id)) io.to(channel(code, id)).emit('kicked')
      members.set(code, now)
      // Cada jugador recibe solo su propia vista.
      for (const id of now) io.to(channel(code, id)).emit('state', rooms.viewFor(code, id))
    },
  })

  function attach(socket: IOSocket, code: string, playerId: PlayerId) {
    detach(socket)
    socket.data = { code, playerId }
    const ch = channel(code, playerId)
    socket.join(ch)
    sockets.set(ch, (sockets.get(ch) ?? 0) + 1)
    rooms.setConnected(code, playerId, true) // dispara el envío del estado
  }

  function detach(socket: IOSocket) {
    const { code, playerId } = socket.data
    if (!code || !playerId) return
    const ch = channel(code, playerId)
    socket.leave(ch)
    socket.data = {}
    const left = (sockets.get(ch) ?? 1) - 1
    if (left > 0) sockets.set(ch, left)
    else {
      sockets.delete(ch)
      rooms.setConnected(code, playerId, false)
    }
  }

  io.on('connection', (socket: IOSocket) => {
    // Ningún mensaje de un cliente puede tirar el proceso: si un handler explota,
    // se responde con error y se registra.
    const on = ((event: string, handler: (p: any, ack: any) => void) =>
      socket.on(event as any, (p: unknown, rawAck: unknown) => {
        try {
          handler(p, rawAck)
        } catch (err) {
          console.error(`Error en ${event}:`, err)
          safeAck<ActionAck>(rawAck)({ ok: false, error: 'WRONG_PHASE' })
        }
      })) as unknown as IOSocket['on']
    const myRejoins: { code: string; requestId: string }[] = []

    on('room:create', (p, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const r = rooms.create(p?.name)
      if ('error' in r) return ack({ ok: false, error: r.error })
      ack({ ok: true, ...r })
      attach(socket, r.code, r.playerId)
    })

    on('room:join', (p, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const r = rooms.join(p?.code, p?.name)
      if ('error' in r) return ack({ ok: false, error: r.error })
      ack({ ok: true, ...r })
      attach(socket, r.code, r.playerId)
    })

    on('room:resume', (p, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const r = rooms.resume(p?.code, p?.token)
      if ('error' in r) return ack({ ok: false, error: r.error })
      const code = rooms.normalizeCode(p.code)
      ack({ ok: true, code, playerId: r.playerId, token: p.token })
      attach(socket, code, r.playerId)
    })

    on('room:requestRejoin', (p, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const r = rooms.requestRejoin(p?.code, p?.name)
      if ('error' in r) return ack({ ok: false, error: r.error })
      rejoinSockets.set(r.requestId, socket.id)
      myRejoins.push({ code: rooms.normalizeCode(p.code), requestId: r.requestId })
      ack({ ok: true, requestId: r.requestId })
    })

    on('host:resolveRejoin', (p, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const { code, playerId } = socket.data
      if (!code || !playerId) return ack({ ok: false, error: 'NOT_IN_GAME' })
      const r = rooms.resolveRejoin(code, playerId, p?.requestId, Boolean(p?.approve))
      if ('error' in r) return ack({ ok: false, error: r.error })
      const target = rejoinSockets.get(p.requestId)
      rejoinSockets.delete(p.requestId)
      if (target) {
        if (r.approved) io.to(target).emit('rejoin:approved', { code, ...r.approved })
        else io.to(target).emit('rejoin:rejected')
      }
      ack({ ok: true })
    })

    on('game:action', (a, rawAck) => {
      const ack = safeAck<typeof rawAck>(rawAck)
      const { code, playerId } = socket.data
      if (!code || !playerId) return ack({ ok: false, error: 'NOT_IN_GAME' })
      if (!a || typeof a !== 'object' || !ACTION_TYPES.has(a.type)) return ack({ ok: false, error: 'WRONG_PHASE' })
      if (a.type === 'leave') {
        // Sale de su canal antes de actuar: así no le llega el aviso de "te sacaron".
        const ch = channel(code, playerId)
        socket.leave(ch)
        socket.data = {}
        const left = (sockets.get(ch) ?? 1) - 1
        if (left > 0) sockets.set(ch, left)
        else sockets.delete(ch)
      }
      const r = rooms.act(code, playerId, a)
      ack('error' in r ? { ok: false, error: r.error } : { ok: true })
    })

    on('spray:send', (p, rawAck) => {
      const ack = safeAck<ActionAck>(rawAck)
      const { code, playerId } = socket.data
      if (!code || !playerId) return ack({ ok: false, error: 'NOT_IN_GAME' })
      const r = rooms.spray(code, playerId, p?.sprayId)
      if ('error' in r) return ack({ ok: false, error: r.error })
      // Las reacciones fantasma solo las ven otros eliminados.
      const to = r.ghost ? rooms.ghostIds(code) : rooms.playerIds(code)
      for (const id of to) io.to(channel(code, id)).emit('spray', { playerId, sprayId: p.sprayId, ghost: r.ghost })
      ack({ ok: true })
    })

    on('chat:send', (p, rawAck) => {
      const ack = safeAck<ActionAck>(rawAck)
      const { code, playerId } = socket.data
      if (!code || !playerId) return ack({ ok: false, error: 'NOT_IN_GAME' })
      const r = rooms.chat(code, playerId, p?.text)
      ack('error' in r ? { ok: false, error: r.error } : { ok: true })
    })

    socket.on('disconnect', () => {
      detach(socket)
      for (const r of myRejoins) {
        rejoinSockets.delete(r.requestId)
        rooms.cancelRejoin(r.code, r.requestId)
      }
    })
  })

  const hostTimer = setInterval(() => rooms.tickHosts(), 10_000)
  const sweepTimer = setInterval(() => rooms.sweep(), 5 * 60_000)

  return {
    httpServer,
    io,
    rooms,
    close: () =>
      new Promise<void>((resolve) => {
        clearInterval(hostTimer)
        clearInterval(sweepTimer)
        io.close(() => resolve())
      }),
  }
}
