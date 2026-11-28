# Tasks

## 1. Rules version and lap-aware engine

- [ ] 1.1 Add `RULES_VERSION = 1` and the `ladder` (levelsPerLap, lapPacePercent, minActEvery, minDropDelay, bonusLapPercent), `bonus` (gunkPoints, speedPoints, speedDecay, cleanPoints) and `overtime` (startTick, everyTicks, first, step, max) tunables to `src/config/rules.js`, all integers, with comments. Add a config test: the speed bonus reaches 0 by `overtime.startTick`, and the floors are positive. Verify: `npx vitest run tests/config` (or the test file you add) passes.
- [ ] 1.2 Add `deriveSeed(runSeed, index)` to `src/core/rng.js` (integer only, unsigned 32-bit). Verify with tests: same inputs give the same seed; indexes 0–999 of one run seed give no repeats; the result is always a valid `createState` seed.
- [ ] 1.3 Give `createState` and `createVersus` a `startLevel` option stored in the state, and make `levelAt` and fall speed count from it. Verify with tests: a level-5 start falls at the level-5 speed on its first pair; the default stays level 1.
- [ ] 1.4 In `stepVersus`, add gunk points to the attacking board's score for each `attack` event (all gunk made, cancelled included), and add overtime pending gunk to both boards from `startTick` on, growing per interval up to `max`. Solo `step` is unchanged. Verify with tests: known attack → known points; ticks before overtime add nothing; the amounts at intervals 1, 2 and k match the formula and the cap; Endless gets neither.
- [ ] 1.5 Add `src/core/bonus.js` `winBonus(board, ticks, lap)` → `{speed, clean}`. Verify with tests: the spec's quick clean win, a slow win (speed 0 after overtime), and lap 2 rounding.

## 2. Rules version guard and stored replays

- [ ] 2.1 Store `rulesVersion` in each `tests/core/replays/*.json`. Make `scripts/replays.js` compute the new results first, and refuse to write (exit 1, naming the files) when a result changed but its `rulesVersion` equals `RULES_VERSION`. Verify by hand: change a scoring value without a bump → `npm run replays` refuses; revert.
- [ ] 2.2 Make the stored-replay test's failure message depend on `rulesVersion`: same version → "bump RULES_VERSION in src/config/rules.js, then npm run replays"; different → "run npm run replays". Verify with a unit test of the message helper.
- [ ] 2.3 Regenerate the stored replays once for `rulesVersion` 1 (the state shape and versus scoring changed in group 1). Check that each still meets its coverage rule (chain 3+, stain match, versus win with cracks and clears, Rinse, Bomb). Verify: `npm test` passes, and the Chromium stored-replay e2e passes.

## 3. Pure run engine and lap-aware rivals

- [ ] 3.1 Add `src/run/` to the pure lint scope in `eslint.config.js`, allowing imports from `src/core/`, `src/ai/` and the pure config. Verify: `tests/core/purity.test.js` gains a `src/run/` case that rejects `Math.random` and Phaser, and `npm run lint` passes.
- [ ] 3.2 Give `createRival(id, seed, {lap})` the per-lap pace (actEvery and dropDelay shrunk by lapPacePercent per lap after the first, floored). Verify with tests: lap 1 is identical to today (same inputs on a fixed seed); lap 3 is shorter and never below the floors; the budget test still holds in lap 3.
- [ ] 3.3 Add `src/run/run.js`: `createRun`, `nextMatch`, `finishMatch`, `quitRun`, and the run score and stats. Ladder: win → next rival, wrap to the next lap; loss or draw → over. Endless: one match, ends on top-out. Verify with tests for every scenario in the `ladder-run` spec's **Run of matches**, **Run seeds** and **Run score** requirements, using forced outcomes.
- [ ] 3.4 Add `runRecord(run, gameVersion)` and the record validator (shape, types, mode, end, match count rules). Verify with tests: a record round-trips through JSON; malformed records (missing seed, bad mask, Endless with two matches, a `quit` run whose last stored match is unfinished) are rejected with clear messages.
- [ ] 3.5 Add `src/run/verify.js` `verifyRecord(record)`: replay every match with the rival recomputed per tick, check outcomes, points, gunk points, bonus and total, and return the per-match breakdown or the first difference. Verify with tests for the spec's honest, edited-score, edited-inputs and other-`rulesVersion` scenarios.

## 4. `npm run verify` and the stored run

- [ ] 4.1 Add `scripts/verify.js` and `"verify": "node scripts/verify.js"`: read the file, print a per-match breakdown with progress, and exit 0 or 1. Verify: run it on a record from 4.2 (exit 0) and on a hand-edited copy (exit 1, showing the claimed and recomputed score).
- [ ] 4.2 Make `scripts/replays.js` also write `tests/core/runs/ladder.json`: a scripted unpaced sparring player against `rival1`, then `rival2`, with at least one win and ending in a loss, plus its `rulesVersion`. Add `tests/run/stored.test.js`, which verifies it and uses the same guard message. Verify: `npm test` passes; changing an `src/ai/` weight without a bump fails with the bump message (then revert).

## 5. No-farming check

- [ ] 5.1 Add the finishing and stalling bots to the sim harness (`rival3` plain on the player's side; the staller's sends discarded), scored through the run engine. Add `npm run sim -- --farming` (40 seeds, worker pool), with its report and pass checks. Verify: it prints both bots' average score, match length and points per minute before and during overtime, and exits 0 or 1.
- [ ] 5.2 Tune the `ladder`, `bonus` and `overtime` tunables until `--farming` passes and the default `npm run sim` still passes. Check that lap 1 median match length stays within about 2–4 minutes, and record the numbers for the CHANGELOG. Verify: both sim commands exit 0; then rerun `npm run replays` for the final values.
- [ ] 5.3 Add `tests/run/farming.test.js` (6 seeds, tick cap). Verify: it passes in `npm test` in under the existing sim test's time.

## 6. Game flow, result and bests

- [ ] 6.1 Add `src/match/bests.js` (best per mode and `rulesVersion`, and the last record, all in try/catch). Verify with tests using a fake storage: new best, kept apart per mode, older `rulesVersion` ignored, a throwing storage gives "no best" without errors.
- [ ] 6.2 Carry a run through ModeSelect → Match → Result. Match gets its seed, lap and rival from the run. `MatchRunner` keeps the player's inputs; a debug edit marks the run unrecordable. Pause → title quits the run and saves its record and best. The rival label shows the lap. Remove `nextRival` from `ladder.js` and update `tests/match/ladder.test.js`. Verify: unit tests pass, and `npm run dev` shows LAP 1 on the rival label.
- [ ] 6.3 Update `ResultScene`. After a Ladder win: lap and rival beaten, match points, gunk points, speed and clean bonus, run score so far; play again → next match. Run over: RUN OVER, lap and rival reached, run score, best or NEW BEST; play again → new run. Endless shows score and best. Use plain text in the existing layout, for both orientations. Verify: the e2e in 6.5.
- [ ] 6.4 Dev builds only: expose `window.__GAME__.run` and `lastRun`, and make `KeyJ` on the result download the last record. Verify: e2e reads `lastRun` after a forced loss and `verifyRecord` accepts it; the production-build test confirms neither exists.
- [ ] 6.5 Update and extend the e2e tests (`npx playwright test --workers=4`). Cover: a forced Ladder win shows the breakdown and continues to rival 2 with the run score carried over; a forced loss shows RUN OVER and play again restarts at lap 1 against `rival1`; quitting from Pause ends the run; Endless shows the best; blocked localStorage still shows the result. Refresh the landscape fixture (`UPDATE_LANDSCAPE=1`) and fix `e2e/debug.spec.js` if needed. Verify: `npm run e2e` passes.

## 7. Check, verify by hand, and version

- [ ] 7.1 Run `openspec validate add-ladder-scoring --strict` and `npm run check`. Verify: both pass.
- [ ] 7.2 Manual check. Run `npm run dev` (and `npm run dev -- --host` for the phone) and play:
  - **Ladder:** beat rival 1 (use `W` if needed) and check the breakdown and run total, then that rival 2 is next with the total carried. Lose and check RUN OVER, the best and NEW BEST, and that play again starts at LAP 1 · RIVAL 1.
  - **Overtime:** let a match pass overtime and watch pending gunk arrive on both boards.
  - **Download:** press `J` on the result and run `npm run verify -- <downloaded file>` (exit 0).
  - **Endless:** check that its best stays separate.
  - **Phone:** repeat a win and a loss in portrait.
- [ ] 7.3 Bump `package.json` to 0.1.11 and add the dated `CHANGELOG.md` section for SA-12: run score, laps, bonus, overtime, run records, `npm run verify`, `rulesVersion` 1, bests, and the farming numbers from 5.2. Verify: `npm test` (changelog/version test) passes.
