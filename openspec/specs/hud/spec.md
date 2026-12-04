# hud Specification

## Purpose
Defines the match HUD: the prominent score, match points, mode, level, personal best and chain readout, and where they sit in each orientation and input mode.

## Requirements

### Requirement: Prominent score
During a match the HUD SHALL show the score in the largest text on screen. In Ladder the score SHALL be the run score live: the run score of the finished matches plus the current match's board score. The current match's board score SHALL show under it in smaller text. In Endless the score SHALL be the board's score. Every shown value SHALL equal the engine's value in the next drawn frame.

#### Scenario: Ladder run score
- **WHEN** a Ladder run with 4,000 points from finished matches is in a match whose board score is 600
- **THEN** the HUD shows 4,600 as the score and 600 as the match points

#### Scenario: First match
- **WHEN** the first Ladder match of a run starts
- **THEN** the score and the match points are both 0

#### Scenario: Endless
- **WHEN** an Endless splat scores points
- **THEN** the score shows them in the next drawn frame, and no match points line is shown

### Requirement: HUD readouts
The HUD SHALL also show the mode, the current level, and the personal best for the mode and the current `rulesVersion`, or an empty best when there is none. The best SHALL NOT change during a match.

#### Scenario: Level change
- **WHEN** a pair that starts a new level spawns
- **THEN** the HUD shows the new level

#### Scenario: Best shown
- **WHEN** a match starts with a saved Endless best of 9,800
- **THEN** the HUD shows BEST 9,800

#### Scenario: No best
- **WHEN** a match starts with no saved best for the mode, or local storage can't be read
- **THEN** the HUD shows an empty best and nothing fails

### Requirement: Chain readout
From the second step of a chain on the player's board, a readout over the top of the player's board SHALL show the chain's step count, updating on each step. On each step it SHALL punch in, starting larger and settling to its size over a few ticks. Its size and color SHALL step up as the chain grows, by configured steps, from 2 to 5 or more. It SHALL stay for a configured number of ticks after the chain ends, then hide. Its timing SHALL be counted in ticks, so pausing freezes it. A chain of one step SHALL show no readout.

#### Scenario: Three-step chain
- **WHEN** the player's chain reaches its third step
- **THEN** the readout shows a chain of 3 and punches in

#### Scenario: Growing chain
- **WHEN** the player's chain goes from step 2 to step 5
- **THEN** the readout at step 5 is larger than at step 2 and in a different color

#### Scenario: Chain ends
- **WHEN** a chain ends and the configured ticks pass
- **THEN** the readout is hidden

#### Scenario: Single splat
- **WHEN** a splat starts no chain
- **THEN** no readout shows

### Requirement: HUD placement
In landscape the HUD SHALL sit between the boards in Ladder and beside the board in Endless. In portrait it SHALL fill the reserved HUD area. In every orientation, input mode and match mode, the HUD texts, score panel and chain readout area SHALL stay on screen and SHALL NOT overlap each other, the boards, the next pairs, the meters, the pending gunk, the rival label or the touch buttons. The chain readout MAY sit over the player's board.

#### Scenario: Every layout
- **WHEN** the layout test checks landscape keyboard, landscape touch and portrait at every height, in Ladder and Endless
- **THEN** no HUD item overlaps another item or leaves the screen

#### Scenario: Rotating
- **WHEN** the screen rotates during a match
- **THEN** the HUD moves to the new layout and keeps its values
