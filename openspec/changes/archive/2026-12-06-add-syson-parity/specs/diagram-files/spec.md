## ADDED Requirements

### Requirement: Stored view state
A diagram file SHALL store hide, fade, pin, expose, frame, banner and node style, written only when the user saves.

#### Scenario: Round trip
- **WHEN** a diagram with a pinned node is saved and reopened
- **THEN** the node is pinned
