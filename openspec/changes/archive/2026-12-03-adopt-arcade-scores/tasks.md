# Tasks

## 1. Client and bests

- [x] 1.1 Copy `~/Arcade/resources/js/scores/client/arcade-scores.js` unchanged to `src/match/arcadeScores.js` and add it to `.prettierignore` with a comment naming SA-32 (design §1). Note the Arcade commit for the CHANGELOG. Verify `cmp` reports the copy identical and `npm run lint` and `npm run typecheck` pass (config overrides only if needed, never edits to the copy).
- [x] 1.2 Rewrite `src/match/bests.js` over the client: `SCORES_GAME`, `scoreMode`, `loadBest`, `saveRun`, `storeRun`, `loadLastRun`, `legacyBestKey`, options objects instead of a positional storage (design §2–§4). Rewrite the `loadBest` / `saveRun` / `storeRun` cases of `tests/match/bests.test.js` per design "Testing", including the `cmp`-style copy check that skips without `~/Arcade`. Verify `npm test` passes.
- [x] 1.3 Add `migrateBests` (design §5) with its Vitest cases, and call it from `PreloadScene.create()`. Verify `npm test` passes and, in `npm run dev`, a hand-set `splat-attack:best:ladder:r1` shows on the mode select after a reload.

## 2. E2E

- [x] 2.1 Update `e2e/run.spec.js` to the Arcade key (the "Endless keeps its own best" and mode-select tests seed `arcade.scores.v1.splat-attack` or, where it fits, the old key through migration), and add the "nothing queued" check to the debug-edit test. Verify `npx playwright test run --workers=4` passes.
- [x] 2.2 New `e2e/arcade.spec.js` covering design "Testing" E2E 1–3 and 5 (migration to the mode select; NEW BEST and the queued entry matching `lastRun`; a framed run posting one `arcade:score` with the pending id, through a `page.route` same-origin frame page; blocked storage with no page error). Run it, then the full `npx playwright test --workers=4`, and fix anything that relied on the old keys.

## 3. Limits

- [x] 3.1 Add `scripts/simScores.js` and the `--scores` option to `scripts/sim.js` (and its header comment), per design §6, reusing the worker pool. Verify `npm run sim -- --scores --quick` prints a score, longest run and points per second for Ladder and Endless with both bots, and that `npm run sim -- --quick` and `--farming --quick` still behave as before.
- [x] 3.2 Run `npm run sim -- --scores` (full) and post the numbers and the proposed `max_score` / `max_per_second` (design §6) as a comment on SA-32 for Gilbert to confirm.

## 4. Docs, check and version

- [x] 4.1 README: the saved-data section names `arcade.scores.v1.splat-attack`, the `ladder-r<n>` / `endless-r<n>` modes, the migration from the old keys, the copied client ("don't edit, re-copy from Arcade") and that a `rulesVersion` bump needs new Arcade catalog modes. Verify the docs name the real functions and keys (`grep`).
- [ ] 4.2 Manual check: `npm run dev`. In DevTools set `localStorage['splat-attack:best:ladder:r1'] = '{"score":12340,"matches":3,"laps":1}'`, remove `arcade.scores.v1.splat-attack`, reload → the mode select shows BEST 12,340 for Ladder, the HUD shows it in a Ladder match. Play an Endless run to top-out → NEW BEST on the result; inspect `localStorage['arcade.scores.v1.splat-attack']` (`best['endless-r1']`, a `pending` entry with the 7 stats and a sensible `timeMs`). A lower run → no NEW BEST. Pause → quit → one more pending entry. Press a debug edit key during a run → nothing queued. On a phone (portrait), finish one run and see NEW BEST.
- [x] 4.3 Bump `package.json` to 0.2.2 and add the dated CHANGELOG `0.2.2` section naming SA-32 (and the Arcade client commit). Run `npm run check`, `npm run build`, `npx playwright test --workers=4` and `openspec validate adopt-arcade-scores --strict`; all pass.

## 5. Release and Arcade (after merge, with Gilbert's OK)

- [ ] 5.1 Archive, merge `--ff-only`, push, wait for CI on master, `npm run release:check`, push tag `v0.2.2` and let `release.yml` publish the archive.
- [ ] 5.2 Update `~/Arcade/config/games.php`: `splat-attack` → 0.2.2, `download_url`, `sha256`, and the `scores` block (`modes: ['ladder-r1', 'endless-r1']`, label `Score`, the confirmed limits, a comment naming SA-32 and the measurement). Commit in Arcade and deploy with `deploy/deploy.sh` after Gilbert confirms. Smoke test on prod: a run on the Splat Attack game page reaches its board and `/scores`, and the mode select shows the browser's best.
