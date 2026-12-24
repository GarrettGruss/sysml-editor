# Is a SysML model useful to AI agents? Plan of the experiment

Status: **draft**. The rules and limits below become fixed with the commit that says so, before the first scored run. Values marked TBR are best estimates that the maintainer still has to confirm.

## Question

Agents that plan and record their work in a SysML model with this tool: do they build better software than agents that use Markdown documents, or no documents at all?

The answer may be no. The result is published either way, with all runs, including failed ones.

## Three versions of every project

| Version | What the agent gets besides the brief |
|---|---|
| **A: brief only** | Nothing |
| **B: Markdown** | A skill that asks for requirements, a design and a task list in Markdown, kept up to date with the code |
| **C: SysML** | The `sysml` CLI and the skills `sysml-modeling` and `sysml-planning` |

B is the version that matters. C better than A would only show that planning helps.

Equal for all three: model, effort, brief, source material, machine, limits and number of runs (three each). The Markdown skill is written with the same care as ours. An agent that did not write it reviews it for fairness before the first scored run.

## Five projects

| Project | Who decides whether it works | Weak point |
|---|---|---|
| **1. Migration** of `ttx`, the font converter of `fonttools`, from Python to Rust (**pilot**) | 169 published tests from Vals and the original program | The original is well known, so the model may know it from training. This affects all versions equally |
| **2. MQTT 5 broker** | Conformance suite of `LabOverWire/mqtt-lib`: 183 tests, runs against any broker, Apache 2.0 or MIT | The tests are public, so runs must be offline |
| **3. Electric city car** (design, not software) | FASTSim (Apache 2.0): range, energy use and acceleration | It does not judge price or weight; those limits need rules of our own |
| **4. Lung ventilator controller** (simulation only) | Case study of the ABZ 2024 conference: 490 numbered requirements | Its scenario document is one page and covers only starting up, so most hidden tests are ours. No licence stated |
| **5. Factory and defence game** in the browser | Hidden replays, a bot that must win every level, a speed limit | All tests are ours |

Projects 1 to 3 are judged by others and count most when reading the result. For 4 and 5, the tests are written before the first run by an agent that sees neither versions nor results.

## Steps in each project

1. **Understand** (project 1 only): one agent describes the old program, as Markdown (B) or as a model (C). A fresh agent that sees only this description answers 20 questions. Every answer can be checked by running the original. Version A has no description and skips this step.
2. **Build** from the brief, and in B and C from the documents.
3. **Change:** three changes, one after the other, each by a fresh agent that knows only the project folder.
4. **Explain:** a fresh agent answers 10 questions such as "Which test proves this requirement?" and "What breaks if this function changes?".

In project 1, the three changes are real ones: `fonttools` has 269 later commits in the affected code. We pick three whose effect shows in the output, describe the wanted behaviour without showing the code, and get the expected results from the newer original.

## What counts as useful

**Main measure:** hidden tests passed after the third change. The tests cover the original behaviour and the changes.

**C wins a project** if all three hold:

1. **Better by enough:** the median of C is at least 10 percentage points above that of B (TBR). If B already passes more than 80 %, C must instead have at most half as many failed tests.
2. **Not by luck:** every run of C is better than every run of B. If there were no difference, this would happen in 1 of 20 cases.
3. **Not too expensive:** C uses at most 25 % more tokens than B over all steps (TBR).

**Overall:** the tool counts as useful if C wins at least four of the five projects. Otherwise the hypothesis has failed.

Also reported, but not decisive: answers in steps 1 and 4, tests that a change broke, tokens, time, and what C did worse.

Three runs per version show only a large effect. A small one would stay invisible, and the report has to say so.

## Keeping it fair

- **No answers within reach:** runs work offline in a sandbox, in a folder outside this repository. Tests, expected results and other runs are not readable. No web tools, no memory, no `CLAUDE.md` of this repository.
- **Same Rust packages** for everyone, downloaded beforehand.
- **Automatic grading:** a script runs the tests. Where a person or agent must judge an answer, it does not see which version it came from.
- **No wrapping:** a migration that calls the original or stores its output scores 0.
- **Fixed tool:** one build of the tool for all runs of a project. Improvements found on the way are filed and wait.
- **Every run counts.** Only a run that stops for a reason outside the agent, such as a crash of the machine, is repeated, and the report lists it.

## Pilot: `fonttools`, Python to Rust

**Checked on this machine:**

- The original runs, and the tests are complete. Only Vals' comparison script is not published. Ours does the same: run both programs with the same arguments and compare the output.
- One SysML project can hold the old and the new code. The 54,080 lines in question are read in under a second.
- **Gap:** the extracted model has functions and methods, but no classes, inheritance or fields (#1091). We close it before the scored runs, because most existing programs have classes.
- Only 9 of the 169 tests build a font from XML. We add tests of our own for that direction, with results from the original.

**Two stages:**

| | Model | Runs | Purpose |
|---|---|---|---|
| **Trial** | Haiku 5.5 | 3 (one per version) | Find faults in the setup. Does not count |
| **Scored** | Sonnet 5.5 | 9 (three per version) | The result |

Setup and tests may be corrected after the trial. The limits for winning may not.

**Cost of the migration step,** from Vals' average per task (version 1.1, 2026-12-22, other tasks and another harness):

| | Pass rate | Cost per run | Time per run | All runs |
|---|---|---|---|---|
| Haiku 5.5 | 52.36 % | $6.20 | 1 h 26 min | about $19, 4 h |
| Sonnet 5.5 | 86.88 % | $43.88 | 4 h 07 min | about $395, 37 h |

The times are for runs one after another. Describing, changing and answering questions come on top; the trial shows how much. On a subscription, the runs use up its limits instead of dollars: about 353 million tokens per Sonnet run, by the same source.

**After the pilot** we decide whether the other four projects are worth their cost, and whether three runs are enough.

## Before the first scored run

- [ ] The maintainer confirms the values marked TBR
- [ ] Sandbox works: a test run cannot read the tests or reach the internet
- [ ] #1091 is in the build that is used
- [ ] Markdown skill written and reviewed for fairness
- [ ] Questions, changes and our own tests written; the original passes all of them
- [ ] Trial done, setup corrected
- [ ] This file set to **fixed**, with the commit of the tool and the versions of the models

Before publishing anything built on Vals' samples, we ask Vals: they carry no licence. Until then a script downloads them, and this repository holds no copy.

## Sources

- Vals, Code Migration v1.1: https://www.vals.ai/benchmarks/code-migration-v1-1; public samples of v1: https://github.com/vals-ai/code-migration-public (`017a763f`)
- fonttools (MIT): https://github.com/fonttools/fonttools (`1419daa6`)
- MQTT conformance suite: https://github.com/LabOverWire/mqtt-lib
- FASTSim: https://github.com/NatLabRockies/fastsim
- Ventilator case study: https://github.com/foselab/abz2024_casestudy_MLV (version 1.5)
