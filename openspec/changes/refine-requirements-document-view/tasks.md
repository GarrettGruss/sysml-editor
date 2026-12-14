# Tasks

## 1. Host

- [x] 1.1 Add the `addRequirementMember` intent (D168): `src/requirements/protocol.ts`, `intent-guard.ts`, `controller.ts`; allow `subject` in a requirement in `src/model-service/kinds.ts`; verified by a test in `src/requirements/parts.test.ts`

## 2. Document view

- [x] 2.1 Requirement action palette on right-click, context-menu key and Shift+F10, with focus handling (D168, D169); remove the per-requirement buttons and add handles in `src/webview/requirements/main.ts`
- [x] 2.2 Hide and show children as view state (D170)
- [x] 2.3 Tree lines, 16 px per level, 6 px gaps, description under the ID (D171) in `requirements.css`
- [x] 2.4 Status tint with a 3 px left border over the whole block, no status label, legend panel (D172)

## 3. Tests

- [x] 3.1 Unit tests for the pure helpers (menu items and enablement, tree-line gutters, status class) in `src/webview/requirements/`
- [x] 3.2 Update the integration tests that clicked the removed buttons (`test/integration/requirement-parts.ts`, `requirements-authoring.ts`) to use the palette
