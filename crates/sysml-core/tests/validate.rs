//! Name resolution and validation against the embedded standard library (task 1.5, #494).
//! The corpus test needs the `fixtures/` submodules; it is skipped when they are absent.

use std::path::{Path, PathBuf};
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};
use sysml_core::resolve::Resolver;
use sysml_core::validate::{validate_document, Diagnostic, Severity};
use sysml_core::workspace::Workspace;

const URI: &str = "file:///w/a.sysml";

fn workspace(src: &str) -> Workspace {
    let mut ws = Workspace::with_embedded_library();
    let parsed = parse_with(src, Dialect::SysML);
    assert!(parsed.is_clean(), "{:?}", parsed.errors);
    ws.set_document(URI, ElementTree::build(&parsed.cst));
    ws
}

fn have_library() -> bool {
    !Workspace::with_embedded_library().library().is_empty()
}

fn diagnostics(src: &str) -> Vec<Diagnostic> {
    let ws = workspace(src);
    validate_document(&ws, URI, src, &[])
}

fn messages(src: &str) -> Vec<String> {
    diagnostics(src).into_iter().map(|d| d.message).collect()
}

#[test]
fn library_is_embedded() {
    let ws = Workspace::with_embedded_library();
    if ws.library().is_empty() {
        eprintln!("library fixtures absent at build time; skipped");
        return;
    }
    assert!(!ws.roots_named("ScalarValues").is_empty());
    assert!(!ws.roots_named("ISQ").is_empty());
}

#[test]
fn unresolved_type_warns_on_the_name() {
    let d = diagnostics("package P {\n  part x : Missing;\n}");
    assert_eq!(d.len(), 1);
    assert_eq!(d[0].severity, Severity::Warning);
    assert_eq!(d[0].code, "unresolved-name");
    assert_eq!((d[0].start.line, d[0].start.column), (1, 11));
    assert_eq!(d[0].end.column - d[0].start.column, "Missing".len() as u32);
    assert_eq!(
        d[0].message,
        "Unresolved type 'Missing': no element with that name is visible here"
    );
}

#[test]
fn resolves_owned_imported_and_library_names() {
    if !have_library() {
        return;
    }
    let src = "package P {
  private import ScalarValues::*;
  part def A { attribute n : Integer; attribute r : ScalarValues::Real; }
  part a : A;
  package Q { part b : A; part c : P::A; }
}";
    assert_eq!(messages(src), Vec::<String>::new());
}

#[test]
fn private_imports_are_not_re_exported() {
    if !have_library() {
        return;
    }
    let src = "package L { private import ScalarValues::*; }
package U { private import L::*; attribute x : Integer; }";
    assert_eq!(messages(src).len(), 1);
    let src = "package L { public import ScalarValues::*; }
package U { private import L::*; attribute x : Integer; }";
    assert_eq!(messages(src), Vec::<String>::new());
}

#[test]
fn recursive_import_and_alias() {
    let src = "package L { package In { part def D; } alias Short for In::D; }
package U { private import L::**; part d : D; }
package V { private import L::*; part s : Short; }";
    assert_eq!(messages(src), Vec::<String>::new());
}

#[test]
fn inherited_members_resolve_through_specialization() {
    let src = "package P {
  part def Base { part wheel; }
  part def Sub :> Base { part w2 :> wheel; }
}";
    assert_eq!(messages(src), Vec::<String>::new());
}

/// #909: `part :>> e;` and `part x :>> e;` inherit the members of the redefined feature (its
/// type), and a member they redefine hides the inherited one, as in the editor (`inheritedMembers`).
#[test]
fn untyped_redefinition_inherits_from_the_redefined_feature() {
    let src = "package P {
  part def Eng { part cyl; part pwr; }
  part def Car { part e : Eng; }
  part c1 : Car { part :>> e; }
  part c2 : Car { part x :>> e; }
  part c3 : Car { part :>> e { part :>> pwr; } }
}";
    let ws = workspace(src);
    let r = Resolver::new(&ws);
    let find = |qn: &str| ws.with_qualified_name(qn)[0];
    let redef = |qn: &str| {
        ws.members(find(qn))
            .into_iter()
            .find(|m| !ws.el(*m).redefines.is_empty())
            .unwrap()
    };
    let names = |id| -> Vec<String> {
        r.inherited_members(id)
            .into_iter()
            .filter_map(|m| ws.el(m.member).name.clone())
            .collect()
    };
    assert_eq!(names(redef("P::c1")), ["cyl", "pwr"]);
    assert_eq!(names(redef("P::c2")), ["cyl", "pwr"]);
    // a member the usage redefines hides the inherited one
    assert_eq!(names(redef("P::c3")), ["cyl"]);
    assert_eq!(r.supertypes_of(find("P::Car::e")), vec![find("P::Eng")]);
}

/// #909: a redefinition is a specialization also when the feature writes a type or a subsetting.
/// The same model as `redefinition with its own type or subsetting` in `inherited-redefines.test.ts`.
#[test]
fn redefinition_with_its_own_type_or_subsetting_inherits_too() {
    let src = "package P {
  part def Eng { part cyl; }
  part def Turbo { part fan; }
  part def Car { part e : Eng { part mount; } part f : Turbo; part g : Eng; }
  part c1 : Car { part x : Turbo :>> e; }
  part c2 : Car { part y :>> e :> f; }
  part c3 : Car { part z :>> e, f; }
  part c4 : Car { part w :>> e { part e; } }
  part def Loop1 { part l :>> l; }
  part def A :> B { part p :>> q; }
  part def B :> A { part q :>> p; }
}";
    let ws = workspace(src);
    let r = Resolver::new(&ws);
    let names = |qn: &str| -> Vec<String> {
        r.inherited_members(ws.with_qualified_name(qn)[0])
            .into_iter()
            .filter_map(|m| ws.el(m.member).name.clone())
            .collect()
    };
    assert_eq!(names("P::c1::x"), ["fan", "mount", "cyl"]);
    assert_eq!(names("P::c2::y"), ["mount", "fan", "cyl"]);
    assert_eq!(names("P::c3::z"), ["mount", "cyl", "fan"]);
    // a member called like the redefined feature is not taken for it
    assert_eq!(names("P::c4::w"), ["mount", "cyl"]);
    // cycles end
    names("P::Loop1::l");
    names("P::A::p");
    let bad: Vec<String> = messages(src)
        .into_iter()
        .filter(|m| m.contains("P::c") || m.contains("Unresolved"))
        .collect();
    assert_eq!(bad, Vec::<String>::new());
}

/// #909: name lookup finds what a typed redefinition inherits from the redefined feature, and the
/// rules see it across files.
#[test]
fn members_of_the_redefined_feature_resolve_across_files() {
    let mut ws = Workspace::with_embedded_library();
    let lib = "package L { part def Eng { part cyl; } part def Turbo; part def Car { part e : Eng; part big; } }";
    let use_ = "package U { private import L::*; part c : Car { part x : Turbo :>> e { part mine :> cyl; } } }";
    for (u, t) in [("file:///l.sysml", lib), ("file:///u.sysml", use_)] {
        ws.set_document(u, ElementTree::build(&parse_with(t, Dialect::SysML).cst));
    }
    let r = Resolver::new(&ws);
    let x = ws.with_qualified_name("U::c::x")[0];
    assert_eq!(
        r.resolve("cyl", x),
        Some(ws.with_qualified_name("L::Eng::cyl")[0])
    );
    let got: Vec<_> = r.inherited_members(x).iter().map(|m| m.member).collect();
    assert_eq!(got, vec![ws.with_qualified_name("L::Eng::cyl")[0]]);
}

/// #909: an untyped redefinition of a conjugated port still has the conjugated direction rules
/// (`Vehicle Analysis Demo.sysml` of the release examples).
#[test]
fn untyped_redefinition_of_a_conjugated_port_flips_directions() {
    let m = messages(
        "package P {
  port def FP { out item fuel; }
  part def V { port fin : ~FP; }
  part v : V { port :>> fin { in item :>> fuel; } }
}",
    );
    assert_eq!(m, Vec::<String>::new());
}

#[test]
fn resolves_via_resolver_api() {
    let ws = workspace("package P { part def A; package Q { part def B :> A; } }");
    let r = Resolver::new(&ws);
    let slot = ws.slot_of(URI).unwrap();
    let q = ws
        .doc_roots(slot)
        .flat_map(|p| ws.members(p))
        .find(|m| ws.el(*m).kind == "package")
        .unwrap();
    let a = r.resolve("P::A", q).unwrap();
    assert_eq!(ws.el(a).name.as_deref(), Some("A"));
    assert!(r.resolve("Nope", q).is_none());
}

#[test]
fn incomplete_redefinition_is_an_error() {
    let m = messages("package P { part def A { part x :>> nothing; } }");
    assert!(
        m.iter()
            .any(|m| m.contains("[validateRedefinitionComplete]")),
        "{m:?}"
    );
}

#[test]
fn multiplicity_and_direction_rules() {
    let src = "package P {
  part def A { in attribute v [0..1]; part p [1..2]; }
  part def B :> A { out attribute :>> v [0..1]; part :>> p [1..5]; }
}";
    let m = messages(src);
    assert!(
        m.iter()
            .any(|m| m.contains("[validateRedefinitionDirectionConformance]")),
        "{m:?}"
    );
    assert!(
        m.iter()
            .any(|m| m.contains("[validateRedefinitionMultiplicityConformance]")),
        "{m:?}"
    );
    let m = messages("package P { part def A { part p [3..1]; } }");
    assert!(
        m.iter().any(|m| m.contains("[validateMultiplicityBounds]")),
        "{m:?}"
    );
}

#[test]
fn expression_names_are_checked() {
    let m = messages("package P { part def Q { attribute v = missingVal + 1; } }");
    assert_eq!(m.len(), 1);
    assert!(m[0].contains("'missingVal' in expression"), "{m:?}");
}

#[test]
fn syntax_errors_replace_other_diagnostics() {
    let src = "package P { part def ; ";
    let mut ws = Workspace::with_embedded_library();
    let parsed = parse_with(src, Dialect::SysML);
    assert!(!parsed.errors.is_empty());
    ws.set_document(URI, ElementTree::build(&parsed.cst));
    let d = validate_document(&ws, URI, src, &parsed.errors);
    assert!(!d.is_empty() && d.iter().all(|d| d.code == "syntax-error"));
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<_> = rd.flatten().map(|e| e.path()).collect();
    entries.sort();
    for p in entries {
        if p.is_dir() {
            collect(&p, out);
        } else if p.extension().and_then(|e| e.to_str()) == Some("sysml") {
            out.push(p);
        }
    }
}

/// No panic anywhere in the release examples, and few specification errors (the TypeScript
/// validator reported the same ones when compare mode existed).
#[test]
fn release_examples_validate_without_panics() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/sysml-v2-release");
    let mut files = Vec::new();
    collect(&root.join("sysml/src"), &mut files);
    if files.is_empty() {
        eprintln!("fixtures absent; skipped");
        return;
    }
    let mut ws = Workspace::with_embedded_library();
    let mut checked = 0;
    let mut errors = 0;
    for f in files {
        let text = std::fs::read_to_string(&f).unwrap();
        let parsed = parse_with(&text, Dialect::SysML);
        if !parsed.is_clean() {
            continue;
        }
        let uri = format!("file://{}", f.display());
        ws.set_document(&uri, ElementTree::build(&parsed.cst));
        let d = validate_document(&ws, &uri, &text, &[]);
        ws.remove_document(&uri);
        errors += d.iter().filter(|d| d.severity == Severity::Error).count();
        checked += 1;
    }
    assert!(checked > 50, "only {checked} files checked");
    // Was 3: the TypeScript validator also reports `:>> 'user data field'` in PacketUsage.sysml as an
    // incomplete redefinition (it doubles the quotes); an unnamed redefinition of a quoted name now
    // takes that name here, so Rust does not.
    // Was 2: `axleAssembly1_t1` in VehicleIndividuals.sysml sits below a feature that redefines `done`
    // of an unresolved type, so what it inherits is not fully known and nothing is reported (#909).
    assert_eq!(errors, 1, "specification errors in the release examples");
}

/// Dense mutual wildcard imports must not make resolution exponential.
#[test]
fn dense_mutual_recursive_imports_resolve_fast() {
    let n = 12;
    let mut src = String::new();
    for i in 0..n {
        src.push_str(&format!("package P{i} {{\n  part def D{i};\n"));
        for j in (0..n).filter(|j| *j != i) {
            src.push_str(&format!(
                "  public import P{j}::**;\n  public import P{j}::*;\n"
            ));
        }
        src.push_str("}\n");
    }
    src.push_str("package U { private import P0::*; part a : D11; part b : Missing; }\n");
    let start = std::time::Instant::now();
    let m = messages(&src);
    let secs = start.elapsed().as_secs_f64();
    assert_eq!(m.len(), 1, "{m:?}");
    assert!(secs < 1.0, "took {secs:.2} s");
}

const ENDS_MODEL: &str = "package P {
  part def Core;
  requirement def R1;
  part def Pt { port p; }
  part sys : Core {
    part a : Pt;
    part c : Pt;
    action act;
    action act2;
    CHECK
  }
}";

fn unresolved_with(stmt: &str) -> Vec<String> {
    let src = ENDS_MODEL.replace("CHECK", stmt);
    diagnostics(&src)
        .into_iter()
        .filter(|d| d.code == "unresolved-name")
        .map(|d| d.message)
        .collect()
}

#[test]
fn relationship_ends_resolve_like_types() {
    let ok = [
        "satisfy R1 by sys;",
        "connect a.p to c.p;",
        "bind a.p = c.p;",
        "perform act;",
        "flow from a.p to c.p;",
        "succession first act then act2;",
        "first act then act2;",
        "connection k connect (e1 ::> a.p, e2 ::> c.p) { flow e1 to e2; }",
        "connection k connect e1 references a.p to e2 references c.p;",
        "first start then act;",
    ];
    for s in ok {
        assert_eq!(unresolved_with(s), Vec::<String>::new(), "{s}");
    }
}

#[test]
fn unresolved_relationship_ends_warn_per_kind() {
    let bad = [
        ("satisfy Nope::R by sys;", "Nope::R"),
        ("satisfy R1 by Nope::core::parser;", "Nope::core::parser"),
        ("connect a.p to c.nope;", "c.nope"),
        ("connect a.zz to c.p;", "a.zz"),
        ("connect x.p to c.p;", "x"),
        ("bind a.p = c.zz;", "c.zz"),
        ("perform Nope::act;", "Nope::act"),
        ("flow from a.p to c.bad;", "c.bad"),
        ("flow of Nope3 from a.p to c.p;", "Nope3"),
        ("succession first Nope4 then act;", "Nope4"),
        ("first act then Nope5;", "Nope5"),
        ("interface i connect a.p to c.nope;", "c.nope"),
        ("allocate Nope1 to act;", "Nope1"),
        ("dependency from Nope6 to act;", "Nope6"),
    ];
    for (s, name) in bad {
        let m = unresolved_with(s);
        assert_eq!(m.len(), 1, "{s}: {m:?}");
        assert!(m[0].contains(name), "{s}: {m:?}");
    }
}

#[test]
fn names_that_only_look_like_keywords_are_not_flagged() {
    // A name starting with `references` is a name, not the `references` keyword; a payload
    // name followed by a trigger (`accept sig after ...`) declares the payload.
    let src = "package P {
  package Q { action referencesAfterDelete; action caller; }
  dependency d from Q::caller to Q::referencesAfterDelete;
  action a { first start; then accept sig after 10[SI::s]; }
}";
    let m: Vec<_> = diagnostics(src)
        .into_iter()
        .filter(|d| d.code == "unresolved-name")
        .collect();
    assert!(m.is_empty(), "{m:?}");
}

// ---- members of a feature chain in an expression (#871)

const CHAIN_MODEL: &str = "package P {
  private import ScalarValues::*;
  part def Report { attribute severity : Integer; part detail : Detail; part loose { attribute code : Integer; } }
  part def Detail { attribute code : Integer; }
  part def Special :> Report { attribute extra : Integer; }
  part def Holder { part r : Report; part s : Special; part u : Unknown1; part rd : Report; }
  part h : Holder {
    part :>> rd { attribute added : Integer; }
  }
  constraint c { EXPR }
}";

fn chain_unresolved(expr: &str) -> Vec<String> {
    let src = CHAIN_MODEL.replace("EXPR", expr);
    let ws = workspace(&src);
    validate_document(&ws, URI, &src, &[])
        .into_iter()
        .filter(|d| d.code == "unresolved-name" && d.message.contains("not a member of '"))
        .map(|d| d.message)
        .collect()
}

#[test]
fn a_good_chain_is_silent() {
    for e in [
        "h.r.severity < 3",
        "h.r.detail.code < 3",
        "h.s.severity < 3",
    ] {
        assert!(chain_unresolved(e).is_empty(), "{e}");
    }
}

#[test]
fn a_bad_member_anywhere_in_a_chain_warns() {
    let m = chain_unresolved("h.r.noSuchField < 3");
    assert_eq!(m.len(), 1, "{m:?}");
    assert!(
        m[0].contains("'noSuchField'") && m[0].contains("'h.r'") && m[0].contains("Report"),
        "{m:?}"
    );
    let m = chain_unresolved("h.r.detail.nope < 3");
    assert_eq!(m.len(), 1, "{m:?}");
    assert!(m[0].contains("'nope'"), "{m:?}");
    assert_eq!(chain_unresolved("h.nope.severity < 3").len(), 1);
}

#[test]
fn an_inherited_member_is_found() {
    assert!(chain_unresolved("h.s.severity < 3 and h.s.extra < 1").is_empty());
}

#[test]
fn a_chain_through_a_redefinition_is_found() {
    assert!(chain_unresolved("h.rd.added < 3 and h.rd.severity < 3").is_empty());
}

#[test]
fn a_library_type_is_resolved_without_false_warnings() {
    if !have_library() {
        return;
    }
    assert!(chain_unresolved("h.r.severity < 3").is_empty());
}

#[test]
fn an_untyped_usage_stays_silent() {
    assert!(chain_unresolved("h.r.loose.anything < 3").is_empty());
    assert!(chain_unresolved("h.r.loose.code < 3").is_empty());
}

#[test]
fn an_unknown_head_type_stays_silent() {
    assert!(chain_unresolved("h.u.anything < 3").is_empty());
}

/// The messages about members a chain cannot see, in a model with `body` after `Sys`.
fn hidden(body: &str) -> Vec<String> {
    let src = format!(
        "package P {{\n part def Sys {{ private part centre {{ part console {{ part radio; }} }} protected part prot {{ part leaf; attribute m; }} part open {{ part inner; }} private port pp; private attribute n; part own; connect centre.console to prot.leaf; }}\n part dispatch : Sys;\n part a; port q; {body}\n}}\n"
    );
    messages(&src)
        .into_iter()
        .filter(|m| m.contains("not visible here"))
        .collect()
}

#[test]
fn a_hidden_member_of_a_chain_is_reported_from_outside() {
    for (body, name, vis) in [
        ("connect dispatch.centre.console to a;", "centre", "private"),
        ("connect dispatch.prot.leaf to a;", "prot", "protected"),
        ("bind dispatch.pp = q;", "pp", "private"),
        (
            "flow from dispatch.centre.console to a;",
            "centre",
            "private",
        ),
        ("attribute x = dispatch.n;", "n", "private"),
        ("attribute x = dispatch.prot.m;", "prot", "protected"),
        // Through a subtype: a private member is not inherited, a protected one stays protected.
        (
            "part def Sub :> Sys; part s : Sub; connect s.prot.leaf to a;",
            "prot",
            "protected",
        ),
        (
            "part def Sub :> Sys; part s : Sub; connect s.centre.console to a;",
            "centre",
            "private",
        ),
        // A specialization sees protected members, not private ones.
        (
            "part def Sub :> Sys { part b; part s : Sys; connect s.centre.console to b; }",
            "centre",
            "private",
        ),
        // Members of a usage.
        (
            "part u { protected part z { part y; } } connect u.z.y to a;",
            "z",
            "protected",
        ),
        (
            "alias d for dispatch; connect d.prot.leaf to a;",
            "prot",
            "protected",
        ),
    ] {
        let m = hidden(body);
        assert_eq!(m.len(), 1, "{body}: {m:?}");
        assert!(
            m[0].contains(&format!("'{name}' is {vis} in '"))
                || m[0].contains(&format!("'{name}' in expression: it is {vis} in 'Sys'")),
            "{m:?}"
        );
    }
}

#[test]
fn a_visible_member_of_a_chain_is_silent() {
    for body in [
        "connect dispatch.open.inner to a;",
        // Inside a specialization, directly, through a usage of it and in a nested element.
        "part def Sub :> Sys { part b; connect prot.leaf to b; part s : Sys; connect s.prot.leaf to b; part n { part c; connect s.prot.leaf to c; } }",
        "part def Sub :> Sys; part def Sub2 :> Sub { part b; part s : Sys; attribute x = s.prot.m; connect s.prot.leaf to b; }",
        "part s : Sys { part b; part t : Sys; connect t.prot.leaf to b; }",
        // A redefinition makes the member public again.
        "part def Sub :> Sys { public part prot2 redefines prot { part leaf2; } } part s : Sub; connect s.prot2.leaf2 to a;",
        "part def Sub :> Sys { part prot :>> prot { part leaf2; } } part s : Sub; connect s.prot to a;",
        "part def Sub :> Sys { part centre { part console; } } part s : Sub; connect s.centre.console to a;",
        "part def Sub :> Sys { part centre { attribute k; } } part s : Sub; attribute x = s.centre.k;",
        // An unresolved supertype could be a specialization.
        "part def Sub :> Missing { part b; part s : Sys; connect s.prot.leaf to b; }",
        // A public alias of a private member is visible.
        "part def W { private part z { part y; } alias w for z; } part u : W; connect u.w to a;",
    ] {
        let m = hidden(body);
        assert!(m.is_empty(), "{body}: {m:?}");
    }
}
