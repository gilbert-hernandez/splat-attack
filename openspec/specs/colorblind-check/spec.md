# colorblind-check Specification

## Purpose
Checks that players with common color-vision deficiencies can tell the five blobs and their stains apart, by capturing simulated screenshots for review and reporting how far apart the paint colors land.

## Requirements

### Requirement: Simulated screenshots
`npm run colorblind` SHALL capture a running match in the browser, as the player sees it, with a prepared board that shows all five blob colors, their stains and gunk. It SHALL save one screenshot unfiltered and one each under protanopia, deuteranopia, tritanopia and grayscale simulations, in landscape and in portrait, to a folder that is not committed. The simulations SHALL be applied to the screenshots only, never to the game.

#### Scenario: Run
- **WHEN** a developer runs `npm run colorblind`
- **THEN** ten screenshots are saved (five views in each orientation) and their folder is printed

#### Scenario: Game untouched
- **WHEN** the game runs normally after a colorblind run
- **THEN** no filter is applied to it

### Requirement: Paint color report
The command SHALL also print, for each simulation, the smallest color difference between any two of the five paint colors and which two they are, as information. It SHALL NOT fail on these numbers.

#### Scenario: Report printed
- **WHEN** a colorblind run finishes
- **THEN** it prints the closest pair and its difference for each of the four simulations and the unfiltered colors

### Requirement: Judged by eye
The check SHALL pass when Gilbert can tell every blob color and every stain color apart in each simulated screenshot. Faces, shapes and stain shapes count, not only hue. A failure SHALL be recorded on the ticket for an art fix.

#### Scenario: Pass
- **WHEN** Gilbert reviews the ten screenshots and can tell each blob and stain apart in all of them
- **THEN** the colorblind check is recorded as passed on SA-15
