import { expect, test } from '@playwright/test';
import { SIMULATIONS, VIEWS, svgValues } from '../scripts/colorblindCore.js';
import { advance, openGame, startStopped, waitFrames } from './support.js';

// `npm run colorblind` only (COLORBLIND=1): ten screenshots of the all-colors debug board for Gilbert
// to judge. The filters go on the test page's canvas for each screenshot and come off after.
test.skip(!process.env.COLORBLIND, 'run with npm run colorblind');

const FOLDER = 'test-results/colorblind';
// The colors board is the seventh prepared board.
const COLORS_BOARD = 7;

for (const [orientation, viewport] of [
  ['landscape', { width: 960, height: 540 }],
  ['portrait', { width: 375, height: 667 }],
]) {
  test(`${orientation}: all colors, unfiltered and under each simulation`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const problems = await openGame(page);
    await startStopped(page, 'endless');
    for (let i = 0; i < COLORS_BOARD; i++) {
      await page.keyboard.press('KeyB');
      await waitFrames(page, 3);
    }
    await advance(page, 1, 0);
    const canvas = page.locator('canvas');
    await page.evaluate(
      (filters) => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.style.position = 'absolute';
        svg.innerHTML = filters
          .map(([id, values]) => `<filter id="cb-${id}"><feColorMatrix type="matrix" values="${values}"/></filter>`)
          .join('');
        document.body.append(svg);
      },
      Object.entries(SIMULATIONS).map(([id, m]) => [id, svgValues(m)]),
    );
    for (const view of VIEWS) {
      await canvas.evaluate((el, id) => (el.style.filter = id === 'normal' ? '' : `url(#cb-${id})`), view);
      await waitFrames(page, 2);
      await canvas.screenshot({ path: `${FOLDER}/${orientation}-${view}.png` });
    }
    await canvas.evaluate((el) => (el.style.filter = ''));
    expect(await canvas.evaluate((el) => el.style.filter)).toBe('');
    expect(problems).toEqual([]);
  });
}
