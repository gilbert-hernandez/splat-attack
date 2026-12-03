import { FLOW, RIVALS } from '../config/index.js';

// The Ladder rival's label. Which rival comes next is the run's business (src/run/run.js).

/**
 * The rival's label with its lap: L1 · RIVAL 3 · PAINTER, or L1 #3 PAINTER in its short form.
 * @param {number} rival
 * @param {string} [format] 'long' or 'short'
 * @param {number} [lap] from 1
 */
export function rivalLabel(rival, format = 'long', lap = 1) {
  const { number, name, style } = RIVALS[rival - 1];
  return FLOW.rivalLabel[format]
    .replace('{lap}', String(lap))
    .replace('{number}', String(number))
    .replace('{name}', name)
    .replace('{style}', style);
}

/**
 * The rival a Ladder run meets next, after `entry` (the match just finished), or null once the run
 * is over. `newLap` is true when beating the last rival started the next lap.
 * @param {import('../run/run.js').Run} run already moved on by finishMatch
 * @param {import('../run/run.js').RunMatch} entry
 * @param {string} [format] 'long' or 'short'
 * @returns {{label: string, newLap: boolean} | null}
 */
export function nextRivalLabel(run, entry, format = 'long') {
  if (run.mode !== 'ladder' || run.end !== null || run.rival === null) return null;
  return { label: rivalLabel(run.rival, format, run.lap), newLap: run.lap > entry.lap };
}

/**
 * Where a Ladder run stands, for the ladder screen: its lap, the rival it meets next, and which
 * rivals it has beaten in this lap. With no run yet, the first match of lap 1.
 * @param {import('../run/run.js').Run | null | undefined} run
 * @returns {{lap: number, next: number, beaten: boolean[]}}
 */
export function ladderModel(run) {
  const lap = run?.lap ?? 1;
  const next = run?.rival ?? 1;
  return { lap, next, beaten: RIVALS.map((r) => r.number < next) };
}
