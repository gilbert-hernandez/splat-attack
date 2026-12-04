// Where everything goes, in game pixels. (x, y) is the center of menu text, buttons and panels, and
// the top-left of boards (their cells, inside the frame), next boxes and areas.
// Read it through src/layout/layout.js, which fits it to the screen.
export const SCREENS = {
  landscape: { width: 960, height: 540 },
  // Portrait is as tall as the window's shape allows, within these.
  portrait: { width: 360, minHeight: 640, maxHeight: 780 },
};

// `bottom` instead of `y` is measured up from the screen's bottom edge.
// `match.buttons` are the touch buttons' tap targets (top-left and size); `touch` replaces parts of the
// layout in touch mode.
export const LAYOUT = {
  landscape: {
    preload: { bar: { x: 480, y: 270, width: 320, height: 16 }, text: { x: 480, y: 246, size: 16 } },
    title: {
      background: { x: 480, y: 270, key: 'ui_title_bg' },
      logo: { x: 480, y: 170, key: 'ui_logo', size: 72 },
      start: { x: 480, y: 330, size: 16 },
      hint: { x: 480, y: 460, size: 16 },
      version: { x: 8, bottom: 8, size: 16 },
      // The SOUND ON/OFF toggle: `originX` 1 puts its right edge at x; `pad` widens its tap area.
      sound: { x: 948, y: 20, size: 16, originX: 1, pad: 8 },
    },
    // Each mode's best sits under its button.
    modeSelect: {
      heading: { x: 480, y: 130, size: 40 },
      ladder: { x: 480, y: 220, size: 16 },
      ladderBest: { x: 480, y: 260, size: 16 },
      endless: { x: 480, y: 310, size: 16 },
      endlessBest: { x: 480, y: 350, size: 16 },
      back: { x: 480, y: 430, size: 16 },
    },
    // The ladder screen: the map at 1× (its windows from david's notes, in map pixels, not shifted like y: the first
    // window's top-left and the step to the next), the lap and next rival, then the buttons.
    ladder: {
      heading: { x: 480, y: 48, size: 32 },
      map: { x: 480, y: 250, key: 'ui_ladder' },
      windows: { left: 24, top: 108, dx: 74, dy: 0, size: 56 },
      info: { x: 480, y: 428, size: 16 },
      start: { x: 390, y: 490, size: 16 },
      back: { x: 570, y: 490, size: 16 },
    },
    pause: {
      heading: { x: 480, y: 160, size: 40 },
      resume: { x: 480, y: 260, size: 16 },
      quit: { x: 480, y: 330, size: 16 },
      sound: { x: 480, y: 400, size: 16, originX: 0.5, pad: 8 },
    },
    // The result: heading, mode and rival, the total, then the best (or the next rival). Below, rows
    // of a label at `labelX` and a value ending at `valueX`: the breakdown on the left, stats on the right.
    result: {
      panel: { x: 480, y: 270, key: 'ui_result_panel', width: 720, height: 500 },
      heading: { x: 480, y: 64, size: 40 },
      mode: { x: 480, y: 104, size: 16, format: 'long' },
      score: { x: 480, y: 142, size: 32 },
      note: { x: 480, y: 178, size: 16 },
      breakdown: { labelX: 140, valueX: 450, y: 220, spacing: 24, size: 16 },
      stats: { labelX: 510, valueX: 820, y: 220, spacing: 24, size: 16 },
      again: { x: 390, y: 450, size: 16 },
      title: { x: 570, y: 450, size: 16 },
    },
    match: {
      ladder: {
        player: { x: 64, y: 100, scale: 1, next: { x: 304, y: 100, spacing: 104 } },
        rival: { x: 672, y: 100, scale: 1 },
        gameOver: { x: 176, y: 270 },
        // Pending gunk icons, in a strip above each board's frame.
        pendingPlayer: { x: 64, y: 64, width: 224, height: 24 },
        pendingRival: { x: 672, y: 64, width: 224, height: 24 },
        // Meters, centered under each board's frame.
        meterPlayer: { x: 76, y: 500, width: 200, height: 16 },
        meterRival: { x: 684, y: 500, width: 200, height: 16 },
        // The meter choice's panel (its center), over the top of the player's board.
        choice: { x: 176, y: 140 },
        // The rival's name, centered in this box above its pending gunk.
        rivalLabel: { x: 656, y: 36, width: 256, height: 24, size: 16, format: 'long' },
        // Kit and the rival (SA-22, 96×96 art), side by side in the middle column under the HUD.
        portraitPlayer: { x: 404, y: 300, width: 96, height: 96, scale: 1 },
        portraitRival: { x: 540, y: 300, width: 96, height: 96, scale: 1 },
      },
      endless: {
        player: { x: 368, y: 100, scale: 1, next: { x: 608, y: 100, spacing: 104 } },
        gameOver: { x: 480, y: 270 },
        // Kit at 2×, in the free left column under the HUD.
        portraitPlayer: { x: 136, y: 230, width: 192, height: 192, scale: 2 },
        meterPlayer: { x: 380, y: 500, width: 200, height: 16 },
        choice: { x: 480, y: 140 },
      },
      // Developers only: small enough to fit on one line in Silkscreen.
      debugHint: { x: 480, bottom: 12, size: 8 },
      // In the outer 120 px of each side.
      buttons: {
        pause: { x: 852, y: 16, width: 96, height: 96 },
        meter: { x: 8, y: 280, width: 104, height: 104 },
        ccw: { x: 8, y: 400, width: 104, height: 104 },
        cw: { x: 848, y: 400, width: 104, height: 104 },
      },
    },
    // Ladder's boards move inward to clear the buttons, and text grows to stay readable on small
    // phones (see TEXT below).
    touch: {
      preload: { text: { size: 24 } },
      title: {
        start: { size: 24 },
        hint: { size: 24, wrap: 720 },
        version: { size: 24 },
        sound: { size: 24, pad: 32 },
      },
      modeSelect: {
        ladder: { size: 24 },
        ladderBest: { size: 24 },
        endless: { size: 24 },
        endlessBest: { size: 24 },
        back: { size: 24 },
      },
      pause: { resume: { size: 24 }, quit: { size: 24 }, sound: { size: 24, pad: 32 } },
      ladder: { info: { size: 24 }, start: { size: 24 }, back: { size: 24 } },
      result: {
        mode: { size: 24 },
        note: { size: 24 },
        // The one size off the 8 px grid (Gilbert, 2026-12-03): at 24 the two columns don't fit the
        // panel, and 16 is too small on phones.
        breakdown: { labelX: 132, valueX: 462, spacing: 26, size: 21 },
        stats: { spacing: 26, size: 21 },
        again: { y: 460, size: 24 },
        title: { y: 460, size: 24 },
      },
      // Between the moved-in boards there's only a narrow column, so the longer readouts stack.
      ui: {
        ladder: {
          panel: { x: 120, y: 4, width: 224, height: 56 },
          score: { x: 120, y: 8, width: 224, height: 48, size: 32 },
          mode: { x: 424, y: 100, width: 168, height: 24, size: 24 },
          level: { x: 424, y: 132, width: 168, height: 24, size: 24 },
          match: { x: 424, y: 172, width: 168, height: 52, size: 24, stack: true },
          best: { x: 424, y: 236, width: 168, height: 52, size: 24, stack: true },
          chain: { x: 120, y: 180, width: 224, height: 40, size: 24 },
        },
        endless: {
          mode: { size: 24 },
          level: { size: 24 },
          best: { size: 24 },
        },
      },
      match: {
        ladder: {
          player: { x: 120, y: 100, scale: 1, next: { x: 360, y: 100, spacing: 104 } },
          rival: { x: 600, y: 100, scale: 1 },
          gameOver: { x: 232, y: 270 },
          pendingPlayer: { x: 120, y: 64, width: 224, height: 24 },
          pendingRival: { x: 600, y: 64, width: 224, height: 24 },
          meterPlayer: { x: 132, y: 500, width: 200, height: 16 },
          meterRival: { x: 612, y: 500, width: 200, height: 16 },
          choice: { x: 232, y: 140 },
          rivalLabel: { x: 572, y: 36, width: 280, height: 24, size: 16, format: 'long' },
          // Only 136 px are free between the next boxes and the rival's board, so they stack.
          portraitPlayer: { x: 464, y: 292, width: 96, height: 96, scale: 1 },
          portraitRival: { x: 464, y: 396, width: 96, height: 96, scale: 1 },
        },
      },
    },
    // The HUD: score on its panel above the player's board, the rest in a column beside it (between
    // the boards in Ladder). Each is a box; `align` places the text in it, `stack` puts the label
    // above the value. `chain` is the chain readout, over the player's board.
    ui: {
      ladder: {
        panel: { x: 64, y: 4, width: 224, height: 56 },
        score: { x: 64, y: 8, width: 224, height: 48, size: 32 },
        mode: { x: 384, y: 100, width: 264, height: 24, size: 24 },
        match: { x: 384, y: 140, width: 264, height: 24, size: 16 },
        level: { x: 384, y: 172, width: 264, height: 24, size: 16 },
        best: { x: 384, y: 204, width: 264, height: 24, size: 16 },
        chain: { x: 64, y: 180, width: 224, height: 40, size: 24 },
      },
      endless: {
        panel: { x: 368, y: 4, width: 224, height: 56 },
        score: { x: 368, y: 8, width: 224, height: 48, size: 32 },
        mode: { x: 104, y: 100, width: 256, height: 24, size: 24 },
        level: { x: 104, y: 140, width: 256, height: 24, size: 16 },
        best: { x: 104, y: 172, width: 256, height: 24, size: 16 },
        chain: { x: 368, y: 180, width: 224, height: 40, size: 24 },
      },
    },
  },

  // Written for the shortest screen (640).
  portrait: {
    preload: { bar: { x: 180, y: 320, width: 320, height: 16 }, text: { x: 180, y: 296, size: 16 } },
    title: {
      background: { x: 180, y: 320, key: 'ui_title_bg_portrait' },
      logo: { x: 180, y: 190, key: 'ui_logo_portrait', size: 40 },
      start: { x: 180, y: 340, size: 16 },
      hint: { x: 180, y: 470, wrap: 336, size: 16 },
      version: { x: 8, bottom: 8, size: 16 },
      sound: { x: 352, y: 20, size: 16, originX: 1, pad: 22 },
    },
    modeSelect: {
      heading: { x: 180, y: 150, size: 32 },
      ladder: { x: 180, y: 250, size: 16 },
      ladderBest: { x: 180, y: 290, size: 16 },
      endless: { x: 180, y: 350, size: 16 },
      endlessBest: { x: 180, y: 390, size: 16 },
      back: { x: 180, y: 470, size: 16 },
    },
    // Rival 1's window is at the bottom of the portrait map.
    ladder: {
      heading: { x: 180, y: 32, size: 24 },
      map: { x: 180, y: 260, key: 'ui_ladder_portrait' },
      windows: { left: 28, top: 324, dx: 0, dy: -72, size: 56 },
      info: { x: 180, y: 488, size: 16, wrap: 336 },
      start: { x: 92, y: 560, size: 16 },
      back: { x: 268, y: 560, size: 16 },
    },
    pause: {
      heading: { x: 180, y: 210, size: 40 },
      resume: { x: 180, y: 310, size: 16 },
      quit: { x: 180, y: 380, size: 16 },
      sound: { x: 180, y: 450, size: 16, originX: 0.5, pad: 22 },
    },
    // One column: the stats follow the breakdown (`follow`), half a row below it.
    result: {
      panel: { x: 180, y: 320, key: 'ui_result_panel_portrait', width: 344, height: 624 },
      heading: { x: 180, y: 40, size: 32 },
      mode: { x: 180, y: 76, size: 16, format: 'short' },
      score: { x: 180, y: 108, size: 32 },
      note: { x: 180, y: 140, size: 16 },
      breakdown: { labelX: 24, valueX: 336, y: 172, spacing: 22, size: 16 },
      stats: { labelX: 24, valueX: 336, follow: true, spacing: 22, size: 16 },
      again: { x: 180, y: 486, size: 16 },
      title: { x: 180, y: 556, size: 16 },
    },
    match: {
      ladder: {
        player: { x: 8, y: 92, scale: 1, next: { x: 268, y: 84, spacing: 100 } },
        rival: { x: 244, y: 288, scale: 0.5 },
        gameOver: { x: 120, y: 284 },
        // The player's in the reserved gunk area; the rival's under its board, beside the meter.
        pendingPlayer: { x: 8, y: 59, width: 208, height: 24 },
        pendingRival: { x: 244, y: 488, width: 112, height: 16 },
        // The player's meter fills the reserved meter area; the rival's is a thin bar under its pending gunk.
        meterPlayer: { x: 8, y: 488, width: 200, height: 16 },
        meterRival: { x: 244, y: 506, width: 112, height: 6 },
        choice: { x: 120, y: 130 },
        // The rival's short name, at the top of the rival's column, beside the player's gunk area.
        rivalLabel: { x: 216, y: 59, width: 144, height: 25, size: 16, format: 'short' },
      },
      endless: {
        player: { x: 32, y: 92, scale: 1, next: { x: 272, y: 84, spacing: 100 } },
        gameOver: { x: 144, y: 284 },
        meterPlayer: { x: 8, y: 488, width: 200, height: 16 },
        choice: { x: 144, y: 130 },
      },
      debugHint: { x: 180, bottom: 24, wrap: 344 },
      // Space kept free. `hud` holds the ui texts; extra screen height goes to `touch`.
      areas: {
        hud: { x: 4, y: 0, width: 296, height: 59 },
        gunk: { x: 0, y: 59, width: 216, height: 25 },
        meter: { x: 8, y: 488, width: 200, height: 16 },
        touch: { x: 0, y: 512, width: 360, height: 120 },
      },
      // Pause in the top-right corner; the rest centered in the touch area, also when it grows.
      buttons: {
        pause: { x: 304, y: 0, width: 56, height: 56 },
        ccw: { x: 8, y: 520, width: 104, height: 104 },
        meter: { x: 128, y: 520, width: 104, height: 104 },
        cw: { x: 248, y: 520, width: 104, height: 104 },
      },
    },
    // The HUD fills its area in three rows: mode and best, the score, then match points and level.
    ui: {
      ladder: {
        panel: { x: 4, y: 0, width: 296, height: 59 },
        mode: { x: 8, y: 3, width: 96, height: 16, size: 16, align: 'left' },
        best: { x: 104, y: 3, width: 192, height: 16, size: 16, align: 'right' },
        score: { x: 4, y: 19, width: 296, height: 24, size: 24 },
        match: { x: 8, y: 43, width: 184, height: 16, size: 16, align: 'left' },
        level: { x: 192, y: 43, width: 104, height: 16, size: 16, align: 'right' },
        chain: { x: 8, y: 164, width: 224, height: 36, size: 24 },
      },
      endless: {
        panel: { x: 4, y: 0, width: 296, height: 59 },
        mode: { x: 8, y: 3, width: 96, height: 16, size: 16, align: 'left' },
        best: { x: 104, y: 3, width: 192, height: 16, size: 16, align: 'right' },
        score: { x: 4, y: 19, width: 296, height: 24, size: 24 },
        level: { x: 192, y: 43, width: 104, height: 16, size: 16, align: 'right' },
        chain: { x: 32, y: 164, width: 224, height: 36, size: 24 },
      },
    },
  },
};

// Smallest text, in CSS px, on the smallest windows the game supports (scales 0.86 and 0.59): 14 game
// px in portrait and 21 in landscape touch mode. Keyboard landscape is for desktops, so it keeps its sizes.
export const TEXT = {
  minCssPx: 12,
  smallestWindows: { portrait: [375, 553], landscape: [568, 320] },
};
