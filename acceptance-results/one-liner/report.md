# Acceptance report: one-liner (emergency dispatch), 2026-11-30

Extension commit: 1815717 (feat/agent-acceptance, PR #136). Builder: Sonnet, low. Grader: Opus, low. Runs: 1 (pipeline shakedown; case asks for 3).
Verdict: pending maintainer review. Scores are information only.

## Layer 1: deterministic
| Check | Result |
|---|---|
| parses | pass |
| unresolved-zero | pass |
| views-17 | pass (suspect: OV-6c and SV-10c were skipped; grader counted the skip notice as content) |
| links-resolve | pass |
| sysml_validate | clean |
| DoDAF plan gaps | none; missing: OV1Graphic |

## Layer 2: coverage (7 found, 1 partly, 1 missing of 9)
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | found | Capabilities::EmergencyCallHandling |
| capability: Dispatch responders | found | Capabilities::ResponderDispatch |
| performer: Caller | found | Operational::Caller |
| performer: Dispatcher | found | Operational::Dispatcher |
| performer: Responder | found | Operational::Responder |
| exchange: incident report caller to dispatcher | partly | callFlow ends at CallTaker; no flow CallTaker to Dispatcher |
| exchange: dispatch order dispatcher to responder | found | OperationalContext::orderFlow |
| system: call handling system | found | Systems::CallSystem |
| requirement: dispatch within stated time | missing | model has no requirements |

## Layer 3: rubric (0-5)
| Criterion | Score | Reason |
|---|---|---|
| Traceability to input | 3 | no requirements or satisfy links |
| Decomposition sanity | 4 | sensible breakdown; functions not owned by systems |
| Cross-view consistency | 3 | exchange chain broken in OV-2; OV-6c/SV-10c empty |

## Editor deficiencies found by the builder
1. Docs and skills name `sysml.addDodafLibrary`; the real id is `sysml.dodaf.addLibrary`. The allowlist refusal doesn't say the id is unknown.
2. No agent tool adds the DoDAF library without UI control.
3. No tool attaches metadata tags, @Vision or @ArchitectureDescription, creates allocate statements, or puts doc on flows; the builder hand-wrote the whole model.
4. Agents can't create message-owning interactions, so OV-6c and SV-10c can't be produced.
5. sysml_dodaf_generate plan reports no gap for views it will skip (OV-6c, SV-10c).
6. Grader: views-17 passes skipped views.
