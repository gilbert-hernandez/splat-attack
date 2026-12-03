import Phaser from 'phaser';
import { bindMuteKey } from '../audio/muteKey.js';
import { getSfx } from '../audio/Sfx.js';
import { DEBUG, FLOW, RIVALS } from '../config/index.js';
import { onLayout, placeText } from '../layout/manager.js';
import { storeRun } from '../match/bests.js';
import { ladderModel } from '../match/ladder.js';
import { quitRun } from '../run/run.js';
import Button from '../ui/Button.js';
import { addSceneLabel } from './sceneLabel.js';

/**
 * Before every Ladder match: the ladder map with each rival's face in its window, the rivals beaten
 * this lap dimmed and checked, and the next one outlined and named. Starts the match, or goes back.
 */
export default class LadderScene extends Phaser.Scene {
  constructor() {
    super('Ladder');
  }

  /** @param {{run?: import('../run/run.js').Run, mode?: string}} data passed on to Match unchanged */
  init(data) {
    this.passOn = data ?? { mode: 'ladder' };
    const run = data?.run && data.run.end === null ? data.run : null;
    this.run = run;
    this.ladder = ladderModel(run);
    this.ready = false;
    this.left = false;
  }

  create() {
    const { lap, next } = this.ladder;
    const rival = RIVALS[next - 1];
    const placeholders = this.registry.get('placeholders') ?? [];
    const style = (size) => ({ fontFamily: FLOW.fontFamily, fontSize: `${size}px`, color: FLOW.textColor });
    const heading = this.add.text(0, 0, FLOW.ladder.heading, style(32)).setOrigin(0.5);
    const info = FLOW.ladder.info
      .replace('{lap}', String(lap))
      .replace('{name}', rival.name)
      .replace('{style}', rival.style);
    this.infoText = this.add.text(0, 0, info, { ...style(18), align: 'center' }).setOrigin(0.5);
    this.map = this.add.image(0, 0, 'ui_ladder').setDepth(1);
    // Faces show through the map's windows; over a placeholder map, which has none, they go on top.
    const faceDepth = placeholders.includes('ui_ladder') ? 2 : 0;
    this.faces = RIVALS.map((r) =>
      this.add
        .sprite(0, 0, `char_${r.id}_idle`, 0)
        .setOrigin(0)
        .setDepth(faceDepth)
        .setCrop(r.faceCrop.x, r.faceCrop.y, 56, 56),
    );
    this.marks = this.add.graphics().setDepth(3);
    const options = { accept: (pointer) => this.ready || !pointer.wasTouch };
    this.startButton = new Button(this, FLOW.ladder.start, () => this.start(), options);
    this.backButton = new Button(this, FLOW.ladder.back, () => this.back(), options);
    onLayout(this, ({ ladder }) => {
      placeText(heading, ladder.heading);
      placeText(this.infoText, ladder.info);
      this.placeMap(ladder);
      this.startButton.place(ladder.start);
      this.backButton.place(ladder.back);
    });
    addSceneLabel(this);
    bindMuteKey(this);

    this.time.delayedCall(FLOW.ladderInputDelayMs, () => {
      this.ready = true;
    });
    const onPress = (act) => (event) => {
      if (this.ready && !event.repeat) act();
    };
    const { keyboard } = this.input;
    keyboard.on(
      'keydown-ENTER',
      onPress(() => this.start()),
    );
    keyboard.on(
      'keydown-SPACE',
      onPress(() => this.start()),
    );
    keyboard.on(
      'keydown-ESC',
      onPress(() => this.back()),
    );
  }

  /** The map at 1×, centered on its place, with faces and marks in its windows. */
  placeMap({ map, windows }) {
    this.map.setTexture(map.key).setPosition(map.x, map.y);
    const left = Math.round(map.x - this.map.width / 2);
    const top = Math.round(map.y - this.map.height / 2);
    /** Each rival's window, in screen pixels. */
    this.windows = RIVALS.map((_, i) => ({
      x: left + windows.left + windows.dx * i,
      y: top + windows.top + windows.dy * i,
      size: windows.size,
    }));
    this.faces.forEach((face, i) => {
      const { faceCrop } = RIVALS[i];
      face.setPosition(this.windows[i].x - faceCrop.x, this.windows[i].y - faceCrop.y);
    });
    this.drawMarks();
  }

  /** Beaten rivals dimmed with a check; the next one outlined. */
  drawMarks() {
    const { beaten, next } = this.ladder;
    const { beatenShade, check, outline } = FLOW.ladder;
    const g = this.marks.clear();
    this.windows.forEach(({ x, y, size }, i) => {
      if (beaten[i]) {
        g.fillStyle(beatenShade.color, beatenShade.alpha).fillRect(x, y, size, size);
        g.lineStyle(check.width, check.color, 1).beginPath();
        g.moveTo(x + size * 0.2, y + size * 0.55);
        g.lineTo(x + size * 0.42, y + size * 0.76);
        g.lineTo(x + size * 0.82, y + size * 0.28);
        g.strokePath();
      }
      if (i === next - 1) {
        const w = outline.width;
        g.lineStyle(w, outline.color, 1).strokeRect(x - w / 2, y - w / 2, size + w, size + w);
      }
    });
  }

  /** Starts the next match, with the same data the screen was given. */
  start() {
    this.leave('Match', this.passOn);
  }

  /** Back to the title. A run in progress ends there and is saved, as quitting from the result does. */
  back() {
    if (this.left) return;
    if (this.run) {
      quitRun(this.run);
      const { record } = storeRun(this.run, __APP_VERSION__);
      if (DEBUG.enabled) this.registry.set('lastRun', record);
    }
    this.leave('Title');
  }

  leave(key, data = undefined) {
    if (this.left) return;
    this.left = true;
    // Back to the title is the back sound; anything else goes forward.
    getSfx(this).play(key === 'Title' ? 'ui-back' : 'ui-click');
    this.scene.start(key, data);
  }
}
