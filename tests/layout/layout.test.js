import { describe, expect, it } from 'vitest';
import { AUDIO, BOARD, FLOW, RIVALS, RULES, TEXT, VIEW } from '../../src/config/index.js';
import { layoutFor, screenFor } from '../../src/layout/layout.js';
import { rivalLabel } from '../../src/match/ladder.js';
import { textWidth } from '../support/fontWidth.js';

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
    expect(Object.keys(all)).toHaveLength(mode === 'ladder' ? 22 : 15);
  });
});

describe('portraits', () => {
  it.each(['ladder', 'endless'])('landscape keyboard %s: nothing overlaps or leaves the screen', (mode) => {
    const all = expectApart(landscape('keyboard'), mode, false);
    expect('portraitPlayer' in all).toBe(true);
    expect('portraitRival' in all).toBe(mode === 'ladder');
  });

  it('are drawn at whole scales, as big as their boxes', () => {
    for (const layout of [landscape('keyboard'), landscape('touch')]) {
      for (const mode of ['ladder', 'endless']) {
        for (const name of ['portraitPlayer', 'portraitRival']) {
          const box = layout.match[mode][name];
          if (!box) continue;
          expect(Number.isInteger(box.scale), name).toBe(true);
          expect([box.width, box.height]).toEqual([96 * box.scale, 96 * box.scale]);
        }
      }
    }
  });

  it('have no place in portrait', () => {
    for (const height of [640, 700, 780]) {
      for (const input of ['keyboard', 'touch']) {
        const { match } = portrait(height, input);
        for (const mode of ['ladder', 'endless']) {
          expect(match[mode].portraitPlayer).toBeUndefined();
          expect(match[mode].portraitRival).toBeUndefined();
        }
      }
    }
  });
});

describe('rival label', () => {
  const fits = ({ width, height, size, format }) => {
    // Two-digit laps included.
    const longest = Math.max(...RIVALS.map((r) => textWidth(rivalLabel(r.number, format, 10), size)));
    return longest <= width && size <= height;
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

/** A layout without its text sizes, tap padding and the result's places, which touch mode changes in landscape. */
function withoutText(layout) {
  const strip = (part) => {
    if (typeof part !== 'object' || part === null) return part;
    const out = {};
    for (const [key, value] of Object.entries(part))
      if (!['size', 'wrap', 'spacing', 'pad'].includes(key)) out[key] = strip(value);
    return out;
  };
  const { result: _result, ui: _ui, ...rest } = layout;
  return strip(rest);
}

it('touch mode moves only the landscape Ladder boards, HUD, text and result', () => {
  const { touch, ...keyboard } = /** @type {any} */ (landscape('keyboard'));
  const touched = landscape('touch');
  expect(touched.mode).toBe('touch');
  expect(touched.match.ladder.player.x).toBe(120);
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
    title: ['logo', 'start', 'hint', 'version', 'sound'],
    modeSelect: ['heading', 'ladder', 'ladderBest', 'endless', 'endlessBest', 'back'],
    pause: ['heading', 'resume', 'quit', 'sound'],
    ladder: ['heading', 'info', 'start', 'back'],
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
    expect([title.hint.size, title.start.size, result.stats.size]).toEqual([16, 16, 16]);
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
  /** Stacked readouts have a label line and a value line. */
  const fits = (name, { width, height, size, stack }) => {
    const lines = stack ? LONGEST[name].slice(1) : LONGEST[name].slice(0, 1);
    return lines.every((line) => textWidth(line, size) <= width) && size * (stack ? 2 : 1) <= height;
  };

  it.each(layouts)('%s: every readout fits its box', (_name, /** @type {any} */ layout) => {
    for (const mode of ['ladder', 'endless']) {
      for (const [name, place] of Object.entries(layout.ui[mode])) {
        if (name === 'panel') continue;
        expect(fits(name, place), `${mode} ${name}`).toBe(true);
      }
    }
  });

  it.each(layouts)('%s: the chain readout fits at its largest step size', (_name, /** @type {any} */ layout) => {
    const grow = Math.max(...FLOW.chainSteps.map((s) => s.grow));
    for (const mode of ['ladder', 'endless']) {
      const { chain } = layout.ui[mode];
      expect(fits('chain', { ...chain, size: chain.size + grow }), mode).toBe(true);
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

describe('ladder screen', () => {
  const layouts = [
    ['landscape keyboard', landscape('keyboard')],
    ['landscape touch', landscape('touch')],
    ...[640, 700, 780].flatMap((h) => [
      [`portrait ${h} keyboard`, portrait(h, 'keyboard')],
      [`portrait ${h} touch`, portrait(h, 'touch')],
    ]),
  ];
  const MAPS = { ui_ladder: [400, 300], ui_ladder_portrait: [340, 400] };
  const BUTTON = { width: 160, height: 48 };
  const infos = RIVALS.map((r) =>
    FLOW.ladder.info.replace('{lap}', '10').replace('{name}', r.name).replace('{style}', r.style),
  );

  it.each(layouts)(
    '%s: the map, its windows, the info and the buttons fit without overlaps',
    (_name, /** @type {any} */ layout) => {
      const { ladder, screen } = layout;
      const [mw, mh] = MAPS[ladder.map.key];
      const map = { x: ladder.map.x - mw / 2, y: ladder.map.y - mh / 2, width: mw, height: mh };
      // Whole pixels, so the map and the faces in it stay crisp.
      expect([map.x, map.y].every(Number.isInteger)).toBe(true);
      const { windows } = ladder;
      for (let i = 0; i < RIVALS.length; i++) {
        const w = {
          x: windows.left + windows.dx * i,
          y: windows.top + windows.dy * i,
          width: windows.size,
          height: windows.size,
        };
        expect(inside(w, { x: 0, y: 0, width: mw, height: mh }), `window ${i + 1}`).toBe(true);
      }
      const longestInfo = Math.max(...infos.map((info) => textWidth(info, ladder.info.size)));
      const infoWidth = Math.min(longestInfo, ladder.info.wrap || Infinity);
      const infoLines = ladder.info.wrap ? Math.ceil(longestInfo / ladder.info.wrap) : 1;
      const rects = {
        heading: {
          x: ladder.heading.x - 50,
          y: ladder.heading.y - ladder.heading.size / 2,
          width: 100,
          height: ladder.heading.size,
        },
        map,
        info: {
          x: ladder.info.x - infoWidth / 2,
          y: ladder.info.y - (infoLines * ladder.info.size) / 2,
          width: infoWidth,
          height: infoLines * ladder.info.size,
        },
        start: { x: ladder.start.x - BUTTON.width / 2, y: ladder.start.y - BUTTON.height / 2, ...BUTTON },
        back: { x: ladder.back.x - BUTTON.width / 2, y: ladder.back.y - BUTTON.height / 2, ...BUTTON },
      };
      for (const [name, r] of Object.entries(rects)) {
        expect(inside(r, { x: 0, y: 0, width: screen.width, height: screen.height }), name).toBe(true);
        for (const [other, o] of Object.entries(rects)) {
          if (other !== name) expect(apart(r, o), `${name} and ${other}`).toBe(true);
        }
      }
    },
  );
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
  const labels = (format) => RIVALS.map((r) => rivalLabel(r.number, format, 10));
  // Rows on each side for a Ladder win, a Ladder run over and Endless.
  const CASES = [
    { breakdown: 5, stats: 5 },
    { breakdown: 4, stats: 7 },
    { breakdown: 1, stats: 4 },
  ];
  const BREAKDOWN = [words.splats, words.gunk, words.speed, words.clean, words.runSoFar].map((l) => `${l} 99,999,999`);
  const STATS = [
    `${words.level} 99`,
    `${words.pairs} 99,999`,
    `${words.longestChain} 99`,
    `${words.gunkSent} 99,999`,
    `${words.time} 99:59:59`,
    `${words.rivalsBeaten} 999`,
    // The longest name, at a two-digit lap.
    ...RIVALS.map((r) => `${words.reached} ${words.reachedValue.replace('{lap}', '10').replace('{name}', r.name)}`),
  ];
  const BUTTON = { width: 160, height: 48 };

  /** The result's rectangles for one case. */
  function resultRects(result, rows) {
    const { format } = result.mode;
    /** A centered line as wide as the widest of `texts`. */
    const centered = (place, texts) => {
      const width = Math.max(...texts.map((t) => textWidth(t, place.size)));
      return { x: place.x - width / 2, y: place.y - place.size / 2, width, height: place.size };
    };
    const out = {
      heading: centered(result.heading, [words.gameOver]),
      mode: centered(
        result.mode,
        labels(format).map((l) => `${FLOW.outcomes.draw} · ${l}`),
      ),
      score: centered(result.score, [`${words.matchTotal} 9,999,999`]),
      note: centered(result.note, [`${words.newBest} 99,999,999`, ...labels(format).map((l) => words.newLap.replace('{label}', l))]), // prettier-ignore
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
    // Each column with its longest row: 8-digit points on the left, the longest stats on the right.
    for (const [column, rows] of [
      [layout.result.breakdown, BREAKDOWN],
      [layout.result.stats, STATS],
    ]) {
      const longest = Math.max(...rows.map((row) => textWidth(row, column.size)));
      expect(longest).toBeLessThanOrEqual(column.valueX - column.labelX);
      expect(column.spacing).toBeGreaterThanOrEqual(column.size);
    }
  });
});

describe('the sound toggle', () => {
  const LOGOS = { ui_logo: [480, 160], ui_logo_portrait: [320, 112] };
  const BUTTON = { width: 160, height: 48 };
  const button = (b) => ({ x: b.x - BUTTON.width / 2, y: b.y - BUTTON.height / 2, ...BUTTON });
  /** The toggle's text (its longer label) and its tap area, `pad` wider on every side. */
  const toggle = ({ x, y, size, originX, pad }) => {
    const width = Math.max(textWidth(AUDIO.toggle.off, size), textWidth(AUDIO.toggle.on, size));
    const text = { x: x - width * originX, y: y - size / 2, width, height: size };
    return { text, tap: { x: text.x - pad, y: text.y - pad, width: width + 2 * pad, height: size + 2 * pad } };
  };
  const layouts = [
    ['landscape keyboard', landscape('keyboard')],
    ['landscape touch', landscape('touch')],
    ...[640, 780].map((h) => [`portrait ${h}`, portrait(h, 'touch')]),
  ];

  it.each(layouts)('%s: on screen and clear of the title and pause', (_name, /** @type {any} */ layout) => {
    const { title, pause, screen } = layout;
    const [lw, lh] = LOGOS[title.logo.key];
    const logo = { x: title.logo.x - lw / 2, y: title.logo.y - lh / 2, width: lw, height: lh };
    const onTitle = toggle(title.sound);
    expect(inside(onTitle.text, { x: 0, y: 0, ...screen })).toBe(true);
    expect(apart(onTitle.tap, logo), 'logo').toBe(true);
    expect(apart(onTitle.tap, button(title.start)), 'start').toBe(true);
    const onPause = toggle(pause.sound);
    expect(inside(onPause.text, { x: 0, y: 0, ...screen })).toBe(true);
    for (const name of ['resume', 'quit']) expect(apart(onPause.tap, button(pause[name])), name).toBe(true);
  });

  it.each([
    [375, 553],
    [568, 320],
  ])('has a tap area of at least 48 CSS px at %ix%i in touch mode', (w, h) => {
    const screen = screenFor(w, h);
    const scale = Math.min(w / screen.width, h / screen.height);
    const layout = layoutFor(screen, 'touch');
    for (const place of ['title', 'pause']) {
      const { tap } = toggle(layout[place].sound);
      expect(Math.min(tap.width, tap.height) * scale, place).toBeGreaterThanOrEqual(48);
    }
  });
});
