// Menu and scene-flow tunables.
export const FLOW = {
  // Silkscreen (SIL OFL, src/assets/fonts/), loaded by Preload; monospace if it fails to load.
  font: 'Silkscreen',
  fontFamily: 'Silkscreen, monospace',
  // Text drawn straight over the art (title hint, HUD readouts, rival label) is outlined to read on it.
  textStroke: { stroke: '#0e0e14', strokeThickness: 3 },
  textColor: '#ffffff',
  mutedColor: '#9ca3af',
  newBestColor: '#fde047',
  buttonTints: { normal: 0x4c4670, hover: 0x7d6fc4, pressed: 0x342f52 },
  panelTint: 0x3a3558,
  // Esc is ignored this long after Pause opens, so one press can't open and close it.
  pauseInputDelayMs: 150,
  // Pause covers the whole match.
  pauseBackdrop: 0x14121f,
  pauseBackdropAlpha: 1,
  // The final board stays this many ticks before the result.
  gameOverTicks: 90,
  // Result keys and touches are ignored this long, so input mashed at the end doesn't skip it.
  resultInputDelayMs: 500,
  // The ladder screen before each Ladder match: its words, and how long it ignores keys and touches
  // still coming from the screen before. Beaten rivals are dimmed and checked; the next is outlined.
  ladder: {
    heading: 'LADDER',
    info: 'LAP {lap} · NEXT: {name} · {style}',
    start: 'START',
    back: 'BACK',
    beatenShade: { color: 0x0e0e14, alpha: 0.6 },
    check: { color: 0x2ee86e, width: 4 },
    outline: { color: 0xf2f224, width: 3 },
  },
  ladderInputDelayMs: 400,
  // The title's controls, for the input mode.
  // Silkscreen has no arrow glyphs, so arrows are spelled out or drawn as < and >.
  hints: {
    keyboard: 'A/D or Left/Right move · S or Down drop · Q/E or Z/X rotate · Space meter · Esc pause',
    touch: 'Drag to move · Tap to rotate · Drag down to drop · Buttons rotate, fire the meter and pause',
  },
  modes: { ladder: 'LADDER', endless: 'ENDLESS' },
  // Under each mode on mode select.
  modeBest: { best: 'BEST {score}', none: 'NO BEST YET' },
  // Names the Ladder rival and its lap during the match and on the result; the short form fits portrait.
  rivalLabel: { long: 'L{lap} · {name} · {style}', short: 'L{lap} {name}' },
  // Shown over the player's board when a match ends: Endless always tops out, Ladder by outcome.
  endMessages: { over: 'GAME\nOVER', win: 'YOU\nWIN', loss: 'YOU\nLOSE', draw: 'DRAW' },
  // The Ladder result's heading by outcome.
  outcomes: { win: 'WIN', loss: 'LOSS', draw: 'DRAW' },
  // The match HUD's words, and how long the chain readout stays after a chain ends.
  hud: { match: 'MATCH', level: 'LEVEL', best: 'BEST', noBest: '–', chain: 'CHAIN ×{n}' },
  chainHoldTicks: 60,
  // The chain readout's look by step (SA-15): from step `from`, its box's size plus `grow`, in `color`.
  chainSteps: [
    { from: 2, grow: 0, color: '#ffffff' },
    { from: 3, grow: 0, color: '#fde047' },
    { from: 4, grow: 8, color: '#fb923c' },
    { from: 5, grow: 8, color: '#f87171' },
  ],
  // Over the rival's board as a bout of inspiration starts (SA-15).
  inspired: 'INSPIRED!',
  // The result screen's words. {label} is the next rival.
  result: {
    runOver: 'RUN OVER',
    gameOver: 'GAME OVER',
    matchTotal: 'MATCH',
    runTotal: 'RUN',
    score: 'SCORE',
    splats: 'SPLATS',
    gunk: 'GUNK',
    speed: 'SPEED BONUS',
    clean: 'CLEAN BONUS',
    runSoFar: 'RUN SO FAR',
    level: 'LEVEL',
    pairs: 'PAIRS',
    longestChain: 'LONGEST CHAIN',
    gunkSent: 'GUNK SENT',
    time: 'TIME',
    rivalsBeaten: 'RIVALS BEATEN',
    reached: 'REACHED',
    // The lap and the rival's name: L2 BO.
    reachedValue: 'L{lap} {name}',
    best: 'BEST',
    newBest: 'NEW BEST',
    noBest: '–',
    next: 'NEXT: {label}',
    newLap: 'NEW LAP! {label}',
    nextRival: 'NEXT RIVAL',
    playAgain: 'PLAY AGAIN',
    title: 'TITLE',
  },
  // Match buttons: the symbol shown while an icon's art is missing, and tints for the placeholder button.
  touchSymbols: { cw: '↻', ccw: '↺', pause: 'II', meter: '★', rinse: 'R', bomb: 'B' },
  touchTints: { normal: 0x4c4670, pressed: 0x7d6fc4 },
  // An icon without a button behind it dims while pressed.
  pressedAlpha: 0.6,
  // The meter choice's panel: left and right options by input mode.
  choiceLabels: { keyboard: ['< RINSE', 'BOMB >'], touch: ['RINSE', 'BOMB'] },
  // A button's icon while it can't act: the meter button with the meter not full, Rinse with no gunk.
  dimAlpha: 0.35,
};
