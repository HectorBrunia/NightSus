import { render, screen, fireEvent } from '@testing-library/react'
import type { PlayerView } from '@nightsus/shared'
import { LeaveButton, leaveCopy } from './LeaveButton'
import type { Game } from '../useGame'

const view = (phase: PlayerView['phase'], alive = true) => ({ phase, me: { alive } }) as PlayerView

it('avisa distinto si abandonás en plena partida', () => {
  expect(leaveCopy(view('lobby')).confirm).toBe('Salir')
  expect(leaveCopy(view('night')).confirm).toBe('Abandonar')
  expect(leaveCopy(view('night', false)).confirm).toBe('Salir')
  expect(leaveCopy(view('ended')).confirm).toBe('Salir')
})

it('pide confirmación antes de salir', () => {
  const leave = vi.fn(async () => {})
  render(<LeaveButton view={view('day')} game={{ leave } as unknown as Game} />)
  fireEvent.click(screen.getByRole('button', { name: 'Salir de la sala' }))
  expect(screen.getByText('¿Abandonar la partida?')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(leave).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Salir de la sala' }))
  fireEvent.click(screen.getByRole('button', { name: 'Abandonar' }))
  expect(leave).toHaveBeenCalledOnce()
})
