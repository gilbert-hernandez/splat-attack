# Spec Delta

## MODIFIED Requirements

### Requirement: Result stats and best
The result SHALL show level, pairs, longest chain, gunk sent and time played for the match after a Ladder win, and the same stats for the whole run when a run ends: the longest chain, the gunk sent and the time are totals or maxima over the run, and level and pairs are the last match's. When a Ladder run ends, the result SHALL also show the rivals beaten and the lap and rival reached, naming the rival by its character name. When a run ends in either mode, the result SHALL show the personal best, with NEW BEST when the run beat it.

#### Scenario: Run over
- **WHEN** a Ladder run ends in lap 2 against rival 3
- **THEN** the result shows RUN OVER, 7 rivals beaten, REACHED with lap 2 and BO, the run's stats and the best

#### Scenario: New best
- **WHEN** an Endless run beats the saved best
- **THEN** the result shows GAME OVER, the score and NEW BEST
