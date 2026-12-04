# Tasks

Vikunja: SA-15 · Version 0.2.4 · Branch `sa-15-juice-balance-pass`

## 1. Rival moods

- [x] 1.1 Add `mood` (slump `pacePercent`, `flattenPercent`, `lookahead`, `fireAt`; `gap`, `bout`, `lapGapPercent`) to each profile in `src/config/rivals.js`, with starting values, and extend `validateRivals` so empty ranges, ranges below one pair and slump values stronger than the profile fail with the rival's name; verify with new unit tests in `tests/ai/`
- [x] 1.2 Add the seeded mood schedule (separate stream from the bot seed, counted in pairs spawned, starts in a slump, lap gap shrink, floor of one pair) and the bot's `inspired` flag; verify with unit tests for same seed → same bouts, 200 seeds → varied first bout, and lap 2 gaps shorter than lap 1 but at least 1
- [x] 1.3 Apply the slump overlay in `pairProfile`, and work out action interval and drop delay per pair (lap pace, then slump pace) instead of once in `createRival`, with mood changes taking effect from the next pair; verify with unit tests for slump pace, a mid-pair bout start, and the existing rival-pace and persona tests
- [x] 1.4 Add a test-only way to pin a rival always slumped or always inspired, and the "weaker in a slump" check (100 seeded matches against the novice); verify the test passes once the novice exists (task 2.1)

## 2. Novice bot and sim

- [x] 2.1 Add `SIM.novice` to `scripts/simConfig.js` (novice pace, `mistakePercent`, target bands, length limits) and `src/ai/novice.js` (falling pair only, greedy, seeded random legal placement on mistakes, player's input and view only); verify with unit tests for the 15–35 of 100 mistakes and an identical replayed match
- [x] 2.2 Add `--novice` (and `--novice --quick`) to `scripts/sim.js`: novice on the player's board against `rival1`–`rival5`, lap 1, variety and moods on, win rate, average and median length, inspired share; add the inspired-share column to the normal report; verify by running both and checking that the printed tables have every column
- [x] 2.3 Add the novice checks (falling order, target bands, median 90–240 s; order only with `--quick`) with non-zero exit and named failures; verify with unit tests on the check function using made-up results that break each check
- [x] 2.4 Add `npm run sim -- --novice --quick` to `.github/workflows/ci.yml` after the variety quick run; verify the quick novice run finishes in under two minutes locally

## 3. Balance

- [x] 3.1 Bump `RULES_VERSION` to 2 in `src/config/rules.js`; verify that the stored-replay guard now asks for regeneration (`npm test`)
- [x] 3.2 Tune `rival1`'s slump and bouts until the novice run puts it in its band; record the before and after numbers in SA-15; verify with `npm run sim -- --novice --rivals 1`
- [x] 3.3 Tune `rival2`–`rival5` in order until every band and the falling order hold and the inspired share never falls; verify with `npm run sim -- --novice`
- [x] 3.4 Run the full `npm run sim`, `npm run sim -- --variety` and `npm run sim -- --farming`, and retune until all pass. If the neighbor check can't hold with human-beatable rivals, stop and ask Gilbert (asked 2026-12-03: neighbor 55%, sparring pairing reported only, length floor 90 s). Verify that all three exit 0
- [x] 3.5 Tune `RULES.overtime` (`startTick`, `everyTicks`, growth) until every novice median is 90–240 s without breaking 3.3–3.4; verify by rerunning the novice, farming and default sims
- [x] 3.6 Regenerate stored files: delete `tests/core/replays/*.json` and `tests/core/runs/ladder.json`, then run `npm run replays`; verify `npm test` passes

## 4. Inspiration tell and sound

- [x] 4.1 Make the `rival-inspired` ZzFX preset with the arcade-sfx MCP in `assets-src/sfx/splat-attack.sfx.json`, export its WAV with the others, and add its row to ASSETS.md; verify that the sound pack loading test sees 28 slugs
- [x] 4.2 Play `rival-inspired` once per bout from MatchAudio, unthrottled and muted with the rest; verify with an audio unit test and an e2e check on `registry.get('sfx').recent`
- [x] 4.3 Add `InspireView` ("INSPIRED!" callout over the rival board, punch, 16 or 8 px by board scale, rival label tinted and pulsing while inspired, tick-driven, hidden under Pause, reset on restart) and wire it in MatchScene from the bot's flag; verify with e2e for landscape and portrait fit, label tint on and off, Pause, and nothing in Endless
- [x] 4.4 Add debug keys N (start or end the rival's bout from the next pair, marks the match edited, no-op in Endless) and U (FPS readout, average over the last second), and list them in the on-screen hint; verify with e2e (in `e2e/juice.spec.js`, beside the tell they drive)

## 5. Juice

- [x] 5.1 Add `ShakeModel` (raise-to, cap, decay in ticks, integer offsets from a tick-keyed pattern) and `VIEW.shake` strengths; verify with unit tests for gunk count scaling, replace-not-add, cap and return to 0
- [x] 5.2 Apply the shake to MatchScene's main camera scroll from player-board events only (gunk drop, Bomb, chain step ≥3, top out), and set scroll factor 0 on touch buttons, rival label and end message; verify with e2e that boards move, the HUD and touch buttons don't, a rival chain doesn't shake, and boards end exactly in place
- [x] 5.3 Read `prefers-reduced-motion` at match start and on change, and turn off shake, popup rise and chain punch when it's set; verify with an e2e run using `reducedMotion: 'reduce'` and a Bomb
- [x] 5.4 Add `PopupModel` and its text pool (player splats only, "+" with score format, size tiers, rise and fade in ticks, max 4, oldest gives way, hidden under Pause, cleared on restart); verify with unit tests for the model and an e2e check of "+points" after a debug-board splat
- [x] 5.5 Give `ChainModel`/`ChainView` the punch and `FLOW.chainSteps` size and color steps; verify with unit tests (step 5 larger and different color than step 2, punch decays in ticks) and the HUD layout test with the largest size in every layout

## 6. Leftovers and colorblind check

- [x] 6.1 Snap every Silkscreen text size to a multiple of 8 (layout config, inline scene styles moved into layout or FLOW), checking each rounding with the layout fit tests; add the unit test over layout text sizes and the e2e check over every scene's Silkscreen texts in landscape and portrait; verify both pass
- [x] 6.2 Change the REACHED value to `L{lap} {name}`; verify with an updated `result.js` unit test (`L2 BO`) and the result e2e in portrait
- [x] 6.3 Add a prepared debug board with all five colors, their stains and gunk, and update `e2e/debug.spec.js` for it; verify the debug e2e passes
- [x] 6.4 Add `e2e/colorblind.spec.js` (skipped unless `COLORBLIND=1`), the `npm run colorblind` script, the SVG matrices and the ΔE table in Node; verify a run saves 10 screenshots to `test-results/colorblind/` and prints five closest-pair lines, and that a normal `npm run e2e` skips it
- [x] 6.5 Gilbert reviews the 10 colorblind screenshots; record pass or fail on SA-15, and file an art ticket for david for any failure

## 7. Checks and manual verification

- [x] 7.1 Run `openspec validate juice-balance-pass --strict`, `npm run check`, `npm run build` and `npm run e2e` (in the background, `--workers=4`, nothing else heavy running); verify all pass
- [x] 7.2 Manual check, desktop: `npm run dev`, play a Ladder run. Check that ROOKIE plays noticeably weaker between bouts, "INSPIRED!" with its sound and label pulse marks each bout, a 3+ chain shakes the boards but not the HUD, popups rise from splats, the chain callout punches and grows to 5, gunk landing and a Bomb shake, and REACHED names the rival. Then turn on reduced motion in the OS and check that nothing shakes
- [x] 7.3 Playtest round: Gilbert and at least one other tester play Ladder runs on 0.2.4-dev. Record on SA-15 who beat ROOKIE, how far each run got, and how matches felt in length. If needed, move the target bands or mood ranges and rerun 3.3–3.5
- [x] 7.4 Phone check: `npm run dev -- --host` on 5174 through the Windows portproxy. On Android, in portrait and landscape, play a lap 2 match against ACE with the FPS readout (U) on during big chains, shakes and popups. Pass if it stays smooth (about 55+ FPS) and the callout and popups fit
- [ ] 7.5 Arcade: with Gilbert's OK, add `splat-attack`'s `scores` block with `ladder-r2` and `endless-r2` modes (and the confirmed limits) to `~/Arcade/config/games.php`, and after the 0.2.4 release set its download URL and sha256, then deploy; verify a framed run posts to Arcade

## 8. Version

- [x] 8.1 Bump `package.json` to 0.2.4 and add the dated CHANGELOG.md section naming SA-15 (moods and inspiration, novice checks, rulesVersion 2 and new Arcade modes, shake, popups, chain callout, reduced motion, font sizes, REACHED name, colorblind check); verify `npm run release:check` passes
