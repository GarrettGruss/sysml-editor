# Tasks

## 1. Picker and click
- [x] 1.1 Pure ordering function for the handle picker per diagram kind, source kind and side; unit tests
- [x] 1.2 Picker UI at the drop point replacing the quick bar for handle drags; one edit, one undo step
- [x] 1.3 Handle click creates the default successor and starts rename

## 2. Keyboard
- [x] 2.1 Alt+Arrow and Alt+Shift+Arrow; picker keyboard navigation and focus return; handles on keyboard selection
- [x] 2.2 Check shortcut clashes in the webview (the extension contributes only Alt+Delete; no webview shortcut uses Alt+Arrow. Alt+Left and Alt+Right are the workbench's navigate back and forward; the handler calls `preventDefault`, confirm during the UI acceptance pass that the workbench does not also navigate)

## 3. Kinds and Sequence
- [x] 3.1 Handles for decision, merge, fork, join, final with the side rules of D153
- [x] 3.2 Sequence View lifeline handles and message creation (D154); time order after drop
- [ ] 3.3 Tests for each gesture and a UI acceptance pass building both mockup diagrams (unit tests and integration tests written; the integration tests and the UI acceptance pass were not run)
