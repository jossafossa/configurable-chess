import { GameProvider } from '~/state/GameContext'
import { useRuleset } from '~/state/useRuleset'
import { Board } from '~/components/Board/Board'
import { SidePanel } from '~/components/SidePanel/SidePanel'
import styles from './App.module.scss'

export const App = () => {
  const { ruleset, setRuleset, shareUrl } = useRuleset()

  return (
    <GameProvider ruleset={ruleset}>
      <div className={styles.app}>
        <main className={styles.stage}>
          <Board />
        </main>
        <SidePanel
          ruleset={ruleset}
          shareUrl={shareUrl}
          onRulesetChange={setRuleset}
        />
      </div>
    </GameProvider>
  )
}
