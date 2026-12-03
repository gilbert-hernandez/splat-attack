# Proposal

## Why

Vikunja: SA-16. Target version: **0.2.3** (Gilbert moved SA-16 ahead of SA-15 on 2026-12-03; SA-15 becomes 0.2.4 and SA-17 still makes 0.3.0).

Splat Attack is silent. Splats, chains, incoming gunk and the meter carry no sound, so a player has to watch both boards for everything, and the game feels unfinished next to Gun Hands. The sound pack already exists on this branch: 27 original ZzFX presets made with the arcade-sfx MCP (`assets-src/sfx/splat-attack.sfx.json`, list in `ASSETS.md`). This change plays them. Music is left for later (Gilbert's call).

## What Changes

- The 27 exported WAVs go in `src/assets/sfx/<slug>.wav`, with `sounds.json` for reference. Preload loads every one that exists. A missing one plays nothing, and a dev build logs one warning naming every missing slug, like the art placeholders.
- New `src/audio/`, ported from Gun Hands (GH-29): one `Sfx` player that plays by slug, never throws, and drops a request that is unknown, missing, muted, locked (before the browser allows audio), or inside that sound's throttle. Pitch shift in semitones, optional pitch jitter, remembered mute.
- New `src/config/audio.js`: every slug with its volume, minimum interval, voice cap and pitch jitter; master volume; the chain pitch step; the mute storage key; the toggle's look.
- **Match sounds come from the engine's events**, read by a new `MatchAudio` in the same `tick` that drives the view, so audio can never change a match or a replay. Only the player's board makes gameplay sounds; the rival is heard only as `gunk-incoming`. Moves and turns have no engine event, so `MatchAudio` compares the falling pair with the previous tick.
- **Chains rise in pitch**: `chain` plays from chain step 2, one configured step higher each step, and `big-chain` plays when a chain of 4 or more ends.
- **Flow and menu sounds**: match start, level up, pause, the end message (game over, win, lose, draw), NEW BEST on the result, button hover, forward and back. Keyboard shortcuts play the sound of the button they stand for.
- **Mute**: the M key in every scene, and a SOUND ON / SOUND OFF toggle on the title and the pause screen (tappable in touch mode, both orientations). Remembered in `localStorage`; still works for the visit if storage is blocked.
- **Debug key moves**: M filled the player's meter in dev builds. Fill-meter moves to K (player) and L (rival), freeing M for mute in every build.
- Credits: README and `ART-LICENSE.md` say the sounds are original, made for the game.

## Capabilities

### New Capabilities

- `audio`: loading the sound pack, which game moments play which sound, throttling, rising chain pitch, mute and its toggle, audio unlock, and that sound never affects the match or breaks the game.

### Modified Capabilities

None. The debug-tools spec doesn't name its keys, and every other scene keeps its behavior; the sounds and the toggle are new requirements in `audio`.

## Non-goals

- No music, and no separate music or effects volume.
- No volume slider: only on/off, at a configured master volume.
- No sounds for the rival's own splats, moves or meter (only its attacks, as `gunk-incoming`).
- No positional or stereo audio.
- No changes to rules, scoring, bots or replays; `rulesVersion` stays 1.
- No new sounds beyond the 27 in the pack. Retuning a sound in `/sfx` and re-exporting is a data change, not a code change.

## Impact

- Code: new `src/audio/` (`Sfx.js`, `MatchAudio.js`, `rules.js`, `storage.js`, `available.js`, `muteKey.js`, the toggle) and `src/config/audio.js`; `PreloadScene` loads the pack; `MatchScene` feeds `MatchAudio` and plays pause; Title, ModeSelect, Ladder, Pause and Result play UI sounds and bind M; Title and Pause show the toggle; `Button` plays hover and click; `src/config/layout.js` places the toggle; `src/config/display.js` moves the debug meter keys.
- Assets: `src/assets/sfx/` (27 WAVs, about 900 KB, plus `sounds.json`), in `.prettierignore`.
- Tests: unit tests for the player, throttle, chain pitch, storage, `MatchAudio` (fake events) and a config ↔ `ASSETS.md` ↔ files check; new `e2e/audio.spec.js`; `e2e/debug.spec.js` for the moved keys.
- Docs: README (controls, saved data, credits), `ART-LICENSE.md`, CHANGELOG 0.2.3.
- Art: none.
