import { describe, expect, it } from 'vitest';
import { VIEW } from '../../src/config/view.js';
import PortraitModel, { endReactions } from '../../src/view/portraitModel.js';

/** @type {any} */
const ATTACK = { type: 'attack', gunk: 6, cancelled: 0, sent: 6, pending: 0 };
/** @type {any} */
const CANCELLED = { type: 'attack', gunk: 6, cancelled: 6, sent: 0, pending: 0 };
/** @type {any} */
const DROP = { type: 'drop', cells: [{ col: 0, row: 13 }] };
const { portraitFrameTicks: T, portraitHoldTicks: HOLD } = VIEW;

/** The frames drawn over `n` quiet ticks, starting with the current one. */
function frames(model, n) {
  const seen = [];
  for (let i = 0; i < n; i++) {
    seen.push(model.draw());
    model.tick([]);
  }
  return seen;
}

describe('portrait model', () => {
  it('loops idle at its frame time', () => {
    const kit = new PortraitModel('player');
    const seen = frames(kit, T.idle * 5);
    expect(seen.every((f) => f.key === 'char_player_idle')).toBe(true);
    expect(seen.map((f) => f.frame)).toEqual([0, 1, 2, 3, 0].flatMap((f) => Array(T.idle).fill(f)));
  });

  it('plays attack when its side sends gunk, holds the last frame, then idles again', () => {
    const kit = new PortraitModel('player');
    kit.tick([CANCELLED]);
    expect(kit.draw().anim).toBe('idle');
    kit.tick([ATTACK]);
    const seen = frames(kit, 3 * T.attack + HOLD + 1);
    expect(seen.slice(0, 3 * T.attack + HOLD).map((f) => `${f.key}:${f.frame}`)).toEqual([
      ...Array(T.attack).fill('char_player_attack:0'),
      ...Array(T.attack).fill('char_player_attack:1'),
      ...Array(T.attack + HOLD).fill('char_player_attack:2'),
    ]);
    expect(seen.at(-1).anim).toBe('idle');
  });

  it('plays hurt when gunk drops on its board', () => {
    const rival = new PortraitModel('rival2');
    rival.tick([DROP]);
    expect(rival.draw()).toEqual({ key: 'char_rival2_hurt', frame: 0, anim: 'hurt' });
    const seen = frames(rival, 2 * T.hurt + HOLD);
    expect(seen.at(-1)).toMatchObject({ anim: 'hurt', frame: 1 });
    expect(rival.draw().anim).toBe('idle');
  });

  it('replaces a reaction still playing with a newer one', () => {
    const kit = new PortraitModel('player');
    kit.tick([ATTACK]);
    frames(kit, T.attack + 1);
    kit.tick([DROP]);
    expect(kit.draw()).toMatchObject({ anim: 'hurt', frame: 0 });
  });

  it('holds win and lose for good, whatever happens after', () => {
    const kit = new PortraitModel('player');
    kit.play('win');
    const seen = frames(kit, 3 * T.win + 200);
    expect(seen.at(-1)).toEqual({ key: 'char_player_win', frame: 2, anim: 'win' });
    kit.tick([DROP, ATTACK]);
    kit.play('hurt');
    expect(kit.draw()).toMatchObject({ anim: 'win', frame: 2 });
  });

  it('freezes when no ticks run', () => {
    const kit = new PortraitModel('player');
    kit.tick([ATTACK]);
    frames(kit, T.attack);
    const now = kit.draw();
    expect(kit.draw()).toEqual(now);
    expect(now.frame).toBe(1);
  });

  it('gives the winner win and the loser lose, and Kit lose on a draw or an Endless top-out', () => {
    expect(endReactions('win')).toEqual(['win', 'lose']);
    expect(endReactions('loss')).toEqual(['lose', 'win']);
    expect(endReactions('draw')[0]).toBe('lose');
    expect(endReactions(null)[0]).toBe('lose');
  });
});
