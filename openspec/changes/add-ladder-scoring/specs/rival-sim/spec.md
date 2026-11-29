## ADDED Requirements

### Requirement: Farming run
`npm run sim -- --farming` SHALL play a finishing bot and a stalling bot of the same profile against `rival1` in Ladder, on the same fixed seeds. The stalling bot SHALL send no gunk; the finishing bot SHALL play its first two Ladder matches as a run. The run SHALL report each bot's average score, match length, points per minute, and splat points per minute before and during overtime, and SHALL pass only when the Ladder's no-farming checks hold. A short version SHALL run in `npm test`.

#### Scenario: Farming passes
- **WHEN** `npm run sim -- --farming` runs with its default seeds
- **THEN** it reports both bots, the stalling bot scores less on average and earns fewer points per minute than the finishing bot, no stall reaches the cutoff, and it exits 0

#### Scenario: Farming fails
- **WHEN** the tunables let the stalling bot outscore the finishing bot
- **THEN** it reports which check failed and exits non-zero
