# Spec Delta

## MODIFIED Requirements

### Requirement: Next rival or play again
After a Ladder win, the result's main action SHALL read NEXT RIVAL and the result SHALL name the next rival with its lap, saying so when a new lap starts. NEXT RIVAL SHALL open the ladder screen for that match, which then starts it. When a run ends, the main action SHALL read PLAY AGAIN; in Ladder it SHALL open the ladder screen for a new run, and in Endless start a new run directly. Both SHALL work by button, Enter, Space and touch.

#### Scenario: Next rival
- **WHEN** the player beats rival 2 in lap 1
- **THEN** the result names rival 3 of lap 1, NEXT RIVAL opens the ladder screen with rival 3 highlighted, and starting from there plays that match with the run score carried over

#### Scenario: New lap
- **WHEN** the player beats rival 5 in lap 1
- **THEN** the result names rival 1 of lap 2 and says a new lap starts

#### Scenario: Run over
- **WHEN** a Ladder run has ended
- **THEN** the main action reads PLAY AGAIN and opens the ladder screen for a new run at lap 1

#### Scenario: Endless again
- **WHEN** an Endless run has ended
- **THEN** PLAY AGAIN starts a new Endless match directly
