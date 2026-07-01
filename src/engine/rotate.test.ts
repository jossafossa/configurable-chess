import { describe, expect, it } from 'vitest'
import { rotateVector } from './rotate'

describe('rotateVector', () => {
  it('is identity for facing 0', () => {
    expect(rotateVector([1, 2], 0)).toEqual([1, 2])
  })

  it('flips forward for facing 180', () => {
    expect(rotateVector([0, 1], 180)).toEqual([0, -1])
    expect(rotateVector([1, 2], 180)).toEqual([-1, -2])
  })

  it('maps forward +y onto +x for facing 90', () => {
    expect(rotateVector([0, 1], 90)).toEqual([1, 0])
  })

  it('maps forward +y onto -x for facing 270', () => {
    expect(rotateVector([0, 1], 270)).toEqual([-1, 0])
  })
})
