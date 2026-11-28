import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { PlayerView } from '@nightsus/shared'
import { Night } from './Night'
import type { Game } from '../useGame'

const players = ['L1', 'L2', 'D', 'U1', 'U2', 'U3'].map((id) => ({
  id,
  name: `Nombre${id}`,
  alive: true,
  connected: true,
  isHost: id === 'L1',
  revealedRole: null,
  avatarId: 'panadera',
  ready: false,
}))

function makeView(meId: string, roleId: string, extra: Partial<PlayerView> = {}): PlayerView {
  return {
    code: 'ABCD',
    phase: 'night',
    round: 1,
    settings: { ladrones: null, revealRoleOnDeath: true },
    me: { id: meId, name: `Nombre${meId}`, roleId, alive: true, isHost: false },
    players,
    teammates: [],
    teammateTargets: {},
    myNightTarget: null,
    myVote: null,
    myVoteConfirmed: false,
    liveVotes: {},
    confirmedVoters: [],
    myNightReport: null,
    chat: [],
    blockedTargets: [],
    policeResults: [],
    progress: { done: 0, total: 6 },
    lastNight: null,
    lastVote: null,
    winner: null,
    pendingRejoins: [],
    ...extra,
  }
}

function fakeGame() {
  const act = vi.fn(async () => ({ ok: true as const }))
  return { game: { act } as unknown as Game, act }
}

it('todos los roles ven la misma estructura: lista de jugadores y Confirmar', () => {
  const views = [
    makeView('L1', 'ladron', { teammates: ['L2'], blockedTargets: ['L2'] }),
    makeView('D', 'doctor', { blockedTargets: ['U1'] }),
    makeView('U1', 'pueblo'),
  ]
  for (const v of views) {
    const { unmount, container } = render(<Night view={v} game={fakeGame().game} />)
    expect(container.querySelectorAll('button.pick')).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeInTheDocument()
    unmount()
  }
})

it('el doctor no puede elegir a quien salvó la noche anterior', () => {
  render(<Night view={makeView('D', 'doctor', { blockedTargets: ['U1'] })} game={fakeGame().game} />)
  expect(screen.getByRole('button', { name: /NombreU1/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: /NombreU2/ })).toBeEnabled()
})

it('el doctor puede salvarse a sí mismo; el pueblo no puede elegirse', () => {
  const { unmount } = render(<Night view={makeView('D', 'doctor')} game={fakeGame().game} />)
  expect(screen.getByRole('button', { name: /NombreD/ })).toBeEnabled()
  unmount()
  render(<Night view={makeView('U1', 'pueblo', { blockedTargets: ['U1'] })} game={fakeGame().game} />)
  expect(screen.getByRole('button', { name: /NombreU1/ })).toBeDisabled()
})

it('al confirmar manda la acción y queda esperando', async () => {
  const { game, act } = fakeGame()
  render(<Night view={makeView('U1', 'pueblo')} game={game} />)
  expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /NombreU2/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
  expect(act).toHaveBeenCalledWith({ type: 'nightAction', targetId: 'U2' })
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Confirmar' })).toBeNull())
  expect(screen.getByText(/Esperando a los demás/)).toBeInTheDocument()
})

it('si la acción falla, se puede volver a elegir', async () => {
  const act = vi.fn(async () => ({ ok: false as const, error: 'INVALID_TARGET' as const }))
  render(<Night view={makeView('U1', 'pueblo')} game={{ act } as unknown as Game} />)
  fireEvent.click(screen.getByRole('button', { name: /NombreU2/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
  await waitFor(() => expect(act).toHaveBeenCalled())
  await waitFor(() => expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled())
})

it('el policía ve su resultado después de confirmar', () => {
  render(
    <Night
      view={makeView('U1', 'policia', {
        myNightTarget: 'L1',
        policeResults: [{ round: 1, targetId: 'L1', isLadron: true }],
      })}
      game={fakeGame().game}
    />,
  )
  expect(screen.getByText('NombreL1 es de la mafia.')).toBeInTheDocument()
})
