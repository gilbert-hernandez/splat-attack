import { expect, test } from '@playwright/test';
import { advance, advanceToEnd, openGame, startStopped, useTouch, waitForScene, waitFrames } from './support.js';

// david's art and the game font (SA-14).

// check() is also true when no face is registered at all, so look for a loaded face.
const fontLoaded = (page) =>
  page.evaluate(() => [...document.fonts].some((f) => f.family.includes('Silkscreen') && f.status === 'loaded'));

// The browser's own report of an aborted request; the game logs nothing itself.
const networkNoise = (text) => text.startsWith('Failed to load resource');

test('the game font is loaded before the title', async ({ page }) => {
  const problems = await openGame(page);
  expect(await fontLoaded(page)).toBe(true);
  const family = await page.evaluate(() => window.__GAME__.scene.getScene('Title').versionText.style.fontFamily);
  expect(family).toContain('Silkscreen');
  expect(problems).toEqual([]);
});

test('without the font the title still opens, in the fallback font', async ({ page }) => {
  await page.route('**/Silkscreen-Regular*.ttf', (route) => route.abort());
  const problems = await openGame(page);
  expect(await fontLoaded(page)).toBe(false);
  expect(problems.filter((p) => !networkNoise(p))).toEqual([]);
});

/** A scene's nine-slice plate size, and the layout box it should fill. */
const plate = (page, sceneKey, box) =>
  page.evaluate(
    ([k, path]) => {
      const game = window.__GAME__;
      const found = game.scene.getScene(k).children.list.find((o) => o.type === 'NineSlice');
      const expected = path.reduce((o, part) => o[part], game.registry.get('layout').layout);
      return { size: [found.displayWidth, found.displayHeight], box: [expected.width, expected.height] };
    },
    [sceneKey, box],
  );

for (const view of [
  { name: 'landscape', viewport: { width: 960, height: 540 }, mode: 'endless' },
  { name: 'portrait', viewport: { width: 390, height: 844 }, mode: 'ladder' },
  { name: 'landscape touch', viewport: { width: 960, height: 540 }, mode: 'ladder', touch: true },
]) {
  test.describe(view.name, () => {
    test.use({ viewport: view.viewport, hasTouch: !!view.touch });

    test('the score and result panels fill their layout boxes', async ({ page }) => {
      const problems = await openGame(page);
      await startStopped(page, view.mode);
      if (view.touch) await useTouch(page);
      const hud = await plate(page, 'UI', ['ui', view.mode, 'panel']);
      expect(hud.size).toEqual(hud.box);
      await advanceToEnd(page);
      await advance(page, 60, 0);
      await waitForScene(page, 'Result');
      await waitFrames(page);
      if (view.touch) await useTouch(page);
      const result = await plate(page, 'Result', ['result', 'panel']);
      expect(result.size).toEqual(result.box);
      expect(problems).toEqual([]);
    });
  });
}

test.describe('portrait meters', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the rival's thin meter shows its fill without the frame, matching the engine", async ({ page }) => {
    const problems = await openGame(page);
    await startStopped(page, 'ladder');
    const read = () =>
      page.evaluate(() => {
        const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
        match.runner.rival.meter = 50;
        match.showMeters();
        const [player, rival] = match.meters;
        return {
          playerFrame: player.frame.visible,
          rivalFrame: rival.frame.visible,
          rivalFill: rival.fill.visible,
          rivalCrop: rival.fill._crop.width,
          fillWidth: rival.fill.width,
        };
      });
    const m = await read();
    expect(m).toMatchObject({ playerFrame: true, rivalFrame: false, rivalFill: true });
    expect(m.rivalCrop).toBe(Math.floor(m.fillWidth / 2));
    expect(problems).toEqual([]);
  });
});

/** The match wall's key and its top and bottom edges against the screen. */
const wall = (page) =>
  page.evaluate(() => {
    const game = window.__GAME__;
    const { wall: image } = /** @type {any} */ (game.scene.getScene('Match'));
    const { height } = game.registry.get('layout').layout.screen;
    return { key: image.texture.key, top: image.y - image.height / 2, bottom: image.y + image.height / 2, height };
  });

test("a Ladder match is set on its rival's wall, in each orientation", async ({ page }) => {
  const problems = await openGame(page);
  await startStopped(page, 'ladder');
  await page.evaluate(() => {
    const match = /** @type {any} */ (window.__GAME__.scene.getScene('Match'));
    match.begin(5, { ...match.setup, rival: 3 });
  });
  expect((await wall(page)).key).toBe('bg_wall3');
  await page.setViewportSize({ width: 375, height: 667 });
  await expect.poll(async () => (await wall(page)).key).toBe('bg_wall3_portrait');
  const w = await wall(page);
  expect(w.height).toBe(640);
  expect(-w.top).toBe(w.bottom - w.height);
  expect(-w.top).toBe(70);
  expect(problems).toEqual([]);
});

test('Endless uses its configured wall', async ({ page }) => {
  await openGame(page);
  await startStopped(page, 'endless');
  expect((await wall(page)).key).toBe('bg_wall1');
});
