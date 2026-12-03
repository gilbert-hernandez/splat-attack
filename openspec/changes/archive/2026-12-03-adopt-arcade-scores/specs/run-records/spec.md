## MODIFIED Requirements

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
