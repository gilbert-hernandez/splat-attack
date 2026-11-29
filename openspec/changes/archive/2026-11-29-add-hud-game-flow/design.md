# Design

## Context

See proposal.md for the motivation. Here is where things stand now:

- **HUD.** `UIScene` is an overlay launched by `MatchScene`. It draws mode, `SCORE` (the board's score) and `LEVEL` from `layout.ui`. The meters, pending gunk, next pairs and rival label are already drawn by `MatchScene`'s views, at places in `match.<mode>`.
- **Pause.** `PauseScene` is launched over a paused `MatchScene` with a 0.7-alpha shade. `MatchScene.place()` runs while paused, because layout listeners fire on rotation, and rotating opens Pause.
- **Result.** `ResultScene.lines()` builds plain strings from `run`, `entry`, `saved` and `stats`.
- **Data the breakdown needs.** Each `RunMatch` already keeps `points`, `gunkPoints` and `bonus.{speed, clean}`. `run.score` is their sum, and `runStats(run)` has the run totals. No new data is needed.
- **Bests.** `loadBest(mode)` in `src/match/bests.js` reads local storage and returns null on any failure.
- **Engine events.** The engine already emits `splat` (with `chain`) and `chainEnd` events, which drive the chain readout.
- **Layout rules.** `tests/layout/layout.test.js` checks that nothing overlaps or leaves the screen in portrait and landscape touch. Keyboard landscape is pinned by the landscape e2e fixture.

## Goals / Non-Goals

**Goals:**
- The scenes only draw. Every number on the HUD and the result comes from pure helpers that Vitest can test.
- No change to `src/core/`, `src/ai/` or the run record. The stored replays, the stored run and `rulesVersion` stay byte-identical.

**Non-Goals:**
- No art-driven layout. Places are sized for the current placeholders and get revisited in SA-14.

## Decisions

1. **Ladder HUD score = `run.score + state.score`.** In Ladder the board's score already includes gunk points (`versus.js` adds them). `finishMatch` splits them back out as `points + gunkPoints`, so this sum matches the run total before the win bonus. The bonus appears on the result, where the breakdown explains the jump. *Alternative:* add the speed bonus live. Rejected: it would tick down every second and distract from play.

2. **The HUD stays in `UIScene`; the chain readout lives in `MatchScene`.**
   - **The HUD** reads `Match.runner` and `Match.run` each frame, as it does now, and loads the best once in `create()`. That keeps the best fixed during a match and avoids storage reads per frame.
   - **The chain readout** (`src/view/ChainView.js`) is fed from `MatchScene.tick()` events and counts its hold time in ticks. Ticks stop under Pause, so the readout freezes for free. It's drawn over the player's board, which `MatchScene` already places.
   - *Alternative:* put everything in `UIScene`. Rejected: the readout would need tick events relayed across scenes.

3. **Pause hides the views, and the backdrop is opaque too.**
   - `MatchScene.openPause()` calls `setBoardsVisible(false)` before `scene.pause()`, and `closePause()` restores visibility.
   - The function hides the board views (cells, stains, ghost, next boxes and pairs), the rival view, the Bomb target and the choice panel.
   - `place()` must not re-show anything while `pauseOpen` is set, because rotation calls it under Pause. `BoardView` gets a `setVisible` that `place()` respects.
   - The opaque `FLOW.pauseBackdropAlpha = 1` is belt and braces, and also covers the HUD.
   - e2e checks view visibility through `window.__GAME__`, not pixels.
   - *Alternative:* only make the shade opaque. Rejected: it can't be tested without pixel reads, and a later transparent art backdrop would silently bring the leak back.

4. **The result model is a pure function: `src/match/result.js`.**
   - `resultModel({ run, entry, saved, stats })` returns:
     - `{ heading, subheading, total, breakdown: Row[], stats: Row[], best: Row, next: string | null, action: 'next' | 'again' }`, where `Row = { label, value }`.
   - **Run-over breakdowns** use a new `runBreakdown(run)` in `src/run/run.js`. It returns `{ points, gunkPoints, speed, clean, total }` summed over `run.matches`, and a unit test asserts `total === run.score` on the stored ladder run.
   - **Match breakdowns** use the entry.
   - **Next-rival text** comes from a new `nextRivalLabel(run, entry, format)` in `src/match/ladder.js`. It reads `run.rival` and `run.lap` (already moved on by `finishMatch`) and flags a new lap when `run.lap > entry.lap`.
   - `ResultScene` only lays rows out.
   - *Alternative:* keep string building in the scene. Rejected: the sums and labels are the testable part.

5. **Result layout: two columns in landscape, one in portrait.**
   - **Landscape** shows the breakdown on the left and the stats on the right, under the heading, subheading and total. NEXT RIVAL/PLAY AGAIN and TITLE are at the bottom.
   - **Portrait** shows one column of rows with tighter spacing, and the buttons side by side at the bottom (`bottom:` places).
   - Each column's layout entry is `{ labelX, valueX, y, spacing, size }`. Labels are left-aligned at `labelX` and values right-aligned at `valueX`.
   - Touch landscape overrides the sizes to 21 px, as other screens do.
   - A run-over Ladder result has the most rows, about 12. Portrait at 640 tall must fit them, and the layout test checks this.

6. **The HUD is placed in `layout.ui`, per match mode.**
   - `layout.ui` becomes `{ ladder: {...}, endless: {...} }`. Each has `panel`, `score`, `match`, `mode`, `level` and `best` places, plus `chain`, the readout's center over the board.
   - **Landscape Ladder:** the middle column (x ≈ 380–580, above and beside the next boxes).
   - **Landscape Endless:** the empty left column (x ≈ 60–300).
   - **Portrait:** the 248×56 HUD area as three rows: mode and best, then the score at 24 px, then match points and level at 14 px.
   - The existing layout tests gain these rectangles. Text rectangles are estimated from font size × longest label length, as the tests already do for menu text. Keyboard landscape gets a matching overlap test too.

7. **`formatScore(n)`** is a plain integer-to-string with comma grouping (regex on the digit string), not `toLocaleString`. Output then stays identical in every browser locale, and in Node for tests. It lives in `src/match/stats.js` next to `formatTime`.

8. **Clean-restart check.** A dev-only `window.__GAME__` read in e2e collects:
   - the layout manager's `listeners.size`;
   - `game.events.listenerCount('blur')` and `listenerCount('hidden')`;
   - each active scene's `input.keyboard` listener counts and `children.length`;
   - the list of running scenes.

   The e2e records these at the first tick of match 1, then plays three runs to a top-out (via the debug force-loss key) → result → PLAY AGAIN, and asserts equal counts at each new match. Any leak found is fixed in the scene that owns it.

## Risks / Trade-offs

- [Landscape touch text at 21 px may not fit two result columns] → The column x's are set from the measured widths at 21 px, and the text-size e2e already checks minimum sizes. If it still doesn't fit, landscape touch falls back to one column with smaller spacing.
- [Hiding views under Pause could leave something hidden after resume, e.g. a pool sprite made while paused] → Visibility is restored by `setBoardsVisible(true)` followed by a full `view.draw()`, and an e2e compares the visible cell count before Pause and after resume.
- [The landscape fixture changes for every HUD and result object] → It's updated once with `UPDATE_LANDSCAPE=1`, and the diff is reviewed by hand.
- [The restart e2e is slow (three runs)] → Debug force-loss ends each match at once. `ignoreWindowBlur` keeps focus pauses out.
- [The HUD best is read at match start, so a run that sets a new best still shows the old best during its next Ladder match] → Intended: a best only changes when a run ends.

## Migration Plan

Nothing to migrate: no storage keys, record formats or rules change. Release as usual:
1. Archive, then merge `--ff-only`.
2. Push and wait for CI.
3. Run `release:check`.
4. Create or rename the GitHub release title to `v0.2.0: M2 Versus` around the tag push, since the workflow names releases by tag.

Rollback is reverting the merge.
