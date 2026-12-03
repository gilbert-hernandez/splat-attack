# Design

## Context

Today (`src/match/bests.js`):

- `bestKey(mode, rulesVersion)` → `splat-attack:best:<mode>:r<rules>` holding `{ score, matches, laps }`; `LAST_RUN_KEY` = `splat-attack:last-run`. Every access is guarded.
- `loadBest(mode)` is read by `ModeSelectScene` (each mode's best line) and `UIScene` (HUD best, read once per match). Only `.score` is used.
- `storeRun(run, gameVersion)` builds the record with `runRecord` (null when a debug tool edited the run), saves the last record and the best, and returns `{ record, best, isNew }`. It's called from three places, one per way a run ends: `MatchScene.saveRun()` (loss, draw, top-out, pause quit), `LadderScene.back()` and `ResultScene.toTitle()` (leaving after a Ladder win). Each path ends the run first (`quitRun`), so a run is stored once.
- The result's NEW BEST row comes from `saved.isNew` (`src/match/result.js`).
- `runStats(run)` gives `{ matches, laps, longestChain, gunkSent, ticks }`; `ticks` sums the finished matches.
- `RULES_VERSION` is 1, so only `:r1` keys exist in the wild.

What the contract fixes (`~/Arcade/docs/high-scores.md`): the key `arcade.scores.v1.<slug>` holds `{ best: { <mode>: { score, at, gameVersion } }, pending: [entry…] }`, written through the client; `score` and `timeMs` are safe integers ≥ 0; the client posts only when framed, to its own origin; copy it unchanged; don't record debug runs. Arcade's server (`StoreScoreRequest`) accepts at most 20 `stats`, all numbers, rejects a `gameVersion` other than the catalog's, and checks `score ≤ max_per_second × (seconds + 5)` and `score ≤ max_score`. Arcade lists `splat-attack` at 0.1.10 with no `scores` block.

## Goals / Non-Goals

**Goals:** one entry per recordable run, from the same three places that save runs today; bests compared only within a `rulesVersion`; old bests kept; the scenes almost untouched; storage trouble never breaking a match.

**Non-Goals:** catching edits made from the console or by e2e helpers (the server's limits cover the rest); server-side replay of the record.

## Decisions

### 1. Client copied unchanged into `src/match/`

`src/match/arcadeScores.js` is a byte-for-byte copy of Arcade's client (checked with `cmp` at apply time, with the Arcade commit noted in the CHANGELOG). It sits next to `bests.js`, the only module that imports it. It goes in `.prettierignore`. The purity lint rules cover only `src/core`, `src/ai`, `src/run` and the rules configs, so its `Math.random()` id fallback needs no exemption. If `tsc` or ESLint flags it, the fix is config for that one file, never an edit.

Rejected: `src/util/` (only `version.js` lives there, and nothing else uses the client).

### 2. Mode names carry `rulesVersion`

`scoreMode(mode, rulesVersion = RULES_VERSION)` → `ladder-r1` / `endless-r1`. The contract says incomparable scores start a new mode name, the `run-records` spec already compares bests only within one `rulesVersion`, and Saddle Shot names its mode `tournament-r6`.

Trade-off: a `rulesVersion` bump starts empty boards and needs the Arcade catalog's `modes` updated in the same release, and the Arcade page shows "ladder-r1" as a board heading. Rejected: plain `ladder` / `endless` with `rulesVersion` in `stats`, because the client's best would then compare across rules and Arcade's boards would mix them.

### 3. `bests.js` becomes a thin wrapper over the client

| Export | Does |
|---|---|
| `SCORES_GAME` | `'splat-attack'` (the catalog slug). |
| `scoreMode(mode, rulesVersion)` | Decision 2. |
| `loadBest(mode, { storage })` | `loadBest(SCORES_GAME, scoreMode(mode), { storage })`: `{ score, at, gameVersion }` or null. Callers only read `.score`, so `ModeSelectScene` and `UIScene` don't change. |
| `saveRun(record, { storage, target, warn })` | Null record → `{ best: null, isNew: false }`, nothing written. Otherwise writes the last record (as now), then `recordScore` with the entry from decision 4, and returns its `{ best, isNew }`. A `TypeError` from the client (a bug) becomes a dev-only `console.warn` and `{ best: loadBest(...), isNew: false }`; it never throws into a scene. |
| `storeRun(run, gameVersion, options)` | Unchanged shape: `{ record, best, isNew }`. |
| `loadLastRun`, `LAST_RUN_KEY` | Unchanged. |
| `migrateBests({ storage, now })` | Decision 5. |
| `legacyBestKey(mode, rulesVersion)` | The old `bestKey`, renamed, used only by the migration and its tests. |

Options objects replace the positional `storage` argument; the three scene call sites pass none, so they don't change. Tests pass a `Map`-backed storage and a stub `target`.

### 4. The entry

Built from the record, so whatever the record says is what Arcade gets:

- `game` `splat-attack`, `mode` `scoreMode(record.mode, record.rulesVersion)`, `score` `record.score`, `gameVersion` `record.gameVersion` (the scenes pass `__APP_VERSION__`).
- `timeMs` `Math.round(record.stats.ticks * 1000 / 60)`: play time in finished matches only, the same matches the score comes from, and recomputable from the record. The ladder screen, pauses and an abandoned match don't count. A quit before any match is finished gives score 0 and `timeMs` 0, which the server accepts (0 ≤ limit × 5 s).
- `stats`: `{ matches, laps, longestChain, gunkSent, ticks, seed, rulesVersion }`, 7 numbers. The seed is an unsigned 32-bit integer, so it's exact as a JSON number.

Rejected: the full record in `stats` (the ticket offered it). The server rejects non-numeric or more than 20 stats, so every run would be refused. The record stays in `splat-attack:last-run`; dev builds can still download it.

### 5. Migration of the old keys

`migrateBests()` runs once per page load from `PreloadScene.create()`, before the title. For each mode (`ladder`, `endless`) and each `r<n>` from 1 to `RULES_VERSION`:

1. Read `legacyBestKey(mode, n)`; skip unless it parses to an object with a safe-integer `score` ≥ 0.
2. Read the Arcade key raw. If reading throws, it isn't JSON, or it isn't a plain object (when present) → stop, write nothing (never overwrite what we couldn't read, as Arcade's page does).
3. If `best['<mode>-r<n>']` already has a valid best → skip. Otherwise set it to `{ score, at: now().toISOString(), gameVersion: 'pre-0.2.2' }`, keeping `pending` and every other field as read, and write it back.

This is the one place the game writes the Arcade key without the client: the client has no "set best" call, and `recordScore` would queue a fake run for the leaderboard. The written shape is exactly what the client's `sanitize` accepts. The old keys are left alone, so a rollback to 0.2.1 still finds its bests. Running it again is a no-op.

Rejected: migrating lazily inside `loadBest` (a read with a side effect, run on every HUD start).

### 6. Measuring limits: `npm run sim -- --scores`

`scripts/simScores.js` plays whole runs with `playRun` (as `simFarming.js` does) and two player bots: the farming finisher (`SIM.farming.player`) and the strongest rival profile (Foreman, rival 5) with variety off, since a strong player sets the per-second ceiling. Each bot plays Ladder (`createRun('ladder', seed)`, matches until a loss) and Endless (`createRun('endless', seed)`) on fixed seeds (default 20 each, `--quick` 4). A match is cut after 20 minutes of play and a Ladder run after 15 matches (three laps), reported as capped. Both bots outlast the cap in Endless, and a quit Endless run scores 0 in the game (its match adds nothing), so a run cut mid-match is reported with the points that match had reached and its ticks: that measures the rate. It prints per mode and bot the highest score, the longest run and the highest points per second (score / (ticks / 60)), and runs on the sim's worker pool. It's information only, no pass/fail, like the sim tick times. The limits put in Arcade are the measured highs with headroom: `max_per_second` ≈ 2× the highest per-second rate, `max_score` a round number well above the best run. Ladder runs can be long (laps repeat until a loss), so `max_score` is generous; the per-second limit does the real work.

## Testing

- **Vitest** `tests/match/bests.test.js` (Map-backed storage, stub target), replacing the old-key cases:
  - `scoreMode` → `ladder-r1`, `endless-r1`; both match the contract's slug pattern; `SCORES_GAME` too.
  - `loadBest`: none → null; after a run → its score; corrupt Arcade key → null; blocked storage → null; Ladder and Endless kept apart.
  - `saveRun`: first run → `isNew`, best saved, one pending entry with mode, score, `gameVersion`, `timeMs` from ticks, and the 7 stats; a tie or lower run → not new, still queued; null record → nothing written, nothing posted; stub target gets `{ type: 'arcade:score', … }` with the pending id; target null → nothing posted; blocked storage → `isNew: false`, no throw; a record with score 1.5 → no throw, `isNew: false`, warning called.
  - `migrateBests`: old 12340 + no Arcade key → best 12340, pending empty; old + higher Arcade best → unchanged; old missing / corrupt / score `abc` → no write; Arcade key `abc` → no write; Arcade key with pending but no best → best added, pending kept; both modes at once; twice → one write.
  - The copy is identical to Arcade's client when `~/Arcade` exists (skipped otherwise, so CI passes).
- **E2E** `e2e/run.spec.js`: the existing best tests switch to seeding the Arcade key (or the old key, where it now tests migration). New `e2e/arcade.spec.js`:
  1. Migration: an init script sets `splat-attack:best:ladder:r1` → mode select shows BEST 12,340, Endless NO BEST YET; the Arcade key holds it with empty `pending`.
  2. A finished Endless run → result NEW BEST, the Arcade key's `endless-r1` best and newest pending entry match `lastRun`; a second run's pending count is 2.
  3. Framed: a same-origin page served by `page.route` (`/__frame.html` with `<iframe src="/">`) collects `message` events; a run in the frame delivers one `arcade:score` whose id matches the newest pending entry.
  4. Debug edit → nothing queued (the existing "Debug keys edited this run" test gains this check).
  5. Blocked storage: the existing test keeps passing, and the page logs no error.

## Risks / Trade-offs

- [Mode names with `-r1` show on Arcade's board headings] → acceptable for now; a catalog display label per mode would be an Arcade change, noted for later.
- [A `rulesVersion` bump without a catalog update means the server refuses every run] → the refusal shows on the Arcade page ("Score not saved"); the release check list in tasks names the catalog step, and the CHANGELOG of any bump must say so.
- [Limits too tight for long Ladder runs] → measured with headroom; Gun Hands needed ARC-17 for this, and a refused run stays visible on the page.
- [Copy drift from Arcade's client] → the `cmp` test when `~/Arcade` is present.
- [Old dev `pending` entries at another version] → localhost and Arcade don't share an origin, and the server rejects version mismatches.

## Migration Plan

1. Merge and release v0.2.2 as usual (archive, merge `--ff-only`, push, CI, `release:check`, tag → `release.yml`).
2. `npm run sim -- --scores`; record the numbers and the chosen limits in SA-32.
3. In `~/Arcade/config/games.php`: `splat-attack` → `version` 0.2.2, the new `download_url` / `sha256`, and `scores` (`modes: ['ladder-r1', 'endless-r1']`, `label: 'Score'`, `max_score`, `max_per_second`) with a comment naming SA-32 and the measurement. Commit and deploy with `deploy/deploy.sh` after Gilbert confirms.
4. Smoke test on prod: a run on the Splat Attack game page reaches its board, and the mode select shows the browser's best.

Rollback: point the catalog back at 0.1.10 and drop the `scores` block. Old builds still read the untouched old keys.
