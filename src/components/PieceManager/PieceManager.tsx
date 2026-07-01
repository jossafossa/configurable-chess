import { useState } from 'react'
import classNames from 'classnames'
import type { MoveRule, Piece, Ruleset } from '~/hash/schema'
import { addPiece, deletePiece, reorderPieces, updatePiece } from '~/ruleset/edit'
import { getPieceById } from '~/engine/pieces'
import { MoveEditor } from '~/components/MoveEditor/MoveEditor'
import { SortableList } from '~/components/SortableList/SortableList'
import styles from './PieceManager.module.scss'

type PieceManagerProps = {
  ruleset: Ruleset
  onChange: (ruleset: Ruleset) => void
}

export const PieceManager = ({ ruleset, onChange }: PieceManagerProps) => {
  const [selectedId, setSelectedId] = useState<string | undefined>(
    ruleset.pieces[0]?.id,
  )
  const selected = selectedId ? getPieceById(ruleset.pieces, selectedId) : undefined

  const handleAdd = () => {
    const { ruleset: next, piece } = addPiece(ruleset)
    onChange(next)
    setSelectedId(piece.id)
  }

  const handleDelete = (id: string) => {
    onChange(deletePiece(ruleset, id))
    if (selectedId === id) setSelectedId(ruleset.pieces.find((p) => p.id !== id)?.id)
  }

  const patch = (changes: Partial<Piece>) => {
    if (!selected) return
    onChange(updatePiece(ruleset, { ...selected, ...changes }))
  }

  const handleMoves = (moves: MoveRule[]) => patch({ moves })

  return (
    <div className={styles.manager}>
      <SortableList
        items={ruleset.pieces}
        getId={(piece) => piece.id}
        onReorder={(from, to) => onChange(reorderPieces(ruleset, from, to))}
        className={styles.list}
        itemClassName={styles.row}
        renderItem={(piece, _index, handle) => (
          <>
            {handle}
            <button
              type="button"
              onClick={() => setSelectedId(piece.id)}
              className={classNames(styles.item, {
                [styles.active]: piece.id === selectedId,
              })}
            >
              <span className={styles.glyphSmall}>{piece.glyph}</span>
              {piece.name}
              {piece.isRoyal && <span className={styles.royal}>royal</span>}
            </button>
            <button
              type="button"
              className={styles.delete}
              onClick={() => handleDelete(piece.id)}
              aria-label={`Delete ${piece.name}`}
            >
              ×
            </button>
          </>
        )}
      />

      <button type="button" className={styles.add} onClick={handleAdd}>
        + New piece
      </button>

      {selected && (
        <div className={styles.form}>
          <label className={styles.field}>
            Name
            <input
              type="text"
              value={selected.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>

          <label className={styles.field}>
            Glyph
            <input
              type="text"
              maxLength={2}
              value={selected.glyph}
              onChange={(e) => patch({ glyph: e.target.value })}
            />
          </label>

          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={selected.isRoyal}
              onChange={(e) => patch({ isRoyal: e.target.checked })}
            />
            Royal (capturing it eliminates its owner)
          </label>

          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={selected.promotion !== undefined}
              onChange={(e) =>
                patch({
                  promotion: e.target.checked
                    ? { onFarEdge: true, becomes: ruleset.pieces[0]?.id ?? selected.id }
                    : undefined,
                })
              }
            />
            Promotes on reaching the far edge
          </label>

          {selected.promotion && (
            <label className={styles.field}>
              Promotes to
              <select
                value={selected.promotion.becomes}
                onChange={(e) =>
                  patch({ promotion: { onFarEdge: true, becomes: e.target.value } })
                }
              >
                {ruleset.pieces.map((piece) => (
                  <option key={piece.id} value={piece.id}>
                    {piece.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <h4 className={styles.heading}>Movement</h4>
          <MoveEditor
            glyph={selected.glyph}
            moves={selected.moves}
            onChange={handleMoves}
          />
        </div>
      )}
    </div>
  )
}
