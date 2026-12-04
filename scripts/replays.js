// `npm run replays`: replays the stored inputs and rewrites their expected results, after an
// intended rules change. Missing replays are made; `npm run replays -- --generate` remakes them all.
// It also remakes the stored Ladder run record (tests/core/runs/ladder.json), whose player is a bot,
// so it covers the CPU rivals too. A stored result that changed while its file's rulesVersion is
// still RULES_VERSION means the bump was forgotten: nothing is written and it exits 1.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createSparring, greedyInput, planPair, sparringInput } from '../src/ai/sparring.js';
import { RULES, RULES_VERSION } from '../src/config/rules.js';
import { createState, step } from '../src/core/engine.js';
import { createReplay, packInputs, recordInput } from '../src/core/replay.js';
import { nextInt } from '../src/core/rng.js';
import { createVersus, stepVersus } from '../src/core/versus.js';
import { playRun } from '../src/run/play.js';
import { runRecord } from '../src/run/record.js';
import { createRun } from '../src/run/run.js';
import { verifyRecord } from '../src/run/verify.js';
import { firstDifference, replayResult } from './replayResult.js';

const DIR = new URL('../tests/core/replays/', import.meta.url);
const RUN_FILE = new URL('../tests/core/runs/ladder.json', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const MAX_TICKS = 60000;

/** Records a match until it ends or `stop` says so. `pick` chooses each tick's input. */
function record(seed, pick, stop = (_state) => false) {
  const replay = createReplay(seed);
  const state = createState(seed);
  while (state.phase !== 'over' && state.tick < MAX_TICKS && !stop(state)) {
    const input = pick(state);
    recordInput(replay, state, input);
    step(state, input);
  }
  return replay;
}

function random(seed) {
  let rng = seed + 1000;
  return record(seed, () => {
    const draw = nextInt(rng, 32);
    rng = draw.rng;
    return draw.value;
  });
}

function greedy(seed, stop) {
  let plan = null;
  let queue = null;
  return record(
    seed,
    (state) => {
      if (state.phase !== 'falling') return 0;
      // A new pair came in when the queue moved on.
      const current = JSON.stringify(state.queue);
      if (queue !== current) {
        queue = current;
        plan = planPair(state);
      }
      return greedyInput(state, plan);
    },
    stop,
  );
}

/** A versus match: an unpaced sparring player against the paced sparring rival. */
function versus(seed) {
  const replay = createReplay(seed, true);
  const match = createVersus(seed);
  const player = createSparring({ actEvery: 1, dropDelay: 0 });
  const rival = createSparring(RULES.sparring);
  while (match.outcome === null && match.tick < MAX_TICKS) {
    const inputs = [sparringInput(player, match.boards[0]), sparringInput(rival, match.boards[1])];
    recordInput(replay, match, packInputs(...inputs));
    stepVersus(match, ...inputs);
  }
  return replay;
}

/**
 * The stored Ladder run: the unpaced sparring player against the CPU rivals, from the first seed
 * whose run has two or three matches, a win and ends in a loss.
 */
function ladderRun() {
  const player = () => {
    const bot = createSparring({ actEvery: 1, dropDelay: 0 });
    return (board) => sparringInput(bot, board);
  };
  // Up to 2000 seeds: since SA-15's slumps, the unpaced player rarely loses within three matches.
  for (let seed = 1; seed <= 2000; seed++) {
    const record = runRecord(playRun(createRun('ladder', seed), player, { maxMatches: 3 }), version);
    if (record?.end === 'loss' && record.matches.some((m) => m.outcome === 'win')) return record;
  }
  throw new Error('No seed gives a suitable Ladder run');
}

/** The first seed whose replay passes. */
function find(make, accept) {
  for (let seed = 1; seed <= 500; seed++) {
    const replay = make(seed);
    if (accept(replayResult(replay))) return replay;
  }
  throw new Error('No seed gives a suitable replay');
}

const GENERATORS = {
  versus: () => find(versus, (r) => r.outcome === 'win' && r.cracks > 0 && r.clears > 0 && r.rinses > 0 && r.bombs > 0),
  random: () => find(random, (r) => r.phase === 'over' && r.score > 0),
  greedy: () =>
    find(
      (seed) => greedy(seed, (s) => s.tick >= 6000),
      (r) => r.longestChain >= 3,
    ),
  'mid-chain': () =>
    find(
      (seed) => greedy(seed, (s) => s.tick >= 6000 || (s.phase === 'splatting' && s.chain >= 2)),
      (r) => r.phase === 'splatting' && r.chain >= 2,
    ),
};

const generate = process.argv.includes('--generate');
mkdirSync(DIR, { recursive: true });

/** Stored files whose results changed under the same rules version. */
const forgotten = [];
const planned = Object.entries(GENERATORS).map(([name, make]) => {
  const file = new URL(`${name}.json`, DIR);
  const stored = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  if (stored && stored.rulesVersion === RULES_VERSION) {
    const difference = firstDifference(stored.expected, replayResult(stored.replay));
    if (difference) forgotten.push(`${name}.json ${difference}`);
  }
  return { name, file, make, stored };
});
const storedRun = existsSync(RUN_FILE) ? JSON.parse(readFileSync(RUN_FILE, 'utf8')) : null;
if (storedRun && storedRun.rulesVersion === RULES_VERSION) {
  const { ok, difference } = verifyRecord(storedRun.record);
  if (!ok) forgotten.push(`runs/ladder.json ${difference}`);
}
if (forgotten.length > 0) {
  console.error(`Stored results changed, but RULES_VERSION is still ${RULES_VERSION}:`);
  for (const line of forgotten) console.error(`  ${line}`);
  console.error('Raise RULES_VERSION in src/config/rules.js, then run npm run replays again. Nothing was written.');
  process.exit(1);
}

for (const { name, file, make, stored } of planned) {
  const replay = generate || !stored ? make() : stored.replay;
  const expected = replayResult(replay);
  writeFileSync(
    file,
    `{\n"rulesVersion": ${RULES_VERSION},\n"expected": ${JSON.stringify(expected, null, 2)},\n"replay": ${JSON.stringify(replay)}\n}\n`,
  );
  const gunk =
    'outcome' in expected ? `, ${expected.outcome}, ${expected.cracks} cracks, ${expected.clears} clears` : '';
  const meter = `, ${expected.rinses} rinses, ${expected.bombs} bombs`;
  console.log(
    `${name}: ${expected.ticks} ticks, score ${expected.score}, longest chain ${expected.longestChain}${gunk}${meter}`,
  );
}

mkdirSync(new URL('.', RUN_FILE), { recursive: true });
const ladder = ladderRun();
writeFileSync(RUN_FILE, `{\n"rulesVersion": ${RULES_VERSION},\n"record": ${JSON.stringify(ladder)}\n}\n`);
const outcomes = ladder.matches.map((m) => `rival ${m.rival} ${m.outcome}`).join(', ');
console.log(`runs/ladder: seed ${ladder.seed}, ${outcomes}, score ${ladder.score}`);
