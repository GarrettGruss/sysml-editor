//! Unit tests of the batch 3 requirements operations (tagging, requirement parts, requirements editor).

use super::tests::{id_of, project, text_after};
use super::*;
use serde_json::{json, Value};

fn run(src: &str, f: impl FnOnce(&Project) -> Value) -> Result<String, String> {
    text_after(src, |p| serde_json::from_value(f(p)).unwrap())
}

fn plan_of(src: &str, f: impl FnOnce(&Project) -> Value) -> PlanResult {
    let p = project(&[("a.sysml", src)]);
    let op: Op = serde_json::from_value(f(&p)).unwrap();
    p.plan(&op)
}

fn refusal(src: &str, f: impl FnOnce(&Project) -> Value) -> String {
    plan_of(src, f).unwrap_err().refused
}

/// The ID of the n-th member of `kind` of the element `qn`.
fn child(p: &Project, qn: &str, kind: &str, n: usize) -> String {
    let e = p.eid_of_id(&id_of(p, qn)).unwrap();
    let doc = p.doc_of(e).unwrap();
    let c = doc.tree.elements[e.el as usize]
        .children
        .iter()
        .copied()
        .filter(|&c| doc.tree.elements[c].kind == kind)
        .nth(n)
        .unwrap();
    doc.ids[c].clone()
}

const PARTS: &str = "package P {\n    part def Person;\n    part owner : Person;\n    attribute weight;\n    concern def Safety;\n    requirement def Mass { doc /* Light. */ }\n    requirement mass : Mass;\n    concern c1;\n}\n";

#[test]
fn constraints_get_a_name_and_an_expression() {
    let out = run(PARTS, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require", "expression": "true"})
    })
    .unwrap();
    assert!(
        out.contains("require constraint required { true }"),
        "{out}"
    );
    let out = run(PARTS, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::mass"), "which": "assume", "name": "dry"})
    })
    .unwrap();
    assert!(out.contains("assume constraint dry { }"), "{out}");
}

#[test]
fn a_second_constraint_gets_a_free_name_and_bad_ones_are_refused() {
    let once = run(PARTS, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require"})
    })
    .unwrap();
    let twice = run(&once, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require"})
    })
    .unwrap();
    assert!(twice.contains("required2"), "{twice}");
    let clash = refusal(
        &once,
        |p| json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require", "name": "required"}),
    );
    assert!(clash.contains("already"));
    let not_req = refusal(
        PARTS,
        |p| json!({"op": "addRequirementConstraint", "id": id_of(p, "P::owner"), "which": "require"}),
    );
    assert!(not_req.contains("requirement"));
}

#[test]
fn an_expression_cannot_close_the_constraint() {
    for e in [
        "true } part injected; constraint z { true",
        "a }",
        "{ b",
        "x \n y",
        "true */ }",
        "{ { }",
    ] {
        let r = plan_of(
            PARTS,
            |p| json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require", "expression": e}),
        );
        assert!(r.is_err(), "{e}");
    }
    let ok = run(PARTS, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require", "expression": "x == \"}\" and { y }"})
    })
    .unwrap();
    assert!(ok.contains("{ x == \"}\" and { y } }"), "{ok}");
}

#[test]
fn stakeholders_refer_to_a_part_usage() {
    let out = run(PARTS, |p| {
        json!({"op": "addStakeholder", "id": id_of(p, "P::mass"), "partUsage": id_of(p, "P::owner")})
    })
    .unwrap();
    assert!(out.contains("stakeholder ownerRole ::> owner;"), "{out}");
    let out = run(PARTS, |p| {
        json!({"op": "addStakeholder", "id": id_of(p, "P::c1"), "partUsage": id_of(p, "P::owner"), "name": "boss"})
    })
    .unwrap();
    assert!(out.contains("stakeholder boss ::> owner;"), "{out}");
    for (owner, part, want) in [
        ("P::mass", "P::Person", "part usage"),
        ("P::mass", "P::weight", "part usage"),
        ("P::owner", "P::owner", "requirement or a concern"),
    ] {
        let r = refusal(
            PARTS,
            |p| json!({"op": "addStakeholder", "id": id_of(p, owner), "partUsage": id_of(p, part)}),
        );
        assert!(r.contains(want), "{owner} {part}");
    }
}

#[test]
fn framed_concerns_may_be_typed() {
    let out = run(
        PARTS,
        |p| json!({"op": "addFramedConcern", "id": id_of(p, "P::mass")}),
    )
    .unwrap();
    assert!(out.contains("frame concern framed;"), "{out}");
    let out = run(PARTS, |p| {
        json!({"op": "addFramedConcern", "id": id_of(p, "P::Mass"), "name": "safe", "concern": id_of(p, "P::Safety")})
    })
    .unwrap();
    assert!(out.contains("frame concern safe : Safety;"), "{out}");
    let r = refusal(
        PARTS,
        |p| json!({"op": "addFramedConcern", "id": id_of(p, "P::mass"), "concern": id_of(p, "P::owner")}),
    );
    assert!(r.contains("concern definition"));
    let r = refusal(
        PARTS,
        |p| json!({"op": "addFramedConcern", "id": id_of(p, "P::owner")}),
    );
    assert!(r.contains("requirement"));
}

#[test]
fn a_new_constraint_is_recorded_for_the_sidecar() {
    let plan = plan_of(PARTS, |p| {
        json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "assume", "name": "dry"})
    })
    .unwrap();
    assert_eq!(
        plan.sidecar,
        vec![SidecarChange::Create {
            owner: plan.affected_ids[0].clone(),
            kind: "assume constraint".into(),
            name: Some("dry".into())
        }]
    );
}

const TAGS: &str = "package P {\n    metadata def Vision { attribute text : ScalarValues::String; attribute level : ScalarValues::Integer; }\n    metadata def Cap;\n    item def D;\n    part def Q;\n    part def Plain;\n    part def Tagged { doc /* x */ }\n    part w { part p1 : Q; part p2 : Q; }\n    attribute id;\n    attribute n = 1;\n}\n";

#[test]
fn metadata_is_added_as_annotation_and_hash_tag() {
    // Pairs keep their order whatever reader produced the JSON.
    let out = run(TAGS, |p| {
        json!({"op": "addMetadata", "id": id_of(p, "P::Tagged"), "specs": [
            {"name": "Vision", "values": [["text", "say \"hi\""], ["level", 2]]},
            {"name": "Cap", "hash": true}]})
    })
    .unwrap();
    assert!(
        out.contains("@Vision { text = \"say \\\"hi\\\"\"; level = 2; }"),
        "{out}"
    );
    assert!(out.contains("#Cap part def Tagged"), "{out}");
    let out = run(
        TAGS,
        |p| json!({"op": "addMetadata", "id": id_of(p, "P::Plain"), "specs": [{"name": "Cap"}]}),
    )
    .unwrap();
    assert!(
        out.contains("part def Plain {\n        @Cap;\n    }"),
        "{out}"
    );
}

#[test]
fn metadata_refusals() {
    let tagged = run(TAGS, |p| {
        json!({"op": "addMetadata", "id": id_of(p, "P::Plain"), "specs": [{"name": "Cap", "hash": true}]})
    })
    .unwrap();
    let dup = refusal(
        &tagged,
        |p| json!({"op": "addMetadata", "id": id_of(p, "P::Plain"), "specs": [{"name": "Cap"}]}),
    );
    assert!(dup.contains("already has"));
    for specs in [
        json!([{"name": "Nope"}]),
        json!([{"name": "Vision", "hash": true, "values": {"text": "x"}}]),
        json!([{"name": "D"}]),
        json!([{"name": "Cap"}, {"name": "Cap"}]),
        json!([{"name": "Vision", "values": {"text": {"raw": "a; b"}}}]),
        json!([]),
    ] {
        let r = plan_of(
            TAGS,
            |p| json!({"op": "addMetadata", "id": id_of(p, "P::Plain"), "specs": specs}),
        );
        assert!(r.is_err(), "{specs}");
    }
}

#[test]
fn metadata_is_removed_again() {
    let tagged = run(TAGS, |p| {
        json!({"op": "addMetadata", "id": id_of(p, "P::Tagged"), "specs": [
            {"name": "Vision", "values": [["text", "a"]]}, {"name": "Cap", "hash": true}]})
    })
    .unwrap();
    let remove = |p: &Project| json!({"op": "removeMetadata", "id": id_of(p, "P::Tagged"), "names": ["@Vision", "#Cap"]});
    let plan = plan_of(&tagged, remove).unwrap();
    assert_eq!(plan.sidecar.len(), 1);
    let out = run(&tagged, remove).unwrap();
    assert!(!out.contains("@Vision") && !out.contains("#Cap"), "{out}");
    assert!(out.contains("part def Tagged"), "{out}");
    let none = refusal(
        &tagged,
        |p| json!({"op": "removeMetadata", "id": id_of(p, "P::Plain"), "names": ["Cap"]}),
    );
    assert!(none.contains("has no metadata"));
    let empty = plan_of(
        &tagged,
        |p| json!({"op": "removeMetadata", "id": id_of(p, "P::Plain"), "names": []}),
    );
    assert!(empty.is_err());
}

#[test]
fn metadata_goes_on_a_created_statement() {
    let with = |p: &Project, keyword: &str, specs: Value| {
        json!({"op": "withMetadata", "owner": id_of(p, "P::w"), "keyword": keyword, "specs": specs,
            "base": {"op": "connect", "owner": id_of(p, "P::w"), "a": {"id": id_of(p, "P::w::p1")}, "b": {"id": id_of(p, "P::w::p2")}}})
    };
    let out = run(TAGS, |p| {
        with(
            p,
            "connect",
            json!([{"name": "Vision", "values": [["text", "t"]]}]),
        )
    })
    .unwrap();
    assert!(
        out.contains("connect p1 to p2 {\n     @Vision { text = \"t\"; }\n }"),
        "{out}"
    );
    let out = run(TAGS, |p| {
        with(p, "connect", json!([{"name": "Cap", "hash": true}]))
    })
    .unwrap();
    assert!(out.contains("#Cap connect p1 to p2;"), "{out}");
    let wrong = refusal(TAGS, |p| {
        with(p, "flow", json!([{"name": "Cap", "hash": true}]))
    });
    assert!(wrong.contains("Could not place"));
}

#[test]
fn values_are_set_and_removed() {
    let set = |qn: &str, v: Value| {
        run(
            TAGS,
            |p| json!({"op": "setValue", "id": id_of(p, qn), "value": v}),
        )
    };
    assert!(set("P::id", json!("x"))
        .unwrap()
        .contains("attribute id = \"x\";"));
    assert!(set("P::id", json!(5))
        .unwrap()
        .contains("attribute id = 5;"));
    assert!(set("P::id", json!(true))
        .unwrap()
        .contains("attribute id = true;"));
    assert!(set("P::n", json!({"raw": "1 + 2"}))
        .unwrap()
        .contains("attribute n = 1 + 2;"));
    assert!(set("P::n", json!(null)).unwrap().contains("attribute n;"));
    assert!(set("P::id", json!(null)).is_err());
    assert!(set("P::n", json!({"raw": "a; b"})).is_err());
    assert!(set("P::Q", json!(1)).is_err());
}

const REQS: &str = "package P {\n    private import VerificationCases::*;\n    requirement def <'RD'> Spec;\n    requirement <'R1'> r1;\n    requirement <'R2'> r2;\n    part def Rig;\n    part rig;\n    verification def V {\n        objective {\n            verify r1;\n        }\n    }\n    verification def W;\n    satisfy r1 by rig;\n    #derivation connection {\n        end #original ::> r1;\n        end #derive ::> r2;\n    }\n    package Sec;\n    package Other;\n}\n";

#[test]
fn verify_in_an_existing_case_a_new_case_and_refusals() {
    let out = run(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::r2"), "to": id_of(p, "P::V")}),
    )
    .unwrap();
    assert!(out.contains("verify r1;\n            verify r2;"), "{out}");
    // A case without an objective gets one.
    let out = run(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::r2"), "to": id_of(p, "P::W")}),
    )
    .unwrap();
    assert!(
        out.contains(
            "verification def W {\n        objective {\n            verify r2;\n        }\n    }"
        ),
        "{out}"
    );
    let out = run(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::r2"), "create": "Check r2"}),
    )
    .unwrap();
    assert!(
        out.contains("verification 'Check r2' {\n        objective {\n            verify r2;\n        }\n    }"),
        "{out}"
    );
    let out = run(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::Spec"), "create": "CheckSpec"}),
    )
    .unwrap();
    assert!(out.contains("verify requirement : Spec;"), "{out}");
    let dup = refusal(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::r1"), "to": id_of(p, "P::V")}),
    );
    assert!(dup.contains("already verifies"));
    let bad = refusal(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::Rig"), "create": "X"}),
    );
    assert!(bad.contains("not a requirement"));
    let bad = refusal(
        REQS,
        |p| json!({"op": "verify", "requirement": id_of(p, "P::r2"), "to": id_of(p, "P::rig")}),
    );
    assert!(bad.contains("not a verification case"));
}

#[test]
fn verify_and_satisfy_statements_are_removed_with_their_keyword() {
    let out = run(REQS, |p| {
        let objective = child(p, "P::V", "objective", 0);
        let q = p.eid_of_id(&objective).unwrap();
        let doc = p.doc_of(q).unwrap();
        let v = doc.tree.elements[q.el as usize].children[0];
        json!({"op": "removeVerify", "id": doc.ids[v]})
    })
    .unwrap();
    assert!(
        !out.contains("verify r1") && out.contains("objective {\n        }"),
        "{out}"
    );
    let out = run(
        REQS,
        |p| json!({"op": "removeSatisfy", "id": child(p, "P", "satisfy", 0)}),
    )
    .unwrap();
    assert!(!out.contains("satisfy"), "{out}");
    assert!(plan_of(
        REQS,
        |p| json!({"op": "removeSatisfy", "id": id_of(p, "P::rig")})
    )
    .is_err());
    assert!(plan_of(
        REQS,
        |p| json!({"op": "removeVerify", "id": id_of(p, "P::rig")})
    )
    .is_err());
}

#[test]
fn derivations_are_added_to_and_removed() {
    // A new derivation between two requirements with no connection yet.
    let src = REQS.replace("    #derivation connection {\n        end #original ::> r1;\n        end #derive ::> r2;\n    }\n", "");
    let out = run(&src, |p| {
        json!({"op": "derivation", "original": id_of(p, "P::r1"), "derived": [id_of(p, "P::r2")]})
    })
    .unwrap();
    assert!(
        out.contains("#derivation connection {\n        end #original ::> r1;\n        end #derive ::> r2;\n    }"),
        "{out}"
    );
    assert!(
        out.contains("private import RequirementDerivation::*;"),
        "{out}"
    );
    // The same original in a package with a connection takes another end.
    let src3 = REQS.replace(
        "requirement <'R2'> r2;",
        "requirement <'R2'> r2;\n    requirement r3;",
    );
    let out = run(&src3, |p| {
        json!({"op": "derivation", "original": id_of(p, "P::r1"), "derived": [id_of(p, "P::r3")]})
    })
    .unwrap();
    assert!(
        out.contains("end #derive ::> r2;\n        end #derive ::> r3;"),
        "{out}"
    );
    for (orig, derived, want) in [
        ("P::r1", vec!["P::r1"], "itself"),
        ("P::r1", vec![], "at least one"),
        ("P::Spec", vec!["P::r2"], "requirement definition"),
        ("P::r1", vec!["P::r2", "P::r2"], "twice"),
        ("P::r1", vec!["P::r2"], "already derived"),
    ] {
        let r = refusal(REQS, |p| {
            let d: Vec<String> = derived.iter().map(|q| id_of(p, q)).collect();
            json!({"op": "derivation", "original": id_of(p, orig), "derived": d})
        });
        assert!(r.contains(want), "{orig} {derived:?}: {r}");
    }
    // Removal of the only derived requirement removes the whole connection.
    let out = run(REQS, |p| {
        json!({"op": "removeDerivation", "id": child(p, "P", "connection", 0), "derived": id_of(p, "P::r2")})
    })
    .unwrap();
    assert!(!out.contains("derivation"), "{out}");
    let out = run(
        REQS,
        |p| json!({"op": "removeDerivation", "id": child(p, "P", "connection", 0)}),
    )
    .unwrap();
    assert!(!out.contains("derivation"), "{out}");
    assert!(plan_of(
        REQS,
        |p| json!({"op": "removeDerivation", "id": id_of(p, "P::r1")})
    )
    .is_err());
}

#[test]
fn sections_and_paragraphs() {
    let out = run(
        REQS,
        |p| json!({"op": "addSection", "parent": id_of(p, "P"), "name": "New Part"}),
    )
    .unwrap();
    assert!(out.contains("    package 'New Part';\n}"), "{out}");
    let out = run(REQS, |p| {
        json!({"op": "addSection", "parent": id_of(p, "P"), "name": "Annex", "appendix": true, "before": id_of(p, "P::Other")})
    })
    .unwrap();
    assert!(
        out.contains("package Annex {\n        @Appendix;\n    }\n    package Other;"),
        "{out}"
    );
    assert!(
        out.contains("private import DocumentAnnotations::*;"),
        "{out}"
    );
    let out = run(REQS, |p| {
        json!({"op": "addSection", "parent": id_of(p, "P"), "name": "Mid", "after": id_of(p, "P::Sec")})
    })
    .unwrap();
    assert!(
        out.contains("package Sec;\n    package Mid;\n    package Other;"),
        "{out}"
    );
    let r = refusal(
        REQS,
        |p| json!({"op": "addSection", "parent": id_of(p, "P"), "name": "  "}),
    );
    assert!(r.contains("single line"));
    let r = refusal(
        REQS,
        |p| json!({"op": "addSection", "parent": id_of(p, "P"), "name": "Sec"}),
    );
    assert!(r.contains("already has"));
    let r = refusal(
        REQS,
        |p| json!({"op": "addSection", "parent": id_of(p, "P"), "name": "X", "after": id_of(p, "P::Sec"), "before": id_of(p, "P::Other")}),
    );
    assert!(r.contains("not both"));
    // The first paragraph is a doc after the imports, later ones are comments after the last paragraph.
    let out = run(
        REQS,
        |p| json!({"op": "addParagraph", "id": id_of(p, "P::Sec"), "body": "Scope.\nSecond line."}),
    )
    .unwrap();
    assert!(out.contains("package Sec {\n        doc /*\n"), "{out}");
    let out = run(
        REQS,
        |p| json!({"op": "addParagraph", "id": id_of(p, "P"), "body": "Intro."}),
    )
    .unwrap();
    assert!(
        out.contains("private import VerificationCases::*;\n    doc /* Intro. */"),
        "{out}"
    );
    assert!(plan_of(
        REQS,
        |p| json!({"op": "addParagraph", "id": id_of(p, "P"), "body": " \n "})
    )
    .is_err());
}
