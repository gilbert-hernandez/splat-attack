# Spec Delta

## MODIFIED Requirements

### Requirement: Scene flow coverage
Browser tests SHALL cover the boot to title flow, both modes, pause and resume, quitting, the result screen, window scaling, the version label, the placeholder fallback, the board view, every control, the debug keys, and the loop from a top-out to the result and a new match. The flow from the title to the result and a new match SHALL be covered at 375×667, 390×844, 844×390 and 960×540, and rotation SHALL be covered in menus and mid-match. Every gesture SHALL be covered with touch events sent through the browser, in both orientations. Every match button, multi-touch, mode switching, cancelled touches and the flow by touch alone SHALL be covered the same way. Blocked page gestures, safe-area insets, pausing on blur and on hiding the page, and text sizes SHALL be covered too. The HUD's values and chain readout, Pause hiding the boards, the result's rows and NEXT RIVAL, the mode select bests, and a clean restart over several runs in a row SHALL be covered as well, with NEXT RIVAL and the restart also covered by touch alone. The ladder screen (from mode select and from NEXT RIVAL, by key and by touch, and its marks after a win), the absence of placeholders for delivered art, the match wall per rival, and effects and portrait reactions from match events SHALL be covered too.

#### Scenario: Flow breaks
- **WHEN** a change stops Pause from resuming the match
- **THEN** `npm run e2e` fails

#### Scenario: Control breaks
- **WHEN** a change stops one of the move, drop or rotate keys from acting
- **THEN** `npm run e2e` fails

#### Scenario: Landscape moves
- **WHEN** a change moves an object in a scene at 960×540 in keyboard mode
- **THEN** `npm run e2e` fails

#### Scenario: Gesture breaks
- **WHEN** a change stops a drag, tap or downward drag from acting
- **THEN** `npm run e2e` fails

#### Scenario: Button breaks
- **WHEN** a change stops a match button from acting during a drag
- **THEN** `npm run e2e` fails

#### Scenario: Page zooms again
- **WHEN** a change lets a pinch on the letterbox zoom the page
- **THEN** `npm run e2e` fails

#### Scenario: Background keeps playing
- **WHEN** a change stops a hidden page from pausing the match
- **THEN** `npm run e2e` fails

#### Scenario: Pause shows the boards
- **WHEN** a change leaves a board or the next pairs visible while Pause is open
- **THEN** `npm run e2e` fails

#### Scenario: Restart leaks
- **WHEN** a change leaves a listener, display object or scene behind after a run ends and a new one starts
- **THEN** `npm run e2e` fails

#### Scenario: Art falls back
- **WHEN** a change renames a delivered PNG or its manifest entry so the game uses a placeholder
- **THEN** `npm run e2e` fails

#### Scenario: Ladder screen skipped
- **WHEN** a change makes NEXT RIVAL start the match without the ladder screen
- **THEN** `npm run e2e` fails
