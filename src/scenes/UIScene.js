import Phaser from 'phaser';
import { FLOW } from '../config/index.js';
import { levelAt } from '../core/level.js';
import { onLayout, placeInBox } from '../layout/manager.js';
import { loadBest } from '../match/bests.js';
import { formatScore } from '../match/stats.js';
import { addPlate, sizePlate } from '../ui/plate.js';
import { addSceneLabel } from './sceneLabel.js';

/**
 * A readout with its label, on one line or stacked: "LEVEL 3" or "LEVEL\n3".
 * @param {string} label
 * @param {string} value
 * @param {boolean} [stack]
 */
export function readout(label, value, stack = false) {
  return `${label}${stack ? '\n' : ' '}${value}`;
}

// The match HUD, an overlay on top of Match: the score on its panel (the run score live in Ladder),
// the match's points in Ladder, mode, level and the best for the mode.
export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create() {
    const match = /** @type {any} */ (this.scene.get('Match'));
    this.mode = match.mode;
    // Read once: a best only changes when a run ends.
    this.best = loadBest(this.mode);
    const style = { fontFamily: FLOW.fontFamily, fontSize: '18px', color: FLOW.textColor };
    const placeholders = this.registry.get('placeholders') ?? [];
    this.panel = addPlate(this, 'ui_score_panel').setOrigin(0);
    if (placeholders.includes('ui_score_panel')) this.panel.setTint(FLOW.panelTint);
    this.scoreText = this.add.text(0, 0, '', { ...style, fontStyle: 'bold' });
    // The readouts beside the board sit on the wall art, so they are outlined.
    const outlined = { ...style, ...FLOW.textStroke };
    this.matchText = this.mode === 'ladder' ? this.add.text(0, 0, '', outlined) : null;
    this.modeText = this.add.text(0, 0, FLOW.modes[this.mode], outlined);
    this.levelText = this.add.text(0, 0, '', outlined);
    this.bestText = this.add.text(0, 0, '', { ...outlined, color: FLOW.mutedColor });
    onLayout(this, ({ ui }) => {
      const hud = ui[this.mode];
      this.hud = hud;
      sizePlate(this.panel, 'ui_score_panel', hud.panel.width, hud.panel.height).setPosition(hud.panel.x, hud.panel.y);
      placeInBox(this.scoreText, hud.score);
      if (this.matchText) placeInBox(this.matchText, hud.match);
      placeInBox(this.modeText, hud.mode);
      placeInBox(this.levelText, hud.level);
      placeInBox(this.bestText, hud.best);
      this.bestText.setText(this.bestLine());
      this.update();
    });
    addSceneLabel(this)?.setY(20);
  }

  bestLine() {
    const value = this.best ? formatScore(this.best.score) : FLOW.hud.noBest;
    return readout(FLOW.hud.best, value, this.hud.best.stack);
  }

  /** The score the HUD shows: in Ladder the finished matches' total plus this match's points. */
  score() {
    const { runner, run } = /** @type {any} */ (this.scene.get('Match'));
    return this.mode === 'ladder' ? run.score + runner.state.score : runner.state.score;
  }

  // Match updates first, so this shows its latest tick. setText skips unchanged text.
  update() {
    const { runner } = /** @type {any} */ (this.scene.get('Match'));
    const { state } = runner;
    this.scoreText.setText(formatScore(this.score()));
    this.matchText?.setText(readout(FLOW.hud.match, formatScore(state.score), this.hud.match.stack));
    this.levelText.setText(
      readout(FLOW.hud.level, String(levelAt(state.pairs, state.startLevel)), this.hud.level.stack),
    );
  }
}
