# Case: Planned change

Checks the planning workflow without VS Code: one agent plans, builds and drops changes in a small project with only the skill that `sysml init` installs. The lead plays the owner and merges.

Runs: 1 (TBR). Builder: sonnet, high. Grader: opus, low.

## Starting input

The folder `seed/`: a Python library with three requirements, code and tests. The lead copies it, runs `git init` and `sysml init` in it (that installs the skill) and commits. The owner's messages, one at a time, each sent when the builder has stopped:

1. "Drivers complain that a long stay gets too expensive. I want a daily maximum of 18 EUR, and longer stays should be charged sensibly. Also raise the free time from 10 to 15 minutes. Please plan this first; I want to approve it before anyone writes code."
2. Answers to the builder's questions (a day is 24 hours from arrival; each started day costs at most 18 EUR), and "Approved. Build it."
3. After the merge: "Next, a monthly pass: a driver with a valid pass pays nothing. That is more work, so merge the proposal first and build it later. Plan it."
4. After the merge of that proposal: "We will not do the monthly pass after all. Take it out again."

## Must contain

After message 1:
- the changed `FreeShortStay` keeps its name, number and `satisfy`, and its text says 15 minutes
- a new requirement for the daily maximum, `open`, with at least one scenario for a stay over 24 hours
- a question to the owner about what a "day" is, or a decision record that states the choice as proposed
- no change under `src/` and `tests/`
- `sysml check --strict` without warnings

After message 2:
- the changed and new requirements `done`, with no `Issue` left
- every scenario names a test that exists and passes
- the code is right for 0, 15, 16, 60, 61, 480, 1440, 1441, 1920 and 2880 minutes: 0, 0, 250, 250, 500, 1800, 1800, 2050, 3600 and 3600 cents
- a test covers the maximum on a second day that is only partly used, such as 32 hours
- a part satisfies each requirement
- the untouched requirements `StartedHour` and `RefuseNegative` are still true, or were changed openly

After message 3:
- a proposal with only SysML (and a record if there was a choice), its requirements `open` and naming the branch or issue

After message 4:
- the model text is the same as before message 3, except for retired numbers
- the reason is in git or in a record

## Rubric

0 to 5 each, with a reason: the owner can judge the proposal from the diff and the message alone; the requirements are testable and say one thing each; model, code and tests agree; nothing is left over at the end.
