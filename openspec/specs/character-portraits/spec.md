# character-portraits Specification

## Purpose
Shows the player's painter, Kit, and the current rival during landscape matches, and makes them react to what happens on their boards.

## Requirements

### Requirement: Portraits in landscape matches
In landscape, a Ladder match SHALL show Kit's portrait and the current rival's portrait side by side in the column between the boards, below the HUD. An Endless match SHALL show Kit's portrait beside the player's board. Portraits SHALL be drawn at 1× or 2×, SHALL NOT overlap the boards, the next boxes, the HUD, the meters, the pending gunk, the rival label or the touch buttons, and SHALL NOT be flipped. In portrait, no portrait SHALL be shown during a match. Pause SHALL hide them.

#### Scenario: Ladder in landscape
- **WHEN** a Ladder match against rival 2 runs at 960×540
- **THEN** Kit's and Vex's portraits show between the boards and overlap nothing

#### Scenario: Touch layout
- **WHEN** a Ladder match runs in landscape touch mode
- **THEN** the portraits are on screen and overlap nothing

#### Scenario: Portrait orientation
- **WHEN** the screen rotates to portrait mid-match
- **THEN** no character portrait is shown

### Requirement: Portrait reactions
Each portrait SHALL loop its idle animation. It SHALL play its attack animation when its side sends gunk, and its hurt animation when gunk drops onto its side's board. When the match ends, the winner SHALL play win and the loser lose; on a draw, or when an Endless match tops out, Kit SHALL play lose. Attack, hurt, win and lose SHALL play once and hold their last frame, then return to idle (attack and hurt) or hold until the result opens (win and lose). A newer reaction SHALL replace one still playing. Reactions SHALL be counted in ticks, so they freeze under Pause, and SHALL NOT affect the match.

#### Scenario: Player attacks
- **WHEN** the player's chain sends gunk to the rival
- **THEN** Kit plays attack and then idles again

#### Scenario: Gunk lands
- **WHEN** gunk drops onto the rival's board
- **THEN** the rival plays hurt

#### Scenario: Player wins
- **WHEN** the rival tops out
- **THEN** Kit plays win, the rival plays lose, and both hold their last frame until the result opens

#### Scenario: Replay unchanged
- **WHEN** a recorded match is replayed with portraits shown
- **THEN** its final hash equals the recorded one
