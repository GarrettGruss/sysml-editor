# Grade: one-liner run 34

## Automated
| Check | Result |
|---|---|
| grade-cli parses / unresolved-zero / views-17 / links-resolve / sv1-structure | pass (0 problems) |
| docs/dodaf/images | all 10 linked SVGs present |

grade-cli output (summary table):

| Check | Result | Problems |
|---|---|---|
| parses | pass | 0 |
| unresolved-zero | pass | 0 |
| views-17 | pass | 0 |
| links-resolve | pass | 0 |
| sv1-structure | pass | 0 |

## Must-contain
| Item | Status | Evidence |
|---|---|---|
| capability: Receive emergency calls | partly | single capability EmergencyDispatch ("take 911 calls and send responders"); no separate call-taking capability |
| capability: Dispatch responders | partly | same single EmergencyDispatch capability; CV-2 has 1 node |
| performer: Caller | found | caller : Caller |
| performer: Dispatcher | found | dispatcher : Dispatcher |
| performer: Responder | found | responder : Responder |
| exchange: incident report caller -> dispatcher | found | reportCall of EmergencyCall caller -> dispatcher |
| exchange: dispatch order dispatcher -> responder | found | sendToIncident of Incident dispatcher -> responder (no DispatchOrder item; no status return) |
| system: call handling system | found | CallSystem (plus ResponderDispatchSystem, both :> EmergencySystem) |
| view: SV-1 structure with composition and specialisation | found | DispatchSystems composes callSystem, dispatchSystem; CallSystem, ResponderDispatchSystem :> EmergencySystem |
| requirement: a dispatch requirement, timed if the input gives a number | missing | no requirement in model; SV-5a says "The model has no requirements to trace."; INPUT gives no number |

## Rubric
| Criterion | Score | Reason |
|---|---|---|
| Traceability | 3 | Functions allocated to systems and to activities (SV-5a complete). No requirements, standards or organisations; capability not linked to activities/systems. |
| Decomposition sanity | 3 | 3 performers, 2 activities, 2 systems, 2 functions, 1 capability; Dispatcher also takes calls (no CallTaker); responder exchange typed as Incident rather than a dispatch order. Thin but coherent. |
| Cross-view consistency | 5 | Incident flows consistently through OV-5b, OV-2, OV-6c, SV-2, SV-4, SV-10c; SV-4 table and SV-5a match allocations; AV-2 complete. |

## Diagrams
| Diagram | Nodes | Purpose clear |
|---|---|---|
| CV-2 | 1 | yes; 263x132, single capability |
| OV-1 | 4 (container + 3) | yes; part boxes 149/154/153 wide, not equalised (cosmetic) |
| OV-2 | 4 (container + 3) | yes; connectors omitted where flows exist (accepted); labels start-anchored at x=137.5 beside vertical x=127.5 |
| OV-5b-HandleIncident | 3 | yes; 324x354 |
| OV-6c | 3 lifelines | yes |
| SV-1 | 3 | yes |
| SV-1-Structure | 4 | yes; 1019x260; shared trunk 782,77 -> 817,77 into EmergencySystem (accepted) |
| SV-2 | 3 | yes; flows only (accepted); dragged/unsaved, judged from SVG: edge 219,128 -> 360,128, label centred 289.5,y=122 (approx. 226-353) in the gap |
| SV-4 | 4 (2 systems, 2 functions) | yes; 727x232 |
| SV-10c | 2 lifelines | yes |

## SV-4 verdict
Two system lanes (CallSystem 20-311 with AcceptCall, ResponderDispatchSystem 381-699 with DispatchResponders); incidentFn edge 281,139 -> 411,139 with two-line label centred at x=346 in the 70 px gap, above the line. Function table matches allocations.

## Deficiencies (tool, generator, document, diagrams)
TOOL:
1. **OV-4 / StdV-1 empty without reason in the document (generator/document, minor, verified).** Model.md shows only "_No model elements for this view._" for both; the reason exists only in the tool result's `missing`. Inconsistent with DIV-2, which now carries an explanatory line ("item defs EmergencyCall, Incident have no typed attributes"). Builder claim (1) confirmed.
2. **OV-1 generated stand-in not captioned (document, minor, verified).** OV-1 section has the purpose sentence and the image only; nothing tells the reader the graphic is a generated stand-in for an operational concept picture. Builder claim (2) confirmed.
3. **OV-1/OV-2 part boxes not width-equalised (diagram, cosmetic, verified).** Widths 149, 154, 153 in a vertical chain (x offsets 53/50/51). Builder claim (3) confirmed; cosmetic only.

Checked, not confirmed:
- Builder claim (4), SV-1-Structure diamond touching "dispatchSystem : ResponderDispatchSystem": in the exported SVG the DispatchSystems box is 20-281 and the row text starts at x=30 (box width sized to text + 10 px padding), the diamond is at 281-297, y=142 (row baseline 146). Gap about 10 px; diamond sits on the box border at its row, not on the text. The builder's (448-472,229) coordinates do not match this SVG (likely screen coordinates). Not a defect in the export; falls under known #305 item 3 (diamond spacing).
- DIV-2: now has an explanatory line (run 33 defect 1 fixed).
- SV-1-Structure edge labels callSystem (459.5,39) and dispatchSystem (458.5,163) sit on their own segments (y=45, y=169); no overlap.

Builder choices:
4. **No requirements created (model).** Fails the must-contain requirement item.
5. **One capability only (model).** Call taking and dispatch not separate capabilities; capability not traced.
6. **No organisations (OV-4), no standards (StdV-1) (model).** Not in INPUT; acceptable rather than inventing.
7. **Item defs without attributes; no DispatchOrder item (model).**

Known open: buildSvg speed (#296); SV-1-Structure diamond spacing (#305 item 3).
Not a defect: OV-2 omits connector lines where flows exist; SV-2 draws flows only; wrapped chains read top to bottom; SV-4 functions follow flow order; SV-1-Structure shared specialisation trunk; SV-5a/AV-2 rows alphabetical.

## Verdict
Document passes all automated checks; run 33 DIV-2 silent-empty defect is fixed. New tool issues are minor: OV-4/StdV-1 empty with no reason in the document, OV-1 stand-in not captioned, and cosmetic unequal box widths in OV-1/OV-2. Main shortfall is modelling: no requirement, a single capability, thin decomposition.
