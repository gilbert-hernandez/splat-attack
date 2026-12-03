import { readFileSync } from 'node:fs';

// Text widths in the game font, from its own advance widths, so layout tests catch real overflow.
// Reads the TrueType tables it needs: head (units per em), hhea and hmtx (advances), cmap format 4.

const font = readFileSync(new URL('../../src/assets/fonts/Silkscreen-Regular.ttf', import.meta.url));
const tables = {};
for (let i = 0; i < font.readUInt16BE(4); i++) {
  const at = 12 + 16 * i;
  tables[font.toString('latin1', at, at + 4)] = font.readUInt32BE(at + 8);
}
const unitsPerEm = font.readUInt16BE(tables.head + 18);
const metrics = font.readUInt16BE(tables.hhea + 34);
const advance = (glyph) => font.readUInt16BE(tables.hmtx + 4 * Math.min(glyph, metrics - 1));

/** The glyph for a code point, from the first format 4 subtable. */
function glyphOf(code) {
  const cmap = tables.cmap;
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const sub = cmap + font.readUInt32BE(cmap + 4 + 8 * i + 4);
    if (font.readUInt16BE(sub) !== 4) continue;
    const segments = font.readUInt16BE(sub + 6) / 2;
    const ends = sub + 14;
    const starts = ends + 2 * segments + 2;
    const deltas = starts + 2 * segments;
    const offsets = deltas + 2 * segments;
    for (let k = 0; k < segments; k++) {
      if (code > font.readUInt16BE(ends + 2 * k)) continue;
      const start = font.readUInt16BE(starts + 2 * k);
      if (code < start) return 0;
      const delta = font.readInt16BE(deltas + 2 * k);
      const offset = font.readUInt16BE(offsets + 2 * k);
      if (offset === 0) return (code + delta) & 0xffff;
      const glyph = font.readUInt16BE(offsets + 2 * k + offset + 2 * (code - start));
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  }
  return 0;
}

/**
 * How wide `text` is in the game font at `size` px. Characters the font lacks count as its widest.
 * @param {string} text
 * @param {number} size
 */
export function textWidth(text, size) {
  let units = 0;
  for (const char of text) {
    const glyph = glyphOf(char.codePointAt(0));
    units += glyph === 0 ? 875 : advance(glyph);
  }
  return (units / unitsPerEm) * size;
}
