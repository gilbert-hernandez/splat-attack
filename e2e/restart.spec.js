import { expect, test } from '@playwright/test';
import { openGame, openPause, startMatch, clickButton, waitForScene, waitFrames, intoMatch } from './support.js';

// A new run keeps nothing from the last one but bests and the input mode: no listeners, objects or
// scenes left behind, and a fresh match.

/** What a session leaves around: listeners, display objects and running scenes. */
const sessionCounts = (page) =>
  page.evaluate(() => {
    const game = /** @type {any} */ (window.__GAME__);
    const scenes = game.scene.getScenes(true);
    const keyboard = (scene) => {
      const kb = scene.input?.keyboard;
      return kb ? kb.eventNames().reduce((sum, name) => sum + kb.listenerCount(name), 0) : 0;
    };
    return {
      layout: game.registry.get('layout').listeners.size,
      blur: game.events.listenerCount('blur'),
      hidden: game.events.listenerCount('hidden'),
      resize: game.scale.listenerCount('resize'),
      scenes: scenes.map((s) => s.scene.key).sort(),
      objects: Object.fromEntries(scenes.map((s) => [s.scene.key, s.children.length])),
      keys: Object.fromEntries(scenes.map((s) => [s.scene.key, keyboard(s)])),
    };
  });

/** The new match's state that must start fresh. */
const fresh = (page) =>
  page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    const { state, rival } = match.runner;
    return {
      seed: match.setup.seed,
      score: state.score,
      runScore: match.run.score,
      meters: [state.meter, rival?.meter ?? 0],
      pending: [state.pending, rival?.pending ?? 0],
      choice: match.keys.choice.open,
      gameOver: match.gameOverText.visible,
      chain: match.chain.text.visible,
      hud: /** @type {any} */ (window.__GAME__.scene.getScene('UI')).scoreText.text,
    };
  });

const CLEAN = {
  score: 0,
  runScore: 0,
  meters: [0, 0],
  pending: [0, 0],
  choice: false,
  gameOver: false,
  chain: false,
  hud: '0',
};

async function toResult(page) {
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
}

test('three runs in a row each start clean and leave nothing behind', async ({ page }) => {
  test.setTimeout(120000);
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  const first = await sessionCounts(page);
  const seeds = [(await fresh(page)).seed];
  expect(await fresh(page)).toMatchObject(CLEAN);

  for (let run = 0; run < 3; run++) {
    // Leave something to clean up: a full meter, pending gunk and the choice open, then lose.
    await page.keyboard.press('KeyM');
    await page.keyboard.press('KeyG');
    await page.keyboard.press('KeyR');
    await toResult(page);
    await page.keyboard.press('Enter');
    await intoMatch(page);
    await waitFrames(page);
    const state = await fresh(page);
    expect(state, `run ${run + 2}`).toMatchObject(CLEAN);
    seeds.push(state.seed);
    expect(await sessionCounts(page), `run ${run + 2}`).toEqual(first);
  }
  expect(new Set(seeds).size).toBe(seeds.length);
  expect(problems).toEqual([]);
});

test('quitting with a full meter and gunk pending, then starting again, starts clean', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'ladder');
  const first = await sessionCounts(page);
  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyG');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => {
    const { state } = /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner;
    return state.meter > 0 && state.pending > 0;
  });
  await openPause(page);
  await clickButton(page, 'Pause', 'quitButton');
  await waitForScene(page, 'Title');
  await waitFrames(page);
  await startMatch(page, 'ladder');
  expect(await fresh(page)).toMatchObject(CLEAN);
  expect(await sessionCounts(page)).toEqual(first);
  expect(problems).toEqual([]);
});
