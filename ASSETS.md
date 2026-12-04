# Splat Attack: Art Spec

The technical spec for every graphic in the game (SA-19 to SA-25 and SA-30). If a ticket and this file disagree, **this file wins**; tell Gilbert. The style guide (SA-18) sets the look, and may change color names or sizes here.

> The game runs without any art: a missing file becomes a placeholder of the right size. Deliver files in any order.

## Export conventions

- **Originality:** original designs only; please don't use Mean Bean Machine or Puyo Puyo art as a reference.
- **Format:** pixel art, transparent PNG (backgrounds are opaque), exported at 1× with no smoothing and no color profile.
- **Sprite sheets:** one horizontal row of equal frames, with no padding, spacing or margin.
- **Pivot:** frame center. Keep the subject in the same place on every frame.
- **Colors:** each blob color must be recognizable by face and silhouette alone.
- **File names:** exactly as listed, lowercase. A misspelled file is ignored.

## Delivery

1. Export each file with the exact name and size below.
2. Attach the PNGs (and a zip of the sources) to the ticket in Vikunja.
3. Move the ticket to **Review**. Gilbert copies the files into `src/assets/img/` and checks them in the game.

## Asset list

Sizes are per frame (W×H).

### SA-19: Paint blobs

| Ticket | File                          | Size  | Frames | Notes                                                      |
| ------ | ----------------------------- | ----- | ------ | ---------------------------------------------------------- |
| SA-19  | `sa_blob_red_idle.png`        | 32×32 | 4      | Loop; own face and silhouette                              |
| SA-19  | `sa_blob_red_land.png`        | 32×32 | 3      | Squash on landing                                          |
| SA-19  | `sa_blob_red_splat.png`       | 32×32 | 5      | Pops into paint                                            |
| SA-19  | `sa_blob_red_bridge_h.png`    | 16×16 | 1      | Link to the blob on the right; centered on the shared edge |
| SA-19  | `sa_blob_red_bridge_v.png`    | 16×16 | 1      | Link to the blob below; centered on the shared edge        |
| SA-19  | `sa_blob_yellow_idle.png`     | 32×32 | 4      | Loop; own face and silhouette                              |
| SA-19  | `sa_blob_yellow_land.png`     | 32×32 | 3      | Squash on landing                                          |
| SA-19  | `sa_blob_yellow_splat.png`    | 32×32 | 5      | Pops into paint                                            |
| SA-19  | `sa_blob_yellow_bridge_h.png` | 16×16 | 1      | Link to the blob on the right; centered on the shared edge |
| SA-19  | `sa_blob_yellow_bridge_v.png` | 16×16 | 1      | Link to the blob below; centered on the shared edge        |
| SA-19  | `sa_blob_green_idle.png`      | 32×32 | 4      | Loop; own face and silhouette                              |
| SA-19  | `sa_blob_green_land.png`      | 32×32 | 3      | Squash on landing                                          |
| SA-19  | `sa_blob_green_splat.png`     | 32×32 | 5      | Pops into paint                                            |
| SA-19  | `sa_blob_green_bridge_h.png`  | 16×16 | 1      | Link to the blob on the right; centered on the shared edge |
| SA-19  | `sa_blob_green_bridge_v.png`  | 16×16 | 1      | Link to the blob below; centered on the shared edge        |
| SA-19  | `sa_blob_blue_idle.png`       | 32×32 | 4      | Loop; own face and silhouette                              |
| SA-19  | `sa_blob_blue_land.png`       | 32×32 | 3      | Squash on landing                                          |
| SA-19  | `sa_blob_blue_splat.png`      | 32×32 | 5      | Pops into paint                                            |
| SA-19  | `sa_blob_blue_bridge_h.png`   | 16×16 | 1      | Link to the blob on the right; centered on the shared edge |
| SA-19  | `sa_blob_blue_bridge_v.png`   | 16×16 | 1      | Link to the blob below; centered on the shared edge        |
| SA-19  | `sa_blob_purple_idle.png`     | 32×32 | 4      | Loop; own face and silhouette                              |
| SA-19  | `sa_blob_purple_land.png`     | 32×32 | 3      | Squash on landing                                          |
| SA-19  | `sa_blob_purple_splat.png`    | 32×32 | 5      | Pops into paint                                            |
| SA-19  | `sa_blob_purple_bridge_h.png` | 16×16 | 1      | Link to the blob on the right; centered on the shared edge |
| SA-19  | `sa_blob_purple_bridge_v.png` | 16×16 | 1      | Link to the blob below; centered on the shared edge        |

### SA-20: Gunk and wall stains

| Ticket | File                  | Size  | Frames | Notes                                                                       |
| ------ | --------------------- | ----- | ------ | --------------------------------------------------------------------------- |
| SA-20  | `sa_gunk_whole.png`   | 32×32 | 1      | Dried paint; clearly not a blob, also without hue; fills the whole cell     |
| SA-20  | `sa_gunk_cracked.png` | 32×32 | 1      | One hit from breaking; must differ from whole gunk without hue              |
| SA-20  | `sa_gunk_break.png`   | 32×32 | 5      | Crumbles away while the splat next to it plays                              |
| SA-20  | `sa_stain_red.png`    | 32×32 | 1      | Low contrast, blobs stay readable on top; keep a cue that works without hue |
| SA-20  | `sa_stain_yellow.png` | 32×32 | 1      | Low contrast, blobs stay readable on top; keep a cue that works without hue |
| SA-20  | `sa_stain_green.png`  | 32×32 | 1      | Low contrast, blobs stay readable on top; keep a cue that works without hue |
| SA-20  | `sa_stain_blue.png`   | 32×32 | 1      | Low contrast, blobs stay readable on top; keep a cue that works without hue |
| SA-20  | `sa_stain_purple.png` | 32×32 | 1      | Low contrast, blobs stay readable on top; keep a cue that works without hue |

### SA-21: FX

| Ticket | File               | Size  | Frames | Notes                           |
| ------ | ------------------ | ----- | ------ | ------------------------------- |
| SA-21  | `sa_fx_burst.png`  | 64×64 | 6      | Grayscale; the game tints it    |
| SA-21  | `sa_fx_chain.png`  | 64×64 | 5      | Flash when a chain continues    |
| SA-21  | `sa_fx_attack.png` | 32×32 | 4      | Points right; the game flips it |
| SA-21  | `sa_fx_rinse.png`  | 64×64 | 6      | Water splash                    |
| SA-21  | `sa_fx_bomb.png`   | 96×96 | 6      | Covers 3×3 cells                |

### SA-22: Characters

| Ticket | File                        | Size  | Frames | Notes                          |
| ------ | --------------------------- | ----- | ------ | ------------------------------ |
| SA-22  | `sa_char_player_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_player_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_player_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_player_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_player_lose.png`   | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival1_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_rival1_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival1_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_rival1_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival1_lose.png`   | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival2_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_rival2_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival2_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_rival2_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival2_lose.png`   | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival3_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_rival3_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival3_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_rival3_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival3_lose.png`   | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival4_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_rival4_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival4_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_rival4_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival4_lose.png`   | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival5_idle.png`   | 96×96 | 4      | Loop                           |
| SA-22  | `sa_char_rival5_attack.png` | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival5_hurt.png`   | 96×96 | 2      | Play once, hold the last frame |
| SA-22  | `sa_char_rival5_win.png`    | 96×96 | 3      | Play once, hold the last frame |
| SA-22  | `sa_char_rival5_lose.png`   | 96×96 | 3      | Play once, hold the last frame |

### SA-23: Backgrounds and board frames

| Ticket | File                        | Size    | Frames | Notes                                       |
| ------ | --------------------------- | ------- | ------ | ------------------------------------------- |
| SA-23  | `sa_bg_wall1.png`           | 960×540 | 1      | Opaque; calm enough not to fight the boards |
| SA-23  | `sa_bg_wall2.png`           | 960×540 | 1      | Opaque; calm enough not to fight the boards |
| SA-23  | `sa_bg_wall3.png`           | 960×540 | 1      | Opaque; calm enough not to fight the boards |
| SA-23  | `sa_bg_wall4.png`           | 960×540 | 1      | Opaque; calm enough not to fight the boards |
| SA-23  | `sa_bg_wall5.png`           | 960×540 | 1      | Opaque; calm enough not to fight the boards |
| SA-23  | `sa_board_frame_player.png` | 240×400 | 1      | Transparent 224×384 opening, 8 px border    |
| SA-23  | `sa_board_frame_rival.png`  | 240×400 | 1      | Transparent 224×384 opening, 8 px border    |

### SA-24: UI kit

| Ticket | File                    | Size    | Frames | Notes                                              |
| ------ | ----------------------- | ------- | ------ | -------------------------------------------------- |
| SA-24  | `sa_ui_meter_frame.png` | 200×16  | 1      | Paint meter                                        |
| SA-24  | `sa_ui_meter_fill.png`  | 196×12  | 1      | Sits 2 px inside the frame; stretched horizontally |
| SA-24  | `sa_ui_score_panel.png` | 200×64  | 1      | Holds the main number on screen                    |
| SA-24  | `sa_ui_next_box.png`    | 64×96   | 1      | Next pair                                          |
| SA-24  | `sa_ui_gunk_small.png`  | 24×24   | 1      | Pending gunk: one                                  |
| SA-24  | `sa_ui_gunk_medium.png` | 24×24   | 1      | Pending gunk: a row (7)                            |
| SA-24  | `sa_ui_gunk_large.png`  | 24×24   | 1      | Pending gunk: a full drop (28)                     |
| SA-24  | `sa_ui_icon_rinse.png`  | 32×32   | 1      | Meter choice                                       |
| SA-24  | `sa_ui_icon_bomb.png`   | 32×32   | 1      | Meter choice                                       |
| SA-24  | `sa_ui_button.png`      | 160×48  | 3      | Normal, hover, pressed (sheet is 480×48)           |
| SA-24  | `sa_ui_ladder.png`      | 400×300 | 1      | 5 rival slots                                      |

### SA-25: Title and result

| Ticket | File                     | Size    | Frames | Notes                          |
| ------ | ------------------------ | ------- | ------ | ------------------------------ |
| SA-25  | `sa_ui_logo.png`         | 480×160 | 1      | "Splat Attack" logo            |
| SA-25  | `sa_ui_title_bg.png`     | 960×540 | 1      | Opaque; leave the center clear |
| SA-25  | `sa_ui_result_panel.png` | 400×300 | 1      | Behind the score breakdown     |

Not loaded by the game (SA-25): a 1200×630 social-preview image and a 640×360 Arcade thumbnail.

### SA-30: Portrait screens

For phones held upright, where the game is 360 wide and 640 to 780 tall. Reuse the designs from SA-23 to SA-25. The touch button and icons are used in both orientations whenever the player uses touch.

| Ticket | File                              | Size    | Frames | Notes                                                          |
| ------ | --------------------------------- | ------- | ------ | -------------------------------------------------------------- |
| SA-30  | `sa_bg_wall1_portrait.png`        | 360×780 | 1      | Opaque; up to 70 px can be cropped from the top and bottom     |
| SA-30  | `sa_bg_wall2_portrait.png`        | 360×780 | 1      | Opaque; up to 70 px can be cropped from the top and bottom     |
| SA-30  | `sa_bg_wall3_portrait.png`        | 360×780 | 1      | Opaque; up to 70 px can be cropped from the top and bottom     |
| SA-30  | `sa_bg_wall4_portrait.png`        | 360×780 | 1      | Opaque; up to 70 px can be cropped from the top and bottom     |
| SA-30  | `sa_bg_wall5_portrait.png`        | 360×780 | 1      | Opaque; up to 70 px can be cropped from the top and bottom     |
| SA-30  | `sa_ui_title_bg_portrait.png`     | 360×780 | 1      | Opaque, same cropping; leave the center clear                  |
| SA-30  | `sa_ui_logo_portrait.png`         | 320×112 | 1      | Logo for narrow screens                                        |
| SA-30  | `sa_ui_result_panel_portrait.png` | 340×400 | 1      | Behind the score breakdown                                     |
| SA-30  | `sa_ui_ladder_portrait.png`       | 340×400 | 1      | 5 rival slots                                                  |
| SA-30  | `sa_ui_touch_button.png`          | 72×72   | 2      | Normal, pressed (sheet is 144×72); an icon sits centered on it |
| SA-30  | `sa_ui_touch_cw.png`              | 48×48   | 1      | Rotate clockwise; reads without text                           |
| SA-30  | `sa_ui_touch_ccw.png`             | 48×48   | 1      | Rotate counterclockwise; reads without text                    |
| SA-30  | `sa_ui_touch_pause.png`           | 48×48   | 1      | Pause; shown alone, without the button                         |
| SA-30  | `sa_ui_touch_meter.png`           | 48×48   | 1      | Meter move (used from SA-9)                                    |

## How the game places the art

Notes from david's deliveries, which the game follows (SA-14):

- **Board frames** are drawn over the board at (boardX − 8, boardY − 8), at the board's scale.
- **Meter:** the fill is drawn _under_ the frame, 2 px in from its top-left, and cropped from the right as the meter empties. Where a meter is shorter than 16 px (the rival's in portrait), only the fill is shown.
- **Next box:** the pair's blobs sit at (16, 14) and (16, 46) inside the box.
- **Ladder map:** five 56×56 transparent windows. Landscape: x = 24 + 74·i, y = 108. Portrait: x = 28, y = 324 − 72·(n − 1), with rival 1 at the bottom. The game cuts each rival's face from frame 0 of its idle strip.
- **Score panel and result panels** are stretched to their layout boxes with nine-slice scaling: corners and edges keep their size, the middle stretches. Keep the stripe within the top 16 px, the corner splat within the bottom-right 48×48, and the middle plain (no row guides or dividers): the game draws its own rows.
- **Portraits** are drawn facing as delivered and never flipped. Kit faces right, the rivals face left.
- **FX:** burst, attack and Bomb are tinted by the game (blob or painter color). The attack glob is flipped for attacks going left.

## Sound effects (SA-16)

Sound effects are original ZzFX presets made with the arcade-sfx MCP (the same engine as the Arcade sound editor, `/sfx`). The source library is `assets-src/sfx/splat-attack.sfx.json`, project **Splat Attack**; import it into `/sfx` to audition or tweak a sound, then export the project again. The export (`assets-src/sfx/export/splat-attack-sfx.zip`) holds one `<slug>.wav` per sound plus `sounds.json`. There is no music for now.

- **Where files go:** `src/assets/sfx/<slug>.wav`. Keep `sounds.json` beside them for reference and leave out `sounds.js`, because the game doesn't use it.
- **Names:** the slug is the audio key in code, so file names must match the table exactly.
- **Whose board:** gameplay sounds play for the player's board only. The rival is heard through `gunk-incoming`, so a versus match doesn't play two boards' worth of sounds.
- **Levels:** frequent sounds (`move`, `rotate`, `land`, `splat`, `gunk-crack`, `ui-hover`) stay quiet and short. The game also throttles them.

| Slug             | Trigger                                                                   | Notes                                       |
| ---------------- | ------------------------------------------------------------------------- | ------------------------------------------- |
| `move`           | the player's pair shifts a column                                         | tiny tick; plays constantly                 |
| `rotate`         | the player's pair rotates (kicks and flips too)                           | short chirp                                 |
| `land`           | the player's pair locks (`lock`)                                          | soft plop                                   |
| `splat`          | a group splats on the player's board (`splat`, every chain step)          | wet squish                                  |
| `chain`          | chain step 2 and up, with `splat`                                         | rising ding; one step higher per chain step |
| `big-chain`      | a player chain of 4 or more ends (`chainEnd`)                             | short fanfare                               |
| `gunk-crack`     | a splat cracks gunk on the player's board (`gunkHit`, nothing cleared)    | crunch                                      |
| `gunk-break`     | a splat clears gunk on the player's board (`gunkHit` with `cleared`)      | crumble                                     |
| `attack-send`    | the player sends gunk (`attack`, `sent` > 0)                              | whoosh                                      |
| `gunk-cancel`    | the player's attack only cancels pending gunk (`cancelled` > 0, `sent` 0) | deflect zap                                 |
| `gunk-incoming`  | the rival sends gunk at the player, or overtime adds to the player's gunk | low warning buzz                            |
| `gunk-drop`      | pending gunk lands on the player's board (`drop`)                         | heavy thud                                  |
| `meter-full`     | the player's paint meter fills (`meter` that reaches full)                | shimmer                                     |
| `rinse`          | the player fires Rinse (`rinse`)                                          | water swoosh                                |
| `bomb`           | the player fires Bomb (`bomb`)                                            | explosion; the loudest sound                |
| `overtime`       | overtime starts in a versus match (first `overtime`)                      | two-tone alarm                              |
| `rival-inspired` | the rival's bout of inspiration starts (SA-15)                            | rising, wobbling swell                      |
| `level-up`       | the player's level goes up                                                | rising arpeggio                             |
| `game-over`      | an Endless run tops out (GAME OVER)                                       | falling tune                                |
| `match-win`      | the player wins a Ladder match (YOU WIN)                                  | fanfare                                     |
| `match-lose`     | the player loses a Ladder match (YOU LOSE)                                | sad slide                                   |
| `match-draw`     | a Ladder match is a draw (DRAW)                                           | neutral chime                               |
| `new-best`       | the result screen shows a new best                                        | sparkle                                     |
| `match-start`    | a match begins (Endless start, or START on the ladder screen)             | "go" beep                                   |
| `pause`          | the match pauses (Esc, pause button, focus lost)                          | soft drop-off                               |
| `ui-hover`       | pointer or keyboard focus moves onto a menu button                        | very quiet tick                             |
| `ui-click`       | a menu button is chosen                                                   | click up                                    |
| `ui-back`        | BACK, quit, or Esc out of a menu                                          | click down                                  |
