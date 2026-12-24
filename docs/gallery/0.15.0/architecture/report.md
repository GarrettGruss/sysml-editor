# v0.15.0 acceptance: the architecture model kept in step with the code

**The model was not built again from nothing for this version.** For v0.14.0, agents built the model in `architecture/` from an empty folder, and it was graded then. For v0.15.0 the same model was changed along with the code, pull request by pull request, and its diagrams were laid out again. This report asks whether it still describes the code truly and completely.

- **A first grading found that the user flows were out of date (3.5 of 5).** Since v0.14.0 only one sentence in all flows had changed. The flow for Auto Layout did not show the new handling of lines, and planning in the model, a large part of this version, had no flow at all. The mechanical checks did not report this: they compare names, not meaning.
- **Then the model was corrected.** All flows were compared with the code, flows for planning, project setup, CI and linked files were added, the planning script got a part of its own, and the 11 faults of the first grading were worked off.
- **Result now: the model is true and nearly complete.** All 11 faults are fixed. In a new sample of 10 flows, 9 agree with the code and 1 is imprecise. All mechanical checks pass. The six small faults that the second grading found were corrected afterwards (see "Corrected after the last grading"); the scores are those of the grading, before that.

**Start here:** the diagram *What the SysML Editor is* (`context/c0-what-it-is`). Everything else is reached from it with Open Inside.

## Result

| Metric | v0.14.0 | v0.15.0, first grading | v0.15.0 |
|---|---:|---:|---:|
| Completeness | 5 | 4 | 4.5 |
| Decomposition | 4.5 | 4.5 | 4.5 |
| Interface consistency | 4.5 | 4.5 | 4.5 |
| Functions and their place in the code | 4.5 | 4.5 | 4.5 |
| User flows, truth | 4.5 | 3.5 | 4.5 |
| State machines | 5 | – | 4.5 |
| Requirements completeness | 5 | 4.5 | 4.5 |
| Requirements satisfaction | 5 | 4.5 | 4.5 |
| Diagram readability | 4 | 4 | 4 |
| Diagram navigation | 4.5 | 4 | 4.5 |
| Clear to a newcomer | 4.5 | 3.5 | 4.5 |

Why these scores:

- **Completeness:** every feature of v0.15.0 that was looked for is there. The comments in the model still name a few older features without a requirement, such as the installer.
- **Decomposition:** every file in scope belongs to exactly one part. The crate `sysml-planning` is still inside the part that installs skills, now with a description that says so.
- **Interface consistency:** no code dependency without an interface, no missing port, and all lists equal the code. This was checked by script only.
- **Functions:** none of the 25 sampled was wrong, and the four faults found are fixed. The other descriptions were not read again.
- **User flows:** 9 of 10 new samples are right, 1 is imprecise.
- **State machines:** all three were compared with the code. One transition of the language server is not true in every case, and a few rare cases were missing (corrected afterwards).
- **Requirements completeness:** the texts equal the specification. One planning requirement (PLN-09) was called "implemented" too early (corrected afterwards).
- **Requirements satisfaction:** 12 of 12 sampled links were right. One planning requirement (PLN-07) named only a part of what fulfils it (corrected afterwards).
- **Readability:** no diagram is too large, but 43 are wider than 1600 px, and many texts are cut off in the boxes.
- **Navigation:** every diagram can be reached, and planning is now on the maps.
- **Newcomer:** the three questions are answered in 2 to 3 steps.

The grader of v0.15.0 is one Opus agent, the same in both rounds, and not the one of v0.14.0. A difference of half a point is within what two graders may disagree on.

## Counts

| | v0.14.0 | v0.15.0, first grading | v0.15.0 |
|---|---:|---:|---:|
| Subsystems / components (leaf parts that own code) | 11 / 110 | 11 / 110 | 11 / 111 |
| Functions, each with its place in the code | 666 | 684 | 687 |
| User flows (action flow with lanes) | 58 | 58 | 63 |
| Steps in them | 654 | 654 | 704 |
| Requirements (with the 23 constraints of CLAUDE.md) / acceptance criteria | 515 / 831 | 553 / 940 | 553 / 940 |
| `satisfy` links (of these, derived sums per subsystem) | 979 (70) | 1032 (69) | 1048 (70) |
| Inventory entries (CLI, agent tools, VS Code, LSP, page messages, formats) | 475 | 483 | 483 |
| Allocations to code | 1514 | 1547 | 1574 |

The v0.14.0 column is that version's graded report.

## Diagrams

| All diagrams together | v0.14.0 | v0.15.0 |
|---|---:|---:|
| Diagrams | 281 | 302 |
| Turns of lines | 2642 | 1994 |
| Crossings | 221 | 218 |
| Most crossings in one diagram | 10 | 10 |
| Lines through boxes | 0 | 0 |
| Labels on a line | 13 | 9 |
| Largest diagram (elements) | 18 | 18 |
| Diagrams with more than 20 elements | 0 | 0 |

There are 21 more diagrams and yet 25 % fewer turns: 6.6 for each diagram, down from 9.4. 206 of the 302 diagrams have no crossing. 43 are wider than 1600 px, 40 of them flows, because each person or part has a lane of its own.

Sixteen pictures were looked at, eight in each grading. The new flows for planning, project setup, CI and linked files are easy to follow. *Arrange automatically* is readable, but a long line runs back through its middle and passes through a label. In *Language server lifecycle* the lines between three states run close together. The *Language server lifecycle* now draws a box *supervising* around five states; closing the window and a changed setting are written once on that box, so the diagram has 16 lines and no crossing (it is tall). The *Diagram document lifecycle* has the bar's 10 crossings, the most of all diagrams, because the correction below added a state and two transitions. The requirement view *Open Inside* is the hardest to follow, with 48 turns.

## Mechanical checks

| Check | v0.14.0 | v0.15.0 |
|---|---|---|
| `sysml check --strict` | 89 files, 0 errors, 0 warnings | 93 files, 0 errors, 0 warnings, 1 hint (layout of the generated `physical/model.sysml`) |
| `sysml physical extract --check` | up to date, 6532 elements | up to date, 6839 elements |
| `sysml physical check` | 0 errors, 0 warnings | 0 errors, 0 warnings |
| `sysml diagrams check` | 281 diagrams, 0 failing | 302 diagrams, 0 failing, after the last corrections too |
| `h_verify.py` (requirement texts equal the specification) | 0 problems | 0 problems: 514 requirements, 901 scenarios; `cli` is left out because it now lives in the model |
| `plan.py check` (rules of planned work, with the released `sysml`) | did not exist | no errors; 56 requirements and scenarios checked, not compared with a base revision |
| `coverage`, `flowcheck`, `needs --ports`, `verify_surfaces`, `alloc --require-place`, `check_views` | not in the report | 0 problems |

## The faults of the first grading

| Fault | Now |
|---|---|
| The Auto Layout flow lacked the steps that take turns out of lines and keep lines drawn by hand | Fixed: `ArrangeAutomaticallyFlow` has both steps, in the order of the code |
| The planning script had no part and no function; its rules pointed to the GitHub workflows | Fixed: part `PlanningScript` with `CheckPlannedWork` and `ListOpenWork`; the rules point to it |
| Planning was on none of the requirement maps | Fixed: on the map *Requirements, DoDAF and physical model* |
| Built planning requirements were marked "proposed" | Fixed: eight are now "implemented"; PLN-14 is still "proposed", rightly, because `CLAUDE.md` and `CONTRIBUTING.md` do not name the new skill yet. PLN-09 went too far at first and is now "implemented with deviation" (see below) |
| `PublishCaseToGalleryFlow` copied before it checked | Fixed: it checks first and copies only a complete case |
| `InitExtensionCommand` did not know `sysml planning init` | Fixed |
| `InstallSkillsCommand` was also allocated to the crate `sysml-planning` | Fixed: only to `skills_cmd.rs`; the description of the part names planning |
| `CheckArchitectureInCi` left out the comparison of the requirement texts | Fixed; the planning check is now a function of its own |
| The notice for several files changed at once was missing | Fixed: step `tellGroup` in `KeepEditsWhenFileChangesOnDiskFlow` |
| `ShowDiagramOutline` spoke of nodes only | Fixed: lines, and the selection in both directions |
| `InterfaceEdges` did not name the part that keeps lines apart | Fixed: linked to `EdgeRouting` |

## Truth, by sample

- **Flows, second round.** The five new flows, and from the 52 that had neither been sampled before nor were new every 10th by name, starting at the 6th. Compared with the code, the planning skill and the decision record.
  - Right: `ProposeChangeFlow`, `FinishOrDropChangeFlow`, `InitExtensionsFlow`, `OpenFileOfRequirementFlow`, `CheckDiagramsAndPlansInCiFlow`, `EditorFollowsAgentTextEditsFlow`, `TagElementForDodafFlow`, `CreateRequirementInDocumentFlow`, `RenameInTextEditorFlow`.
  - Imprecise: `EditByKeyboardAloneFlow` (see below).
- **Flows, first round.** 8 others: 6 were right; the 2 with faults are corrected, as is the Auto Layout flow.
- **State machines.** All three, every transition, read against the code.
- **Functions.** First round: 25, every 26th by name: 23 right, 2 incomplete, 0 wrong. The two are corrected.
- **`satisfy` links.** First round: 12, every 80th: all right.
- **Requirements with a test.** First round: 10, every 52nd: a fitting test was found for 9. For DED-105 ("markers do not slow down opening") there is only a general test of the opening time.

## Is v0.15.0 in the model?

| Feature or fix | In the model? |
|---|---|
| Planning: skill, `sysml planning init`, rules checked in CI, decision records | Yes: requirements, part, functions, commands, two flows for proposing and for finishing or dropping a change |
| Scenarios as verification cases, "no method" in the matrix | Yes |
| Schemas and mockups linked to requirements and opened from them | Yes, with a flow |
| `sysml init` runs the init of each extension | Yes, with a flow |
| Fewer turns; lines drawn by hand stay; Reset Route | Yes, also in the flow |
| Transition, entry, do and exit rows can be selected | Yes |
| `sysml query` with the SysML kind and lines counted from 1 | Yes |
| `.sysml/ids.json` in a new form, with `ids.local.json` | Yes |
| Commands do not write behind an editor that answers late | Yes |
| What was selected last stays selected; a name field keeps its text | Yes |
| A deleted diagram file does not come back; documentation in the right place | Yes |
| The installer stops when a download stands still | Yes |
| Edits made while a diagram file is moved | Not checked |
| Updated npm packages | Nothing due in the model |

## Can a newcomer find the answer?

Starting at the first page and following Open Inside:

| Question | Steps, first grading | Steps now | Result now |
|---|---:|---:|---|
| What does `sysml init` do now? | 3 | 2 | Answered by the flow *Init extensions*: which extensions there are, who plans, who writes, and what a dry run does |
| How is a change to a requirement planned? | about 4, after a wrong turn | 2 | Answered by *Propose change*, and by *Finish or drop change* for what follows |
| What draws a line after Auto Layout, and what keeps one drawn by hand? | 4 | 3 | Answered by the flow *Arrange automatically*. One has to choose between two overviews of diagram authoring first, and the sentence about Reset Route is cut off in the picture |

The first page tells the reader to open the modeler "for what the editor does". That planning, which an agent carries out, is found there too is not obvious.

## Corrected after the last grading

The six small faults that the second grading found are corrected, and the diagrams that show them are drawn again (`sysml check --strict`, `diagrams check`, `plan.py check` and the other checks pass after the corrections).

1. **PLN-09 `ScenariosAreVerificationCases`** was "implemented" although only the 39 scenarios of `cli` are verification cases. It is now "implemented with deviation", with the reason that the scenarios of the other capabilities are generated as plain nested requirements without a method.
2. **A changed setting after "no program found"** (`LanguageServerLifecycle`): the extension has then stopped its start and nothing listens for settings. The transition `settingChanged` now has the guard `programWasFound`.
3. **"From every state"**: the five states of the supervision are now inside one composite state `supervising`, with one transition `closeWindow` (windowClosed to stopped; the inner `closeWhileRunning`, running to stopping, goes first) and one transition `settingChanged` (starts a server without the version check, also from `checkingProgram`). Nine transitions that said the same from each state are gone.
4. **`DiagramDocumentLifecycle`** has a new state `unreadable` (a file that is not a valid diagram: it opens with its problems, a save is refused with the message to open it as text, and it is read again when the file is valid), with the transitions `damagedOpened`, `saveRefused` and `repaired`; and `revertNew`: Revert of a new diagram that has no file puts back the text that New Diagram made and the diagram stays new.
5. **`EditByKeyboardAloneFlow`**: `sayFocus` now comes before `enterMode` (Tab reaches an element and it is announced; a letter then enters the mode).
6. **PLN-07 `ArchitectureDecisionRecords`** is now also satisfied by `AgentGuides`, the skill that says how a decision record is written.

## What is still wrong

Nothing that is known and misleads about a function. What could still be wrong is in the limits below.

## Limits of this grading

- The samples are small: 18 of 63 flows, 25 of 687 functions, 12 of 977 links that are not derived sums, 10 of about 520 implemented requirements. Rare faults can be missed.
- Functions and `satisfy` links were sampled once, before the corrections. Of the corrected texts, those of the 11 faults and of the sampled flows were read against the code.
- The interfaces and the entries of the command and tool lists were compared by script, not by reading.
- The code was read, not run: VS Code was not started, and no test was executed.
- Navigation was followed in the diagram files and by the script that proves reachability, not by clicking.
- The turns and crossings of v0.14.0 come from the pull request that laid out the diagrams again (#1084).
- The grader is an AI agent that had read the code and, in the second round, knew the first answers. The test "as a newcomer" is therefore only an approximation.
