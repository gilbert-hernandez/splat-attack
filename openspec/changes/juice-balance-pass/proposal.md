# Proposal: Juice & balance pass

## Why

Vikunja: SA-15. Target version: **0.2.4**.

Matches already have bursts, chain flashes and a plain "CHAIN ×n" readout, but nothing on screen reacts to a big chain, a Bomb or a gunk drop, and points show up only in the HUD. The bigger problem is balance: human playtesters can't beat ROOKIE, so they never see the second rival. Every rival plays at full strength from the first pair to the last. Strength has only been measured bot against bot, so nothing checks that a person can climb the Ladder. Gilbert wants rivals that play at an ordinary level most of the time and have bouts of "inspiration" in which they become talented. This is the last polish ticket before the demo (SA-17).

## What Changes

- **Rival inspiration.** Each rival plays most of a match in a *slump*: slower, settling for weaker or random moves, and for shorter chains. Seeded bouts of *inspiration*, a few pairs long, bring back its full strength (today's profile). Higher rivals and later laps are inspired more often and for longer. A bout is announced on screen: an "INSPIRED!" callout over the rival's board, a glow on the rival label, and a new `rival-inspired` sound.
- **Novice bot and human-facing balance.** A new novice bot plays like a first-time player (slow, shallow, makes mistakes) and stands in for a person in the sim. New sim checks set how often the novice beats each rival (falling from ROOKIE to ACE) and require novice matches to last 90 s to 4 minutes on median. Gilbert's and the testers' playtests have the final say on feel. The variety and farming checks still apply. The neighbor check drops from 60% to 55%, and ROOKIE no longer has to beat the sparring rival (that pairing is reported only; the novice band replaces it). Both were Gilbert's calls on 2026-12-03, once tuning showed they can't hold with rivals people can beat. Rival profiles, the inspiration settings and the overtime tunables are retuned until the checks pass.
- **`rulesVersion` 1 → 2**, because rival behavior changes. That starts new Arcade score modes (`ladder-r2`, `endless-r2`), so Arcade's `config/games.php` `scores.modes` for `splat-attack` changes in the same release. Stored replays and the stored run are regenerated.
- **Screen shake** on the player's big moments: gunk landing on their board, their Bomb, chain steps from 3 up, and topping out. It's counted in ticks, never touches the HUD, and is cut to nothing when the system asks for reduced motion.
- **Score popups**: "+1,240" rises from each splat on the player's board and fades.
- **Chain callout**: the existing chain readout punches in on each step, grows and warms in color as the chain gets longer.
- **Colorblind check**: `npm run colorblind` saves match screenshots under protanopia, deuteranopia, tritanopia and grayscale simulations and prints how far apart the five paint colors land. Gilbert judges the screenshots. A failure becomes an art ticket for david, not code here.
- **Phone smoothness**: a dev-only FPS readout key and a dev key that forces the rival's inspiration, plus a manual Android check of a busy late-lap match.
- **SA-14 leftovers**: every Silkscreen text size snaps to a multiple of 8 px, and the result's REACHED row names the rival (`L2 BO`) instead of its number.

## Capabilities

### New Capabilities

- `rival-inspiration`: rivals' slump and inspired moods, how bouts are scheduled from the bot seed, how they scale with rival and lap, and how a bout is shown and heard.
- `colorblind-check`: the colorblind simulation command, what it captures and reports, and how its result is judged.

### Modified Capabilities

- `cpu-rivals`: profiles also set mood settings, and pace follows the current mood.
- `rival-sim`: novice runs with win-rate and match-length checks, and moods in the report.
- `match-fx`: screen shake, score popups and reduced motion.
- `hud`: the chain readout's punch, size and color steps.
- `game-flow`: the REACHED row names the rival.
- `responsive-layout`: Silkscreen text sizes are multiples of 8 px.
- `audio`: the `rival-inspired` sound.
- `debug-tools`: FPS readout and force-inspiration keys.

## Non-goals

- Hit-stop or slow-motion: it would hold match ticks and feel like lag in a falling-pair game.
- A difficulty setting or menu. The Ladder's curve is the difficulty.
- New art. Callouts and the glow use text, tints and existing sprites. If an art fix is needed, it gets its own ticket.
- Music, and retuning existing sound volumes (SA-16 passed its listening check).
- Changing the score tables, attack tables or Endless rules. Endless only gets new score-mode names from the `rulesVersion` bump.
- Score popups and shake for the rival's board.
- iPhone testing.

## Impact

- **Code:** `src/ai/` (moods in `rival.js`/`persona.js`, new novice bot), `src/config/rivals.js`, `src/config/rules.js` (`RULES_VERSION`, overtime), `src/view/` (shake, popups, chain callout, inspiration tell), `src/scenes/MatchScene.js`, `src/scenes/ResultScene.js`, `src/config/layout.js`/`flow.js`/`view.js`, `src/audio/`, `src/debug/debugKeys.js`, `scripts/sim.js`.
- **Assets:** one new ZzFX preset `rival-inspired` in `assets-src/sfx/splat-attack.sfx.json` and its WAV, listed in `ASSETS.md`.
- **Tests:** unit tests for moods, novice bot, shake, popups, chain callout and font sizes; new e2e for the tell, popups, reduced motion and the colorblind capture; stored replays and `tests/core/runs/ladder.json` regenerated for rulesVersion 2.
- **Other repo:** Arcade `config/games.php` gets the `-r2` modes and a deploy in the same release, with Gilbert's OK.
- **Players:** earlier personal bests stay under rulesVersion 1. Scores start over under rulesVersion 2.
