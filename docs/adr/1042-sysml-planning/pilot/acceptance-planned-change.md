# Acceptance run "planned change" (v0.15.0)

- **Change:** none in this repository. A fresh agent worked in a small Python project with only the skill that `sysml init` installs. Case: `test/acceptance/cases/planned-change/`; report: `docs/gallery/0.15.0/planned-change/report.md`.
- **Way:** one change planned, approved and built in one pull request; one proposal merged first, then dropped with `git revert -m 1`. After the drop the model was as before, plus the retired number.
- **Result:** 17 of 20 points; 13 of 14 items found, 1 partly.
- **By hand:** next numbers, the `retired` comment, the text of the pull request.
- **Guessed:** marks on scenarios, where the steps go without a tracker, how a new requirement overrides one in force, the form of `symbol`. The skill now says all four.
- **What no check found:** evidence that names a missing test or file, a retired number used again (#1086).
- **For step 8:** a project without `plan.py` has no check for planned work. This is the strongest case for a command so far.
