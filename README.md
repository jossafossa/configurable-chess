# Configurable Chess

A local, hot-seat chess **variant sandbox**. Two to four players alternate turns on one board — but every rule is yours to define: how each piece moves, the board's shape and size, who's playing, and where everything starts. Build a variant, play it, and share it with a link.

No online play, no AI opponent, no accounts — just a rules editor and a board.

## Features

- **Custom piece movement** — paint a piece's reach on a grid (move / capture / both), with hop-over-blockers, first-move-only rules, and infinite sliding rays.
- **Custom board** — any width × height, with individual squares knocked out as voids.
- **2–4 players** — each with a color, name, and facing direction (so "forward" rotates correctly for players on any side of the board), reorderable by drag.
- **Custom starting position** — paint pieces onto the board like a level editor.
- **Win by capturing the royal piece** — no check/checkmate bookkeeping; last player standing wins.
- **Promotion** — pieces can transform on reaching the far edge.
- **Share via URL** — the entire ruleset is compressed into the link's hash. Send it, and whoever opens it plays your exact variant.
- **Undo / redo / reset**, plus a few bundled presets:
  - **Standard Chess** — the classic game.
  - **Four-Player** — a 14×14 cross-shaped board with an army on each side.
  - **Blackhole Duel** — an original variant with no resemblance to chess: four invented pieces (a teleporting saucer, a comet that rockets through blockers, a leaping cyclone, a gliding star) around an impassable black hole.

## Tech stack

React 19 + TypeScript + Vite (rolldown-vite), SCSS Modules, the React Compiler, [`@dnd-kit`](https://dndkit.com/) for drag-to-reorder, [`zod`](https://zod.dev/) for schema validation, and [`lz-string`](https://github.com/pieroxy/lz-string) for compressing rulesets into the URL.

## Getting started

```bash
pnpm install
pnpm dev       # start the dev server
pnpm test      # run the test suite
pnpm build     # typecheck + production build
pnpm lint      # eslint (includes react-compiler and react-hooks rules)
```

## How it works

- **Engine** (`src/engine/`) — pure TypeScript, no React. Generates legal moves from a piece's `MoveRule[]`, rotates movement vectors per player facing, and applies moves (captures, elimination, promotion).
- **Ruleset** (`src/hash/schema.ts`) — the single source of truth for a variant: board, players, pieces, and starting placement. Validated with Zod.
- **Sharing** (`src/hash/`) — a ruleset is packed into a compact wire format (short keys, indices instead of ids, numeric enums), compressed with `lz-string`, and dropped into the URL hash. Decoding is forward-compatible: every field has a default, so future additions won't break old links.
- **Editors** (`src/components/`) — `BoardEditor`, `PieceManager` + `MoveEditor`, `PlayerEditor`, and `PlacementEditor`, all editing the same `Ruleset` object live.

See [`DESIGN.md`](./DESIGN.md) for the full design write-up.

## Status

A personal side project — functional and reasonably well-tested (85%+ coverage), but built for fun and experimentation rather than production use.
