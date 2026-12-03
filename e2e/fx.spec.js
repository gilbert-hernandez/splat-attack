import { expect, test } from '@playwright/test';
import { VIEW } from '../src/config/view.js';
import { advance, openGame, openPause, startStopped, waitFrames } from './support.js';

// The effects (SA-14): played at their events, counted in ticks, hidden under Pause.

/** The effect sprites shown now, and where each burst should be. */
const effects = (page) =>
  page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    match.fx.draw();
    const shown = match.fx.active().filter((s) => s.visible);
    return {
      sprites: shown.map((s) => ({ key: s.texture.key, frame: Number(s.frame.name), x: s.x, y: s.y, tint: s.tint })),
      expected: match.fx.model
        .draw()
        .filter((e) => e.key === 'fx_burst')
        .map((e) => ({ x: Math.round(match.view.left(e.at.col)), y: Math.round(match.view.top(e.at.row)) })),
    };
  });

/** Steps the loaded chain board one tick at a time until something splats. */
async function untilBurst(page) {
  for (let i = 0; i < 400; i++) {
    await advance(page, 1, 16);
    const { sprites } = await effects(page);
    if (sprites.some((s) => s.key === 'fx_burst')) return;
  }
  throw new Error('nothing splatted');
}

test('a splat on the chain board plays bursts on its cells, frame by frame, hidden under Pause', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'endless');
  await page.keyboard.press('KeyB');
  await waitFrames(page, 3);
  // The chain board wants its pair upright at the left wall.
  await page.evaluate(() => {
    /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner.state.pair.col = 0;
  });
  await untilBurst(page);
  const first = await effects(page);
  const bursts = first.sprites.filter((s) => s.key === 'fx_burst');
  expect(bursts.length).toBeGreaterThanOrEqual(4);
  expect(bursts.every((b) => b.frame === 0)).toBe(true);
  expect(bursts.map(({ x, y }) => ({ x, y }))).toEqual(first.expected);

  // Nothing moves without ticks; one frame time on, the next frame.
  await waitFrames(page, 10);
  expect((await effects(page)).sprites.filter((s) => s.key === 'fx_burst').map((s) => s.frame)).toEqual(
    bursts.map(() => 0),
  );
  await advance(page, VIEW.fxFrameTicks.burst, 0);
  expect((await effects(page)).sprites.filter((s) => s.key === 'fx_burst').every((s) => s.frame === 1)).toBe(true);

  await openPause(page);
  expect((await effects(page)).sprites).toEqual([]);
  expect(problems).toEqual([]);
});

test('Rinse splashes on the pending strip and Bomb plays over its area, in Ladder', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  const play = (event) =>
    page.evaluate((e) => {
      const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
      match.fx.tick([[e], []]);
      match.fx.draw();
      const strip = match.pending[0].rect;
      return {
        sprites: match.fx.active().map((s) => ({ key: s.texture.key, x: s.x, y: s.y })),
        strip: { x: Math.round(strip.x + strip.width / 2), y: Math.round(strip.y + strip.height / 2) },
        bomb: { x: Math.round(match.view.left(3.5)), y: Math.round(match.view.top(11.5)) },
      };
    }, event);
  const rinse = await play({ type: 'rinse', removed: 3 });
  expect(rinse.sprites).toEqual([{ key: 'fx_rinse', ...rinse.strip }]);
  const cells = [];
  for (let col = 2; col <= 4; col++) for (let row = 10; row <= 12; row++) cells.push({ col, row, was: 1 });
  const bomb = await play({ type: 'bomb', target: { col: 3, row: 11 }, cells, color: 1 });
  expect(bomb.sprites).toContainEqual({ key: 'fx_bomb', ...bomb.bomb });
  expect(problems).toEqual([]);
});

test("the rival's attack flies left toward the player's pending strip, tinted the rival's paint", async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  const glob = () =>
    page.evaluate(() => {
      const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
      match.fx.draw();
      const [s] = match.fx.active();
      return s ? { x: s.x, flip: s.flipX, tint: s.tint } : null;
    });
  await page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    match.fx.tick([[], [{ type: 'attack', gunk: 6, cancelled: 0, sent: 6, pending: 6 }]]);
  });
  const start = await glob();
  await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).fx.tick([[], []]));
  const later = await glob();
  expect(start.flip).toBe(true);
  expect(later.x).toBeLessThan(start.x);
  expect(start.tint).toBe(0x2ee86e);
  expect(problems).toEqual([]);
});
