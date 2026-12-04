# Spec Delta

## MODIFIED Requirements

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
