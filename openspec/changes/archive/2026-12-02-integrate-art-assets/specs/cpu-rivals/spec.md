# Spec Delta

## MODIFIED Requirements

### Requirement: Rival label
Each rival SHALL have a character name in configuration: `rival1` Dot, `rival2` Vex, `rival3` Bo, `rival4` Mme Gloss, `rival5` Foreman. During a Ladder match, a label next to the rival's board SHALL show the rival's character name, and its style name where the layout's long form has room, in portrait and landscape and in both input modes. Names SHALL NOT change any profile or behavior.

#### Scenario: Shown
- **WHEN** a Ladder match against `rival4` is running in landscape
- **THEN** the label names Mme Gloss and her style name

#### Scenario: Portrait
- **WHEN** a Ladder match against `rival4` is running in portrait
- **THEN** the label names Mme Gloss and fits its box
