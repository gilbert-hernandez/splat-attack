// `npm run sim` settings. Tooling, not rules: nothing here changes how a match plays.
export const SIM = {
  // A match still running after this many ticks (10 minutes of play) is cut off.
  maxTicks: 36000,
  // Matches per pairing: the full run and `--quick`.
  matches: 100,
  quickMatches: 20,
  firstSeed: 1,
  // Pass checks, as win percentages of all matches in a pairing (draws and cut-offs count as not won).
  // Each rival must win at least neighborPercent against the rival below it. `--quick` checks only more
  // than quickPercent. rival1 against the sparring rival is reported but not checked (SA-15): rival1 is
  // tuned to the novice band instead, and the sparring rival plays better than a first-time player.
  neighborPercent: 55,
  quickPercent: 50,
  maxWorkers: 4,
  // `--variety`: bot seeds per rival (firstBotSeed, firstBotSeed + 1, ...) on one piece seed, and the
  // checks. distinctPercent and overlapPercent are the opening targets (the quick run checks only
  // those); winBand is in percentage points from the plain baseline; scoreBandPercent bounds the
  // opponent's points per minute of play, and spreadPercent the standard deviation of its score, as
  // percentages of the plain baseline's.
  variety: {
    matches: 200,
    firstBotSeed: 1000,
    distinctPercent: 95,
    overlapPercent: 50,
    winBand: 10,
    scoreBandPercent: 15,
    spreadPercent: 125,
  },
  // `--farming`: seeds (and --quick seeds, also run by npm test), and the CPU profile both farming bots
  // play with. The checks are the Ladder's no-farming rules.
  farming: {
    matches: 40,
    quickMatches: 4,
    player: 'rival3',
  },
  // `--novice` (SA-15): the novice bot (src/ai/novice.js), a stand-in for a first-time player, plays
  // the player's board against each rival in lap 1, variety and moods on. Its pace is slower than the
  // sparring rival's, and it plays mistakePercent of pairs at random. Checks: its win rate falls from
  // rival to rival, lies in each rival's band ([min, max] percent, rival1 first), and the median match
  // lasts minSeconds to maxSeconds of play (90 s: a first-timer loses quickly to the top two rivals). Playtests move the bands; `--quick` checks the order only.
  novice: {
    matches: 100,
    quickMatches: 50,
    firstBotSeed: 5000,
    bot: { actEvery: 10, dropDelay: 40, mistakePercent: 25, rinseAt: 7, bombRows: 4 },
    bands: [
      [55, 80],
      [40, 65],
      [25, 50],
      [15, 40],
      [5, 25],
    ],
    minSeconds: 90,
    maxSeconds: 240,
  },
  // `--scores` (SA-32): the player bots (rival profiles, variety off), seeds per mode (default and
  // --quick), and the caps: a match running past maxTicks (20 minutes of play) or a Ladder run past
  // maxMatches (three laps) is cut, and the report counts it as capped.
  scores: {
    matches: 20,
    quickMatches: 4,
    bots: ['rival3', 'rival5'],
    maxTicks: 72000,
    maxMatches: 15,
  },
};
