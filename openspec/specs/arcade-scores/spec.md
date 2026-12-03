# arcade-scores Specification

## Purpose
How finished runs reach Arcade under Arcade Scores v1: the copied client, the slug and per-rules-version modes, what each recorded entry holds, posting to the Arcade page when framed, the one-time migration of earlier bests, and never letting storage trouble break the game.

## Requirements

### Requirement: Arcade Scores v1 client
The game SHALL store its bests and hand finished runs to Arcade through Arcade Scores v1, using a copy of Arcade's reference client that is identical to its source and keeps the header naming that source and the protocol version. The game's slug SHALL be `splat-attack`, matching the Arcade catalog. Each mode SHALL be named after the run's mode and the rules version, `ladder-r<rulesVersion>` and `endless-r<rulesVersion>`, so scores made under different rules are never compared. The game SHALL NOT read or write `arcade.player` or any other game's key, and SHALL NOT contact a server.

#### Scenario: Copy matches Arcade
- **WHEN** the game's client is compared with Arcade's `resources/js/scores/client/arcade-scores.js`
- **THEN** the two files are byte-for-byte identical

#### Scenario: Mode names
- **WHEN** `rulesVersion` is 1
- **THEN** Ladder runs use mode `ladder-r1` and Endless runs use mode `endless-r1`

### Requirement: Record each finished run
Every recordable run SHALL be recorded exactly once, when it ends, whichever way it ends (loss, draw, top-out, or quit from the pause menu, the ladder screen or the result). The entry SHALL carry the run score, the game version, `timeMs` equal to the ticks played in its finished matches × 1000 / 60 rounded to a whole number, and `stats` holding only numbers: matches played, laps reached, longest chain, gunk sent, ticks played, the run seed and `rulesVersion`. The full run record SHALL NOT be sent; it SHALL stay in the browser as the last run record. A run whose state a debug tool edited SHALL be neither recorded nor saved as a best.

#### Scenario: Ladder loss
- **WHEN** a Ladder run ends in a loss after three matches
- **THEN** one entry for mode `ladder-r1` is queued in `arcade.scores.v1.splat-attack`, with the score shown on the result, `stats.matches` 3 and `timeMs` from the ticks played

#### Scenario: Quit
- **WHEN** the player quits an Endless run from the pause menu
- **THEN** one entry for mode `endless-r1` is queued, and leaving the result afterwards queues nothing more

#### Scenario: Edited run
- **WHEN** a debug key edits the board during a run and the run then ends
- **THEN** nothing is queued and the best is unchanged

### Requirement: Post to Arcade when framed
When the game runs inside a frame on its own origin, each recorded entry SHALL be posted to the parent window as an `arcade:score` message whose `id` matches the queued entry. Standalone, nothing SHALL be posted and the entry SHALL only be queued.

#### Scenario: Framed
- **WHEN** the game is framed by a same-origin page and a run ends
- **THEN** the parent receives one `arcade:score` message with `v` 1, `game` `splat-attack`, the run's mode and score, and the `id` of the newest pending entry

#### Scenario: Standalone
- **WHEN** the game is opened directly and a run ends
- **THEN** the entry is queued and no message is posted

### Requirement: Migrate earlier bests
On start, each earlier best stored as `splat-attack:best:<mode>:r<n>` with a whole-number score SHALL be copied once into the Arcade key as the best of mode `<mode>-r<n>`, unless that mode already has a best there. The migration SHALL keep every other part of the Arcade key, SHALL NOT queue a pending entry or post anything, SHALL NOT write when the Arcade key can't be read or isn't a valid object, and SHALL leave the old keys in place.

#### Scenario: Old Ladder best
- **WHEN** the browser has `splat-attack:best:ladder:r1` with score 12340 and no Arcade key
- **THEN** after the game starts, the mode select shows the Ladder best 12,340, the Arcade key's `ladder-r1` best is 12340, and `pending` is empty

#### Scenario: Arcade best already there
- **WHEN** the browser has an old Ladder best of 12340 and an Arcade `ladder-r1` best of 20000
- **THEN** the Arcade best stays 20000

#### Scenario: Unreadable Arcade key
- **WHEN** the Arcade key holds text that isn't JSON
- **THEN** the migration writes nothing and the game still starts

### Requirement: Never break the game
If storage is missing, blocked or full, or the client rejects an entry, the game SHALL keep running: the result SHALL show the run score with no NEW BEST, and no error SHALL reach the page. NEW BEST SHALL show only when the client reports that the new best was saved.

#### Scenario: Storage blocked
- **WHEN** local storage throws on every access and a run ends
- **THEN** the result shows the run score, no NEW BEST, and the page logs no error
