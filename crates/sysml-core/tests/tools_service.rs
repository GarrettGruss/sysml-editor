//! The tool service: writes through a usage path are refused for inherited features, and composed
//! plans keep element IDs and handle non-ASCII text.

use serde_json::json;
use std::collections::HashMap;
use sysml_core::edit::{apply_edits, Op, Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::service::{compose, locate, Step};
use sysml_core::tools::{call, ToolContext};

const URI: &str = "file:///ws/m.sysml";

fn project(text: &str) -> Project {
    Project::new(
        &[SourceFile {
            uri: URI.into(),
            file: "m.sysml".into(),
            text: text.into(),
        }],
        &Sidecar::default(),
    )
}

const MODEL: &str =
    "package M {\n    part def Vehicle {\n        attribute mass;\n    }\n    part vehicle1 : Vehicle;\n}\n";

fn inherited(verb: &str) -> String {
    format!("'mass' is inherited from Vehicle (M::Vehicle), so it cannot be {verb} from M::vehicle1. Change it in Vehicle instead (Go to Definition); that changes every usage of Vehicle. (The declaring element is M::Vehicle.) No files were changed.")
}

#[test]
fn writes_through_a_usage_path_are_refused() {
    let p = project(MODEL);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let cases = [
        (
            "sysml_rename_element",
            json!({"element": "M::vehicle1::mass", "newName": "weight"}),
            "renamed",
        ),
        (
            "sysml_set_visibility",
            json!({"element": "M::vehicle1::mass", "visibility": "private"}),
            "changed",
        ),
        (
            "sysml_delete_element",
            json!({"element": "M::vehicle1::mass"}),
            "deleted",
        ),
    ];
    for (tool, args, verb) in cases {
        let out = call(&ctx, tool, &args);
        assert!(out.result.is_error, "{tool} was not refused");
        assert_eq!(out.result.text, inherited(verb), "{tool}");
        assert!(out.plan.is_none());
    }
    // The definition's own feature is still editable.
    let out = call(
        &ctx,
        "sysml_rename_element",
        &json!({"element": "M::Vehicle::mass", "newName": "weight"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
}

#[test]
fn compose_keeps_ids_and_non_ascii_text() {
    let text = "package M {\n    // Größe ≥ 1 — ok\n    part def Fahrzeug;\n    part def Rad;\n}\n";
    let p = project(text);
    let rad = locate(&p, "M::Rad").unwrap().el;
    let rad_id = p.id_of(rad).unwrap().to_string();
    // with_texts keeps the IDs of elements that did not change.
    let mut changes = HashMap::new();
    changes.insert(URI.to_string(), text.replace("Fahrzeug", "Wagen"));
    let q = p.with_texts(&changes);
    let rad2 = locate(&q, "M::Rad").unwrap().el;
    assert_eq!(q.id_of(rad2), Some(rad_id.as_str()));

    let steps: Vec<Step> = vec![
        Box::new(|p: &Project| {
            let e = locate(p, "M::Fahrzeug").unwrap().el;
            Ok(Some(Op::Rename {
                id: p.id_of(e).unwrap().to_string(),
                new_name: "Kraftfahrzeug_ü".into(),
            }))
        }),
        Box::new(|p: &Project| {
            let e = locate(p, "M::Rad").unwrap().el;
            Ok(Some(Op::SetVisibility {
                id: p.id_of(e).unwrap().to_string(),
                visibility: Some("private".into()),
            }))
        }),
    ];
    let plan = compose(&p, &steps).unwrap().unwrap();
    let edits: Vec<_> = plan.edits.iter().collect();
    let out = apply_edits(text, &edits).unwrap();
    assert_eq!(
        out,
        "package M {\n    // Größe ≥ 1 — ok\n    part def 'Kraftfahrzeug_ü';\n    private part def Rad;\n}\n"
    );
    // The composed plan names the elements by the IDs of the original project.
    assert!(plan.affected_ids.iter().all(|i| p.eid_of_id(i).is_some()));
}

#[test]
fn connect_is_an_alias_of_connection() {
    let p = project(
        "package M {\n    part def Car {\n        part engine;\n        part gearbox;\n    }\n}\n",
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let run = |kind: &str| {
        call(
            &ctx,
            "sysml_create_relationship",
            &json!({"kind": kind, "owner": "M::Car", "source": "M::Car::engine", "target": "M::Car::gearbox"}),
        )
    };
    let a = run("connect");
    assert!(!a.result.is_error, "{}", a.result.text);
    let b = run("connection");
    assert!(!b.result.is_error, "{}", b.result.text);
    assert_eq!(a.result.text, b.result.text);
}

#[test]
fn dodaf_generate_without_a_live_editor_says_images_were_not_drawn() {
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml"),
        ),
        (
            "file:///ws/model.sysml",
            "model.sysml",
            include_str!("../../../test/fixtures/run26/model.sysml"),
        ),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    });
    let p = Project::new(&files, &Sidecar::default());
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_dodaf_generate", &json!({"root": "Model"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    assert!(
        v["notice"]
            .as_str()
            .unwrap_or("")
            .contains("MCP in VS Code"),
        "{v}"
    );
    let plan = out.plan.unwrap();
    let doc = &plan
        .new_files
        .iter()
        .find(|f| f.uri.ends_with(".md"))
        .unwrap()
        .text;
    assert!(!doc.contains("](images/"), "dangling image link:\n{doc}");
}

#[test]
fn dodaf_generate_overwrite_or_refresh_replaces_the_document() {
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml"),
        ),
        (
            "file:///ws/model.sysml",
            "model.sysml",
            include_str!("../../../test/fixtures/run26/model.sysml"),
        ),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    });
    let p = Project::new(&files, &Sidecar::default());
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    for (args, create_only) in [
        (json!({"root": "Model"}), true),
        (json!({"root": "Model", "overwrite": true}), false),
        (json!({"root": "Model", "refresh": true}), false),
    ] {
        let out = call(&ctx, "sysml_dodaf_generate", &args);
        let plan = out.plan.unwrap();
        let doc = plan
            .new_files
            .iter()
            .find(|f| f.uri.ends_with(".md"))
            .unwrap();
        assert_eq!(doc.create_only, create_only, "{args}");
    }
}

const NASA: &str = r#"package Spec {
  package Types {
    requirement def NasaRequirement {
      attribute successCriteria : ScalarValues::String;
      attribute facility : ScalarValues::String = "Lab A";
      attribute acceptanceRequirement : ScalarValues::Boolean;
    }
    requirement def FlightRequirement :> NasaRequirement {
      attribute :>> facility = "Pad 39"; // default for flight
      attribute margin : ScalarValues::Real = 1.5 [1];
      attribute turns : ScalarValues::Integer default 3;
      attribute tag : ScalarValues::String default = "t";
    }
  }
  requirement <'R1'> dispatchTime : Types::NasaRequirement {
    attribute :>> successCriteria = "95% in \"60\" s, | piped";
    attribute :>> acceptanceRequirement = true;
  }
  requirement <'R2'> boot : Types::FlightRequirement {
    attribute :>> successCriteria = "boots";
  }
  requirement <'R3'> plain;
}
"#;

#[test]
fn document_renders_nested_requirements_numbered_under_their_parent() {
    let p = project(
        "package P { requirement top { requirement a { requirement a1; } requirement b; } }",
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_requirements_document",
        &json!({"package": "P"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let t = out.result.text;
    let at = |s: &str| t.find(s).unwrap_or_else(|| panic!("missing {s} in {t}"));
    assert!(at("1.1 **a**") > at("1 **top**"));
    assert!(at("1.1.1 **a1**") > at("1.1 **a**"));
    assert!(at("1.2 **b**") > at("1.1.1 **a1**"));
}

const ROLLUP: &str = r#"package Spec {
  part def Impl;
  enum def St { done; todo; }
  requirement def Cap { attribute area : ScalarValues::String; }
  requirement def Sp { attribute status : St; }
  part impl : Impl;
  requirement <'C'> cap : Cap {
    :>> area = "tables";
    requirement <'C1'> one : Sp { :>> status = St::done; requirement <'C1.1'> crit : Sp { :>> status = St::todo; } }
    requirement <'C2'> two : Sp { :>> status = St::done; }
  }
  satisfy cap::one by impl;
  satisfy cap::two by impl;
}
"#;

#[test]
fn matrix_rolls_up_children_and_shows_redefined_attribute_values() {
    let p = project(ROLLUP);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "Spec"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let rows = v["rows"].as_array().unwrap();
    let row = |id: &str| rows.iter().find(|r| r["id"] == id).unwrap();
    assert_eq!(row("C")["status"], "no verification", "{v}");
    assert_eq!(row("C")["satisfiedBy"][0]["via"], "children", "{v}");
    assert_eq!(row("C")["attributes"]["area"], "tables");
    assert_eq!(row("C1")["attributes"]["status"], "St::done");
    assert_eq!(row("C1.1")["attributes"]["status"], "St::todo");
    let cols = v["columns"].as_array().unwrap();
    assert_eq!(
        cols.iter()
            .filter(|c| c.as_str().unwrap().eq_ignore_ascii_case("status"))
            .count(),
        1,
        "{v}"
    );
}

#[test]
fn matrix_has_one_column_per_declared_attribute() {
    let p = project(NASA);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let run = |args: serde_json::Value| call(&ctx, "sysml_read_verification_matrix", &args);
    let out = run(json!({"package": "Spec"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    assert_eq!(
        v["attributeColumns"],
        json!([
            "successCriteria",
            "facility",
            "acceptanceRequirement",
            "margin",
            "turns",
            "tag"
        ])
    );
    assert_eq!(v["columns"].as_array().unwrap().len(), 13);
    let row = |id: &str| {
        v["rows"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r["id"] == id)
            .unwrap()
            .clone()
    };
    assert_eq!(
        row("R1")["attributes"],
        json!({"successCriteria": "95% in \"60\" s, | piped", "facility": "Lab A", "acceptanceRequirement": "true"})
    );
    assert_eq!(
        row("R2")["attributes"],
        json!({"successCriteria": "boots", "facility": "Pad 39", "margin": "1.5 [1]", "turns": "3", "tag": "t"})
    );
    assert!(row("R3").get("attributes").is_none());

    let pick = json!({"package": "Spec", "attributes": ["facility", "successCriteria"]});
    let v: serde_json::Value = serde_json::from_str(&run(pick.clone()).result.text).unwrap();
    assert_eq!(v["columns"][7], "facility");
    assert_eq!(v["columns"][8], "successCriteria");
    let mut csv_args = pick.clone();
    csv_args["format"] = json!("csv");
    let csv = run(csv_args).result.text;
    let lines: Vec<&str> = csv.split("\r\n").collect();
    assert_eq!(
        lines[0],
        "Number,Id,Name,Satisfied by,Verification method,Verified by,Status,facility,successCriteria"
    );
    assert!(lines
        .iter()
        .any(|l| l.contains(",dispatchTime,") && l.contains(",\"95% in \"\"60\"\" s, | piped\"")));
    let mut md_args = pick;
    md_args["format"] = json!("markdown");
    assert!(run(md_args)
        .result
        .text
        .contains("| Status | facility | successCriteria |"));
    let bad = run(json!({"package": "Spec", "attributes": ["nope"]}));
    assert!(bad.result.is_error);
    assert!(bad.result.text.contains("Available: successCriteria"));
}

#[test]
fn dodaf_av2_lists_attributes_system_flows_and_takes_a_title() {
    let model = "package M { private import DoDAF::*; item def Call { doc /* A call. */ attribute caller : String; attribute number; } \
        #System part def S { doc /* The S. */ part a; part b; flow f1 of Call from a to b; } #System part s : S; }";
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml"),
        ),
        ("file:///ws/m.sysml", "m.sysml", model),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    });
    let p = Project::new(&files, &Sidecar::default());
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_dodaf_generate",
        &json!({"root": "M", "views": ["AV-2"], "title": "Custom Title"}),
    );
    let folded = call(
        &ctx,
        "sysml_dodaf_generate",
        &json!({"root": "M", "views": ["AV-2"], "title": "# Hack\n## More"}),
    );
    let ftext = &folded
        .plan
        .unwrap()
        .new_files
        .iter()
        .find(|f| f.uri.ends_with(".md"))
        .unwrap()
        .text
        .clone();
    assert!(ftext.contains("\n# \\# Hack ## More\n"), "{ftext}");
    assert!(!out.result.is_error, "{}", out.result.text);
    let plan = out.plan.unwrap();
    let doc = &plan
        .new_files
        .iter()
        .find(|f| f.uri.ends_with(".md"))
        .unwrap()
        .text;
    assert!(doc.contains("# Custom Title\n"), "{doc}");
    assert!(doc.contains("| Attributes |"), "{doc}");
    assert!(doc.contains("caller : String<br>number"), "{doc}");
    assert!(doc.contains("| f1 | Flow |"), "{doc}");
    assert!(
        doc.contains("| s | System (resource performer) | The S. |"),
        "{doc}"
    );
}

#[test]
fn a_second_subject_is_refused_with_the_typescript_wording() {
    let p = project(
        "package M {\n  part def V;\n  use case def U { subject s : V; }\n  requirement def R { subject s : V; }\n  requirement r : R;\n}\n",
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let text = |owner: &str| {
        let out = call(
            &ctx,
            "sysml_create_element",
            &json!({"owner": owner, "kind": "subject", "name": "other", "type": "V"}),
        );
        assert!(out.result.is_error);
        out.result.text
    };
    assert!(text("M::U").starts_with("use case def 'U' already has a subject; a use case has one."));
    assert!(text("M::R")
        .starts_with("requirement def 'R' already has a subject; a requirement has one."));
    assert!(text("M::r").starts_with(
        "requirement 'r' inherits a subject from its definition; change the definition."
    ));
}

fn dodaf_plan(body: &str) -> serde_json::Value {
    dodaf_plan_with(body, &[])
}

fn dodaf_plan_with(body: &str, diagrams: &[(&str, &str)]) -> serde_json::Value {
    let model = format!("package Model {{ private import DoDAF::*;\n{body}\n}}");
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml").to_string(),
        ),
        ("file:///ws/model.sysml", "model.sysml", model),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text,
    });
    let p = Project::new(&files, &Sidecar::default()).with_diagrams(
        diagrams
            .iter()
            .map(|(path, text)| {
                sysml_core::edit::LoadedDiagram::new(format!("file:///ws/{path}"), *text)
            })
            .collect(),
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_dodaf_generate",
        &json!({"root": "Model", "plan": true}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    serde_json::from_str(&out.result.text).unwrap()
}

fn gap_with<'a>(v: &'a serde_json::Value, view: &str, text: &str) -> Option<&'a serde_json::Value> {
    v["gaps"]
        .as_array()
        .unwrap()
        .iter()
        .find(|g| g["view"] == view && g["message"].as_str().unwrap_or("").contains(text))
}

#[test]
fn dodaf_plan_flags_measurable_standard_and_weak_flow_gaps() {
    let v = dodaf_plan(
        "requirement def Fast { doc /* Dispatch shall be fast. */ }\n#System part def A;",
    );
    assert!(gap_with(&v, "SV-5a", "measurable").is_some(), "{v}");
    assert!(gap_with(&v, "StdV-1", "No @Standard").is_some(), "{v}");
    let v =
        dodaf_plan("requirement def Fast { doc /* Dispatch shall complete within 5 seconds. */ }");
    assert!(gap_with(&v, "SV-5a", "measurable").is_none(), "{v}");

    let model = |flow: &str| {
        format!(
            "item def Msg; item def Other;
#SystemFunction action def F {{ out item o : Msg; }}
#SystemFunction action def G {{ in item i : Msg; }}
#SystemFunction action def H {{ in item i : Other; }}
part def S {{ #SystemFunction action f : F; #SystemFunction action g : G; #SystemFunction action h : H; {flow} }}"
        )
    };
    let v = dodaf_plan(&model("flow of Msg from f.o to g.i;"));
    assert!(
        gap_with(&v, "SV-4", "function chain is weak").is_none(),
        "{v}"
    );
    let v = dodaf_plan(&model("flow from f to g;"));
    assert!(
        gap_with(&v, "SV-4", "f to g carries no item").is_some(),
        "{v}"
    );
    let v = dodaf_plan(&model("flow of Msg from f.o to h.i;"));
    assert!(
        gap_with(&v, "SV-4", "f to h carries Msg but h.i is typed Other").is_some(),
        "{v}"
    );
}

#[test]
fn dodaf_plan_flags_unproduced_and_missing_exchanges() {
    let base = |extra: &str, sv: &str| {
        format!(
            "item def Msg; item def Rpt;
#OperationalActivity action def Act {{ out item m : Msg; {extra} }}
#OperationalPerformer part def P {{ doc /* p */ }}
#OperationalPerformer part def Q {{ doc /* q */ }}
#System part def S1 {{ doc /* s */ }}
#System part def S2 {{ doc /* s */ }}
part def Net {{ #OperationalPerformer part p : P; #OperationalPerformer part q : Q;
  #OperationalExchange flow of Msg from p to q;
  #OperationalExchange flow of Rpt from q to p; }}
part def Sys {{ #System part a : S1; #System part b : S2; {sv} }}"
        )
    };
    let v = dodaf_plan(&base("", "flow of Msg from a to b;"));
    assert!(
        gap_with(&v, "OV-2", "exchange of Rpt is produced or consumed by no").is_some(),
        "{v}"
    );
    assert!(
        gap_with(&v, "OV-2", "exchange of Msg is produced").is_none(),
        "{v}"
    );
    assert!(
        gap_with(&v, "SV-2", "OV-2 exchange of Rpt has no SV-2").is_some(),
        "{v}"
    );
    assert!(
        gap_with(&v, "SV-2", "OV-2 exchange of Msg has no SV-2").is_none(),
        "{v}"
    );
    let v = dodaf_plan(&base(
        "in item r : Rpt;",
        "flow of Msg from a to b; flow of Rpt from b to a;",
    ));
    assert!(
        gap_with(&v, "OV-2", "produced or consumed by no").is_none(),
        "{v}"
    );
    assert!(gap_with(&v, "SV-2", "has no SV-2").is_none(), "{v}");
    // A flow of the item between the activity's own actions also produces it.
    let v = dodaf_plan(&base(
        "action x; action y; flow of Rpt from x to y;",
        "flow of Msg from a to b;",
    ));
    assert!(
        gap_with(&v, "OV-2", "exchange of Rpt is produced").is_none(),
        "{v}"
    );
}

#[test]
fn dodaf_plan_reports_the_reason_of_an_intentionally_empty_view() {
    let v = dodaf_plan(
        "#System part def A;\npart def Marker { comment /* StdV-1, OV-4 intentionally left empty: No standards apply to this study. */ }",
    );
    assert!(gap_with(&v, "StdV-1", "").is_none(), "{v}");
    assert!(v["missing"]["StdV-1"].is_null(), "{v}");
    let view = |id: &str| {
        v["views"]
            .as_array()
            .unwrap()
            .iter()
            .find(|x| x["id"] == id)
            .unwrap()
            .clone()
    };
    assert_eq!(view("StdV-1")["status"], "empty");
    assert_eq!(
        view("StdV-1")["reason"],
        "No standards apply to this study."
    );
    assert_eq!(view("OV-4")["reason"], "No standards apply to this study.");
    assert!(view("CV-1")["reason"].is_null());
}

#[test]
fn dodaf_plan_makes_sv2_flows_without_an_sv4_flow_a_gap() {
    let v = dodaf_plan(
        "item def Pkt; #System part def A { doc /* a */ } #System part def B { doc /* b */ }
#SystemFunction action fa { doc /* x */ } #SystemFunction action fb { doc /* y */ }
part def Box { part a : A; part b : B; flow of Pkt from a to b; }
allocate fa to A; allocate fb to B;",
    );
    assert!(
        gap_with(&v, "SV-2", "no matching SV-4 function flow: A to B").is_some(),
        "{v}"
    );
}

#[test]
fn dodaf_plan_marked_views_ignore_case_and_note_views_with_content() {
    let v = dodaf_plan(
        "#System part def A;\n#OperationalPerformer part p;\npart def Marker { comment /* stdv-1, ov-1 intentionally left empty: Not needed. */ }",
    );
    let view = |id: &str| {
        v["views"]
            .as_array()
            .unwrap()
            .iter()
            .find(|x| x["id"] == id)
            .unwrap()
            .clone()
    };
    assert_eq!(view("StdV-1")["reason"], "Not needed.");
    assert!(gap_with(&v, "StdV-1", "").is_none(), "{v}");
    assert!(view("OV-1")["note"]
        .as_str()
        .unwrap()
        .contains("has an intentionally-empty comment but also has content"));
    assert!(view("OV-1")["reason"].is_null());
}

#[test]
fn dodaf_plan_marked_empty_sv5a_drops_the_measurable_gap() {
    let v = dodaf_plan(
        "requirement def Fast { doc /* Dispatch shall be fast. */ }\npart def Marker { comment /* SV-5a intentionally left empty: Traced elsewhere. */ }",
    );
    assert!(gap_with(&v, "SV-5a", "").is_none(), "{v}");
}

#[test]
fn dodaf_plan_draws_an_intentionally_empty_diagram_view_as_its_comment() {
    let v = dodaf_plan(
        "#System part def A;\npart def Marker { comment /* OV-1 is intentionally left empty: no concept needed. */ }",
    );
    let ov1 = v["views"]
        .as_array()
        .unwrap()
        .iter()
        .find(|x| x["id"] == "OV-1")
        .unwrap();
    assert_eq!(ov1["status"], "empty", "{v}");
    assert_eq!(ov1["reason"], "no concept needed.", "{v}");
    assert!(ov1["diagram"].as_str().is_some(), "{v}");
}

fn view_of(v: &serde_json::Value, id: &str) -> serde_json::Value {
    v["views"]
        .as_array()
        .unwrap()
        .iter()
        .find(|x| x["id"] == id)
        .unwrap()
        .clone()
}

#[test]
fn dodaf_plan_marks_only_view_ids_before_the_phrase() {
    let v = dodaf_plan(
        "#System part def A;\npart def Marker { comment /* SV-4 and OV-4 are intentionally left empty; functions are shown in OV-5a. Ünï */ }",
    );
    assert_eq!(view_of(&v, "SV-4")["status"], "empty", "{v}");
    assert_eq!(view_of(&v, "OV-4")["status"], "empty", "{v}");
    assert!(view_of(&v, "OV-5a")["reason"].is_null(), "{v}");
    let v = dodaf_plan(
        "part def Marker { comment /* Ünï OV-4 intentionally left empty: é reason. */ }",
    );
    assert_eq!(view_of(&v, "OV-4")["reason"], "é reason.", "{v}");
}

#[test]
fn dodaf_plan_redraws_a_stale_note_diagram_and_keeps_a_current_one() {
    let note = r#"{"version":1,"kind":"general","root":"Model","sources":[],"nodes":[{"id":"n1","locator":{"owner":"Model::Marker","kind":"comment","ends":[]}}],"edges":[]}"#;
    let empty = "part def Marker { comment /* OV-1 is intentionally left empty: no concept. */ }";
    let first = dodaf_plan(empty);
    let path = first["views"]
        .as_array()
        .unwrap()
        .iter()
        .find(|x| x["id"] == "OV-1")
        .unwrap()["diagram"]
        .as_str()
        .unwrap()
        .to_string();
    let name = path.rsplit('/').next().unwrap().to_string();
    // Still empty: the note diagram is reused as it is.
    let v = dodaf_plan_with(empty, &[(&name, note)]);
    assert_eq!(view_of(&v, "OV-1")["diagram"], path.as_str(), "{v}");
    // Now with content: the note diagram is drawn again as the normal view.
    let v = dodaf_plan_with("#OperationalPerformer part p;", &[(&name, note)]);
    let note_text = view_of(&v, "OV-1")["note"]
        .as_str()
        .unwrap_or("")
        .to_string();
    assert!(note_text.contains("drawn from the model"), "{v}");
}

#[test]
fn a_no_op_set_element_properties_succeeds_with_an_info_note() {
    let p = project(MODEL);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_set_element_properties",
        &json!({"element": "M::Vehicle::mass", "multiplicity": ""}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    assert!(out.plan.is_none());
    assert!(out
        .result
        .text
        .contains("Info: the element already has these values"));
}

const USAGE_SAT: &str = r#"package S {
  requirement def Sp;
  part def Impl;
  part impl : Impl;
  requirement def <'P'> Parent {
    requirement def <'P1'> Kid;
    requirement;
  }
  requirement use1 : Parent::Kid;
  satisfy use1 by impl;
}
"#;

#[test]
fn matrix_counts_children_satisfied_through_usages() {
    // `Kid` is satisfied only through `use1`, a usage of it.
    let p = project(USAGE_SAT);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "S"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let row = v["rows"]
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r["id"] == "P")
        .unwrap();
    assert_ne!(row["status"], "not satisfied", "{v}");
}

const USAGE_VERIFY: &str = r#"package P {
  requirement def D { attribute level : ScalarValues::Integer; }
  requirement <'U1'> u1 : D;
  requirement <'U2'> u2 : D { doc /* its own text */ }
  requirement <'U3'> u3 : D { attribute :>> level = 3; }
  requirement <'U4'> u4 : D { require constraint { true } }
  requirement <'U5'> u5 : D { }
  requirement def E;
  requirement <'U6'> u6 : E;
  part p { satisfy u1; satisfy u2; satisfy u3; satisfy u4; satisfy u5; satisfy u6; }
  verification def V { objective { verify D; } }
  verification def W { objective { verify u5; } }
  constraint def C;
  requirement <'U7'> u7 : D { require C; }
  requirement <'U8'> u8 : D { requirement <'U81'> sub; }
  requirement <'U9'> u9 :>> u2 : D;
  requirement <'U10'> u10 : D { subject s; }
  requirement def M { verification m { @VerificationCases::VerificationMethod { kind = VerificationCases::VerificationMethodKind::test; } objective { verify M; } } }
  requirement <'U11'> u11 : M;
  requirement def N { verification n { objective { verify N; } } verification n2 { @VerificationCases::VerificationMethod { kind = VerificationCases::VerificationMethodKind::test; } objective { verify N; } } }
  requirement <'U12'> u12 : N;
  part p2 { satisfy u7; satisfy u8; satisfy u9; satisfy u10; satisfy u11; satisfy u12; }
}
"#;

#[test]
fn matrix_usage_counts_the_verification_of_its_definition_unless_it_adds_a_claim() {
    // The same source and expectations as `matrix.test.ts` (#1054).
    let p = project(USAGE_VERIFY);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "P"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let rows = v["rows"].as_array().unwrap();
    let verified = |id: &str| -> Vec<(String, Option<String>)> {
        let row = rows.iter().find(|r| r["id"] == id).unwrap();
        row["verifiedBy"]
            .as_array()
            .unwrap()
            .iter()
            .map(|l| {
                (
                    l["label"].as_str().unwrap().to_string(),
                    l["via"].as_str().map(String::from),
                )
            })
            .collect()
    };
    let status = |id: &str| rows.iter().find(|r| r["id"] == id).unwrap()["status"].clone();
    assert_eq!(verified("U1"), [("V".to_string(), Some("D".to_string()))]);
    assert_eq!(status("U1"), "no method");
    for id in ["U2", "U3", "U4", "U7", "U8", "U81", "U9"] {
        assert!(verified(id).is_empty(), "{id}: {v}");
        assert_eq!(status(id), "no verification", "{id}");
    }
    let by_def = |l: &str, d: &str| (l.to_string(), Some(d.to_string()));
    assert_eq!(verified("U10"), [by_def("V", "D")]);
    assert_eq!(verified("U11"), [by_def("m", "M")]);
    assert_eq!(status("U11"), "covered");
    assert_eq!(verified("U12"), [by_def("n", "N"), by_def("n2", "N")]);
    assert_eq!(status("U12"), "no method");
    assert_eq!(verified("U5"), [("W".to_string(), None)]);
    assert!(verified("U6").is_empty());
}

#[test]
fn document_omits_the_marker_of_an_unnamed_requirement() {
    let p = project(USAGE_SAT);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_requirements_document",
        &json!({"package": "S"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    assert!(
        !out.result.text.contains("<!-- qn:  -->"),
        "{}",
        out.result.text
    );
    assert!(!out.result.text.contains("qn: -->"), "{}", out.result.text);
}

#[test]
fn check_warns_on_an_unresolved_metadata_tag() {
    use sysml_core::check::check_project;
    let p = project(
        "package M {\n  #Capability part def A;\n  metadata def Tag;\n  #Tag part def B;\n}\n",
    );
    let problems = check_project(&p, None, false);
    let msgs: Vec<&str> = problems.iter().map(|x| x.message.as_str()).collect();
    assert!(msgs.iter().any(|m| m.contains("'Capability'")), "{msgs:?}");
    assert!(!msgs.iter().any(|m| m.contains("'Tag'")), "{msgs:?}");
}

#[test]
fn dodaf_generate_defaults_to_the_single_top_level_package() {
    // The copied DoDAF library is not a candidate root (#709).
    let p = Project::new(
        &[
            SourceFile {
                uri: URI.into(),
                file: "m.sysml".into(),
                text: "package M { part def Sys; }\n".into(),
            },
            SourceFile {
                uri: "file:///ws/DoDAF.sysml".into(),
                file: "DoDAF.sysml".into(),
                text: "package DoDAF { metadata def Capability; }\n".into(),
            },
        ],
        &Sidecar::default(),
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_dodaf_generate", &json!({"plan": true}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    assert_eq!(v["document"], "docs/dodaf/M.md", "{v}");
    let views = v["views"].as_array().unwrap();
    let parts = views.iter().filter(|x| x["partOf"] == "SV-1").count();
    assert_eq!(v["viewCount"], views.len() - parts, "{v}");

    let two = project("package A;\npackage B;\n");
    let ctx = ToolContext {
        project: &two,
        trusted: true,
    };
    let out = call(&ctx, "sysml_dodaf_generate", &json!({"plan": true}));
    assert!(out.result.is_error);
    assert!(
        out.result.text.contains("2 top-level packages (A, B)"),
        "{}",
        out.result.text
    );
}

fn dodaf_document(extra: serde_json::Value) -> String {
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml"),
        ),
        (
            "file:///ws/Model.sysml",
            "Model.sysml",
            include_str!("../../../test/fixtures/dodaf-dispatch/Model.sysml"),
        ),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    });
    let p = Project::new(&files, &Sidecar::default());
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let mut args = json!({"root": "Model"});
    for (k, v) in extra.as_object().unwrap() {
        args[k] = v.clone();
    }
    let out = call(&ctx, "sysml_dodaf_generate", &args);
    assert!(!out.result.is_error, "{}", out.result.text);
    out.plan
        .unwrap()
        .new_files
        .iter()
        .find(|f| f.uri.ends_with(".md"))
        .unwrap()
        .text
        .clone()
}

#[test]
fn diagram_links_sysmld_and_both_link_the_live_diagram_even_without_images() {
    for args in [
        json!({}),
        json!({"diagramLinks": "both"}),
        json!({"diagramLinks": "sysmld"}),
    ] {
        let doc = dodaf_document(args.clone());
        assert!(doc.contains(".sysmld)"), "{args}:\n{doc}");
        assert!(
            doc.contains("](../../"),
            "{args}: link is relative to docs/dodaf\n{doc}"
        );
        assert!(!doc.contains("](images/"), "{args}:\n{doc}");
    }
}

#[test]
fn diagram_links_svg_links_no_diagram() {
    let doc = dodaf_document(json!({"diagramLinks": "svg"}));
    assert!(!doc.contains(".sysmld"), "{doc}");
}

#[test]
fn live_ov5b_and_sv4_links_carry_the_view_caption_without_images() {
    let doc = dodaf_document(json!({}));
    for (link, caption) in [
        ("![OV-5b](", "_OV-5b: flow of the operational activity "),
        ("![SV-4](", "_SV-4: the system functions"),
    ] {
        let at = doc.find(link).unwrap_or_else(|| panic!("{link}:\n{doc}"));
        let rest = &doc[at..];
        let next = rest[link.len()..]
            .find("![")
            .map_or(rest.len(), |i| i + link.len());
        assert!(
            rest[..next].contains(caption),
            "{link} has no caption:\n{doc}"
        );
    }
}

const SCENARIOS: &str = r#"package Cli {
  part def Impl;
  part impl : Impl;
  requirement <'CLI-04'> ExitCodes {
    doc /* The exit code SHALL tell a script what went wrong. */
    verification <'CLI-04.1'> UnknownOption {
      doc /* WHEN an unknown option is given THEN the exit code is 2 */
      @VerificationMethod { kind = VerificationMethodKind::test; }
      @CodeRef { path = "crates/sysml-cli/tests/exit.rs"; symbol = "unknown_option_exits_2"; 'language' = "rust"; }
      objective { verify ExitCodes; }
    }
  }
  requirement <'CLI-05'> Quiet {
    doc /* Quiet SHALL print nothing. */
    verification <'CLI-05.1'> NoMethod {
      doc /* WHEN quiet is given THEN nothing is printed */
      objective { verify Quiet; }
    }
  }
  requirement <'CLI-06'> Help;
  verification def MethodDef { @VerificationMethod { kind = VerificationMethodKind::inspect; } }
  verification <'V1'> Elsewhere : MethodDef { objective { verify Help; } }
  satisfy ExitCodes by impl;
  satisfy Quiet by impl;
  satisfy Help by impl;
}
"#;

#[test]
fn document_shows_a_case_inside_a_requirement_as_a_scenario() {
    let p = project(SCENARIOS);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_requirements_document",
        &json!({"package": "Cli"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let t = out.result.text;
    assert!(
        t.contains("- **CLI-04.1 UnknownOption** <!-- qn: Cli::ExitCodes::UnknownOption -->"),
        "{t}"
    );
    assert!(
        t.contains("  WHEN an unknown option is given THEN the exit code is 2"),
        "{t}"
    );
    assert!(
        t.contains("  Method: test; test: crates/sysml-cli/tests/exit.rs unknown_option_exits_2"),
        "{t}"
    );
    assert!(t.contains("  Method: none"), "{t}");
    // Not named a second time; a case that stands elsewhere is only named.
    assert!(!t.contains("Verified by: UnknownOption"), "{t}");
    assert!(t.contains("- Verified by: Elsewhere"), "{t}");
}

#[test]
fn matrix_says_no_method_when_no_case_names_one() {
    let p = project(SCENARIOS);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "Cli"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let rows = v["rows"].as_array().unwrap();
    let row = |id: &str| rows.iter().find(|r| r["id"] == id).unwrap();
    assert_eq!(row("CLI-04")["status"], "covered", "{v}");
    assert_eq!(row("CLI-05")["status"], "no method", "{v}");
    // The method of the definition of the case counts.
    assert_eq!(row("CLI-06")["status"], "covered", "{v}");
    assert_eq!(v["summary"]["noMethod"], 1, "{v}");
    assert_eq!(v["summary"]["covered"], 2, "{v}");
}

/// The same model and statuses as in `src/requirements/matrix.test.ts`.
#[test]
fn matrix_needs_a_method_on_every_scenario() {
    let p = project(
        r#"package Cli {
    part def Impl; part impl : Impl;
    requirement <'TWO'> two {
      verification t1 { @VerificationMethod { kind = VerificationMethodKind::test; } objective { verify two; } }
      verification t2 { objective { verify two; } }
    }
    requirement <'MIX'> mix {
      verification m1 { objective { verify mix; } }
      requirement <'KID'> kid;
    }
    requirement <'OUT'> outer;
    requirement <'BARE'> bare;
    requirement <'LOOSE'> loose { verification l1; }
    verification e1 { @VerificationMethod { kind = VerificationMethodKind::demo; } objective { verify mix; verify outer; verify loose; } }
    verification e2 { objective { verify outer; verify bare; } }
    satisfy two by impl; satisfy mix by impl; satisfy outer by impl; satisfy bare by impl; satisfy loose by impl;
  }"#,
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "Cli"}),
    );
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let got: Vec<(&str, &str)> = v["rows"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| (r["id"].as_str().unwrap(), r["status"].as_str().unwrap()))
        .collect();
    assert_eq!(
        got,
        [
            ("TWO", "no method"),
            ("MIX", "no method"),
            ("KID", "no method"),
            ("OUT", "covered"),
            ("BARE", "no method"),
            ("LOOSE", "no method"),
        ]
    );
    assert_eq!(v["summary"]["noMethod"], 5, "{v}");
}

/// The text of a scenario can be written when it has none and its objective comes first (D274).
#[test]
fn documentation_goes_before_the_objective_of_a_verification_case() {
    for (body, want) in [
        (
            "objective { verify r; }",
            "doc /* WHEN a THEN b */ objective { verify r; }",
        ),
        (
            "\n      objective o { verify r; }\n    ",
            "\n      doc /* WHEN a THEN b */\n      objective o { verify r; }\n    ",
        ),
    ] {
        let text = format!(
            "package P {{\n  requirement r {{\n    verification v {{ {body} }}\n  }}\n}}\n"
        );
        let p = project(&text);
        let ctx = ToolContext {
            project: &p,
            trusted: true,
        };
        let out = call(
            &ctx,
            "sysml_set_element_properties",
            &json!({"element": "P::r::v", "documentation": "WHEN a THEN b"}),
        );
        assert!(!out.result.is_error, "{}", out.result.text);
        let plan = out.plan.unwrap();
        let after = apply_edits(&text, &plan.edits.iter().collect::<Vec<_>>()).unwrap();
        assert_eq!(after, text.replace(body, want));
    }
}

const PLANNED: &str = r#"package Pl {
    private import ScalarValues::*;
    item def Artifact { attribute path : String; attribute role : String; }
    requirement def Risky { attribute risk : String; attribute other : String = "fallback"; }
    item sch : Artifact {
        attribute :>> path = "a/b.json";
        attribute :>> role = "contract";
        @StatusInfo { status = StatusKind::tbc; }
    }
    requirement <'PL-1'> New : Risky {
        doc /* The new text. */
        @StatusInfo { status = StatusKind::open; }
        @Rationale { text = "Because \"x\" and a \\ slash."; }
        @Issue { text = "Who decides?"; }
        attribute :>> risk = "high";
        verification <'PL-1.1'> Case { doc /* WHEN a THEN b */ @StatusInfo { status = StatusKind::open; } @Rationale { text = "not yet"; } }
        requirement Kid;
        requirement Built { @StatusInfo { status = StatusKind::done; } }
    }
    requirement Finished { @StatusInfo { status = StatusKind::done; } }
    metadata Rationale about New { text = "Second reason."; }
    dependency from New to sch;
    requirement <'PL-2'> Old { doc /* The old text. */ }
    part impl;
    satisfy Old by impl;
}
"#;

fn planned_call(tool: &str, args: serde_json::Value) -> String {
    let p = project(PLANNED);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, tool, &args);
    assert!(!out.result.is_error, "{}", out.result.text);
    out.result.text
}

#[test]
fn get_element_returns_annotation_values_unquoted_and_attributes() {
    let t = planned_call("sysml_get_element", json!({"qualifiedName": "Pl::New"}));
    let v: serde_json::Value = serde_json::from_str(&t).unwrap();
    let e = &v["elements"][0];
    let notes = e["annotations"].as_array().unwrap();
    assert_eq!(notes[0]["name"], "StatusInfo", "{t}");
    assert_eq!(notes[0]["values"]["status"], "open", "{t}");
    assert_eq!(
        notes[1]["values"]["text"], "Because \"x\" and a \\ slash.",
        "{t}"
    );
    // Several annotations; the `about` form names its element too.
    assert_eq!(notes[2]["name"], "Issue", "{t}");
    assert_eq!(notes[3]["about"], true, "{t}");
    assert_eq!(notes[3]["values"]["text"], "Second reason.", "{t}");
    assert_eq!(e["attributes"]["risk"], "high", "{t}");
    // The names stay as before.
    assert_eq!(
        e["metadata"],
        json!(["StatusInfo", "Rationale", "Issue"]),
        "{t}"
    );
}

#[test]
fn get_element_names_an_annotation_without_values_as_before() {
    let p = project("package A { metadata def Tag; part x { @Tag; } part y { #Tag part z; } }");
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_get_element", &json!({"qualifiedName": "A::x"}));
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    assert_eq!(v["elements"][0]["metadata"], json!(["Tag"]));
    assert!(v["elements"][0].get("annotations").is_none());
    assert!(v["elements"][0].get("attributes").is_none());
}

#[test]
fn document_shows_status_reasons_attributes_artifacts_and_scenario_status() {
    let t = planned_call("sysml_read_requirements_document", json!({"package": "Pl"}));
    assert!(
        t.contains("**PL-1 New** (requirement, open) <!-- qn: Pl::New -->"),
        "{t}"
    );
    assert!(
        t.contains("- Rationale: Because \"x\" and a \\ slash."),
        "{t}"
    );
    assert!(t.contains("- Rationale: Second reason."), "{t}");
    assert!(t.contains("- Issue: Who decides?"), "{t}");
    assert!(t.contains("- risk: high"), "{t}");
    assert!(
        t.contains("- **sch** (contract, waits for approval) a/b.json <!-- qn: Pl::sch -->"),
        "{t}"
    );
    assert!(
        t.contains("- **PL-1.1 Case** <!-- qn: Pl::New::Case -->"),
        "{t}"
    );
    assert!(t.contains("  Rationale: not yet"), "{t}");
    // A child has the status of its owner; `done` is said only below one that is not done.
    assert!(t.contains("**Kid** (requirement, open)"), "{t}");
    assert!(t.contains("**Built** (requirement, done)"), "{t}");
    assert!(t.contains("**Finished** (requirement) "), "{t}");
    // A default stands at the definition that gives it, not at each usage.
    assert_eq!(t.matches("- other: fallback").count(), 1, "{t}");
    // An element without any of them looks as before.
    assert!(
        t.contains("**PL-2 Old** (requirement) <!-- qn: Pl::Old -->"),
        "{t}"
    );
    assert!(!t.contains("Status"), "{t}");
}

#[test]
fn matrix_counts_an_open_requirement_neither_covered_nor_a_gap() {
    let mut src = String::from("package M {\n");
    for i in 1..=12 {
        src.push_str(&format!(
            "requirement <'M-{i}'> R{i} {{ verification V{i} {{ @VerificationMethod {{ kind = VerificationMethodKind::test; }} objective {{ verify R{i}; }} }} }}\n part p{i};\n satisfy R{i} by p{i};\n"
        ));
    }
    src.push_str("requirement <'M-13'> Open1 { @StatusInfo { status = StatusKind::open; } }\n}\n");
    let p = project(&src);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "M"}),
    );
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let row = |id: &str| {
        v["rows"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r["id"] == id)
            .unwrap()
            .clone()
    };
    assert_eq!(row("M-13")["status"], "open", "{v}");
    assert_eq!(row("M-1")["status"], "covered", "{v}");
    assert_eq!(v["summary"]["open"], 1, "{v}");
    assert_eq!(v["summary"]["covered"], 12, "{v}");
    assert_eq!(v["summary"]["notSatisfied"], 0, "{v}");
    assert_eq!(v["summary"]["percentCovered"], 100, "{v}");
    assert_eq!(v["summary"]["total"], 13, "{v}");
}

#[test]
fn matrix_definition_with_only_open_usages_is_open() {
    let open = "{ @StatusInfo { status = StatusKind::open; } }";
    let p = project(&format!(
        "package M {{ requirement def <'M-1'> All; requirement def <'M-2'> Some; requirement def <'M-3'> None; requirement a : All {open} requirement b : All {open} requirement c : Some {open} requirement d : Some; }}"
    ));
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "M"}),
    );
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let status = |id: &str| {
        v["rows"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r["id"] == id)
            .unwrap()["status"]
            .clone()
    };
    assert_eq!(status("M-1"), "open", "{v}");
    assert_eq!(status("M-2"), "not satisfied", "{v}");
    assert_eq!(status("M-3"), "not satisfied", "{v}");
    assert_eq!(v["summary"]["open"], 4, "{v}");
    assert_eq!(v["summary"]["notSatisfied"], 3, "{v}");
}

#[test]
fn an_open_definition_is_open_in_matrix_document_and_element() {
    // The same model as "an open definition is open everywhere" in src/requirements/planning.test.ts.
    let open = "{ @StatusInfo { status = StatusKind::open; } }";
    let p = project(&format!(
        "package M {{ requirement def All {{ requirement part1; }} requirement def Outer {{ requirement inner : All; }} requirement a : All {open} requirement b : Outer {open} requirement def Built {{ @StatusInfo {{ status = StatusKind::done; }} }} requirement c : Built {open} requirement def Loop {{ requirement l : Loop; }} }}"
    ));
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let read = |tool: &str| call(&ctx, tool, &json!({"package": "M"})).result.text;
    let v: serde_json::Value =
        serde_json::from_str(&read("sysml_read_verification_matrix")).unwrap();
    let document = read("sysml_read_requirements_document");
    for (qn, status) in [
        ("M::All", "open"),
        ("M::All::part1", "open"),
        ("M::Outer", "open"),
        ("M::Outer::inner", "open"),
        ("M::Built", "not satisfied"),
        ("M::Loop", "not satisfied"),
        ("M::Loop::l", "not satisfied"),
    ] {
        let rows = v["rows"].as_array().unwrap();
        let row = rows.iter().find(|r| r["qn"] == qn).unwrap();
        assert_eq!(row["status"], status, "{qn} {v}");
        let name = qn.rsplit("::").next().unwrap();
        let head = document
            .lines()
            .find(|l| l.contains(&format!("**{name}**")))
            .unwrap();
        assert_eq!(head.contains("open"), status == "open", "{head}");
    }
    let reason = "every usage of the definition is open";
    assert_eq!(
        element(&p, "M::All::part1")["inheritedStatus"],
        json!({"status": "open", "from": "M::All", "reason": reason})
    );
    assert_eq!(
        element(&p, "M::Outer")["inheritedStatus"],
        json!({"status": "open", "from": "M::Outer", "reason": reason})
    );
    for qn in ["M::Built", "M::Loop", "M::a"] {
        assert!(element(&p, qn).get("inheritedStatus").is_none(), "{qn}");
    }
}

#[test]
fn matrix_open_comes_from_the_nearest_owner_with_a_status() {
    let p = project(
        "package M { package Planned { @StatusInfo { status = StatusKind::open; } requirement <'M-1'> A; requirement <'M-2'> B { @StatusInfo { status = StatusKind::done; } } } }",
    );
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "M"}),
    );
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let row = |id: &str| {
        v["rows"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r["id"] == id)
            .unwrap()
            .clone()
    };
    assert_eq!(row("M-1")["status"], "open", "{v}");
    assert_eq!(row("M-2")["status"], "not satisfied", "{v}");
}

/// The same model as `VALUES` in src/requirements/planning.test.ts.
const VALUES: &str = r#"package V {
    private import ScalarValues::*;
    enum def Level { low; high; }
    metadata def Note { attribute text : String; attribute symbol : String; attribute n : Real; attribute 'my key' : String; }
    item def Artifact { attribute path : String; attribute role : String; }
    part def Route { attribute path; attribute role : String; }
    attribute way = 3;
    part x {
        /* a comment */ @Note /* another } */ {
            text = "a \"quoted\" text\nof two lines; with } and = and // no comment";
            :>> symbol = "crates::core::check";
            attribute :>> n : Real = 5 [kg];
            'my key' = "k";
        }
        metadata note : Note { text = ("a", "b::c"); n = 2 * (3 + 4); }
        @StatusInfo { status = StatusKind::tbc; }
        attribute level : Level = Level::high;
        attribute quoted = "Level::high";
        attribute mass = 1.5 [kg];
        attribute sum = 1 + 2 * 3;
        attribute empty : String;
    }
    part 'a b' { @StatusInfo { status = StatusKind::open; } part inner { part deep; } }
    metadata Rationale about 'a b'::inner, x { text = "for two"; }
    item f : Artifact { attribute :>> path = "a.json"; attribute :>> role = "contract"; }
    item g : Artifact { attribute :>> path = "b.html"; attribute :>> role = "design"; @StatusInfo { status = StatusKind::done; } }
    part road : Route { attribute :>> path = way; attribute :>> role = "x"; }
    requirement r1;
    requirement r2;
    requirement r3;
    dependency from r1, r2 to f, g;
    dependency 'to do' from r3 to road;
}
"#;

fn element(p: &Project, qn: &str) -> serde_json::Value {
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_get_element", &json!({"qualifiedName": qn}));
    assert!(!out.result.is_error, "{}", out.result.text);
    serde_json::from_str::<serde_json::Value>(&out.result.text).unwrap()["elements"][0].clone()
}

#[test]
fn get_element_reads_each_kind_of_value() {
    let p = project(VALUES);
    let x = element(&p, "V::x");
    assert_eq!(
        x["annotations"],
        json!([
            {"name": "Note", "values": {
                "text": "a \"quoted\" text\nof two lines; with } and = and // no comment",
                "symbol": "crates::core::check", "n": "5 [kg]", "my key": "k"}},
            {"name": "Note", "values": {"text": "(\"a\", \"b::c\")", "n": "2 * (3 + 4)"}},
            {"name": "StatusInfo", "values": {"status": "tbc"}},
            {"name": "Rationale", "about": true, "values": {"text": "for two"}}
        ])
    );
    assert_eq!(
        x["attributes"],
        json!({"level": "high", "quoted": "Level::high", "mass": "1.5 [kg]", "sum": "1 + 2 * 3"})
    );
    assert!(x.get("inheritedStatus").is_none());
    // An owner's status holds for what has none.
    let deep = element(&p, "V::'a b'::inner::deep");
    assert_eq!(
        deep["inheritedStatus"],
        json!({"status": "open", "from": "V::'a b'"})
    );
    let inner = element(&p, "V::'a b'::inner");
    assert_eq!(inner["annotations"][0]["values"]["text"], "for two");
}

#[test]
fn get_element_lists_the_files_of_every_client_of_a_dependency() {
    let p = project(VALUES);
    let files = json!([
        {"qualifiedName": "V::f", "role": "contract", "path": "a.json"},
        {"qualifiedName": "V::g", "role": "design", "path": "b.html", "status": "done"}
    ]);
    assert_eq!(element(&p, "V::r1")["artifacts"], files);
    assert_eq!(element(&p, "V::r2")["artifacts"], files);
    // An ordinary part whose `path` is not a text is no file.
    assert!(element(&p, "V::r3").get("artifacts").is_none());
}

/// The same model as `CAPABILITY` in src/requirements/planning.test.ts.
const CAPABILITY: &str = r#"package C {
    requirement def Cap {
        requirement a;
        requirement b { @StatusInfo { status = StatusKind::open; } }
    }
    requirement group { requirement c : Limit; requirement d : Limit { @StatusInfo { status = StatusKind::open; } } }
    requirement def Limit;
    requirement planned { requirement e { @StatusInfo { status = StatusKind::open; } } }
    part p;
    satisfy Cap::a by p;
    satisfy group::c by p;
    satisfy planned::e by p;
}
"#;

#[test]
fn matrix_open_requirement_does_not_leave_its_owner_or_definition_partly_satisfied() {
    let p = project(CAPABILITY);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_read_verification_matrix",
        &json!({"package": "C"}),
    );
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let rows: Vec<(String, String)> = v["rows"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| {
            (
                r["qn"].as_str().unwrap().to_string(),
                r["status"].as_str().unwrap().to_string(),
            )
        })
        .collect();
    let want = [
        ("C::Cap", "no verification"),
        ("C::Cap::a", "no verification"),
        ("C::Cap::b", "open"),
        ("C::group", "no verification"),
        ("C::group::c", "no verification"),
        ("C::group::d", "open"),
        ("C::Limit", "no verification"),
        ("C::planned", "not satisfied"),
        ("C::planned::e", "open"),
    ];
    assert_eq!(
        rows,
        want.map(|(a, b)| (a.to_string(), b.to_string())),
        "{v}"
    );
}
