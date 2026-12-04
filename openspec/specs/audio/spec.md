# audio Specification

## Purpose
Sound effects for Splat Attack: loading the sound pack, which game moments play which sound, throttling and rising chain pitch, mute and its toggle, audio unlock, and the guarantee that sound never affects a match, a replay or the game's stability.

## Requirements

### Requirement: Sound pack loading
The game SHALL load every sound effect file delivered in the sound folder during the loading screen, keyed by its slug (the file name without `.wav`). The set of slugs the game uses SHALL come from configuration and SHALL match the sound list in `ASSETS.md`. A configured slug with no delivered file SHALL be treated as missing; a delivered file whose slug is not configured SHALL be ignored. In development builds the game SHALL log one warning listing the missing slugs.

#### Scenario: Full pack delivered
- **WHEN** the game loads with a file for every configured slug
- **THEN** every configured sound can play and no missing-sound warning is logged

#### Scenario: Pack missing
- **WHEN** the game loads with no sound files at all
- **THEN** the game starts and plays normally, silently, and a development build logs one warning listing every slug

#### Scenario: Sound list kept in step
- **WHEN** a slug is in the configuration but not in the `ASSETS.md` sound list, or the other way round
- **THEN** the unit tests fail

### Requirement: Missing sounds are silent
Requesting a sound that is missing, unknown, muted, or requested before the browser allows audio SHALL play nothing and SHALL NOT throw or interrupt the game.

#### Scenario: Unknown slug
- **WHEN** game code requests a slug that is not configured
- **THEN** nothing plays and the game continues without an error

### Requirement: Sound never changes a match
Sounds SHALL be chosen only from what the match has already done (its events and its state after each tick). Playing, dropping or muting sounds SHALL NOT change any board, score, rival decision, replay or run record.

#### Scenario: Same replay with and without sound
- **WHEN** the same seed and inputs are played once with sound on and once muted
- **THEN** both matches end with the same state hash and the same run record

### Requirement: Match moments play sounds
During a match the game SHALL play these sounds for the player's board (subject to muting and throttling):

| Moment | Sound |
|---|---|
| the falling pair moves one or more columns sideways without turning | `move` |
| the falling pair turns (including a kick or flip) | `rotate` |
| the pair locks | `land` |
| a chain step splats one or more groups | `splat` |
| a chain step of 2 or more splats | `chain`, as well as `splat` |
| a chain of 4 or more steps ends | `big-chain` |
| a splat cracks gunk and clears none | `gunk-crack` |
| a splat clears gunk | `gunk-break` (and not `gunk-crack`) |
| the player's attack sends gunk to the rival | `attack-send` |
| the player's attack only cancels the player's pending gunk | `gunk-cancel` |
| pending gunk lands on the player's board | `gunk-drop` |
| the player's meter becomes full | `meter-full` |
| the player fires Rinse | `rinse` |
| the player's Bomb goes off | `bomb` |
| the player's level goes up during the match | `level-up` |

From the rival's board, only these SHALL play:

| Moment | Sound |
|---|---|
| the rival's attack sends gunk at the player | `gunk-incoming` |
| overtime starts (the match's first overtime gunk) | `overtime` |
| later overtime gunk is added to the player's pending | `gunk-incoming` |

Moving and turning in the same tick SHALL play only `rotate`. A pair that spawns SHALL NOT play `move` or `rotate`. The match's starting level SHALL NOT play `level-up`.

#### Scenario: Two-step chain
- **WHEN** the player's pair locks and starts a chain of 2
- **THEN** `land` plays, then `splat` for step 1, then `splat` and `chain` for step 2, and `big-chain` does not play

#### Scenario: Four-step chain
- **WHEN** a chain of 4 ends on the player's board
- **THEN** `big-chain` plays once, when the chain ends

#### Scenario: Clearing gunk
- **WHEN** one splat cracks some gunk and clears other gunk
- **THEN** `gunk-break` plays and `gunk-crack` does not

#### Scenario: Cancel without sending
- **WHEN** the player's attack is fully used up cancelling pending gunk
- **THEN** `gunk-cancel` plays and `attack-send` does not

#### Scenario: Rival's chain
- **WHEN** the rival splats a chain that sends gunk at the player
- **THEN** `gunk-incoming` plays, and none of `splat`, `chain`, `land` or `attack-send` play for the rival's board

#### Scenario: Overtime
- **WHEN** overtime starts in a Ladder match, and later adds gunk again
- **THEN** `overtime` plays once at the start, and each later overtime gunk plays `gunk-incoming`

#### Scenario: Kick
- **WHEN** a turn is blocked and the pair kicks one column sideways
- **THEN** `rotate` plays and `move` does not

### Requirement: Chain pitch rises
Each chain step of 2 or more SHALL play `chain` one configured pitch step higher than the step before it, starting from the base pitch at step 2, up to a configured maximum.

#### Scenario: Chain of four
- **WHEN** the player makes a chain of 4
- **THEN** `chain` plays at the base pitch on step 2, one step higher on step 3 and two steps higher on step 4

### Requirement: Flow and menu sounds
The game SHALL play these sounds (subject to muting and throttling):

| Moment | Sound |
|---|---|
| a match begins (each Endless run, each Ladder match) | `match-start` |
| the match pauses, by any means | `pause` |
| an Endless match ends (GAME OVER shows) | `game-over` |
| a Ladder match is won, lost or drawn (its end message shows) | `match-win`, `match-lose` or `match-draw` |
| the result screen opens with a new best | `new-best` |
| the mouse pointer moves onto a menu button | `ui-hover` |
| a menu button is chosen that goes forward (START, a mode, RESUME, play again) | `ui-click` |
| a menu button is chosen that goes back (BACK, QUIT, TITLE) | `ui-back` |

A keyboard shortcut for a menu button SHALL play the same sound as that button. Each end-of-match sound SHALL play once per match. Touch buttons in the match (rotate, meter, pause) SHALL NOT play `ui-click`; their actions play their own sounds.

#### Scenario: Ladder win
- **WHEN** the player wins a Ladder match
- **THEN** `match-win` plays once when YOU WIN shows

#### Scenario: Back with Esc
- **WHEN** the player presses Esc on the mode select screen
- **THEN** `ui-back` plays and the title screen opens

#### Scenario: Pause on blur
- **WHEN** the browser window loses focus during a match
- **THEN** the match pauses and `pause` plays once

### Requirement: Frequent sounds are throttled
Each sound SHALL have a configured minimum interval and maximum number of simultaneous plays. A request that comes sooner than the minimum interval after the last accepted play of the same sound, or while that sound already has its maximum number of plays sounding, SHALL be dropped. Sounds configured with pitch jitter SHALL play each accepted request at a random pitch within the configured range.

#### Scenario: Held move key
- **WHEN** the player holds a move key and the pair moves on several ticks inside the `move` minimum interval
- **THEN** only the first of those moves plays `move`

#### Scenario: Voice cap
- **WHEN** a sound is requested while its maximum number of plays are already sounding
- **THEN** the request is dropped and the sounding plays continue

### Requirement: Mute
The player SHALL be able to toggle all sound effects on and off with the M key in every scene, and with a SOUND ON / SOUND OFF toggle on the title screen and the pause screen that works by mouse and by touch in both orientations. The toggle SHALL show the current state. All sounds SHALL play at a configured master volume times their configured per-sound volume. The mute state SHALL be remembered between visits on the same browser. If browser storage is unavailable, the game SHALL still work, default to sound on, and keep the mute state for the current visit.

#### Scenario: Mute with M
- **WHEN** the player presses M during a match
- **THEN** no further sound effects play until the player presses M again, and the match is not otherwise affected

#### Scenario: Mute is remembered
- **WHEN** the player mutes on the title screen and reloads the page
- **THEN** the game starts muted and the title toggle shows SOUND OFF

#### Scenario: Toggle on a phone
- **WHEN** the player taps the toggle on the pause screen in portrait
- **THEN** the sound state flips and the match stays paused

#### Scenario: Storage blocked
- **WHEN** browser storage throws on every access
- **THEN** the game starts with sound on and the mute toggle still works for the visit

### Requirement: Audio unlock
The game SHALL NOT queue sounds requested before the browser allows audio playback. Sounds requested while audio is locked SHALL be dropped, so no burst of old sounds plays when audio unlocks on the first tap, click or key press.

#### Scenario: First tap
- **WHEN** the title screen's hover and other sounds are requested before any input, then the player taps START
- **THEN** none of the earlier requests play, and sounds requested after the unlock play normally

### Requirement: Inspiration sound
When a bout of inspiration starts for the rival in a Ladder match, the game SHALL play `rival-inspired`, subject to muting. It SHALL play once per bout and SHALL NOT be throttled away by other sounds.

#### Scenario: Bout starts
- **WHEN** the rival's bout of inspiration starts
- **THEN** `rival-inspired` plays once

#### Scenario: Muted
- **WHEN** sound is muted and a bout starts
- **THEN** nothing plays and the tell still shows
