import { useRef, useState } from 'react'
import classNames from 'classnames'
import type { Ruleset } from '~/hash/schema'
import { clearPlacement, setPlacement } from '~/ruleset/edit'
import { isVoid, toCoords } from '~/engine/board'
import { toPieceMap, toPlacementMap } from '~/engine/pieces'
import { boardGridStyle } from '~/components/gridStyle'
import styles from './PlacementEditor.module.scss'

type Brush = { pieceId: string; owner: number } | 'erase'

type PlacementEditorProps = {
  ruleset: Ruleset
  onChange: (ruleset: Ruleset) => void
}

const sameBrush = (a: Brush | undefined, b: Brush): boolean => {
  if (a === undefined) return false
  if (a === 'erase' || b === 'erase') return a === b
  return a.pieceId === b.pieceId && a.owner === b.owner
}

export const PlacementEditor = ({ ruleset, onChange }: PlacementEditorProps) => {
  const { width, height } = ruleset.board
  const [brush, setBrush] = useState<Brush | undefined>(undefined)
  const isPainting = useRef(false)

  const pieceMap = toPieceMap(ruleset.pieces)
  const placementMap = toPlacementMap(ruleset.placement)

  const stamp = (square: number) => {
    if (!brush || isVoid(square, ruleset.board)) return
    onChange(
      brush === 'erase'
        ? clearPlacement(ruleset, square)
        : setPlacement(ruleset, square, brush.pieceId, brush.owner),
    )
  }

  return (
    <div className={styles.editor}>
      <div className={styles.palette}>
        {ruleset.players.map((player, owner) => (
          <div key={owner} className={styles.playerRow}>
            <span className={styles.swatch} style={{ background: player.color }} />
            {ruleset.pieces.map((piece) => (
              <button
                key={piece.id}
                type="button"
                onClick={() => setBrush({ pieceId: piece.id, owner })}
                className={classNames(styles.chip, {
                  [styles.active]: sameBrush(brush, { pieceId: piece.id, owner }),
                })}
                style={{ color: player.color }}
                title={`${player.name} ${piece.name}`}
              >
                {piece.glyph}
              </button>
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setBrush('erase')}
          className={classNames(styles.eraser, {
            [styles.active]: sameBrush(brush, 'erase'),
          })}
        >
          Eraser
        </button>
      </div>

      <p className={styles.hint}>
        {brush ? 'Click or drag to place.' : 'Pick a piece above, then paint.'}
      </p>

      <div
        className={styles.grid}
        style={boardGridStyle(width, height)}
        onPointerLeave={() => (isPainting.current = false)}
        onPointerUp={() => (isPainting.current = false)}
      >
        {Array.from({ length: width * height }, (_, square) => {
          const [x, y] = toCoords(square, width)
          const isVoidCell = isVoid(square, ruleset.board)
          const isLight = (x + y) % 2 === 0
          const placed = placementMap.get(square)
          const piece = placed ? pieceMap.get(placed.pieceId) : undefined

          return (
            <button
              key={square}
              type="button"
              disabled={isVoidCell}
              onPointerDown={() => {
                isPainting.current = true
                stamp(square)
              }}
              onPointerEnter={() => {
                if (isPainting.current) stamp(square)
              }}
              className={classNames(styles.cell, {
                [styles.light]: isLight,
                [styles.void]: isVoidCell,
              })}
            >
              {placed && (
                <span
                  className={styles.piece}
                  style={{ color: ruleset.players[placed.owner]?.color }}
                >
                  {piece?.glyph ?? '?'}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
