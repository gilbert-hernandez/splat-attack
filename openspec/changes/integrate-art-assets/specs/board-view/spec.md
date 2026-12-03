# Spec Delta

## ADDED Requirements

### Requirement: Animation timing
Blob idle and landing frames SHALL advance at frame times set in configuration, in ticks, and use every frame of their strips. Splat and gunk-break strips SHALL play every frame within the engine's splat time. Changing a frame time SHALL NOT change any match result.

#### Scenario: Idle loop
- **WHEN** a blob rests for one idle frame time times its idle frame count
- **THEN** it has shown each idle frame once, in order

#### Scenario: Landing
- **WHEN** a blob lands
- **THEN** it shows every landing frame, each for the configured landing frame time, then idles

#### Scenario: Splat strip
- **WHEN** a group splats
- **THEN** each blob shows all five splat frames before the splat time ends

### Requirement: Next box art
Each next pair SHALL be drawn inside its next box, with the pair's two blobs placed at configured offsets in the box so they clear the box's top stripe.

#### Scenario: Two next pairs
- **WHEN** a match is running
- **THEN** each next box shows one pair, both blobs fully inside the box's opening
