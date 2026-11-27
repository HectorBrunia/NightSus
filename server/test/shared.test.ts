import { describe, it, expect } from 'vitest'
import { ROLE_META, ERROR_MESSAGES } from '@nightsus/shared'

describe('shared', () => {
  it('todos los roles v1 tienen metadata en español', () => {
    for (const id of ['ladron', 'policia', 'doctor', 'pueblo'])
      expect(ROLE_META[id].name.length).toBeGreaterThan(0)
    expect(ROLE_META.ladron.team).toBe('ladrones')
    expect(ROLE_META.doctor.team).toBe('pueblo')
  })
  it('cada ErrorCode tiene mensaje', () => {
    expect(Object.keys(ERROR_MESSAGES)).toHaveLength(15)
  })
})
