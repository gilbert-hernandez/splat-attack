# game-flow Specification

## Purpose
Defines the loop from the title to play again: mode select with bests, pause hiding the boards, the result's breakdown and stats, moving on to the next rival or a new run, and a clean restart.

## Requirements

### Requirement: Mode select bests
Mode select SHALL show, with each mode, that mode's personal best for the current `rulesVersion`, or a no-best message when there is none or storage can't be read.

#### Scenario: Bests shown
- **WHEN** mode select opens with a Ladder best of 12,340 and no Endless best
- **THEN** Ladder shows BEST 12,340 and Endless shows the no-best message

#### Scenario: Updated after a run
- **WHEN** a run sets a new best and the player returns to mode select
- **THEN** that mode shows the new best

### Requirement: Score format
Every score shown in the HUD, the result and mode select SHALL group its digits in threes with commas.

#### Scenario: Large score
- **WHEN** a score of 1234567 is shown
- **THEN** it reads 1,234,567

### Requirement: Pause hides the boards
While Pause is open, the player's and rival's boards, the next pairs, the ghost, the Bomb target and the meter choice SHALL be hidden, and the pause backdrop SHALL be opaque. On resume the boards, next pairs and ghost SHALL show again exactly as they were; the meter choice stays closed, since pausing closes it. This SHALL hold however Pause opened: the key, the button, rotating or losing focus.

#### Scenario: Paused
- **WHEN** the player opens Pause mid-match
- **THEN** no blob, gunk, stain or next pair of either board is visible

#### Scenario: Resumed
- **WHEN** the player resumes
- **THEN** both boards and the next pairs are shown as they were before Pause, and the match continues from the same tick

#### Scenario: Paused by rotating
- **WHEN** a phone rotates mid-match and Pause opens
- **THEN** the boards are hidden until the match resumes

### Requirement: Result breakdown
The result SHALL show its numbers as rows, each a label and a value. It SHALL show a breakdown of splat points, gunk points, speed bonus and clean bonus that adds up exactly to the total it shows. After a Ladder win the breakdown and total SHALL be that match's, and the result SHALL also show the run score so far. When a run ends, the breakdown SHALL be summed over every match of the run, and the total SHALL be the run score. Endless SHALL show its gunk and bonus rows as 0 or leave them out.

#### Scenario: Match breakdown
- **WHEN** a Ladder match is won with 1,800 splat points, 120 gunk points, a 400 speed bonus and a 350 clean bonus
- **THEN** those four rows show, the match total reads 2,670, and the run score so far is shown

#### Scenario: Run breakdown
- **WHEN** a Ladder run of two wins and a loss ends
- **THEN** each breakdown row is the sum over the three matches, and the total equals the run score

### Requirement: Result stats and best
The result SHALL show level, pairs, longest chain, gunk sent and time played for the match after a Ladder win, and the same stats for the whole run when a run ends: the longest chain, the gunk sent and the time are totals or maxima over the run, and level and pairs are the last match's. When a Ladder run ends, the result SHALL also show the rivals beaten and the lap and rival reached, naming the rival by its character name. When a run ends in either mode, the result SHALL show the personal best, with NEW BEST when the run beat it.

#### Scenario: Run over
- **WHEN** a Ladder run ends in lap 2 against rival 3
- **THEN** the result shows RUN OVER, 7 rivals beaten, REACHED with lap 2 and BO, the run's stats and the best

#### Scenario: New best
- **WHEN** an Endless run beats the saved best
- **THEN** the result shows GAME OVER, the score and NEW BEST

### Requirement: Next rival or play again
After a Ladder win, the result's main action SHALL read NEXT RIVAL and the result SHALL name the next rival with its lap, saying so when a new lap starts. NEXT RIVAL SHALL open the ladder screen for that match, which then starts it. When a run ends, the main action SHALL read PLAY AGAIN; in Ladder it SHALL open the ladder screen for a new run, and in Endless start a new run directly. Both SHALL work by button, Enter, Space and touch.

#### Scenario: Next rival
- **WHEN** the player beats rival 2 in lap 1
- **THEN** the result names rival 3 of lap 1, NEXT RIVAL opens the ladder screen with rival 3 highlighted, and starting from there plays that match with the run score carried over

#### Scenario: New lap
- **WHEN** the player beats rival 5 in lap 1
- **THEN** the result names rival 1 of lap 2 and says a new lap starts

#### Scenario: Run over
- **WHEN** a Ladder run has ended
- **THEN** the main action reads PLAY AGAIN and opens the ladder screen for a new run at lap 1

#### Scenario: Endless again
- **WHEN** an Endless run has ended
- **THEN** PLAY AGAIN starts a new Endless match directly

### Requirement: Clean restart
Playing again after a run ends, or quitting to the title and starting a new run, SHALL start a session that keeps nothing from the previous one except personal bests and the input mode. The new session SHALL have a new seed, score 0, empty meters, no pending gunk, the meter choice closed, and no end message or chain readout showing. The number of layout listeners, focus and visibility listeners, keyboard listeners, display objects and running scenes SHALL be the same at the start of every session.

#### Scenario: Several runs in a row
- **WHEN** the player plays three runs back to back, each ending in a result and PLAY AGAIN
- **THEN** each new match starts at score 0 with a different seed, and the listener, display-object and scene counts match those of the first match

#### Scenario: Quit and start again
- **WHEN** the player quits from Pause with the meter full and gunk pending, then starts a new run
- **THEN** the new match has an empty meter, no pending gunk and the choice closed
