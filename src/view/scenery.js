import { VIEW } from '../config/view.js';

/**
 * The wall behind a match: the Ladder rival's, or Endless's, in the screen's orientation.
 * @param {'ladder' | 'endless'} mode
 * @param {number} rival 1 to 5
 * @param {'landscape' | 'portrait'} orientation
 */
export function wallKey(mode, rival, orientation) {
  const n = mode === 'ladder' ? rival : VIEW.endlessWall;
  return `bg_wall${n}${orientation === 'portrait' ? '_portrait' : ''}`;
}
