# rival-inspiration Specification

## Purpose
Makes CPU rivals beatable by people: each rival plays most of a match in a weaker slump, with seeded bouts of inspiration at full strength that the player can see and hear coming.

## Requirements

### Requirement: Slump and inspired moods
A rival SHALL always be in one of two moods. *Inspired*, it SHALL play with its full profile. In a *slump*, it SHALL play with its profile weakened by its slump settings, which SHALL be able to slow its pace by a percentage, flatten how often it settles for weaker moves, play a random move that doesn't top it out on a share of pairs, cap its lookahead, and lower the chain length it holds out for. A match SHALL start in a slump. A mood SHALL take effect from the next pair the rival plans, never mid-pair.

#### Scenario: Starts in a slump
- **WHEN** a Ladder match starts
- **THEN** the rival is in a slump and plans its first pair with its slump settings

#### Scenario: Weaker in a slump
- **WHEN** a rival plays the same 100 seeded matches against the novice bot with inspiration turned off, once always in a slump and once always inspired
- **THEN** it wins fewer matches always in a slump than always inspired

#### Scenario: Mood changes between pairs
- **WHEN** a bout of inspiration starts while the rival's pair is falling
- **THEN** that pair is played to the end with the slump settings, and the next pair uses the full profile

### Requirement: Seeded bouts
Bouts of inspiration SHALL be scheduled from the rival's own seeded stream, counted in pairs the rival spawns: each slump SHALL last a number of pairs drawn from its profile's gap range, and each bout a number of pairs drawn from its length range. In each lap after the first, gaps SHALL shrink by the profile's per-lap percent, never below one pair. The same bot seed SHALL give the same schedule, and the schedule SHALL NOT read the clock or anything the rival can't see.

#### Scenario: Same seed, same bouts
- **WHEN** a match is played twice with the same seeds and inputs
- **THEN** the rival's bouts start and end on the same pairs both times

#### Scenario: Bouts differ between matches
- **WHEN** a rival plays 200 matches with different bot seeds
- **THEN** the pair on which its first bout starts is not the same in every match

#### Scenario: Later laps
- **WHEN** the same rival plays lap 1 and lap 2 with the same bot seed
- **THEN** its slumps in lap 2 are shorter than in lap 1, and none is shorter than one pair

### Requirement: Stronger rivals are inspired more
Over a match, a higher rival SHALL spend at least as large a share of its pairs inspired as the rival below it, as the rival sim reports.

#### Scenario: Inspired share rises
- **WHEN** the novice run reports each rival's average share of pairs inspired
- **THEN** the share never falls from `rival1` to `rival5`

### Requirement: Inspiration is shown
When a bout starts, the game SHALL show an "INSPIRED!" callout over the rival's board, play the `rival-inspired` sound, and tint the rival label in the rival's paint color with a pulse until the bout ends. The callout SHALL fit the rival's board in every layout. The tell SHALL be counted in ticks, so it freezes under Pause, SHALL be hidden with the boards under Pause, and SHALL NOT change the match.

#### Scenario: Bout starts
- **WHEN** the rival's first bout starts in a landscape Ladder match
- **THEN** "INSPIRED!" shows over the rival's board, `rival-inspired` plays, and the rival label pulses in the rival's paint color

#### Scenario: Bout ends
- **WHEN** the bout ends
- **THEN** the label returns to its normal color and the callout is gone

#### Scenario: Portrait
- **WHEN** a bout starts in a portrait Ladder match
- **THEN** the callout fits inside the rival's board and overlaps no HUD item

#### Scenario: Endless
- **WHEN** an Endless match is played
- **THEN** no inspiration tell ever shows
