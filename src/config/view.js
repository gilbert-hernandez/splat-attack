// Board drawing tunables. Times are in ticks. None of these affect results.
export const VIEW = {
  // How long moves, rotations and kicks take to draw. 0 draws them at once.
  easeTicks: 4,
  // Blob frames, from david's suggested times (SA-19): idle ~180 ms, landing ~70 ms a frame.
  idleFrameTicks: 11,
  landFrameTicks: 4,
  ghostAlpha: 0.35,
  // Kit's paint (the player), which tints the player's attack glob. Rivals' are in RIVALS.
  playerPaintColor: 0xf2f224,
  // The wall behind Endless matches (Ladder uses its rival's, 1 to 5).
  endlessWall: 1,
  wallDepth: -10,
  // Stains are drawn under everything at this alpha. david's SA-20 round 2 stains carry their own ~43%
  // alpha and a blob-silhouette core, so they are drawn as delivered: checked by eye at 1× and 2×, they
  // are visible, flat and unlike a blob. (0.75 on top washed them out.)
  stainAlpha: 1,
  nextBox: { width: 64, height: 96 },
  // Where a next pair's two blobs sit in its box (top-left, box pixels), clear of the box's top stripe.
  nextBlobs: [
    { x: 16, y: 14 },
    { x: 16, y: 46 },
  ],
  // Plates stretched to their layout boxes by nine-slice: [left, right, top, bottom] border sizes in art
  // pixels, kept at art size while the middle stretches (stripe at the top, slashes and splat at the right).
  slices: {
    ui_score_panel: [8, 40, 12, 8],
    // david's suggested insets for the plain plates (SA-20 round 2).
    ui_result_panel: [8, 48, 16, 48],
    ui_result_panel_portrait: [8, 48, 16, 48],
  },
  // Pending gunk: at most this many icons, each as tall as its strip, this far apart.
  pendingIcons: 6,
  pendingIconGap: 4,
  // The meter: its fill sits under the frame, this far inside it (in frame pixels). A full meter pulses
  // (alpha down to minAlpha and back over `ticks`), or is tinted while the fill is a placeholder.
  meterInset: 2,
  meterPulse: { ticks: 40, minAlpha: 0.55 },
  meterFullTint: 0xfacc15,
  // Effects (SA-21): ticks per frame, from david's suggested times. The attack glob loops while it
  // flies for attackFlightTicks.
  fxFrameTicks: { burst: 4, chain: 4, attack: 5, rinse: 4, bomb: 5 },
  attackFlightTicks: 30,
  // The art's own blob base colors (SA-18 v2 palette), which tint bursts and Bombs.
  paintColors: { red: 0xf0401a, yellow: 0xf2f224, green: 0x2ee86e, blue: 0x30b0ff, purple: 0x7b1fd6 },
  // Effects sit above the board frame (5), next boxes (6), meters and pending strips (7, 8), and below
  // the touch buttons (50), the chain readout and choice panel (60) and the HUD (its own scene).
  fxDepth: 9,
  // Portraits (SA-22): ticks per frame, from david's suggested times. Attack and hurt hold their last
  // frame about this long before idling again; win and lose hold until the result.
  portraitFrameTicks: { idle: 13, attack: 7, hurt: 8, win: 10, lose: 12 },
  portraitHoldTicks: 12,
  portraitDepth: 7,
  // The meter choice's panel and the Bomb target's outline.
  choiceDepth: 60,
  choicePanelColor: 0x14121f,
  choicePanelAlpha: 0.85,
  bombOutline: { width: 2, color: 0xffffff, alpha: 0.9 },
  // Screen shake (SA-15), on the player's board's events only, in game pixels. A drop shakes
  // drop + gunk / dropPer (at most dropMax), a Bomb bomb, a chain step k from chainFrom shakes
  // k + chainAdd, topping out over. A shake never goes past max and fades to still over ticks. The
  // pattern is a fixed cycle of directions (one per tick), scaled by the strength.
  shake: {
    ticks: 18,
    max: 8,
    strengths: { drop: 2, dropPer: 4, dropMax: 6, bomb: 5, chainFrom: 3, chainAdd: 1, over: 8 },
    pattern: [
      [1, 0],
      [-1, 0.5],
      [0.5, -1],
      [-0.5, 1],
      [1, 0.5],
      [-1, -0.5],
    ],
  },
  // The chain readout punches in on each step (SA-15): from scale down to 1 over ticks.
  chainPunch: { scale: 1.5, ticks: 8 },
  // Score popups (SA-15) over the player's board: each chain step's points rise `rise` pixels over
  // `ticks` and fade over the last fadeTicks. At most max show; the oldest gives way. Text size is the
  // last tier the points reach.
  popups: {
    ticks: 45,
    fadeTicks: 15,
    rise: 16,
    max: 4,
    tiers: [
      { points: 0, size: 16 },
      { points: 500, size: 24 },
      { points: 2000, size: 32 },
    ],
    depth: 10,
  },
  // The rival's inspiration tell (SA-15): the callout over its board shows for calloutTicks, punching in
  // from punch.scale over punch.ticks, at the first of sizes that fits the board's width, this far down
  // the visible rows. The rival label is tinted its paint color and pulses while the bout lasts.
  inspire: {
    calloutTicks: 75,
    punch: { scale: 1.5, ticks: 8 },
    sizes: [16, 8],
    rowFraction: 0.25,
    pulse: { ticks: 30, minAlpha: 0.55 },
    depth: 60,
  },
};
