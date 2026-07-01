import { describe, expect, it } from 'vitest'
import { isFarEdge, isInBounds, isVoid, toCoords, toIndex } from './board'
import type { Board } from '~/hash/schema'

const BOARD: Board = { width: 5, height: 4, voids: [7] }

describe('toIndex / toCoords', () => {
  it('round-trips coordinates through an index', () => {
    expect(toIndex(2, 1, 5)).toBe(7)
    expect(toCoords(7, 5)).toEqual([2, 1])
  })
})

describe('isInBounds', () => {
  it('accepts coordinates within the board', () => {
    expect(isInBounds(0, 0, BOARD)).toBe(true)
    expect(isInBounds(4, 3, BOARD)).toBe(true)
  })

  it.each([
    [-1, 0],
    [0, -1],
    [5, 0],
    [0, 4],
  ])('rejects (%i, %i) as out of bounds', (x, y) => {
    expect(isInBounds(x, y, BOARD)).toBe(false)
  })
})

describe('isVoid', () => {
  it('flags a voided square', () => {
    expect(isVoid(7, BOARD)).toBe(true)
  })

  it('does not flag a normal square', () => {
    expect(isVoid(0, BOARD)).toBe(false)
  })
})

describe('isFarEdge', () => {
  it('facing 0 (forward +y): far edge is the last row', () => {
    expect(isFarEdge(0, 3, 0, BOARD)).toBe(true)
    expect(isFarEdge(0, 0, 0, BOARD)).toBe(false)
  })

  it('facing 180 (forward -y): far edge is the first row', () => {
    expect(isFarEdge(0, 0, 180, BOARD)).toBe(true)
    expect(isFarEdge(0, 3, 180, BOARD)).toBe(false)
  })

  it('facing 90 (forward +x): far edge is the last column', () => {
    expect(isFarEdge(4, 0, 90, BOARD)).toBe(true)
    expect(isFarEdge(0, 0, 90, BOARD)).toBe(false)
  })

  it('facing 270 (forward -x): far edge is the first column', () => {
    expect(isFarEdge(0, 0, 270, BOARD)).toBe(true)
    expect(isFarEdge(4, 0, 270, BOARD)).toBe(false)
  })
})
