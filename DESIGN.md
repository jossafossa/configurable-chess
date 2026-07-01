# Chess Variant Sandbox — Design

A local, hot-seat chess **variant sandbox**. Two-to-four players alternate turns on one screen. Every rule — piece movement, board shape, starting position, win condition — is configurable through the UI. A ruleset can be shared as a URL, so others open the link and play your variant.

No online play, no AI opponent, no accounts. Pure client-side.

**Stack:** React + TypeScript + SCSS Modules + Vite. Follows `.claude/coding-style.md`.

---

## 1. Core model

### 1.1 Movement — `MoveRule[]`

A piece type's movement is a list of movement rules. Each rule:

```ts
type MoveRule = {
  vectors: [number, number][]        // base offsets in canonical (player-1) frame
  range: number | 'infinite'         // steps along each vector
  hop: boolean                       // true = ignore blockers en route (knight-like)
  action: 'move' | 'capture' | 'both'
  condition?: 'firstMove'            // extensible union; only firstMove for v1
}

type Piece = {
  id: string
  name: string
  glyph: string                      // single emoji or letter, e.g. '🕷' or 'S'
  isRoyal: boolean                   // capturing it eliminates its owner
  moves: MoveRule[]
  promotion?: PromotionRule           // see §1.4
}
```

Examples:
- **Rook** — one rule: vectors `[[0,1],[0,-1],[1,0],[-1,0]]`, range `infinite`, hop `false`, `both`.
- **Knight** — one rule: vectors `[[1,2],[2,1],[-1,2],…]` (all 8), range `1`, hop `true`, `both`.
- **Pawn** — three rules: `[[0,1]]` range 1 `move`; `[[0,1]]` range 2 `move` `condition:firstMove`; `[[1,1],[-1,1]]` range 1 `capture`.
- **Infinite-hop knight** — knight vectors, range `infinite`, hop `true`.

### 1.2 Directionality — player facing

Vectors are authored **once**, in player 1's canonical frame (forward = `+y`). Each player has a **cardinal facing**; the engine rotates every vector by that facing before generating moves.

- 2 players → facings `0°` / `180°`.
- 4 players → `0°` / `90°` / `180°` / `270°`.

A pawn defined as forward `[0,1]` therefore moves correctly for every player without per-player definitions.

### 1.3 Win condition — capture the royal

- Every ruleset marks ≥1 piece type as **royal**.
- **Any geometrically valid move is legal.** No check, no checkmate, no self-check filtering. Moving into "danger" is allowed.
- When a player's (last) royal is captured, that player is **eliminated**; their pieces are removed from play.
- **Last player standing wins.** With 2 players this is ordinary king-capture.

Chosen deliberately over checkmate: robust with exotic freeform pieces, no expensive legal-move simulation, no edge cases from infinite hoppers or asymmetric capture.

### 1.4 Promotion (only special mechanic)

```ts
type PromotionRule = {
  onFarEdge: true          // triggers on the player-relative far rank
  becomes: string          // target piece id (or a choice list, later)
}
```

- "Far edge" is **player-relative** — the edge opposite the player's facing.
- **No en passant, no castling.** En passant needs a last-double-step tracker we skip; castling's "not through check" is meaningless without a check concept.

---

## 2. Board

- **Rectangular `width × height`**, both configurable.
- **Per-cell void mask** — individual cells can be disabled (holes, non-rectangular shapes).
- Void semantics: a void is **off-board**. Sliders' rays stop at a void (no capture there); hop pieces jump over it; landing on a void is never legal.
- Square index: `y * width + x`.

---

## 3. Players & pieces

- **2–4 players**, a ruleset field. Each player: `{ facing, color, name }`.
- Turn order cycles `P1 → P2 → … → P1`, skipping eliminated players.
- **Freeform piece types**: create, name, delete. Standard chess is just a bundled preset of six.
- **Visual:** each piece stores one glyph (emoji or letter); player identity shown by a color tint/background behind the glyph. Zero image assets — keeps the URL hash small.

---

## 4. Ruleset (the shareable unit)

```ts
type Ruleset = {
  version: number
  board: { width: number; height: number; voids: number[] }   // void = square indices
  players: { facing: 0 | 90 | 180 | 270; color: string; name: string }[]
  pieces: Piece[]
  placement: { square: number; pieceId: string; owner: number }[]
}
```

Shared unit = **ruleset + starting placement**. Opening a link always starts a **fresh game** under those rules — live game state is never in the URL.

---

## 5. Editors (side panel)

### 5.1 Movement grid editor (unified)

One `7×7` grid centered on the piece (radius 3 — enough for knights and any fixed hop; infinite handled by extend, so radius needn't grow).

- Click a cell → the piece reaches that offset.
- **Off-ray** cells (e.g. knight offsets) stay as fixed single hops.
- **On-ray** cells (straight line from center) get two per-ray toggles: **extend-to-edge** (promotes to `range: infinite` sliding) and **hop**.
- Each reached cell carries a **move / capture / both** tri-state (pawn asymmetry).
- The editor compiles clicks down to `MoveRule[]` — that's the source of truth, not the grid.

### 5.2 Board editor

Set `width`/`height`; click cells to toggle void.

### 5.3 Placement editor — palette + paint

Pick a piece type + owner from a palette, then click/drag cells to stamp. Eraser mode clears. Fast for filling ranks.

### 5.4 Piece manager

Create/rename/delete piece types, set glyph, mark royal, set promotion, open the movement grid editor per piece.

---

## 6. App shell

- **Single screen**, no router. Board centered; collapsible side panel with tabs: **Play / Pieces / Board**.
- Edits reflect live on the board.
- **Play interaction:** click own piece → engine computes legal targets → highlight (dot = move, ring = capture) → click a highlighted cell to move. Click another own piece to reselect.
- **Controls:** undo / redo (history stack), reset to starting position, turn indicator (whose turn, eliminated players, winner banner).

---

## 7. Sharing & persistence

- **Encode:** `Ruleset` → JSON → `lz-string` compress → base64url → URL hash (`#…`).
- **Decode at boundary:** decode hash → JSON → **Zod** `safeParse` against `RulesetSchema`. Success → typed `Ruleset`. Failure → fall back to default ruleset + show a toast. `version` field enables future migration.
- **localStorage** stores the last-used ruleset. On load, a valid URL hash wins over localStorage.

---

## 8. Engineering

- **State:** top-level `useReducer` for game state (board, current turn, eliminated, history); ruleset in `useState`. Shared to board + panel via a small `GameContext` / `RulesetContext` (genuine cross-tree need). No external state library.
- **Types:** `Ruleset` type derived from the Zod schema (`z.infer`). Union types over enums. `undefined` for absent.
- **Testing:** Vitest unit tests on the pure `engine/` — move generation per primitive, vector rotation, capture-king/elimination, promotion, void handling. React Testing Library for the key play flow (select → move) and hash round-trip.

### 8.1 Folder layout

```
src/
  engine/            # pure, no React
    moves.ts         # move generation from MoveRule[] + facing + board
    rotate.ts        # vector rotation by facing
    game.ts          # apply move, capture, elimination, win check
    types.ts
    *.test.ts
  hash/
    schema.ts        # Zod RulesetSchema + inferred Ruleset type
    encode.ts        # ruleset <-> hash (lz-string + base64url)
  components/        # folder-per-component (Component/Component.tsx + .module.scss + .test.tsx)
    Board/
    Square/
    Piece/
    SidePanel/
    GridEditor/
    BoardEditor/
    PieceManager/
    PlacementEditor/
  state/
    GameContext.tsx
    gameReducer.ts
  presets/
    standardChess.ts # bundled default ruleset
  App.tsx
  main.tsx
```

---

## 9. Out of scope (v1)

- Online / networked play, AI opponents, accounts.
- Check / checkmate / stalemate.
- En passant, castling.
- Uploadable piece images (can't fit in a URL hash).
- Non-rectangular base geometry beyond the void mask (no hex, no cylindrical wrap).
