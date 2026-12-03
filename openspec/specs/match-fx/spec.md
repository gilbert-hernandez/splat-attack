# match-fx Specification

## Purpose
Plays the five delivered effects (burst, chain flash, attack glob, Rinse and Bomb) once at the match events they belong to, without affecting the match.

## Requirements

### Requirement: Effects at their events
Each effect SHALL play once, from its first frame to its last, then disappear:
- the burst on each splatted cell, centered on the cell and tinted that blob's color;
- the chain flash over the splatting group's center on each chain step from the second;
- the attack glob, tinted the sender's paint color, flying from the sender's board to the other board when gunk is sent in a Ladder match, pointing the way it flies;
- the Rinse splash over the pending gunk strip of the board that rinsed;
- the Bomb centered on its 3×3 area, tinted the Bomb's color.

Effects SHALL be drawn on both boards in Ladder, at each board's scale, above the blobs and below the HUD, and SHALL NOT stay on screen after the board leaves their area.

#### Scenario: Splat
- **WHEN** a group of four red blobs splats on the player's board
- **THEN** four red-tinted bursts play, one on each cell

#### Scenario: Chain step
- **WHEN** a chain's third step splats
- **THEN** a chain flash plays over that step's group

#### Scenario: Attack sent
- **WHEN** the rival's chain sends gunk to the player
- **THEN** a glob tinted the rival's color flies from the rival's board toward the player's board, pointing left

#### Scenario: Rinse and Bomb
- **WHEN** the player fires a Rinse and later a Bomb
- **THEN** the splash plays over the player's pending gunk strip, and the Bomb effect covers the cleared 3×3 area

### Requirement: Effects in ticks
Effects SHALL advance with match ticks, not wall-clock time, so they freeze while the match is paused and are hidden with the boards under Pause. Effects SHALL only read events and SHALL NOT change the match, its replay or its score. A new match SHALL start with no effect showing.

#### Scenario: Paused mid-effect
- **WHEN** Pause opens while a burst plays and the player resumes later
- **THEN** the burst continues from the frame it was on

#### Scenario: Replay unchanged
- **WHEN** a recorded match is replayed with effects shown
- **THEN** its final hash equals the recorded one

#### Scenario: Restart
- **WHEN** the player plays again while an effect is still playing
- **THEN** the new match starts with no effect showing and no extra display objects
