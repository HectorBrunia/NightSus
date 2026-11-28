import { renderHook, act } from '@testing-library/react'
import { useSprays, SPRAY_VISIBLE_MS } from './useSprays'
import type { GameSocket } from './useGame'

function fakeSocket(ack: unknown = { ok: true }) {
  const listeners: Record<string, ((...a: any[]) => void)[]> = {}
  const sent: unknown[] = []
  const socket = {
    emit: (event: string, payload: unknown, cb?: (r: unknown) => void) => {
      sent.push({ event, payload })
      cb?.(ack)
    },
    on: (event: string, cb: any) => void (listeners[event] ??= []).push(cb),
    off: (event: string, cb: any) => void (listeners[event] = (listeners[event] ?? []).filter((x) => x !== cb)),
  } as unknown as GameSocket
  return { socket, sent, fire: (e: string, p: unknown) => listeners[e]?.forEach((cb) => cb(p)) }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('muestra el spray de un jugador y lo saca después de un rato', () => {
  const f = fakeSocket()
  const { result } = renderHook(() => useSprays(f.socket))
  act(() => f.fire('spray', { playerId: 'p2', sprayId: 'risa' }))
  expect(result.current.active.p2?.sprayId).toBe('risa')
  act(() => vi.advanceTimersByTime(SPRAY_VISIBLE_MS + 50))
  expect(result.current.active.p2).toBeUndefined()
})

it('mandar un spray lo emite y bloquea el botón durante el cooldown', () => {
  const f = fakeSocket()
  const { result } = renderHook(() => useSprays(f.socket))
  act(() => result.current.send('sospecha'))
  expect(f.sent).toContainEqual({ event: 'spray:send', payload: { sprayId: 'sospecha' } })
  expect(result.current.coolingDown).toBe(true)
  act(() => vi.advanceTimersByTime(2600))
  expect(result.current.coolingDown).toBe(false)
})

it('ignora sprays desconocidos', () => {
  const f = fakeSocket()
  const { result } = renderHook(() => useSprays(f.socket))
  act(() => f.fire('spray', { playerId: 'p2', sprayId: 'dragon' }))
  expect(result.current.active).toEqual({})
})

it('marca los sprays fantasma', () => {
  const f = fakeSocket()
  const { result } = renderHook(() => useSprays(f.socket))
  act(() => f.fire('spray', { playerId: 'p3', sprayId: 'risa', ghost: true }))
  expect(result.current.active.p3?.ghost).toBe(true)
})
