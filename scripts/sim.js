// `npm run sim`: headless bot-vs-bot versus matches on fixed seeds, reporting each pairing and
// checking that the rivals get stronger from rival1 to rival5 (rival1 against sparring is reported only).
//   --matches N   matches per pairing (default 100, or 20 with --quick)
//   --rivals 3,4  only these rivals: each against the one below it if listed, rival1 against sparring
//   --seed N      the first seed (default 1)
//   --workers N   worker threads (default up to 4)
//   --quick       20 matches per pairing, checking only that each rival wins more than half
//   --variety     each rival plays 200 bot seeds on one piece seed (--seed) against a fixed opponent,
//                 varied and plain, and is checked for distinct openings, overlap, strength and
//                 player-score bands. With --quick, only the first 8 pairs and the opening checks.
//   --farming     a finishing and a stalling bot play Ladder on the same seeds (default 40, or 4
//                 with --quick); stalling must score less, earn less per minute, and always end.
//   --scores      two bots play whole Ladder and Endless runs (default 20 seeds, or 4 with --quick)
//                 and the report gives each mode's highest score and points per second, for the
//                 Arcade catalog's score limits. Information only: it checks nothing.
//   --novice      the novice bot (a stand-in for a first-time player) plays each rival, 100 seeds
//                 (or 50 with --quick); its win rate must fall from rival to rival and lie in each
//                 rival's band, and median matches last 90 s to 4 minutes. With --quick, the order only.
import {
  checks,
  format,
  formatVariety,
  parseArgs,
  runSim,
  summarize,
  summarizeVariety,
  varietyChecks,
} from './simCore.js';
import { farmingChecks, formatFarming, summarizeFarming } from './simFarming.js';
import { formatNovice, noviceChecks, summarizeNovice } from './simNovice.js';
import { formatScores, summarizeScores } from './simScores.js';

const started = performance.now();
const options = parseArgs(process.argv.slice(2));
const records = await runSim(options);
let results;
if (options.scores) {
  results = [];
  console.log(formatScores(summarizeScores(records)));
} else if (options.novice) {
  const summary = summarizeNovice(records, options);
  results = noviceChecks(summary, options);
  console.log(formatNovice(summary, results));
} else if (options.farming) {
  const summary = summarizeFarming(records);
  results = farmingChecks(summary);
  console.log(formatFarming(summary, results));
} else if (options.variety) {
  const summary = summarizeVariety(records, options);
  results = varietyChecks(summary, options);
  console.log(formatVariety(summary, results, options));
} else {
  const summary = summarize(records, options);
  results = checks(summary, options);
  console.log(format(summary, results));
}
console.log(
  `\n${records.length} ${options.scores ? 'runs' : 'matches'} on ${options.workers} workers in ${((performance.now() - started) / 1000).toFixed(1)}s`,
);
if (results.some((r) => !r.passed)) process.exitCode = 1;
