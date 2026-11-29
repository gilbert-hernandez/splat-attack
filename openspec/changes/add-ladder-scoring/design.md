# Design

## Context

- **Matches.** `MatchScene.begin(seed)` makes one match from a random 32-bit seed. A versus match passes that seed to `createRival` as the bot seed.
  - `MatchRunner` records a format 1 (solo) or format 3 (versus) replay. Format 3 packs both sides' inputs.
  - `MatchStats` follows events for the longest chain and gunk sent.
  - `src/match/ladder.js` holds the climb: a win moves up, a loss repeats the rival.
  - `ResultScene` gets `{mode, rival, stats}` and starts the next match.
- **Score.** `state.score` is splat points only: size, colors, chain and stain matches, from `RULES.scoring`. Attacks make `attack` events but pay no points.
- **Pressure.** The level ramp counts pairs (`levelAt(pairs)`), so a careful player never speeds up much, and nothing else rises over a match.
- **Stored replays.** Four files in `tests/core/replays/` hold an expected score, a final hash and checkpoint hashes. `npm run replays` rewrites them without any check. They only use the sparring bot, so a change to `src/ai/` doesn't trip them.
- **Purity.** `src/core/`, `src/ai/`, `src/config/rules.js` and `src/config/rivals.js` are pure: no clock, no `Math.random`, no floats, no Phaser. ESLint enforces this, and `tests/core/purity.test.js` checks the lint.

## Goals / Non-Goals

**Goals:**
- **One pure run engine.** The browser and `npm run verify` share it, so the browser's score and Node's recomputed score come from the same code.
- **Small records.** A record carries only what a player controls. Everything else is recomputed.
- **No silent drift.** Forgetting `rulesVersion` should be hard: a test fails instead.

**Non-Goals:**
- Making records tamper-proof. Inputs can still be crafted by a bot; that is the leaderboard's problem.
- Saving a run in progress across reloads.

## Decisions

### 1. A pure run module, `src/run/`
**Where it lives.** `src/run/run.js` holds the run state machine:
- `createRun(mode, seed)`
- `nextMatch(run)` gives `{seed, lap, rivalNumber}` (Ladder) or `{seed}` (Endless)
- `finishMatch(run, match, inputs)` adds points and the bonus, records the match, and either continues or ends the run
- `quitRun(run)`
- `runRecord(run, gameVersion)`

`src/run/verify.js` replays a record with the same functions.

**Why not `src/core/` or `src/match/`.** `src/core/` can't import `src/ai/`, and verifying needs the rivals. `src/match/` mixes in browser-only code (the clock, input). So `src/run/` gets the pure lint rules and may import `src/core/` and `src/ai/`.

**Considered:** putting verification in `scripts/`. It would duplicate the scoring the browser uses, which is exactly the drift verification exists to catch.

### 2. Match seeds derive from the run seed
`deriveSeed(runSeed, index)` goes in `src/core/rng.js`. It is an integer mix (e.g. a few rounds of the existing xorshift/imul over `runSeed ^ index * constant`) that returns an unsigned 32-bit seed. The match seed is also the bot seed, as the **Reproducible rivals** requirement already says, so nothing changes in `src/ai/`.

**Considered:** storing each match's seed in the record. It is redundant, and it lets a record pick favorable seeds per match. One run seed fixes the run.

### 3. Records store player inputs only; verify re-runs the rivals
A record match holds `inputs` (the same `[mask, ticks]` runs, 7 bits). Verify rebuilds the versus match with `createVersus(seed, {lap})` and `createRival(id, seed, {lap})`, and asks the rival for its input each tick, as `MatchRunner` does.

**Why not the stored format 3 replay?** If the record stored the rival's inputs too, an edited record could make the rival play badly. Recomputing them closes that hole.

**Cost.** Verifying runs the planner for every rival tick. That is the same work the browser did, so a long run takes seconds in Node. It is acceptable for a CLI and for one stored run in the tests.

**The browser side.** `MatchRunner` keeps recording the player's half separately (`playerInputs`), next to its existing replay. Debug-key edits already null the replay through `dropReplay()`, and that also marks the run unrecordable.

**Record shape:**
```json
{
  "format": "splat-attack-run",
  "recordVersion": 1,
  "gameVersion": "0.1.11",
  "rulesVersion": 1,
  "mode": "ladder",
  "seed": 123456789,
  "end": "loss",
  "score": 48210,
  "matches": [
    {"rival": 1, "lap": 1, "outcome": "win", "points": 9120, "gunkPoints": 360,
     "bonus": {"speed": 2400, "clean": 1400}, "ticks": 7311, "inputs": [[0, 12], [2, 3]]}
  ],
  "stats": {"matches": 3, "laps": 1, "longestChain": 4, "gunkSent": 31, "ticks": 24012}
}
```
Verify trusts none of the claimed numbers. It recomputes them and reports the first one that differs.

**Ending a run.** `end` is `loss`, `draw`, `topout` (Endless) or `quit`.
- On `quit` the unfinished match isn't stored, so every stored match must have run to its end. Verify checks that a match's inputs end when the match does, with no inputs left over and no match unfinished.
- In Endless there is exactly one match.

### 4. Laps change the starting level and the rival's pace only
- **Engine.** `createState(seed, side, {startLevel})` stores `startLevel`. `levelAt` adds it, so fall speed rises from the first pair, and the pairs-per-level ramp continues from there.
- **Rival.** `createRival(id, seed, {lap})` scales `pace.actEvery` and `pace.dropDelay` by `100 − lapPacePercent × (lap − 1)`, floored at `RULES.ladder.minActEvery` and `minDropDelay`.
- **Tunables.** All of them go in `RULES.ladder`: `levelsPerLap`, `lapPacePercent`, the floors and `bonusLapPercent`.

**Considered:** a deeper lookahead or bigger budgets per lap. Those would change a rival's style and work budget, and the work budget is the per-tick guarantee checked on Gilbert's phone. Speed alone keeps styles and budgets intact.

### 5. Overtime and gunk points live in `versus.js`
`stepVersus` already moves gunk between boards. It also:
- **Overtime.** From `RULES.overtime.startTick` on, every `everyTicks` it adds `min(max, first + step × k)` to both boards' `pending`. Here k counts the intervals so far.
- **Gunk points.** It adds `RULES.bonus.gunkPoints × gunk` to the attacking board's score for each `attack` event. This counts all the gunk made, cancelled gunk included, so defending pays too. It goes on the board's `score`, so the HUD shows it live.

Solo `step()` does neither, so Endless is unchanged except for the state shape (`startLevel`).

**Considered:** paying gunk points in `engine.js` attack(). That would pay in Endless for gunk that goes nowhere.

### 6. The win bonus is computed once, by the run
New `src/core/bonus.js`, `winBonus(board, ticks, lap)`, returns `{speed, clean}`:
- **speed:** `max(0, speedPoints − speedDecay × floor(ticks / 60))`. The tunables are checked so the speed bonus is 0 by `overtime.startTick`, by a config test.
- **clean:** `cleanPoints × empty visible cells`.
- **Lap multiplier:** both are multiplied by `(100 + bonusLapPercent × (lap − 1)) / 100`, rounded down.

`finishMatch` adds it to the run score on a win. It isn't added to the board's `score`, so match replays and their hashes stay pure board results.

### 7. `rulesVersion` and the guard
- **Where it lives.** `export const RULES_VERSION = 1` goes in `src/config/rules.js`, the file that already says "anything here affects results".
- **Stored files.** Each stored replay file gains `"rulesVersion"` next to `"expected"`. A new `tests/core/runs/ladder.json` holds a recorded run: a scripted unpaced sparring player against `rival1`, then `rival2`, with at least one win and a loss.
- **The test.** `tests/core/replay.test.js` and a new `tests/run/stored.test.js` compare results as today. On a mismatch, the message depends on whether the file's `rulesVersion` equals `RULES_VERSION`. If it does: "results changed: bump RULES_VERSION in src/config/rules.js, then run npm run replays". If not: "RULES_VERSION changed: run npm run replays".
- **The script.** `scripts/replays.js` computes the new results first. If any differ and their file's `rulesVersion` equals `RULES_VERSION`, it writes nothing and exits 1. `--generate` (remake inputs) follows the same rule.
- **Why the run record matters.** It runs the CPU rivals, so a change to `src/ai/` now trips the guard too. Today it wouldn't.

**Considered:** hashing `RULES` and `RIVALS` and auto-failing when the hash changes. That misses code changes, and those are what the replay hashes catch. Hashing every config edit would also force bumps for comment-only edits.

### 8. Bests and the last record in `src/match/bests.js`
- **Keys:**
  - `splat-attack:best:<mode>:r<rulesVersion>` holds `{score, matches, laps}`.
  - `splat-attack:last-run` holds the record JSON.
- **Safety.** Every access sits in try/catch, and a parse failure counts as no best.
- **Where it's called.** `ResultScene` calls it when a run ends. Bests only count runs whose replay wasn't dropped.
- **Dev builds.** `KeyJ` on the result screen (free: `R` already forces the end) downloads `splat-attack-run-<seed>.json` through a Blob link. `window.__GAME__.run` and `window.__GAME__.lastRun` expose the run and the last record.

### 9. Scene flow carries a run object
- **ModeSelect** starts `Match` with `{mode, run: createRun(mode, randomSeed())}`. The random seed comes from the browser and stays outside `src/run/`.
- **Match** asks `nextMatch(run)` for its seed, lap and rival. When the match ends, it calls `finishMatch` and hands the run to `Result`.
- **Result** shows the breakdown. Play again either continues the same run object (after a win) or makes a new run. Title drops it.
- **Quitting from Pause** calls `quitRun` and saves the record and best, so quitting can't dodge a run being recorded.
- `ladder.js` keeps `rivalLabel` (it gains the lap) and loses `nextRival`, which moves into the run.

### 10. The farming check reuses the sim
- **The bots.** Both bots are a CPU rival profile playing the player's side: `rival3` (PAINTER), plain, because it builds chains. The finisher plays normally. The staller is the same bot, with the harness discarding everything it sends, so the rival never faces pressure and the staller can bank chains until overtime buries it.
- **What's measured.** The staller is measured over one match against `rival1`. The finisher is measured over its first two Ladder matches (rival1, then rival2 if it won), scored by the real run engine.
- **Where it runs.** `npm run sim -- --farming` uses 40 seeds and the worker pool. `tests/run/farming.test.js` uses 6 seeds and a tick cap, so `npm test` stays fast.

**Considered:** a staller that just plays slowly. Overtime makes slow play obviously bad. Withholding attacks is the actual farming strategy: keep the weak rival alive and chain forever.

## Risks / Trade-offs

- **Tunables could push matches past 2–4 minutes, or make lap 2+ unwinnable.** → They are set during apply against `npm run sim` and the farming run.
  - **Starting values:** overtime at 2:30, adding 2 gunk every 10 s and growing to 12.
  - **What happened:** those ended matches at about 3:20, but `rival1` fell to 29% against sparring, because it was slower than sparring and never Rinsed.
  - **Chosen with Gilbert:** overtime from 3:00, every 15 s, 1 gunk growing to 6. ROOKIE moves to the sparring pace (6/30) and Rinses once 6 gunk is pending (rinseBias 0).
  - **Result:** every rival check and the `rival1` variety checks pass. ROOKIE wins 67% against sparring, and `rival2` beats it 79%.
  - **Trade-off:** in the bottom pairings, matches now run about 4:20, above the plan's 2–4 minutes. The upper pairings run under 2 minutes.
- **Every stored replay hash changes once** (the `startLevel` field, and the score now including gunk points in versus). → That is the bump to `rulesVersion` 1, and `npm run replays` is rerun once, deliberately.
- **Verifying a long run is slow** (the planner runs every rival tick). → Only one short stored run is in `npm test`. `npm run verify` prints progress per match.
- **Points per minute rise late in any match**, because levels count pairs and play speeds up. So "earns less per minute in overtime than before" turned out to measure the speed ramp, not stalling. With Gilbert's OK, it was replaced by two checks: the staller earns less per minute than the finisher, and overtime ends every stall before the sim's cutoff.
- **Withholding attacks may not be the strongest farming strategy.** → The test is a floor, not a proof. If play shows another exploit, a later ticket adds a bot for it and bumps `rulesVersion`.
- **localStorage can be cleared or blocked** (private mode). → Bests are a convenience. The run record exists on the result regardless.
- **The existing Ladder e2e tests assume a loss repeats the rival.** → They are updated in the e2e task. `e2e/debug.spec.js` and the landscape fixture may need refreshing if the result text grows.

## Migration Plan

- No user data exists yet, so there is nothing to migrate.
- Old format 3 replays stay playable as match replays. Run records are new.
- Rollback is a revert of the branch.
