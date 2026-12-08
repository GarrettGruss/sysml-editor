## ADDED Requirements

### Requirement: Crossings in validation
`sysml_validate` and `sysml_read_diagram` SHALL report the line crossings of an open diagram as pairs of lines, and the Problems panel SHALL show one `edge-crossings` warning per diagram, governed by `sysml.diagram.lint.crossings` (`off`, `info`, `warning`; default `warning`) and a minimum count.

#### Scenario: Crossing warning
- **WHEN** an open diagram has three crossings
- **THEN** one warning lists them and `sysml_validate` returns the same pairs

#### Scenario: Closed diagram
- **WHEN** the diagram is not open
- **THEN** the last count is kept and the message says it was measured when last open

### Requirement: Driver gestures send the real sequence
The `dblclick` gesture of `sysml_ui_diagram` SHALL send pointerdown, pointerup and click twice, so it follows the path a user takes.

#### Scenario: Agent double-click
- **WHEN** an agent sends a `dblclick` on a node description
- **THEN** the description editor opens through the same path as a real double-click
