import { expect, it } from 'vitest';
import { VIEW } from '../../src/config/view.js';
import { wallKey } from '../../src/view/scenery.js';

it("uses the Ladder rival's wall, in the screen's orientation", () => {
  expect(wallKey('ladder', 3, 'landscape')).toBe('bg_wall3');
  expect(wallKey('ladder', 5, 'portrait')).toBe('bg_wall5_portrait');
});

it('uses the configured wall in Endless, whatever the rival', () => {
  expect(wallKey('endless', 4, 'landscape')).toBe(`bg_wall${VIEW.endlessWall}`);
  expect(wallKey('endless', 1, 'portrait')).toBe(`bg_wall${VIEW.endlessWall}_portrait`);
});
