//! The one table of relationship kinds for a pair of elements: which are valid and why the
//! others are not (port of `src/edit/relationship-kinds.ts`, design D96). Only the structural
//! rules are applied here; the planners of verify, derivation and include are not ported yet, so
//! their entries carry the structural verdict only.

use super::specialize::subsetting_problem;
use super::Project;
use crate::workspace::Eid;
use serde::Serialize;

/// One kind with its verdict.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct KindEntry {
    pub kind: &'static str,
    pub valid: bool,
    /// "A <kind> cannot go from <A> to <B>: <reason>" (absent when valid).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

fn is_req(k: &str) -> bool {
    k == "requirement" || k == "requirement def"
}

fn is_case(k: &str) -> bool {
    k == "verification" || k == "verification def"
}

fn starts_with_word(kind: &str, words: &[&str]) -> bool {
    words.iter().any(|w| {
        kind.strip_prefix(w)
            .is_some_and(|r| !r.starts_with(|c: char| c.is_alphanumeric() || c == '_'))
    })
}

fn shared_owner(p: &Project, a: Eid, b: Eid) -> Option<Eid> {
    let mut chain = Vec::new();
    let mut o = p.ws.owner(a);
    while let Some(x) = o {
        chain.push(x);
        o = p.ws.owner(x);
    }
    let mut o = p.ws.owner(b);
    while let Some(x) = o {
        if chain.contains(&x) {
            return Some(x);
        }
        o = p.ws.owner(x);
    }
    None
}

const ACTION_NODE_KINDS: [&str; 16] = [
    "action",
    "perform",
    "send",
    "accept",
    "assign",
    "terminate",
    "if",
    "while",
    "loop",
    "for",
    "fork",
    "join",
    "decide",
    "merge",
    "perform action",
    "ref action",
];
const CONTROL_KINDS: [&str; 4] = ["fork", "join", "decide", "merge"];

fn behavior_node(p: &Project, e: Eid) -> bool {
    let el = p.el(e);
    (ACTION_NODE_KINDS.contains(&el.kind.as_str()) && el.is_usage)
        || CONTROL_KINDS.contains(&el.kind.as_str())
}

fn state_node(p: &Project, e: Eid) -> bool {
    let el = p.el(e);
    el.is_usage && (el.kind == "state" || el.kind == "state def" || el.kind.ends_with(" state"))
}

/// The relationship kinds from `source` to `target` and a reason for each refused kind. With
/// `deep`, specialization also runs its planner (cycles, duplicates).
pub fn relationship_kinds(p: &Project, source: Eid, target: Eid, deep: bool) -> Vec<KindEntry> {
    let (s, t) = (p.el(source), p.el(target));
    let (sl, tl) = (p.describe(source), p.describe(target));
    let mut out = Vec::new();
    let mut add = |kind: &'static str, problem: Option<String>| {
        out.push(match problem {
            None => KindEntry {
                kind,
                valid: true,
                reason: None,
            },
            Some(r) => KindEntry {
                kind,
                valid: false,
                reason: Some(format!("A {kind} cannot go from {sl} to {tl}: {r}")),
            },
        })
    };
    let same = (source == target).then(|| "the two elements are the same".to_string());
    let named = |e: Eid| {
        p.el(e)
            .name
            .is_none()
            .then(|| format!("{} has no name", p.describe(e)))
    };

    let sp = same.clone().or_else(|| {
        if !s.is_definition {
            Some(format!(
                "{sl} is a {}; only definitions can be specialized",
                s.kind
            ))
        } else if !t.is_definition || t.kind != s.kind {
            Some(format!(
                "{sl} is a {} and can only specialize another {}",
                s.kind, s.kind
            ))
        } else {
            None
        }
    });
    let sp = sp.or_else(|| {
        if deep {
            super::specialize::plan_specialize(p, source, target)
                .err()
                .map(|r| r.refused)
        } else {
            None
        }
    });
    add("specialization", sp);

    let (req_first, req_second) = (is_req(&s.kind), is_req(&t.kind));
    add(
        "satisfy",
        same.clone().or_else(|| {
            if req_first == req_second {
                Some(
                    "one end must be a requirement and the other the element that satisfies it"
                        .into(),
                )
            } else if (if req_first { t } else { s }).kind.contains("package") {
                Some("a package cannot satisfy a requirement".into())
            } else {
                None
            }
        }),
    );
    let (req, vc) = if req_first { (s, t) } else { (t, s) };
    add(
        "verify",
        same.clone().or_else(|| {
            (!(is_req(&req.kind) && is_case(&vc.kind))).then(|| {
                "one end must be a requirement and the other a verification case".to_string()
            })
        }),
    );
    add(
        "derivation",
        same.clone().or_else(|| {
            if !req_first || !req_second {
                Some("both ends must be requirements".into())
            } else if s.kind == "requirement def" || t.kind == "requirement def" {
                Some("a derivation connects requirement usages, not definitions".into())
            } else {
                None
            }
        }),
    );
    add(
        "allocate",
        same.clone()
            .or_else(|| named(source))
            .or_else(|| named(target)),
    );
    add(
        "dependency",
        same.clone()
            .or_else(|| named(source))
            .or_else(|| named(target)),
    );
    let owner = shared_owner(p, source, target);
    const CONNECTABLE: [&str; 6] = ["part", "port", "item", "interface", "ref", "reference"];
    add(
        "connection",
        same.clone().or_else(|| {
            if !starts_with_word(&s.kind, &CONNECTABLE)
                || s.is_definition
                || !starts_with_word(&t.kind, &CONNECTABLE)
                || t.is_definition
            {
                Some("both ends must be part, port or item usages".into())
            } else if owner.is_none() {
                Some("the two elements have no common owner to hold the connection".into())
            } else {
                None
            }
        }),
    );
    let is_port_usage = |k: &str, usage: bool| usage && (k == "port" || k.ends_with(" port"));
    let is_feature = |k: &str, usage: bool| {
        usage
            && starts_with_word(
                k,
                &["part", "port", "item", "attribute", "ref", "reference"],
            )
    };
    add(
        "interface",
        same.clone().or_else(|| {
            if !is_port_usage(&s.kind, s.is_usage) || !is_port_usage(&t.kind, t.is_usage) {
                Some("both ends must be port usages".into())
            } else if owner.is_none() {
                Some("the two ports have no common owner to hold the interface".into())
            } else {
                None
            }
        }),
    );
    add(
        "binding",
        same.clone().or_else(|| {
            if !is_feature(&s.kind, s.is_usage) || !is_feature(&t.kind, t.is_usage) {
                Some("both ends must be part, port, item or attribute usages".into())
            } else if owner.is_none() {
                Some("the two features have no common owner to hold the binding".into())
            } else {
                None
            }
        }),
    );
    add("subsetting", subsetting_problem(p, source, target));
    const FLOWABLE: [&str; 5] = ["action", "part", "port", "item", "perform"];
    add(
        "flow",
        same.clone().or_else(|| {
            if !starts_with_word(&s.kind, &FLOWABLE)
                || !starts_with_word(&t.kind, &FLOWABLE)
                || s.is_definition
                || t.is_definition
            {
                Some("both ends must be action, part, port or item usages".into())
            } else if owner.is_none() {
                Some("the two elements have no common owner to hold the flow".into())
            } else {
                None
            }
        }),
    );
    add(
        "succession",
        same.clone().or_else(|| {
            if !behavior_node(p, source) || !behavior_node(p, target) {
                Some("both ends must be actions or control nodes".into())
            } else if p.ws.owner(source) != p.ws.owner(target) {
                Some("both ends must be in the same action".into())
            } else {
                None
            }
        }),
    );
    add(
        "transition",
        same.clone().or_else(|| {
            if !state_node(p, source) || !state_node(p, target) {
                Some("both ends must be states".into())
            } else if p.ws.owner(source) != p.ws.owner(target) {
                Some("both ends must be in the same state".into())
            } else {
                None
            }
        }),
    );
    add(
        "include",
        same.or_else(|| {
            if !(s.kind == "use case" || s.kind == "use case def") {
                Some(format!(
                    "{sl} is a {}; only a use case can include another",
                    s.kind
                ))
            } else if t.kind != "use case def" {
                Some(format!(
                    "{tl} is a {}; the included element must be a use case definition",
                    t.kind
                ))
            } else {
                None
            }
        }),
    );
    out
}

impl Project {
    /// The workspace or library element with this qualified name; `uri` picks among merged declarations.
    pub fn find_by_qualified_name(&self, qn: &str, uri: Option<&str>) -> Option<Eid> {
        let all = self.ws.with_qualified_name(qn);
        uri.and_then(|u| all.iter().copied().find(|e| self.ws.uri(e.doc) == u))
            .or_else(|| all.first().copied())
    }

    /// The named elements of the workspace (library content left out, document order) that `from` can be
    /// related to: at least one valid kind. As `(qualified name, uri)`, the candidates of Create Relationship.
    pub fn relationship_candidates(&self, from: Eid) -> Vec<(String, String)> {
        let mut out = Vec::new();
        let docs: Vec<u32> = self.ws.workspace_docs().map(|(slot, _)| slot).collect();
        for doc in docs {
            let mut stack: Vec<Eid> = self.ws.doc_roots(doc).collect::<Vec<_>>();
            stack.reverse();
            while let Some(e) = stack.pop() {
                let el = self.ws.el(e);
                if e != from && el.name.is_some() {
                    if let Some(qn) = &el.qualified_name {
                        if relationship_kinds(self, from, e, false)
                            .iter()
                            .any(|k| k.valid)
                        {
                            out.push((qn.clone(), self.ws.uri(doc).to_string()));
                        }
                    }
                }
                let mut kids: Vec<Eid> = self.ws.members(e).collect();
                kids.reverse();
                stack.extend(kids);
            }
        }
        out
    }
}
