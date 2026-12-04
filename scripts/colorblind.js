// `npm run colorblind` (SA-15): screenshots a match on the all-colors debug board, unfiltered and under
// protanopia, deuteranopia, tritanopia and grayscale, in landscape and portrait (e2e/colorblind.spec.js,
// which other e2e runs skip), then prints how close the five paint colors land in each view. The
// numbers are information only; Gilbert judges the screenshots.
import { spawnSync } from 'node:child_process';
import { VIEW } from '../src/config/view.js';
import { closestPairs, formatPairs } from './colorblindCore.js';

export const FOLDER = 'test-results/colorblind';

const run = spawnSync('npx', ['playwright', 'test', 'e2e/colorblind.spec.js', '--project=dev', '--workers=1'], {
  stdio: 'inherit',
  env: { ...process.env, COLORBLIND: '1' },
});
console.log('\nPaint colors, closest pair in each view (CIE76 ΔE, information only):');
for (const line of formatPairs(closestPairs(VIEW.paintColors))) console.log(`  ${line}`);
if (run.status === 0) console.log(`\nScreenshots: ${FOLDER}/`);
process.exit(run.status ?? 1);
