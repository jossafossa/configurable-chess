import { useEffect, useState } from 'react'
import type { Ruleset } from '~/hash/schema'
import { decodeRuleset, encodeRuleset } from '~/hash/encode'
import { standardChess } from '~/presets/standardChess'

// The URL hash is the single source of truth: any edit writes it back, so a
// shared or bookmarked link fully captures the variant. No hash = default.
const loadInitial = (): Ruleset =>
  decodeRuleset(window.location.hash.slice(1)) ?? standardChess

type UseRuleset = {
  ruleset: Ruleset
  setRuleset: (ruleset: Ruleset) => void
  shareUrl: string
}

export const useRuleset = (): UseRuleset => {
  const [ruleset, setRuleset] = useState<Ruleset>(loadInitial)
  const hash = encodeRuleset(ruleset)

  // Syncing the URL is a side effect on something outside React (the
  // browser's address bar), so it belongs in an effect, not inline in the
  // setter — the compiler otherwise can't prove the write is render-safe.
  useEffect(() => {
    window.location.hash = hash
  }, [hash])

  const { origin, pathname } = window.location
  const shareUrl = `${origin}${pathname}#${hash}`

  return { ruleset, setRuleset, shareUrl }
}
