# Spec Delta

## ADDED Requirements

### Requirement: Novice bot
The sim SHALL have a novice bot that stands in for a first-time player. It SHALL play the player's board through the same input a player uses, see only what a player sees, plan only the falling pair, act more slowly than the sparring rival, and play a seeded random legal placement instead of its best one on a configured share of pairs. It SHALL be reproducible from its seed and SHALL NOT appear in the game.

#### Scenario: Mistakes
- **WHEN** the novice plays 100 pairs with a configured mistake share of 25%
- **THEN** between 15 and 35 of its placements are not its best-rated one

#### Scenario: Reproducible
- **WHEN** the novice plays the same match twice with the same seeds
- **THEN** both matches are identical

### Requirement: Novice run
`npm run sim -- --novice` SHALL play the novice on the player's board against each rival from `rival1` to `rival5`, with each rival's variety and moods on, in lap 1, on a fixed list of seeds, 100 matches per rival by default. For each rival it SHALL report the novice's win rate, the average and median match length, and the rival's average share of pairs inspired. With `--quick` it SHALL play 20 matches per rival.

#### Scenario: Default novice run
- **WHEN** a developer runs `npm run sim -- --novice`
- **THEN** it plays 100 matches against each of the five rivals and prints the win rate, lengths and inspired share for each

### Requirement: Novice checks
The novice run SHALL check that:
- the novice's win rate falls from each rival to the next, from `rival1` to `rival5`;
- it lies within each rival's configured target band, starting at 55–80% against `rival1`, 40–65% against `rival2`, 25–50% against `rival3`, 15–40% against `rival4` and 5–25% against `rival5`;
- the median match length against every rival is between 90 and 240 seconds of play.

It SHALL exit non-zero and name each failing check and rival. With `--quick` it SHALL check only the falling order. The target bands SHALL be configuration, so playtests can move them.

#### Scenario: Rookie too strong
- **WHEN** the novice wins fewer than 55% of its matches against `rival1`
- **THEN** `npm run sim -- --novice` exits non-zero naming `rival1` and its target band

#### Scenario: Matches too long
- **WHEN** the median novice match against `rival2` lasts longer than 240 seconds
- **THEN** the run exits non-zero naming `rival2` and the length check

## MODIFIED Requirements

### Requirement: Pass checks
The sim SHALL check that every rival from `rival2` to `rival5` wins at least 55% of its matches against the rival below it. `rival1` against the sparring rival SHALL be reported but not checked: `rival1` is held to the novice run's band instead, because the sparring rival plays better than a first-time player. With `--quick`, it SHALL play 20 matches per pairing and check only that each rival from `rival2` to `rival5` wins more than half of its matches against the one below. The sim SHALL exit non-zero and name each failing check when a check fails, and SHALL skip checks for pairings it didn't play.

#### Scenario: Strength order broken
- **WHEN** a change makes `rival3` win fewer than 55% of its matches against `rival2`
- **THEN** `npm run sim` exits non-zero naming that pairing

#### Scenario: Quick run
- **WHEN** a developer runs `npm run sim -- --quick`
- **THEN** it plays 20 matches per default pairing, checks the order only, and exits zero when the order holds

#### Scenario: Sparring pairing reported only
- **WHEN** `rival1` wins 8% of its matches against the sparring rival
- **THEN** the report shows that pairing and no check fails for it


### Requirement: Report
For each pairing, the sim SHALL report:
- win, loss, draw and cut-off rates
- average and median match length in seconds of play
- longest chain and average longest chain
- average score and score spread
- attacks sent, average gunk per attack, stain matches per splat, Rinses and Bombs
- each bot's average share of pairs inspired, for a CPU rival
- each bot's most work units in one tick, and its p99.9 and worst milliseconds per tick, as information only

#### Scenario: Report printed
- **WHEN** a sim run finishes
- **THEN** a table with every listed value for every pairing is printed
