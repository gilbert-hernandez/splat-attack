# Spec Delta

## MODIFIED Requirements

### Requirement: Meter display
Each board SHALL show its meter's fill, in portrait and landscape and in both input modes, matching the engine's meter in the next drawn frame. The fill SHALL be drawn under the meter frame, inset as the art specifies. A meter box shorter than the frame art SHALL show the fill alone, without the frame. A full meter SHALL look different from one that isn't full: with the delivered fill art it SHALL pulse, counted in ticks; with the placeholder it SHALL be tinted. In touch mode the meter button SHALL show whether the meter is full. While the choice is open, a panel SHALL name the options, and the Bomb target SHALL be outlined on the player's board. While the meter art is missing, placeholders of the declared sizes SHALL stand in.

#### Scenario: Filling
- **WHEN** the player's splat fills the meter
- **THEN** the player's meter shows the new fill in the next drawn frame

#### Scenario: Rival meter
- **WHEN** the rival fires its meter in a Ladder match
- **THEN** the rival's meter shows empty in the next drawn frame

#### Scenario: Thin portrait meter
- **WHEN** a Ladder match runs in portrait
- **THEN** the rival's 6 px meter shows its fill without the frame art

#### Scenario: Full meter
- **WHEN** the player's meter is full with the delivered art
- **THEN** the fill pulses until the meter is fired, and stops while paused

#### Scenario: Target outline
- **WHEN** the choice is open and the player moves the pair
- **THEN** the outlined 3×3 area follows the pivot's column and matches where the Bomb would go off
