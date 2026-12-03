import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { clickButton, openGame, passLadder, toPage, waitForScene, waitFrames } from './support.js';

// The ladder screen before every Ladder match (SA-14).

/** What the ladder screen shows: lap, next rival, beaten marks, the map and the info line. */
const ladder = (page) =>
  page.evaluate(() => {
    const scene = /** @type {any} */ (window.__GAME__.scene.getScene('Ladder'));
    return { ...scene.ladder, map: scene.map.texture.key, info: scene.infoText.text, faces: scene.faces.length };
  });

const runState = (page) =>
  page.evaluate(() => {
    const run = /** @type {any} */ (window.__GAME__).run;
    return { rival: run.rival, lap: run.lap, matches: run.matches.length, score: run.score, end: run.end };
  });

async function toLadder(page) {
  await page.keyboard.press('Enter');
  await waitForScene(page, 'ModeSelect');
  await waitFrames(page);
  await clickButton(page, 'ModeSelect', 'ladderButton');
  await waitForScene(page, 'Ladder');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Ladder')).ready);
}

/** Wins the running match with the debug key and presses NEXT RIVAL (Enter) on the result. */
async function winAndNext(page) {
  await page.keyboard.press('KeyW');
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'Ladder');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Ladder')).ready);
}

async function startFromLadder(page) {
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

const NONE = [false, false, false, false, false];

test('mode select’s LADDER opens the ladder screen at lap 1 with Dot next', async ({ page }) => {
  const problems = await openGame(page);
  await toLadder(page);
  expect(await ladder(page)).toEqual({
    lap: 1,
    next: 1,
    beaten: NONE,
    map: 'ui_ladder',
    info: 'LAP 1 · NEXT: DOT · ROOKIE',
    faces: 5,
  });
  await startFromLadder(page);
  expect(await runState(page)).toMatchObject({ rival: 1, lap: 1, matches: 0, end: null });
  expect(problems).toEqual([]);
});

test('after beating rival 2, NEXT RIVAL opens the screen with two beaten and Bo next', async ({ page }) => {
  const problems = await openGame(page);
  await toLadder(page);
  await startFromLadder(page);
  await winAndNext(page);
  expect(await ladder(page)).toMatchObject({ next: 2, beaten: [true, false, false, false, false] });
  await startFromLadder(page);
  await winAndNext(page);
  expect(await ladder(page)).toMatchObject({
    lap: 1,
    next: 3,
    beaten: [true, true, false, false, false],
    info: 'LAP 1 · NEXT: BO · PAINTER',
  });
  expect(problems).toEqual([]);
});

test('beating rival 5 starts lap 2 with none beaten', async ({ page }) => {
  test.setTimeout(90000);
  const problems = await openGame(page);
  await toLadder(page);
  for (let i = 0; i < 5; i++) {
    await startFromLadder(page);
    await winAndNext(page);
  }
  expect(await ladder(page)).toMatchObject({ lap: 2, next: 1, beaten: NONE, info: 'LAP 2 · NEXT: DOT · ROOKIE' });
  expect(problems).toEqual([]);
});

test('rotating switches maps and keeps the marks', async ({ page }) => {
  const problems = await openGame(page);
  await toLadder(page);
  await startFromLadder(page);
  await winAndNext(page);
  const before = await ladder(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await expect.poll(async () => (await ladder(page)).map).toBe('ui_ladder_portrait');
  const after = await ladder(page);
  expect({ ...after, map: before.map }).toEqual(before);
  // The faces sit in the portrait windows, rival 1 at the bottom.
  const tops = await page.evaluate(() =>
    /** @type {any} */ (window.__GAME__.scene.getScene('Ladder')).windows.map((w) => w.y),
  );
  expect(tops[0]).toBeGreaterThan(tops[4]);
  expect(problems).toEqual([]);
});

test('Esc after a win goes to the title and saves the run with its score', async ({ page }) => {
  const problems = await openGame(page);
  await toLadder(page);
  await startFromLadder(page);
  await winAndNext(page);
  const { score } = await runState(page);
  expect(score).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await waitForScene(page, 'Title');
  expect(await runState(page)).toMatchObject({ end: 'quit', matches: 1, score });
  // The run was stored. A run won with a debug key is edited, so its record is null, but it is set.
  expect(await page.evaluate(() => window.__GAME__.registry.has('lastRun'))).toBe(true);
  expect(problems).toEqual([]);
});

test('BACK before the first match just opens the title', async ({ page }) => {
  await openGame(page);
  await toLadder(page);
  await clickButton(page, 'Ladder', 'backButton');
  await waitForScene(page, 'Title');
  expect(await page.evaluate(() => window.__GAME__.registry.has('lastRun'))).toBe(false);
});

test('Enter still held from the result is ignored until a new press after the delay', async ({ page }) => {
  const problems = await openGame(page);
  await toLadder(page);
  await startFromLadder(page);
  await page.keyboard.press('KeyW');
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
  // Mash: the press that leaves the result, and more right after.
  await page.keyboard.press('Enter');
  await waitForScene(page, 'Ladder');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await waitFrames(page, 3);
  expect(await page.evaluate(() => window.__GAME__.scene.isActive('Ladder'))).toBe(true);
  await page.waitForTimeout(FLOW.ladderInputDelayMs + 100);
  await passLadder(page);
  await waitForScene(page, 'UI');
  expect(problems).toEqual([]);
});

test.describe('touch', () => {
  test.use({ hasTouch: true });

  test('tapping START starts the next match with the run score carried over', async ({ page }) => {
    const problems = await openGame(page);
    await toLadder(page);
    await startFromLadder(page);
    await winAndNext(page);
    const { score } = await runState(page);
    const at = await page.evaluate(() => {
      const { startButton } = /** @type {any} */ (window.__GAME__.scene.getScene('Ladder'));
      return { x: startButton.x, y: startButton.y };
    });
    const point = await toPage(page, at.x, at.y);
    await page.touchscreen.tap(point.x, point.y);
    await waitForScene(page, 'UI');
    expect(await runState(page)).toMatchObject({ rival: 2, matches: 1, score, end: null });
    expect(problems).toEqual([]);
  });
});
