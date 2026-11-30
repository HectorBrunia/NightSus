import { themeFor } from './App'
import type { PlayerView } from '@nightsus/shared'

const v = (phase: PlayerView['phase'], team?: string) => ({ phase, winner: team ? { team } : null }) as PlayerView

it('la ambientación sigue a la fase real de la partida', () => {
  expect(themeFor(null)).toBe('night')
  expect(themeFor(v('lobby'))).toBe('tavern')
  expect(themeFor(v('night'))).toBe('night')
  expect(themeFor(v('day'))).toBe('day')
  expect(themeFor(v('voting'))).toBe('day')
  expect(themeFor(v('ended', 'pueblo'))).toBe('day')
  expect(themeFor(v('ended', 'ladrones'))).toBe('blood')
})
