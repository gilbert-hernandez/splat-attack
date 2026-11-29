import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { RULES_VERSION } from '../src/config/rules.js';
import { clickButton, openGame, openPause, startMatch, waitForScene, waitFrames } from './support.js';

// Ladder runs and Endless runs: the run carries on after a win and ends on a loss, the result shows
// the run, records are kept and verify in the page, and bests survive blocked storage.

/** The running run's place: rival, lap, finished matches and score. */
const runState = (page) =>
  page.evaluate(() => {
    const run = /** @type {any} */ (window.__GAME__).run;
    return { rival: run.rival, lap: run.lap, matches: run.matches.length, score: run.score, end: run.end };
  });

/** Every text on the result. */
const resultTexts = (page) =>
  page.evaluate(() =>
    /** @type {any} */ (window.__GAME__.scene.getScene('Result')).children.list
      .filter((c) => c.type === 'Text')
      .map((t) => t.text),
  );

async function toResult(page) {
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
}

/** Ends the match with a debug key (W wins, R loses). */
async function forceEnd(page, code) {
  await page.keyboard.press(code);
  await toResult(page);
}

/** Plays the match out for real: soft drops until the player tops out, then the game-over wait. */
async function dropToEnd(page) {
  await page.evaluate((wait) => {
    const { runner } = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    runner.manual = true;
    for (let i = 0; i < 20000 && !runner.over; i++) runner.advance(1, 16);
    runner.advance(wait + 5, 0);
  }, FLOW.gameOverTicks);
  await toResult(page);
}

async function playAgain(page) {
  await page.keyboard.press('Enter');
  await waitForScene(page, 'UI');
  await waitFrames(page);
}

test('a Ladder win shows the breakdown and the run goes on to rival 2 with its score', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  expect(await runState(page)).toMatchObject({ rival: 1, lap: 1, matches: 0, score: 0, end: null });

  await forceEnd(page, 'KeyW');
  const texts = await resultTexts(page);
  expect(texts).toContain('WIN');
  expect(texts).toContain('LADDER · L1 · RIVAL 1 · ROOKIE');
  expect(texts.some((t) => /^RUN \d+$/.test(t))).toBe(true);
  expect(texts.some((t) => /^MATCH \d+ · GUNK \d+$/.test(t))).toBe(true);
  expect(texts.some((t) => /^SPEED \d+ · CLEAN \d+$/.test(t))).toBe(true);
  const after = await runState(page);
  expect(after).toMatchObject({ rival: 2, lap: 1, matches: 1, end: null });
  expect(after.score).toBeGreaterThan(0);
  expect(texts).toContain(`RUN ${after.score}`);

  await playAgain(page);
  expect(await runState(page)).toMatchObject({ rival: 2, lap: 1, matches: 1, score: after.score });
  expect(await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).rivalText.text)).toBe(
    'L1 · RIVAL 2 · RUSHER',
  );
  expect(problems).toEqual([]);
});

test('a Ladder loss ends the run, and playing again starts a new one at rival 1', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  await forceEnd(page, 'KeyW');
  await playAgain(page);
  await forceEnd(page, 'KeyR');
  const texts = await resultTexts(page);
  expect(texts).toContain('LOSS');
  expect(texts).toContain('LADDER · L1 · RIVAL 2 · RUSHER');
  const ended = await runState(page);
  expect(ended).toMatchObject({ end: 'loss', matches: 2 });
  expect(texts).toContain(`RUN OVER ${ended.score}`);
  // Debug keys edited this run, so it sets no best.
  expect(texts).toContain('BEST -');

  await playAgain(page);
  expect(await runState(page)).toMatchObject({ rival: 1, lap: 1, matches: 0, score: 0, end: null });
  expect(problems).toEqual([]);
});

test('quitting from Pause ends the run there', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  await forceEnd(page, 'KeyW');
  await playAgain(page);
  const score = (await runState(page)).score;
  await openPause(page);
  await clickButton(page, 'Pause', 'quitButton');
  await waitForScene(page, 'Title');
  expect(await runState(page)).toMatchObject({ end: 'quit', matches: 1, score });
  expect(problems).toEqual([]);
});

test('a real Ladder loss leaves a run record that verifies', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  await dropToEnd(page);
  const verified = await page.evaluate(async () => {
    const url = '/src/run/verify.js';
    const { verifyRecord } = await import(/* @vite-ignore */ url);
    const record = /** @type {any} */ (window.__GAME__).lastRun;
    return { record, verified: verifyRecord(record) };
  });
  expect(verified.record).toMatchObject({ mode: 'ladder', end: 'loss' });
  expect(verified.verified).toMatchObject({ ok: true, difference: null, score: verified.record.score });
  const texts = await resultTexts(page);
  expect(texts).toContain(`RUN OVER ${verified.record.score}`);
  expect(texts).toContain('NEW BEST');
  expect(problems).toEqual([]);
});

test('Endless keeps its own best', async ({ page }) => {
  const problems = await openGame(page);
  await page.evaluate(
    (v) =>
      localStorage.setItem(`splat-attack:best:ladder:r${v}`, JSON.stringify({ score: 999999, matches: 9, laps: 2 })),
    RULES_VERSION,
  );
  await startMatch(page, 'endless');
  await dropToEnd(page);
  const score = await page.evaluate(() => /** @type {any} */ (window.__GAME__).lastRun.score);
  let texts = await resultTexts(page);
  expect(texts).toContain(`SCORE ${score}`);
  expect(texts).toContain('NEW BEST');
  const saved = await page.evaluate((v) => localStorage.getItem(`splat-attack:best:endless:r${v}`), RULES_VERSION);
  expect(JSON.parse(saved).score).toBe(score);

  await playAgain(page);
  await dropToEnd(page);
  texts = await resultTexts(page);
  expect(texts.some((t) => t === 'NEW BEST' || t === `BEST ${score}`)).toBe(true);
  expect(problems).toEqual([]);
});

test('blocked storage still shows the result', async ({ page }) => {
  await page.addInitScript(() => {
    const fail = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Storage.prototype.getItem = fail;
    Storage.prototype.setItem = fail;
  });
  const problems = await openGame(page);
  await startMatch(page, 'endless');
  await dropToEnd(page);
  const texts = await resultTexts(page);
  expect(texts.some((t) => /^SCORE \d+$/.test(t))).toBe(true);
  expect(texts).toContain('BEST -');
  expect(problems).toEqual([]);
});
