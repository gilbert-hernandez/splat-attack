// `npm run sim -- --novice` (SA-15): the novice bot, a stand-in for a first-time player, plays the
// player's board against each rival in lap 1, with the rival's variety and moods on. The checks are
// that people can beat the rivals: the novice's win rate falls from rival to rival and lies in each
// rival's band, matches last minSeconds to maxSeconds on median, and the rivals' share of pairs
// inspired never falls from rival to rival.
import { createNovice, noviceInput } from '../src/ai/novice.js';
import { createRival, rivalInput } from '../src/ai/rival.js';
import { CLOCK } from '../src/config/input.js';
import { createVersus, stepVersus } from '../src/core/versus.js';
import { SIM } from './simConfig.js';

/**
 * @typedef {object} NoviceRecord
 * @property {number} rival
 * @property {number} seed
 * @property {'novice' | 'rival' | 'draw' | 'cut'} winner
 * @property {number} ticks
 * @property {number} inspiredShare the rival's share of pairs played inspired, in percent
 */

/** The novice run's matches: per rival, one per seed, in a fixed order. */
export function noviceJobsFor(options) {
  return options.rivals.flatMap((rival) =>
    Array.from({ length: options.matches }, (_, i) => ({ novice: true, rival, seed: options.seed + i })),
  );
}

/**
 * One novice match. The novice's own seed is set apart from the piece seed.
 * @param {{rival: number, seed: number}} job
 * @param {number} maxTicks
 * @returns {NoviceRecord}
 */
export function playNovice({ rival, seed }, maxTicks) {
  const match = createVersus(seed);
  const novice = createNovice(SIM.novice.firstBotSeed + seed, SIM.novice.bot);
  const bot = createRival(`rival${rival}`, seed);
  while (match.outcome === null && match.tick < maxTicks) {
    const [player, board] = match.boards;
    stepVersus(match, noviceInput(novice, player), rivalInput(bot, board, player));
  }
  let winner = /** @type {NoviceRecord['winner']} */ ('cut');
  if (match.outcome === 'draw') winner = 'draw';
  else if (match.outcome === 'win') winner = 'novice';
  else if (match.outcome === 'loss') winner = 'rival';
  const { pairs, inspiredPairs } = bot.mood;
  return { rival, seed, winner, ticks: match.tick, inspiredShare: pairs === 0 ? 0 : (100 * inspiredPairs) / pairs };
}

const average = (list) => (list.length === 0 ? 0 : list.reduce((s, v) => s + v, 0) / list.length);
const median = (list) => {
  if (list.length === 0) return 0;
  const sorted = [...list].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Each rival's numbers.
 * @param {NoviceRecord[]} records
 * @param {{rivals: number[]}} options
 */
export function summarizeNovice(records, options) {
  return options.rivals.map((rival) => {
    const mine = records.filter((r) => r.rival === rival);
    const seconds = mine.map((r) => r.ticks / CLOCK.ticksPerSecond);
    const share = (who) => (mine.length === 0 ? 0 : (100 * mine.filter((r) => r.winner === who).length) / mine.length);
    return {
      rival,
      matches: mine.length,
      noviceWins: share('novice'),
      draws: share('draw'),
      cut: share('cut'),
      averageSeconds: average(seconds),
      medianSeconds: median(seconds),
      inspiredShare: average(mine.map((r) => r.inspiredShare)),
    };
  });
}

/**
 * The novice checks for the rivals played, each with whether it passed. With `quick`, the falling
 * order only.
 * @param {ReturnType<typeof summarizeNovice>} summary
 * @param {{quick: boolean}} options
 * @param {typeof SIM.novice} [config]
 */
export function noviceChecks(summary, options, config = SIM.novice) {
  const results = [];
  const fixed = (n) => n.toFixed(1);
  for (let i = 1; i < summary.length; i++) {
    const [lower, upper] = [summary[i - 1], summary[i]];
    if (upper.rival !== lower.rival + 1) continue;
    results.push({
      name: `novice order rival${lower.rival} > rival${upper.rival}`,
      detail: `won ${fixed(lower.noviceWins)}% then ${fixed(upper.noviceWins)}%, must fall`,
      passed: upper.noviceWins < lower.noviceWins,
    });
  }
  if (options.quick) return results;
  for (let i = 1; i < summary.length; i++) {
    const [lower, upper] = [summary[i - 1], summary[i]];
    if (upper.rival !== lower.rival + 1) continue;
    results.push({
      name: `inspired share rival${lower.rival} <= rival${upper.rival}`,
      detail: `${fixed(lower.inspiredShare)}% then ${fixed(upper.inspiredShare)}%, must not fall`,
      passed: upper.inspiredShare >= lower.inspiredShare,
    });
  }
  for (const s of summary) {
    const [min, max] = config.bands[s.rival - 1];
    results.push({
      name: `novice band rival${s.rival}`,
      detail: `won ${fixed(s.noviceWins)}%, needs ${min}–${max}%`,
      passed: s.noviceWins >= min && s.noviceWins <= max,
    });
    results.push({
      name: `novice length rival${s.rival}`,
      detail: `median ${fixed(s.medianSeconds)}s, needs ${config.minSeconds}–${config.maxSeconds}s`,
      passed: s.medianSeconds >= config.minSeconds && s.medianSeconds <= config.maxSeconds,
    });
  }
  return results;
}

/**
 * The report as text.
 * @param {ReturnType<typeof summarizeNovice>} summary
 * @param {ReturnType<typeof noviceChecks>} results
 */
export function formatNovice(summary, results) {
  const fixed = (n, digits = 1) => n.toFixed(digits);
  const header = ['rival', 'matches', 'novice win%', 'draw%', 'cut%', 'length avg s', 'median s', 'inspired%'];
  const rows = [header];
  for (const s of summary) {
    rows.push([
      `rival${s.rival}`,
      String(s.matches),
      fixed(s.noviceWins),
      fixed(s.draws),
      fixed(s.cut),
      fixed(s.averageSeconds),
      fixed(s.medianSeconds),
      fixed(s.inspiredShare),
    ]);
  }
  const widths = header.map((_, i) => Math.max(...rows.map((row) => row[i].length)));
  const lines = rows.map((row) => `  ${row.map((cell, i) => cell.padStart(widths[i])).join('  ')}`);
  lines.push('');
  for (const r of results) lines.push(`${r.passed ? 'PASS' : 'FAIL'}  ${r.name}: ${r.detail}`);
  return lines.join('\n');
}
