import classNames from 'classnames'
import type { Ruleset } from '~/hash/schema'
import { resizeBoard, toggleVoid } from '~/ruleset/edit'
import { isVoid, toCoords } from '~/engine/board'
import { toPieceMap, toPlacementMap } from '~/engine/pieces'
import { boardGridStyle } from '~/components/gridStyle'
import styles from './BoardEditor.module.scss'

const MIN_SIZE = 2
const MAX_SIZE = 16

type BoardEditorProps = {
  ruleset: Ruleset
  onChange: (ruleset: Ruleset) => void
}

export const BoardEditor = ({ ruleset, onChange }: BoardEditorProps) => {
  const { width, height } = ruleset.board
  const pieceMap = toPieceMap(ruleset.pieces)
  const placementMap = toPlacementMap(ruleset.placement)

  const handleSize = (dimension: 'width' | 'height', value: number) => {
    if (Number.isNaN(value)) return
    const clamped = Math.min(MAX_SIZE, Math.max(MIN_SIZE, value))
    const next = dimension === 'width' ? [clamped, height] : [width, clamped]
    onChange(resizeBoard(ruleset, next[0], next[1]))
  }

  return (
    <div className={styles.editor}>
      <div className={styles.dimensions}>
        <label>
          Width
          <input
            type="number"
            min={MIN_SIZE}
            max={MAX_SIZE}
            value={width}
            onChange={(event) => handleSize('width', event.target.valueAsNumber)}
          />
        </label>
        <label>
          Height
          <input
            type="number"
            min={MIN_SIZE}
            max={MAX_SIZE}
            value={height}
            onChange={(event) => handleSize('height', event.target.valueAsNumber)}
          />
        </label>
      </div>

      <p className={styles.hint}>Click a cell to toggle it on/off.</p>

      <div className={styles.grid} style={boardGridStyle(width, height)}>
        {Array.from({ length: width * height }, (_, square) => {
          const [x, y] = toCoords(square, width)
          const isVoidCell = isVoid(square, ruleset.board)
          const isLight = (x + y) % 2 === 0
          const glyph = pieceMap.get(placementMap.get(square)?.pieceId ?? '')?.glyph

          return (
            <button
              key={square}
              type="button"
              onClick={() => onChange(toggleVoid(ruleset, square))}
              className={classNames(styles.cell, {
                [styles.light]: isLight,
                [styles.void]: isVoidCell,
              })}
            >
              {!isVoidCell && glyph && <span className={styles.glyph}>{glyph}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
