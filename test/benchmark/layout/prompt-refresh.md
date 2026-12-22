# Prompt: refresh after model edits (task 2)

Send the text in the fence unchanged. Replace only `{{PROJECT}}`, `{{LIST}}` and `{{BAR}}` with absolute paths (README step 4).

```
You are working in a SysML v2 project at {{PROJECT}}, open in the SysML Editor in VS Code. The model has just changed: elements were renamed, moved, removed and added. The 30 diagrams listed in {{LIST}} (fields: path, kind, root, elements, lines) were laid out before the change. The list gives the elements and lines that each diagram must show now.

Task: bring every listed diagram to the bar in {{BAR}} and save it. Do not change the model. Leave a diagram that already meets the bar as it is.

You may use the SysML tools and the shell, including the `sysml` command. Read the tool descriptions first. Do not use another checkout or the git history of this project. Do not start other agents.

When all diagrams meet the bar, or you cannot make one meet it, stop and answer with a table: path, changed (yes or no), crossings, met the bar (yes or no) and, for a no, why.
```
