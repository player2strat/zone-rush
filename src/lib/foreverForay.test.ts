import { describe, it, expect, vi } from 'vitest'

vi.mock('./firebase', () => ({ db: {} }))   // no real Firebase in unit tests
import { canSeeForeverForay } from './foreverForay'

describe('who sees Forever Foray', () => {
  const see = (enabled: boolean, role: string | null, isTester = false) =>
    canSeeForeverForay({ enabled, role, isTester })

  it('off: hidden from GMs, players and unknown roles', () => {
    expect(see(false, 'gm')).toBe(false)
    expect(see(false, 'player')).toBe(false)
    expect(see(false, null)).toBe(false)
  })
  it('off: admins and named testers still see it', () => {
    expect(see(false, 'admin')).toBe(true)
    expect(see(false, 'gm', true)).toBe(true)
  })
  it('on: everyone sees it', () => {
    for (const role of ['player', 'gm', 'admin']) expect(see(true, role)).toBe(true)
  })
})
