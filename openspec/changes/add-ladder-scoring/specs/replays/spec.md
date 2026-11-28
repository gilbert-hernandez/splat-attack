## MODIFIED Requirements

### Requirement: Stored replays
Stored replays SHALL be checked in Node and in Chromium against their expected score and hashes. At least one SHALL contain a chain of 3 or more, and at least one SHALL contain a stain match. At least one SHALL be a versus match in which gunk is cracked and cleared and that ends with a win. At least one SHALL fire Rinse and at least one SHALL fire Bomb. Each stored replay SHALL keep the `rulesVersion` its expected values were made with.

#### Scenario: Rules change
- **WHEN** a code change alters a stored replay's result
- **THEN** `npm test` fails, naming the replay and the first checkpoint that differs

#### Scenario: Forgotten rules version
- **WHEN** a stored replay's result changed and its `rulesVersion` equals the current one
- **THEN** the failure says to bump `rulesVersion` before rewriting expected values

#### Scenario: Intended change
- **WHEN** a developer raises `rulesVersion` and runs `npm run replays`
- **THEN** expected values are rewritten from the stored inputs, with the new `rulesVersion`

#### Scenario: Rewrite refused
- **WHEN** a developer runs `npm run replays` after a change that alters a stored result without raising `rulesVersion`
- **THEN** it rewrites nothing, names the changed replays, and exits non-zero

#### Scenario: Meter covered
- **WHEN** the stored replays are checked
- **THEN** their expected results show at least one Rinse and at least one Bomb
