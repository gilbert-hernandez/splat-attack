# Spec Delta

## MODIFIED Requirements

### Requirement: Ladder result
After a Ladder win, the result SHALL show the lap and rival beaten, the match's breakdown (match points, gunk points, speed and clean bonus) and total, the run score so far, and the next rival with its lap, and its main action SHALL read NEXT RIVAL and start the next match of the run. When a run ends, the result SHALL show RUN OVER, the run's breakdown summed over its matches, the rivals beaten, the lap and rival reached, the run score and the personal best. Its main action SHALL then read PLAY AGAIN and start a new run. The match's rival label SHALL include the lap.

#### Scenario: Between matches
- **WHEN** the player wins a Ladder match
- **THEN** the result shows that match's breakdown, the run score so far and the next rival, and NEXT RIVAL starts that rival

#### Scenario: Run over
- **WHEN** the player loses
- **THEN** the result shows RUN OVER, the run's breakdown, the rivals beaten, the lap and rival reached, the final run score and the best
