import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ERROR_MESSAGES,
  type ClientAction,
  type ClientToServerEvents,
  type ErrorCode,
  type PlayerView,
  type ServerToClientEvents,
} from '@nightsus/shared'
import type { Socket } from 'socket.io-client'

export type GameSocket = Pick<Socket<ServerToClientEvents, ClientToServerEvents>, 'emit' | 'on' | 'off'>
export const SESSION_KEY = 'nightsus.session'

type Session = { code: string; token: string }
type ActResult = { ok: true } | { ok: false; error: ErrorCode }

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}
function saveSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    /* sin almacenamiento: la sesión dura lo que la pestaña */
  }
}

export function useGame(socket: GameSocket) {
  const [view, setView] = useState<PlayerView | null>(null)
  const [lastError, setLastError] = useState<ErrorCode | null>(null)
  const [rejoinPending, setRejoinPending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  /** Después de salir, se ignoran los estados viejos de la sala hasta entrar a otra. */
  const left = useRef(false)

  const fail = useCallback((e: ErrorCode | null) => setLastError(e), [])

  const onRoomAck = useCallback(
    (r: { ok: true; code: string; token: string } | { ok: false; error: ErrorCode }) => {
      if (r.ok) {
        left.current = false
        saveSession({ code: r.code, token: r.token })
        fail(null)
      } else fail(r.error)
    },
    [fail],
  )

  useEffect(() => {
    const onState = (v: PlayerView) => {
      if (!left.current) setView(v)
    }
    const onApproved = (p: { code: string; token: string }) => {
      setRejoinPending(false)
      saveSession({ code: p.code, token: p.token })
      socket.emit('room:resume', { code: p.code, token: p.token }, onRoomAck)
    }
    const onRejected = () => {
      setRejoinPending(false)
      setNotice('El host no aceptó tu pedido para volver.')
    }
    const onKicked = () => {
      saveSession(null)
      setView(null)
      setNotice('El host te sacó de la sala.')
    }
    const resume = () => {
      const s = loadSession()
      if (!s) return
      socket.emit('room:resume', s, (r) => {
        if (r.ok) return fail(null)
        saveSession(null)
        setView(null)
      })
    }
    socket.on('state', onState)
    socket.on('rejoin:approved', onApproved)
    socket.on('rejoin:rejected', onRejected)
    socket.on('kicked', onKicked)
    // Al reconectar (celular bloqueado, wifi que se corta) volvemos a nuestro lugar.
    ;(socket.on as (e: string, cb: () => void) => void)('connect', resume)
    resume()
    return () => {
      socket.off('state', onState)
      socket.off('rejoin:approved', onApproved)
      socket.off('rejoin:rejected', onRejected)
      socket.off('kicked', onKicked)
      ;(socket.off as (e: string, cb: () => void) => void)('connect', resume)
    }
  }, [socket, onRoomAck, fail])

  const create = useCallback((name: string) => socket.emit('room:create', { name }, onRoomAck), [socket, onRoomAck])
  const join = useCallback((code: string, name: string) => socket.emit('room:join', { code, name }, onRoomAck), [socket, onRoomAck])

  const requestRejoin = useCallback(
    (code: string, name: string) =>
      socket.emit('room:requestRejoin', { code, name }, (r) => {
        if (r.ok) {
          setRejoinPending(true)
          fail(null)
        } else fail(r.error)
      }),
    [socket, fail],
  )

  const act = useCallback(
    (a: ClientAction) =>
      new Promise<ActResult>((resolve) =>
        socket.emit('game:action', a, (r) => {
          fail(r.ok ? null : r.error)
          resolve(r)
        }),
      ),
    [socket, fail],
  )

  const sendChat = useCallback(
    (text: string) => new Promise<ActResult>((resolve) => socket.emit('chat:send', { text }, resolve)),
    [socket],
  )

  const resolveRejoin = useCallback(
    (requestId: string, approve: boolean) => socket.emit('host:resolveRejoin', { requestId, approve }, () => {}),
    [socket],
  )

  const leave = useCallback(async () => {
    left.current = true
    await new Promise<ActResult>((resolve) => socket.emit('game:action', { type: 'leave' }, resolve))
    saveSession(null)
    setView(null)
    fail(null)
  }, [socket, fail])

  return {
    view,
    lastError,
    error: lastError ? ERROR_MESSAGES[lastError] : null,
    rejoinPending,
    notice,
    clearNotice: () => setNotice(null),
    create,
    join,
    requestRejoin,
    act,
    sendChat,
    resolveRejoin,
    leave,
  }
}

export type Game = ReturnType<typeof useGame>
