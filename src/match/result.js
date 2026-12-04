import { FLOW, RIVALS } from '../config/index.js';
import { runBreakdown, runStats } from '../run/run.js';
import { nextRivalLabel, rivalLabel } from './ladder.js';
import { formatScore, formatTime } from './stats.js';

// What the result screen says, worked out from the run so the scene only lays it out. The numbers
// are the run's own: the breakdown always adds up to the total shown.

/** @typedef {{label: string, value: string}} Row */

/**
 * @typedef {object} ResultModel
 * @property {string} heading WIN / LOSS / DRAW after a Ladder win, RUN OVER or GAME OVER when the run ends
 * @property {string} subheading the mode, and in Ladder the outcome and the rival played
 * @property {Row} total the match total after a Ladder win, else the run score
 * @property {Row[]} breakdown the parts that add up to `total`
 * @property {Row[]} stats
 * @property {Row | null} best when the run ended: the best, or NEW BEST
 * @property {string | null} next the next rival after a Ladder win
 * @property {'next' | 'again'} action
 * @property {{points: number, gunkPoints: number, speed: number, clean: number, total: number}} sums
 */

/**
 * @param {{run: import('../run/run.js').Run, entry: import('../run/run.js').RunMatch,
 *   saved: {best: {score: number} | null, isNew: boolean} | null,
 *   stats: import('./stats.js').Stats}} result
 * @param {string} [format] 'long' or 'short', for rival names
 * @returns {ResultModel}
 */
export function resultModel({ run, entry, saved, stats }, format = 'long') {
  const words = FLOW.result;
  const ladder = run.mode === 'ladder';
  const over = run.end !== null;
  const row = (label, value) => ({ label, value: typeof value === 'number' ? formatScore(value) : value });

  const sums = over ? runBreakdown(run) : runBreakdown({ matches: [entry] });
  const breakdown = ladder
    ? [
        row(words.splats, sums.points),
        row(words.gunk, sums.gunkPoints),
        row(words.speed, sums.speed),
        row(words.clean, sums.clean),
      ]
    : [row(words.splats, sums.points)];
  if (ladder && !over) breakdown.push(row(words.runSoFar, run.score));

  // After a Ladder win, this match's stats; when the run ends, the run's (level and pairs are the last match's).
  const totals = over ? runStats(run) : null;
  const statRows = [
    row(words.level, stats.level),
    row(words.pairs, stats.pairs),
    row(words.longestChain, totals ? totals.longestChain : stats.longestChain),
  ];
  if (ladder) statRows.push(row(words.gunkSent, totals ? totals.gunkSent : stats.gunkSent));
  statRows.push(row(words.time, formatTime(totals ? totals.ticks : stats.ticks)));
  if (ladder && over) {
    const reached = words.reachedValue
      .replace('{lap}', String(entry.lap))
      .replace('{name}', RIVALS[entry.rival - 1].name);
    statRows.push(row(words.rivalsBeaten, run.matches.filter((m) => m.outcome === 'win').length));
    statRows.push(row(words.reached, reached));
  }

  let best = null;
  if (over) {
    best = saved?.isNew
      ? row(words.newBest, run.score)
      : row(words.best, saved?.best ? formatScore(saved.best.score) : words.noBest);
  }

  const next = nextRivalLabel(run, entry, format);
  const outcome = FLOW.outcomes[entry.outcome] ?? '';
  return {
    heading: over ? (ladder ? words.runOver : words.gameOver) : outcome,
    subheading: ladder ? `${outcome} · ${rivalLabel(entry.rival ?? 1, format, entry.lap)}` : FLOW.modes.endless,
    total: !ladder
      ? row(words.score, run.score)
      : over
        ? row(words.runTotal, run.score)
        : row(words.matchTotal, sums.total),
    breakdown,
    stats: statRows,
    best,
    next: next ? (next.newLap ? words.newLap : words.next).replace('{label}', next.label) : null,
    action: over ? 'again' : 'next',
    sums,
  };
}
