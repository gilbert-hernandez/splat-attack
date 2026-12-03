# match-scenery Specification

## Purpose
Defines what is drawn behind and around the boards (each match's wall, the board frames and the HUD plates) and how pixel art is scaled so it never blurs or smears.

## Requirements

### Requirement: Match wall
Every match SHALL draw an opaque wall behind everything else. A Ladder match SHALL use its rival's wall (`bg_wall1` for rival 1 to `bg_wall5` for rival 5), and an Endless match the wall set in configuration. Portrait SHALL use the wall's portrait version, centered and cropped equally at the top and bottom to the screen's height. Rotating SHALL switch versions without restarting the match.

#### Scenario: Ladder rival 3
- **WHEN** a Ladder match against rival 3 starts in landscape
- **THEN** the wall `bg_wall3` fills the screen behind the boards

#### Scenario: Portrait at the shortest height
- **WHEN** a match runs in portrait at 360×640
- **THEN** `bg_wall<n>_portrait` fills the screen, with equal amounts cropped from its top and bottom

#### Scenario: Pause
- **WHEN** Pause is open
- **THEN** the wall stays hidden under Pause's opaque backdrop, like the boards

### Requirement: Board frames
Each board's frame SHALL be drawn over the board's edge, offset by the frame's border, at the board's scale, on the player's board with the player frame and on the rival's board with the rival frame.

#### Scenario: Landscape Ladder
- **WHEN** a Ladder match runs at 960×540
- **THEN** the player frame's top-left is 8 px up and left of the player's board, and the rival frame's top-left is 8 px up and left of the rival's board

### Requirement: Pixel-clean scaling
Art SHALL be drawn with nearest-neighbor filtering. A sprite or image SHALL be drawn at a whole-number scale of its art, except boards drawn at half scale and whole screens scaled to fit the window. A plate that must fill a layout box of a different size (the score panel and the result panels) SHALL be stretched with fixed corners and edges and a stretched middle (nine-slice), with the border sizes set in configuration. Plain non-uniform scaling SHALL NOT be used for delivered art.

#### Scenario: Score panel
- **WHEN** the HUD's score panel box differs from the 200×64 art
- **THEN** the panel's corners and top stripe keep their art size and only the middle stretches

#### Scenario: Result panel
- **WHEN** the result opens in landscape or portrait
- **THEN** the panel fills its layout box with corners, edges and stripe at art size
