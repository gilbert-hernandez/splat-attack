# Proposal

## Why

Vikunja: SA-32. Target version: **0.2.2** (the next patch; SA-15 and SA-16 shift to 0.2.3 and 0.2.4, and SA-17 still makes 0.3.0).

Splat Attack already keeps a personal best per mode and `rulesVersion`, and records every run so Node can verify it, but those bests live under its own keys (`splat-attack:best:<mode>:r<rules>`), where Arcade can't see them. Arcade now lists Splat Attack (0.1.10, no `scores` block yet), and Gun Hands, Saddle Shot and Iron Swarm have adopted **Arcade Scores v1** (ARC-11, `~/Arcade/docs/high-scores.md`; the page bridge is ARC-14). This change moves Splat Attack's bests onto that contract, so each finished run reaches the Arcade game page and its leaderboards. The game itself stays server-free.

## What Changes

- New `src/match/arcadeScores.js`: Arcade's reference client (`resources/js/scores/client/arcade-scores.js`), copied **unchanged**. Its header already names the source repo and protocol v1. It goes in `.prettierignore`.
- `src/match/bests.js` reads and writes bests through the client under `arcade.scores.v1.splat-attack`. Its exports keep their names (`loadBest`, `storeRun`, `loadLastRun`), so the scenes barely change.
- **Modes carry the rules version**: `ladder-r<rulesVersion>` and `endless-r<rulesVersion>` (today `ladder-r1`, `endless-r1`). The contract says a scoring change starts a new mode name, and Saddle Shot does the same (`tournament-r6`). So bests still compare only within one `rulesVersion`, and a later `rulesVersion` bump means new boards in the Arcade catalog.
- **One-time migration**: each old `splat-attack:best:<mode>:r<n>` key becomes `best['<mode>-r<n>']` in the Arcade key, unless that mode already has a best there. The old keys stay. Migrated bests aren't sent to Arcade: they have no run behind them (no time, no stats).
- Each recordable run is recorded once when it ends (loss, draw, top-out or quit, from every path that saves a run today), with `score`, `timeMs` (ticks played × 1000 / 60, so a replay can recompute it), the game version and number-only `stats`: `matches`, `laps`, `longestChain`, `gunkSent`, `ticks`, `seed`, `rulesVersion`. Framed by Arcade, the client posts it to the parent page; standalone, it's only stored (and queued in `pending`).
  - **Differs from the ticket:** the full run record does **not** go in `stats`. Arcade's server accepts at most 20 numeric stats, so it would reject every run. The record stays local in `splat-attack:last-run`, as now; server-side verification is a later ARC ticket.
- Edited or debug runs (no record) are still neither saved nor recorded.
- NEW BEST on the result comes from the client's `isNew`, so it shows only when the new best was saved (unchanged behavior).
- `npm run sim -- --scores`: a bot plays Ladder and Endless runs on fixed seeds and prints the highest score and points per second per mode, to set the catalog limits.
- Arcade (`~/Arcade/config/games.php`), after the v0.2.2 release: point `splat-attack` at 0.2.2 and add a `scores` block (`modes: ['ladder-r1', 'endless-r1']`, label `Score`, `max_score` and `max_per_second` from the measured runs plus headroom), then deploy.

## Capabilities

### New Capabilities

- `arcade-scores`: how a finished run is recorded under Arcade Scores v1 (the copied client, slug and modes, entry contents, once per run, posting when framed, skipping edited runs, the one-time migration of the old keys, never breaking the game).

### Modified Capabilities

- `run-records`: "Personal bests" are kept in the Arcade key, per mode and `rulesVersion`, and old bests carry over.

## Non-goals

- No network code, server URL or player name in the game. Arcade's page owns those (ARC-14).
- No in-game leaderboard; boards live on the Arcade page.
- No server-side replay verification and no run record in the posted entry.
- No scoring, rules, rival or balance changes; `rulesVersion` stays 1.
- No "reset best" option; the old keys are left in place, not deleted.
- No new places that show the best: the mode select, HUD and result keep showing it as they do now.

## Impact

- Code: new `src/match/arcadeScores.js`; `src/match/bests.js` rewritten over the client; `src/config/` gains the slug and mode names; `src/scenes/PreloadScene.js` runs the migration; `scripts/sim.js` plus a small `scripts/simScores.js`; `.prettierignore`.
- Tests: `tests/match/bests.test.js` rewritten (Map-backed storage, stub target, migration); `e2e/run.spec.js` uses the new key; new `e2e/arcade.spec.js` for the migration, mode select / result best and the framed post.
- Docs: README (saved data), CHANGELOG 0.2.2; the `run-records` spec.
- Arcade repo: `config/games.php` entry for `splat-attack`, then a deploy.
- Art: none.
