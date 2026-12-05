## ADDED Requirements

### Requirement: Open budget through the server
A diagram of up to 100 nodes whose model is parsed SHALL open within 500 ms including the server round trip, and the open log SHALL report `server_ms` with the existing phases.

#### Scenario: 100-node diagram
- **WHEN** a diagram with 100 nodes is opened on the Rust core
- **THEN** `diagram.open webview-ready` is within 500 ms of start and `server_ms` is under 80 ms
