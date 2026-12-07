# markdown-preview Specification

## Purpose
TBD - created by archiving change add-syson-parity. Update Purpose after archive.

## Requirements

### Requirement: Linked diagrams in the Markdown preview
The Markdown preview SHALL draw a diagram linked as `[text](path.sysmld)` read-only, using the saved layout or an unsaved auto-layout, resolved against the workspace model. The link SHALL still open the diagram editor. The host SHALL send resolved data and SHALL NOT render.

#### Scenario: Working link
- **WHEN** a Markdown file links a valid `.sysmld` file and the preview opens
- **THEN** the diagram is drawn without palette or editing, and clicking the link opens the editor

#### Scenario: Live update
- **WHEN** the model changes while the preview is open
- **THEN** the drawn diagram updates

### Requirement: Preview errors are inline
A missing file, parse failure or model error SHALL show a short inline message under the link, and the rest of the preview SHALL still render.

#### Scenario: Missing file
- **WHEN** the link points to a file that does not exist
- **THEN** a message appears under the link and other content renders
