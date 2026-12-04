// The colorblind check's color math (SA-15), shared by `npm run colorblind` and e2e/colorblind.spec.js.
// The simulations are 3×3 matrices on linear RGB: Machado, Oliveira and Fernandes (2009) at full
// severity for the three dichromacies, and Rec. 709 luminance for grayscale. SVG filters work in linear
// RGB by default, so the same numbers go into feColorMatrix.

/** @type {Record<string, number[][]>} */
export const SIMULATIONS = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  grayscale: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

/** The views captured: unfiltered, then each simulation. */
export const VIEWS = ['normal', ...Object.keys(SIMULATIONS)];

/** feColorMatrix `values` for a simulation (a 4×5 matrix, alpha kept). @param {number[][]} m */
export function svgValues(m) {
  return [...m.map((row) => [...row, 0, 0]), [0, 0, 0, 1, 0]].flat().join(' ');
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (c) => Math.min(1, Math.max(0, c));

/** A 0xRRGGBB color as sRGB channels from 0 to 1. @param {number} hex */
export function channels(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((c) => c / 255);
}

/**
 * A color as seen through a simulation, in sRGB from 0 to 1; the color itself without one.
 * @param {number[]} rgb sRGB channels
 * @param {number[][] | null} m
 */
export function simulate(rgb, m) {
  if (!m) return rgb;
  const linear = rgb.map(toLinear);
  return m.map((row) => toSrgb(clamp(row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2])));
}

/** sRGB (0 to 1) to CIE Lab, D65. @param {number[]} rgb */
export function lab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIE76 color difference. */
export function deltaE(a, b) {
  return Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
}

/**
 * For each view, the two paint colors that land closest together, and how far apart.
 * @param {Record<string, number>} colors name → 0xRRGGBB
 * @returns {{view: string, a: string, b: string, deltaE: number}[]}
 */
export function closestPairs(colors) {
  const names = Object.keys(colors);
  return VIEWS.map((view) => {
    const m = SIMULATIONS[view] ?? null;
    const seen = Object.fromEntries(names.map((n) => [n, simulate(channels(colors[n]), m)]));
    let best = { view, a: '', b: '', deltaE: Infinity };
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const d = deltaE(seen[names[i]], seen[names[j]]);
        if (d < best.deltaE) best = { view, a: names[i], b: names[j], deltaE: d };
      }
    }
    return best;
  });
}

/** The report's lines. @param {ReturnType<typeof closestPairs>} pairs */
export function formatPairs(pairs) {
  return pairs.map(
    ({ view, a, b, deltaE: d }) => `${view.padEnd(13)} closest ${`${a} / ${b}`.padEnd(16)} ΔE ${d.toFixed(1)}`,
  );
}
