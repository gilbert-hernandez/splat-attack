import { expect, test } from '@playwright/test';
import { advance, matchState, openGame, startStopped, waitFrames } from './support.js';

// SA-15: the rival's inspiration tell and sound, screen shake, score popups, reduced motion, and the
// N and U debug keys.

const match = (page, read) => page.evaluate(read);

async function press(page, code) {
  await page.keyboard.press(code);
  await waitFrames(page, 3);
}

/** What the juice shows now, once a frame has drawn it. */
const juice = async (page) => {
  await waitFrames(page, 2);
  return match(page, () => {
    const m = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    const ui = /** @type {any} */ (window.__GAME__.scene.getScene('UI'));
    const cam = m.cameras.main;
    const text = m.inspire?.text;
    const board = m.rivalView;
    return {
      inspired: m.rivalBot?.inspired ?? null,
      callout: m.inspire ? m.inspire.showing() : null,
      calloutBounds: text?.visible ? (({ x, width }) => ({ left: x, right: x + width }))(text.getBounds()) : null,
      rivalBoard: board ? { left: board.left(0), right: board.left(7) } : null,
      labelTint: m.inspire?.labelTint() ?? null,
      paint: m.inspire ? `#${m.inspire.paint.toString(16).padStart(6, '0')}` : null,
      scroll: { x: cam.scrollX, y: cam.scrollY },
      uiScroll: { x: ui.cameras.main.scrollX, y: ui.cameras.main.scrollY },
      buttonsFixed: Object.values(m.buttons).every((b) => b.scrollFactorX === 0 && b.scrollFactorY === 0),
      labelFixed: m.rivalText ? m.rivalText.scrollFactorX === 0 : null,
      popups: m.popups.shown(),
      fps: m.debug.fpsText.visible ? m.debug.fpsText.text : null,
      edited: m.runner.replay === null,
    };
  });
};

/**
 * Runs ticks one at a time in the page (with `mask` held) until `until` holds for the Match scene or
 * `limit` ticks pass. Returns the ticks run, or -1 if it never held.
 * @param {string} until the body of a function of the Match scene, e.g. 'return m.shake.strength() > 0'
 */
const tickUntil = (page, until, mask = 0, limit = 1200) =>
  page.evaluate(
    ([body, held, most]) => {
      const m = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
      const done = new Function('m', body);
      for (let t = 1; t <= most; t++) {
        m.runner.advance(1, held);
        if (done(m)) return t;
      }
      return -1;
    },
    [until, mask, limit],
  );

const sfxRecent = (page) => match(page, () => [.../** @type {any} */ (window.__GAME__.registry.get('sfx')).recent]);

/** Ticks until the rival's mood is `inspired`, at most `limit`. */
async function untilMood(page, inspired, limit = 2000) {
  for (let t = 0; t < limit; t += 10) {
    if ((await juice(page)).inspired === inspired) return;
    await advance(page, 10, 0);
  }
  throw new Error(`the rival never became ${inspired ? 'inspired' : 'slumped'}`);
}

for (const [orientation, viewport] of [
  ['landscape', { width: 960, height: 540 }],
  ['portrait', { width: 375, height: 667 }],
]) {
  test(`${orientation}: N starts a bout; the callout fits the rival board, the label pulses, the sound plays once`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const problems = await openGame(page);
    await startStopped(page, 'ladder');
    expect(await juice(page)).toMatchObject({ inspired: false, callout: false, labelTint: '#ffffff' });
    await press(page, 'KeyN');
    expect((await juice(page)).edited).toBe(true);
    await untilMood(page, true);
    // The tell starts on the tick the mood turns.
    await advance(page, 1, 0);
    const shown = await juice(page);
    expect(shown.callout).toBe(true);
    expect(shown.labelTint).toBe(shown.paint);
    expect(shown.calloutBounds.left).toBeGreaterThanOrEqual(shown.rivalBoard.left - 1);
    expect(shown.calloutBounds.right).toBeLessThanOrEqual(shown.rivalBoard.right + 1);
    expect((await sfxRecent(page)).filter((s) => s === 'rival-inspired')).toHaveLength(1);

    // Hidden under Pause.
    await match(page, () => /** @type {any} */ (window.__GAME__.scene.getScene('Match')).openPause());
    await waitFrames(page);
    expect((await juice(page)).callout).toBe(false);
    await match(page, () => /** @type {any} */ (window.__GAME__.scene.getScene('Pause')).resume());
    await page.waitForFunction(() => !window.__GAME__.scene.isActive('Pause'));

    // The callout goes after a while; the label pulses until the bout ends, then goes back.
    await advance(page, 120, 0);
    expect((await juice(page)).callout).toBe(false);
    await press(page, 'KeyN');
    await untilMood(page, false);
    await advance(page, 1, 0);
    expect((await juice(page)).labelTint).toBe('#ffffff');
    expect(problems).toEqual([]);
  });
}

test('Endless has no rival tell, and N does nothing there', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'endless');
  await press(page, 'KeyN');
  expect(await juice(page)).toMatchObject({ inspired: null, callout: null, edited: false });
  expect(problems).toEqual([]);
});

test('U shows and hides the FPS readout', async ({ page }) => {
  await openGame(page);
  await startStopped(page, 'endless');
  await press(page, 'KeyU');
  await waitFrames(page, 10);
  expect((await juice(page)).fps).toMatch(/^\d+ FPS$/);
  await press(page, 'KeyU');
  expect((await juice(page)).fps).toBeNull();
});

test("gunk landing on the player's board shakes the boards, not the HUD or buttons, and settles exactly", async ({
  page,
}) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  const still = await juice(page);
  expect(still).toMatchObject({ scroll: { x: 0, y: 0 }, buttonsFixed: true, labelFixed: true });

  // The rival's gunk doesn't shake anything.
  await press(page, 'KeyH');
  expect(await tickUntil(page, 'return m.shake.strength() > 0 || m.runner.rival.pending === 0', 16)).toBeGreaterThan(0);
  expect(await match(page, () => window.__GAME__.scene.getScene('Match').shake.strength())).toBe(0);

  await press(page, 'KeyG');
  expect(await tickUntil(page, 'return m.shake.strength() > 0', 16)).toBeGreaterThan(0);
  const { scroll } = await juice(page);
  expect(scroll.x !== 0 || scroll.y !== 0).toBe(true);
  expect((await juice(page)).uiScroll).toEqual({ x: 0, y: 0 });
  await advance(page, 40, 0);
  expect((await juice(page)).scroll).toEqual({ x: 0, y: 0 });
  expect(problems).toEqual([]);
});

test('a splat on the player board shows +points that rise and go', async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'endless');
  // The stains board: dropping the pair in place splats the reds.
  for (let i = 0; i < 3; i++) await press(page, 'KeyB');
  expect(await tickUntil(page, 'return m.popups.model.popups.length > 0')).toBeGreaterThan(0);
  const { popups } = await juice(page);
  expect(popups.length).toBeGreaterThan(0);
  expect(popups[0]).toMatch(/^\+[\d,]+$/);
  expect((await matchState(page)).score).toBeGreaterThan(0);
  await advance(page, 120, 0);
  expect((await juice(page)).popups).toEqual([]);
  expect(problems).toEqual([]);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test("nothing shakes, popups don't rise and the chain readout doesn't punch", async ({ page }) => {
    const problems = await openGame(page);
    await startStopped(page, 'endless');
    await press(page, 'KeyG');
    expect(await tickUntil(page, 'return m.shake.strength() > 0 || m.runner.state.pending === 0', 16)).toBeGreaterThan(
      0,
    );
    expect(await tickUntil(page, 'return m.shake.strength() > 0', 16, 60)).toBe(-1);
    // The Bomb board, with a full meter: Bomb with the pair in place, then its fallout splats.
    for (let i = 0; i < 5; i++) await press(page, 'KeyB');
    await press(page, 'KeyI');
    await advance(page, 1, 64);
    const calm = () =>
      match(page, () => {
        const m = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
        return {
          reduced: m.reducedMotion,
          scroll: [m.cameras.main.scrollX, m.cameras.main.scrollY],
          rises: m.popups.model.draw(m.popups.reduced).map((p) => p.rise),
          chainScale: m.chain.text.scaleX,
        };
      });
    let popped = 0;
    for (let i = 0; i < 12; i++) {
      await advance(page, 10, 16);
      await waitFrames(page, 2);
      const now = await calm();
      expect(now).toMatchObject({ reduced: true, scroll: [0, 0], chainScale: 1 });
      expect(now.rises.every((r) => r === 0)).toBe(true);
      popped += now.rises.length;
    }
    expect(popped).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
