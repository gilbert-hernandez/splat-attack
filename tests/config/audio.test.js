import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AUDIO } from '../../src/config/index.js';

const root = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url));

/** Slugs in ASSETS.md's sound table: | `slug` | trigger | notes |, from its heading to the next one. */
function soundTableSlugs() {
  const md = readFileSync(root('ASSETS.md'), 'utf8');
  const start = md.indexOf('## Sound effects');
  const next = md.indexOf('\n## ', start + 1);
  const section = md.slice(start, next === -1 ? undefined : next);
  return [...section.matchAll(/^\|\s*`([a-z0-9-]+)`\s*\|/gm)].map((m) => m[1]);
}

const slugs = Object.keys(AUDIO.sounds).sort();

describe('AUDIO config', () => {
  it('configures exactly the sounds in the ASSETS.md table', () => {
    expect(slugs).toEqual(soundTableSlugs().sort());
  });

  it('has a WAV for every sound and no stray WAVs', () => {
    const files = readdirSync(root('src/assets/sfx'))
      .filter((f) => f.endsWith('.wav'))
      .map((f) => f.replace(/\.wav$/, ''))
      .sort();
    expect(files).toEqual(slugs);
  });

  it('uses slugs of lowercase letters, digits and single hyphens', () => {
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('has sane per-sound values', () => {
    for (const s of Object.values(AUDIO.sounds)) {
      expect(s.volume).toBeGreaterThan(0);
      expect(s.volume).toBeLessThanOrEqual(1);
      expect(s.minIntervalMs).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(s.maxVoices) && s.maxVoices >= 1).toBe(true);
      expect(s.pitchJitter).toBeGreaterThanOrEqual(0);
    }
    expect(AUDIO.masterVolume).toBeGreaterThan(0);
    expect(AUDIO.masterVolume).toBeLessThanOrEqual(1);
  });
});
