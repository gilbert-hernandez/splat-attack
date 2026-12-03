# Spec Delta

## ADDED Requirements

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
