import { expect, test } from '@playwright/test';
import { advance, advanceToEnd, fingers, inputMode, openGame, toPage, waitForScene, waitFrames } from './support.js';

// The whole loop by touch alone. Only the end of each match is hurried, through the test hooks.
test.use({ hasTouch: true });

/** Taps a button stored on a scene (a menu Button, or a match button by name). */
async function tap(page, finger, sceneKey, name) {
  const at = await page.evaluate(
    ([k, n]) => {
      const scene = /** @type {any} */ (window.__GAME__.scene.getScene(k));
      const b = scene.buttons?.[n] ?? scene[n];
      return { x: b.x, y: b.y };
    },
    [sceneKey, name],
  );
  const { x, y } = await toPage(page, at.x, at.y);
  await finger.press(x, y);
  await finger.lift();
}

/** On the ladder screen, once it takes touches, taps START. */
async function tapLadderStart(page, finger) {
  await waitForScene(page, 'Ladder');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Ladder')).ready);
  await tap(page, finger, 'Ladder', 'startButton');
}

/** Ends the running match at once and waits until the result takes touches. */
async function finishMatch(page) {
  await page.evaluate(() => {
    /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner.manual = true;
  });
  await advanceToEnd(page);
  await advance(page, 60, 0);
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
}

const seed = (page) =>
  page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner.replay.seed);

for (const size of [
  { width: 375, height: 667 },
  { width: 844, height: 390 },
]) {
  for (const mode of ['ladder', 'endless']) {
    test(`${mode} by touch alone at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      const problems = await openGame(page);
      const finger = await fingers(page);
      expect(await inputMode(page)).toBe('touch');

      await tap(page, finger, 'Title', 'startButton');
      await waitForScene(page, 'ModeSelect');
      await waitFrames(page);
      await tap(page, finger, 'ModeSelect', `${mode}Button`);
      if (mode === 'ladder') await tapLadderStart(page, finger);
      await waitForScene(page, 'UI');
      await waitFrames(page);
      expect(await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).mode)).toBe(mode);

      await tap(page, finger, 'Match', 'pause');
      await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause')?.ready);
      await tap(page, finger, 'Pause', 'resumeButton');
      await page.waitForFunction(() => window.__GAME__.scene.isActive('Match'));
      await waitFrames(page);

      const first = await seed(page);
      await finishMatch(page);
      await tap(page, finger, 'Result', 'againButton');
      if (mode === 'ladder') await tapLadderStart(page, finger);
      await waitForScene(page, 'UI');
      await waitFrames(page);
      expect(await seed(page)).not.toBe(first);
      expect(
        await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner.state.score),
      ).toBe(0);

      await finishMatch(page);
      await tap(page, finger, 'Result', 'titleButton');
      await waitForScene(page, 'Title');
      expect(await inputMode(page)).toBe('touch');
      expect(problems).toEqual([]);
    });
  }
}

/** Wins the running Ladder match at once (debug), and waits until the result takes touches. */
async function winMatch(page) {
  await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).debug.forceEnd(1));
  await waitForScene(page, 'Result');
  await page.waitForFunction(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).ready);
}

const mainButton = (page) =>
  page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Result')).againButton.label.text);
const run = (page) =>
  page.evaluate(() => {
    const { rival, lap, matches, end } = /** @type {any} */ (window.__GAME__).run;
    return { rival, lap, matches: matches.length, end };
  });

for (const size of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`Ladder: NEXT RIVAL, run over, PLAY AGAIN and quit by touch at ${size.width}x${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const problems = await openGame(page);
    const finger = await fingers(page);
    await tap(page, finger, 'Title', 'startButton');
    await waitForScene(page, 'ModeSelect');
    await waitFrames(page);
    await tap(page, finger, 'ModeSelect', 'ladderButton');
    await tapLadderStart(page, finger);
    await waitForScene(page, 'UI');
    await waitFrames(page);

    await winMatch(page);
    expect(await mainButton(page)).toBe('NEXT RIVAL');
    await tap(page, finger, 'Result', 'againButton');
    await tapLadderStart(page, finger);
    await waitForScene(page, 'UI');
    await waitFrames(page);
    expect(await run(page)).toMatchObject({ rival: 2, lap: 1, matches: 1, end: null });

    await finishMatch(page);
    expect(await mainButton(page)).toBe('PLAY AGAIN');
    await tap(page, finger, 'Result', 'againButton');
    await tapLadderStart(page, finger);
    await waitForScene(page, 'UI');
    await waitFrames(page);
    expect(await run(page)).toMatchObject({ rival: 1, lap: 1, matches: 0, end: null });

    await tap(page, finger, 'Match', 'pause');
    await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause')?.ready);
    await tap(page, finger, 'Pause', 'quitButton');
    await waitForScene(page, 'Title');
    expect(await inputMode(page)).toBe('touch');
    expect(problems).toEqual([]);
  });
}
