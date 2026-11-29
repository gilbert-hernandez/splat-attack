import { layoutFor, screenFor } from './layout.js';

/** @typedef {import('./layout.js').Layout} Layout */
/** @typedef {(layout: Layout, rotated: boolean) => void} Place */

/** Keeps the game's size and layout matched to the window, and tells listeners when they change. */
export default class LayoutManager {
  /**
   * @param {any} scale Phaser's scale manager
   * @param {import('./layout.js').Screen} screen the size the game was made with
   * @param {import('./layout.js').Mode} [mode]
   */
  constructor(scale, screen, mode = 'keyboard') {
    this.scale = scale;
    this.screen = screen;
    this.mode = mode;
    this.layout = layoutFor(screen, mode);
    /** @type {Set<Place>} */
    this.listeners = new Set();
    scale.on('resize', () => this.check());
  }

  check() {
    const { width, height } = this.scale.parentSize;
    const screen = screenFor(width, height);
    if (!screen || (screen.width === this.screen.width && screen.height === this.screen.height)) return;
    this.screen = screen;
    // This reports a resize too, which can find a newer size and finish the change itself.
    this.scale.setGameSize(screen.width, screen.height);
    if (this.screen !== screen) return;
    this.relayout(this.layout.screen.orientation !== screen.orientation);
  }

  /** Switches between the touch and keyboard layouts. @param {import('./layout.js').Mode} mode */
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.relayout(false);
  }

  relayout(rotated) {
    this.layout = layoutFor(this.screen, this.mode);
    for (const listener of [...this.listeners]) {
      if (this.listeners.has(listener)) listener(this.layout, rotated);
    }
  }
}

/**
 * Places a scene's objects now and whenever the layout changes, also while it is paused.
 * @param {Phaser.Scene} scene
 * @param {Place} place
 */
export function onLayout(scene, place) {
  /** @type {LayoutManager} */
  const manager = scene.registry.get('layout');
  manager.listeners.add(place);
  scene.events.once('shutdown', () => manager.listeners.delete(place));
  place(manager.layout, false);
}

/**
 * Moves a text, with its font size and wrapping if the layout sets them.
 * @param {any} text
 * @param {any} place from a layout
 */
export function placeText(text, { x, y, size = 0, wrap = 0 }) {
  text.setPosition(x, y);
  if (size) text.setFontSize(size);
  text.setWordWrapWidth(wrap || null);
}

/**
 * Puts a text in a layout box: centered by default, or against its left or right edge, and centered
 * up and down. A stacked box puts the label over the value.
 * @param {any} text
 * @param {{x: number, y: number, width: number, height: number, size?: number, align?: string}} box
 */
export function placeInBox(text, { x, y, width, height, size = 0, align = 'center' }) {
  const across = { left: 0, center: 0.5, right: 1 }[align] ?? 0.5;
  text.setOrigin(across, 0.5).setAlign(align);
  text.setPosition(x + width * across, y + height / 2);
  if (size) text.setFontSize(size);
}
