# Prompt: full build (task 1)

Use this text unchanged on every build. Replace only `{{LIST}}` with the path of `diagrams.json` and `{{PROJECT}}` with the architecture project folder.

```
You are working in a SysML v2 project at {{PROJECT}}, open in the SysML Editor in VS Code. The model is complete and must not be changed.

Task: produce the {{N}} diagrams listed in {{LIST}} (fields: path, kind, root, elements). For each entry, the diagram file at `path` has been deleted. Create it, show exactly the listed elements, lay it out, and save it.

A diagram is done when it meets the readability bar in {{BAR}}: all nodes and lines resolved and saved, at most 10 line crossings, no line or label outside the frame, no line through a node it does not end on, no overlaps. Check each diagram against the bar with the tools before you move on, and fix it until it meets the bar. Do not split a diagram or drop an element to meet the bar.

Work through all diagrams. Use the tools you have; read their descriptions first. When all diagrams meet the bar, or you cannot make one meet it, stop and answer with a table: path, crossings, met the bar (yes/no) and, for a no, why.
```

Run it in a fresh agent session with only the SysML tools (MCP) and the shell. The agent gets no other hint about layout.
