import { describe, expect, it } from 'vitest'
import { PRESETS, standardChess } from './index'

describe('PRESETS', () => {
  it('has a unique id for every entry', () => {
    const ids = PRESETS.map((preset) => preset.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('includes the standard chess preset', () => {
    expect(PRESETS.find((preset) => preset.ruleset === standardChess)?.id).toBe('standard')
  })
})
