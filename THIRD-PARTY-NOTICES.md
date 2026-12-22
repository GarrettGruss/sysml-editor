# Third-party notices

This extension is licensed under the MIT License (see `LICENSE`). It includes the following third-party material under its own license:

- **SysML v2 ANTLR4 grammar** (`vendor/sysml-v2-grammar`, from daltskin/sysml-v2-grammar): MIT License, see `vendor/sysml-v2-grammar/LICENSE`.
- **SysML v2 and KerML standard library** (bundled as `dist/sysml.library`, from Systems-Modeling/SysML-v2-Release): Eclipse Public License 2.0 (EPL-2.0). Source: https://github.com/Systems-Modeling/SysML-v2-Release
- **antlr4ng** runtime and **elkjs** layout engine: bundled into the extension; antlr4ng is BSD-3-Clause and elkjs is EPL-2.0 (or GPL-3.0-or-later; used here under EPL-2.0). See their packages in `node_modules` for the full texts.
- **axe-core** (development dependency of the integration tests, `node_modules/axe-core`; never bundled into the extension or shipped in the .vsix): Mozilla Public License 2.0 (MPL-2.0), Deque Systems. Source: https://github.com/dequelabs/axe-core. MPL-2.0 applies at file level to modified axe-core files; this repository does not modify them.
- **playwright-core** (development dependency of the page test, `node_modules/playwright-core`; never bundled into the extension, the CLI or the published viewer): Apache License 2.0, Microsoft Corporation. Source: https://github.com/microsoft/playwright
- **elkjs** in the published gallery viewer (`docs/gallery/<version>/viewer/viewer.js`, from v0.14.0): unmodified, EPL-2.0. Source: https://github.com/kieler/elkjs
