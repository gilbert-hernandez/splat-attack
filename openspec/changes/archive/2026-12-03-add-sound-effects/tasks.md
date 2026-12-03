# Tasks

## 1. Pack and player

- [x] 1.1 Unzip `assets-src/sfx/export/splat-attack-sfx.zip` into `src/assets/sfx/` without `sounds.js`; add `src/assets/sfx/` to `.prettierignore`. Verify 27 WAVs plus `sounds.json` are there and `npx prettier --check .` passes.
- [x] 1.2 Add `src/config/audio.js` (design §2) and export it from `src/config/index.js`. Add `tests/config/audio.test.js`: config slugs = `ASSETS.md` sound table slugs = WAV file names. Verify `npm test` passes, and fails if one slug is renamed.
- [x] 1.3 Port `rules.js` (with the chain-semitones rule), `storage.js`, `available.js`, `Sfx.js` and `muteKey.js` from `~/GunHands/src/audio/` into `src/audio/` (design §1), storage key `splat-attack:muted`. Port their unit tests into `tests/audio/`. Verify `npm test`, `npm run lint` and `npm run typecheck` pass.
- [x] 1.4 Load the pack in `PreloadScene` and create the `Sfx` in the registry, with the one dev warning for missing slugs (design §6). Verify in `npm run dev` there is no warning, and with one WAV renamed away there is one warning naming it.

## 2. Match sounds

- [x] 2.1 Write `src/audio/MatchAudio.js` (design §3) with `tests/audio/matchAudio.test.js` covering every row of the spec's match tables, kick → `rotate` only, spawn silent, start level silent, rival silent except attacks and overtime, the chain pitch steps and each end outcome once. Verify `npm test` passes.
- [x] 2.2 Wire `MatchAudio` into `MatchScene` (`begin` makes it, `tick` feeds it), play `match-start` in `startMatch` and `pause` in `openPause` (design §4). Add a replay check that a muted and an unmuted run of the same seed and inputs give the same state hash and record. Verify `npm test` passes and a match in `npm run dev` makes the sounds.

## 3. Menus and mute

- [x] 3.1 Give `Button` hover and click sounds with the `ui-click` / `ui-back` option, mark BACK, QUIT and TITLE as back, and make Enter, Space and Esc shortcuts play their button's sound (design §4). Play `new-best` on Result when `saved.isNew`. Verify by hand in `npm run dev` on Title, ModeSelect, Ladder, Pause and Result.
- [x] 3.2 Move the debug fill-meter keys from M/N to I/O in `src/config/display.js` and the hint, and update `e2e/debug.spec.js` (and any other spec that presses them). Verify `grep -rn "KeyM\|KeyN" src e2e` finds nothing left and `npx playwright test debug meter --workers=4` passes.
- [x] 3.3 Bind M in every scene, and add `src/ui/SoundToggle.js` on Title and Pause with layout entries for both orientations and touch (design §5). Verify in `npm run dev` that M and the toggle mute and unmute, the label follows, and the state survives a reload; in portrait touch emulation the toggle is tappable and clear of the logo and buttons.

## 4. Browser tests

- [x] 4.1 Add a dev-only list of the last played slugs to `window.__GAME__`, and `e2e/audio.spec.js` (design "Testing"): no missing warning; a seeded match plays `land` and `splat`; Esc on mode select plays `ui-back`; M mutes and a reload keeps it; the pause toggle by touch in portrait; blocked storage starts with sound on and still toggles. Allow the known headless "AudioContext encountered an error" message only if it appears. Verify `npx playwright test audio --workers=4` passes.
- [x] 4.2 Run the full `npx playwright test --workers=4` in the background (about 13 minutes) and fix anything the new sounds, toggle or keys broke (landscape fixture, scene flow, debug). Verify the whole suite passes.

## 5. Docs, check and version

- [x] 5.1 README: M mutes, the toggle, `splat-attack:muted` in saved data, and the credits line (original sounds made for the game with ZzFX through the arcade-sfx MCP; source library in `assets-src/sfx/`). `ART-LICENSE.md`: the sounds' entry. Verify with `grep` that both name the real key, folder and slug count.
- [ ] 5.2 Manual check (Gilbert): `npm run dev`, with sound on. Play an Endless run and a Ladder match against rival 1 to the end. Listen for every sound in the `ASSETS.md` table at least once (debug keys help: G/H gunk, I meter, the Bomb board), check a 4-chain steps up in pitch, and that nothing is too loud or piles up in a big chain. Mute with M and the toggles; reload. Repeat a short match on a phone in portrait (first tap unlocks sound, toggle works). Note any volume changes in `src/config/audio.js` or presets to retune in `/sfx`.
- [x] 5.3 Bump `package.json` to 0.2.3 and add the dated CHANGELOG `0.2.3` section naming SA-16. Run `npm run check`, `npm run build` and `openspec validate add-sound-effects --strict`; all pass.
