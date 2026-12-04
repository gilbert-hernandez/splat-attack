# Spec Delta

## ADDED Requirements

### Requirement: Inspiration sound
When a bout of inspiration starts for the rival in a Ladder match, the game SHALL play `rival-inspired`, subject to muting. It SHALL play once per bout and SHALL NOT be throttled away by other sounds.

#### Scenario: Bout starts
- **WHEN** the rival's bout of inspiration starts
- **THEN** `rival-inspired` plays once

#### Scenario: Muted
- **WHEN** sound is muted and a bout starts
- **THEN** nothing plays and the tell still shows
