import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { Ruleset } from './schema'
import { compactSchema, pack, unpack } from './codec'

export const encodeRuleset = (ruleset: Ruleset): string =>
  compressToEncodedURIComponent(JSON.stringify(pack(ruleset)))

// Decode untrusted hash input. Returns undefined on any failure — malformed
// input, bad JSON, or a shape that fails validation. Callers fall back to the
// default ruleset (see DESIGN §7). Decoding defaults every missing field, so
// links survive additive format changes without a migration.
export const decodeRuleset = (hash: string): Ruleset | undefined => {
  const json = decompressFromEncodedURIComponent(hash)
  if (!json) return undefined

  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return undefined
  }

  const result = compactSchema.safeParse(parsed)
  return result.success ? unpack(result.data) : undefined
}
