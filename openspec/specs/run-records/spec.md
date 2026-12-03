# run-records Specification

## Purpose
Verifiable run records and rules versioning: every finished run is saved as a replayable record that Node can check without trusting the browser, scores compare only within one `rulesVersion`, and personal bests stay on the device.

## Requirements

### Requirement: Rules version
The game SHALL have one integer `rulesVersion`, kept with the rules config and starting at 1. It SHALL rise whenever a change affects scores, outcomes or rival behavior. Scores and records SHALL be compared only within one `rulesVersion`.

#### Scenario: Shown in records
- **WHEN** a run ends
- **THEN** its record carries the current `rulesVersion`

### Requirement: Run record
Every finished run, Ladder or Endless, SHALL produce a JSON run record holding: the record format, the game version, `rulesVersion`, the mode, the run seed, how the run ended (loss, draw, top-out or quit), and per finished match its rival and lap (Ladder), the player's inputs run-length encoded, and its points, gunk points and bonus. It SHALL also hold the run score and stats: matches played, laps reached, longest chain, gunk sent and ticks played. It SHALL NOT hold rival inputs, names, accounts or anything identifying the player. A match whose state was edited by a debug tool SHALL make the run unrecordable.

#### Scenario: Record after a Ladder run
- **WHEN** a Ladder run of three matches ends in a loss
- **THEN** its record has three matches with the player's inputs, ends with `loss`, and claims the run score shown on the result

#### Scenario: Debug edit
- **WHEN** a debug key edits the board during a run
- **THEN** no record is made for that run, and no personal best is saved

### Requirement: Verify a record
`npm run verify -- <file>` SHALL replay a run record in Node, computing the rivals' inputs from the seeds, and recompute every match's points, gunk points, bonus and outcome. It SHALL confirm that each match before the last is a win, that the last ends as the record says, and that the run score matches. It SHALL print the per-match breakdown, and exit 0 when everything matches and non-zero otherwise, naming the first difference. A record with another `rulesVersion` SHALL be rejected as unverifiable by this build, and a malformed record SHALL be rejected with a message.

#### Scenario: Honest record
- **WHEN** `npm run verify -- run.json` runs on a record the game made
- **THEN** it prints the breakdown and exits 0

#### Scenario: Edited score
- **WHEN** a record's claimed score is raised by hand
- **THEN** verify exits non-zero and reports the claimed and recomputed score

#### Scenario: Edited inputs
- **WHEN** a record's inputs are changed so a match the record calls a win is now lost
- **THEN** verify exits non-zero and names that match

#### Scenario: Other rules version
- **WHEN** a record's `rulesVersion` differs from the build's
- **THEN** verify exits non-zero, saying which versions differ

### Requirement: Rules version guard
The stored replays and a stored Ladder run record SHALL keep the `rulesVersion` they were made with. If a change alters one of their results while `rulesVersion` is unchanged, `npm test` SHALL fail and say to bump `rulesVersion`. The stored run record SHALL cover at least two matches with CPU rivals, including a win and a loss.

#### Scenario: Forgotten bump
- **WHEN** a change alters a scoring value and `rulesVersion` is not raised
- **THEN** `npm test` fails, naming the stored replay or run and asking for a `rulesVersion` bump

#### Scenario: Bumped
- **WHEN** `rulesVersion` was raised and `npm run replays` runs
- **THEN** the stored results are rewritten with the new `rulesVersion`, and `npm test` passes

### Requirement: Personal bests
The browser SHALL keep the best run score for each mode and `rulesVersion`, and the last run record, in local storage only, with no network calls of its own. Bests SHALL be stored under the Arcade Scores v1 key `arcade.scores.v1.splat-attack`, one mode per run mode and `rulesVersion`, and bests saved by earlier versions SHALL carry over. If storage can't be read or written, the game SHALL work as if nothing was saved. A best SHALL be saved only for a recordable run.

#### Scenario: New best
- **WHEN** a run ends above the best for its mode and `rulesVersion`
- **THEN** the result shows NEW BEST and the best is saved

#### Scenario: Kept apart
- **WHEN** the player has a Ladder best and finishes an Endless run
- **THEN** the Endless result compares only with the Endless best

#### Scenario: Earlier best kept
- **WHEN** a player who set a Ladder best in an earlier version opens this one
- **THEN** the mode select and the HUD show that best, and a lower run doesn't show NEW BEST

#### Scenario: Storage blocked
- **WHEN** local storage throws
- **THEN** the result still shows the run score, with no best, and nothing fails

### Requirement: Last record in dev builds
Dev builds SHALL expose the current run and the last run record through `window.__GAME__`, and a debug key SHALL download the last run record as a JSON file. Production builds SHALL do neither.

#### Scenario: Download
- **WHEN** a dev build's player presses the record debug key after a run
- **THEN** the browser saves the run record as a JSON file that `npm run verify` accepts
