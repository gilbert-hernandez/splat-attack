# Tasks

## 1. Art files, font and docs

- [x] 1.1 Copy the 103 approved `sa_*.png` files from the Vikunja attachments of SA-19 to SA-25 and SA-30 (and the interim SA-20 files) into `src/assets/img/`. Copy `sa_social_preview_1200x630.png` and `sa_arcade_thumb_640x360.png` into `art/promo/`. Verify: a script compares every file's size against `MANIFEST` (width = frameWidth × frames, height = frameHeight) and reports no mismatch, `npx vitest run tests/manifest.test.js` passes, and `npm run build` output has no file from `art/promo/`.
- [x] 1.2 Add `src/assets/fonts/Silkscreen-Regular.ttf` and `OFL.txt` from the SA-24 sources. Load the font in `PreloadScene` (`this.load.font`), ignoring a load error, and set `FLOW.fontFamily` to `'Silkscreen, monospace'`. Verify with an e2e: on a normal boot `document.fonts.check('16px Silkscreen')` is true on the title, and with the font request aborted the title still opens with no console error.
- [x] 1.3 Update `ART-LICENSE.md` (Silkscreen by Jason Kottke, SIL OFL 1.1, licence at `src/assets/fonts/OFL.txt`; promo images under the artwork terms). Update ASSETS.md: result plates are nine-sliced (fixed borders, stripe in the top 16 px, splat in the bottom-right 48×48, no row guides); the meter fill sits under the frame at (2, 2); frames draw at (boardX − 8, boardY − 8); and the ladder windows. Verify: `npm run lint` and `npx vitest run tests/manifest.test.js` still pass (ASSETS.md table unchanged).

## 2. Board art and timing

- [x] 2.1 Set the board frame times in `VIEW` (`idleFrameTicks` 11, `landFrameTicks` 4). Add `VIEW.nextBlobs` offsets (16, 14) and (16, 46) and use them in `BoardView.placeNext`. Verify with tests in `tests/view/`: an idle loop shows frames 0 to 3 in order at 11 ticks each, a landing shows frames 0 to 2 at 4 ticks each, and splat and break show all their frames within `RULES.splatTicks`. `npm run replays` reports no changes.
- [x] 2.2 Tune `VIEW.stainAlpha` against the interim stain art and record the chosen value in a comment. Verify by eye on the debug stain board (`e2e/debug.spec.js` board list) at 1× and 2×: stains are visible, blobs on top stay readable, and stains read as flat paint, not blobs.

## 3. Pixel-clean plates and meter

- [x] 3.1 Add `VIEW.slices` (border sizes per plate, measured from the art) and switch `UIScene`'s score panel and `ResultScene`'s panel to `scene.add.nineslice`, keeping the placeholder tint. Verify: the layout tests pass, and the e2e reading the panel's displayed size equals its layout box in landscape, landscape touch and portrait.
- [x] 3.2 Rework `MeterView`: fill under the frame at the art inset; frame hidden when the box is shorter than the frame art; a pulse while full with the delivered fill (alpha triangle wave over `VIEW.meterPulse.ticks`, driven by match ticks passed to `show`); tint only for the placeholder. Verify with unit tests for the pulse alpha by tick and the frame-hiding rule, plus an e2e that the portrait rival meter's frame is hidden and its fill matches the engine meter.

## 4. Walls, rival names and title

- [x] 4.1 Add the match wall to `MatchScene`: one image at the lowest depth, keyed `bg_wall<rival>` (or `VIEW.endlessWall` in Endless) with the `_portrait` version in portrait, centered on the screen and swapped on layout changes. Verify with e2e: a Ladder match against rival 3 shows `bg_wall3` in landscape and `bg_wall3_portrait` after rotating, and at 360×640 the wall's top and bottom crops are equal.
- [x] 4.2 Add `name`, `paintColor` and `faceCrop` to each rival in `src/config/rivals.js`, plus the player's paint color in `VIEW`. Change `FLOW.rivalLabel` to the name forms. Update `rivalLabel` and `nextRivalLabel`. Verify: the tests in `tests/match/ladder.test.js` and the result-model tests show DOT to FOREMAN in both formats, the rival-label layout overlap tests pass, and `npm run sim` passes its checks unchanged.
- [x] 4.3 Give the title's controls hint a dark stroke (`#0e0e14`, 3 px). Verify by eye on the title in landscape keyboard mode: the hint reads over the pavement.

## 5. FX

- [x] 5.1 Add pure `src/view/fxModel.js`: it takes per-board events (and both boards' events for the attack), keeps active effects with key, frame times, position or flight path, tint and flip, and drops finished ones. Add the FX frame times, `VIEW.paintColors` and `VIEW.attackFlightTicks`. Verify with `tests/view/fxModel.test.js`, covering each row of design decision 3: four bursts for a 4-group, a chain flash only from step 2, an attack only when `sent > 0` and flipped toward the player, a Rinse on the pending strip, a Bomb centered on the area, and effects removed after their last frame and frozen when no ticks run.
- [x] 5.2 Add `src/view/FxView.js` (per-board layer plus a match-level attack layer, pooled sprites, board scale, depth above the frame and below the HUD) and wire it into `MatchScene.tick`, `update`, `begin` (reset) and `setBoardsVisible`. Verify with e2e: a scripted splat on a debug board shows bursts on its cells; stepping ticks advances their frames; Pause hides them; a replayed recording still matches its hash. The clean-restart e2e counts are unchanged.

## 6. Character portraits

- [x] 6.1 Add pure `src/view/portraitModel.js` (per side: idle loop; attack on `attack` with `sent > 0`; hurt on `drop`; win, lose or draw on match end; one-shots hold their last frame, then return to idle or hold) with the portrait frame times in `VIEW`. Verify with `tests/view/portraitModel.test.js`, covering every scenario in the `character-portraits` spec's **Portrait reactions**, including a newer reaction replacing a running one and Endless top-out → Kit lose.
- [x] 6.2 Add `portraitPlayer` and `portraitRival` boxes to the landscape Ladder (keyboard and touch) and Endless layouts, as in design decision 4. Add them to the overlap checks in `tests/layout/layout.test.js`. Verify: `npx vitest run tests/layout` passes in every layout, and portrait layouts have no portrait boxes.
- [x] 6.3 Add `src/view/PortraitView.js` and wire it into `MatchScene` (hidden with no box, hidden under Pause, reset on `begin`). Verify with e2e: Kit and the rival show in landscape Ladder; a forced attack plays Kit's attack frames; a forced win shows win and lose held until the result; rotating to portrait hides both.

## 7. Ladder screen

- [x] 7.1 Add `ladderModel(run)` to `src/match/ladder.js`. Verify with tests: no run → lap 1, rival 1, none beaten; after beating rival 2 → rivals 1 and 2 beaten, rival 3 next; after rival 5 in lap 1 → lap 2, none beaten, rival 1 next.
- [x] 7.2 Add `LadderScene`: the map at 1× per orientation, faces cropped from idle frame 0 at `faceCrop`, beaten overlay and check mark, next-rival outline and line, START and BACK buttons, Enter/Space/Esc and tap, the input delay (`FLOW.ladderInputDelayMs`), and back-mid-run saving the run. Add its places to all layouts and to the overlap tests. Register it in `main.js`. Verify: `npx vitest run tests/layout` passes, and the e2e in 7.3 passes.
- [x] 7.3 Route Ladder through the screen: mode select LADDER, NEXT RIVAL and Ladder PLAY AGAIN go to `Ladder`; Endless PLAY AGAIN still goes to `Match`. Update the e2e helper `startMatch` to pass through the ladder screen. Add e2e for every `ladder-screen` scenario (first match, after two wins, new lap, rotate, start by touch, mashed Enter, back after a win saves the run) and for NEXT RIVAL opening the ladder screen. Verify: `npx playwright test --workers=4` passes.

## 8. Placeholders, fixtures and integration

- [x] 8.1 Add an e2e that a normal boot has an empty `placeholders` registry and no placeholder warning. Change the placeholder-fallback e2e to abort one PNG request and check its placeholder appears. Verify: both pass, and renaming one PNG locally makes the first fail (then restore it).
- [x] 8.2 Run the text-size, HUD, responsive and touch e2e with the new font. Fix any overflow by adjusting sizes or boxes in `layout.js`, and keep the layout tests green. Verify: `npx playwright test text hud responsive touch --workers=4` passes.
- [x] 8.3 Visual check at 1× and 2× (browser zoom 100% and 200%, plus `--host` on a phone) in landscape and portrait, for title, mode select, ladder screen, both match modes on each of the 5 walls, pause, and result. Look for blurring, bleeding between frames, misplaced frames or next boxes, unreadable text, and portrait or FX overlaps. Tune `faceCrop`, `VIEW.slices`, portrait boxes and stain alpha as needed, and note in the SA-14 Vikunja comment anything left for SA-15 or david. Verify: Gilbert confirms the check on desktop and a phone.
- [x] 8.4 Refresh the landscape fixture with `UPDATE_LANDSCAPE=1 npx playwright test landscape` and review its diff by eye. Then run `openspec validate integrate-art-assets --strict` and `npm run check`, and confirm `npm run replays` and `npm run verify` report no changes. Verify: all pass.

## 9. Version

- [x] 9.1 Bump `package.json` to 0.2.1 and add the dated `CHANGELOG.md` section for SA-14: david's art swapped in, walls, frames, nine-slice plates, meter pulse, FX at their events, landscape portraits, ladder screen, rival names, Silkscreen font, no rules change; interim stains and result plates pending SA-20. Verify: `npm test` (changelog and version tests) passes.
