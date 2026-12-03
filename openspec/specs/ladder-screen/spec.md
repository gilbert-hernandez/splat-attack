# ladder-screen Specification

## Purpose
Shows where the player stands in a Ladder run before each match: the five rivals, who is beaten, who is next and which lap, using the delivered ladder map.

## Requirements

### Requirement: Ladder screen before every Ladder match
Every Ladder match SHALL be preceded by the ladder screen: the first match of a run (from mode select) and each next match (from NEXT RIVAL). Endless SHALL NOT show it. The screen SHALL show the ladder map (`ui_ladder` in landscape, `ui_ladder_portrait` in portrait) with each rival's face in its window, in ladder order. It SHALL show the lap, mark the rivals already beaten in this lap, and highlight the next rival with its name and style name. Faces SHALL be cut from each rival's idle frame at 1×, not scaled.

#### Scenario: First match
- **WHEN** the player picks LADDER on mode select
- **THEN** the ladder screen shows lap 1, no rival beaten, and Dot highlighted as next

#### Scenario: After two wins
- **WHEN** the player beats rival 2 and presses NEXT RIVAL
- **THEN** the ladder screen shows rivals 1 and 2 beaten and Bo highlighted as next

#### Scenario: New lap
- **WHEN** the player beats rival 5 in lap 1 and presses NEXT RIVAL
- **THEN** the ladder screen shows lap 2 with no rival beaten and Dot highlighted

#### Scenario: Rotate
- **WHEN** the window rotates while the ladder screen is open
- **THEN** it switches to the other map and keeps the same marks

### Requirement: Starting the match
The ladder screen SHALL start the highlighted match by its button, Enter, Space or a tap, and SHALL go back to the title on Esc or its back button. Going back from a run in progress SHALL end the run there and save it, as quitting from the result does. Input already held or tapped when the screen opens SHALL be ignored for a short configured delay. The run, its seed and score SHALL be the same as without the screen.

#### Scenario: Start by touch
- **WHEN** the player taps the start button
- **THEN** the match against the highlighted rival starts with the run score carried over

#### Scenario: Mashed input
- **WHEN** the player is still pressing Enter from the result as the ladder screen opens
- **THEN** the screen stays until a new press after the delay

#### Scenario: Back after a win
- **WHEN** the player beat rival 1 and presses Esc on the ladder screen
- **THEN** the title opens and the run is saved with its score
