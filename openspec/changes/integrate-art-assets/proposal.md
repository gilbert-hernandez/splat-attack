# Proposal

## Why

Vikunja: **SA-14**. Target version: **0.2.1** (first patch of M3 Art & Polish).

david's art is reviewed: SA-18, SA-19 and SA-21 to SA-25 and SA-30 are approved. SA-20 is back with david, for the stains only and for plain result plates. The new files keep their names, so they drop in later. The game still runs on generated placeholders. More than half of the art also has nowhere to go yet. Nothing draws a wall behind the match, a character portrait, an effect or the ladder map. Panels are stretched to layout boxes, which would smear pixel art. The demo's definition of done says "david's art fully swapped in", and SA-15 (juice) needs the art on screen to build on.

## What Changes

- **Art files.** All 103 approved PNGs go into `src/assets/img/` with their `sa_` names, so no placeholder warning is left except for files david still owes. The interim stains and result panels are committed too and replaced when SA-20 comes back. The promo images (`sa_social_preview_1200x630.png`, `sa_arcade_thumb_640x360.png`) go in `art/promo/` for SA-17 and are not loaded by the game.
- **Pixel-clean drawing.** Art is drawn at whole-number scales where the layout allows. Plates that must fit a layout box (score panel, result panels) are stretched with nine-slice scaling, not plain scaling. A meter box too small for the frame art (the portrait rival's 6 px meter) draws the fill alone. The meter fill sits under its frame, as the art expects.
- **Board art in play.** Blob idle, land and splat timing follows david's suggested frame times (in ticks). Bridges, gunk, gunk break, stains, the ghost, the next boxes and the board frames use the delivered art. A full meter shows by pulsing instead of a yellow tint once the real fill is there.
- **Wall backgrounds.** Each Ladder match is set on its rival's wall (`bg_wall1` to `bg_wall5`). Portrait uses the `_portrait` version. Endless uses a configured wall.
- **Character portraits (landscape only).** In landscape Ladder, Kit and the rival sit side by side in the free middle column under the HUD. In landscape Endless, Kit sits beside the board. They idle, and play attack, hurt, win and lose from match events. Portrait phones have no room, so they show no portraits during a match.
- **Basic FX.** Each of david's five effects plays once at its natural event:
  - the burst on each splatted blob, tinted its color;
  - the chain flash on each chain step from the second;
  - the attack glob flying from the sender's board to the other board, tinted the sender's paint color, when gunk is sent;
  - the Rinse splash;
  - the Bomb over its 3×3 area, tinted.
  
  All are counted in ticks, so they freeze under Pause. Shake, popups, callouts and tuning stay in SA-15.
- **Ladder screen (new scene).** Before every Ladder match it shows the ladder map (`ui_ladder`, or `ui_ladder_portrait` in portrait) with the five rivals' faces cropped from their idle frames. It marks the rivals already beaten this lap, highlights the next rival with its name, style and lap, and starts the match on a button, Enter, Space or a tap. Mode select's LADDER, the result's NEXT RIVAL and a Ladder PLAY AGAIN all go through it.
- **Rival names.** Rivals get david's character names: 1 Dot, 2 Vex, 3 Bo, 4 Mme Gloss, 5 Foreman. The player is Kit. The rival label and the ladder screen show them with the style name. Styles, profiles and behavior don't change.
- **Font.** Silkscreen (SIL Open Font License) replaces `monospace` for all game text. It is bundled locally and loaded before the title appears. Its licence goes into `ART-LICENSE.md` and the repo. The title's controls hint gets a dark outline so it reads on the new title wall.
- **Docs.** ASSETS.md notes how the result plates are stretched (nine-slice, fixed borders, no row guides), the ladder windows and the frame and meter placement david described.

## Non-goals

- No rule, scoring or AI changes. `rulesVersion`, run records, stored replays and `npm run verify` don't change. FX and portraits only read events.
- No juice beyond one play of each effect: no shake, score popups, chain callouts, hit-stop or animated counters (SA-15). No sound (SA-16).
- No portraits during a match in portrait orientation, and no rival portrait scaling. Ladder-screen faces are crops at 1×.
- No new art requests beyond those already sent (stains, plain result plates). If a placement looks wrong in the visual check, it is noted for SA-15 or a follow-up Art ticket, not redrawn here.
- No deployment and no promo-image use (SA-17).

## Capabilities

### New Capabilities
- `match-scenery`: the wall behind each match (per rival, per orientation, Endless's wall), the board frames over the boards, and how art is drawn without blurring (whole-number scales, nine-slice plates).
- `character-portraits`: Kit and the rival in landscape matches, their idle loop and their attack, hurt, win and lose reactions from match events.
- `match-fx`: the five effects (burst, chain flash, attack glob, Rinse, Bomb): when each plays, where, its tint, and that it is counted in ticks.
- `ladder-screen`: the screen before every Ladder match: the map, faces, beaten and next rivals, lap, and how it starts the match by button, key or touch.

### Modified Capabilities
- `assets`: placeholders are now the exception. The delivered art loads with no warning beyond files still owed. A bundled game font is loaded before the title, and its licence is shipped.
- `board-view`: animations use the delivered strips' frame counts at configured frame times. The board frame is drawn over the board's edge and the next boxes use their art.
- `game-flow`: Ladder matches start from the ladder screen, both from mode select and from NEXT RIVAL.
- `cpu-rivals`: the rival label shows the rival's character name with its style name.
- `splat-meter`: **Meter display**: the fill sits under the frame, a full meter pulses, and a meter box too small for the frame shows the fill alone.
- `browser-testing`: **Scene flow coverage** adds the ladder screen, a check that no placeholder is used for delivered art, and FX and portrait events in a match.

## Impact

- **Assets:**
  - `src/assets/img/` gains the PNGs.
  - `src/assets/fonts/` gains Silkscreen and its OFL text.
  - `PreloadScene` waits for the font.
- **Scenes:**
  - New `LadderScene`.
  - `MatchScene` gains the wall, portraits and FX.
  - `ModeSelectScene` and `ResultScene` route Ladder through the new scene.
  - `ResultScene` and `UIScene` use nine-slice panels.
  - `TitleScene` outlines its hint.
- **Views:**
  - New `src/view/FxView.js` and `src/view/PortraitView.js`, each with a pure model next to it.
  - `MeterView`, `BoardView` and `boardModel` get small changes.
- **Config:**
  - `src/config/view.js`: frame times, FX tints, nine-slice borders, the meter pulse and the Endless wall.
  - `src/config/layout.js`: portrait places, the ladder screen, wall and panel boxes.
  - `src/config/flow.js`: the font and ladder-screen words.
  - `src/config/rivals.js`: character names.
- **Tests:**
  - Unit tests for the FX and portrait models, animation timing, the ladder-screen model and rival labels.
  - e2e for the ladder screen and for no placeholders.
  - The landscape fixture is updated once.
  - Text-size and overlap tests are re-run with the new font.
- **Docs:** ASSETS.md, ART-LICENSE.md, CHANGELOG.md, and `package.json` 0.2.1.
