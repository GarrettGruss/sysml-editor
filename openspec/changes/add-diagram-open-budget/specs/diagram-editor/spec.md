## ADDED Requirements

### Requirement: Diagram open time
A diagram of up to 100 nodes whose model is already parsed SHALL open, from the open request to the webview reporting ready, within 500 ms. The debug log SHALL report the time of each phase of the open.

#### Scenario: 20-node diagram with no stored positions
- **WHEN** a diagram of 20 nodes with no stored positions is opened and its model is already parsed
- **THEN** it is laid out and the webview reports ready within 500 ms of the open request

#### Scenario: 100-node diagram
- **WHEN** a diagram of 100 nodes is opened and its model is already parsed
- **THEN** the webview reports ready within 500 ms of the open request

#### Scenario: Debug log breakdown
- **WHEN** a diagram is opened with debug logging on
- **THEN** the log shows the time of each phase (model ready, resolved, layout, webview ready) and `total_ms`, and the phases sum to `total_ms`
