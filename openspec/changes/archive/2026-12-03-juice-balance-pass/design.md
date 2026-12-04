# Design: Juice & balance pass

## Context

See proposal.md for why. The current state this design works from:

- **Rivals** (`src/ai/rival.js`, `persona.js`, `src/config/rivals.js`) plan each pair with `pairProfile(profile, persona, plan, reading)`. The drop delay is fixed once in `createRival` (profile + persona patience, lap pace). Profiles today are tuned for bot-vs-bot strength: a quick sim on 2026-12-03 passes every neighbor check (rival1 65% over sparring up to rival5 75% over rival4), but human testers lose to ROOKIE.
- **Match length today** (quick sim, bot vs bot): 4:21, 4:01 and 3:45 average for the three lowest pairings, about 2:00–2:30 for the top two. Overtime starts at 3:00 (`RULES.overtime.startTick` 10800).
- **Effects** (`FxModel`/`FxView`) are pure, counted in ticks, and read engine events only. `ChainModel`/`ChainView` show `CHAIN ×n` in plain 28 px text.
- **MatchScene** draws the boards, effects, chain readout, touch buttons and rival label. The HUD is in UIScene.
- **Replays** record each side's inputs (format 3), so playback never runs the bots.
- **Text sizes** are a mix (11, 14, 15, 16, 18, 21, 28, 36, 40, 48…), with 21 used across portrait.
- `RULES_VERSION` is 1. Arcade's `config/games.php` still lists `splat-attack` at 0.1.10 with no `scores` block, because SA-32's Arcade step (5.2) hasn't been done.

## Goals / Non-Goals

**Goals:**
- Rivals a first-time player can beat at ROOKIE, with a clear climb to ACE, without losing their styles or their variety.
- One deterministic mood system inside the pure AI, retuned against a stand-in for a person, with playtests having the final say.
- View-only juice that never touches the match, its replay or its score, and respects reduced motion.

**Non-Goals:**
- Making rivals react to the score (rubber-banding). Mood follows a seeded schedule only (see Decision 2).
- Modeling real players accurately. The novice bot is a calibration aid, not a promise.
- Showing the inspiration tell during replay playback (bots don't run there).

## Decisions

### 1. Inspired = today's profile; the slump is an overlay

The profile as tuned today becomes the rival's *inspired* ceiling. A new `mood.slump` block weakens it: `pacePercent` (lengthens action interval and drop delay), `flattenPercent` (moves `pickWeights` toward uniform), `blunderPercent` (that share of pairs plays any move that doesn't top it out, drawn from the mood stream), `lookahead` (cap), and `fireAt` (cap on `fire.at`, not below 1). Blunders were added during tuning: flattening the top four picks and slowing down weren't enough for ROOKIE to lose to the novice, and a random non-losing move is closer to how a person misplays. It applies inside `pairProfile`, before the persona's risk and adaptation, so styles and plan overlays work the same in both moods. The drop delay and action interval are worked out per pair instead of once in `createRival`, because they now depend on the mood.

*Alternative:* two full profiles per rival. Rejected: it doubles the tuning surface, and the two copies would drift apart.

### 2. Bouts on a seeded pair schedule

`mood.gap: [min, max]` and `mood.bout: [min, max]` in pairs, plus `mood.lapGapPercent`. The schedule is counted in pairs the rival spawns. The match starts in a slump, a gap is drawn, then a bout length, and so on. Draws come from a **separate mood stream** derived from the bot seed (a fixed mix of it), so retuning moods doesn't shuffle personas or move picks, and vice versa. A `plain` rival (variety off) still has moods. Only persona variety is off. So the variety run's baseline matches the game's mood behavior, and its strength-band check still compares like with like.

*Alternative:* trigger bouts from game state (rival falling behind, player's big chain). Rejected for now: it's rubber-banding, it makes stalling or holding back a strategy, and it's harder to test. The existing adaptation already reacts to the player.

### 3. The view learns the mood from the bot, not from engine events

The engine is shared with Endless and replays, and moods are AI state, not rules. The bot exposes `inspired` (true/false). MatchScene compares it every tick and starts the tell when it turns true. The audio module gets a `rival-inspired` cue from the same place. Playback doesn't run bots, so the tell doesn't show there (accepted, see Non-Goals).

### 4. Novice bot for human-facing checks

`src/ai/novice.js` builds on the sparring bot's shape: it plans the falling pair only, with a greedy evaluation, and fires the meter like sparring. It acts slower (`actEvery`, `dropDelay` in `src/config/sim.js`), and on `mistakePercent` of pairs it plays a seeded random legal placement. Its settings and the novice target bands live in `SIM.novice` in `scripts/simConfig.js`, beside the other sim settings: tooling, not rules, so playtests can move the bands. The novice always takes the player's board, and the rival plays lap 1 with variety and moods on.

Tuning order: `rival1` slump until the novice lands in its band, then up the ladder. Then check the neighbor, variety and farming checks. Last, tune overtime if novice medians fall outside the length band.

**Resolved with Gilbert (2026-12-03), once tuning hit the conflict:** a beatable ROOKIE beats the sparring rival only about 8% of the time, so the `rival1` vs sparring check is now information only and the novice band replaces it. A beatable ACE beat BUILDER only 52–54%, so the neighbor check is now 55%. Novice matches against BUILDER and ACE end in about 105 s on median, because their bouts finish a first-timer quickly, so the length floor is now 90 s. Overtime didn't need a change: every novice median ends before 3:00.

### 5. Shake by camera scroll, steady items opt out

A pure `ShakeModel` (in ticks) holds an amplitude that new events raise to at least their strength, capped at `VIEW.shake.max`. It decays to 0 over `VIEW.shake.ticks`. Each tick it gives an integer offset from a fixed pattern keyed on the tick (no `Math.random`, so e2e is repeatable). MatchScene applies it as the main camera's scroll. Touch buttons, the rival label and the end message use scroll factor 0, so they stay put and taps still land. The HUD is in UIScene and never moves. Phaser's `camera.shake` was rejected: it runs on wall-clock time, moves everything including scroll-factor-0 items, and doesn't freeze with ticks.

Strengths (config): gunk landed `2 + count/4` px (max 6), Bomb 5, chain step k≥3 `k + 1` px, top out 8. All are game pixels, as integers, to keep pixel art sharp.

### 6. Reduced motion

`matchMedia('(prefers-reduced-motion: reduce)')`, read when a match starts and on change. When it's set, the shake strength is 0, popups don't rise, and the chain callout doesn't punch. e2e covers it with Playwright's `reducedMotion: 'reduce'`.

### 7. Popups and chain callout

`PopupModel` (pure, in ticks, like `FxModel`) turns each player `splat` event into `{text: '+' + formatScore(points), at: group center, size}`, at most `VIEW.popups.max` (4). The oldest gives way. Sizes step by points (16 / 24 / 32 px at configured thresholds). A popup rises 16 px over 45 ticks and fades in the last 15. A small `SpritePool`-style text pool draws them at `fxDepth + 1`, at the player board's scale.

`ChainModel` gains the tick of the last step. `ChainView` scales from `VIEW.chainPunch.scale` (1.5) back to 1 over `VIEW.chainPunch.ticks` (8). `FLOW.chainSteps` maps the step to size and color: 2 → 24 white, 3 → 24 yellow, 4 → 32 orange, 5+ → 32 red. The layout test checks the largest size inside the chain readout area.

### 8. Inspiration tell

`InspireView`: "INSPIRED!" over the rival board's upper third, punching in like the chain callout, shown for `VIEW.inspire.calloutTicks` (75). Its size is 16 px, or 8 px when the rival board's scale makes 16 too wide (portrait). The rival label is tinted the rival's `paintColor` with an alpha pulse (like the meter's) for as long as `inspired` holds. The sound is a new ZzFX preset `rival-inspired` made with the arcade-sfx MCP into `assets-src/sfx/splat-attack.sfx.json` and exported like the other 27, short and rising, distinct from `meter-full` and `big-chain`.

### 9. Font sizes

Every Silkscreen size in `src/config/layout.js` and the inline scene styles moves into layout or `FLOW` and snaps to 8, 16, 24, 32, 40, 48, 56 or 72. Portrait's 21 → 24 where it fits, else 16. A unit test walks layout text entries (a short list of non-text `size` keys is excluded: the ladder windows and the logo image). An e2e test checks every Silkscreen `Text` in each scene, in landscape and portrait. Layout fit tests decide each rounding.

**Resolved with Gilbert (2026-12-03):** the touch landscape result rows stay at 21 px, the one exception. At 24 the breakdown and stats columns need about 720 px, wider than the panel, and 16 is about 9 CSS px on the smallest phone. To fit 24 px elsewhere, the touch landscape player side (board, next boxes, score panel) moves 16 px toward the buttons so the readout column is 168 px, the portrait HUD widens to the free top-left corner, and the portrait gunk strip gives the rival label 16 px (it still holds six icons).

### 10. REACHED row

`FLOW.result.reachedValue` becomes `L{lap} {name}`, using the rival's `name` (`L2 BO`). It's the same width class as the short rival label, which already fits portrait.

### 11. Colorblind check

`npm run colorblind` sets `COLORBLIND=1` and runs `e2e/colorblind.spec.js`, which other runs skip. It loads a new prepared debug board with all five colors, their stains and gunk, then for each orientation screenshots the canvas plain and under an SVG `feColorMatrix` filter applied to the canvas in the test page only. Matrices: Machado et al. 2009 at full severity for protanopia, deuteranopia and tritanopia, plus Rec. 709 luminance for grayscale. Screenshots go to `test-results/colorblind/` (gitignored). The ΔE table is computed in Node from `VIEW.paintColors` through the same matrices, CIE76 in Lab, information only. The new debug board means updating `e2e/debug.spec.js` (it loads every board once).

### 12. rulesVersion 2 and Arcade

`RULES_VERSION` 2. Delete `tests/core/replays/*.json` and `tests/core/runs/ladder.json`, then run `npm run replays`. Arcade's score modes become `ladder-r2` and `endless-r2`. Arcade's `splat-attack` entry has no `scores` block yet, so the SA-32 Arcade update (download URL, sha256, `scores`) is done once, for 0.2.4, with the `-r2` modes.

## Risks / Trade-offs

- [The novice isn't a person] → Bands are config. Gilbert and the testers play Ladder runs before archive, and their results move the bands, recorded on SA-15.
- [Slumps squeeze rivals together, so neighbor checks fail] → Each rival's slump is tuned separately, and higher rivals get more frequent bouts. The check is 55% (Gilbert's call).
- [Weaker rivals make stalling pay] → The farming check still runs in `npm test` and `--farming`. Overtime tuning is the lever.
- [Matches get longer against weaker rivals] → The length check covers novice medians (90–240 s). Overtime is tuned last if needed.
- [Sim time grows] → CI adds only `--novice --quick` (100 matches, order check). The full novice run is a local step in tasks.
- [Bouts feel random or unfair] → They're announced with sight and sound, last a few pairs, and the player can see them coming in the label. Playtest feedback can change gap and bout ranges without code changes.
- [Shake makes touch harder] → Touch buttons use scroll factor 0, and shake is short and capped.
- [Colorblind result needs art] → Out of scope here. File an art ticket for david.

## Migration Plan

1. Arcade first: add `splat-attack`'s `scores` block with the `-r2` modes, plus the 0.2.4 download URL and sha256 once the release exists, then deploy with Gilbert's OK. Until Arcade has the `-r2` modes, framed runs are refused, and the game handles that already (arcade-scores "Never break the game").
2. Release 0.2.4 through the usual finish order. Earlier bests stay under rulesVersion 1 and aren't shown for r2.
3. Rollback: revert the release tag in Arcade's catalog to 0.2.3 and its r1 modes.

## Open Questions

- The exact target bands may move after playtests. They're config, so this changes no spec or task.
