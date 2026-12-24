//! Documentation added to an element whose first member starts with a prefix keyword goes in front
//! of the keyword, not between it and the member (#1053).

use super::tests::{id_of, project, text_after};
use super::*;

/// (source, owner, the first member as written)
const CASES: &[(&str, &str, &str)] = &[
    (
        "package T {\n    calc def C {\n        return x : ScalarValues::Integer;\n    }\n}\n",
        "T::C",
        "return x : ScalarValues::Integer;",
    ),
    (
        "package T {\n    action def A {\n        then action b;\n    }\n}\n",
        "T::A",
        "then action b;",
    ),
    (
        "package T {\n    action def A {\n        first start;\n        then action b;\n    }\n}\n",
        "T::A",
        "first start;",
    ),
    (
        "package T {\n    state def S {\n        entry action e;\n    }\n}\n",
        "T::S",
        "entry action e;",
    ),
    (
        "package T {\n    state def S {\n        do action d;\n    }\n}\n",
        "T::S",
        "do action d;",
    ),
    (
        "package T {\n    state def S {\n        exit action x;\n    }\n}\n",
        "T::S",
        "exit action x;",
    ),
    (
        "package T {\n    requirement def R {\n        subject s : T::P;\n    }\n    part def P;\n}\n",
        "T::R",
        "subject s : T::P;",
    ),
    (
        "package T {\n    verification def V {\n        objective o { }\n    }\n}\n",
        "T::V",
        "objective o { }",
    ),
    // The keyword on the line before, and a comment between it and the member.
    (
        "package T {\n    calc def C {\n        return\n        x;\n    }\n}\n",
        "T::C",
        "return\n        x;",
    ),
    (
        "package T {\n    calc def C {\n        return /* why */ x;\n    }\n}\n",
        "T::C",
        "return /* why */ x;",
    ),
    (
        "package T {\n    action def A {\n        then private action b;\n    }\n}\n",
        "T::A",
        "then private action b;",
    ),
    // On one line.
    (
        "package T { calc def C { return x : ScalarValues::Integer; } }\n",
        "T::C",
        "return x : ScalarValues::Integer;",
    ),
];

fn set_doc(src: &str, owner: &str, text: Option<&str>) -> Result<String, String> {
    text_after(src, |p| Op::SetDocumentation {
        id: id_of(p, owner),
        documentation: text.map(String::from),
    })
}

#[test]
fn documentation_goes_in_front_of_a_prefix_keyword() {
    for (src, owner, member) in CASES {
        let out = set_doc(src, owner, Some("About")).unwrap_or_else(|e| panic!("{member}: {e}"));
        let doc_at = out
            .find("doc /*")
            .unwrap_or_else(|| panic!("{member}: {out}"));
        let member_at = out
            .find(member)
            .unwrap_or_else(|| panic!("{member}: {out}"));
        assert!(
            doc_at < member_at,
            "doc must come before `{member}`:\n{out}"
        );
        // Between the doc and the member there is only white space: the prefix is not split.
        let between = &out[doc_at..member_at];
        assert_eq!(
            between.matches("*/").count(),
            1,
            "`{member}` was split:\n{out}"
        );
        assert!(
            between[between.find("*/").unwrap() + 2..].trim().is_empty(),
            "`{member}` was split:\n{out}"
        );
        // The text still parses as the same model: the member is still a member of the owner.
        let p = project(&[("a.sysml", out.as_str())]);
        let kids = p.docs[0]
            .tree
            .elements
            .iter()
            .filter(|e| e.kind == "doc")
            .count();
        assert_eq!(kids, 1, "{out}");
        // Undo: removing the documentation gives the source back.
        let back = set_doc(&out, owner, None).unwrap_or_else(|e| panic!("{member}: {e}\n{out}"));
        assert_eq!(&back, src, "{member}");
    }
}

/// The body of `O` after an operation on its member `m`, or the refusal.
fn after(kind: &str, body: &str, op: impl FnOnce(String, String) -> Op) -> Result<String, String> {
    let src = format!("package T {{\n{kind} O {{\n{body}\n}}\n{kind} Q {{\nattribute q;\n}}\n}}\n");
    let out = text_after(&src, |p| op(id_of(p, "T::O::m"), id_of(p, "T::Q")))?;
    Ok(out
        .strip_prefix(&format!("package T {{\n{kind} O {{\n"))
        .unwrap()
        .trim_end()
        .to_string())
}

fn with_q(kind: &str, o: &str, q: &str) -> Result<String, String> {
    Ok(format!("{o}\n}}\n{kind} Q {{\nattribute q;{q}\n}}\n}}"))
}

fn duplicate(id: String, owner: Option<String>) -> Op {
    Op::Duplicate {
        ids: vec![id],
        owner,
        with_contents: Some(true),
        with_references: Some(true),
        name: None,
    }
}

fn visibility(id: String, v: Option<&str>) -> Op {
    Op::SetVisibility {
        id,
        visibility: v.map(String::from),
    }
}

fn move_to(id: String, owner: Option<String>) -> Op {
    Op::MoveMember {
        id,
        owner,
        position: Some("end".into()),
        after: None,
        before: None,
    }
}

#[test]
fn a_step_after_then_is_deleted_whole_copied_without_it_and_not_moved() {
    let k = "action def";
    // The member as written, and with a visibility keyword (which stands after `then`).
    for (m, public) in [
        ("then action m;", "then public action m;"),
        ("then\naction m;", "then\npublic action m;"),
        (
            "then /* why */ action m;",
            "then /* why */ public action m;",
        ),
        ("then // why\naction m;", "then // why\npublic action m;"),
        ("then private action m;", "then public action m;"),
    ] {
        let body = format!("action a;\n{m}\nthen action b;\nthen private action c;");
        let del = after(k, &body, |id, _| Op::Delete { id });
        let chain = "action a;\nthen action b;\nthen private action c;";
        assert_eq!(del, with_q(k, chain, ""), "{m}");
        // The delete of the editor also takes the `then` of the next step away.
        let del = after(k, &body, |id, _| Op::DeleteBehavior { id });
        let cut = "action a;\naction b;\nthen private action c;";
        assert_eq!(del, with_q(k, cut, ""), "{m}");
        let vis = after(k, &body, |id, _| visibility(id, Some("public")));
        assert_eq!(vis, with_q(k, &body.replace(m, public), ""), "{m}");
        // A copy at the end does not follow the last step.
        let v = if m.contains("private") {
            "private "
        } else {
            ""
        };
        let copy = format!("\n{v}action m_copy;");
        let dup = after(k, &body, |id, _| duplicate(id, None));
        assert_eq!(dup, with_q(k, &format!("{body}{copy}"), ""), "{m}");
        let dup = after(k, &body, |id, q| duplicate(id, Some(q)));
        assert_eq!(dup, with_q(k, &body, &copy), "{m}");
        for to_q in [false, true] {
            let moved = after(k, &body, |id, q| move_to(id, to_q.then_some(q)));
            let why = moved.unwrap_err();
            assert!(why.contains("starts with `then`"), "{m}: {why}");
        }
    }
    // The next step loses its `then` also when it has a visibility keyword.
    let del = after(
        k,
        "action a;\naction m;\nthen private action c;",
        |id, _| Op::DeleteBehavior { id },
    );
    assert_eq!(del, with_q(k, "action a;\nprivate action c;", ""));
}

#[test]
fn a_result_moves_and_is_deleted_with_its_return() {
    let k = "calc def";
    for (m, public) in [
        ("return m = 1;", "public return m = 1;"),
        ("return\nm = 1;", "public return\nm = 1;"),
        ("return /* why */ m = 1;", "public return /* why */ m = 1;"),
        ("return // why\nm = 1;", "public return // why\nm = 1;"),
        ("private return m = 1;", "public return m = 1;"),
    ] {
        let body = format!("in a;\n{m}\nattribute w;");
        let del = after(k, &body, |id, _| Op::Delete { id });
        assert_eq!(del, with_q(k, "in a;\nattribute w;", ""), "{m}");
        let moved = after(k, &body, |id, _| move_to(id, None));
        assert_eq!(moved, with_q(k, &format!("in a;\nattribute w;\n{m}"), ""));
        let moved = after(k, &body, |id, q| move_to(id, Some(q)));
        assert_eq!(moved, with_q(k, "in a;\nattribute w;", &format!("\n{m}")));
        let vis = after(k, &body, |id, _| visibility(id, Some("public")));
        assert_eq!(vis, with_q(k, &body.replace(m, public), ""), "{m}");
        // A calculation has one result, so a copy is an ordinary member.
        let dup = after(k, &body, |id, _| duplicate(id, None));
        assert_eq!(dup, with_q(k, &format!("{body}\nm_copy = 1;"), ""), "{m}");
    }
    let vis = after(k, "private return m;", |id, _| visibility(id, None));
    assert_eq!(vis, with_q(k, "return m;", ""));
}

#[test]
fn the_ends_of_a_succession_and_the_action_of_a_transition_are_not_taken_apart() {
    let body = "action a;\naction b;\nsuccession m first a then b;";
    let del = after("action def", body, |id, _| Op::Delete { id });
    assert_eq!(del, with_q("action def", "action a;\naction b;", ""));
    let body = "entry; then s;\nstate s;\nstate t;\ntransition m first s do action x then t;";
    let del = after("state def", body, |id, _| Op::Delete { id });
    let rest = "entry; then s;\nstate s;\nstate t;";
    assert_eq!(del, with_q("state def", rest, ""));
}
