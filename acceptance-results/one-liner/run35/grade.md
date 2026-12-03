# Grade: one-liner run 35

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / links-resolve | pass (0 problems) |
| grade-cli views-17 | fail: missing SV-10c (skipped, no system-level messages) |
| grade-cli sv1-structure | fail: no composition edge in the SV-1 structure diagram (single system) |
| docs/dodaf/images | all 9 linked SVGs present (no SV-10c image) |

grade-cli output (summary table):

| Check | Result | Problems |
|---|---|---|
| parses | pass | 0 |
| unresolved-zero | pass | 0 |
| views-17 | fail | 1 |
| links-resolve | pass | 0 |
| sv1-structure | fail | 1 |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | partly | single capability EmergencyDispatch ("take 911 calls and send responders"); CV-2 has 1 node |
| capability: Dispatch responders | partly | same single EmergencyDispatch capability |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatchCenter : DispatchCenter |
| performer: Responder | found | responder : Responder |
| exchange: incident report caller -> dispatcher | found | callReport of CallReport caller -> dispatchCenter |
| exchange: dispatch order dispatcher -> responder | found | dispatchOrder of DispatchOrder dispatchCenter -> responder |
| system: call handling system | found | DispatchSystem (only system) |
| view: SV-1 structure with composition and specialisation | missing | one system def, no specialisation or composition; SV-1-Structure is a single box |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement in model; SV-5a says "The model has no requirements to trace."; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Functions allocated to the system and to activities (SV-5a complete). No requirements, standards or organisations; capability not linked to activities or the system. |
| Decomposition sanity | 2 | 3 performers, 1 activity with 2 steps, 1 system, 2 functions, 1 capability. Single system leaves SV-1/SV-2/SV-1-Structure/SV-10c empty. Operational messages exist but none on system parts. |
| Cross-view consistency | 4 | CallReport/DispatchOrder consistent across OV-2, OV-5b, OV-6c, SV-4; SV-4 table and SV-5a match allocations; AV-2 complete. Empty SV views are consistent with the one-system model. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 1 | yes; 284x132, single capability |
| OV-1 | 4 (container + 3) | yes; 340x508, captioned as drawn from the model |
| OV-2 | 4 (container + 3) | yes; connectors omitted where flows exist (accepted) |
| OV-5b-HandleIncident | 3 | yes; 346x354 |
| OV-6c | 3 lifelines | yes; 717x224 |
| SV-1 | 1 | partly; single box, explained only by a tool-facing sentence |
| SV-1-Structure | 1 | no; single box captioned as showing specialise/compose/type |
| SV-2 | 1 | no; single box, no flows, no explanatory sentence |
| SV-4 | 3 (1 system, 2 functions) | yes; 734x232; kept-dirty export (see defects 7, 8) |
| SV-10c | 0 (skipped) | no image; skip text is tool-facing |

## SV-4 verdict
One system lane DispatchSystem (20,20, 686x184) containing AcceptCall (50,118, 205x68) and DispatchResponders (444,110, 232x84, dragged). callToResponders edge 255,139 -> 443,139 with label centred at x=349 above the line. Edge starts on AcceptCall's right border (255) but its arrow tip stops at 443, 1 px short of DispatchResponders' left border (444). Function table matches allocations.

## Deficiencies (tool, generator, document, diagrams)
TOOL, document wording (#223 rule: document is for architecture readers):
1. **SV-10c skip text is tool-facing (document, major, verified).** Model.md SV-10c: "_Skipped: diagram not created: no part that is, or contains, a @System element owns a `message`: add messages between its parts ... (e.g. `message m of Item from a to b;`)_". Contains the tag name @System, SysML syntax and an "add ..." instruction. Builder claim (1) confirmed.
2. **SV-1 empty note is tool-facing (document, moderate, verified).** "_SV-1 shows no interfaces: add `connect` statements (or interfaces) between the systems so it differs from SV-2._" SysML keyword plus instruction. Builder claim (2) confirmed.
3. **SV-2 empty without explanation (document, moderate, verified).** SV-2.svg is one DispatchSystem box (304x132, 1 path = header line), no flows; the section has only the image. Inconsistent with OV-4/StdV-1/SV-1, which explain emptiness. Builder claim (3) confirmed.
4. **SV-1-Structure caption wrong for a single box (document, moderate, verified).** SV-1-Structure.svg is one box; caption still says "the system definitions and how they specialise, compose and type one another." Should say there is one system and no structure relations. Builder claim (4) confirmed.
5. **DIV-2 line is model-problem phrasing (document, minor, verified).** "_DIV-2: item defs CallReport, DispatchOrder have no typed attributes._" Not tool-facing (no tag, syntax or instruction), but "item defs" and "typed attributes" are SysML terms framed as a model gap; a reader-facing wording would be e.g. "The data entities CallReport and DispatchOrder have no attributes modelled." Builder claim (5) confirmed as minor.
- OV-1: no "@OV1Graphic" in the document (checked; grep finds none). Caption is reader-facing. Not a defect.

TOOL, drag:
6. **Drag dy:10 of n3 silently clamped (drag, minor, verified; behaviour by design, reporting is the defect).** src/webview/diagram/interaction.ts planMove lines 150-153 keep a child inside its parent: y max = parent.rel.h - it.rel.h - PAD = 184 - 84 - 10 = 90, which is n3's current rel y, so dy:10 is clamped to 0; x is re-snapped to the 8 px grid (snap(423) = 424, hence x+1). The container does not grow and the sysml_ui_diagram result does not say the move was clamped or snapped. Builder claim (6) confirmed as a reporting/UX issue, not a coordinate bug.

TOOL, export:
7. **SV-4 edge ends 1 px short of the moved node (export, cosmetic, verified).** Arrow tip at x=443, DispatchResponders left border at x=444 (translate(444 110)). Builder claim (7) confirmed.
8. **Exported SV-4 edge y differs from read_diagram (export, minor, verified).** SVG edge at y=139; the overlap of the two boxes (118-186 and 110-194) centres at y=152, matching read_diagram's 152. The kept-dirty export routes the edge from stale geometry (with the pre-drag n3 position) rather than the live route. Edge still lies within both boxes, so it reads correctly. Builder claim (8) confirmed. Likely same root cause as 7.

Builder choices:
9. **One system only (model).** Leaves SV-1, SV-1-Structure, SV-2 and SV-10c empty and fails grade-cli views-17 and sv1-structure; judged only on explanation, per instructions.
10. **No requirements, single capability (model).** Fails the requirement and SV-1-structure must-contain items.
11. **No organisations (OV-4), no standards (StdV-1) (model).** Not in INPUT; acceptable; both sections explain emptiness in reader terms.
12. **Item defs without attributes (model).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; SV-1-Structure shared specialisation trunk; SV-5a/AV-2 rows alphabetical.

## Verdict
Three automated checks pass; views-17 and sv1-structure fail because the builder modelled one system. New tool defects remain: tool-facing wording in SV-10c (major) and SV-1; SV-2 empty without a reason; SV-1-Structure caption wrong for a single box; DIV-2 model-problem phrasing (minor); drag clamp not reported; kept-dirty SV-4 export routed from stale geometry (y=139 vs 152, arrow 1 px short). OV-1 is clean (no @OV1Graphic).
