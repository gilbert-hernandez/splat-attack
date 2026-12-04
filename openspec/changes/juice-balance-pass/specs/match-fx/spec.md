# Spec Delta

## ADDED Requirements

### Requirement: Screen shake
The match view SHALL shake when these happen on the player's board: pending gunk lands (stronger for more gunk), the player's Bomb goes off, a chain step of 3 or more splats (stronger for longer chains), and the board tops out. A new shake SHALL replace a weaker one and never add to it beyond a configured most. The shake SHALL move the boards and everything drawn with them, and SHALL NOT move the HUD. It SHALL be counted in ticks, so it freezes under Pause, and SHALL end with the boards back in place. Events on the rival's board SHALL NOT shake the view.

#### Scenario: Gunk lands
- **WHEN** six gunk land on the player's board
- **THEN** the view shakes, and it shakes harder than when one gunk lands

#### Scenario: HUD steady
- **WHEN** the view shakes
- **THEN** the HUD texts stay where they were

#### Scenario: Rival's chain
- **WHEN** the rival's board makes a chain of 5
- **THEN** the view does not shake

#### Scenario: Back in place
- **WHEN** a shake ends
- **THEN** every board is drawn exactly where the layout puts it

### Requirement: Reduced motion
When the system asks for reduced motion, the view SHALL NOT shake, and score popups and the chain callout SHALL show without moving or growing. Everything else SHALL work as before.

#### Scenario: Reduced motion
- **WHEN** the page runs with reduced motion requested and the player's Bomb goes off
- **THEN** the boards don't move, and the Bomb effect still plays

### Requirement: Score popups
Each chain step that splats on the player's board SHALL show its points, formatted like the score with a leading plus, rising from the splatted groups' center and fading out over a configured number of ticks. Larger points SHALL show in larger text. No more than a configured number SHALL show at once, the oldest giving way. Popups SHALL be counted in ticks, hidden with the boards under Pause, SHALL NOT change the match, and SHALL NOT show on the rival's board.

#### Scenario: Splat points
- **WHEN** a splat on the player's board scores 1,240 points
- **THEN** "+1,240" rises from the splatted group and fades

#### Scenario: Restart
- **WHEN** the player plays again while a popup is showing
- **THEN** the new match starts with no popup showing
