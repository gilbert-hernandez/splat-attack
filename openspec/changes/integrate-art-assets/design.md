# Design

## Context

- **Loading already works.** The art pipeline is placeholder-first. `PreloadScene` loads every manifest entry whose PNG exists in `src/assets/img/` (found by `import.meta.glob`) and generates a placeholder for the rest. Dropping in the PNGs swaps most board art with no code change.
- **Board animation is tick-driven.** `boardModel.js` picks blob frames from match ticks: `VIEW.idleFrameTicks` and `VIEW.landFrameTicks`, with splat and gunk-break spread over `RULES.splatTicks`. Phaser's animation manager isn't used, so animation freezes under Pause, and the e2e `advance()` hook and replays stay frame-exact.
- **Nothing draws the rest of the art.** No code draws a wall, a character, an effect or the ladder map.
- **Panels are stretched.** The score and result panels use `setDisplaySize` to fill their layout boxes: a 200×64 score panel into 224×56 or 248×56, and a 400×300 result panel into 720×500. That smears pixel art.
- **The meter fill is on top.** The fill is drawn above the frame, while david's frame has a transparent window and expects the fill underneath.
- **Text uses `monospace`.**
- **Free space for portraits.** In landscape Ladder, the column between the boards is free below the HUD texts (from y ≈ 230). In landscape touch it is 136 px wide.

## Goals / Non-Goals

**Goals:**
- Every new animated thing (FX, portraits, the meter pulse) follows the board's pattern: a pure model advanced by match ticks and events, and a view that draws it from pooled sprites.
- Nothing new can change a match. Models read events, and the engine never sees them.
- Layout overlaps stay testable through the existing layout config and tests.

**Non-Goals:**
- No Phaser animation manager and no tweens for anything that must freeze with the match.
- No general nine-slice layer for every image. Only the plates that need it.

## Decisions

### 1. Tick-driven models for FX and portraits
- **`FxModel` (pure).** Takes one board's events, or both boards' in versus. Keeps a list of active effects: `{ key, frames, frameTicks, start, at: {board, col, row} | path, tint, flipX }`. It drops each effect after its last frame.
- **`PortraitModel` (pure).** Keeps `{ anim, start }` for each side and returns `{ key, frame }`.
- **Views.** `FxView` and `PortraitView` draw the models with `SpritePool`, which already handles reuse and keeps display-object counts stable for the clean-restart test.
- **Wiring.** `MatchScene.tick` feeds the models the same events it gives `BoardView` and `ChainView`, and `update` draws them.
- **Why.** It matches `boardModel`, freezes under Pause for free, is unit-testable in Node, and doesn't depend on wall-clock time.
- **Alternative considered:** Phaser `anims.play`. It is simpler to write, but it runs on wall-clock time, keeps playing under e2e tick control, and is harder to test.

### 2. Frame times from david's notes, in ticks (60 Hz)
These go in `VIEW` as named tunables, with no rule impact:

| Animation | david's time | Ticks per frame |
|---|---|---|
| Blob idle | 180 ms | 11 (was 12) |
| Blob land | 70 ms | 4 (was 3) |
| Attack glob | 80 ms | 5, looped while it flies |
| Chain flash, burst | 60 ms | 4 |
| Rinse | 70 ms | 4 |
| Bomb | 80 ms | 5 |
| Portrait idle | 220 ms | 13 |
| Portrait attack | 110 ms | 7 |
| Portrait hurt | 140 ms | 8 |
| Portrait win | 160 ms | 10 |
| Portrait lose | 200 ms | 12 |

- **Splat and gunk break** keep spanning `RULES.splatTicks` (24), so a splat's frames finish before the next fall, as **Event-driven animation** requires. That's 4.8 ticks per splat frame against david's 60 ms (3.6 ticks), so they play a little slower. Changing `splatTicks` would change match timing and `rulesVersion`, so it stays.
- **Burst timing.** The burst plays at 4 ticks per frame (24 ticks for 6 frames), the same span as the splat it covers.

### 3. FX placement and triggers
Positions are in board cells and turned into screen pixels by each `BoardView` (`left`/`top`, at its scale), so the portrait rival's half-size board gets half-size effects.

| Event | Effect | Where | Tint |
|---|---|---|---|
| `splat` | `fx_burst` | One per cell, centered on the cell | Blob's color |
| `splat` with `chain ≥ 2` | `fx_chain` | Centered on the mean of the step's cells | None |
| `attack` with `sent > 0` (versus only) | `fx_attack` | Flies from the sender board's center to the center of the receiver's pending strip, over `VIEW.attackFlightTicks`; flipped when flying left | Sender's paint color |
| `rinse` | `fx_rinse` | Centered on the board's pending strip | None |
| `bomb` | `fx_bomb` | Centered on the cleared cells' bounding box | Bomb's color |

- **Tints.** Tints use the art's own blob base colors (from the SA-18 v2 palette), set in `VIEW.paintColors`, not the placeholder colors in the manifest. Character paint colors go in each rival's config (`paintColor`): Kit yellow, Dot green, Vex red, Bo blue, Mme Gloss purple, Foreman grey `#71747f`. The player's goes in `VIEW`.
- **Depth.** FX sit above the board frame and below the HUD and the touch buttons.
- **Attack layer.** The attack glob crosses both boards, so it lives in a match-level `FxView` layer. Per-board effects live in one `FxView` per board.

### 4. Portraits
- **Places.** Portraits go in new boxes, `portraitPlayer` and `portraitRival`, under `LAYOUT.landscape.match.ladder` and `.endless`, with a touch override for Ladder. Portrait layouts have none, so `PortraitView` hides itself when its box is missing.

| Layout | Kit | Rival | Arrangement |
|---|---|---|---|
| Landscape keyboard, Ladder | (404, 300) | (540, 300) | Side by side, 96×96 at 1× |
| Landscape touch, Ladder | (464, 292) | (464, 396) | Stacked, because only 136 px are free between the next boxes and the rival board |
| Endless | (136, 230) at 2× (192×192) | — | In the free left column under the HUD |

- **Reactions.**
  - Player `attack` events with `sent > 0` → Kit plays attack; the rival's → the rival plays attack.
  - A `drop` on a side → that side plays hurt.
  - `runner.over` with `outcome` → win, lose or draw (Kit plays lose on a draw or an Endless top-out).
  - Attack and hurt return to idle after their last frame. Win and lose hold.
- **Tests.** The existing layout overlap tests (HUD placement, rival label) get the portrait boxes added to their list of things that must not overlap.

### 5. Ladder screen
- **Flow.**
  - New `LadderScene`, registered between ModeSelect and Match.
  - `ModeSelectScene`'s LADDER starts `Ladder` with `{ mode: 'ladder' }`.
  - `ResultScene.playAgain` starts `Ladder` in Ladder mode, with `{ run }` for NEXT RIVAL or `{ mode }` for a new run, and `Match` in Endless.
  - `LadderScene` passes its data through unchanged to `Match`. `MatchScene.init` still creates the run, so seeds and records are untouched.
- **Model.** `ladderModel(run | null)` (pure, in `src/match/ladder.js`) returns `{ lap, next, beaten: boolean[5] }`. With no run it returns lap 1, rival 1 and none beaten. Otherwise it uses the run's `lap` and `rival`, and rivals below `rival` count as beaten.
- **Drawing.** The map is drawn at 1× and centered: 400×300 in landscape and 340×400 in portrait.
  - **Window positions** come from david's notes, in `LAYOUT.*.ladder.windows`: landscape `x = 24 + 74·i, y = 108`; portrait `x = 28, y = 324 − 72·(n−1)`.
  - **Faces** are rival idle frame 0, cropped with `setCrop` to a 56×56 region at a per-character offset (`faceCrop` in rival config, default `{x: 20, y: 6}`). The offsets are tuned in the visual check.
  - **Marks.** The next rival gets an outline. Beaten rivals get a dark overlay and a check mark drawn with graphics. A text line shows `LAP n · NEXT: VEX · RUSHER`.
- **Input.** There are START and BACK buttons using `ui_button`. Enter or Space starts and Esc goes back. Input is ignored for `FLOW.ladderInputDelayMs`, following the Result's mashed-input guard.
- **Back.** Back mid-run calls `quitRun` and `storeRun`, as `ResultScene.toTitle` does. Back before the first match just opens the title.
- **Tests.** The e2e helper `startMatch(page, 'ladder')` gains a step through the ladder screen, so existing specs keep working.

### 6. Nine-slice plates
- **Which plates.** `ui_score_panel` (UIScene) and the result panels (ResultScene) become `scene.add.nineslice(x, y, key, 0, width, height, left, right, top, bottom)`. The border sizes go in `VIEW.slices[key]`, for example a 12 px top for the stripe and an 8 px side for the bolts, measured from the art in the visual check.
- **Placeholders.** They still work (a flat texture) and keep their tint.
- **Interim result panels.** While the result panels still have row guides (until david's plain plates come back with SA-20), the guides will be stretched. That's accepted, and the visual-check task notes it. *Update:* the plain plates arrived during implementation (SA-20 round 2) and ship in 0.2.1, with david's insets (8, 16, 48, 48).
- **Why.** Phaser 4.2.1 ships NineSlice. It keeps the layout boxes, and their overlap tests, as they are.
- **Alternative considered:** resizing the layout to the art. That would mean redesigning two screens and their tests for little gain once the plates are plain.

### 7. Meter
- **Fill and frame.** The fill moves below the frame (depth swap) and is placed at the frame's 2 px inset.
- **Small boxes.** When `rect.height < frame art height`, the frame is hidden and the fill is scaled to the rect. That's the portrait rival's 112×6 meter.
- **Full meter.** With the delivered fill, a full meter pulses: its alpha follows a triangle wave over `VIEW.meterPulse.ticks`, read from the match's tick count, which `MeterView.show(meter, ticks)` receives. The placeholder keeps the tint.

### 8. Walls
- **Drawing.** `MatchScene` adds one wall image at the lowest depth. On layout it picks `bg_wall<n>` or `bg_wall<n>_portrait` and centers it on the screen. The portrait art is 780 px tall, so screens from 640 to 780 crop it equally at the top and bottom. That's within david's 70 px allowance each side.
- **Which wall.** The rival number gives n. Endless uses `VIEW.endlessWall` (default 1).
- **Pause.** Pause's opaque backdrop already covers the wall.

### 9. Font
- **Files.** `Silkscreen-Regular.ttf` and `OFL.txt` go into `src/assets/fonts/`.
- **Loading.** `PreloadScene` loads the font with Phaser's `this.load.font('Silkscreen', url)`. Phaser 4 has a `FontFile` loader, and Vite resolves the `?url` import. A load failure is logged and ignored.
- **Fallback.** `FLOW.fontFamily` becomes `'Silkscreen, monospace'`, so a failed load falls back.
- **Readability.** The title hint gets `stroke: '#0e0e14'` with a thickness of 3.
- **Text sizes.** Text sizes stay as they are. Overflow is caught by the existing `placeInBox` fitting and the text-size e2e. Any box that overflows gets its size or box adjusted in `layout.js`.

### 10. Rival names
- **Config.** `RIVALS[i]` gains `name` (DOT, VEX, BO, MME GLOSS, FOREMAN), `paintColor` and `faceCrop`. These view-only fields aren't read by the AI.
- **Labels.** `FLOW.rivalLabel` becomes `long: 'L{lap} · {name} · {style}'` and `short: 'L{lap} {name}'`. The result's next-rival text uses the same formatter.
- **Check.** `npm run sim` and the rival tests confirm no behavior change.

### 11. Placeholder fallback in e2e
With all the art present, the e2e placeholder test forces a fallback by aborting one PNG request (`page.route('**/sa_blob_red_idle*', r => r.abort())`). `PreloadScene` then sees no texture and makes the placeholder. A new e2e asserts `registry.get('placeholders')` is empty on a normal boot.

## Risks / Trade-offs

- **Silkscreen is wider than `monospace`.** Long labels can overflow, especially in portrait and touch. → `placeInBox` shrinks to fit. The text-size e2e enforces the minimum CSS px, and boxes are widened in `layout.js` where needed. A visual-check task covers every scene in both orientations.
- **Pixel font at sizes that aren't multiples of 8 (14, 18, 21) renders with uneven pixel widths.** → Accepted for this ticket, since readability is the bar. Size tuning can follow in SA-15.
- **Stain contrast.** `VIEW.stainAlpha` (0.5) multiplies the stain art's own ~43% alpha, so stains may be too faint. → Tuned in the visual check. The new stains from SA-20 may need a different value. *Update:* the round-2 stains carry their own alpha and a shape cue, so they are drawn at `stainAlpha` 1.
- **The landscape fixture changes wholesale.** → Regenerate it once (`UPDATE_LANDSCAPE=1`) after the visual check, and review the diff by eye.
- **More sprites per frame** (FX bursts: up to 4 × 5 colors × both boards). → Pooled. FX count is bounded by splat cells, at most 84 per board.
- **Ladder screen adds a step to every Ladder match.** That's slower for repeat runs, but it was chosen deliberately. → Input is accepted 300 ms after it opens, and one press starts the match.
- **Interim art** (old stains, result panels with guides) ships in 0.2.1. → Drop-in replacement when SA-20 returns. *Update:* SA-20 returned before the change was finished, so 0.2.1 ships the final stains and plates.

## Migration Plan

Nothing to migrate: no stored data, records or replays change. Rollback is reverting the merge. The art files are additive.

## Open Questions

- Final face-crop offsets, nine-slice borders and stain alpha are measured during the visual check. They are config values, so they don't change the approach.
