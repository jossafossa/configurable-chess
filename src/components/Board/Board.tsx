import { useState } from 'react'
import classNames from 'classnames'
import { useGame } from '~/state/useGame'
import { generateMoves } from '~/engine/moves'
import { isVoid, toCoords } from '~/engine/board'
import { toPieceMap } from '~/engine/pieces'
import { boardGridStyle } from '~/components/gridStyle'
import type { Move } from '~/engine/types'
import styles from './Board.module.scss'

export const Board = () => {
  const { history, dispatch } = useGame()
  const { present } = history
  const { ruleset, board, turn, winner } = present
  const { width, height } = ruleset.board

  const [selected, setSelected] = useState<number | undefined>(undefined)
  const legalMoves = selected === undefined ? [] : generateMoves(present, selected)
  const targets = new Map<number, Move>(legalMoves.map((move) => [move.to, move]))
  const pieceMap = toPieceMap(ruleset.pieces)

  const handleSquareClick = (square: number) => {
    if (winner !== undefined) return

    const target = targets.get(square)
    if (target) {
      dispatch({ type: 'move', move: target })
      setSelected(undefined)
      return
    }

    const cell = board[square]
    if (cell && cell.owner === turn) {
      setSelected(square)
      return
    }
    setSelected(undefined)
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.board} style={boardGridStyle(width, height)}>
        {Array.from({ length: width * height }, (_, index) => {
          const [x, y] = toCoords(index, width)
          const cell = board[index]
          const piece = cell ? pieceMap.get(cell.pieceId) : undefined
          const target = targets.get(index)
          const isVoidCell = isVoid(index, ruleset.board)

          return (
            <button
              key={index}
              type="button"
              disabled={isVoidCell}
              onClick={() => handleSquareClick(index)}
              className={classNames(styles.square, {
                [styles.light]: (x + y) % 2 === 0,
                [styles.dark]: (x + y) % 2 !== 0,
                [styles.void]: isVoidCell,
                [styles.selected]: selected === index,
                [styles.moveTarget]: target?.kind === 'move',
                [styles.captureTarget]: target?.kind === 'capture',
              })}
            >
              {piece && (
                <span
                  className={styles.piece}
                  style={{ color: ruleset.players[cell!.owner].color }}
                >
                  {piece.glyph}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
