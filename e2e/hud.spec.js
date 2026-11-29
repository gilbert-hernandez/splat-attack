import { expect, test } from '@playwright/test';
import { FLOW } from '../src/config/flow.js';
import { RULES_VERSION } from '../src/config/rules.js';
import {
  advance,
  clickButton,
  fingers,
  openGame,
  openPause,
  startStopped,
  toPage,
  useTouch,
  waitFrames,
} from './support.js';

// The match HUD (score, match points, level, best), the chain readout, and Pause hiding the boards.

/** The HUD's texts after drawing the match's latest tick. */
const hud = (page) =>
  page.evaluate(() => {
    const ui = /** @type {any} */ (window.__GAME__.scene.getScene('UI'));
    ui.update();
    return {
      score: ui.scoreText.text,
      match: ui.matchText?.text ?? null,
      mode: ui.modeText.text,
      level: ui.levelText.text,
      best: ui.bestText.text,
    };
  });

const seedBest = (page, mode, score) =>
  page.evaluate(
    ([m, s, v]) =>
      localStorage.setItem(`splat-attack:best:${m}:r${v}`, JSON.stringify({ score: s, matches: 1, laps: 1 })),
    [mode, score, RULES_VERSION],
  );

test('Ladder shows the run score live, the match points, level and best', async ({ page }) => {
  const problems = await openGame(page);
  await seedBest(page, 'ladder', 9800);
  await startStopped(page, 'ladder');
  expect(await hud(page)).toEqual({
    score: '0',
    match: 'MATCH 0',
    mode: 'LADDER',
    level: 'LEVEL 1',
    best: 'BEST 9,800',
  });
  await page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    match.run.score = 4000;
    match.runner.state.score = 600;
  });
  expect(await hud(page)).toMatchObject({ score: '4,600', match: 'MATCH 600' });
  expect(problems).toEqual([]);
});

test('Endless shows the score without match points, and an empty best', async ({ page }) => {
  await openGame(page);
  await startStopped(page, 'endless');
  expect(await hud(page)).toEqual({ score: '0', match: null, mode: 'ENDLESS', level: 'LEVEL 1', best: 'BEST –' });
  await page.evaluate(() => {
    /** @type {any} */ (window.__GAME__.scene.getScene('Match')).runner.state.score = 1234567;
  });
  expect((await hud(page)).score).toBe('1,234,567');
});

test('blocked storage leaves the HUD with an empty best', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
  });
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  expect((await hud(page)).best).toBe('BEST –');
  expect(problems).toEqual([]);
});

/** The chain readout: whether it shows, and its text. */
const chainShown = (page) =>
  page.evaluate(() => {
    const { text } = /** @type {any} */ (window.__GAME__.scene.getScene('Match')).chain;
    return text.visible ? text.text : null;
  });

test('the chain readout shows from the second step and hides after the hold', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'endless');
  // The debug chain board: the pair moved to the left wall and dropped makes a 6-step chain.
  await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).debug.loadBoard());
  for (let i = 0; i < 3; i++) await advance(page, 1, 1);
  expect(await chainShown(page)).toBeNull();
  // Ticks in the page, noting the chain and the readout each tick, until the next pair falls.
  const ticks = await page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    const out = [];
    for (let i = 0; i < 2000; i++) {
      const { chain, phase } = match.runner.state;
      const { text } = match.chain;
      out.push({ chain, shown: text.visible ? text.text : null });
      if (phase === 'falling' && out.some((t) => t.chain >= 2)) break;
      match.runner.advance(1, out.some((t) => t.chain >= 1) ? 0 : 16);
    }
    return out;
  });
  const seen = new Set();
  for (const { chain, shown } of ticks) {
    if (chain >= 2) {
      expect(shown).toBe(FLOW.hud.chain.replace('{n}', String(chain)));
      seen.add(chain);
    } else if (seen.size === 0) expect(shown).toBeNull();
  }
  expect(Math.max(...seen)).toBeGreaterThanOrEqual(3);
  // Still up until the hold has passed, counted in ticks.
  expect(await chainShown(page)).not.toBeNull();
  await advance(page, FLOW.chainHoldTicks, 0);
  expect(await chainShown(page)).toBeNull();
  expect(problems).toEqual([]);
});

/** What of the match shows: visible sprites of each board, its fill and frame, and the choice panel. */
const shownBoards = (page) =>
  page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    const board = (view) => {
      if (!view) return null;
      const sprites = Object.values(view.pools).flatMap((/** @type {any} */ pool) => pool.sprites);
      return {
        sprites: sprites.filter((s) => s.visible).length,
        parts: [view.fill, view.frame, ...view.nextBoxes].some((p) => p.visible),
      };
    };
    return {
      player: board(match.view),
      rival: board(match.rivalView),
      choice: match.choicePanel.visible,
      tick: match.runner.ticks,
    };
  });

/** Plays a little so both boards hold blobs, then fills the meter and opens the choice. */
async function busyMatch(page) {
  await startStopped(page, 'ladder');
  await advance(page, 50, 16);
  // M fills the player's meter (debug), Space opens the choice.
  await page.keyboard.press('KeyM');
  await page.keyboard.press('Space');
  await waitFrames(page, 2);
}

const expectHidden = (shown) => {
  expect(shown.player).toEqual({ sprites: 0, parts: false });
  expect(shown.rival).toEqual({ sprites: 0, parts: false });
  expect(shown.choice).toBe(false);
};

test('Pause by Esc hides both boards and the choice, and resuming shows them as they were', async ({ page }) => {
  const problems = await openGame(page);
  await busyMatch(page);
  const before = await shownBoards(page);
  expect(before.player.sprites).toBeGreaterThan(0);
  expect(before.rival.sprites).toBeGreaterThan(0);
  expect(before.choice).toBe(true);

  await openPause(page);
  expectHidden(await shownBoards(page));
  expect(await page.evaluate(() => window.__GAME__.scene.getScene('Pause').children.list[0].alpha)).toBe(1);

  await clickButton(page, 'Pause', 'resumeButton');
  await page.waitForFunction(() => window.__GAME__.scene.isActive('Match'));
  await waitFrames(page, 2);
  // Pausing closes the meter choice; everything else is back as it was.
  expect(await shownBoards(page)).toEqual({ ...before, choice: false });
  expect(problems).toEqual([]);
});

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('the pause button and rotating both hide the boards', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const problems = await openGame(page);
    await startStopped(page, 'ladder');
    await useTouch(page);
    await advance(page, 50, 16);
    const before = await shownBoards(page);

    const finger = await fingers(page);
    const pause = await page.evaluate(() => {
      const { x, y } = /** @type {any} */ (window.__GAME__.scene.getScene('Match')).buttons.pause;
      return { x, y };
    });
    const at = await toPage(page, pause.x, pause.y);
    await finger.press(at.x, at.y);
    await finger.lift();
    await page.waitForFunction(() => window.__GAME__.scene.getScene('Pause')?.ready);
    expectHidden(await shownBoards(page));
    // Rotating under Pause re-lays the match out, and must keep it hidden.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => window.__GAME__.scale.gameSize.width === 960);
    await waitFrames(page);
    expectHidden(await shownBoards(page));
    await page.evaluate(() => /** @type {any} */ (window.__GAME__.scene.getScene('Pause')).resume());
    await waitFrames(page, 2);
    const resumed = await shownBoards(page);
    expect(resumed.player.sprites).toBe(before.player.sprites);
    expect(resumed.tick).toBe(before.tick);

    // Rotating mid-match opens Pause, with the boards hidden.
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForFunction(() => window.__GAME__.scene.isActive('Pause'));
    await waitFrames(page);
    expectHidden(await shownBoards(page));
    expect(problems).toEqual([]);
  });
});
