# Spec Delta

## MODIFIED Requirements

### Requirement: Five rival profiles
There SHALL be five CPU rivals, `rival1` to `rival5`, each with a style name and a profile in configuration. A profile SHALL set its pace, its lookahead in visible pairs, its work budget per tick, its evaluation weights, how often it settles for a weaker move, its meter habits, the ranges its per-match persona is drawn from, how likely it is to start with each plan, how strongly it adapts during a match, and its mood settings: its slump settings, the ranges its slumps and bouts of inspiration are drawn from, and how much its slumps shrink per lap. No rival SHALL have a scripted move list.

#### Scenario: Distinct styles
- **WHEN** each rival, with its variety on, plays the same 20 seeded matches against the sparring rival
- **THEN** the rivals differ in a way the sim reports. The Rusher sends gunk in more, smaller attacks than the Builder, the Builder's average longest chain is longer than the Rusher's, and the Painter makes more stain matches per splat than the Rookie

#### Scenario: Lookahead limit
- **WHEN** a profile's lookahead is larger than the number of preview pairs
- **THEN** loading the profiles fails with an error naming the rival

#### Scenario: Persona range out of bounds
- **WHEN** a profile's persona range is empty, or its plan weights don't add up to 100
- **THEN** loading the profiles fails with an error naming the rival

#### Scenario: Mood settings out of bounds
- **WHEN** a profile's slump or bout range is empty or below one pair, or a slump setting would make the rival stronger than its full profile
- **THEN** loading the profiles fails with an error naming the rival

### Requirement: Rival pace
A rival SHALL move or rotate at most once per its action interval, and SHALL soft-drop only once the pair is in place and its drop delay has passed. A meter fire SHALL count as an action. The action interval and drop delay SHALL be its profile's in lap 1, shortened in later laps by the Ladder's per-lap percent, never below the configured floors. In a slump, both SHALL then be lengthened by the profile's slump pace percent.

#### Scenario: Paced
- **WHEN** a rival plays a pair
- **THEN** its moves and rotations are at least its action interval apart, and it soft-drops only after its drop delay with the pair in place

#### Scenario: Paced faster in later laps
- **WHEN** a rival plays a pair in lap 2
- **THEN** its action interval and drop delay are the lap 2 values, shorter than its profile's and not below the floors

#### Scenario: Slower in a slump
- **WHEN** a rival plays a pair in a slump
- **THEN** its action interval and drop delay are its lap's values lengthened by its slump pace percent
