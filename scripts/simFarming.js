// `npm run sim -- --farming`: does stalling pay? A finishing bot and a stalling bot, the same CPU
// profile on the player's side, play Ladder on the same seeds. The finisher plays its first two
// matches as a run (rival1, then rival2 if it won). The staller plays one match against rival1 with
// everything it sends thrown away, so the rival is never pressed and the staller can bank chains
// until overtime buries it. It sends nothing, so it earns no gunk points. Stalling must score less,
// earn less per minute, and always end before the sim's cutoff.
import { createRival, rivalInput } from '../src/ai/rival.js';
import { CLOCK } from '../src/config/input.js';
import { RULES } from '../src/config/rules.js';
import { playRun } from '../src/run/play.js';
import { createRun } from '../src/run/run.js';
import { SIM } from './simConfig.js';

const minutes = (ticks) => ticks / (CLOCK.ticksPerSecond * 60);
const average = (list) => (list.length === 0 ? 0 : list.reduce((s, v) => s + v, 0) / list.length);

/** @typedef {{farming: true, role: 'finisher' | 'staller', seed: number}} FarmingJob */

/**
 * The farming run's jobs: one per seed and bot.
 * @param {{matches: number, seed: number}} options
 * @returns {FarmingJob[]}
 */
export function farmingJobsFor(options) {
  /** @type {('finisher' | 'staller')[]} */
  const roles = ['finisher', 'staller'];
  return Array.from({ length: options.matches }, (_, i) => options.seed + i).flatMap((seed) =>
    roles.map((role) => ({ farming: /** @type {true} */ (true), role, seed })),
  );
}

/** The player's bot for a match: the farming profile, variety off, seeded from the match. */
function player(setup) {
  const bot = createRival(SIM.farming.player, setup.seed ^ 0x5f3759df, { plain: true });
  return (board, opponent) => rivalInput(bot, board, opponent);
}

/**
 * Plays one farming job.
 * @param {FarmingJob} job
 * @param {number} maxTicks
 */
export function playFarming({ role, seed }, maxTicks) {
  const staller = role === 'staller';
  const { startTick } = RULES.overtime;
  const splat = { before: 0, during: 0 };
  let lastTicks = 0;
  const run = playRun(createRun('ladder', seed), player, {
    maxMatches: staller ? 1 : 2,
    maxTicks,
    onTick: (match, [events]) => {
      lastTicks = match.tick;
      for (const event of events) {
        if (event.type === 'splat') splat[match.tick < startTick ? 'before' : 'during'] += event.points;
        // The staller's attacks never reach the rival.
        if (staller && event.type === 'attack') match.boards[1].pending -= event.sent;
      }
    },
  });
  const ticks = run.matches.reduce((sum, m) => sum + m.ticks, 0);
  const gunkPoints = run.matches.reduce((sum, m) => sum + m.gunkPoints, 0);
  return {
    farming: true,
    role,
    seed,
    score: staller ? run.score - gunkPoints : run.score,
    matches: run.matches.length,
    wins: run.matches.filter((m) => m.outcome === 'win').length,
    cut: run.end === 'quit' && run.matches.length < (staller ? 1 : 2),
    ticks: ticks || lastTicks,
    // Points per minute before and during overtime, from the last (or only) match.
    splat,
    overtimeTicks: Math.max(0, (run.matches.at(-1)?.ticks ?? lastTicks) - startTick),
    firstTicks: run.matches[0]?.ticks ?? lastTicks,
  };
}

/** Each bot's numbers. */
export function summarizeFarming(records) {
  const side = (role) => {
    const mine = records.filter((r) => r.role === role);
    const before = mine.map((r) => r.splat.before / minutes(Math.min(r.firstTicks, RULES.overtime.startTick)));
    const during = mine.filter((r) => r.overtimeTicks > 0).map((r) => r.splat.during / minutes(r.overtimeTicks));
    return {
      runs: mine.length,
      averageScore: average(mine.map((r) => r.score)),
      averageMatches: average(mine.map((r) => r.matches)),
      winsPercent:
        (100 * mine.reduce((s, r) => s + r.wins, 0)) /
        Math.max(
          1,
          mine.reduce((s, r) => s + r.matches, 0),
        ),
      averageSeconds: average(mine.map((r) => r.firstTicks / CLOCK.ticksPerSecond)),
      medianSeconds: median(mine.map((r) => r.firstTicks / CLOCK.ticksPerSecond)),
      cut: mine.filter((r) => r.cut).length,
      perMinute: average(mine.map((r) => r.score / minutes(Math.max(1, r.ticks)))),
      perMinuteBefore: average(before),
      perMinuteDuring: average(during),
    };
  };
  return { finisher: side('finisher'), staller: side('staller') };
}

function median(list) {
  const sorted = [...list].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length === 0 ? 0 : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The no-farming checks. */
export function farmingChecks({ finisher, staller }) {
  return [
    {
      name: 'stalling scores less than finishing',
      passed: staller.averageScore < finisher.averageScore,
      detail: `staller ${staller.averageScore.toFixed(0)} vs finisher ${finisher.averageScore.toFixed(0)}`,
    },
    {
      name: 'stalling earns less per minute than finishing',
      passed: staller.perMinute < finisher.perMinute,
      detail: `staller ${staller.perMinute.toFixed(0)} vs finisher ${finisher.perMinute.toFixed(0)} points a minute`,
    },
    {
      name: 'overtime ends every stall',
      passed: staller.cut === 0,
      detail: `${staller.cut} of ${staller.runs} stalls reached the ${SIM.maxTicks / (CLOCK.ticksPerSecond * 60)}-minute cutoff`,
    },
  ];
}

/** The farming report. */
export function formatFarming(summary, results) {
  const lines = [`Farming: ${SIM.farming.player} plain on the player's side, against rival1 (finisher: two matches)`];
  for (const role of ['finisher', 'staller']) {
    const s = summary[role];
    lines.push(
      `  ${role.padEnd(8)} score avg ${s.averageScore.toFixed(0)}, matches ${s.averageMatches.toFixed(2)}, ` +
        `wins ${s.winsPercent.toFixed(1)}%, first match avg ${s.averageSeconds.toFixed(0)}s median ${s.medianSeconds.toFixed(0)}s, ` +
        `${s.perMinute.toFixed(0)} points/min (splats ${s.perMinuteBefore.toFixed(0)} before overtime, ${s.perMinuteDuring.toFixed(0)} during), cut off ${s.cut}`,
    );
  }
  lines.push('');
  for (const r of results) lines.push(`${r.passed ? 'PASS' : 'FAIL'} ${r.name}: ${r.detail}`);
  return lines.join('\n');
}
