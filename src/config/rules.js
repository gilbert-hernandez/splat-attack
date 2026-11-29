// Rules tunables: anything here affects results, so the engine imports only this file. Pure data,
// integers only. Times are in ticks (60 per second of play).

// Rises with any change to scores, outcomes or rival behavior. Scores and run records compare only
// within one rulesVersion; the stored replays and run fail the tests if a change forgets it.
export const RULES_VERSION = 1;

export const RULES = {
  columns: 7,
  visibleRows: 12,
  hiddenRows: 2,
  colors: 5,
  nextPairs: 2,
  // Fall progress is counted in 1/256 of a row. Speeds must not exceed rowUnits.
  rowUnits: 256,
  // Fall speed at level 1, added per level, and the most it can be (at most softDropSpeed).
  fallSpeed: 8,
  fallSpeedPerLevel: 4,
  maxFallSpeed: 128,
  pairsPerLevel: 10,
  softDropSpeed: 128,
  // Each pair's lock budget: one spent per grounded tick, more per floor kick, never refilled.
  lockBudget: 30,
  floorKickCost: 8,
  settleTicks: 12,
  // How long a splat holds before blobs fall.
  splatTicks: 24,
  groupSize: 4,
  scoring: {
    blobPoints: 20,
    // Per blob past groupSize.
    extraBlobPoints: 15,
    // Added for each color past the first in one chain step.
    colorPercent: 50,
    // Chain step k multiplies by chainPercent * k + chainGrowth * k * (k - 1) percent.
    chainPercent: 100,
    chainGrowth: 25,
    // Per blob that splats on a stain of its own color, added before the color and chain bonuses.
    stainPoints: 10,
  },
  // Gunk sent to the other board in versus. Each chain step adds power; when the chain ends, every
  // powerPerGunk becomes one gunk and the rest is dropped. Gunk cancels the board's own pending gunk
  // first.
  attack: {
    blobPower: 10,
    // Per blob that splats on its own stain, on top of blobPower.
    stainPower: 10,
    // Chain step k multiplies by chainPercent * k + chainGrowth * k * (k - 1) percent.
    chainPercent: 100,
    chainGrowth: 25,
    powerPerGunk: 70,
    // The most gunk one drop puts on a board; the rest waits for the next drop.
    maxDrop: 28,
  },
  // The paint meter. Each chain step k adds (blobFill per blob + stainFill per stain match) * k, up to
  // max. A full meter fires Rinse or Bomb; after firing it doesn't fill until refillPairs pairs spawn.
  meter: {
    max: 100,
    blobFill: 4,
    stainFill: 2,
    refillPairs: 2,
  },
  // The sparring rival (src/ai/sparring.js), the baseline the CPU rivals are measured against: at most
  // one move, rotation or meter use per actEvery ticks, then dropDelay ticks in place before it
  // soft-drops. With a full meter it Rinses once rinseAt gunk is pending, or else Bombs when its stack
  // is within bombRows of the top.
  sparring: {
    actEvery: 6,
    dropDelay: 30,
    rinseAt: 7,
    bombRows: 4,
  },
  // Ladder laps (src/run/run.js): the five rivals make a lap. In lap n both boards start
  // levelsPerLap * (n - 1) levels up, and the rival's actEvery and dropDelay shrink by lapPacePercent
  // per lap after the first, never below the floors. Win bonuses grow by bonusLapPercent per lap.
  ladder: {
    levelsPerLap: 2,
    lapPacePercent: 10,
    minActEvery: 2,
    minDropDelay: 4,
    bonusLapPercent: 50,
  },
  // Ladder scoring on top of splat points. gunkPoints per gunk an attack makes, cancelled included.
  // A win adds speedPoints less speedDecay per decayTicks played (never below 0) plus cleanPoints per
  // empty visible cell of the player's board.
  bonus: {
    gunkPoints: 30,
    speedPoints: 3000,
    speedDecay: 20,
    decayTicks: 60,
    cleanPoints: 20,
  },
  // Ladder overtime (src/core/versus.js): from startTick, every everyTicks both boards get
  // first + step * k pending gunk (k counts earlier intervals), at most max.
  overtime: {
    startTick: 10800,
    everyTicks: 900,
    first: 1,
    step: 1,
    max: 6,
  },
};
