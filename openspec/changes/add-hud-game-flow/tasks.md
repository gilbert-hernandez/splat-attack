# Tasks

## 1. Pure helpers

- [ ] 1.1 Add `formatScore(n)` to `src/match/stats.js` (comma grouping by hand, no `toLocaleString`). Verify with tests in `tests/match/stats.test.js`: 0, 999, 1000, 12340 and 1234567, and the same output whatever the Node locale.
- [ ] 1.2 Add `runBreakdown(run)` to `src/run/run.js`, returning `{points, gunkPoints, speed, clean, total}` summed over `run.matches`. Verify with tests: a hand-built run of two wins and a loss, and `total === run.score` on `tests/core/runs/ladder.json` replayed through the run engine. `npm test` shows no stored replay or run changes.
- [ ] 1.3 Add `nextRivalLabel(run, entry, format)` to `src/match/ladder.js` (next rival with lap, plus a new-lap flag when `run.lap > entry.lap`). Verify with tests: after rival 2 in lap 1 it names rival 3 of lap 1; after rival 5 in lap 1 it names rival 1 of lap 2 with the flag; both formats.
- [ ] 1.4 Add `src/match/result.js` `resultModel({run, entry, saved, stats})`: heading, subheading, total, breakdown rows, stat rows, best row, next-rival text and action (`next` or `again`), with all labels from `FLOW`. Verify with tests for every scenario in the `game-flow` spec's **Result breakdown**, **Result stats and best** and **Next rival or play again** requirements, and that the breakdown values always add up to the total.

## 2. HUD

- [ ] 2.1 Restructure `layout.ui` into `ladder` and `endless` entries with `panel`, `score`, `match`, `mode`, `level`, `best` and `chain` places, for landscape, landscape touch and portrait (the three-row portrait HUD area, as in design decision 6). Add the HUD rectangles to the overlap checks in `tests/layout/layout.test.js`, plus a keyboard-landscape overlap case. Verify: `npx vitest run tests/layout` passes for every portrait height.
- [ ] 2.2 Rebuild `UIScene`: score panel (`ui_score_panel`, placeholder-tinted) behind the score, which is the largest HUD text and shows the run score live in Ladder (`run.score + state.score`). Match points (Ladder only), mode, level and the best (loaded once in `create()`, BEST – when there is none) are all formatted with `formatScore`. Verify: e2e reads the HUD texts after a scripted splat in each mode and they equal the engine's values; with blocked localStorage the HUD shows BEST – and there are no console problems.
- [ ] 2.3 Add `src/view/ChainView.js`, fed by `MatchScene.tick()` from `splat` and `chainEnd` events, shown from chain step 2, held for `FLOW.chainHoldTicks` after the chain ends, and placed at `ui.<mode>.chain`. Verify with a unit test of its tick logic (step 1 hidden, step 3 shows 3, hidden after the hold, frozen when no ticks run) and an e2e that loads a debug chain board and steps ticks.

## 3. Pause and mode select

- [ ] 3.1 Add `BoardView.setVisible` and `MatchScene.setBoardsVisible`, which hide both boards, next pairs, ghost, Bomb target and choice panel on `openPause()` and restore them (then redraw) on `closePause()`. Make `place()` keep them hidden while `pauseOpen`. Set `FLOW.pauseBackdropAlpha = 1` in `PauseScene`. Verify with e2e: opening Pause by Esc, by the touch button and by rotating hides every board object; resuming shows the same visible cell count and the same tick as before.
- [ ] 3.2 Show each mode's best (or the no-best text) under its button in `ModeSelectScene`, with places in all three layouts. Verify with e2e: seeded localStorage bests show formatted; after a run that sets a best, mode select shows it; layout tests still pass.

## 4. Result screen

- [ ] 4.1 Rebuild `ResultScene` on `resultModel`. Rows have a left-aligned label and a right-aligned value; landscape has two columns (breakdown, stats) and portrait one. The main button reads NEXT RIVAL or PLAY AGAIN, and the next rival is named after a win. Add result places to all three layouts and to the overlap tests (the 12-row run-over case at 360×640). Keep the input delays and keys. Verify: `npx vitest run tests/layout` passes, and the e2e in 4.2 passes.
- [ ] 4.2 Update and extend e2e (`npx playwright test --workers=4`):
  - A forced Ladder win shows the match rows adding up to the total, names rival 2, and NEXT RIVAL starts it with the run score carried.
  - A forced win over rival 5 names lap 2.
  - A forced loss shows RUN OVER, the run rows summed, rivals beaten and the best.
  - An Endless top-out shows GAME OVER and NEW BEST.
  - NEXT RIVAL works by touch in portrait.

  Refresh the landscape fixture with `UPDATE_LANDSCAPE=1` and review its diff. Verify: `npm run e2e` passes.

## 5. Clean restart

- [ ] 5.1 Add a dev-only session-count read for e2e. It collects the layout listeners, `blur` and `hidden` listeners, keyboard listener counts and `children.length` of each running scene, and the running scene keys. Add an e2e that plays three runs back to back (debug force-loss → result → PLAY AGAIN) and one quit-with-full-meter-and-pending-gunk → new run, and asserts equal counts, a new seed, score 0, empty meters, no pending gunk, the choice closed, and no end message or chain readout. Fix any leak it finds in the scene that owns it. Verify: the test passes 3 times in a row with `--repeat-each=3`.
- [ ] 5.2 Extend the touch-only flow e2e to go title → Ladder → forced win → NEXT RIVAL → forced loss → PLAY AGAIN → pause → quit → title by touch alone, in portrait (390×844) and landscape (844×390). Verify: `npx playwright test touch-flow --workers=4` passes.

## 6. Check, verify by hand, and version

- [ ] 6.1 Run `openspec validate add-hud-game-flow --strict` and `npm run check`, and confirm `npm run replays` reports no changes (no rules effect). Verify: all three pass.
- [ ] 6.2 Manual check. Run `npm run dev` on the desktop and `npm run dev -- --host` on a phone, in both orientations.
  - **Mode select:** the bests show.
  - **HUD:** in Ladder, the score is the big run total, with match points, level and best. Build a 3-chain and see CHAIN ×3 over the board, then see it fade after the hold.
  - **Pause:** with Esc, the button and by rotating, no board or next pair shows; on resume everything is back.
  - **Ladder result:** beat rival 1 (`W`) and check the rows add up, rival 2 is named and NEXT RIVAL carries the total. Lose and check RUN OVER, the run breakdown, rivals beaten and NEW BEST, then that PLAY AGAIN starts clean at L1 #1.
  - **Endless:** play to GAME OVER.
- [ ] 6.3 Bump `package.json` to 0.2.0 (minor: M2 complete) and add the dated `CHANGELOG.md` section for SA-13: HUD, chain readout, pause hiding the boards, result breakdown, NEXT RIVAL, mode select bests, clean restart, no rules change. Verify: `npm test` (changelog/version test) passes.
