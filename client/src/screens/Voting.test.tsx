import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { PlayerView } from '@nightsus/shared'
import { Voting } from './Voting'
import type { Game } from '../useGame'

const players = ['L1', 'D', 'U1', 'U2', 'U3'].map((id) => ({
  id,
  name: `Nombre${id}`,
  alive: true,
  connected: true,
  isHost: id === 'L1',
  revealedRole: null,
  avatarId: 'panadera',
  ready: false,
}))

function makeView(extra: Partial<PlayerView> = {}): PlayerView {
  return {
    code: 'ABCD',
    phase: 'voting',
    round: 1,
    settings: { ladrones: null, revealRoleOnDeath: true },
    me: { id: 'U1', name: 'NombreU1', roleId: 'pueblo', alive: true, isHost: false },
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
    progress: { done: 0, total: 5 },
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

it('tocar a alguien guarda el voto, y se puede cambiar', async () => {
  const { game, act } = fakeGame()
  render(<Voting view={makeView()} game={game} />)
  expect(screen.getByRole('button', { name: 'Confirmar voto' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /NombreU2/ }))
  expect(act).toHaveBeenLastCalledWith({ type: 'vote', targetId: 'U2' })
  fireEvent.click(screen.getByRole('button', { name: /Nadie/ }))
  expect(act).toHaveBeenLastCalledWith({ type: 'vote', targetId: 'nadie' })
  await waitFor(() => expect(screen.getByRole('button', { name: /Nadie/ })).toHaveAttribute('aria-pressed', 'true'))
  expect(screen.getByRole('button', { name: /NombreU2/ })).toHaveAttribute('aria-pressed', 'false')
})

it('con un voto elegido se puede confirmar', () => {
  const { game, act } = fakeGame()
  render(<Voting view={makeView({ myVote: 'U2' })} game={game} />)
  expect(screen.getByRole('button', { name: /NombreU2/ })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar voto' }))
  expect(act).toHaveBeenLastCalledWith({ type: 'confirmVote' })
})

it('no se puede votar a uno mismo', () => {
  render(<Voting view={makeView()} game={fakeGame().game} />)
  expect(screen.getByRole('button', { name: /NombreU1/ })).toBeDisabled()
})

it('después de confirmar ya no se puede cambiar', () => {
  render(<Voting view={makeView({ myVote: 'U2', myVoteConfirmed: true, progress: { done: 1, total: 5 } })} game={fakeGame().game} />)
  expect(screen.getByText('Votaste a NombreU2.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /NombreU2/ })).toBeNull()
  expect(screen.getByText(/Confirmaron \(1\/5\)/)).toBeInTheDocument()
})

it('durante el debate se ve cuántos votos tiene cada uno y quién lo vota', () => {
  const { container } = render(
    <Voting view={makeView({ liveVotes: { L1: 'U2', D: 'U2', U3: 'nadie' }, confirmedVoters: ['D'] })} game={fakeGame().game} />,
  )
  const u2 = screen.getByRole('button', { name: /^NombreU2/ })
  expect(u2).toHaveTextContent('2 votos')
  expect(u2.querySelectorAll('.voter')).toHaveLength(2)
  expect(u2.querySelectorAll('.voter.confirmed')).toHaveLength(1)
  expect(screen.getByRole('button', { name: /Nadie/ })).toHaveTextContent('1 voto')
  expect(screen.getByRole('button', { name: /^NombreU3/ })).not.toHaveTextContent('voto')
  expect(container).toBeTruthy()
})
