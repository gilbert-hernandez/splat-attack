import { VIEW } from '../config/view.js';

/**
 * A nine-slice plate for a manifest image, so pixel art can fill a layout box without smearing.
 * @param {Phaser.Scene} scene
 * @param {string} key a key in VIEW.slices
 */
export function addPlate(scene, key) {
  const [left, right, top, bottom] = VIEW.slices[key];
  const { width, height } = scene.textures.getFrame(key);
  return scene.add.nineslice(0, 0, key, undefined, width, height, left, right, top, bottom);
}

/**
 * Shows `key` on the plate, stretched to `width` × `height` with that key's borders.
 * @param {Phaser.GameObjects.NineSlice} plate
 * @param {string} key
 * @param {number} width
 * @param {number} height
 */
export function sizePlate(plate, key, width, height) {
  const [left, right, top, bottom] = VIEW.slices[key];
  if (plate.texture.key !== key) plate.setTexture(key);
  plate.setSlices(width, height, left, right, top, bottom);
  return plate;
}
