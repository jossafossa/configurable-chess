import { useState } from 'react'
import classNames from 'classnames'
import type { Ruleset } from '~/hash/schema'
import { useGame } from '~/state/useGame'
import { BoardEditor } from '~/components/BoardEditor/BoardEditor'
import { PieceManager } from '~/components/PieceManager/PieceManager'
import { PlacementEditor } from '~/components/PlacementEditor/PlacementEditor'
import { PlayerEditor } from '~/components/PlayerEditor/PlayerEditor'
import { PRESETS } from '~/presets'
import styles from './SidePanel.module.scss'

type Tab = 'play' | 'pieces' | 'board' | 'players' | 'start'

const TABS: { id: Tab; label: string }[] = [
  { id: 'play', label: 'Play' },
  { id: 'pieces', label: 'Pieces' },
  { id: 'board', label: 'Board' },
  { id: 'players', label: 'Players' },
  { id: 'start', label: 'Start' },
]

type SidePanelProps = {
  ruleset: Ruleset
  shareUrl: string
  onRulesetChange: (ruleset: Ruleset) => void
}

export const SidePanel = ({ ruleset, shareUrl, onRulesetChange }: SidePanelProps) => {
  const { history, dispatch } = useGame()
  const { turn, eliminated, winner } = history.present

  const [tab, setTab] = useState<Tab>('play')
  const [didCopy, setDidCopy] = useState(false)

  const handleShare = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setDidCopy(true)
    window.setTimeout(() => setDidCopy(false), 1500)
  }

  return (
    <aside className={styles.panel}>
      <nav className={styles.tabs}>
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={classNames(styles.tab, { [styles.active]: tab === id })}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'play' && (
        <div className={styles.body}>
          <label className={styles.preset}>
            Load preset
            <select
              value=""
              onChange={(e) => {
                const preset = PRESETS.find((p) => p.id === e.target.value)
                if (preset) onRulesetChange(preset.ruleset)
              }}
            >
              <option value="" disabled>
                Choose a variant…
              </option>
              {PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>

          <ul className={styles.players}>
            {ruleset.players.map((player, index) => (
              <li
                key={index}
                className={classNames(styles.player, {
                  [styles.current]: index === turn && winner === undefined,
                  [styles.dead]: eliminated.includes(index),
                })}
              >
                <span className={styles.swatch} style={{ background: player.color }} />
                {player.name}
                {eliminated.includes(index) && <em> — out</em>}
              </li>
            ))}
          </ul>

          <p className={styles.status}>
            {winner === undefined
              ? `${ruleset.players[turn].name} to move`
              : `${ruleset.players[winner].name} wins`}
          </p>

          <div className={styles.controls}>
            <button type="button" onClick={() => dispatch({ type: 'undo' })}>
              Undo
            </button>
            <button type="button" onClick={() => dispatch({ type: 'redo' })}>
              Redo
            </button>
            <button type="button" onClick={() => dispatch({ type: 'reset' })}>
              Reset
            </button>
          </div>

          <button type="button" className={styles.share} onClick={handleShare}>
            {didCopy ? 'Link copied' : 'Copy share link'}
          </button>
        </div>
      )}

      {tab === 'pieces' && (
        <div className={styles.body}>
          <PieceManager ruleset={ruleset} onChange={onRulesetChange} />
        </div>
      )}

      {tab === 'board' && (
        <div className={styles.body}>
          <BoardEditor ruleset={ruleset} onChange={onRulesetChange} />
        </div>
      )}

      {tab === 'players' && (
        <div className={styles.body}>
          <PlayerEditor ruleset={ruleset} onChange={onRulesetChange} />
        </div>
      )}

      {tab === 'start' && (
        <div className={styles.body}>
          <PlacementEditor ruleset={ruleset} onChange={onRulesetChange} />
        </div>
      )}
    </aside>
  )
}
