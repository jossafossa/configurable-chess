import { describe, expect, it } from 'vitest'
import { boardGridStyle } from './gridStyle'

describe('boardGridStyle', () => {
  it('builds an aspect-ratio custom property and matching template tracks', () => {
    expect(boardGridStyle(8, 4)).toEqual({
      '--aspect': '8 / 4',
      gridTemplateColumns: 'repeat(8, 1fr)',
      gridTemplateRows: 'repeat(4, 1fr)',
    })
  })
})
