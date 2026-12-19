//! `sysml diagram check` and `sysml_diagram_check` (#677): the problem type, the codes and the
//! geometry measured from saved positions and routes. Resolution against the model is the diagram
//! tools' own (`tools::diagram_check`), so the check finds exactly the elements the editor finds.
//!
//! Errors: the file does not parse, an item refers to an element that no longer exists, an edge's
//! end node is missing. Warnings: stale routes, line crossings and node overlaps (measured from
//! the saved positions and routes, so they can differ slightly from the editor's drawing, which
//! only the webview lays out), and pins or derived lines that cannot be resolved.
//! `edge-crossings` is the code the editor's diagram lint uses. No `vscode` or LSP types.

use crate::validate::Severity;

pub const UNREADABLE: &str = "diagram-unreadable";
pub const UNKNOWN_ELEMENT: &str = "unknown-element";
pub const MISSING_END: &str = "edge-missing-end";
pub const STALE_ROUTE: &str = "stale-route";
pub const CROSSINGS: &str = "edge-crossings";
pub const OVERLAP: &str = "node-overlap";
pub const UNRESOLVED_PIN: &str = "unresolved-pin";
pub const UNRESOLVED_DERIVED: &str = "unresolved-derived-edge";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiagramProblem {
    /// Diagram-local id of the node or edge; absent for the file.
    pub item: Option<String>,
    pub severity: Severity,
    pub code: &'static str,
    pub message: String,
}

pub type Pt = (f64, f64);
/// x, y, w, h in diagram (absolute) coordinates.
pub type Rect = (f64, f64, f64, f64);

/// A crossing nearer than this to the end of a segment is a junction or a corner (crossings.ts).
const END_EPS: f64 = 0.5;

/// `segmentCrossing` of `src/webview/diagram/crossings.ts`: segments crossing at an angle, away
/// from both of their ends.
fn segment_crossing(p1: Pt, p2: Pt, p3: Pt, p4: Pt) -> bool {
    let (d1x, d1y, d2x, d2y) = (p2.0 - p1.0, p2.1 - p1.1, p4.0 - p3.0, p4.1 - p3.1);
    let den = d1x * d2y - d1y * d2x;
    let (l1, l2) = (d1x.hypot(d1y), d2x.hypot(d2y));
    if l1 == 0.0 || l2 == 0.0 || den.abs() < 1e-9 * l1 * l2 {
        return false;
    }
    let t = ((p3.0 - p1.0) * d2y - (p3.1 - p1.1) * d2x) / den;
    let u = ((p3.0 - p1.0) * d1y - (p3.1 - p1.1) * d1x) / den;
    !(t * l1 <= END_EPS
        || (1.0 - t) * l1 <= END_EPS
        || u * l2 <= END_EPS
        || (1.0 - u) * l2 <= END_EPS)
}

/// `bendCrossing`: an interior bend of `a` on the inside of a segment of `b`, passing through.
fn bend_crossing(a: &[Pt], b: &[Pt]) -> bool {
    for i in 1..a.len().saturating_sub(1) {
        let v = a[i];
        for j in 1..b.len() {
            let (p, q) = (b[j - 1], b[j]);
            let (dx, dy) = (q.0 - p.0, q.1 - p.1);
            let len = dx.hypot(dy);
            if len == 0.0 {
                continue;
            }
            let t = ((v.0 - p.0) * dx + (v.1 - p.1) * dy) / len;
            if t <= END_EPS
                || t >= len - END_EPS
                || ((v.0 - p.0) * dy - (v.1 - p.1) * dx).abs() / len > 0.5
            {
                continue;
            }
            let side = |r: Pt| dx * (r.1 - p.1) - dy * (r.0 - p.0);
            if side(a[i - 1]) * side(a[i + 1]) < 0.0 {
                return true;
            }
        }
    }
    false
}

/// The pairs of lines that cross, as the editor counts them (`drawnCrossings`): a line with the
/// same points as an earlier one is drawn once, every segment crossing counts, and a pair without
/// one counts once for a bend that passes through the other line. Lines that share an end node
/// are measured too, as in the editor.
pub fn crossing_pairs(routes: &[(String, Vec<Pt>)]) -> Vec<(String, String)> {
    let mut seen = std::collections::HashSet::new();
    let unique: Vec<&(String, Vec<Pt>)> = routes
        .iter()
        .filter(|(_, p)| {
            seen.insert(
                p.iter()
                    .map(|q| format!("{},{}", q.0.round(), q.1.round()))
                    .collect::<Vec<_>>()
                    .join(" "),
            )
        })
        .collect();
    let mut out = Vec::new();
    for i in 0..unique.len() {
        let (ia, pa) = unique[i];
        if pa.len() < 2 {
            continue;
        }
        for &(ib, pb) in &unique[i + 1..] {
            if pb.len() < 2 {
                continue;
            }
            let mut n = 0;
            for s in pa.windows(2) {
                for t in pb.windows(2) {
                    if segment_crossing(s[0], s[1], t[0], t[1]) {
                        n += 1;
                    }
                }
            }
            if n == 0 && (bend_crossing(pa, pb) || bend_crossing(pb, pa)) {
                n = 1;
            }
            for _ in 0..n {
                out.push((ia.clone(), ib.clone()));
            }
        }
    }
    out
}

/// Whether two boxes overlap (touching edges do not).
pub fn overlaps(a: Rect, b: Rect) -> bool {
    a.0 < b.0 + b.2 && b.0 < a.0 + a.2 && a.1 < b.1 + b.3 && b.1 < a.1 + a.3
}

/// The `edge-crossings` warning for `pairs` (the editor's lint wording), if any.
pub fn crossings_problem(pairs: &[(String, String)]) -> Option<DiagramProblem> {
    if pairs.is_empty() {
        return None;
    }
    let shown = pairs
        .iter()
        .take(5)
        .map(|(a, b)| format!("{a} x {b}"))
        .collect::<Vec<_>>()
        .join(", ");
    let more = if pairs.len() > 5 {
        format!(", and {} more", pairs.len() - 5)
    } else {
        String::new()
    };
    Some(DiagramProblem {
        item: None,
        severity: Severity::Warning,
        code: CROSSINGS,
        message: format!(
            "{} line crossing{}: {shown}{more}; rearrange nodes or run auto layout. Measured from the saved routes.",
            pairs.len(),
            if pairs.len() == 1 { "" } else { "s" }
        ),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn r(id: &str, p: &[Pt]) -> (String, Vec<Pt>) {
        (id.to_string(), p.to_vec())
    }

    #[test]
    fn crossing_lines_count_once() {
        let p = crossing_pairs(&[
            r("a", &[(0.0, 50.0), (100.0, 50.0)]),
            r("b", &[(50.0, 0.0), (50.0, 100.0)]),
        ]);
        assert_eq!(p, vec![("a".to_string(), "b".to_string())]);
    }

    #[test]
    fn meeting_at_an_end_or_merged_is_no_crossing() {
        let p = crossing_pairs(&[
            r("a", &[(0.0, 0.0), (100.0, 0.0)]),
            r("b", &[(100.0, 0.0), (100.0, 100.0)]),
            r("c", &[(0.0, 0.0), (100.0, 0.0)]),
        ]);
        assert!(p.is_empty());
    }

    #[test]
    fn a_bend_on_another_line_that_passes_through_counts() {
        let p = crossing_pairs(&[
            r("a", &[(0.0, 0.0), (50.0, 50.0), (0.0, 100.0)]),
            r("b", &[(50.0, -10.0), (50.0, 110.0)]),
        ]);
        assert!(p.is_empty(), "touching bend does not pass through");
        let p = crossing_pairs(&[
            r("a", &[(0.0, 50.0), (50.0, 50.0), (100.0, 60.0)]),
            r("b", &[(50.0, 0.0), (50.0, 100.0)]),
        ]);
        assert_eq!(p.len(), 1);
    }

    #[test]
    fn touching_boxes_do_not_overlap() {
        assert!(!overlaps((0.0, 0.0, 10.0, 10.0), (10.0, 0.0, 10.0, 10.0)));
        assert!(overlaps((0.0, 0.0, 10.0, 10.0), (9.0, 9.0, 10.0, 10.0)));
    }
}
