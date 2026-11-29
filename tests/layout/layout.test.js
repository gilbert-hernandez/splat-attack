import { describe, expect, it } from 'vitest';
import { BOARD, FLOW, RIVALS, RULES, TEXT, VIEW } from '../../src/config/index.js';
import { layoutFor, screenFor } from '../../src/layout/layout.js';
import { rivalLabel } from '../../src/match/ladder.js';

describe('screenFor', () => {
  it.each([
    [960, 540, 960, 540],
    [844, 390, 960, 540],
    [1000, 1000, 960, 540],
    [375, 667, 360, 640],
    [390, 844, 360, 778],
    [700, 900, 360, 640],
    [390, 664, 360, 640],
    [360, 1000, 360, 780],
    [999, 1000, 360, 640],
  ])('%ix%i gives %ix%i', (w, h, width, height) => {
    expect(screenFor(w, h)).toEqual({ orientation: width > height ? 'landscape' : 'portrait', width, height });
  });

  it.each([
    [0, 0],
    [0, 500],
    [500, 0],
    [NaN, NaN],
  ])('%ix%i gives nothing', (w, h) => expect(screenFor(w, h)).toBeNull());
});

const portrait = (height, mode = undefined) => layoutFor({ orientation: 'portrait', width: 360, height }, mode);
const landscape = (mode = undefined) => layoutFor({ orientation: 'landscape', width: 960, height: 540 }, mode);

/** The named rectangles of a match: areas, buttons, boards and next boxes. */
function rects(layout, mode) {
  const { areas = {}, buttons, [mode]: boards } = layout.match;
  const out = { ...areas };
  for (const [name, r] of Object.entries(buttons)) out[`button ${name}`] = r;
  for (const [name, board] of Object.entries(boards)) {
    if (name === 'gameOver' || name === 'choice') continue;
    if ('width' in board) {
      out[name] = board;
      continue;
    }
    const { x, y, scale, next } = board;
    const b = BOARD.frameBorder * scale;
    const size = BOARD.cell * scale;
    out[name] = {
      x: x - b,
      y: y - b,
      width: BOARD.columns * size + 2 * b,
      height: BOARD.rows * size + 2 * b,
    };
    for (let i = 0; next && i < RULES.nextPairs; i++) {
      out[`next${i}`] = { x: next.x, y: next.y + i * next.spacing, ...VIEW.nextBox };
    }
  }
  for (const [name, r] of Object.entries(layout.ui[mode])) out[`hud ${name}`] = r;
  return Object.entries(out);
}

/** Pairs allowed to overlap: the HUD's area and panel hold its texts, and the chain readout sits over the board. */
function mayOverlap(name, other) {
  const pair = [name, other];
  if (pair.includes('hud chain') && pair.includes('player')) return true;
  if (pair.includes('hud panel') && pair.some((n) => n.startsWith('hud ') && n !== 'hud chain')) return true;
  if (pair.includes('hud') && pair.some((n) => n.startsWith('hud '))) return true;
  return false;
}

const inside = (r, o) => r.x >= o.x && r.y >= o.y && r.x + r.width <= o.x + o.width && r.y + r.height <= o.y + o.height;
const apart = (r, o) => r.x + r.width <= o.x || o.x + o.width <= r.x || r.y + r.height <= o.y || o.y + o.height <= r.y;
const BELOW = ['button ccw', 'button meter', 'button cw'];

/** Fails unless every rectangle is on the screen and none overlap, but the bottom buttons in `touch`. */
function expectApart(layout, mode, buttons = true) {
  const all = rects(layout, mode);
  const { width, height } = layout.screen;
  for (const [name, r] of all) {
    expect(inside(r, { x: 0, y: 0, width, height }), name).toBe(true);
    for (const [other, o] of all) {
      if (other === name || (other === 'touch' && BELOW.includes(name)) || (name === 'touch' && BELOW.includes(other)))
        continue;
      // The player's pending gunk and meter sit in the areas reserved for them.
      if ([name, other].includes('gunk') && [name, other].includes('pendingPlayer')) continue;
      if ([name, other].includes('meter') && [name, other].includes('meterPlayer')) continue;
      if (!buttons && [name, other].some((n) => n.startsWith('button '))) continue;
      if (mayOverlap(name, other)) continue;
      expect(apart(r, o), `${name} and ${other}`).toBe(true);
    }
  }
  return Object.fromEntries(all);
}

describe.each([640, 700, 780])('portrait match at height %i', (height) => {
  it.each(['ladder', 'endless'])('%s: nothing overlaps or leaves the screen', (mode) => {
    for (const input of ['keyboard', 'touch']) {
      const all = expectApart(portrait(height, input), mode);
      expect(Object.keys(all)).toHaveLength(mode === 'ladder' ? 24 : 18);
      if (mode === 'ladder') expect(inside(all.pendingPlayer, all.gunk)).toBe(true);
      for (const name of ['panel', 'mode', 'best', 'score', 'level'])
        expect(inside(all[`hud ${name}`], all.hud), name).toBe(true);
      expect(all.meterPlayer).toEqual(all.meter);
    }
  });

  it('keeps the rotate buttons and meter slot centered in the touch area', () => {
    const { areas, buttons } = portrait(height).match;
    for (const name of ['ccw', 'meter', 'cw']) {
      const r = buttons[name];
      expect(inside(r, areas.touch), name).toBe(true);
      expect(r.y - areas.touch.y).toBe(areas.touch.y + areas.touch.height - (r.y + r.height));
    }
  });

  it('gives the extra height to the touch area and keeps the boards in place', () => {
    const { match } = portrait(height);
    expect(match.areas.touch.height).toBe(120 + height - 640);
    expect(match.ladder.player.y).toBe(portrait(640).match.ladder.player.y);
  });

  it('centers menus', () => {
    const layout = portrait(height);
    expect(layout.result.panel).toMatchObject({ x: 180, y: height / 2 });
    expect(layout.title.background).toMatchObject({ x: 180, y: height / 2 });
    expect(layout.title.version.y).toBe(height - 8);
  });
});

it('layouts never change the configuration', () => {
  portrait(780, 'touch');
  landscape('touch');
  expect(portrait(640).match.areas.touch.height).toBe(120);
  expect(portrait(640).match.buttons.cw.y).toBe(520);
  expect(landscape().match.ladder.player.x).toBe(64);
});

// In keyboard mode the buttons are hidden, so only touch mode must keep them clear.
describe('landscape match in touch mode', () => {
  it.each(['ladder', 'endless'])('%s: nothing overlaps or leaves the screen', (mode) => {
    const all = expectApart(landscape('touch'), mode);
    expect(Object.keys(all)).toHaveLength(mode === 'ladder' ? 20 : 14);
  });
});

describe('rival label', () => {
  // Monospace glyphs are about 0.6 em wide.
  const fits = ({ width, height, size, format }) => {
    // Two-digit laps included.
    const longest = Math.max(...RIVALS.map((r) => rivalLabel(r.number, format, 10).length));
    return longest * size * 0.6 <= width && size <= height;
  };
  const layouts = [
    ['landscape keyboard', landscape('keyboard')],
    ['landscape touch', landscape('touch')],
    ...[640, 700, 780].flatMap((h) => [
      [`portrait ${h} keyboard`, portrait(h, 'keyboard')],
      [`portrait ${h} touch`, portrait(h, 'touch')],
    ]),
  ];

  it.each(layouts)('%s: fits the longest name and only Ladder has one', (_name, /** @type {any} */ layout) => {
    expect(fits(layout.match.ladder.rivalLabel)).toBe(true);
    expect(layout.match.endless.rivalLabel).toBeUndefined();
  });

  it('sits right above the rival in landscape and at the top of its column in portrait', () => {
    for (const layout of [landscape('keyboard'), landscape('touch')]) {
      const { rivalLabel: label, pendingRival } = layout.match.ladder;
      expect(label.y + label.height).toBeLessThanOrEqual(pendingRival.y);
      expect(label.x + label.width / 2).toBe(pendingRival.x + pendingRival.width / 2);
    }
    const { rivalLabel: label, rival } = portrait(640).match.ladder;
    expect(label.x).toBeLessThanOrEqual(rival.x);
    expect(label.x + label.width).toBeGreaterThanOrEqual(rival.x + BOARD.columns * BOARD.cell * rival.scale);
  });
});

describe('landscape pending gunk', () => {
  it.each(['keyboard', 'touch'])('sits right above its own board in %s mode', (input) => {
    // Keyboard mode hides the buttons, so they're left out there.
    const all = expectApart(landscape(input), 'ladder', input === 'touch');
    for (const [pending, board] of [
      ['pendingPlayer', 'player'],
      ['pendingRival', 'rival'],
    ]) {
      expect(all[pending].x).toBe(all[board].x + BOARD.frameBorder);
      expect(all[pending].y + all[pending].height).toBeLessThanOrEqual(all[board].y);
      expect(all[board].y - (all[pending].y + all[pending].height)).toBeLessThanOrEqual(8);
    }
  });
});

/** A layout without its text sizes and the result's places, which touch mode changes in landscape. */
function withoutText(layout) {
  const strip = (part) => {
    if (typeof part !== 'object' || part === null) return part;
    const out = {};
    for (const [key, value] of Object.entries(part))
      if (!['size', 'wrap', 'spacing'].includes(key)) out[key] = strip(value);
    return out;
  };
  const { result: _result, ui: _ui, ...rest } = layout;
  return strip(rest);
}

it('touch mode moves only the landscape Ladder boards, HUD, text and result', () => {
  const { touch, ...keyboard } = /** @type {any} */ (landscape('keyboard'));
  const touched = landscape('touch');
  expect(touched.mode).toBe('touch');
  expect(touched.match.ladder.player.x).toBe(136);
  expect(
    withoutText({ ...touched, mode: 'keyboard', match: { ...touched.match, ladder: keyboard.match.ladder } }),
  ).toEqual(withoutText(keyboard));
  // The result moves only up and down.
  for (const [name, place] of Object.entries(touched.result)) expect(place.x, name).toBe(keyboard.result[name].x);
  // Endless's HUD only changes text sizes.
  expect(withoutText(touched.ui.endless)).toEqual(withoutText(keyboard.ui.endless));
  expect(touch).toBeUndefined();
  const { mode: _a, ...tallTouch } = portrait(700, 'touch');
  const { mode: _b, ...tallKeys } = portrait(700, 'keyboard');
  expect(tallTouch).toEqual(tallKeys);
});

describe('tap targets are at least 48 CSS px', () => {
  // CSS pixels per game pixel when the game fits a window.
  const fitScale = (w, h) => {
    const screen = screenFor(w, h);
    return { screen, scale: Math.min(w / screen.width, h / screen.height) };
  };
  it.each([
    [375, 553],
    [360, 640],
    [568, 320],
    [667, 331],
  ])('at %ix%i', (w, h) => {
    const { screen, scale } = fitScale(w, h);
    for (const [name, r] of Object.entries(layoutFor(screen, 'touch').match.buttons)) {
      expect(Math.min(r.width, r.height) * scale, name).toBeGreaterThanOrEqual(48);
    }
  });
});

it('both orientations place the same things', () => {
  const wide = landscape();
  const tall = portrait(640);
  for (const key of Object.keys(wide)) {
    if (typeof wide[key] !== 'object') continue;
    const names = (layout) =>
      Object.keys(layout[key])
        .filter((name) => name !== 'areas')
        .sort();
    expect(names(tall), key).toEqual(names(wide));
  }
});

describe('text is readable on the smallest windows', () => {
  // Every place that shows text, by part. The debug hint is for developers and exempt.
  const TEXTS = {
    preload: ['text'],
    title: ['logo', 'start', 'hint', 'version'],
    modeSelect: ['heading', 'ladder', 'ladderBest', 'endless', 'endlessBest', 'back'],
    pause: ['heading', 'resume', 'quit'],
    result: ['heading', 'mode', 'score', 'note', 'breakdown', 'stats', 'again', 'title'],
  };
  const HUD = {
    ladder: ['mode', 'score', 'match', 'level', 'best', 'chain'],
    endless: ['mode', 'score', 'level', 'best', 'chain'],
  };
  /** @type {['portrait' | 'landscape', import('../../src/layout/layout.js').Mode][]} */
  const cases = [
    ['portrait', 'keyboard'],
    ['portrait', 'touch'],
    ['landscape', 'touch'],
  ];
  it.each(cases)('%s in %s mode', (orientation, mode) => {
    const [w, h] = TEXT.smallestWindows[orientation];
    const screen = screenFor(w, h);
    expect(screen?.orientation).toBe(orientation);
    const scale = Math.min(w / screen.width, h / screen.height);
    const layout = layoutFor(screen, mode);
    for (const [part, names] of Object.entries(TEXTS)) {
      for (const name of names) {
        const { size } = layout[part][name];
        expect(size, `${part}.${name}`).toBeGreaterThan(0);
        expect(size * scale, `${part}.${name}`).toBeGreaterThanOrEqual(TEXT.minCssPx);
      }
    }
    for (const [hud, names] of Object.entries(HUD)) {
      for (const name of names) {
        const { size } = layout.ui[hud][name];
        expect(size * scale, `ui.${hud}.${name}`).toBeGreaterThanOrEqual(TEXT.minCssPx);
      }
    }
  });

  it('keyboard landscape keeps its sizes', () => {
    const { title, result } = landscape('keyboard');
    expect([title.hint.size, title.start.size, result.stats.size]).toEqual([14, 18, 16]);
  });
});

describe('meter places', () => {
  it.each(['keyboard', 'touch'])('sit right below their own boards in landscape %s mode', (input) => {
    for (const mode of ['ladder', 'endless']) {
      const all = expectApart(landscape(input), mode, input === 'touch');
      const pairs = mode === 'ladder' ? [['meterPlayer', 'player'], ['meterRival', 'rival']] : [['meterPlayer', 'player']]; // prettier-ignore
      for (const [meter, board] of pairs) {
        const b = all[board];
        const m = all[meter];
        expect(m.x + m.width / 2, meter).toBe(b.x + b.width / 2);
        expect(m.y).toBeGreaterThanOrEqual(b.y + b.height);
        expect(m.y - (b.y + b.height)).toBeLessThanOrEqual(8);
      }
      expect(all.meterPlayer.y + all.meterPlayer.height).toBeLessThan(landscape().match.debugHint.y - 6);
    }
  });

  it('put the choice panel over the player board, inside the screen', () => {
    for (const layout of [landscape(), landscape('touch'), portrait(640), portrait(780)]) {
      const { width, height } = layout.screen;
      for (const mode of ['ladder', 'endless']) {
        const { choice, player } = layout.match[mode];
        const right = player.x + BOARD.columns * BOARD.cell * player.scale;
        expect(choice.x).toBe((player.x + right) / 2);
        expect(choice.y).toBeGreaterThan(player.y);
        expect(choice.y).toBeLessThan(player.y + 100);
        expect(choice.x > 0 && choice.x < width && choice.y < height).toBe(true);
      }
    }
  });
});

describe('HUD', () => {
  const layouts = [
    ['landscape keyboard', landscape('keyboard')],
    ['landscape touch', landscape('touch')],
    ...[640, 700, 780].flatMap((h) => [
      [`portrait ${h} keyboard`, portrait(h, 'keyboard')],
      [`portrait ${h} touch`, portrait(h, 'touch')],
    ]),
  ];
  // The longest text each readout must fit: an 8-digit run score and best, a 7-digit match.
  const LONGEST = {
    score: ['99,999,999'],
    match: ['MATCH 9,999,999', 'MATCH', '9,999,999'],
    level: ['LEVEL 99'],
    best: ['BEST 99,999,999', 'BEST', '99,999,999'],
    mode: ['ENDLESS'],
    chain: ['CHAIN ×99'],
  };
  /** Monospace glyphs are about 0.6 em wide; stacked readouts have a label line and a value line. */
  const fits = (name, { width, height, size, stack }) => {
    const lines = stack ? LONGEST[name].slice(1) : LONGEST[name].slice(0, 1);
    return lines.every((line) => line.length * size * 0.6 <= width) && size * (stack ? 2 : 1) <= height;
  };

  it.each(layouts)('%s: every readout fits its box', (_name, /** @type {any} */ layout) => {
    for (const mode of ['ladder', 'endless']) {
      for (const [name, place] of Object.entries(layout.ui[mode])) {
        if (name === 'panel') continue;
        expect(fits(name, place), `${mode} ${name}`).toBe(true);
      }
    }
  });

  it.each(layouts)(
    '%s: the score is the largest text and only Ladder shows match points',
    (_name, /** @type {any} */ layout) => {
      for (const mode of ['ladder', 'endless']) {
        const { score, ...rest } = layout.ui[mode];
        for (const [name, place] of Object.entries(rest)) {
          if (name !== 'panel' && name !== 'chain') expect(place.size, name).toBeLessThan(score.size);
        }
        expect(score.size).toBeGreaterThan(layout.match.ladder.rivalLabel.size);
      }
      expect(layout.ui.endless.match).toBeUndefined();
    },
  );

  it.each(['keyboard', 'touch'])('stays clear of everything in landscape %s mode', (input) => {
    for (const mode of ['ladder', 'endless']) expectApart(landscape(input), mode, input === 'touch');
  });
});

describe('result', () => {
  const layouts = [
    ['landscape keyboard', landscape('keyboard')],
    ['landscape touch', landscape('touch')],
    ...[640, 700, 780].flatMap((h) => [
      [`portrait ${h} keyboard`, portrait(h, 'keyboard')],
      [`portrait ${h} touch`, portrait(h, 'touch')],
    ]),
  ];
  const words = FLOW.result;
  const longestRival = (format) => Math.max(...RIVALS.map((r) => rivalLabel(r.number, format, 10).length));
  // Rows on each side for a Ladder win, a Ladder run over and Endless.
  const CASES = [
    { breakdown: 5, stats: 5 },
    { breakdown: 4, stats: 7 },
    { breakdown: 1, stats: 4 },
  ];
  const LABELS = [words.splats, words.gunk, words.speed, words.clean, words.runSoFar, words.level, words.pairs, words.longestChain, words.gunkSent, words.time, words.rivalsBeaten, words.reached]; // prettier-ignore
  const BUTTON = { width: 160, height: 48 };
  const glyph = (size) => size * 0.6;

  /** The result's rectangles for one case. */
  function resultRects(result, rows) {
    const { format } = result.mode;
    const centered = (place, chars) => ({
      x: place.x - (chars * glyph(place.size)) / 2,
      y: place.y - place.size / 2,
      width: chars * glyph(place.size),
      height: place.size,
    });
    const out = {
      heading: centered(result.heading, words.gameOver.length),
      mode: centered(result.mode, `${FLOW.outcomes.draw} · `.length + longestRival(format)),
      score: centered(result.score, `${words.matchTotal} 9,999,999`.length),
      note: centered(result.note, Math.max(`${words.newBest} 99,999,999`.length, words.newLap.length - 7 + longestRival(format))), // prettier-ignore
      again: { x: result.again.x - BUTTON.width / 2, y: result.again.y - BUTTON.height / 2, ...BUTTON },
      title: { x: result.title.x - BUTTON.width / 2, y: result.title.y - BUTTON.height / 2, ...BUTTON },
    };
    const column = (place, count, from) => ({
      x: place.labelX,
      y: from - place.size / 2,
      width: place.valueX - place.labelX,
      height: (count - 1) * place.spacing + place.size,
    });
    const { breakdown, stats } = result;
    out.breakdown = column(breakdown, rows.breakdown, breakdown.y);
    const statsY = stats.follow ? breakdown.y + rows.breakdown * breakdown.spacing + breakdown.spacing / 2 : stats.y;
    out.stats = column(stats, rows.stats, statsY);
    return out;
  }

  it.each(layouts)('%s: every case fits on screen without overlaps', (_name, /** @type {any} */ layout) => {
    const { width, height } = layout.screen;
    for (const rows of CASES) {
      const all = Object.entries(resultRects(layout.result, rows));
      for (const [name, r] of all) {
        expect(inside(r, { x: 0, y: 0, width, height }), `${name} ${JSON.stringify(rows)}`).toBe(true);
        for (const [other, o] of all) {
          if (other !== name) expect(apart(r, o), `${name} and ${other} ${JSON.stringify(rows)}`).toBe(true);
        }
      }
    }
  });

  it.each(layouts)('%s: the longest label and value fit a row', (_name, /** @type {any} */ layout) => {
    for (const column of [layout.result.breakdown, layout.result.stats]) {
      const longest = Math.max(...LABELS.map((l) => l.length)) + 1 + '99,999,999'.length;
      expect(longest * glyph(column.size)).toBeLessThanOrEqual(column.valueX - column.labelX);
      expect(column.spacing).toBeGreaterThanOrEqual(column.size);
    }
  });
});
