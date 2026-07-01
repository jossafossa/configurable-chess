import type { Facing, Ruleset } from '~/hash/schema'
import { addPlayer, removePlayer, reorderPlayers, updatePlayer } from '~/ruleset/edit'
import { SortableList } from '~/components/SortableList/SortableList'
import styles from './PlayerEditor.module.scss'

const FACINGS: { value: Facing; label: string }[] = [
  { value: 0, label: 'Forward ↓' },
  { value: 90, label: 'Right →' },
  { value: 180, label: 'Back ↑' },
  { value: 270, label: 'Left ←' },
]

type PlayerEditorProps = {
  ruleset: Ruleset
  onChange: (ruleset: Ruleset) => void
}

export const PlayerEditor = ({ ruleset, onChange }: PlayerEditorProps) => {
  const canRemove = ruleset.players.length > 2
  const canAdd = ruleset.players.length < 4

  return (
    <div className={styles.editor}>
      <p className={styles.hint}>
        Facing sets which way a player's pieces move — pawns advance in that
        direction. Drag the handle to change turn order.
      </p>

      <SortableList
        items={ruleset.players}
        getId={(player) => player.id}
        onReorder={(from, to) => onChange(reorderPlayers(ruleset, from, to))}
        className={styles.list}
        itemClassName={styles.player}
        renderItem={(player, index, handle) => {
          return (
            <>
              {handle}
              <input
                type="color"
                className={styles.color}
                value={player.color}
                onChange={(e) => onChange(updatePlayer(ruleset, index, { color: e.target.value }))}
              />
              <input
                type="text"
                className={styles.name}
                value={player.name}
                onChange={(e) => onChange(updatePlayer(ruleset, index, { name: e.target.value }))}
              />
              <select
                className={styles.facing}
                value={player.facing}
                onChange={(e) =>
                  onChange(updatePlayer(ruleset, index, { facing: Number(e.target.value) as Facing }))
                }
              >
                {FACINGS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={styles.remove}
                disabled={!canRemove}
                onClick={() => onChange(removePlayer(ruleset, index))}
                aria-label={`Remove ${player.name}`}
              >
                ×
              </button>
            </>
          )
        }}
      />

      <button
        type="button"
        className={styles.add}
        disabled={!canAdd}
        onClick={() => onChange(addPlayer(ruleset))}
      >
        + Add player
      </button>
    </div>
  )
}
