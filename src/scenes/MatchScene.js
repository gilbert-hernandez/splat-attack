import Phaser from 'phaser';
import { createRival, rivalInput } from '../ai/rival.js';
import MatchAudio from '../audio/MatchAudio.js';
import { bindMuteKey } from '../audio/muteKey.js';
import { getSfx } from '../audio/Sfx.js';
import { CONTROLS, DEBUG, DISPLAY, FLOW, RIVALS, RULES, VIEW } from '../config/index.js';
import DebugKeys from '../debug/debugKeys.js';
import { onLayout, placeText } from '../layout/manager.js';
import TouchGestures from '../match/gestures.js';
import MatchInput from '../match/input.js';
import { storeRun } from '../match/bests.js';
import { rivalLabel } from '../match/ladder.js';
import MatchRunner from '../match/runner.js';
import MatchStats, { formatScore } from '../match/stats.js';
import { createRun, finishMatch, markEdited, nextMatch, quitRun } from '../run/run.js';
import TouchButton from '../ui/TouchButton.js';
import BoardView from '../view/BoardView.js';
import ChainView from '../view/ChainView.js';
import MeterView from '../view/MeterView.js';
import PendingView from '../view/PendingView.js';
import { wallKey } from '../view/scenery.js';
import FxView from '../view/FxView.js';
import InspireView from '../view/InspireView.js';
import { prefersReducedMotion, watchReducedMotion } from '../view/motion.js';
import ShakeModel from '../view/shakeModel.js';
import PopupView from '../view/PopupView.js';
import PortraitView from '../view/PortraitView.js';
import { addSceneLabel } from './sceneLabel.js';

// A match of a run: the runner advances the engine, the view draws it. Ladder is a versus match
// against one of the CPU rivals, the run climbing on wins; Endless is the player's board alone. The run
// (src/run/run.js) gives each match its seed, lap and rival, and scores it when it ends.
export default class MatchScene extends Phaser.Scene {
  constructor() {
    super('Match');
  }

  /** @param {{mode?: string, run?: import('../run/run.js').Run}} [data] the run to continue, or a mode to start one */
  init(data) {
    const run = data?.run;
    this.mode = run?.mode ?? (data?.mode === 'endless' ? 'endless' : 'ladder');
    /** The run this match belongs to. A finished run is never continued. */
    this.run = run && run.end === null ? run : createRun(this.mode, this.randomSeed());
    /** The Ladder rival's number, 1 to 5. */
    this.rival = this.run.rival ?? 1;
    /** The match's lap, from 1. */
    this.lap = this.run.lap;
    this.elapsedMs = 0;
    this.pauseOpen = false;
    this.finished = false;
  }

  create() {
    const solo = this.mode === 'endless';
    /** The wall behind everything; its rival and orientation pick the art. */
    // Steady through a shake (scroll factor 0), so its edges never show.
    this.wall = this.add
      .image(0, 0, wallKey(this.mode, this.rival, 'landscape'))
      .setDepth(VIEW.wallDepth)
      .setScrollFactor(0);
    /** The screen shake, from the player's events; applied as the camera's scroll. */
    this.shake = new ShakeModel();
    /** @type {'landscape' | 'portrait'} */
    this.orientation = 'landscape';
    this.view = new BoardView(this, { frameKey: 'board_frame_player', preview: true });
    this.rivalView = solo ? null : new BoardView(this, { frameKey: 'board_frame_rival' });
    this.pending = solo ? null : [new PendingView(this), new PendingView(this)];
    this.fx = new FxView(this, { boards: [this.view, this.rivalView], pending: this.pending });
    this.portraits = new PortraitView(this, !solo);
    this.meters = solo ? [new MeterView(this)] : [new MeterView(this), new MeterView(this)];
    this.chain = new ChainView(this);
    /** The player's score popups. */
    this.popups = new PopupView(this, this.view, formatScore);
    this.makeChoicePanel();
    this.rivalText = solo
      ? null
      : this.add
          .text(0, 0, '', { fontFamily: FLOW.fontFamily, color: FLOW.textColor, ...FLOW.textStroke })
          .setOrigin(0.5)
          .setScrollFactor(0);
    /** The rival's bouts of inspiration, shown over its board and on its label; null in Endless. */
    this.inspire = solo ? null : new InspireView(this, this.rivalView, this.rivalText);
    this.gameOverText = this.add
      .text(0, 0, FLOW.endMessages.over, {
        fontFamily: FLOW.fontFamily,
        fontSize: '48px',
        fontStyle: 'bold',
        align: 'center',
        color: FLOW.textColor,
        stroke: DISPLAY.backgroundColor,
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setScrollFactor(0);
    this.touch = new TouchGestures();
    // The choice needs the player's live board, read when asked.
    this.keys = new MatchInput({
      canOpen: () => this.meterFull(),
      canRinse: () => this.runner.state.pending > 0,
      // A finger that was dragging stops moving the pair, and doesn't snap it when the choice closes.
      onOpen: () => this.touch.releaseAll(),
    });
    this.makeButtons();
    this.debug = DEBUG.enabled ? new DebugKeys(this) : null;
    this.setReducedMotion(prefersReducedMotion());
    const unwatch = watchReducedMotion((reduced) => this.setReducedMotion(reduced));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unwatch);
    this.startMatch();
    this.listen();
    onLayout(this, (layout, rotated) => this.place(layout, rotated));
    addSceneLabel(this);
    this.scene.launch('UI');
  }

  /** Rotate, meter and pause buttons for touch. While the meter choice is open, the rotate buttons pick. */
  makeButtons() {
    const turn = (action, option) => () => {
      if (this.pauseOpen) return;
      if (this.keys.choice.open) this.keys.pick(option);
      else this.keys.turn(action);
    };
    this.buttons = {
      ccw: new TouchButton(this, 'ccw', { onPress: turn('ccw', 'rinse') }),
      meter: new TouchButton(this, 'meter', {
        onPress: () => {
          if (!this.pauseOpen) this.keys.toggleChoice();
        },
      }),
      cw: new TouchButton(this, 'cw', { onPress: turn('cw', 'bomb') }),
      pause: new TouchButton(this, 'pause', { onRelease: () => this.openPause() }, true),
    };
    // Steady through a shake, so taps land where the buttons are drawn.
    for (const button of Object.values(this.buttons)) button.setDepth(50).setScrollFactor(0, 0, true);
    this.showButtons();
  }

  /** The meter choice's panel: Rinse on the left, Bomb on the right, over the player's board. */
  makeChoicePanel() {
    const style = { fontFamily: FLOW.fontFamily, fontSize: '16px', fontStyle: 'bold', color: FLOW.textColor };
    this.choiceTexts = [0, 1].map((side) => this.add.text(0, 0, '', style).setOrigin(side === 0 ? 1 : 0, 0.5));
    this.choicePanel = this.add
      .container(0, 0, [
        this.add.rectangle(0, 0, 200, 36, VIEW.choicePanelColor, VIEW.choicePanelAlpha),
        ...this.choiceTexts,
      ])
      .setDepth(VIEW.choiceDepth)
      .setVisible(false);
    this.choiceTexts[0].setX(-12);
    this.choiceTexts[1].setX(12);
  }

  /**
   * Reduced motion (the system setting): no shake, popup rise or callout punch.
   * @param {boolean} reduced
   */
  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
    this.inspire?.setReducedMotion(reduced);
    this.popups.setReducedMotion(reduced);
    this.chain.setReducedMotion(reduced);
  }

  /** True while the player's live board can fire its meter. */
  meterFull() {
    return !this.runner.over && this.runner.state.meter === RULES.meter.max;
  }

  /** The buttons' icons and dimming for the choice and the meter. */
  showButtons() {
    const { ccw, cw, meter } = this.buttons;
    const open = this.keys.choice.open;
    const state = this.runner?.state;
    ccw.setIcon(open ? 'rinse' : 'ccw');
    cw.setIcon(open ? 'bomb' : 'cw');
    ccw.setDim(open && !(state?.pending > 0));
    meter.setDim(!open && !(state && this.meterFull()));
  }

  /** @param {import('../layout/layout.js').Layout} layout */
  place({ match, mode, ui, screen }, rotated) {
    const { player, gameOver, meterPlayer, choice } = match[this.mode];
    this.orientation = screen.orientation;
    // Centered, so a portrait screen shorter than the art crops its top and bottom equally.
    this.wall.setPosition(screen.width / 2, screen.height / 2);
    this.showWall();
    this.view.place(player);
    this.chain.place(ui[this.mode].chain);
    this.meters[0].place(meterPlayer);
    this.meters[1]?.place(match.ladder.meterRival);
    this.choicePanel.setPosition(choice.x, choice.y);
    FLOW.choiceLabels[mode].forEach((label, i) => this.choiceTexts[i].setText(label));
    this.rivalView?.place(match.ladder.rival);
    if (this.rivalText) {
      const { x, y, width, height, size, format } = match.ladder.rivalLabel;
      this.rivalFormat = format;
      this.rivalText.setText(rivalLabel(this.rival, format, this.lap));
      placeText(this.rivalText, { x: x + width / 2, y: y + height / 2, size });
    }
    this.inspire?.draw();
    this.pending?.[0].place(match.ladder.pendingPlayer);
    this.pending?.[1].place(match.ladder.pendingRival);
    // The match may be paused, so nothing else would redraw the effects at their new places.
    this.fx.draw();
    const boxes = match[this.mode];
    this.portraits.place([boxes.portraitPlayer, boxes.portraitRival]);
    this.gameOverText.setPosition(gameOver.x, gameOver.y);
    for (const [name, button] of Object.entries(this.buttons)) {
      button.place(match.buttons[name]);
      button.show(mode === 'touch');
    }
    // Positions shift under the finger.
    this.touch.releaseAll();
    if (rotated) this.openPause();
  }

  /** The wall for this match's rival and the screen's orientation. */
  showWall() {
    const key = wallKey(this.mode, this.rival, this.orientation);
    if (this.wall.texture.key !== key) this.wall.setTexture(key);
  }

  listen() {
    const { keyboard } = this.input;
    keyboard.addCapture(CONTROLS.captured);
    // Phaser sometimes handles one event twice; a late copy must not press a released key.
    const seen = new WeakSet();
    const once = (handle) => (event) => {
      if (seen.has(event)) return;
      seen.add(event);
      handle(event);
    };
    keyboard.on(
      'keydown',
      once((event) => {
        if (this.pauseOpen) return;
        if (!event.repeat) this.keys.press(event.code);
        this.debug?.press(event);
      }),
    );
    keyboard.on(
      'keyup',
      once((event) => this.keys.release(event.code)),
    );
    keyboard.on('keydown-ESC', () => this.openPause());
    bindMuteKey(this);

    this.listenToTouch();

    // Switching apps, locking the phone or clicking elsewhere pauses; coming back doesn't resume.
    const away = () => {
      this.releaseInput();
      this.openPause();
    };
    const { BLUR, HIDDEN } = Phaser.Core.Events;
    this.game.events.on(BLUR, away);
    this.game.events.on(HIDDEN, away);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(BLUR, away);
      this.game.events.off(HIDDEN, away);
    });
  }

  listenToTouch() {
    this.input.on('pointerdown', (pointer, over) => {
      if (this.pauseOpen || !pointer.wasTouch || over.length > 0) return;
      const { gameSize, displaySize } = this.scale;
      this.touch.begin(pointer.id, pointer.x, pointer.y, displaySize.width / gameSize.width);
    });
    this.input.on('pointermove', (pointer) => this.touch.move(pointer.id, pointer.x, pointer.y));
    const lift = (pointer) => {
      // Phaser reports a cancelled touch as a release.
      if (pointer.wasCanceled) {
        this.touch.cancel(pointer.id);
        return;
      }
      // Its last move may not have been reported.
      this.touch.move(pointer.id, pointer.x, pointer.y);
      this.touch.end(pointer.id);
    };
    this.input.on('pointerup', lift);
    this.input.on('pointerupoutside', lift);
  }

  /** Forgets every key, touch and button press. */
  releaseInput() {
    this.keys.releaseAll();
    this.touch.releaseAll();
    for (const button of Object.values(this.buttons)) button.press.reset();
  }

  /** A fresh match seed. */
  randomSeed() {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  }

  /** Starts the run's next match. */
  startMatch() {
    const setup = nextMatch(this.run);
    this.begin(setup.seed, setup);
    // Here, not in begin: tests and debug tools restart matches without it.
    getSfx(this).play('match-start');
  }

  /**
   * Starts a match on this seed, replacing any match in progress. Without the run's setup (tests and
   * debug tools pick their own seed), the run can no longer be recorded.
   * @param {number} seed
   * @param {import('../run/run.js').MatchSetup} [setup]
   */
  begin(seed, setup = undefined) {
    if (!setup) markEdited(this.run);
    /** This match's place in the run. */
    this.setup = { ...(setup ?? nextMatch(this.run)), seed };
    this.rival = this.setup.rival ?? 1;
    this.lap = this.setup.lap;
    this.showWall();
    if (DEBUG.enabled) this.registry.set('run', this.run);
    this.releaseInput();
    this.debug?.reset();
    this.stats = new MatchStats();
    this.overTicks = 0;
    this.gameOverText.setVisible(false);
    this.chain.reset();
    this.rivalText?.setText(rivalLabel(this.rival, this.rivalFormat, this.lap));
    /** The CPU rival playing the rival's board, or null in Endless. */
    this.rivalBot = this.rivalView ? createRival(`rival${this.rival}`, seed, { lap: this.lap }) : null;
    const bot = this.rivalBot;
    this.runner = new MatchRunner({
      seed,
      startLevel: this.setup.startLevel,
      // While the choice is open, gestures pass soft drop only.
      readInput: () => {
        const moves = !this.keys.choice.open;
        return this.keys.next() | this.touch.next(moves);
      },
      readRivalInput: bot ? (board, opponent) => rivalInput(bot, board, opponent) : undefined,
      onTick: (state, events, rivalEvents) => this.tick(state, events, rivalEvents),
    });
    /** The match's sounds, from its events; it only reads. */
    this.audio = new MatchAudio(getSfx(this), this.runner.state);
    this.view.show(this.runner.state);
    this.rivalView?.show(this.runner.rival);
    this.fx.reset(this.rival);
    this.portraits.reset(this.rival);
    this.inspire?.reset(RIVALS[this.rival - 1].paintColor);
    this.shake.reset();
    this.cameras.main.setScroll(0, 0);
    this.popups.reset();
    this.showPending();
    this.showMeters();
  }

  tick(state, events, rivalEvents) {
    this.view.tick(state, events);
    this.chain.tick(events);
    this.popups.tick(events);
    if (rivalEvents) this.rivalView.tick(this.runner.rival, rivalEvents);
    const sides = rivalEvents ? [events, rivalEvents] : [events];
    this.fx.tick(sides);
    this.portraits.tick(sides);
    this.stats.add(events);
    this.audio.tick(state, events, rivalEvents, this.runner.over ? (this.runner.outcome ?? 'over') : null);
    this.shake.tick(events, this.reducedMotion);
    const inspired = this.rivalBot?.inspired ?? false;
    this.inspire?.tick(inspired);
    this.audio.rivalMood(inspired);
    if (events.some(({ type }) => type === 'lock')) this.touch.lock();
    // The meter emptied (fired, or the match ended): nothing left to choose.
    if (this.keys.choice.open && !this.meterFull()) this.keys.closeChoice();
    if (!this.runner.over) return;
    this.portraits.end(this.runner.outcome ?? null);
    this.gameOverText.setText(FLOW.endMessages[this.runner.outcome ?? 'over']).setVisible(true);
    // Counted in ticks, so pausing stops it.
    if (this.overTicks++ === FLOW.gameOverTicks) this.finish();
  }

  update(_time, delta) {
    if (this.pauseOpen) return;
    this.elapsedMs += delta;
    this.runner.update(delta);
    this.view.draw();
    this.rivalView?.draw();
    this.fx.draw();
    this.portraits.draw();
    this.inspire?.draw();
    this.popups.draw();
    const { x, y } = this.shake.offset();
    this.cameras.main.setScroll(x, y);
    this.debug?.update();
    this.showPending();
    this.showButtons();
    this.showMeters();
  }

  /** Both meters, and the choice's panel and Bomb target while it is open. */
  showMeters() {
    const { state, rival, ticks } = this.runner;
    this.meters[0].show(state.meter, ticks);
    this.meters[1]?.show(rival.meter, ticks);
    const open = this.keys.choice.open;
    this.choicePanel.setVisible(open);
    this.choiceTexts[0].setAlpha(state.pending > 0 ? 1 : FLOW.dimAlpha);
    this.view.setTarget(open);
  }

  showPending() {
    if (!this.pending) return;
    this.pending[0].show(this.runner.state.pending);
    this.pending[1].show(this.runner.rival.pending);
  }

  /**
   * Hides both boards, the next pairs, the ghost, the Bomb target, the meter choice and the chain
   * readout, so a paused player can't plan; or shows them again as the match has them.
   * @param {boolean} visible
   */
  setBoardsVisible(visible) {
    this.view.setVisible(visible);
    this.rivalView?.setVisible(visible);
    this.fx.setVisible(visible);
    this.portraits.setVisible(visible);
    this.chain.setVisible(visible);
    this.inspire?.setVisible(visible);
    this.popups.setVisible(visible);
    if (visible) this.showMeters();
    else this.choicePanel.setVisible(false);
  }

  openPause() {
    if (this.pauseOpen || this.finished) return;
    this.pauseOpen = true;
    getSfx(this).play('pause');
    this.releaseInput();
    this.setBoardsVisible(false);
    this.scene.pause();
    this.scene.launch('Pause');
  }

  /** Called by Pause once it is closing. */
  closePause() {
    this.pauseOpen = false;
    this.releaseInput();
    this.setBoardsVisible(true);
    this.scene.resume();
  }

  /** Scores the match into the run and shows the result; a run that ended is saved. */
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.scene.stop('UI');
    const { state, outcome, playerReplay } = this.runner;
    if (!playerReplay) markEdited(this.run);
    const entry = finishMatch(this.run, {
      board: state,
      outcome,
      ticks: this.runner.ticks,
      inputs: playerReplay?.inputs ?? [],
      longestChain: this.stats.longestChain,
      gunk: this.stats.gunkSent,
    });
    const saved = this.run.end === null ? null : this.saveRun();
    this.scene.start('Result', {
      run: this.run,
      entry,
      saved,
      stats: this.stats.summary(state, outcome),
    });
  }

  /** Ends the run here (Pause → title): the match in progress adds nothing. The run is still saved. */
  quit() {
    if (this.finished) return;
    this.finished = true;
    quitRun(this.run);
    this.saveRun();
  }

  /** Records the finished run, keeps it as the last record and compares it with the best. */
  saveRun() {
    const { record, ...saved } = storeRun(this.run, __APP_VERSION__);
    if (DEBUG.enabled) this.registry.set('lastRun', record);
    return saved;
  }
}
