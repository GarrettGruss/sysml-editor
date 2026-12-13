//! Unit tests of the batch 3 structural operations.

use super::tests::{id_of, project, text_after};
use super::*;

fn end_id(p: &Project, qn: &str) -> Option<End> {
    Some(End {
        id: Some(id_of(p, qn)),
        text: None,
    })
}

fn end_text(t: &str) -> Option<End> {
    Some(End {
        id: None,
        text: Some(t.into()),
    })
}

// ---- nest

#[test]
fn nest_moves_a_part_and_qualifies_references() {
    let src = "package T {\n\tpart def A;\n\tpart a : A;\n\tpart b { part inner; }\n\tpart c;\n\tconnect a to c;\n}\n";
    let out = text_after(src, |p| Op::Nest {
        id: id_of(p, "T::a"),
        owner: id_of(p, "T::b"),
    })
    .unwrap();
    assert!(out.contains("part b { part inner;"), "{out}");
    assert!(out.contains("part a : A;"), "{out}");
    assert!(out.contains("connect T::b::a to c;"), "{out}");
    assert!(!out.contains("\tpart a : A;\n\tpart b"), "{out}");
}

#[test]
fn nest_refuses_other_families_and_the_same_owner() {
    let src =
        "package T {\n\taction def D { action x; }\n\tstate def S { state s1; }\n\tpart p;\n}\n";
    let err = text_after(src, |p| Op::Nest {
        id: id_of(p, "T::D::x"),
        owner: id_of(p, "T::S"),
    })
    .unwrap_err();
    assert!(err.contains("cannot own"), "{err}");
    let err = text_after(src, |p| Op::Nest {
        id: id_of(p, "T::D::x"),
        owner: id_of(p, "T::D"),
    })
    .unwrap_err();
    assert!(err.contains("already there"), "{err}");
    let err = text_after(src, |p| Op::Nest {
        id: id_of(p, "T::D"),
        owner: id_of(p, "T"),
    })
    .unwrap_err();
    assert!(err.contains("Only states, actions and parts"), "{err}");
}

#[test]
fn nest_into_a_package_moves_the_declaration() {
    let src = "package T {\n\tpart p;\n\tpackage Inner { }\n}\n";
    let out = text_after(src, |p| Op::Nest {
        id: id_of(p, "T::p"),
        owner: id_of(p, "T::Inner"),
    })
    .unwrap();
    assert!(out.contains("package Inner {"), "{out}");
    assert!(
        out.find("part p;").unwrap() > out.find("package Inner").unwrap(),
        "{out}"
    );
}

// ---- convert

#[test]
fn convert_changes_the_keyword() {
    let src = "package T {\n\tpart def A;\n\tpart x;\n\taction y;\n}\n";
    let out = text_after(src, |p| Op::Convert {
        id: id_of(p, "T::A"),
        kind: "item def".into(),
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n\titem def A;\n\tpart x;\n\taction y;\n}\n"
    );
    let out = text_after(src, |p| Op::Convert {
        id: id_of(p, "T::y"),
        kind: "state".into(),
    })
    .unwrap();
    assert!(out.contains("\tstate y;"), "{out}");
}

#[test]
fn convert_refuses_unrelated_kinds_and_typed_usages() {
    let src = "package T {\n\tpart def A;\n\tpart a : A;\n}\n";
    let err = text_after(src, |p| Op::Convert {
        id: id_of(p, "T::A"),
        kind: "attribute def".into(),
    })
    .unwrap_err();
    assert!(err.contains("cannot be converted"), "{err}");
    let err = text_after(src, |p| Op::Convert {
        id: id_of(p, "T::A"),
        kind: "item def".into(),
    })
    .unwrap_err();
    assert!(err.contains("would make the kinds disagree"), "{err}");
    let err = text_after(src, |p| Op::Convert {
        id: id_of(p, "T::a"),
        kind: "item".into(),
    })
    .unwrap_err();
    assert!(err.contains("the kinds would not match"), "{err}");
}

// ---- replaceReference

#[test]
fn replace_reference_swaps_a_type_and_a_connection_end() {
    let src = "package T {\n\tpart def A;\n\tpart def B;\n\tpart a : A;\n\tpart x;\n\tpart y;\n\tpart z;\n\tconnect x to y;\n}\n";
    let out = text_after(src, |p| Op::ReplaceReference {
        holder: id_of(p, "T::a"),
        from: id_of(p, "T::A"),
        to: id_of(p, "T::B"),
    })
    .unwrap();
    assert!(out.contains("part a : B;"), "{out}");
    let err = text_after(src, |p| Op::ReplaceReference {
        holder: id_of(p, "T::a"),
        from: id_of(p, "T::B"),
        to: id_of(p, "T::A"),
    })
    .unwrap_err();
    assert!(err.contains("does not refer to"), "{err}");
    let err = text_after(src, |p| Op::ReplaceReference {
        holder: id_of(p, "T::a"),
        from: id_of(p, "T::A"),
        to: id_of(p, "T::z"),
    })
    .unwrap_err();
    assert!(err.contains("cannot replace"), "{err}");
}

// ---- reverse

#[test]
fn reverse_swaps_the_ends() {
    let src = "package T {\n\tpart x;\n\tpart y;\n\tdependency d from x to y;\n\tpart def P;\n}\n";
    let out = text_after(src, |p| Op::Reverse {
        id: id_of(p, "T::d"),
    })
    .unwrap();
    assert!(out.contains("dependency d from y to x;"), "{out}");
    let err = text_after(src, |p| Op::Reverse {
        id: id_of(p, "T::P"),
    })
    .unwrap_err();
    assert!(err.contains("two ends"), "{err}");
}

// ---- duplicate

#[test]
fn duplicate_copies_with_contents_and_a_free_name() {
    let src = "package T {\n\tpart def E {\n\t\tattribute x : Real;\n\t}\n}\n";
    let out = text_after(src, |p| Op::Duplicate {
        ids: vec![id_of(p, "T::E")],
        owner: None,
        with_contents: None,
        with_references: None,
        name: None,
    })
    .unwrap();
    assert!(
        out.contains("part def E_copy {\n\t\tattribute x : Real;\n\t}"),
        "{out}"
    );
    let out = text_after(src, |p| Op::Duplicate {
        ids: vec![id_of(p, "T::E")],
        owner: None,
        with_contents: Some(false),
        with_references: None,
        name: Some("F".into()),
    })
    .unwrap();
    assert!(out.contains("part def F;"), "{out}");
}

#[test]
fn duplicate_without_references_and_refusals() {
    let src = "package T {\n\tpart def A;\n\tpart a : A;\n}\n";
    let out = text_after(src, |p| Op::Duplicate {
        ids: vec![id_of(p, "T::a")],
        owner: None,
        with_contents: None,
        with_references: Some(false),
        name: None,
    })
    .unwrap();
    assert!(out.contains("part a_copy;"), "{out}");
    let err = text_after(src, |p| Op::Duplicate {
        ids: vec![id_of(p, "T::a")],
        owner: None,
        with_contents: None,
        with_references: None,
        name: Some("A".into()),
    })
    .unwrap_err();
    assert!(err.contains("already has a member"), "{err}");
    let err = text_after(src, |_| Op::Duplicate {
        ids: vec![],
        owner: None,
        with_contents: None,
        with_references: None,
        name: None,
    })
    .unwrap_err();
    assert!(err.contains("at least one"), "{err}");
    let err = text_after(src, |p| Op::Duplicate {
        ids: vec![id_of(p, "T")],
        owner: None,
        with_contents: None,
        with_references: None,
        name: None,
    })
    .unwrap_err();
    assert!(err.contains("top-level"), "{err}");
}

#[test]
fn duplicate_reports_the_names_of_the_copies() {
    let p = project(&[("a.sysml", "package T {\n\tpart def E { part x; }\n}\n")]);
    let plan = p
        .plan(&Op::Duplicate {
            ids: vec![id_of(&p, "T::E"), id_of(&p, "T::E::x")],
            owner: None,
            with_contents: None,
            with_references: None,
            name: None,
        })
        .unwrap();
    assert_eq!(plan.created, vec!["T::E_copy".to_string()]);
    assert_eq!(
        plan.created_for,
        Some(vec![Some("T::E_copy".to_string()), None])
    );
}

// ---- variability

const VAR: &str = "package V {\n\tpart def E;\n\tpart def C4 :> E;\n\tvariation part def Choice {\n\t\tvariant part a : C4;\n\t}\n\tpart def Plain;\n\tpart def Opt {\n\t\tpart m;\n\t}\n}\n";

#[test]
fn add_variant_to_a_variation() {
    let out = text_after(VAR, |p| Op::AddVariant {
        variation: id_of(p, "V::Choice"),
        name: "b".into(),
        type_end: end_id(p, "V::C4"),
    })
    .unwrap();
    assert!(
        out.contains("\t\tvariant part a : C4;\n\t\tvariant part b : C4;\n"),
        "{out}"
    );
    let err = text_after(VAR, |p| Op::AddVariant {
        variation: id_of(p, "V::Plain"),
        name: "b".into(),
        type_end: None,
    })
    .unwrap_err();
    assert!(err.contains("not a variation"), "{err}");
    let err = text_after(VAR, |p| Op::AddVariant {
        variation: id_of(p, "V::Choice"),
        name: "a".into(),
        type_end: None,
    })
    .unwrap_err();
    assert!(err.contains("already has a member"), "{err}");
}

#[test]
fn create_variation_with_variants() {
    let out = text_after(VAR, |p| Op::CreateVariation {
        owner: id_of(p, "V"),
        kind: "part".into(),
        definition: Some(true),
        name: "G".into(),
        type_end: None,
        variants: vec![
            VariantArg {
                name: "x".into(),
                type_end: None,
            },
            VariantArg {
                name: "y".into(),
                type_end: end_text("C4"),
            },
        ],
    })
    .unwrap();
    assert!(
        out.contains(
            "\tvariation part def G {\n\t\tvariant part x;\n\t\tvariant part y : C4;\n\t}\n}"
        ),
        "{out}"
    );
    let err = text_after(VAR, |p| Op::CreateVariation {
        owner: id_of(p, "V"),
        kind: "foo".into(),
        definition: None,
        name: "G".into(),
        type_end: None,
        variants: vec![],
    })
    .unwrap_err();
    assert!(err.contains("cannot be a variation"), "{err}");
    let err = text_after(VAR, |p| Op::CreateVariation {
        owner: id_of(p, "V"),
        kind: "part".into(),
        definition: Some(true),
        name: "G".into(),
        type_end: None,
        variants: vec![
            VariantArg {
                name: "x".into(),
                type_end: None,
            },
            VariantArg {
                name: "x".into(),
                type_end: None,
            },
        ],
    })
    .unwrap_err();
    assert!(err.contains("same name"), "{err}");
}

#[test]
fn set_variation_on_and_off() {
    let out = text_after(VAR, |p| Op::SetVariation {
        id: id_of(p, "V::Plain"),
        on: true,
    })
    .unwrap();
    assert!(out.contains("\tvariation part def Plain;"), "{out}");
    let src = "package V {\n\tvariation part def Bare;\n\tvariation part def Full { variant part a; }\n}\n";
    let out = text_after(src, |p| Op::SetVariation {
        id: id_of(p, "V::Bare"),
        on: false,
    })
    .unwrap();
    assert!(out.contains("\tpart def Bare;"), "{out}");
    let err = text_after(src, |p| Op::SetVariation {
        id: id_of(p, "V::Full"),
        on: false,
    })
    .unwrap_err();
    assert!(err.contains("still has variants"), "{err}");
    let err = text_after(VAR, |p| Op::SetVariation {
        id: id_of(p, "V::Choice"),
        on: true,
    })
    .unwrap_err();
    assert!(err.contains("already a variation"), "{err}");
}

#[test]
fn mark_variant_in_a_variation() {
    let src = "package V {\n\tvariation part def Mixed {\n\t\tvariant part a;\n\t\tpart b;\n\t}\n\tpart def Opt { part m; }\n}\n";
    let out = text_after(src, |p| Op::MarkVariant {
        id: id_of(p, "V::Mixed::b"),
    })
    .unwrap();
    assert!(out.contains("\t\tvariant part b;"), "{out}");
    let err = text_after(src, |p| Op::MarkVariant {
        id: id_of(p, "V::Mixed::a"),
    })
    .unwrap_err();
    assert!(err.contains("already a variant"), "{err}");
    let err = text_after(src, |p| Op::MarkVariant {
        id: id_of(p, "V::Opt::m"),
    })
    .unwrap_err();
    assert!(err.contains("not a member of a variation"), "{err}");
}

const CHOOSE: &str = "package V {\n\tpart def E;\n\tpart def C4 :> E;\n\tpart def Car {\n\t\tvariation part engine : E {\n\t\t\tvariant part e4 : C4;\n\t\t\tvariant part e6 : C4;\n\t\t}\n\t}\n\tpart plain : Car;\n\tpart chosen : Car {\n\t\tpart :>> engine = engine::e6;\n\t}\n}\n";

#[test]
fn set_variant_adds_replaces_and_clears_a_choice() {
    let out = text_after(CHOOSE, |p| Op::SetVariant {
        usage: id_of(p, "V::plain"),
        point: id_of(p, "V::Car::engine"),
        variant: Some(id_of(p, "V::Car::engine::e4")),
    })
    .unwrap();
    assert!(out.contains(":>> engine = engine::e4"), "{out}");
    let out = text_after(CHOOSE, |p| Op::SetVariant {
        usage: id_of(p, "V::chosen"),
        point: id_of(p, "V::Car::engine"),
        variant: Some(id_of(p, "V::Car::engine::e4")),
    })
    .unwrap();
    assert!(out.contains("part :>> engine = engine::e4;"), "{out}");
    let out = text_after(CHOOSE, |p| Op::SetVariant {
        usage: id_of(p, "V::chosen"),
        point: id_of(p, "V::Car::engine"),
        variant: None,
    })
    .unwrap();
    assert!(!out.contains("engine::e6"), "{out}");
    let err = text_after(CHOOSE, |p| Op::SetVariant {
        usage: id_of(p, "V::plain"),
        point: id_of(p, "V::Car::engine"),
        variant: None,
    })
    .unwrap_err();
    assert!(err.contains("has not chosen"), "{err}");
}

// ---- include

const CASES: &str = "package C {\n\tuse case def Login;\n\tuse case def Pay;\n\tuse case def Checkout {\n\t\tinclude use case login : Login;\n\t}\n\tpart def P;\n}\n";

#[test]
fn include_adds_an_include_with_a_free_name() {
    let out = text_after(CASES, |p| Op::Include {
        source: id_of(p, "C::Checkout"),
        target: id_of(p, "C::Pay"),
        name: None,
    })
    .unwrap();
    assert!(
        out.contains("\t\tinclude use case login : Login;\n\t\tinclude use case pay : Pay;\n"),
        "{out}"
    );
    let out = text_after(CASES, |p| Op::Include {
        source: id_of(p, "C::Checkout"),
        target: id_of(p, "C::Login"),
        name: None,
    })
    .unwrap();
    assert!(out.contains("include use case login2 : Login;"), "{out}");
}

#[test]
fn include_refuses_bad_ends() {
    let err = text_after(CASES, |p| Op::Include {
        source: id_of(p, "C::P"),
        target: id_of(p, "C::Pay"),
        name: None,
    })
    .unwrap_err();
    assert!(err.contains("only a use case can include"), "{err}");
    let err = text_after(CASES, |p| Op::Include {
        source: id_of(p, "C::Checkout"),
        target: id_of(p, "C::P"),
        name: None,
    })
    .unwrap_err();
    assert!(err.contains("must be a use case definition"), "{err}");
    let err = text_after(CASES, |p| Op::Include {
        source: id_of(p, "C::Checkout"),
        target: id_of(p, "C::Login"),
        name: Some("login".into()),
    })
    .unwrap_err();
    assert!(err.contains("already has a member"), "{err}");
}

// ---- move

const MOVE: &str = "package T {\n\tpart def V {\n\t\tpart a;\n\t\t// note\n\t\tpart b;\n\t\tpart c;\n\t}\n\tpackage Q { }\n}\n";

#[test]
fn move_member_reorders_with_attached_comments() {
    let out = text_after(MOVE, |p| Op::MoveMember {
        id: id_of(p, "T::V::b"),
        owner: None,
        position: Some("start".into()),
        after: None,
        before: None,
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n\tpart def V {\n\t\t// note\n\t\tpart b;\n\t\tpart a;\n\t\tpart c;\n\t}\n\tpackage Q { }\n}\n"
    );
    let out = text_after(MOVE, |p| Op::MoveMember {
        id: id_of(p, "T::V::c"),
        owner: None,
        position: None,
        after: None,
        before: Some(id_of(p, "T::V::b")),
    })
    .unwrap();
    assert!(
        out.find("part c;").unwrap() < out.find("// note").unwrap(),
        "{out}"
    );
}

#[test]
fn move_member_refuses_same_place_and_cycles() {
    let err = text_after(MOVE, |p| Op::MoveMember {
        id: id_of(p, "T::V::c"),
        owner: None,
        position: None,
        after: None,
        before: None,
    })
    .unwrap_err();
    assert!(err.contains("already there"), "{err}");
    let err = text_after(MOVE, |p| Op::MoveMember {
        id: id_of(p, "T::V"),
        owner: Some(id_of(p, "T::V::a")),
        position: None,
        after: None,
        before: None,
    })
    .unwrap_err();
    assert!(err.contains("into itself"), "{err}");
}

#[test]
fn move_member_to_another_owner() {
    let out = text_after(MOVE, |p| Op::MoveMember {
        id: id_of(p, "T::V::c"),
        owner: Some(id_of(p, "T::Q")),
        position: None,
        after: None,
        before: None,
    })
    .unwrap();
    assert!(out.contains("package Q {"), "{out}");
    assert!(
        out.find("part c;").unwrap() > out.find("package Q").unwrap(),
        "{out}"
    );
}

// ---- delete impact

#[test]
fn delete_impact_counts_owned_elements_like_the_confirmation() {
    let p = project(&[(
        "a.sysml",
        "package T {\n\tpart def A { doc /* d */ part x; part y; }\n\tpart def B { doc /* only */ }\n\tpart def C { }\n\tpart def D { import ScalarValues::*; }\n}\n",
    )]);
    let n = |qn: &str| {
        p.delete_impact(&id_of(&p, qn), &[])
            .unwrap()
            .direct
            .owned_count
    };
    assert_eq!(n("T::A"), 3);
    assert_eq!(n("T::B"), 1);
    assert_eq!(n("T::C"), 0);
    assert_eq!(n("T::D"), 0);
}

#[test]
fn delete_impact_lists_the_statements_deleted_with_a_node() {
    let p = project(&[(
        "a.sysml",
        "package T {\n\taction def Run {\n\t\taction a1;\n\t\taction a2;\n\t\tfirst a1 then a2;\n\t}\n\tpart p; part q;\n\tconnect p to q;\n}\n",
    )]);
    let r = p.delete_impact(&id_of(&p, "T::Run::a1"), &[]).unwrap();
    assert_eq!(
        r.indirect.deleted_with,
        vec!["first a1 then a2;".to_string()]
    );
    // A connection that touches a part is a relationship, but nothing else goes with the part.
    let r = p.delete_impact(&id_of(&p, "T::p"), &[]).unwrap();
    assert!(r.indirect.deleted_with.is_empty());
    assert!(!r.indirect.relationships.is_empty());
}

#[test]
fn delete_impact_reports_members_references_and_relationships() {
    let p = project(&[(
        "a.sysml",
        "package T {\n\tpart def A { attribute x : Real; }\n\tpart a : A;\n\tpart b;\n\tconnect a to b;\n}\n",
    )]);
    let r = p.delete_impact(&id_of(&p, "T::A"), &[]).unwrap();
    assert_eq!(r.target, "T::A");
    assert_eq!(r.direct.owned_members, vec!["T::A::x".to_string()]);
    assert_eq!(r.direct.dangling_references, 1);
    let r = p.delete_impact(&id_of(&p, "T::a"), &[]).unwrap();
    assert_eq!(
        r.indirect.relationships,
        vec!["connect a to b;".to_string()]
    );
    let text = format_delete_impact(&r);
    assert!(text.starts_with("Direct: owns nothing"), "{text}");
    assert!(text.contains("1 relationship lose an end"), "{text}");
    let plan = p
        .plan(&Op::DeleteImpact {
            id: id_of(&p, "T::a"),
        })
        .unwrap();
    assert!(plan.edits.is_empty());
    assert_eq!(plan.description, text);
}

#[test]
fn delete_impact_counts_diagram_nodes() {
    let p = project(&[("a.sysml", "package T { part a { part x; } }\n")]);
    let d = DiagramRefs {
        uri: "d.sysmld".into(),
        refs: vec!["T::a".into(), "T::a::x".into(), "T::b".into()],
    };
    let r = p.delete_impact(&id_of(&p, "T::a"), &[d]).unwrap();
    assert_eq!(r.indirect.diagram_nodes.len(), 1);
    assert_eq!(r.indirect.diagram_nodes[0].count, 2);
}
