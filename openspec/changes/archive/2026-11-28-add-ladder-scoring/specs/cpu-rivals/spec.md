## MODIFIED Requirements

### Requirement: Rival pace
A rival SHALL move or rotate at most once per its action interval, and SHALL soft-drop only once the pair is in place and its drop delay has passed. A meter fire SHALL count as an action. The action interval and drop delay SHALL be its profile's in lap 1, shortened in later laps by the Ladder's per-lap percent, never below the configured floors.

#### Scenario: Paced
- **WHEN** a rival plays a pair
- **THEN** its moves and rotations are at least its action interval apart, and it soft-drops only after its drop delay with the pair in place

#### Scenario: Paced faster in later laps
- **WHEN** a rival plays a pair in lap 2
- **THEN** its action interval and drop delay are the lap 2 values, shorter than its profile's and not below the floors

## REMOVED Requirements

### Requirement: Ladder rival climb
**Reason**: Ladder is now a scored run. A loss or draw ends the run instead of meeting the same rival again, and the climb runs in laps.
**Migration**: The `ladder-run` capability's **Run of matches** requirement replaces it, covering the climb, wrapping into the next lap, the run ending and returning to the title.
