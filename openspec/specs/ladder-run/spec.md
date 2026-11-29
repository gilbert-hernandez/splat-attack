# ladder-run Specification

## Purpose
The scored Ladder run: laps of five CPU rivals that get harder, a run that ends on the first loss, and a run score built from match points, gunk points and win bonuses, with rising pressure so stalling never pays.

## Requirements

### Requirement: Run of matches
Choosing Ladder SHALL start a new run at lap 1 against `rival1`, with a fresh run seed. After a win, the run SHALL continue against the next rival; after beating `rival5`, it SHALL continue at `rival1` in the next lap. A loss or a draw SHALL end the run. Returning to the title, from a result or from Pause, SHALL end the run; a match left unfinished SHALL add nothing to the run score. There SHALL be no continues. The rival's board SHALL be played by that rival, at that lap.

#### Scenario: Win continues
- **WHEN** the player beats `rival2` in lap 1 and plays on
- **THEN** the next match is against `rival3` in lap 1, and the run score carries over

#### Scenario: New lap
- **WHEN** the player beats `rival5` in lap 1 and plays on
- **THEN** the next match is against `rival1` in lap 2

#### Scenario: Loss ends the run
- **WHEN** the player loses against `rival3`
- **THEN** the run is over, its score is final, and playing again starts a new run at lap 1 against `rival1`

#### Scenario: Draw ends the run
- **WHEN** a Ladder match ends in a draw
- **THEN** the run is over, as after a loss

#### Scenario: Quit mid-match
- **WHEN** the player returns to the title from Pause during the third match of a run
- **THEN** the run ends with the score of the first two matches only

### Requirement: Run seeds
Each match's seed SHALL be derived from the run seed and the match's number in the run, by a pure integer function. The same run seed and the same player inputs SHALL give the same matches, rivals' inputs included, in Node and in browsers.

#### Scenario: Whole run reproduced
- **WHEN** a recorded run's seed and player inputs are played again in Node
- **THEN** every match has the same pieces, rival inputs, outcome and score as in the browser

#### Scenario: Matches differ
- **WHEN** a run plays its first and second match
- **THEN** the two matches have different seeds

### Requirement: Harder laps
In lap *n*, both boards SHALL start at level 1 + (n − 1) × the configured levels per lap, so pairs fall faster from the first pair. The rival's drop delay and action interval SHALL shrink by the configured percent per lap after the first, never below the configured floors. Lap 1 SHALL play exactly as a Ladder match did before laps existed, apart from overtime and scoring.

#### Scenario: Lap 2 starts faster
- **WHEN** a lap 2 match starts
- **THEN** both boards' level and fall speed are those of the lap's starting level, higher than in lap 1

#### Scenario: Rival quicker
- **WHEN** the same rival is met in lap 1 and in lap 3
- **THEN** its drop delay and action interval in lap 3 are shorter, and not below the floors

### Requirement: Run score
The run score SHALL be the sum, over the run's finished matches, of the player's match points plus that match's win bonus, if any. In Ladder, match points SHALL also include the configured points for each gunk the player's attacks make, cancelled gunk included. Endless SHALL NOT pay gunk points. All scoring SHALL use integer math with values from the rules config. Ladder and Endless scores SHALL never be combined.

#### Scenario: Gunk pays in Ladder
- **WHEN** a Ladder chain makes 3 gunk, of which 1 cancels the player's pending gunk
- **THEN** the player gains 3 times the configured gunk points, on top of the splat points

#### Scenario: Known run
- **WHEN** a run of two wins and a loss with known inputs ends
- **THEN** the run score equals the three matches' points plus the two win bonuses

### Requirement: Win bonus
A Ladder win SHALL add a speed bonus and a clean bonus to that match. The speed bonus SHALL start at the configured amount and shrink by the configured amount per second of match time (in ticks, so pauses don't count), reaching 0 no later than overtime's start. The clean bonus SHALL be the configured points per empty visible cell of the player's board when the match ends. In lap *n*, both SHALL be multiplied by 100 + (n − 1) × the configured lap percent, divided by 100 and rounded down. Losses and draws SHALL earn no bonus.

#### Scenario: Quick clean win
- **WHEN** the player wins at 1:00 with 70 empty visible cells in lap 1
- **THEN** the bonus is the speed bonus at 60 seconds plus 70 times the clean points

#### Scenario: Slow win
- **WHEN** the player wins after overtime has started
- **THEN** the speed bonus is 0

#### Scenario: Later lap
- **WHEN** the same win happens in lap 2
- **THEN** both parts of the bonus are raised by the lap percent

### Requirement: Overtime
Once a Ladder match reaches the configured overtime tick, gunk SHALL be added to both boards' pending gunk every configured interval, and the amount added SHALL grow by the configured step as the match goes on, up to the configured most. It SHALL drop and offset like any other pending gunk. Endless SHALL have no overtime.

#### Scenario: Overtime starts
- **WHEN** a Ladder match passes the overtime tick
- **THEN** both boards receive pending gunk at each interval, and the HUD's pending gunk shows it

#### Scenario: Growing pressure
- **WHEN** overtime has run for several intervals
- **THEN** each interval adds more gunk than the first did, up to the most

### Requirement: Ladder result
After a Ladder win, the result SHALL show the lap and rival beaten, the match's breakdown (match points, gunk points, speed and clean bonus) and total, the run score so far, and the next rival with its lap, and its main action SHALL read NEXT RIVAL and start the next match of the run. When a run ends, the result SHALL show RUN OVER, the run's breakdown summed over its matches, the rivals beaten, the lap and rival reached, the run score and the personal best. Its main action SHALL then read PLAY AGAIN and start a new run. The match's rival label SHALL include the lap.

#### Scenario: Between matches
- **WHEN** the player wins a Ladder match
- **THEN** the result shows that match's breakdown, the run score so far and the next rival, and NEXT RIVAL starts that rival

#### Scenario: Run over
- **WHEN** the player loses
- **THEN** the result shows RUN OVER, the run's breakdown, the rivals beaten, the lap and rival reached, the final run score and the best

### Requirement: No farming
Stalling SHALL score worse than playing to win. A stalling bot that never sends gunk SHALL score less, on average over a fixed set of seeds against `rival1`, than a finishing bot of the same profile scores over its first two Ladder matches. The stalling bot SHALL also earn fewer points per minute played than the finishing bot, and overtime SHALL end every stalled match before the sim's cutoff.

#### Scenario: Stalling loses out
- **WHEN** the farming test plays both bots on its fixed seeds
- **THEN** the stalling bot's average score and points per minute are below the finishing bot's, and none of its matches reaches the cutoff
