import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { advance, openGame, openPause, startStopped, waitForScene, waitFrames } from './support.js';

// Kit and the rival in landscape matches (SA-14).

/** What each portrait shows now. */
const portraits = (page) =>
  page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    match.portraits.draw();
    return match.portraits.sprites.map((s) => ({
      visible: s.visible,
      key: s.texture.key,
      frame: Number(s.frame.name),
      flip: s.flipX,
      x: s.x,
      y: s.y,
    }));
  });

test('Kit and the rival show in landscape Ladder, and an attack plays Kit’s attack frames', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  const [kit, rival] = await portraits(page);
  expect(kit).toMatchObject({ visible: true, key: 'char_player_idle', flip: false, x: 404, y: 300 });
  expect(rival).toMatchObject({ visible: true, key: 'char_rival1_idle', flip: false, x: 540, y: 300 });

  const attack = { type: 'attack', gunk: 6, cancelled: 0, sent: 6, pending: 0 };
  await page.evaluate((e) => {
    /** @type {any} */ (window.__GAME__.scene.getScene('Match')).portraits.tick([[e], []]);
  }, attack);
  expect((await portraits(page))[0]).toMatchObject({ key: 'char_player_attack', frame: 0 });
  await page.evaluate(() => {
    const { portraits: view } = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    for (let i = 0; i < 7; i++) view.tick([[], []]);
  });
  expect((await portraits(page))[0]).toMatchObject({ key: 'char_player_attack', frame: 1 });

  await openPause(page);
  expect((await portraits(page)).map((p) => p.visible)).toEqual([false, false]);
  expect(problems).toEqual([]);
});

test('a win shows Kit winning and the rival losing, held until the result', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  await page.keyboard.press('KeyW');
  await waitFrames(page, 3);
  // Win's three frames at 10 ticks each, short of the result.
  await advance(page, 40, 0);
  const [kit, rival] = await portraits(page);
  expect(kit).toMatchObject({ key: 'char_player_win', frame: 2 });
  expect(rival).toMatchObject({ key: 'char_rival1_lose', frame: 2 });
  await advance(page, FLOW.gameOverTicks - 45, 0);
  expect((await portraits(page))[0]).toMatchObject({ key: 'char_player_win', frame: 2 });
  await advance(page, 10, 0);
  await waitForScene(page, 'Result');
  expect(problems).toEqual([]);
});

test('rotating to portrait hides both portraits', async ({ page }) => {
  await openGame(page);
  await startStopped(page, 'ladder');
  expect((await portraits(page)).map((p) => p.visible)).toEqual([true, true]);
  await page.setViewportSize({ width: 375, height: 667 });
  await expect.poll(async () => (await portraits(page)).map((p) => p.visible)).toEqual([false, false]);
});

test('Endless shows Kit at 2× beside the board', async ({ page }) => {
  await openGame(page);
  await startStopped(page, 'endless');
  const sprites = await portraits(page);
  expect(sprites).toHaveLength(1);
  expect(sprites[0]).toMatchObject({ visible: true, key: 'char_player_idle', x: 136, y: 230 });
  const scale = await page.evaluate(
    () => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).portraits.sprites[0].scale,
  );
  expect(scale).toBe(2);
});
