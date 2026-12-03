# Design

## Context

- The pack is ready: 27 ZzFX presets in `assets-src/sfx/splat-attack.sfx.json`, exported by the arcade-sfx MCP to `assets-src/sfx/export/splat-attack-sfx.zip` (one `<slug>.wav` per preset, `sounds.json`, `sounds.js`). `ASSETS.md` lists every slug and its trigger. Levels were measured (no clipping, peaks between −20 and −1 dBFS) but nobody has listened to them yet.
- Gun Hands solved the same problem in GH-29 (`~/GunHands/src/audio/`): an `Sfx` player over Phaser's sound manager with throttling, pitch shift, a remembered mute, a missing-file-safe loader, and a `GameAudio` that turns game events into sounds. Its `audio` spec has the same shape as this one.
- Splat Attack's engine already reports everything that happens, as per-tick events (`lock`, `splat`, `chainEnd`, `gunkHit`, `attack`, `drop`, `meter`, `rinse`, `bomb`, `overtime`, `over`). `MatchScene.tick(state, events, rivalEvents)` hands them to the view, FX, portraits and stats once per engine tick. Moves and turns are not events.
- `src/core/` must stay pure and deterministic; scenes only render. The dev-build debug keys use M for "fill the player's meter".

## Goals / Non-Goals

**Goals:**
- Every moment in the `ASSETS.md` table makes its sound, from data the match already has.
- Reuse Gun Hands' audio code nearly as is, so both games behave the same and fixes carry over.
- Sound can be missing, muted, locked or broken without any effect on play, replays or tests.

**Non-Goals:** music, volume sliders, rival-board sounds beyond its attacks, stereo, any rules change (see proposal).

## Decisions

### 1. Port Gun Hands' `src/audio/` nearly unchanged

`Sfx.js` (player and `getSfx(scene)`), `rules.js` (throttle, jitter, `rateFor`), `storage.js` (mute store) and `available.js` (`import.meta.glob('../assets/sfx/*.wav')`, so a missing WAV just isn't listed) are copied and adapted: config import path, storage key `splat-attack:muted` (the game's own `splat-attack:` prefix; Arcade's key is for scores only), and the chain-pitch rule in place of XP pickups. `muteKey.js` comes over too (Phaser can deliver one keydown twice; the handler ignores a repeated `timeStamp`).

*Alternative:* a shared npm package for both games. Not worth it for two copies yet; the files are small.

### 2. `src/config/audio.js` holds every slug

One `sound({ volume, minIntervalMs, maxVoices, pitchJitter })` per slug, the master volume, `chainPitch: { step, max }` (semitones), the storage key and the toggle's look. Starting values:

- `move` 60 ms / 1 voice / jitter 0.5; `rotate` 60 ms / 1 voice; `land` 50 ms / 2; `splat` 50 ms / 2 / jitter 1; `gunk-crack` 50 ms / 2 / jitter 1; `ui-hover` 80 ms / 1.
- `chain` step 2 semitones, max 12 (a 7-chain reaches the top).
- Everything else 0 ms / 2 voices, volume 1, master 0.8. Gilbert's by-ear pass tunes these.

A unit test checks config slugs = `ASSETS.md` table slugs = WAV files in `src/assets/sfx/`.

### 3. `MatchAudio`: the match's events become sounds

`src/audio/MatchAudio.js` has no Phaser import. `MatchScene` makes one per match (in `begin`) and calls `audio.tick(state, events, rivalEvents)` from its `tick`, beside the view. It reads only, so a replay can't change.

- **Moves and turns**: it keeps the last tick's `{ pairs, col, orientation }`. If `state.pairs` is unchanged and a pair is falling: orientation changed → `rotate`; else column changed → `move`. A new pair (different `pairs`) only resets the memory.
- **Chains**: each `splat` event plays `splat`; if `event.chain >= 2`, also `chain` at `min((chain − 2) × step, max)` semitones. `chainEnd` with `chain >= 4` plays `big-chain`.
- **Gunk**: `gunkHit` with any `cleared` → `gunk-break`, else `gunk-crack`. `drop` → `gunk-drop`.
- **Attack**: `sent > 0` → `attack-send`; else `cancelled > 0` → `gunk-cancel`. Rival `attack` with `sent > 0` → `gunk-incoming`.
- **Meter**: `meter` event whose `meter` equals `RULES.meter.max` while the previous value was below → `meter-full`. `rinse`, `bomb` play their own.
- **Overtime**: the first `overtime` of the match → `overtime`; later ones on the player's side → `gunk-incoming`.
- **Level**: `levelAt(state.pairs, state.startLevel)` higher than last tick → `level-up` (the first tick only records it).
- **End**: on the tick the match is first over: Endless → `game-over`; Ladder by `runner.outcome` → `match-win` / `match-lose` / `match-draw`. The end message shows on that same tick.

Debug ticks (fast-forward, step) go through the same `tick`; throttling keeps fast-forward from flooding.

*Alternative:* emitting sound events from the engine. Rejected: the core stays free of view concerns, and comparing the pair works.

### 4. Flow and menu sounds stay in the scenes

- `match-start` in `MatchScene.startMatch` (not `begin`, so test and debug restarts stay quiet).
- `pause` in `openPause` (one place covers Esc, the touch button, blur and rotation).
- `new-best` when Result opens with `saved.isNew`.
- The click sound lives in each scene's action (Title `start`, ModeSelect `leave`, Ladder and Result `leave`, Pause `resume` / `quit`), after its existing once-only guard. Buttons and keyboard shortcuts call the same action, so Enter, Space and Esc sound the same as the button they stand for, and a double press plays once. Going to the title or quitting is `ui-back`; everything else `ui-click`. Esc that resumes from Pause plays `ui-click`, like RESUME.
- `Button` only plays `ui-hover`, when the mouse moves onto it (its `refresh`, when `PressRule`'s `hover` turns true).
- In-match `TouchButton`s play nothing themselves; the action they cause does.

### 5. Mute: M everywhere, and a toggle on Title and Pause

- `bindMuteKey(scene)` in Title, ModeSelect, Ladder, Match, Pause and Result. While Pause is open Match is paused, so only Pause's handler runs; the shared `timeStamp` guard stops double toggles anyway.
- **Debug keys**: `KeyM: 'meterPlayer'` and `KeyN: 'meterRival'` move to `KeyI` and `KeyO` (K is the "unmapped key" in `e2e/modes.spec.js`), and the on-screen hint changes to `I/O meter you/rival`. `e2e/debug.spec.js` follows.
- `src/ui/SoundToggle.js`: a text button, `SOUND ON` / `SOUND OFF`, in Silkscreen with the outline style, using `PressRule` so touch works the same as buttons. It listens for `MUTE_CHANGED` and unsubscribes on shutdown. Places come from `src/config/layout.js` (`title.sound`, `pause.sound`), per orientation, with a bigger hit area in touch mode (`touch` overrides). Title: the top-right corner, clear of the logo. Pause: under QUIT.

### 6. Loading

`PreloadScene.preload` adds `this.load.audio(slug, url)` for each configured slug in `AVAILABLE_SOUNDS`; `create` builds the `Sfx`, puts it in the registry, and in dev logs `[audio] N missing sound(s): …` once. The WAVs are about 900 KB together, which is fine for a first load next to the art.

## Testing

- Unit: `rules` (throttle, jitter, rate, chain semitones), `storage` (blocked storage), `Sfx` with a fake sound manager (unknown, missing, muted, locked, throttled, voice release, mute events), `MatchAudio` with hand-built events and states (every row of the spec's tables, kick → `rotate` only, spawn silent, level start silent, rival silent except attacks and overtime), and the config ↔ `ASSETS.md` ↔ files check.
- E2E (`e2e/audio.spec.js`): a dev hook lists played slugs (`window.__GAME__` already exists; add the last N `played` results). Covers: loading with no missing warning; a seeded match plays `land`/`splat`; Esc on mode select plays `ui-back`; M mutes and reload keeps it; toggle by touch in portrait; blocked storage; a replay hashes the same muted and unmuted.
- Manual: Gilbert listens to every sound in a real match on desktop and phone and sets volumes.

## Risks / Trade-offs

- **Sounds not heard before shipping** → the manual task is a by-ear pass; volumes live in config, and a sound can be retuned in `/sfx` and re-exported without code changes.
- **Busy chains get loud** (`splat` + `chain` + `gunk-break` + `attack-send` in one tick) → voice caps and the master volume; check in the by-ear pass.
- **Headless Chromium's rare "AudioContext encountered an error"** (seen once in SA-28) could fail a console check → e2e allows that one message in `problems`, as the Gun Hands suite does if it occurs.
- **WSL e2e load**: the full suite already takes ~13 min; `audio.spec.js` adds a few short tests. Run in the background as before.
- **Mobile audio unlock**: iOS needs a gesture; Phaser unlocks on the first touch. Requests before that are dropped by design.
