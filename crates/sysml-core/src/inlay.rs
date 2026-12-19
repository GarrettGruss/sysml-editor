//! Inlay hints: what a declaration means but does not say. Four kinds, each switchable:
//! the type an untyped redefinition inherits, the library type a definition implicitly
//! specializes, the multiplicity a usage gets by default, and the qualified target of a
//! `perform`, `exhibit`, `satisfy`, `allocate` or connection end whose written name is shorter.
//! Only the elements overlapping the requested range are looked at. No LSP types here;
//! offsets are bytes into the document text the caller supplies.

use crate::nav::Nav;
use crate::workspace::{Eid, Workspace};

/// Which hint kinds to compute.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct InlayOptions {
    pub inherited_types: bool,
    pub implicit_specializations: bool,
    pub default_multiplicities: bool,
    pub resolved_references: bool,
}

impl Default for InlayOptions {
    fn default() -> Self {
        InlayOptions {
            inherited_types: true,
            implicit_specializations: true,
            default_multiplicities: true,
            resolved_references: true,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HintKind {
    InheritedType,
    ImplicitSpecialization,
    DefaultMultiplicity,
    ResolvedReference,
}

/// One hint: shown at byte `offset`, never part of the text.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Hint {
    pub offset: usize,
    pub label: String,
    pub kind: HintKind,
}

/// The library definition a definition of `kind` implicitly specializes (SysML v2 7.x).
fn implicit_super(kind: &str) -> Option<&'static str> {
    Some(match kind {
        "part def" => "Parts::Part",
        "item def" => "Items::Item",
        "port def" => "Ports::Port",
        "connection def" => "Connections::Connection",
        "interface def" => "Interfaces::Interface",
        "allocation def" => "Allocations::Allocation",
        "action def" => "Actions::Action",
        "state def" => "States::StateAction",
        "calc def" => "Calculations::Calculation",
        "constraint def" => "Constraints::ConstraintCheck",
        "requirement def" => "Requirements::RequirementCheck",
        "concern def" => "Requirements::ConcernCheck",
        "case def" => "Cases::Case",
        "analysis def" | "analysis case def" => "AnalysisCases::AnalysisCase",
        "verification def" | "verification case def" => "VerificationCases::VerificationCase",
        "use case def" => "UseCases::UseCase",
        "view def" => "Views::View",
        "viewpoint def" => "Views::Viewpoint",
        "rendering def" => "Views::Rendering",
        "metadata def" => "Metadata::MetadataItem",
        "occurrence def" => "Occurrences::Occurrence",
        "attribute def" | "enum def" => "Base::DataValue",
        _ => return None,
    })
}

/// Usage kinds that get the default multiplicity `[1..1]` when nothing is written (SysML v2.1
/// 7.6.3): attribute, item, part (not connection kinds) and port usages. Every other usage
/// defaults to `[0..*]`, which is not shown.
fn has_default_one(kind: &str) -> bool {
    matches!(kind, "part" | "item" | "attribute" | "port")
}

/// Kinds whose written targets are worth resolving.
fn is_reference_kind(kind: &str) -> bool {
    let last = kind.rsplit(' ').next().unwrap_or(kind);
    matches!(
        last,
        "perform" | "exhibit" | "satisfy" | "allocate" | "allocation" | "connect" | "connection"
    ) || kind.starts_with("perform")
        || kind.starts_with("exhibit")
        || matches!(kind, "bind" | "flow" | "succession flow" | "interface")
}

fn is_word(b: Option<&u8>) -> bool {
    b.is_some_and(|c| c.is_ascii_alphanumeric() || *c == b'_')
}

/// The end of the last whole-word occurrence of `name` in `text[from..to]`.
fn locate_end(text: &str, name: &str, from: usize, to: usize) -> Option<usize> {
    let hay = text.get(from..to.min(text.len()))?;
    let b = text.as_bytes();
    let mut found = None;
    let mut at = 0;
    while let Some(rel) = hay[at..].find(name) {
        let i = from + at + rel;
        let j = i + name.len();
        let before = if i == 0 { None } else { b.get(i - 1) };
        if !is_word(before) && !is_word(b.get(j)) && before != Some(&b':') {
            found = Some(j);
        }
        at += rel + 1;
        while !hay.is_char_boundary(at) {
            at += 1;
        }
    }
    found
}

/// The simple name of the type `text` written in `id`, resolved when possible.
fn type_label(nav: &Nav, ws: &Workspace, text: &str, from: Eid) -> String {
    let t = text.trim_start_matches('~');
    match nav
        .resolve_from(t, from)
        .and_then(|e| ws.el(e).name.clone())
    {
        Some(n) => crate::model::names::quote_name(&n),
        None => t.rsplit("::").next().unwrap_or(t).to_string(),
    }
}

/// The type `id` gets from the features it redefines or subsets (through their own, up to 8
/// steps), as a name.
fn inherited_type(nav: &Nav, ws: &Workspace, id: Eid, depth: usize) -> Option<String> {
    let e = ws.el(id);
    for r in e.redefines.iter().chain(&e.subsets).chain(&e.references) {
        let Some(t) = nav.resolve_from(r, id) else {
            continue;
        };
        if t == id {
            continue;
        }
        if let Some(ty) = ws.el(t).types.first() {
            return Some(type_label(nav, ws, ty, t));
        }
        if depth < 8 {
            if let Some(s) = inherited_type(nav, ws, t, depth + 1) {
                return Some(s);
            }
        }
    }
    None
}

/// The multiplicity `id` inherits from the features it redefines or subsets.
fn inherited_multiplicity(nav: &Nav, ws: &Workspace, id: Eid, depth: usize) -> Option<String> {
    let e = ws.el(id);
    for r in e.redefines.iter().chain(&e.subsets) {
        let Some(t) = nav.resolve_from(r, id) else {
            continue;
        };
        if t == id {
            continue;
        }
        if let Some(m) = &ws.el(t).multiplicity {
            return Some(m.clone());
        }
        if depth < 8 {
            if let Some(m) = inherited_multiplicity(nav, ws, t, depth + 1) {
                return Some(m);
            }
        }
    }
    None
}

/// Inlay hints for the elements of document `uri` overlapping the byte `range`.
pub fn inlay_hints(
    nav: &Nav,
    ws: &Workspace,
    uri: &str,
    text: &str,
    range: (usize, usize),
    opts: &InlayOptions,
) -> Vec<Hint> {
    let Some(doc) = ws.slot_of(uri) else {
        return Vec::new();
    };
    let mut out: Vec<Hint> = Vec::new();
    for i in 0..ws.tree(doc).elements.len() {
        let id = ws.eid(doc, i);
        let e = ws.el(id);
        if e.span.end <= range.0 || e.span.start >= range.1 {
            continue;
        }
        let header_end = e.body_span.map_or(e.span.end, |b| b.start);
        let mut push = |offset: usize, label: String, kind: HintKind| {
            if offset >= range.0 && offset <= range.1 {
                out.push(Hint {
                    offset,
                    label,
                    kind,
                });
            }
        };
        // The end of the last written relationship (`:>> engine`) in the header.
        let rel_end = || {
            e.redefines
                .iter()
                .chain(&e.subsets)
                .chain(&e.references)
                .filter_map(|r| locate_end(text, r, e.span.start, header_end))
                .max()
        };

        if opts.inherited_types && e.is_usage && e.types.is_empty() && e.kind != "import" {
            if let (Some(end), Some(t)) = (rel_end(), inherited_type(nav, ws, id, 0)) {
                push(end, format!(": {t}"), HintKind::InheritedType);
            }
        }

        if opts.implicit_specializations
            && e.is_definition
            && e.specializes.is_empty()
            && !ws.is_library(id)
        {
            if let (Some(ns), Some(sup)) = (e.name_span, implicit_super(&e.kind)) {
                if !ws.with_qualified_name(sup).is_empty() {
                    push(
                        ns.end,
                        format!(":> {sup}"),
                        HintKind::ImplicitSpecialization,
                    );
                }
            }
        }

        if opts.default_multiplicities && e.is_usage && e.multiplicity.is_none() {
            let redefining = !e.redefines.is_empty() || !e.subsets.is_empty();
            if redefining {
                if let (Some(end), Some(m)) = (rel_end(), inherited_multiplicity(nav, ws, id, 0)) {
                    push(end, m, HintKind::DefaultMultiplicity);
                }
            } else if !e.name_implicit
                && ws
                    .owner(id)
                    .is_some_and(|o| ws.el(o).is_definition || ws.el(o).is_usage)
                && e.name.is_some()
                && e.ends.is_empty()
                && e.references.is_empty()
                && has_default_one(&e.kind)
            {
                if let Some(ns) = e.name_span {
                    push(ns.end, "[1]".to_string(), HintKind::DefaultMultiplicity);
                }
            }
        }

        if opts.resolved_references && is_reference_kind(&e.kind) {
            for w in e.ends.iter().chain(&e.references).chain(&e.subsets) {
                let Some(t) = nav.resolve_from(w, id) else {
                    continue;
                };
                let Some(qn) = ws.el(t).qualified_name.clone() else {
                    continue;
                };
                if qn == *w || qn.ends_with(&format!("::{w}")) && w.contains("::") {
                    continue;
                }
                if let Some(end) = locate_end(text, w, e.span.start, header_end) {
                    push(end, format!("\u{2192} {qn}"), HintKind::ResolvedReference);
                }
            }
        }
    }
    out.sort_by_key(|h| h.offset);
    out.dedup();
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::ElementTree;
    use crate::parser::{parse_with, Dialect};
    use std::collections::HashMap;

    fn hints(src: &str, opts: InlayOptions) -> Vec<(String, String)> {
        let mut ws = Workspace::with_embedded_library();
        let p = parse_with(src, Dialect::SysML);
        ws.set_document("a", ElementTree::build(&p.cst));
        let texts: HashMap<String, String> = HashMap::from([("a".to_string(), src.to_string())]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        inlay_hints(&nav, &ws, "a", src, (0, src.len()), &opts)
            .into_iter()
            .map(|h| {
                (
                    src[..h.offset]
                        .rsplit(['\n', ';', '{'])
                        .next()
                        .unwrap()
                        .to_string(),
                    h.label,
                )
            })
            .collect()
    }

    fn only(kind: u8) -> InlayOptions {
        InlayOptions {
            inherited_types: kind == 0,
            implicit_specializations: kind == 1,
            default_multiplicities: kind == 2,
            resolved_references: kind == 3,
        }
    }

    const CAR: &str = "package P {\n  part def Engine;\n  part def Car { part engine : Engine; }\n  part car : Car {\n    part :>> engine;\n  }\n}\n";

    #[test]
    fn inherited_type_of_untyped_redefinition() {
        let h = hints(CAR, only(0));
        assert_eq!(
            h,
            vec![("    part :>> engine".to_string(), ": Engine".to_string())]
        );
        let off = hints(
            CAR,
            InlayOptions {
                inherited_types: false,
                ..only(0)
            },
        );
        assert!(off.is_empty());
    }

    #[test]
    fn implicit_specialization_of_definitions() {
        let src = "package P { part def X; action def A; part def Y :> X; }";
        let h = hints(src, only(1));
        assert_eq!(
            h,
            vec![
                (" part def X".to_string(), ":> Parts::Part".to_string()),
                (
                    " action def A".to_string(),
                    ":> Actions::Action".to_string()
                ),
            ]
        );
    }

    #[test]
    fn default_multiplicity_of_usages() {
        // 7.6.3: only attribute/item/part/port usages owned by a definition or usage, without
        // owned subsettings or redefinitions, default to [1..1]; `ref` does not matter; package
        // members and action usages default to [0..*] (no hint).
        let src = "package P { part def E; part def Car { part e : E; part f[0..1] : E; ref part g : E; action a; } part car : Car { part :>> f; } }";
        let h = hints(src, only(2));
        let labels: Vec<_> = h
            .iter()
            .map(|x| (x.0.trim().to_string(), x.1.clone()))
            .collect();
        assert_eq!(
            labels,
            vec![
                ("part e".to_string(), "[1]".to_string()),
                ("ref part g".to_string(), "[1]".to_string()),
                ("part :>> f".to_string(), "[0..1]".to_string()),
            ]
        );
    }

    #[test]
    fn resolved_targets_of_perform_satisfy_allocate_and_connections() {
        let src = "package P {\n  action def Go;\n  part def Sys { perform action go : Go; part a; part b; connect a to b; }\n  requirement def R;\n  part s : Sys { satisfy R by s; allocate x to y; }\n}\n";
        let h = hints(src, only(3));
        let all: Vec<String> = h.iter().map(|x| x.1.clone()).collect();
        println!("{all:?}");
        assert!(all.iter().any(|l| l == "\u{2192} P::Sys::a"), "{all:?}");
        assert!(all.iter().any(|l| l == "\u{2192} P::R"), "{all:?}");
    }

    #[test]
    fn only_the_requested_range_is_computed() {
        let mut ws = Workspace::with_embedded_library();
        let p = parse_with(CAR, Dialect::SysML);
        ws.set_document("a", ElementTree::build(&p.cst));
        let texts: HashMap<String, String> = HashMap::from([("a".to_string(), CAR.to_string())]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        let at = CAR.find("part def Engine").unwrap();
        let some = inlay_hints(&nav, &ws, "a", CAR, (at, at + 15), &InlayOptions::default());
        assert_eq!(some.len(), 1);
        assert_eq!(some[0].kind, HintKind::ImplicitSpecialization);
        assert!(inlay_hints(
            &nav,
            &ws,
            "nope",
            CAR,
            (0, CAR.len()),
            &InlayOptions::default()
        )
        .is_empty());
    }
}
