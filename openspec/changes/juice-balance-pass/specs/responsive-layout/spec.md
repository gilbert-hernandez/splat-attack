# Spec Delta

## ADDED Requirements

### Requirement: Pixel font sizes
Every text drawn in the Silkscreen font SHALL use a size, in game pixels, that is a multiple of 8, in every scene, layout and orientation, so the pixel font stays crisp. Debug-only text in another font is exempt.

#### Scenario: Layout sizes
- **WHEN** the unit tests read every text size in the layout configuration, for landscape, portrait and touch
- **THEN** every Silkscreen size is a multiple of 8

#### Scenario: Drawn text
- **WHEN** the browser test visits each scene in landscape and portrait
- **THEN** every Silkscreen text object on screen has a font size that is a multiple of 8
