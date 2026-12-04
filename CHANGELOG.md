# Changelog

All notable changes to Splat Attack. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Versioning is [SemVer](https://semver.org/) 0.x. Each Dev ticket bumps the patch, and the last ticket of a milestone bumps the minor (M1 = 0.1.0, M2 = 0.2.0, M3 = 0.3.0). Ticket numbers (SA-n) refer to the Splat Attack project in Vikunja.

## [0.2.4] - 2026-12-03

Rivals a first-time player can beat: each rival plays in a slump most of the match, with announced bouts of inspiration at full strength. Matches also react to big moments.

### Added

- **Rival inspiration** (SA-15): every rival plays most of a match in a _slump_ (slower, settling for weaker or random moves and shorter chains), with seeded bouts of _inspiration_, a few pairs long, at its full strength. Higher rivals and later laps are inspired more often. A bout shows an "INSPIRED!" callout over the rival's board, tints the rival label in its paint color with a pulse, and plays the new `rival-inspired` sound.
- **Novice checks** (SA-15): `npm run sim -- --novice` plays a novice bot (a stand-in for a first-time player) against each rival. Its win rate must fall from ROOKIE to ACE and lie in each rival's band, and median matches must last 90 s to 4 minutes. CI runs the quick version. The normal sim report gains an inspired-share column.
- **Screen shake** (SA-15) when gunk lands on the player's board, on their Bomb, on chain steps from 3 up, and on topping out. Counted in ticks; the HUD, touch buttons and rival label stay still.
- **Score popups** (SA-15): each splat step's points rise from its blobs on the player's board and fade.
- **Chain callout** (SA-15): the chain readout punches in on each step and grows and warms from white to red as the chain gets longer.
- **Reduced motion** (SA-15): with the system's reduced-motion setting, nothing shakes, popups don't rise and callouts don't punch.
- **Colorblind check** (SA-15): `npm run colorblind` saves screenshots of an all-colors board unfiltered and under protanopia, deuteranopia, tritanopia and grayscale, in landscape and portrait, and prints how close the paint colors land in each.
- **Debug keys** (SA-15): N starts or ends the rival's bout from its next pair, U shows an FPS readout, and B has an all-colors board.

### Changed

- **`rulesVersion` 2** (SA-15), because rivals play differently: bests and Arcade scores start over in the `ladder-r2` and `endless-r2` modes. Earlier bests stay under rulesVersion 1.
- **Text sizes** (SA-15): every Silkscreen size is a multiple of 8 px, so the pixel font stays crisp (the touch landscape result rows stay at 21 px to fit). The portrait HUD and the touch landscape boards moved a few pixels to make room.
- **REACHED** (SA-15): the result names the rival reached (`L2 BO`) instead of its number.
- **Sim checks** (SA-15): the neighbor check is 55%, and ROOKIE against the sparring rival is reported only; the novice band replaces it.

## [0.2.3] - 2026-12-03

Splat Attack has sound: 27 original sound effects, no music yet.

### Added

- **Sound effects** (SA-16): 27 original ZzFX sounds, made with the arcade-sfx MCP (source library in `assets-src/sfx/`, list in `ASSETS.md`). Match sounds come from the engine's events for the player's board: moves, turns, landing, splats, chain steps rising in pitch, big chains, gunk cracking, breaking and dropping, attacks sent or cancelled, the full meter, Rinse, Bomb, level ups and the end of the match. The rival is heard only when its gunk comes at the player, and overtime sounds an alarm. Menus play hover, forward and back sounds, and keyboard shortcuts sound like their buttons; matches play a start and a pause sound, and the result plays NEW BEST. Frequent sounds are throttled. Sound never changes a match or its replay.
- **Mute** (SA-16): M mutes in every scene, and a SOUND ON / SOUND OFF toggle sits on the title and the pause screen (tappable in both orientations). The choice is remembered in `splat-attack:muted`.

### Changed

- **Debug keys** (SA-16): the fill-meter keys move from M/N to I/O, since M now mutes.

Browsers keep audio locked until the first tap, click or key of a visit; sounds asked for before that are dropped, not played late. No rules change: `rulesVersion` stays 1.

## [0.2.2] - 2026-12-03

Personal bests move onto Arcade Scores v1, so finished runs can reach the Arcade leaderboards.

### Added

- **Arcade scores** (SA-32): bests are kept through Arcade's scores client (protocol v1, copied unchanged from the Arcade repo at 39f61a8) in `arcade.scores.v1.splat-attack`, one mode per run mode and rules version: `ladder-r1` and `endless-r1`. Each finished run is recorded once, with its score, play time from the ticks played, the game version and seven number stats (matches, laps, longest chain, gunk sent, ticks, seed, rules version), and queued for the Arcade page. When the game is framed by Arcade, the run is also posted to the page. The full run record stays in the browser. Runs edited by a debug key are still not recorded.
- **Score limits** (SA-32): `npm run sim -- --scores` plays whole Ladder and Endless runs with two bots and prints each mode's highest score and points per second, for the limits in Arcade's catalog.

### Changed

- **Saved bests** (SA-32): bests from 0.2.1 and earlier (`splat-attack:best:<mode>:r1`) are copied into the Arcade key once, on start, and still show on the mode select, the HUD and the result. The old keys are left in place.

No rules change: `rulesVersion` stays 1, and stored replays and run records are unchanged.

## [0.2.1] - 2026-12-02

The first patch of M3 Art & Polish: david's art replaces the placeholders.

### Added

- **david's art** (SA-14): all 103 approved images from SA-19 to SA-25 and SA-30 are in the game: blobs, gunk, stains, effects, characters, walls, board frames, the UI kit, the title and the portrait screens. A normal boot uses no placeholder. The promo images are kept in `art/promo/` for SA-17 and are not loaded.
- **Walls** (SA-14): each Ladder match is set on its rival's wall, in the portrait version on a portrait screen; Endless uses wall 1. Taller portrait art is cropped equally top and bottom.
- **Portraits** (SA-14): in landscape, Kit and the rival sit between the boards in Ladder, and Kit sits beside the board at 2× in Endless. They idle, play attack when their side sends gunk and hurt when gunk lands on them, and win or lose (held) when the match ends. Portrait screens show none during a match.
- **Effects** (SA-14): a burst on each splatted blob (tinted its color), a chain flash from a chain's second step, an attack glob flying from the sender to the other board's pending gunk (tinted the sender's paint), the Rinse splash and the Bomb blast. They count ticks, so Pause freezes and hides them.
- **Ladder screen** (SA-14): before every Ladder match, the ladder map shows the five rivals' faces, dims and checks the ones beaten this lap, outlines the next, and names it with its style and the lap. START, Enter, Space or a tap starts the match; BACK or Esc goes to the title, ending and saving a run in progress. Input from the screen before is ignored for 0.4 s.
- **Rival names** (SA-14): the rivals are Dot, Vex, Bo, Mme Gloss and Foreman, and the label reads `L1 · VEX · RUSHER` (`L1 VEX` in portrait). Styles and behavior are unchanged.
- **Silkscreen font** (SA-14): all game text uses Silkscreen (SIL Open Font License 1.1, bundled with its licence), loaded before the title. If it fails to load, text falls back to monospace.

### Changed

- **Pixel-clean panels** (SA-14): the score panel and result panels stretch with nine-slice scaling, so their corners and stripes keep their pixels.
- **Meter** (SA-14): the fill sits under the frame, and a full meter pulses instead of turning yellow. The portrait rival's thin meter shows its fill alone.
- **Board art timing** (SA-14): blob idle and landing frames follow david's suggested frame times, and next pairs sit in their boxes as the art expects.
- **Readability** (SA-14): text over the art (the title hint, the HUD readouts beside the board and the rival label) has a dark outline. Arrows in the controls hint are spelled out, since the font has none. Some HUD, rival-label and result sizes and boxes changed to fit the wider font.

- **Stains and result panels** (SA-20): each stain now has its blob's silhouette at its core, so it reads without hue, and is drawn as delivered. The result panels are plain plates, stretched with david's nine-slice insets.

No rules change: `rulesVersion` stays 1, and stored replays and run records are unchanged.

## [0.2.0] - 2026-11-28

M2 Versus is complete: Ladder runs against five CPU rivals, gunk, the meter, run records and bests, playable by keyboard or touch alone in portrait and landscape.

### Added

- **Match HUD** (SA-13): the score is the biggest text on screen, on the score panel above your board. In Ladder it is the run score live (finished matches plus this one), with this match's points smaller beside it. Mode, level and your best for the mode sit in the column next to your board (between the boards in Ladder). In portrait the HUD fills its area in three rows.
- **Chain readout** (SA-13): CHAIN ×n shows over your board from a chain's second step, follows each step, and stays one second after the chain ends. It counts ticks, so pausing freezes it.
- **Mode select bests** (SA-13): each mode shows its best under its button, or NO BEST YET.
- **NEXT RIVAL** (SA-13): after a Ladder win the result names the next rival (NEW LAP! when beating `rival5` starts the next lap), and its main button reads NEXT RIVAL. Once a run ends it reads PLAY AGAIN.
- **Browser tests** (SA-13): HUD values and the chain readout, Pause hiding the boards (by Esc, button and rotation), the result rows, mode select bests, a clean restart over three runs and a quit (listener, display-object and scene counts must not grow), and the Ladder loop by touch alone in both orientations.

### Changed

- **Result** (SA-13): rows of a label and a value, in two columns in landscape and one in portrait. A breakdown of splats, gunk, speed bonus and clean bonus adds up exactly to the total shown: the match after a Ladder win, the whole run when it ends. Stats show level, pairs, longest chain, gunk sent and time, plus rivals beaten and the lap and rival reached when a Ladder run ends. Endless results read GAME OVER.
- **Pause** (SA-13): the backdrop is opaque and both boards, the next pairs, the ghost, the Bomb target and the chain readout are hidden, so pausing can't be used to plan. Resuming shows them as they were.
- **Scores** (SA-13): every score is written with commas (12,340).

No rules change: `rulesVersion` stays 1, and stored replays and run records are unchanged.

## [0.1.11] - 2026-11-28

### Added

- **Ladder runs** (SA-12): choosing Ladder starts a run. The five rivals make a lap, and beating `rival5` starts the next lap at `rival1`. The first loss or draw ends the run, and its score stands: there are no continues. Going back to the title, from Pause or from a result, ends the run too, and an unfinished match adds nothing. The rival label shows the lap (`L1 · RIVAL 3 · PAINTER`, or `L1 #3 PAINTER` in portrait).
- **Harder laps** (SA-12): each lap starts both boards 2 levels higher, and the rival acts and drops 10% sooner per lap (with minimum values).
- **Run score** (SA-12): the sum of each match's points plus each win's bonus. Ladder also pays 30 points for every gunk your attacks make, cancelled gunk included. A win adds a **speed bonus** (3000, less 20 for each second played) and a **clean bonus** (20 for each empty visible cell). Later laps raise both by 50% per lap.
- **Overtime** (SA-12): from 3:00 into a Ladder match, gunk lands on both boards every 15 seconds: 1 at first, one more each time, up to 6. Endless has no overtime.
- **No farming** (SA-12): `npm run sim -- --farming` plays a finishing bot and a stalling bot (the same CPU profile, its attacks thrown away) against `rival1` on 40 seeds. Stalling must score less than finishing, earn less per minute, and always end before the cutoff. Today the staller averages 19,679 points against the finisher's 34,699 over two matches, and 3,861 points a minute against 5,153. All 40 stalls ended. A short version runs in `npm test`.
- **Run records** (SA-12): every finished run, Ladder or Endless, makes a JSON record with the game version, `rulesVersion`, mode, run seed, the player's inputs for each match, the score, a per-match breakdown and stats. Each match's seed comes from the run seed, and the rivals' inputs are never stored.
- **`npm run verify -- run.json`** (SA-12): replays a record in Node, recomputing the rivals, every match's points and bonus, and the run score. It prints the breakdown and exits non-zero on any difference, or if the record's `rulesVersion` isn't this build's.
- **Personal bests** (SA-12): the best run score for each mode and `rulesVersion`, kept in the browser only. The result shows the best, or NEW BEST. If storage is blocked, the result still shows. In dev builds, `J` on the result downloads the last run record.
- **`rulesVersion` 1** (SA-12): a version for the rules, in `src/config/rules.js`. The stored replays, and a new stored Ladder run against the CPU rivals, keep the `rulesVersion` they were made with. If a change alters them without raising it, `npm test` fails and asks for the bump, and `npm run replays` refuses to rewrite them.

### Changed

- **Result** (SA-12): after a Ladder win, it shows the match points, gunk points, speed and clean bonus, and the run score so far; playing again goes on to the next rival. When a run ends, it shows RUN OVER, the run score and the best; playing again starts a new run. SA-13 restyles this screen.
- **ROOKIE** (SA-12): overtime gunk comes on a clock, so `rival1` now plays at the sparring pace (an action every 6 ticks, a drop delay of 30) and Rinses once 6 gunk is pending. It is still the weakest rival: it beats the sparring rival 67% of the time and loses 79% of the time to the RUSHER. Every rival pass check and `rival1`'s variety checks pass.
- **Replays:** every stored replay was remade for `rulesVersion` 1, and the plain-rival baseline was re-pinned, because overtime and gunk points change long matches.

## [0.1.10] - 2026-11-28

### Added

- **Release workflow** (SA-31): pushing a `v<version>` tag builds the game and makes a GitHub pre-release (while 0.x) with `splat-attack-<version>.tar.gz` (the contents of `dist/` at its root, as Arcade installs it) and its `.sha256`. The notes are the CHANGELOG section and end with an **Install on Arcade** block giving the `version`, `download_url` and `sha256` for Arcade's `config/games.php`. Every tag now gets a release, not just milestones. The tag must match `package.json` and have a CHANGELOG section, and `npm run check` must pass, before anything is published.
- **Dry run** (SA-31): started by hand on any branch, the workflow builds and packages the same way and keeps the archive as a run artifact, without touching any release.
- **`npm run package`** (SA-31): builds and writes the release archive and checksum into `release/` on any branch.

### Changed

- **Repeatable archives** (SA-31): the same commit built with the same tools gives the same archive and SHA-256. `npm run release:archive` now uses the same packaging as the workflow.
- **Published archives are never replaced** (SA-31): if a release already has an archive with a different hash, the workflow fails and leaves the release alone, so the hash in Arcade keeps verifying.
- **The game:** unchanged.

## [0.1.9] - 2026-11-27

### Added

- **A persona per match** (SA-11): every match, each rival draws a persona within its profile's ranges: a starting plan (build, rush or paint), how much risk it takes, how patient it is before dropping, one or two favorite colors and a favorite side of the board. Each rival still plays its own style: on its signature plan (the BUILDER's build, the RUSHER's rush, the PAINTER's paint) it plays exactly as tuned.
- **Varied openings** (SA-11): on an open board, moves rated almost as well as the best are a free choice, so the stronger rivals no longer repeat their openings. With the same pieces, the ACE now plays a different first 8 pairs in 99% of matches (20% before).
- **Adapting during a match** (SA-11): with the work units left after planning a pair, a rival reads both boards and plans its next pair around your chain threat and stack, your full meter, the score gap and its incoming gunk. How much each rival reacts is in its profile; the PAINTER and BUILDER keep to their plans under pressure. Reading never delays a move.
- **Dropping failed plans** (SA-11): a rival switches plans when a big chain it was building gets buried, its stack gets too high, or its painting dries up.
- **`npm run sim -- --variety`** (SA-11): each rival plays 200 matches on the same pieces against the same opponent, changing only its bot seed, and again with its variety off. It checks for at least 95% distinct 8-pair openings, overlap below 50%, a win rate within 10 points of the rival without variety, and an opponent scoring rate (points per minute) within 15% and score spread within 125% of it. CI runs the quick version (openings only).

### Changed

- **Bot seed** (SA-11): a rival's random choices now come from a bot seed. In the game it is the match seed, so replays still need only the seed and the inputs. With variety off (`plain`), a rival plays exactly as in 0.1.8.
- **Replays:** unchanged. The format and every stored hash stay the same.

## [0.1.8] - 2026-11-26

### Added

- **CPU rivals** (SA-10): five rivals now play the Ladder rival's board, each with its own style: 1 ROOKIE (slow and beatable), 2 RUSHER (fast, many small attacks), 3 PAINTER (splats on its stains and Bombs to paint), 4 BUILDER (holds for big chains) and 5 ACE (fast and sharp). They plan ahead with the visible pairs, Rinse and Bomb on their own, and see only what you can see. Profiles are in `src/config/rivals.js`.
- **Fair, steady play** (SA-10): rivals play through the same inputs as you, at their own pace, and do a capped amount of planning work each tick, so play stays smooth on phones.
- **Ladder climb** (SA-10): Ladder starts at rival 1. A win moves to the next rival, and after rival 5 back to rival 1; a loss or draw meets the same rival again. Going back to the title starts over.
- **Rival label** (SA-10): the rival's number and style show by its board (RIVAL 3 · PAINTER, or #3 PAINTER in portrait) and on the result.
- **`npm run sim`** (SA-10): plays rivals against each other in Node on worker threads and checks the strength order: rival 1 beats the sparring rival, and each rival beats the one below it at least 60% of the time. It reports chains, scores, attacks, stains, meter use, work units and tick times. CI runs the quick version (20 matches per pairing).
- **Debug** (SA-10): `V` starts a new match against the next rival.

### Changed

- **Sparring rival:** no longer plays in the game; it is the baseline `npm run sim` measures rival 1 against.
- **Replays:** unchanged. The format and every stored hash stay the same.

## [0.1.7] - 2026-11-26

### Added

- **Paint meter** (SA-9): splats fill a meter on each board, from their blobs and stain matches times the chain step, up to 100. A four fills 16. All values are in `RULES.meter`.
- **Rinse** (SA-9): a full meter removes all of your pending gunk at once. It is refused while nothing is pending, and the meter stays full.
- **Bomb** (SA-9): a full meter clears the 3×3 area around the top cell of your pair's column (blobs, gunk and cracked gunk) and stains it with the pivot's color. Blobs above fall at once while your pair keeps falling, and any groups they form splat with your next lock. Fired during a chain, the Bomb waits for the next pair.
- **Limits and score** (SA-9): after firing, the meter doesn't fill again for 2 pairs, however long you wait. Firing adds and costs no points, and a Bomb's cells score nothing and send nothing.
- **Meter choice** (SA-9): Space or the on-screen meter button opens a quick choice while the meter is full. The left keys or button pick Rinse and the right ones pick Bomb, and picking never moves or turns the pair. Time keeps running, and the choice closes by itself after 2 seconds, on pause and on rotation. A panel names the options, and the Bomb's target is outlined.
- **Meter display** (SA-9): each board shows its meter, tinted when full: under each board in landscape, and in the meter area and under the rival's pending gunk in portrait.
- **Sparring rival** (SA-9): it now Rinses when 7 or more gunk is pending, and Bombs when its stack nears the top.
- **Debug** (SA-9): `M` and `N` fill your or the rival's meter, and `B` adds a Bomb board.

### Changed

- **Replays:** versus replays move to format 3, with 7 input bits a side for the meter. Format 2 files are rejected. The stored versus replay was regenerated and now includes a Rinse and two Bombs. Every stored hash changed because the board state gained meter fields. The Endless replays' scores are unchanged (5,860, 3,895 and 240).

## [0.1.6] - 2026-11-25

### Added

- **Versus** (SA-8): Ladder is now a real two-board match against a rival. Both boards get the same pairs from one seed and follow the same rules, and the same seed and inputs give the same match in browsers and Node.
- **Attacks** (SA-8): each chain step builds attack power from its blobs and stain matches, rising with the chain. When the chain ends, the power turns into gunk. A single four sends nothing, and chains of fours send 2, 4, 8 and 14 gunk for 2 to 5 steps. Your gunk cancels incoming gunk first. All values are in `RULES.attack`.
- **Gunk** (SA-8): pending gunk drops after your pair and chain, at most 28 at a time, full rows first and then in seeded columns. It never matches. A splat next to it cracks it, and a second clears it.
- **Win, loss and draw** (SA-8): a board that tops out loses, and if both top out on the same tick it's a draw. Ladder shows YOU WIN, YOU LOSE or DRAW, and the result shows WIN, LOSS or DRAW and the gunk you sent.
- **Sparring rival** (SA-8): a paced one-ply greedy player plays the rival's board until the CPU rivals arrive in SA-10. It also generates the stored replays.
- **Pending gunk display** (SA-8): each board shows its pending gunk above it in landscape. In portrait, yours is in the gunk area and the rival's is under its board. Gunk and cracked gunk have their own placeholders.
- **Debug** (SA-8): `G` and `H` send a row of gunk to you or to the rival, and `W` wins a Ladder match. `B` adds a gunk board. Board fixtures use `#` for gunk and `+` for cracked gunk.

### Changed

- Replays have a second format for versus, holding both sides' inputs. A new stored versus replay ends in a win with 47 cracks and 45 clears. Every stored hash changed because the board state gained gunk fields. The Endless replays' scores are unchanged (5,860, 3,895 and 240).
- `R` now tops out your board, and a Ladder match also ends when the rival tops out.
- `scripts/greedy.js` moved to `src/ai/sparring.js`.

## [0.1.5] - 2026-11-25

### Added

- **The Wall** (SA-7): each blob that splats stains its cell with its color, and a different color paints over a stain. Stains stay in place while blobs fall past them, and a new match starts clean.
- **Stain matches** (SA-7): a blob that splats on a stain of its own color keeps the stain and adds 10 points to its chain step, before the color and chain bonuses. Splat events list each group's stain-match cells for the attacks coming in SA-8.
- **Stains on the board** (SA-7): drawn under the ghost and blobs at low contrast, from the moment a splat starts. Until the SA-20 art arrives, a stain is a dim tile with a small mark of its color's shape, so it reads without hue and never looks like a blob.
- **Stain debug board** (SA-7): `B` now also loads a board where dropping the pair in place scores two stain matches and paints over a blue stain. Board fixtures can take a stain layer.

### Changed

- Scores now include stain matches, so the stored replays were regenerated. Greedy play scores 5,860 (was 5,475) and the mid-chain replay 3,895 (was 3,695); random play has no stain matches and is unchanged at 240. Every stored hash changed because the state gained `stains`.

## [0.1.4] - 2026-11-25

### Added

- **Phone page behavior** (SA-29): the page no longer scrolls, zooms, refreshes, selects text or opens long-press menus, also on the bars around the game.
- **Safe areas** (SA-29): the game fits inside notches, home bars and browser bars, and its shape comes from the space left.
- **Pause on focus loss** (SA-29): switching apps, locking the phone or leaving the window opens Pause during a match; coming back leaves it paused. Moved here from SA-13.
- **Touch recording** (SA-29): `npm run record -- --touch` records an upright phone match, with menus and pause by touch.

### Changed

- Text sizes live in the layout config. In landscape touch mode, text is at least 21 game px (12 CSS px on a 568×320 phone), and the result's buttons sit lower to make room. Keyboard mode is unchanged.
- A real-device check on an Android phone found nothing to tune, so touch settings are unchanged. iPhone is untested.

## [0.1.3] - 2026-11-25

### Added

- **Touch buttons** (SA-28): clockwise, counterclockwise and pause buttons in a match, with a slot kept for the meter (SA-9). They sit below the board in portrait and at the sides in landscape, with tap targets of at least 48 CSS px, and work while another finger drags.
- **Touch and keyboard modes** (SA-28): the game switches by itself. Match buttons and the title's hint follow the mode. In landscape touch mode the Ladder boards move inward; keyboard mode is unchanged.
- **Touch art entries** (SA-28): the SA-30 touch button and four icons in the manifest and `ASSETS.md`, with placeholders and stand-in symbols.

### Fixed

- Menu buttons ignore cancelled touches and other fingers, and never stay highlighted after a tap. The result ignores taps for its first half-second, as it does keys.

## [0.1.2] - 2026-11-25

### Added

- **Touch gestures** (SA-27): drag sideways to move, tap to rotate clockwise, drag down to soft drop. Each drag keeps one axis, and a lock ends a drop. Touch makes the same inputs as keys, so scores and replays are unchanged. On-screen buttons come in SA-28.

## [0.1.1] - 2026-11-25

### Added

- **Responsive layout** (SA-26): windows taller than they are wide get a portrait game, 360 wide and 640 to 780 tall. Every scene takes its positions from a layout config and moves without restarting, and rotating mid-match pauses the match. Landscape is unchanged.
- **Portrait art entries** (SA-26): nine SA-30 files in the manifest and `ASSETS.md`, with placeholders.

## [0.1.0] - 2026-11-25

Milestone M1 Core is complete: Endless plays from the title to a top-out, the result and a new match. All art is still generated placeholders.

### Added

- **Endless mode** (SA-6): falling speeds up every 10 pairs, with live score and level, a game-over message, and a result with score, level, pairs, longest chain and time. Play again or return to the title by button or key.
- **Debug keys** (SA-6), dev builds only: set the next pair, load a board, freeze, step, fast-forward and force the end.
- **Release archive** (SA-6): `npm run release:archive` writes the build archive and its SHA-256.

### Changed

- `npm run record` plays a whole Endless match (SA-6).
- `R` in dev builds ends the match through the game-over message instead of jumping to the result (SA-6).

## [0.0.5] - 2026-11-25

### Added

- **Board view and controls** (SA-5): matches are visible and playable for the first time. Smooth falls, landings, splats and bridges drawn from engine events, a ghost, a preview of the next two pairs, and keyboard control with held-key repeat. Browser tests advance exact ticks, and stored replays are checked through the view.

## [0.0.4] - 2026-11-25

### Added

- **Splat rules** (SA-4): four or more connected blobs of one color splat, gravity chains, and scoring by size, colors and chain step. The engine reports events for rendering. Not visible in the game yet. Match replays with state hashes, and stored replays checked in Node and Chromium (`npm run replays`).

## [0.0.3] - 2026-11-25

### Added

- **Board engine** (SA-3): the deterministic rules engine in `src/core/`, with the board, seeded pairs and next queue, moving, rotating with kicks, soft drop, lock budget, settling and top-out. Not visible in the game yet. Text board fixtures for tests, and lint rules that keep the engine pure.

## [0.0.2] - 2026-11-24

### Added

- **Dev tooling** (SA-2): Prettier, ESLint, JSDoc type-checking and coverage with one `npm run check`; Playwright browser tests against dev and production builds, with videos; `npm run record`; `npm run release:check`; and GitHub Actions CI.

### Changed

- The dev server uses port 5174 (SA-2), so it can't collide with Gun Hands.

## [0.0.1] - 2026-11-24

### Added

- **Project setup** (SA-1): Vite + Phaser 4.2.1 scaffold, the scene flow (Boot, Preload, Title, ModeSelect, Match, UI, Pause, Result), an asset manifest with generated placeholders, the `ASSETS.md` art spec, the version on the title screen, and a test that keeps this file in step with `package.json`.
