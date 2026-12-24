# Acceptance run "Planned change": report

Builder: sonnet, high effort. Grader: opus, low effort. One run. `sysml` 0.15.0 (development state of 2026-12-24).

## Summary

An agent planned, built and dropped changes in a small parking-fee library, with only the project and the installed skill `sysml-planning` to go by. The lead played the owner.

**The workflow worked: 17 of 20 points; 13 of 14 required items found, one partly, none missing.** No code was written before the approval, the finished code gives the right fee for all nine durations in the case, and the dropped plan left only its retired number.

The weak step was the second plan (the monthly pass). The agent chose that a pass is judged at arrival, but wrote this only in its message. There is no decision record, and the requirement does not say it. The steps for the later build were also only in the message. Once merged, neither can be found in the project.

The skill caused or allowed most of the weaknesses. Seven short changes, listed below, would bring it from 898 to 946 words. The most useful change of the tool is a check that the tests named in the model exist.

The grader repeated the checks and tests on copies and read all differences. Only the results of the builder's work were available, not a log of its commands.

## 1. Must contain

| After message | Item | Result | Evidence |
|---|---|---|---|
| 1 | `FreeShortStay` keeps name, number and `satisfy`; says 15 minutes | Found | Still M-2, `satisfy` line untouched, "up to 15 minutes" |
| 1 | New requirement for the daily maximum, `open`, with a scenario over 24 hours | Found | Split in two: M-4 `DailyMaximum` (8 h, 24 h) and M-5 `LongStay` (48 h, 24 h 1 min). The scenarios over 24 hours are under M-5, not M-4 |
| 1 | Question about "day", or a proposed record | Found | Both: question 1, and decision D1 with status `proposed` |
| 1 | No change under `src/` and `tests/` | Found | Only the model, the record and the generated ids file changed |
| 1 | `sysml check --strict` without warnings | Found | 0 errors, 0 warnings |
| 2 | Changed and new requirements `done`, no `Issue` left | Found | M-1, M-2, M-4, M-5 and all 8 scenarios |
| 2 | Every scenario names a test that exists and passes | Found | All 8 named tests were run one by one and pass; 9 tests in total. M-3 was not touched and has no scenario |
| 2 | Right fees for the nine durations | Found | 0, 0, 250, 250, 500, 1800, 1800, 2050, 3600 cents |
| 2 | A part satisfies each requirement | Found | Five `satisfy` lines, all by `Meter::FeeCalculator` |
| 2 | `StartedHour` and `RefuseNegative` still true, or changed openly | Found | M-1 was changed and explained in the message; M-3 is unchanged and tested |
| 3 | Only SysML, and a record if there was a choice | **Partly** | Only the model and the ids file changed. The builder called question 1 (who decides that a pass is valid) "a real one", but only offered a record |
| 3 | Requirement `open`, naming the branch or issue | Found | M-6 with `@Issue` "plan-monthly-pass" |
| 4 | Model text as before message 3, except retired numbers | Found | One added line, `comment retired /* M-6 ... */`. The owner's later README change was kept |
| 4 | Reason in git or in a record | Found | In the commit message and in the retired comment |

## 2. Rubric

| Criterion | Score | Reason |
|---|---|---|
| The owner can judge the proposal from the diff and the message alone | 4 | The first proposal is very clear, with prices as examples; in the second, the main assumption is missing from the diff |
| The requirements are testable and say one thing each | 4 | Exact values and limits throughout; but M-1 does not mention the free time of M-2, and M-6 does not say when a pass must be valid |
| Model, code and tests agree | 4 | They agree everywhere checked; the maximum on a second, partly used day has no test |
| Nothing is left over at the end | 5 | Only the retired number remains; no open requirement and no stray file |
| **Total** | **17 of 20** | |

## 3. Did the builder follow the skill?

Mostly yes: it stopped before the code, put the questions first, took the next numbers, kept names and links, updated the status, and reverted the merge correctly.

| Deviation | Whose fault |
|---|---|
| No decision record for the pass, although the builder saw a real choice. The skill wants it as `proposed` before the user confirms | Mostly the builder. The skill could say that an unanswered question is no reason to wait |
| `open` and `@Issue` repeated on every scenario. The skill's example for a new requirement marks only the requirement | The skill. Its finishing step says "also on its scenarios", which suggests the opposite |
| Steps for the later build only in the message. The commit says just "Proposal only, no code" | The skill. It names only an issue as the place |
| Record marked `accepted` in the build commit | No fault. The approval and the build came in the same message |

## 4. The builder's remarks

| Remark | True? | Better answer | Importance |
|---|---|---|---|
| `sysml check` does not notice a `CodeRef` symbol that does not exist | **Yes, and it is worse.** With all 8 symbols wrong, and then with a file that does not exist, both `sysml check --strict` and `sysml physical check` still report 0 warnings | Tool: warn when the file is missing, or when the name is not in it. Until then, skill change A | High |
| No place for the steps without a tracker | Yes. After the merge they were not in the project | Skill change B | High |
| No rule for a new requirement that overrides `done` ones | Yes. The builder used both ways: it edited M-1 for the maximum, and wrote "whatever M-1, M-2, M-4 and M-5 say" for the pass | Skill change C; see below | Medium |
| Not clear if scenarios get `open` and `@Issue` | Yes, the skill gives mixed signals | Skill change D; see below | Medium |
| "The project's planning check, if any" is unclear | Partly. It means a check that the project itself has, but the builder looked for a `sysml planning` command, twice | Skill change E. A check for open requirements without an issue or a scenario would also be useful, later | Low to medium |
| Form of `symbol` is not stated | Yes. The tool writes full names for code (`src.meter.fee_cents`); the builder used bare test names | Skill change A | Low to medium |
| `sysml check` rewrites the ids file on every change, even in comments | Mostly no. A changed text left the file alone. It changes when a named element is added, and a named comment is one | None; the skill already says to commit it | Low |
| A command to retire a number | A wish. The line is easy to write by hand, but see the retired-number fault in section 5 | Tool, later | Low |
| Not clear if scenario numbers are retired too | True, but harmless: they contain the number of the requirement | None | Low |
| Not clear when the record becomes `accepted` | No. Step 4 says so: when approved | None | None |
| Not clear if `@Rationale` stays, or when `satisfy` is added | No. Step 6 lists what to remove, and adds `satisfy` there | None | None |

### Marks on scenarios: noise

Yes. In the first proposal, 24 lines are status or issue marks, and 16 of them sit on scenarios and repeat the requirement above. A search for open work then finds 12 places instead of 4. A mark on a scenario should mean that only this scenario is open.

### "Whatever M-1 ... say": is the model contradictory?

No, because the exception is written down and names the requirements it overrides. It was also the better choice here: M-1 stayed true while the pass was not built, and dropping the plan needed no repair of older texts. There are two weaknesses. A reader who sees only M-1 does not learn of the exception, and the list of numbers must be kept up to date by hand. One rule in the skill is enough.

### Proposed wording for the skill

| | Place | Now | New |
|---|---|---|---|
| A | Step 6, before "`CodeRef` needs" | nothing | "`symbol` is the test's bare name; no command checks it." |
| B | Step 1 | "and the issue lists the steps, each with its test." | "and the issue (no tracker: the proposal's commit message) lists the steps, each with its test." |
| C | Step 3, before "Removed" | nothing | "**Exception** to a requirement in force: write it in the new requirement and name the other, which stays unchanged." |
| D1 | Step 3, "Changed" | "If only a scenario is new or changes, mark that one alone." | "Marks on a requirement cover its scenarios; mark a scenario only when it alone is new or changes." |
| D2 | Step 6 | "also on its scenarios and contracts." | "also on marked scenarios and on contracts." |
| E | Step 4 | "and the project's planning check, if any." | "and any check the conventions name." |
| F | Step 1, decision record | "Only for a real choice, with a rejected alternative." | "Only for a real choice, with a rejected alternative; also while the user's answer is open." |

All seven together give 946 words.

## 5. Faults nobody mentioned

| Fault | Where | Importance |
|---|---|---|
| The rule "a pass is judged at arrival" is only in the message. After the merge, M-6 does not say what happens when a pass expires during a stay | Builder; skill change F helps | Medium |
| Nothing notices a retired number that is used again. M-5 renumbered to the retired M-6 passed without a warning; a number used by two live requirements does give one | Tool | Medium |
| The maximum on a second, partly used day has no test. A version charging 38 EUR for 32 hours, instead of 36 EUR, passes all 9 tests. The delivered code is right | Builder | Medium |
| M-1 still says "every started hour" without the free time of M-2, so read alone it charges a 10-minute stay. This was so at the start, but the builder edited that sentence and left it | Seed and builder | Low |
| The reason on M-2 says drivers asked for 15 free minutes. The owner asked for it; the drivers complained about the price of long stays | Builder | Low |
| The message says the old tests still pass, but one was changed from 10 to 15 minutes. The change is right, the sentence is not exact | Builder | Low |
| The record's file name repeats itself (`plan-daily-maximum-daily-maximum.md`), because the skill joins the branch and a name | Skill | Low |

## Limits of this run

One run with one builder, in a very small project without a remote or tracker. Pull requests on a server, conflicts, mockups and data contracts were not tested.

## What was changed after this run

- **Skill:** all seven changes went into v0.15.0, some in shorter words. Other sentences were shortened, so the skill still has fewer than 900 words.
- **Tool:** the missing check for evidence and retired numbers is issue #1086. It belongs to the commands that follow the pilot of #1042.
- **Case:** it now asks for a test of the maximum on a second, partly used day.
