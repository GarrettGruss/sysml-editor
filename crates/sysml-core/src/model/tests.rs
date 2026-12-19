use super::*;
use crate::parser::parse;

fn tree(src: &str) -> ElementTree {
    let p = parse(src);
    assert!(p.is_clean(), "{:?}", p.errors);
    ElementTree::build(&p.cst)
}

#[test]
fn qualified_names_and_quoting() {
    let t = tree("package P { part def 'my car' { part <w> wheel : Wheel; } part def part2; }");
    let by_q: Vec<_> = t
        .elements
        .iter()
        .filter_map(|e| e.qualified_name.clone())
        .collect();
    assert_eq!(by_q, ["P", "P::'my car'", "P::'my car'::wheel", "P::part2"]);
    let w = &t.elements[2];
    assert_eq!(w.short_name.as_deref(), Some("w"));
    assert_eq!(w.kind, "part");
    assert_eq!(w.types, ["Wheel"]);
    assert_eq!(t.elements[1].kind, "part def");
    assert_eq!(t.elements[2].owner, Some(1));
}

#[test]
fn relationships_as_written() {
    let t = tree("part def A :> B, C; part x : T subsets y :>> z; port p : ~Q;");
    assert_eq!(t.elements[0].specializes, ["B", "C"]);
    assert_eq!(t.elements[1].types, ["T"]);
    assert_eq!(t.elements[1].subsets, ["y"]);
    assert_eq!(t.elements[1].redefines, ["z"]);
    assert_eq!(t.elements[2].types, ["~Q"]);
}

#[test]
fn spans_are_utf16_columns() {
    let t = tree("/* \u{1F600} */ part a; part b;");
    let b = t
        .elements
        .iter()
        .find(|e| e.name.as_deref() == Some("b"))
        .unwrap();
    // The emoji is 4 bytes but 2 UTF-16 units.
    assert_eq!(b.span.start_pos.column as usize, b.span.start - 2);
    assert_eq!(b.span.start_pos.line, 0);
}

#[test]
fn unnamed_parent_hides_qualified_names() {
    let t = tree("package { part a; }");
    assert!(t.elements[0].qualified_name.is_none());
    assert!(t.elements[1].qualified_name.is_none());
}

#[test]
fn message_kind_ignores_optional_parts() {
    // #837: `message from a to b` without `of` was kind `message from`.
    let t = tree(
        "part def Pt { part a; part b; message from a to b; message m1 of T from a to b; message m2; }",
    );
    let kinds: Vec<_> = t
        .elements
        .iter()
        .filter(|e| e.kind.starts_with("message"))
        .map(|e| e.kind.as_str())
        .collect();
    assert_eq!(kinds, ["message", "message", "message"]);
}
