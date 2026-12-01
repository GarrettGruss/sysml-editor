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

---

# Run 1 verdict: rejected by maintainer (fails expectations).

# Run 2 (builder Sonnet, high effort; extension 1815717)

Layer 1: parses, unresolved-zero, links-resolve pass; sysml_validate clean; plan gaps none (missing OV1Graphic).
Per-view content: real in AV-1, AV-2, CV-1, OV-4, OV-5a, SV-4, SV-5a, SV-10c, StdV-1, DIV-2. Weak: CV-2 (no edges), OV-1 (no graphic), OV-2 (near empty, 1 edge), OV-5b (9 of 10 single-node), SV-1/SV-2 (likely identical). OV-6c skipped in Model.md (separate doc exists).

Layer 2: 5 found, 3 partly (Responder split into Police/Fire/EMS with no supertype; incident report via CallTaker), 1 missing (no requirements).

Layer 3: traceability 4, decomposition 3, cross-view consistency 2.

Additional deficiencies: generator's auto-created diagrams near-empty or duplicated (OV-2, SV-4, CV-1/OV-1, SV-1/SV-2, OV-5b per sub-action); a partial views run overwrites the whole document; plan doesn't predict skipped views; connection ends need fully qualified names while messages accept short names; scalar types need ScalarValues:: qualification; OV-5a lists capabilities as activities; DIV-2 includes standards; StdV-1 has no identifier column values; large diagram JSON in tool replies; addLibrary returns completed:false although it succeeded.
Verdict: pending maintainer review.

---

# Run 2 verdict: "closer to my expectation" (maintainer); deficiencies filed as #137-#145, fixed and merged.

# Run 3 (builder Sonnet high; extension 95579b8 = deploy/v0.6.0 after #136-#150)

Layer 1: all grade-cli checks pass; sysml_validate clean; plan gaps none (missing OV1Graphic only).
Per-view: 16 of 17 real. SV-4 partly (14 nodes, 4 edges; root a leaf function). OV-1 generated, 7 nodes 0 edges. OV-2 14 nodes 17 edges; OV-5b 13/12; OV-6c 7/6; SV-1 7/6; SV-2 7/19; SV-10c 7/9.
Layer 2: 6 found, 3 partly (Responder split by agency; incident report via network operator and call-taker; dispatch-time need only in a @Vision note, no requirement element), 0 missing.
Layer 3: traceability 4, decomposition 4, cross-view consistency 4.
Hand edits: 1 (attribute values for standard ids). Tool calls: about 230.
New deficiencies filed: #151 (flow metadata, attribute values), #152 (doc + metadata conflict), #153 (nested lifelines), #154 (nested/cross-owner diagram content), #155 (skill: requirements).
Verdict: pending maintainer review.

---

# Run 4 (builder Sonnet high; extension 357ccf1 = deploy/v0.6.0 after #156, #157)

Layer 1: all grade-cli checks pass; sysml_validate clean; plan gaps none (missing OV1Graphic only).
Per-view: 15 of 17 real. OV-1 near-empty (13 nodes, 0 edges); CV-2 nesting only (7/0). SV-2 real but 4 self-loops on cad. OV-2 13/11, OV-5b 14/13, OV-6c 13/8, SV-1 9/8, SV-4 16/10, SV-10c 9/6.
Layer 2: 6 found, 3 partly (Responder split by agency; incident report via CallTaker; dispatch time only as stage requirements EDS-003/004/005).
Layer 3: traceability 4, decomposition 4, cross-view consistency 4.
Model: 6 capabilities, 12 performer/org defs, 11 OV-2 flows, 8 messages, guarded activity, 8 systems, 17 functions, 19 allocations, 6 standards with ids, 10 requirements (EDS-001..010) with satisfy links and 2 verification cases.
Hand edits: 0 (run 3: 1; runs 1-2: whole model). Tool calls: about 270.
Note: subagents saw tool schemas from the last /mcp reconnect, so #156's new parameters (metadata on relationships, attribute value in the schema) were not visible; the builder used two calls per tagged flow.
New deficiencies filed: #159 (metadata name resolution/imports), #160 (undeclared names in expressions not reported), #161 (SV-2 self-loops), #162 (delete unnamed relationship).
Verdict: pending maintainer review.

---

# Run 5 (builder Sonnet high; extension 549f349 = deploy/v0.6.0 after #163-#165)

Layer 1: all grade-cli checks pass; sysml_validate clean; plan gaps none (missing OV1Graphic only).
Per-view: 14 of 17 real, no self-loops anywhere. Weak: OV-1 9/0, CV-2 7/0 (specialisation edges not drawn), SV-4 15/6 rooted at a leaf function.
Layer 2: 6 found, 2 partly (Responder split; incident report via call taker), 1 missing (no answer-to-dispatch time requirement; 9 requirements are stage times).
Layer 3: traceability 4, decomposition 4, cross-view consistency 4.
Hand edits: 1 (attribute values for standard ids; the parameter exists since #156 but the session's tool schemas were stale, see #169).
New deficiencies filed: #166 (StdV-1 contract), #167 (SV-4 root and gap; CV-2 specialisation edges), #168 (succession owner; remove+add metadata), #169 (stale MCP schemas).
Verdict: pending maintainer review.

# Run 6 (builder Sonnet high; extension 2195f25 = deploy/v0.6.0 after #171-#184)

Layer 1: all grade-cli checks pass; sysml_validate clean (no diagram lint warnings); plan gaps none (missing OV1Graphic only).
Diagrams: 22, all 20 elements or fewer (new lint + skill guidance). The builder removed one idle lifeline after a lint warning. Weak: 8 OV-5b diagrams with one node each (one per activity instead of one flow); SV-4 rooted at CadServer::recommendUnits; some hand-made diagrams repeat generated views.
Layer 2: 7 found, 2 partly (incident report via call taker; call handling split over two systems), 0 missing. The dispatch-time requirement is now present (REQ-004, 60 s from call answer).
Layer 3: traceability 4, decomposition 4, cross-view consistency 4.
Model: 4 capabilities, 6 performers, 4 organizations, 7 exchanges, 8 activities, 10 systems, 10 functions with allocations, 4 standards, 10 requirements with satisfy links. Tool calls about 218, hand edits 0.
Note: this session's MCP bridge predates #180/#183/#184, so sysml_guide, server instructions, the list_changed refresh and #156's relationship metadata were not visible to the builder (7 extra tagging calls). The builder read the updated skills from the build.
Builder-reported deficiencies (not filed; pending verdict): OV-5b one diagram per leaf activity; SV-4 root (#167); undocumented placement rules for flows/messages the generator counts; requirements diagram needs satisfiers on it to draw satisfy edges, which conflicts with the 20-element limit; sysml_get_element does not list metadata tags.
Verdict: pending maintainer review.

# Summary across runs (one-liner case)
| Run | Builder | Extension | Real views | Found/partly/missing | Rubric | Hand edits |
|---|---|---|---|---|---|---|
| 1 | Sonnet low | feat branch | 15 (2 skipped) | 7/1/1 | 3/4/3 | whole model |
| 2 | Sonnet high | feat branch | 10 | 5/3/1 | 4/3/2 | whole model |
| 3 | Sonnet high | 95579b8 | 16 | 6/3/0 | 4/4/4 | 1 |
| 4 | Sonnet high | 357ccf1 | 15 | 6/3/0 | 4/4/4 | 0 |
| 5 | Sonnet high | 549f349 | 14 | 6/2/1 | 4/4/4 | 1 |
| 6 | Sonnet high | 2195f25 | 17 (OV-5b split into 8 single-node diagrams) | 7/2/0 | 4/4/4 | 0 |
