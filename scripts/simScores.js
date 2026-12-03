// `npm run sim -- --scores`: bots play whole Ladder and Endless runs on fixed seeds, to measure the
// plausibility limits in Arcade's catalog (SA-32): per mode, the highest score, the longest run and the
// highest points per second of play. Information only: it checks nothing.
import { createRival, rivalInput } from '../src/ai/rival.js';
import { playRun } from '../src/run/play.js';
import { createRun } from '../src/run/run.js';
import { SIM } from './simConfig.js';

/** @typedef {{scores: true, mode: 'ladder' | 'endless', bot: string, seed: number}} ScoresJob */

const TICKS_PER_SECOND = 60;

/**
 * One job per seed, mode and bot.
 * @param {{matches: number, seed: number}} options
 * @returns {ScoresJob[]}
 */
export function scoresJobsFor(options) {
  const seeds = Array.from({ length: options.matches }, (_, i) => options.seed + i);
  return seeds.flatMap((seed) =>
    /** @type {const} */ (['ladder', 'endless']).flatMap((mode) =>
      SIM.scores.bots.map((bot) => ({ scores: /** @type {true} */ (true), mode, bot, seed })),
    ),
  );
}

/** The player's bot: a rival profile with variety off, seeded from the match. */
function player(profile) {
  return (setup) => {
    const bot = createRival(profile, setup.seed ^ 0x2545f491, { plain: true });
    return (board, opponent) => rivalInput(bot, board, opponent);
  };
}

/**
 * Plays one run, capped as SIM.scores says. In the game a quit run's last match adds nothing, so an
 * Endless run (which a bot can play past the cap) would measure 0: a capped run is reported with the
 * points its last match had reached at the cap, and that match's ticks, to measure the rate.
 * @param {ScoresJob} job
 */
export function playScores({ mode, bot, seed }) {
  const { maxTicks, maxMatches } = SIM.scores;
  const live = { score: 0, ticks: 0 };
  const run = playRun(createRun(mode, seed), player(bot), {
    maxTicks,
    maxMatches,
    onTick: (match) => {
      const board = 'boards' in match ? match.boards[0] : match;
      live.score = board.score;
      live.ticks = match.tick;
    },
  });
  const capped = run.end === 'quit';
  const finished = run.matches.reduce((sum, m) => sum + m.ticks, 0);
  // A Ladder run cut by maxMatches stops between matches: nothing is in progress.
  const partial = capped && run.matches.length < maxMatches;
  const score = run.score + (partial ? live.score : 0);
  const ticks = finished + (partial ? live.ticks : 0);
  return {
    scores: true,
    mode,
    bot,
    seed,
    score,
    matches: run.matches.length,
    ticks,
    capped,
    perSecond: ticks === 0 ? 0 : score / (ticks / TICKS_PER_SECOND),
  };
}

/** Per mode and bot: runs, capped runs, highest score, longest run and highest points per second. */
export function summarizeScores(records) {
  const groups = new Map();
  for (const r of records) {
    const key = `${r.mode} ${r.bot}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return [...groups].map(([key, list]) => {
    const [mode, bot] = key.split(' ');
    const top = (field) => list.reduce((best, r) => (r[field] > best[field] ? r : best));
    return {
      mode,
      bot,
      runs: list.length,
      capped: list.filter((r) => r.capped).length,
      best: top('score'),
      longest: top('ticks'),
      fastest: top('perSecond'),
    };
  });
}

const time = (ticks) => {
  const s = Math.round(ticks / TICKS_PER_SECOND);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** The report. */
export function formatScores(summary) {
  const lines = ['Scores per run (for the Arcade catalog limits)', ''];
  for (const s of summary) {
    lines.push(
      `${s.mode.padEnd(8)} ${s.bot.padEnd(7)} ${s.runs} runs${s.capped ? `, ${s.capped} capped` : ''}`,
      `  best score   ${s.best.score.toLocaleString('en-US')} in ${time(s.best.ticks)} (seed ${s.best.seed}, ${s.best.matches} matches)`,
      `  longest run  ${time(s.longest.ticks)}, ${s.longest.score.toLocaleString('en-US')} (seed ${s.longest.seed})`,
      `  fastest      ${s.fastest.perSecond.toFixed(1)} points/s (seed ${s.fastest.seed}, ${s.fastest.score.toLocaleString('en-US')} in ${time(s.fastest.ticks)})`,
    );
  }
  const max = (mode, field) =>
    Math.max(
      ...summary.filter((s) => s.mode === mode).map((s) => (field === 'score' ? s.best.score : s.fastest.perSecond)),
    );
  lines.push('', 'Highest per mode:');
  for (const mode of ['ladder', 'endless']) {
    lines.push(
      `  ${mode.padEnd(8)} score ${max(mode, 'score').toLocaleString('en-US')}, ${max(mode, 'perSecond').toFixed(1)} points/s`,
    );
  }
  return lines.join('\n');
}
