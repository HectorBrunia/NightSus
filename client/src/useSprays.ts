import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { SPRAY_COOLDOWN_MS, SPRAY_IDS, type ErrorCode, type PlayerId } from '@nightsus/shared'
import type { GameSocket } from './useGame'

export const SPRAY_VISIBLE_MS = 2200

type Active = Record<PlayerId, { sprayId: string; key: number; ghost: boolean }>

/** Reacciones en vivo: las que llegan del servidor y el envío con cooldown. */
export function useSprays(socket: GameSocket) {
  const [active, setActive] = useState<Active>({})
  const [coolingDown, setCoolingDown] = useState(false)
  const [error, setError] = useState<ErrorCode | null>(null)
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const counter = useRef(0)

  useEffect(() => {
    const onSpray = (p: { playerId: PlayerId; sprayId: string; ghost?: boolean }) => {
      if (!(SPRAY_IDS as readonly string[]).includes(p?.sprayId)) return
      const key = ++counter.current
      setActive((a) => ({ ...a, [p.playerId]: { sprayId: p.sprayId, key, ghost: !!p.ghost } }))
      clearTimeout(timers.current[p.playerId])
      timers.current[p.playerId] = setTimeout(() => {
        setActive((a) => {
          if (a[p.playerId]?.key !== key) return a
          const { [p.playerId]: _, ...rest } = a
          return rest
        })
      }, SPRAY_VISIBLE_MS)
    }
    socket.on('spray', onSpray)
    const pending = timers.current
    return () => {
      socket.off('spray', onSpray)
      Object.values(pending).forEach(clearTimeout)
    }
  }, [socket])

  const send = useCallback(
    (sprayId: string) => {
      if (coolingDown) return
      setCoolingDown(true)
      setTimeout(() => setCoolingDown(false), SPRAY_COOLDOWN_MS)
      socket.emit('spray:send', { sprayId }, (r) => setError(r.ok ? null : r.error))
    },
    [socket, coolingDown],
  )

  return { active, send, coolingDown, error }
}

export type Sprays = ReturnType<typeof useSprays>

const SprayContext = createContext<Active>({})
export const SprayProvider = SprayContext.Provider
export const useActiveSprays = () => useContext(SprayContext)
