# assets Specification

## Purpose
Defines how graphics are declared and loaded by key, and how placeholders replace missing art.

## Requirements

### Requirement: Single asset manifest
Every graphic the game loads SHALL be declared once with its key, file name, type, frame size and frame count, and game code SHALL use only manifest keys.

#### Scenario: Manifest matches the art spec
- **WHEN** the unit tests compare the manifest with ASSETS.md
- **THEN** they fail unless file names, frame sizes and frame counts all agree

#### Scenario: Invalid entries are rejected
- **WHEN** the manifest has a duplicate key, a file name not starting with `sa_`, or a non-positive size
- **THEN** validation fails and names the entry

### Requirement: Placeholder fallback
When a declared file is missing, the game SHALL generate a placeholder of the declared size and frame count under the same key.

#### Scenario: Art not delivered
- **WHEN** the game loads without `sa_blob_red_idle.png`
- **THEN** a 32×32 placeholder with 4 frames is available under its key and development logs one warning listing all placeholder keys

#### Scenario: Art delivered
- **WHEN** the correctly named PNG is added and the game reloads
- **THEN** the real image is used and the key leaves the warning

### Requirement: Distinguishable blob placeholders
Each blob color's placeholder SHALL have a different shape as well as a different color.

#### Scenario: Viewed without color
- **WHEN** the five blob placeholders are viewed in grayscale
- **THEN** they can be told apart by shape

### Requirement: Artist-facing specification
ASSETS.md SHALL list every asset by ticket with file name, size, frames and notes, plus export conventions and delivery steps.

#### Scenario: Artist checks a ticket
- **WHEN** david opens ASSETS.md for an Art ticket from SA-19 to SA-25, or for the portrait files of SA-30
- **THEN** they find the exact files, sizes and frame counts for it

### Requirement: Portrait art
The manifest SHALL declare portrait versions of the five wall backgrounds, the title background, the logo, the result panel and the ladder panel. Scenes SHALL use the version for the current orientation.

#### Scenario: Rotate on the title
- **WHEN** the window rotates to portrait on the title
- **THEN** the portrait logo and background are used, or their fallbacks while the files are missing

### Requirement: Touch art
The manifest and ASSETS.md SHALL declare the touch button (normal and pressed) and the clockwise, counterclockwise, pause and meter icons. While an icon's file is missing, its button SHALL show a readable symbol instead.

#### Scenario: Icons not delivered
- **WHEN** a match is shown in touch mode without the icon files
- **THEN** each button shows a symbol that tells it apart

#### Scenario: Icon delivered
- **WHEN** the correctly named icon is added and the game reloads
- **THEN** the button shows the icon and no symbol

### Requirement: Distinguishable stain placeholders
Each stain color's placeholder SHALL be a dim full-cell tile marked with its color's blob shape, so stains can be told apart without hue and never look like blobs. ASSETS.md SHALL ask the stain art to keep a cue that works without hue.

#### Scenario: Viewed without color
- **WHEN** the five stain placeholders are viewed in grayscale
- **THEN** they can be told apart by their mark

#### Scenario: Next to a blob
- **WHEN** a stain placeholder and a blob placeholder of the same color are shown side by side
- **THEN** the stain is a dim tile and the blob is a bright shape

### Requirement: Delivered art
Every approved art file SHALL be in the game's image folder under its manifest name, so the game loads it instead of a placeholder. A production build SHALL use no placeholder for a delivered file, and in development the placeholder warning SHALL list only keys whose art is still owed. Images not loaded by the game (the social preview and the Arcade thumbnail) SHALL be kept in the repository outside the game's image folder.

#### Scenario: Boot with the art
- **WHEN** the game boots in a browser
- **THEN** no manifest key uses a placeholder, and development logs no placeholder warning

#### Scenario: Promo images
- **WHEN** the production build is made
- **THEN** it doesn't contain the social preview or the Arcade thumbnail

### Requirement: Game font
All game text SHALL use the bundled pixel font chosen with the art, served from the game's own files, not a remote service. The font SHALL be loaded before the title appears. If it fails to load, the game SHALL still start, using a monospace fallback. The font's licence SHALL ship with the source and be named in the art licence file.

#### Scenario: Font ready
- **WHEN** the title appears
- **THEN** its texts are drawn in the bundled font

#### Scenario: Font missing
- **WHEN** the font file can't be loaded
- **THEN** the title still appears, in the fallback font

#### Scenario: Licence
- **WHEN** someone reads `ART-LICENSE.md`
- **THEN** it names the font, its author and its licence, and the licence text is in the repository
