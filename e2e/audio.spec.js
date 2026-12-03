import { expect, test } from '@playwright/test';
import {
  advance,
  blurWindow,
  fingers,
  openGame,
  openPause,
  startMatch,
  startStopped,
  toPage,
  useTouch,
  waitForScene,
  waitFrames,
} from './support.js';

// Sound effects (SA-16). Dev builds keep the last slugs played in the sound player's `recent`, so these
// tests check what played without listening. Muted, throttled and locked requests aren't listed.

const sfxState = (page) =>
  page.evaluate(() => {
    const sfx = /** @type {any} */ (window.__GAME__.registry.get('sfx'));
    return { recent: [...sfx.recent], muted: sfx.muted, missing: sfx.missing() };
  });

const played = async (page) => (await sfxState(page)).recent;

const clearPlayed = (page) =>
  page.evaluate(() => {
    /** @type {any} */ (window.__GAME__.registry.get('sfx')).recent.length = 0;
  });

const toggleLabel = (page, sceneKey) =>
  page.evaluate((k) => /** @type {any} */ (window.__GAME__.scene.getScene(k)).soundToggle.label, sceneKey);

test('every sound loads, with no missing-sound warning', async ({ page }) => {
  const warnings = [];
  page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()));
  const problems = await openGame(page);
  expect((await sfxState(page)).missing).toEqual([]);
  expect(warnings.filter((w) => w.includes('[audio]'))).toEqual([]);
  expect(problems).toEqual([]);
});

test("a match's sounds come from what happens on the board", async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'endless', 7);
  await clearPlayed(page);
  // Straight drops until the board tops out; frames pass between pairs, so throttles don't hide them.
  for (let i = 0; i < 200 && !(await page.evaluate(() => window.__GAME__.scene.getScene('Match').runner.over)); i++) {
    await advance(page, 30, 16);
    await waitFrames(page, 1);
  }
  const during = await played(page);
  for (const slug of ['land', 'splat', 'game-over']) expect(during, slug).toContain(slug);
  expect(during.filter((s) => s === 'game-over')).toHaveLength(1);
  expect(problems).toEqual([]);
});

test("a first run's result plays new-best", async ({ page }) => {
  const problems = await openGame(page);
  // A recordable run (a seeded restart isn't), hurried to its end.
  await startMatch(page, 'endless');
  await page.evaluate(() => {
    const { runner } = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    runner.manual = true;
    for (let i = 0; i < 20000 && !runner.over; i++) runner.advance(1, 16);
  });
  await advance(page, 120, 0);
  await waitForScene(page, 'Result');
  expect(await played(page)).toContain('new-best');
  expect(problems).toEqual([]);
});

test('sounds asked for before the first input are dropped, not played later', async ({ page }) => {
  const problems = await openGame(page);
  expect(await page.evaluate(() => window.__GAME__.sound.locked)).toBe(true);
  const result = await page.evaluate(() => /** @type {any} */ (window.__GAME__.registry.get('sfx')).play('bomb'));
  expect(result).toBe('locked');
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => !window.__GAME__.sound.locked);
  await waitFrames(page, 3);
  expect(await played(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test('menu keys sound like their buttons, and the mouse hover ticks', async ({ page }) => {
  const problems = await openGame(page);
  // The first input of a visit unlocks audio; this click is on no button.
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => !window.__GAME__.sound.locked);
  await clearPlayed(page);
  await page.keyboard.press('Enter');
  await waitForScene(page, 'ModeSelect');
  await waitFrames(page);
  const at = await page.evaluate(() => {
    const b = /** @type {any} */ (window.__GAME__.scene.getScene('ModeSelect')).endlessButton;
    return { x: b.x, y: b.y };
  });
  const { x, y } = await toPage(page, at.x, at.y);
  await page.mouse.move(x, y);
  await waitFrames(page, 2);
  await page.keyboard.press('Escape');
  await waitForScene(page, 'Title');
  expect(await played(page)).toEqual(['ui-click', 'ui-hover', 'ui-back']);
  expect(problems).toEqual([]);
});

test('a match start and a pause on focus loss each play once', async ({ page }) => {
  const problems = await openGame(page);
  await startMatch(page, 'endless');
  expect(await played(page)).toContain('match-start');
  await clearPlayed(page);
  await blurWindow(page);
  await waitForScene(page, 'Pause');
  await blurWindow(page);
  await waitFrames(page);
  expect(await played(page)).toEqual(['pause']);
  expect(problems).toEqual([]);
});

test('M mutes every sound, the title toggle follows, and a reload remembers it', async ({ page }) => {
  const problems = await openGame(page);
  expect(await toggleLabel(page, 'Title')).toBe('SOUND ON');
  await page.keyboard.press('KeyM');
  await waitFrames(page);
  expect((await sfxState(page)).muted).toBe(true);
  expect(await toggleLabel(page, 'Title')).toBe('SOUND OFF');
  await clearPlayed(page);
  await startMatch(page, 'endless');
  await openPause(page);
  expect(await played(page)).toEqual([]);

  await page.reload();
  await waitForScene(page, 'Title');
  await waitFrames(page);
  expect((await sfxState(page)).muted).toBe(true);
  expect(await toggleLabel(page, 'Title')).toBe('SOUND OFF');
  await page.keyboard.press('KeyM');
  await waitFrames(page);
  expect(await toggleLabel(page, 'Title')).toBe('SOUND ON');
  expect(await page.evaluate(() => localStorage.getItem('splat-attack:muted'))).toBe('0');
  expect(problems).toEqual([]);
});

test('blocked storage starts with sound on and M still mutes for the visit', async ({ page }) => {
  await page.addInitScript(() => {
    const fail = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Storage.prototype.getItem = fail;
    Storage.prototype.setItem = fail;
  });
  const problems = await openGame(page);
  expect((await sfxState(page)).muted).toBe(false);
  await page.keyboard.press('KeyM');
  await waitFrames(page);
  expect((await sfxState(page)).muted).toBe(true);
  expect(await toggleLabel(page, 'Title')).toBe('SOUND OFF');
  expect(problems).toEqual([]);
});

test.describe('by touch', () => {
  test.use({ hasTouch: true });

  test('the pause toggle mutes and unmutes in portrait, and the match stays paused', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const problems = await openGame(page);
    await startMatch(page, 'endless');
    await useTouch(page);
    await openPause(page);
    const finger = await fingers(page);
    const tapToggle = async () => {
      const at = await page.evaluate(() => {
        const { text } = /** @type {any} */ (window.__GAME__.scene.getScene('Pause')).soundToggle;
        const b = text.getBounds();
        return { x: b.centerX, y: b.centerY };
      });
      const { x, y } = await toPage(page, at.x, at.y);
      await finger.press(x, y);
      await finger.lift();
    };
    await clearPlayed(page);
    await tapToggle();
    expect((await sfxState(page)).muted).toBe(true);
    expect(await toggleLabel(page, 'Pause')).toBe('SOUND OFF');
    await tapToggle();
    expect((await sfxState(page)).muted).toBe(false);
    expect(await toggleLabel(page, 'Pause')).toBe('SOUND ON');
    // Unmuting confirms with a click; muting is silent.
    expect(await played(page)).toEqual(['ui-click']);
    expect(await page.evaluate(() => window.__GAME__.scene.isActive('Pause'))).toBe(true);
    expect(problems).toEqual([]);
  });
});
