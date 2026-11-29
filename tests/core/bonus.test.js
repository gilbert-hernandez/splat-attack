import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/config/rules.js';
import { emptyVisibleCells, winBonus } from '../../src/core/bonus.js';
import { COLUMNS, createGrid } from '../../src/core/grid.js';
import { parseBoard } from './fixtures.js';

const { speedPoints, speedDecay, decayTicks, cleanPoints } = RULES.bonus;
const VISIBLE = RULES.visibleRows * COLUMNS;

describe('win bonus', () => {
  it('counts only empty visible cells', () => {
    const grid = createGrid();
    expect(emptyVisibleCells(grid)).toBe(VISIBLE);
    grid[0] = 1; // hidden row
    expect(emptyVisibleCells(grid)).toBe(VISIBLE);
    expect(emptyVisibleCells(parseBoard('rr.....\ngg.....'))).toBe(VISIBLE - 4);
  });

  it('pays a quick clean win', () => {
    const grid = parseBoard(`${'rrrrrrr\n'.repeat(1)}ggggggg`);
    const ticks = 60 * decayTicks;
    expect(winBonus({ grid }, ticks, 1)).toEqual({
      speed: speedPoints - 60 * speedDecay,
      clean: (VISIBLE - 14) * cleanPoints,
    });
  });

  it('has no speed bonus once overtime has started', () => {
    expect(winBonus({ grid: createGrid() }, RULES.overtime.startTick, 1).speed).toBe(0);
    expect(winBonus({ grid: createGrid() }, RULES.overtime.startTick * 3, 1).speed).toBe(0);
  });

  it('raises both parts in later laps, rounding down', () => {
    const grid = parseBoard('r......');
    const ticks = 7 * decayTicks + 5;
    const lap1 = winBonus({ grid }, ticks, 1);
    const lap2 = winBonus({ grid }, ticks, 2);
    const percent = 100 + RULES.ladder.bonusLapPercent;
    expect(lap2).toEqual({
      speed: Math.floor((lap1.speed * percent) / 100),
      clean: Math.floor((lap1.clean * percent) / 100),
    });
    expect(lap2.speed).toBeGreaterThan(lap1.speed);
  });
});
