# Proposal

## Why

Vikunja: **SA-12**. Target version: **0.1.11** (the ticket says 0.1.10, but SA-31 took that number, so the rest of M2 shifts up by one; SA-13 stays the minor bump to 0.2.0).

Score is the point of Splat Attack, but today a Ladder "run" isn't really one. Every match scores from zero, a loss just replays the same rival, and nothing adds up across matches. Nothing stops a player from farming points: they can keep an easy rival alive and build chains forever, because pressure never rises past the level ramp and winning pays nothing. Plus, no score can be checked. The game never records a whole run, the rules carry no version, and the stored replays only cover the sparring bot. This ticket makes Ladder the scored run the plan describes. It also builds the pieces a later sitewide leaderboard needs: a run record, a Node verifier and a `rulesVersion`. And it keeps personal bests in the browser.

## What Changes

- **Ladder runs.** Choosing Ladder starts a run with one run seed. Five rivals make a **lap**. Winning moves to the next rival; beating `rival5` starts the next lap at `rival1`. The first loss ends the run and its score stands. A draw also ends it, because there are no continues. Each match's seed comes from the run seed and the match number, so the whole run replays from one seed.
- **Each lap is harder.** In lap *n*, both boards start *(n − 1) × lapLevels* levels higher (faster falls), and the rival's drop delay and action interval shrink by a set percent per lap, never below a floor. These rival profile values only change by lap, so the strength order from SA-10 and SA-11 stays the same within a lap.
- **Run score.** The run score is the sum of the player's match scores plus each win's bonus. Ladder also pays a few points for every gunk the player's attacks make, so pressing the rival pays. Endless doesn't pay this, because its attacks go nowhere. Ladder and Endless scores are never mixed.
- **Win bonus.** A win adds a **speed bonus**, which shrinks every second the match lasts and reaches 0 when overtime starts, plus a **clean bonus** for each empty visible cell on the player's board. Later laps multiply both.
- **No farming.**
  - **Overtime.** From 3:00 on, gunk lands on both boards every 15 seconds, and the amount grows the longer the match lasts.
  - **Shrinking bonus.** The win bonus shrinks over the match, as above.
  - Together these mean stalling against an easy rival costs more than winning and moving on.
  - **Farming test.** A **stalling bot** never sends gunk; it banks points and lets the rival live. It must score worse, and earn fewer points per minute, than a **finishing bot** that plays to win, and overtime must end every stalled match. The check runs in a Vitest test and in `npm run sim -- --farming`.
- **ROOKIE keeps up with overtime** (decided during apply). Overtime gunk comes on a clock, and `rival1` was slower than the sparring baseline and never Rinsed, so it fell to 29% against sparring. It now plays at the sparring pace (an action every 6 ticks, a drop delay of 30) and Rinses once 6 gunk is pending. It is still the weakest rival: 67% against sparring, and it loses 79% of the time to `rival2`.
- **Run records.** Every finished run, Ladder or Endless, makes a JSON record. It holds the format, game version, `rulesVersion`, mode, run seed, the player's inputs for each match, the score, a per-match breakdown and stats. Only the player's inputs are stored. The rival's inputs are recomputed from the seed, so editing a record can't make a rival play badly. If the player quits to the title mid-run, the run ends there: unfinished matches add nothing and the finished ones stand.
- **`npm run verify -- run.json`.** It replays a record in Node, re-running the rivals. Then it recomputes every match score and bonus, checks every outcome (each match before the last is a win, and Ladder's last match is a loss, a draw or a quit), and compares the total with the claimed score. It prints the breakdown and exits non-zero on any mismatch, or if the record's `rulesVersion` isn't the one this build has.
- **`rulesVersion`.** A new integer in `src/config/rules.js`, starting at **1**. The stored replays and a new stored Ladder run record keep the `rulesVersion` they were made with. If a change alters their results but leaves `rulesVersion` alone, `npm test` fails and says to bump it. After that bump, `npm run replays` rewrites their expected values. It refuses to rewrite changed results while `rulesVersion` is unchanged.
- **Personal bests.** The browser keeps the best run score per mode and `rulesVersion`, in `localStorage` only. If storage fails, the result still shows; it just can't save. The result screen shows the run score and the best, with NEW BEST when the run beats it. The last run record is kept too. Dev builds can download it with a debug key and read it through `window.__GAME__`.
- **Result and flow.**
  - **After a Ladder win:** the result shows the match score, its speed, clean and gunk points, and the run total so far. Playing again goes to the next rival.
  - **When a Ladder run ends:** the result shows RUN OVER, the lap and rival reached, the run total and the best. Playing again starts a new run at lap 1, `rival1`.
  - **Rival label:** the match's rival label adds the lap.
  - **Later work:** SA-13 restyles this screen and the HUD. This ticket shows plain text in the existing layout.

## Non-goals

- No leaderboard, no accounts, no names and no network calls. Records and bests stay on the device.
- No protection against a determined cheater beyond replay checks: the hash finds mistakes, and a record is signed by nobody. Server-side verification comes with the leaderboard.
- No HUD redesign, mode-select changes or styled result breakdown (SA-13). No art or sound.
- No rebalancing of the five rivals within a lap beyond ROOKIE's pace and Rinse. The Builder-vs-Painter margin stays as SA-11 left it.
- No continues, no lap select and no saving a run in progress across page reloads.

## Capabilities

### New Capabilities
- `ladder-run`: laps, run end on the first loss or draw, harder laps, run score, gunk points, win bonus, overtime pressure, the run's seeds and the Ladder result flow.
- `run-records`: the run record format, `npm run verify`, `rulesVersion` and its guard, the stored run record, and personal bests in the browser.

### Modified Capabilities
- `cpu-rivals`: **Ladder rival climb** is removed and moves to `ladder-run`'s **Run of matches** (a loss or draw now ends the run instead of repeating the rival). **Rival pace** gains the per-lap speed-up.
- `replays`: **Stored replays** record their `rulesVersion`; changed results fail unless it was bumped, and `npm run replays` won't rewrite them otherwise.
- `endless-mode`: **Result** and **Play again** show the run score and personal best, and Ladder's play again follows the run instead of the climb.
- `rival-sim`: adds the **Farming run** (`npm run sim -- --farming`) and its pass check.

## Impact

- **Engine (`src/core/`):**
  - `engine.js`: the state gains a starting level.
  - `level.js`: counts from the starting level.
  - `versus.js`: overtime gunk and Ladder gunk points.
  - `rng.js`: derives a match seed from a run seed.
  - New `bonus.js`: the win bonus.
  - Every stored replay hash changes once, at `rulesVersion` 1.
- **Config:**
  - `src/config/rules.js`: `RULES_VERSION`, plus `ladder`, `bonus` and `overtime` tunables.
  - `src/config/rivals.js`: unchanged. The lap speed-up is applied on top of each profile.
- **New pure module `src/run/`:** the run state machine, the record format and the verifier. It may import `src/core/` and `src/ai/`, and gets the same purity lint.
- **AI (`src/ai/rival.js`):** `createRival` takes the lap.
- **Match code:**
  - `src/match/ladder.js`: becomes run-aware.
  - `src/match/stats.js` and `src/match/runner.js`: feed the run.
  - New `src/match/bests.js`: `localStorage`, wrapped so failures are ignored.
- **Scenes and debug:**
  - `MatchScene`, `ResultScene`, `ModeSelectScene`.
  - A debug key to download the last run record.
  - `window.__GAME__` exposes the run.
- **Scripts:**
  - New `scripts/verify.js` and `npm run verify`.
  - `scripts/replays.js` gains the `rulesVersion` guard and writes the stored run record.
  - `scripts/sim*.js` gain `--farming`.
- **Tests:** new run, bonus, overtime, verify, bests and farming tests. Ladder e2e covers the run flow and the result text. `tests/core/replays/` is regenerated once.
- **Docs:** `CHANGELOG.md` and `package.json` 0.1.11. PLAN.md's version table already ends M2 at 0.1.11, so it needs no change.
