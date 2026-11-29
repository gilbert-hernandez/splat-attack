# endless-mode Specification

## Purpose
Defines the Endless loop: playing to a top-out with a live score, the result, and playing again.

## Requirements

### Requirement: Live score and level
During a match the score and level SHALL be on screen and equal the engine's values, as the HUD's **Prominent score** and **HUD readouts** require. In Ladder the shown score is the run score live.

#### Scenario: Splat
- **WHEN** a splat scores points
- **THEN** the shown score includes them in the next drawn frame

#### Scenario: Level change
- **WHEN** a pair that starts a new level spawns
- **THEN** the new level is shown

### Requirement: Match ending
When the match ends, the final board or boards SHALL stay on screen with a message for a configured number of ticks, then the result SHALL open once. In Endless the match ends when the board tops out and the message is GAME OVER. In Ladder the match ends when either board tops out, and the message is YOU WIN, YOU LOSE or DRAW.

#### Scenario: Top-out
- **WHEN** the board tops out
- **THEN** the game-over message shows, and the result opens after the configured ticks with no input needed

#### Scenario: Rival tops out
- **WHEN** the rival's board tops out in a Ladder match
- **THEN** YOU WIN shows over the player's board, and the result opens after the configured ticks

#### Scenario: Paused during the message
- **WHEN** the player pauses while the message shows
- **THEN** the result doesn't open until the match resumes

#### Scenario: Quit during the message
- **WHEN** the player quits from Pause while the message shows
- **THEN** the title opens and the result never does

### Requirement: Result
The result SHALL show the mode, final score, level, pairs played, longest chain and time played, laid out and broken down as the game flow's **Result breakdown** and **Result stats and best** require. Time SHALL be counted in engine ticks, so pauses don't count. A Ladder result SHALL also show the outcome (WIN, LOSS or DRAW), the gunk the player sent, the rival played (number and style name) and the lap, and the Ladder run's breakdown as the Ladder result requires. When a run ends, Ladder or Endless, the result SHALL show the run score and the personal best for its mode and `rulesVersion`, with NEW BEST when the run beat it. An Endless result's heading SHALL be GAME OVER.

#### Scenario: Known match
- **WHEN** a match with known inputs ends
- **THEN** the result shows exactly that match's values

#### Scenario: Ladder outcome
- **WHEN** a Ladder match with known inputs ends in a win
- **THEN** the result shows WIN, the player's score, the gunk the player sent, the rival played and the lap

#### Scenario: Endless best
- **WHEN** an Endless match ends above the saved Endless best
- **THEN** the result shows GAME OVER, the score, the new best and NEW BEST

#### Scenario: Endless breakdown
- **WHEN** an Endless match ends with a score of 5,000
- **THEN** the splat points row reads 5,000 and the total reads 5,000

### Requirement: Play again
The result SHALL offer going on in the same mode, by button, Enter or Space, and returning to the title, by button or Esc. After a Ladder win the button SHALL read NEXT RIVAL and start the run's next match. After a run ends it SHALL read PLAY AGAIN and start a new run. Keys and touches SHALL be ignored for a configured time after the result opens, and while held from the match.

#### Scenario: Play again
- **WHEN** the player chooses to play again in Endless, or after a Ladder run ended
- **THEN** a new run starts in the same mode with a new seed, an empty board, score 0 and level 1

#### Scenario: Play again in Ladder
- **WHEN** the player chooses NEXT RIVAL after a Ladder win
- **THEN** the new match is the run's next match, against the next rival, with the run score carried over

#### Scenario: Key held from the match
- **WHEN** a key is still held when the result opens
- **THEN** it doesn't leave the result

#### Scenario: Tapping as the match ends
- **WHEN** a finger taps where a result button appears just after the result opens, or was held there from the match
- **THEN** it doesn't leave the result
