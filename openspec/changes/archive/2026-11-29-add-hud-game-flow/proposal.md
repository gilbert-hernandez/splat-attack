# Proposal

## Why

Vikunja: **SA-13**. Target version: **0.2.0**. This is the last ticket of M2 Versus, so it bumps the minor, and its tag gets the milestone release title `v0.2.0: M2 Versus`.

Every M2 rule is in place: Ladder runs, the meter, gunk, rivals and personal bests. The screens around those rules are still stand-ins, though. The HUD is three lines of 20 px text, and in Ladder its score is the current match's board score, not the run total the player is chasing. Nothing shows a chain while it happens. The result lists numbers as plain text that's hard to read on a phone, and it never shows where the score came from. After a Ladder win, the button still says PLAY AGAIN and doesn't name the next rival. Pause dims the screen to 70%, so a paused player can still study both boards and the next pairs, which turns pausing into free planning time. Mode select doesn't show your bests. Restarting has never been checked for leftovers from the last session. This ticket finishes the loop the demo needs: title → mode select → match → result → next rival or run over → play again, in both orientations and by touch alone.

## What Changes

- **Match HUD.**
  - **Score.** The score is the biggest text on screen, drawn on the `ui_score_panel` art (a placeholder until SA-24). In Ladder it is the **run score live**: the finished matches' total plus the current match's points. The match's own points show smaller underneath. In Endless it is the score.
  - **Other readouts.** Mode, level and the personal best for the mode sit around the score. The best is "BEST –" when there is none.
  - **Placement.** In landscape the HUD sits in the column between the boards in Ladder, and to the left of the board in Endless. In portrait it fills the reserved HUD area.
  - **Already on screen.** The meters, pending gunk, next pairs and the rival-and-lap label are already drawn. They keep their places, and this ticket checks that nothing overlaps in either orientation or input mode.
- **Chain readout.** From the second step of a chain, "CHAIN ×n" shows over the top of the player's board. It updates on each step and stays for a set number of ticks after the chain ends, so pausing freezes it. It's plain text: callouts, popups and shake are SA-15.
- **Pause hides the boards.** While Pause is open, the boards, next pairs, ghost, Bomb target and meter choice are hidden, and the pause backdrop is opaque. Resuming shows them again exactly as they were. This also applies when rotating the phone or losing focus opens Pause.
- **Result screen.**
  - **Layout.** Rows are a label on the left and a value on the right, sized for both orientations.
  - **Breakdown.** Splat points, gunk points, speed bonus and clean bonus, adding up to a total.
  - **Run stats.** Level, pairs, longest chain, gunk sent and time.
  - **Personal best.** Shown with NEW BEST when beaten.
  - **After a Ladder win:** the breakdown is that match's, the run score so far is shown, the next rival is named (with the lap when a new lap starts), and the main button reads **NEXT RIVAL**.
  - **When a run ends** (Ladder loss or draw, or an Endless top-out): RUN OVER in Ladder or GAME OVER in Endless, then the whole run's breakdown summed over its matches, rivals beaten, the lap and rival reached, the run's stats, the best, and **PLAY AGAIN**.
- **Mode select shows bests.** Each mode button has its best for the current `rulesVersion` under it, or "NO BEST YET".
- **Score format.** The HUD, result and mode select all group score digits with commas (12,340).
- **Clean restart.** Playing again, or quitting to the title and starting a new run, gives a fresh session. A new seed, score 0, empty meters and pending gunk, the choice closed, no leftover game-over text or chain readout, and no extra layout, focus or keyboard listeners, pooled sprites or scenes left running. An e2e test plays several runs back to back and compares these counts.
- **Touch and orientation.** The whole loop, including NEXT RIVAL, is covered by touch alone and at 375×667, 390×844, 844×390 and 960×540.

## Non-goals

- No new rules or scoring. The breakdown only reads values the run already keeps. `rulesVersion`, run records, stored replays and `npm run verify` don't change.
- No art. The HUD uses the existing `ui_score_panel` and `ui_result_panel` keys with placeholders. The ladder map (`ui_ladder`) and rival portraits wait for SA-14.
- No juice: no chain callouts, score popups, shake or animated counters (SA-15). No sound (SA-16).
- No leaderboard, names, run history screen, or a settings or controls screen.
- No changes to how focus loss opens Pause (SA-29). This ticket only changes what Pause hides.

## Capabilities

### New Capabilities
- `hud`: the match HUD: the prominent score (run score live in Ladder), match points, mode, level, best, the chain readout, and where they go in each orientation and input mode without overlapping the boards, meters, pending gunk, next pairs or rival label.
- `game-flow`: the loop from the title to play again: mode select with bests, pause hiding the boards, the result's breakdown, stats and best, NEXT RIVAL vs PLAY AGAIN, score formatting and a clean restart.

### Modified Capabilities
- `endless-mode`: **Live score and level** now points to the HUD. **Result** gains the breakdown and run stats. **Play again** names the NEXT RIVAL button after a Ladder win.
- `ladder-run`: **Ladder result** shows the match or run breakdown, rivals beaten and the next rival.
- `browser-testing`: **Scene flow coverage** adds pause hiding the boards, the clean restart over several runs, NEXT RIVAL by touch, and the HUD and result at the four sizes.

## Impact

- **Scenes:**
  - `UIScene` is rebuilt as the HUD.
  - `ResultScene` is restyled into the row layout with the breakdown.
  - `ModeSelectScene` gains the bests.
  - `PauseScene` gets an opaque backdrop.
  - `MatchScene` hides and shows its views around Pause and tracks the chain readout.
- **View:** a new `src/view/ChainView.js` (plain text over the player's board). `BoardView` gains `setVisible`.
- **Run and match helpers (pure, read-only):**
  - `runBreakdown(run)` in `src/run/run.js` sums the matches' existing fields.
  - A `formatScore` helper.
  - `src/match/ladder.js` gains the next-rival text.
- **Config:**
  - `src/config/layout.js`: HUD, chain and result row places for landscape, landscape touch and portrait.
  - `src/config/flow.js`: labels, chain hold ticks and the pause backdrop.
- **Tests:**
  - Unit tests for the breakdown sums, score format, next-rival text and HUD layout overlaps.
  - e2e for the HUD values, the chain readout, pause hiding the boards, the result rows, NEXT RIVAL, the clean restart and the touch-only loop.
  - The landscape fixture is updated once (`UPDATE_LANDSCAPE=1`).
- **Docs:** `CHANGELOG.md` and `package.json` 0.2.0. The PLAN.md version table already ends M2 at 0.2.0.
