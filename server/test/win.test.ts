import { describe, it, expect, afterEach } from 'vitest'
import { checkWinner } from '../src/engine/win'
import { registerRole, unregisterRole } from '../src/engine/roles/registry'
import { killed, playNight, setupNight } from './helpers'

describe('victoria', () => {
  afterEach(() => unregisterRole('bufon'))

  it('condiciones base', () => {
    expect(checkWinner(killed(setupNight(), 'L1'))).toEqual({ team: 'pueblo' })
    const two = setupNight({ L1: 'ladron', L2: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo' })
    expect(checkWinner(killed(two, 'U1', 'U2'))).toEqual({ team: 'ladrones' })
    expect(checkWinner(killed(setupNight(), 'U3', 'U2'))).toBeNull()
  })

  it('un rol puede traer su propia condición de victoria', () => {
    registerRole({
      id: 'bufon',
      team: 'bufon',
      knowsTeammates: false,
      winCondition: {
        team: 'bufon',
        check: (s) => s.players.some((p) => p.roleId === 'bufon' && p.id === s.lastVote?.expelledId),
      },
    })
    const s = setupNight({ L1: 'ladron', B: 'bufon', P: 'policia', D: 'doctor', U1: 'pueblo', U2: 'pueblo' })
    expect(checkWinner(s)).toBeNull()
    killed(s, 'B')
    s.lastVote = { votes: {}, expelledId: 'B' }
    expect(checkWinner(s)).toEqual({ team: 'bufon' })
  })

  it('la noche puede terminar la partida', () => {
    const s = playNight(setupNight({ L1: 'ladron', L2: 'ladron', P: 'policia', D: 'doctor', U1: 'pueblo' }), {
      L1: 'U1',
      L2: 'U1',
      P: 'D',
      D: 'P',
      U1: 'P',
    })
    expect(s.phase).toBe('ended')
    expect(s.winner).toEqual({ team: 'ladrones' })
  })
})
