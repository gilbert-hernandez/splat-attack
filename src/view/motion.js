// Motion helpers for the match's juice (SA-15). Reduced motion turns off shake, popup rise and the
// callouts' punch; everything else still shows.

/** True when the system asks for reduced motion. False where it can't be read (Node, old browsers). */
export function prefersReducedMotion() {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

/**
 * Calls `onChange` whenever the reduced-motion setting changes. Returns a function that stops listening.
 * @param {(reduced: boolean) => void} onChange
 */
export function watchReducedMotion(onChange) {
  try {
    const query = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return () => {};
    const handler = (event) => onChange(event.matches);
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  } catch {
    return () => {};
  }
}

/**
 * A callout's scale `age` ticks after it punched in: from `scale` down to 1 over `ticks`, or 1 with
 * reduced motion.
 * @param {number} age
 * @param {{scale: number, ticks: number}} punch
 * @param {boolean} [reduced]
 */
export function punchScale(age, { scale, ticks }, reduced = false) {
  if (reduced || age >= ticks || ticks <= 0) return 1;
  return scale - ((scale - 1) * Math.max(0, age)) / ticks;
}

/**
 * A pulse's alpha `ticks` into it: from 1 down to `minAlpha` and back over `period` ticks.
 * @param {number} ticks
 * @param {{ticks: number, minAlpha: number}} pulse
 */
export function pulseAlpha(ticks, { ticks: period, minAlpha }) {
  const phase = (ticks % period) / period;
  const depth = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
  return 1 - (1 - minAlpha) * depth;
}
