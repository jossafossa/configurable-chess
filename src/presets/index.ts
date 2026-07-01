import type { Ruleset } from '~/hash/schema'
import { standardChess } from './standardChess'
import { fourPlayer } from './fourPlayer'
import { blackhole } from './blackhole'

export type Preset = {
  id: string
  name: string
  ruleset: Ruleset
}

export const PRESETS: Preset[] = [
  { id: 'standard', name: 'Standard Chess', ruleset: standardChess },
  { id: 'four-player', name: 'Four-Player', ruleset: fourPlayer },
  { id: 'blackhole', name: 'Blackhole Duel', ruleset: blackhole },
]

export { standardChess } from './standardChess'
