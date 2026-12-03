import Phaser from 'phaser';
import { DEBUG, FLOW } from '../config/index.js';
import { onLayout, placeText } from '../layout/manager.js';
import { MANIFEST } from '../assets/manifest.js';
import { AVAILABLE_FILES } from '../assets/available.js';
import { AVAILABLE_SOUNDS } from '../audio/available.js';
import Sfx from '../audio/Sfx.js';
import { AUDIO } from '../config/audio.js';
import { createPlaceholder } from '../assets/placeholders.js';
import { migrateBests } from '../match/bests.js';
import fontUrl from '../assets/fonts/Silkscreen-Regular.ttf?url';
import { addSceneLabel } from './sceneLabel.js';

// Loads every manifest entry whose PNG exists and generates placeholders for the rest.
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    addSceneLabel(this);
    this.createProgressBar();
    // The game font. If it fails, text falls back to monospace (FLOW.fontFamily) and the game still starts.
    this.load.font(FLOW.font, fontUrl, 'truetype');
    for (const entry of MANIFEST) {
      const url = AVAILABLE_FILES[entry.file];
      if (!url) continue;
      const { frameWidth, frameHeight } = entry;
      if (entry.type === 'spritesheet') this.load.spritesheet(entry.key, url, { frameWidth, frameHeight });
      else this.load.image(entry.key, url);
    }
    // Every configured sound whose WAV exists; the rest stay silent (SA-16).
    for (const slug of Object.keys(AUDIO.sounds)) {
      const url = AVAILABLE_SOUNDS[slug];
      if (url) this.load.audio(slug, url);
    }
  }

  createProgressBar() {
    const text = this.add.text(0, 0, 'Loading...', { fontFamily: FLOW.fontFamily, fontSize: '16px' }).setOrigin(0.5);
    const outline = this.add.graphics();
    const fill = this.add.graphics();
    let bar = { x: 0, y: 0, width: 0, height: 0 };
    let progress = 0;
    const draw = () => {
      fill
        .clear()
        .fillStyle(0xd946ef, 1)
        .fillRect(bar.x - bar.width / 2, bar.y, bar.width * progress, bar.height);
    };
    onLayout(this, ({ preload }) => {
      bar = preload.bar;
      const { x, y, width, height } = bar;
      placeText(text, preload.text);
      outline
        .clear()
        .lineStyle(2, 0xffffff, 1)
        .strokeRect(x - width / 2 - 2, y - 2, width + 4, height + 4);
      draw();
    });
    this.load.on('progress', (p) => {
      progress = p;
      draw();
    });
  }

  create() {
    const missing = MANIFEST.filter((entry) => !this.textures.exists(entry.key));
    for (const entry of missing) createPlaceholder(this, entry);
    const keys = missing.map((entry) => entry.key);
    // Scenes check this to style placeholders.
    this.registry.set('placeholders', keys);
    if (import.meta.env.DEV && keys.length > 0) {
      console.warn(`[assets] ${keys.length} placeholder(s) in use (art not delivered yet): ${keys.join(', ')}`);
    }
    this.createSfx();
    // Bests saved by 0.2.1 and earlier move into the Arcade key once (SA-32).
    migrateBests();
    this.scene.start('Title');
  }

  /** The game's one sound player, kept in the registry (`getSfx`). A sound that failed to load is missing. */
  createSfx() {
    const loaded = Object.keys(AUDIO.sounds).filter((slug) => this.cache.audio.exists(slug));
    const sfx = new Sfx({ sound: this.sound, available: loaded, now: () => this.game.loop.time, log: DEBUG.enabled });
    this.registry.set('sfx', sfx);
    const missing = sfx.missing();
    if (import.meta.env.DEV && missing.length > 0) {
      console.warn(`[audio] ${missing.length} missing sound(s): ${missing.join(', ')}`);
    }
  }
}
