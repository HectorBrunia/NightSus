import { renderHook, act, waitFor } from '@testing-library/react'
import { useGame, SESSION_KEY, type GameSocket } from './useGame'

function fakeSocket(responses: Record<string, unknown>) {
  const sent: { event: string; payload: unknown }[] = []
  const listeners: Record<string, ((...a: any[]) => void)[]> = {}
  const socket: GameSocket = {
    emit: ((event: string, payload: unknown, ack?: (r: unknown) => void) => {
      sent.push({ event, payload })
      ack?.(responses[event])
    }) as GameSocket['emit'],
    on: ((event: string, cb: any) => {
      ;(listeners[event] ??= []).push(cb)
    }) as GameSocket['on'],
    off: ((event: string, cb: any) => {
      listeners[event] = (listeners[event] ?? []).filter((x) => x !== cb)
    }) as GameSocket['off'],
  }
  return { socket, sent, fire: (event: string, ...args: unknown[]) => listeners[event]?.forEach((cb) => cb(...args)) }
}

beforeEach(() => localStorage.clear())

it('al montar con sesión guardada reanuda la partida', () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ code: 'ABCD', token: 't1' }))
  const f = fakeSocket({ 'room:resume': { ok: true, code: 'ABCD', playerId: 'p', token: 't1' } })
  renderHook(() => useGame(f.socket))
  expect(f.sent).toContainEqual({ event: 'room:resume', payload: { code: 'ABCD', token: 't1' } })
})

it('si el token no sirve, borra la sesión y vuelve al inicio', async () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ code: 'ABCD', token: 'viejo' }))
  const f = fakeSocket({ 'room:resume': { ok: false, error: 'INVALID_TOKEN' } })
  const { result } = renderHook(() => useGame(f.socket))
  await waitFor(() => expect(localStorage.getItem(SESSION_KEY)).toBeNull())
  expect(result.current.view).toBeNull()
})

it('crear sala guarda la sesión y recibe la vista', async () => {
  const f = fakeSocket({ 'room:create': { ok: true, code: 'WXYZ', playerId: 'p1', token: 'tok' } })
  const { result } = renderHook(() => useGame(f.socket))
  act(() => result.current.create('Ana'))
  expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toEqual({ code: 'WXYZ', token: 'tok' })
  act(() => f.fire('state', { code: 'WXYZ', phase: 'lobby' }))
  await waitFor(() => expect(result.current.view?.code).toBe('WXYZ'))
})

it('salir avisa al servidor, borra la sesión y vuelve al inicio', async () => {
  const f = fakeSocket({ 'room:create': { ok: true, code: 'WXYZ', playerId: 'p1', token: 'tok' }, 'game:action': { ok: true } })
  const { result } = renderHook(() => useGame(f.socket))
  act(() => result.current.create('Ana'))
  act(() => f.fire('state', { code: 'WXYZ', phase: 'lobby' }))
  await act(async () => {
    await result.current.leave()
  })
  expect(f.sent).toContainEqual({ event: 'game:action', payload: { type: 'leave' } })
  expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  expect(result.current.view).toBeNull()
  // Si llega un estado viejo de la sala después de salir, no vuelve a mostrarla.
  act(() => f.fire('state', { code: 'WXYZ', phase: 'lobby' }))
  expect(result.current.view).toBeNull()
})

it('muestra el error en español si no se puede unir', () => {
  const f = fakeSocket({ 'room:join': { ok: false, error: 'ROOM_NOT_FOUND' } })
  const { result } = renderHook(() => useGame(f.socket))
  act(() => result.current.join('ZZZZ', 'Beto'))
  expect(result.current.error).toBe('No existe una sala con ese código.')
  expect(result.current.lastError).toBe('ROOM_NOT_FOUND')
})
