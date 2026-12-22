# Prompt: full build (task 1)

Send the text in the fence unchanged. Replace only `{{PROJECT}}`, `{{LIST}}` and `{{BAR}}` with absolute paths (README step 3).

```
You are working in a SysML v2 project at {{PROJECT}}, open in the SysML Editor in VS Code. The model is complete and must not be changed.

Task: produce the 30 diagrams listed in {{LIST}} (fields: path, kind, root, elements, lines). None of the files at `path` exists. Create each one, show exactly the listed elements and lines, and save it.

A diagram is done when its saved file meets every rule in {{BAR}}. Check each diagram against the bar, and fix it until it meets the bar. Do not split a diagram and do not drop an element or a line.

You may use the SysML tools and the shell, including the `sysml` command. Read the tool descriptions first. Do not use another checkout or the git history of this project. Do not start other agents.

When all diagrams meet the bar, or you cannot make one meet it, stop and answer with a table: path, crossings, met the bar (yes or no) and, for a no, why.
```
