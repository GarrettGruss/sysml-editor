//! `sysml diagram check`: problems of one `.sysmld` text, resolved against the model.
//!
//! Errors: the file does not parse, an item refers to an element that no longer exists, an edge's
//! end node is missing. Warnings: stale routes, line crossings and node overlaps (measured from
//! the saved positions and routes, so they can differ slightly from the editor's drawing, which
//! only the webview lays out), and pins or derived lines that cannot be resolved.
//! Codes `edge-crossings` is the one the editor's diagram lint uses. No `vscode` or LSP types.

use super::{read, refresh, upgrade, Diagram, Directory, Versioned};
use crate::validate::Severity;
use serde_json::Value;
use std::collections::{HashMap, HashSet};

pub const UNREADABLE: &str = "diagram-unreadable";
pub const UNKNOWN_ELEMENT: &str = "unknown-element";
pub const MISSING_END: &str = "edge-missing-end";
pub const STALE_ROUTE: &str = "stale-route";
pub const CROSSINGS: &str = "edge-crossings";
pub const OVERLAP: &str = "node-overlap";
pub const UNRESOLVED_PIN: &str = "unresolved-pin";
pub const UNRESOLVED_DERIVED: &str = "unresolved-derived-edge";

/// How far (px) a route end may be from its node's box before the route is stale.
const STALE_TOLERANCE: f64 = 8.0;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiagramProblem {
    /// Diagram-local key of the node or edge; absent for the file.
    pub item: Option<String>,
    pub severity: Severity,
    pub code: &'static str,
    pub message: String,
}

fn num(n: &Option<serde_json::Number>) -> Option<f64> {
    n.as_ref().and_then(serde_json::Number::as_f64)
}

fn pts(v: &Option<Value>) -> Vec<(f64, f64)> {
    v.as_ref()
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|p| Some((p.get("x")?.as_f64()?, p.get("y")?.as_f64()?)))
                .collect()
        })
        .unwrap_or_default()
}

type Rect = (f64, f64, f64, f64);
/// Edge key, source key, target key (empty for a derived line) and the saved route.
type Route<'a> = (&'a str, &'a str, &'a str, Vec<(f64, f64)>);

fn rect_of(n: &super::Node) -> Option<Rect> {
    Some((num(&n.x)?, num(&n.y)?, num(&n.w)?, num(&n.h)?))
}

fn dist_to_rect(p: (f64, f64), r: Rect) -> f64 {
    let dx = (r.0 - p.0).max(p.0 - (r.0 + r.2)).max(0.0);
    let dy = (r.1 - p.1).max(p.1 - (r.1 + r.3)).max(0.0);
    dx.hypot(dy)
}

fn orient(a: (f64, f64), b: (f64, f64), c: (f64, f64)) -> f64 {
    (b.0 - a.0) * (c.1 - a.1) - (b.1 - a.1) * (c.0 - a.0)
}

/// Proper crossing of two segments (shared end points do not count).
fn segments_cross(a: ((f64, f64), (f64, f64)), b: ((f64, f64), (f64, f64))) -> bool {
    let (d1, d2) = (orient(b.0, b.1, a.0), orient(b.0, b.1, a.1));
    let (d3, d4) = (orient(a.0, a.1, b.0), orient(a.0, a.1, b.1));
    d1 * d2 < 0.0 && d3 * d4 < 0.0
}

/// Problems of a `.sysmld` text.
pub fn check_text(text: &str, dir: &dyn Directory) -> Vec<DiagramProblem> {
    let mut out = Vec::new();
    let mut d: Diagram = match read(text) {
        Err(e) => {
            out.push(DiagramProblem {
                item: None,
                severity: Severity::Error,
                code: UNREADABLE,
                message: e,
            });
            return out;
        }
        Ok(Versioned::V2(d)) => d,
        Ok(Versioned::V1(v1)) => upgrade(&v1, dir).0,
    };
    let rep = refresh(&mut d, dir);
    let pin_keys: HashSet<&str> = d
        .nodes
        .iter()
        .filter(|n| {
            n.extra.get("pin").and_then(Value::as_bool) == Some(true) || n.key.starts_with("pin:")
        })
        .map(|n| n.key.as_str())
        .collect();
    for u in &rep.unresolved {
        let pin = pin_keys.contains(u.key.as_str());
        out.push(DiagramProblem {
            item: Some(u.key.clone()),
            severity: if pin {
                Severity::Warning
            } else {
                Severity::Error
            },
            code: if pin { UNRESOLVED_PIN } else { UNKNOWN_ELEMENT },
            message: if pin {
                format!(
                    "Pin {} cannot be resolved to a model element ({}).",
                    u.key, u.hint
                )
            } else {
                format!(
                    "{} refers to an element that no longer exists ({}).",
                    u.key, u.hint
                )
            },
        });
    }
    let nodes: HashMap<&str, &super::Node> = d.nodes.iter().map(|n| (n.key.as_str(), n)).collect();
    let mut routes: Vec<Route> = Vec::new();
    for e in &d.edges {
        let mut ok = true;
        for (end, key) in [("source", &e.source), ("target", &e.target)] {
            if !nodes.contains_key(key.as_str()) {
                ok = false;
                out.push(DiagramProblem {
                    item: Some(e.key.clone()),
                    severity: Severity::Error,
                    code: MISSING_END,
                    message: format!("Edge {} has no {end} node {key}.", e.key),
                });
            }
        }
        let p = pts(&e.points);
        if ok && p.len() >= 2 {
            let (s, t) = (nodes[e.source.as_str()], nodes[e.target.as_str()]);
            for (name, point, node) in [("source", p[0], s), ("target", p[p.len() - 1], t)] {
                if let Some(r) = rect_of(node) {
                    if dist_to_rect(point, r) > STALE_TOLERANCE {
                        out.push(DiagramProblem {
                            item: Some(e.key.clone()),
                            severity: Severity::Warning,
                            code: STALE_ROUTE,
                            message: format!(
                                "The route of edge {} no longer joins its {name} node {}; move a node or reroute the line.",
                                e.key, node.key
                            ),
                        });
                        break;
                    }
                }
            }
            routes.push((&e.key, &e.source, &e.target, p));
        }
    }
    if let Some(de) = d.extra.get("derivedEdges").and_then(Value::as_object) {
        for (id, layout) in de {
            // `d:style:source:target`: both ends are node keys (keys may hold ':', so match the source by prefix).
            let found = nodes.keys().any(|s| {
                id.strip_prefix("d:")
                    .and_then(|r| r.split_once(':'))
                    .and_then(|(_, r)| r.strip_prefix(s))
                    .and_then(|t| t.strip_prefix(':'))
                    .is_some_and(|t| nodes.contains_key(t))
            });
            if !found {
                out.push(DiagramProblem {
                    item: Some(id.clone()),
                    severity: Severity::Warning,
                    code: UNRESOLVED_DERIVED,
                    message: format!("Derived line {id} has a saved route but its end nodes are not in the diagram."),
                });
            } else {
                let p = pts(&layout.get("points").cloned());
                if p.len() >= 2 {
                    routes.push((id, "", "", p));
                }
            }
        }
    }
    // Crossings between routes that share no node.
    let mut pairs = Vec::new();
    for i in 0..routes.len() {
        for j in i + 1..routes.len() {
            let (a, b) = (&routes[i], &routes[j]);
            if !a.1.is_empty() && (a.1 == b.1 || a.1 == b.2 || a.2 == b.1 || a.2 == b.2) {
                continue;
            }
            let hit = a.3.windows(2).any(|s| {
                b.3.windows(2)
                    .any(|t| segments_cross((s[0], s[1]), (t[0], t[1])))
            });
            if hit {
                pairs.push(format!("{} x {}", a.0, b.0));
            }
        }
    }
    if !pairs.is_empty() {
        let shown = pairs.iter().take(5).cloned().collect::<Vec<_>>().join(", ");
        let more = if pairs.len() > 5 {
            format!(", and {} more", pairs.len() - 5)
        } else {
            String::new()
        };
        out.push(DiagramProblem {
            item: None,
            severity: Severity::Warning,
            code: CROSSINGS,
            message: format!(
                "{} line crossing{}: {shown}{more}; rearrange nodes or run auto layout. Measured from the saved routes.",
                pairs.len(),
                if pairs.len() == 1 { "" } else { "s" }
            ),
        });
    }
    // Overlaps between nodes that are not nested.
    let ancestors = |start: &str| -> HashSet<String> {
        let mut v = HashSet::new();
        let mut k = start.to_string();
        while let Some(p) = nodes.get(k.as_str()).and_then(|n| n.parent.clone()) {
            if !v.insert(p.clone()) {
                break;
            }
            k = p;
        }
        v
    };
    let rects: Vec<(&super::Node, Rect)> = d
        .nodes
        .iter()
        .filter_map(|n| Some((n, rect_of(n)?)))
        .collect();
    for i in 0..rects.len() {
        for j in i + 1..rects.len() {
            let ((a, ra), (b, rb)) = (rects[i], rects[j]);
            if ancestors(&a.key).contains(&b.key) || ancestors(&b.key).contains(&a.key) {
                continue;
            }
            if ra.0 < rb.0 + rb.2 && rb.0 < ra.0 + ra.2 && ra.1 < rb.1 + rb.3 && rb.1 < ra.1 + ra.3
            {
                out.push(DiagramProblem {
                    item: Some(a.key.clone()),
                    severity: Severity::Warning,
                    code: OVERLAP,
                    message: format!("Nodes {} and {} overlap.", a.key, b.key),
                });
            }
        }
    }
    out
}
