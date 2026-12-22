//! Planner parity (D230): text the planner composes for a new element is already in the
//! formatter's layout, whether the owner has a body or ends in `;`.

use super::tests::{id_of, project, text_after};
use super::*;
use crate::format::{format_text, FormatOptions};
use crate::parser::Dialect;
use serde_json::{json, Value};

const SRC: &str = "package P {\n    part def Car;\n    part def Engine {\n        attribute mass : Real;\n    }\n    part car : Car;\n    requirement def Mass {\n        doc /* Light. */\n    }\n    requirement mass : Mass;\n    concern def Safety;\n    part def Person;\n    part owner : Person;\n}\n";

fn formatted(s: &str) -> String {
    format_text(s, Dialect::SysML, &FormatOptions::default()).unwrap()
}

fn check(name: &str, f: impl FnOnce(&Project) -> Value, bad: &mut Vec<String>) {
    match text_after(SRC, |p| serde_json::from_value(f(p)).unwrap()) {
        Err(e) => bad.push(format!("{name}: refused: {e}")),
        Ok(out) => {
            let f = formatted(&out);
            if f != out {
                bad.push(format!("{name}:\n--- planner\n{out}--- formatted\n{f}"));
            }
        }
    }
}

#[test]
fn the_source_is_formatted() {
    assert_eq!(formatted(SRC), SRC);
}

#[test]
fn planner_output_is_already_formatted() {
    let mut bad = Vec::new();
    let create = |owner: &'static str, kind: &'static str| {
        move |p: &Project| {
            json!({"op": "create", "owner": id_of(p, owner), "kind": kind, "name": "n1",
                   "type": "Real", "multiplicity": "0..1", "documentation": "A note.", "value": "3"})
        }
    };
    check("create in body", create("P", "attribute"), &mut bad);
    check(
        "create in `;` owner",
        create("P::Car", "attribute"),
        &mut bad,
    );
    check(
        "create plain",
        |p| json!({"op": "create", "owner": id_of(p, "P"), "kind": "part", "name": "plain"}),
        &mut bad,
    );
    for (label, owner) in [("body", "P"), ("`;`", "P::Car")] {
        check(
            &format!("addElement in {label}"),
            |p| {
                json!({"op": "addElement", "owner": id_of(p, owner), "kind": "attribute", "name": "n2",
                       "documentation": "Doc text.", "multiplicity": "1"})
            },
            &mut bad,
        );
        check(
            &format!("addMember in {label}"),
            |p| {
                json!({"op": "addMember", "owner": id_of(p, owner), "kind": "part", "name": "m1",
                       "documentation": "Doc text."})
            },
            &mut bad,
        );
        check(
            &format!("connect in {label}"),
            |p| {
                json!({"op": "connect", "owner": id_of(p, owner),
                       "a": {"id": id_of(p, "P::car")}, "b": {"id": id_of(p, "P::owner")}})
            },
            &mut bad,
        );
    }
    check(
        "constraint with expression",
        |p| json!({"op": "addRequirementConstraint", "id": id_of(p, "P::Mass"), "which": "require", "expression": "true"}),
        &mut bad,
    );
    check(
        "constraint empty on a usage",
        |p| json!({"op": "addRequirementConstraint", "id": id_of(p, "P::mass"), "which": "assume", "name": "dry"}),
        &mut bad,
    );
    check(
        "stakeholder",
        |p| json!({"op": "addStakeholder", "id": id_of(p, "P::mass"), "partUsage": id_of(p, "P::owner")}),
        &mut bad,
    );
    check(
        "framed concern",
        |p| json!({"op": "addFramedConcern", "id": id_of(p, "P::mass"), "concern": id_of(p, "P::Safety")}),
        &mut bad,
    );
    check(
        "duplicate",
        |p| json!({"op": "duplicate", "ids": [id_of(p, "P::Engine")], "name": "Engine2"}),
        &mut bad,
    );
    check(
        "section",
        |p| json!({"op": "addSection", "parent": id_of(p, "P::Mass"), "name": "Sec"}),
        &mut bad,
    );
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}
