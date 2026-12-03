import { RULES, VIEW } from '../config/index.js';

const FRAME = 'ui_meter_frame';
const FILL = 'ui_meter_fill';
const DEPTH = 7;

/**
 * How much of the fill to show, in fill-texture pixels.
 * @param {number} meter the engine's meter
 * @param {number} fillWidth the fill texture's width
 */
export function fillShown(meter, fillWidth) {
  return Math.floor((fillWidth * Math.max(0, Math.min(meter, RULES.meter.max))) / RULES.meter.max);
}

/**
 * A full meter's alpha on a match tick: a triangle wave from 1 down to `min` and back over `period` ticks.
 * @param {number} ticks
 * @param {{ticks: number, minAlpha: number}} [pulse]
 */
export function pulseAlpha(ticks, { ticks: period, minAlpha } = VIEW.meterPulse) {
  const phase = (ticks % period) / period;
  const depth = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
  return 1 - (1 - minAlpha) * depth;
}

/**
 * Whether a meter box is too short for the frame art, so only the fill is drawn.
 * @param {number} height the box's height
 * @param {number} frameHeight the frame art's height
 */
export function fillOnly(height, frameHeight) {
  return height < frameHeight;
}

/**
 * One board's meter: the fill under the frame, cropped to the meter. A full meter pulses with the
 * delivered art, or is tinted while the fill is a placeholder. Scales to its rectangle; a rectangle
 * shorter than the frame art shows the fill alone.
 */
export default class MeterView {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.fill = scene.add.image(0, 0, FILL).setOrigin(0).setDepth(DEPTH);
    this.frame = scene.add
      .image(0, 0, FRAME)
      .setOrigin(0)
      .setDepth(DEPTH + 1);
    this.placeholder = (scene.registry.get('placeholders') ?? []).includes(FILL);
    this.framed = true;
    this.visible = true;
    this.meter = -1;
    /** True while the meter is full. */
    this.full = false;
  }

  /** @param {{x: number, y: number, width: number, height: number}} rect */
  place({ x, y, width, height }) {
    this.framed = !fillOnly(height, this.frame.height);
    if (this.framed) {
      const sx = width / this.frame.width;
      const sy = height / this.frame.height;
      this.frame.setPosition(x, y).setScale(sx, sy);
      this.fill.setPosition(x + VIEW.meterInset * sx, y + VIEW.meterInset * sy).setScale(sx, sy);
    } else {
      this.fill.setPosition(x, y).setScale(width / this.fill.width, height / this.fill.height);
    }
    this.frame.setVisible(this.visible && this.framed);
  }

  /**
   * @param {number} meter the engine's meter
   * @param {number} [ticks] the match's tick, which times a full meter's pulse
   */
  show(meter, ticks = 0) {
    if (meter !== this.meter) {
      this.meter = meter;
      this.full = meter >= RULES.meter.max;
      this.fill.setCrop(0, 0, fillShown(meter, this.fill.width), this.fill.height);
      if (this.placeholder && this.full) this.fill.setTint(VIEW.meterFullTint);
      else this.fill.clearTint();
    }
    this.fill.setAlpha(this.full && !this.placeholder ? pulseAlpha(ticks) : 1);
  }

  /** @param {boolean} visible */
  setVisible(visible) {
    this.visible = visible;
    this.frame.setVisible(visible && this.framed);
    this.fill.setVisible(visible);
  }
}
