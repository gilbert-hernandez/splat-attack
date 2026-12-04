import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { RULES_VERSION } from '../src/config/rules.js';
import { SCORES_KEY, openGame, startMatch, storedScores, waitForScene, waitFrames } from './support.js';

// Arcade Scores v1 (SA-32): old bests move into the Arcade key, each finished run is queued there,
// and a game framed by a same-origin page posts the run to it.

const LADDER = `ladder-r${RULES_VERSION}`;
const ENDLESS = `endless-r${RULES_VERSION}`;

/** Plays the match out for real (soft drops until the player tops out), in the page or a frame. */
function dropToEnd(target) {
  return target.evaluate((wait) => {
    const { runner } = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    runner.manual = true;
    for (let i = 0; i < 20000 && !runner.over; i++) runner.advance(1, 16);
    runner.advance(wait + 5, 0);
  }, FLOW.gameOverTicks);
}

async function toResult(page) {
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
}

const resultTexts = (page) =>
  page.evaluate(() =>
    /** @type {any} */ (window.__GAME__.scene.getScene('Result')).children.list
      .filter((c) => c.type === 'Text')
      .map((t) => t.text),
  );

const modeBests = (page) =>
  page.evaluate(() => {
    const scene = /** @type {any} */ (window.__GAME__.scene.getScene('ModeSelect'));
    return [scene.ladderBest.text, scene.endlessBest.text];
  });

const lastRun = (page) => page.evaluate(() => /** @type {any} */ (window.__GAME__).lastRun);

test('an earlier best moves into the Arcade key under rulesVersion 1, and rulesVersion 2 starts over', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('splat-attack:best:ladder:r1')) {
      localStorage.setItem('splat-attack:best:ladder:r1', JSON.stringify({ score: 12340, matches: 3, laps: 1 }));
    }
  });
  const problems = await openGame(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'ModeSelect');
  await waitFrames(page);
  // The r1 best is kept, but the mode select shows the current rules' bests (SA-15: rulesVersion 2).
  expect(await modeBests(page)).toEqual(['NO BEST YET', 'NO BEST YET']);
  const stored = await storedScores(page);
  expect(stored.best['ladder-r1']).toMatchObject({ score: 12340, gameVersion: 'pre-0.2.2' });
  expect(stored.pending ?? []).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('splat-attack:best:ladder:r1'))).not.toBeNull();
  expect(problems).toEqual([]);
});

test('a finished run sets the best and is queued for Arcade, once per run', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'endless');
  await dropToEnd(page);
  await toResult(page);
  const record = await lastRun(page);
  expect(await resultTexts(page)).toContain(`NEW BEST ${record.score.toLocaleString('en-US')}`);
  let stored = await storedScores(page);
  expect(stored.best[ENDLESS].score).toBe(record.score);
  expect(stored.best[LADDER]).toBeUndefined();
  expect(stored.pending).toHaveLength(1);
  expect(stored.pending[0]).toMatchObject({
    game: 'splat-attack',
    mode: ENDLESS,
    score: record.score,
    gameVersion: record.gameVersion,
    timeMs: Math.round((record.stats.ticks * 1000) / 60),
    stats: { matches: 1, seed: record.seed, rulesVersion: RULES_VERSION },
  });

  // Leaving the result doesn't record the run again.
  await page.keyboard.press('Escape');
  await waitForScene(page, 'Title');
  stored = await storedScores(page);
  expect(stored.pending).toHaveLength(1);
  expect(problems).toEqual([]);
});

test('framed by a same-origin page, a finished run is posted to it', async ({ page }) => {
  await page.route('**/__frame.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!DOCTYPE html><html><body>
        <script>
          window.received = [];
          addEventListener('message', (e) => {
            if (e.origin === location.origin) window.received.push(e.data);
          });
        </script>
        <iframe id="game" src="/" width="960" height="540"></iframe>
      </body></html>`,
    }),
  );
  await page.goto('/__frame.html');
  const frame = page.frameLocator('#game');
  await frame.locator('canvas').waitFor();
  const game = page.frames().find((f) => f !== page.mainFrame());
  await game.waitForFunction(() => /** @type {any} */ (window).__GAME__?.scene.isActive('Title'));
  await game.evaluate(() =>
    /** @type {any} */ (window).__GAME__.scene.getScene('Title').scene.start('Match', { mode: 'endless' }),
  );
  await game.waitForFunction(() => /** @type {any} */ (window).__GAME__.scene.isActive('UI'));
  await dropToEnd(game);
  await page.waitForFunction(() => /** @type {any} */ (window).received.length > 0);

  const received = await page.evaluate(() => /** @type {any} */ (window).received);
  const stored = await game.evaluate((key) => JSON.parse(localStorage.getItem(key)), SCORES_KEY);
  expect(received).toHaveLength(1);
  expect(received[0]).toMatchObject({ type: 'arcade:score', v: 1, game: 'splat-attack', mode: ENDLESS });
  expect(received[0].id).toBe(stored.pending.at(-1).id);
  expect(received[0].score).toBe(stored.pending.at(-1).score);
});

test('opened on its own, a run is only queued and the page logs no error', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'endless');
  await dropToEnd(page);
  await toResult(page);
  expect((await storedScores(page)).pending).toHaveLength(1);
  expect(problems).toEqual([]);
});

test('blocked storage still plays, with no best and no error', async ({ page }) => {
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
  await toResult(page);
  const texts = await resultTexts(page);
  expect(texts.some((t) => /^SCORE [\d,]+$/.test(t))).toBe(true);
  expect(texts).toContain('BEST –');
  expect(problems).toEqual([]);
});
