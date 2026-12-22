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
            "{} line crossing{} (saved routes; the editor may draw a different number): {shown}{more}; rearrange nodes or run auto layout.",
            pairs.len(),
            if pairs.len() == 1 { "" } else { "s" }
        ),
    })
}

// ---------------------------------------------------------------- the bar of a saved file

/// Codes of the bar of a saved diagram (`add-layout-groups` D217): what can be seen from the saved
/// boxes and routes, without the two label rules (`label-over-node`, `outside`), which need the
/// drawing.
pub const BAR_CROSSINGS: &str = "crossings";
pub const BAR_LINE_THROUGH_NODE: &str = "line-through-node";
pub const BAR_NODE_OVERLAP: &str = "node-overlap";
pub const BAR_UNRESOLVED: &str = "unresolved";
/// A node has no saved position: the diagram has not been laid out.
pub const BAR_NO_LAYOUT: &str = "no-layout";

/// A saved node: its place relative to `parent` (the canvas without one).
#[derive(Debug, Clone, Default)]
pub struct BarNode {
    pub id: String,
    pub parent: Option<String>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub w: Option<f64>,
    pub h: Option<f64>,
}

/// A saved line with its route (absolute points; empty when it has none).
#[derive(Debug, Clone, Default)]
pub struct BarEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub points: Vec<Pt>,
}

/// One problem of the bar: the code, the node or line ids it concerns (at most 10) and a message.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BarProblem {
    pub code: &'static str,
    pub items: Vec<String>,
    pub message: String,
}

/// The bar: more than `max_crossings` drawn crossings, a line through a node that is not one of
/// its ends or their containers, overlapping nodes that are not nested, a node or line that does
/// not resolve (`unresolved` lists their ids), and nodes without a saved place.
pub fn bar_problems(
    nodes: &[BarNode],
    edges: &[BarEdge],
    unresolved: &[String],
    max_crossings: usize,
) -> Vec<BarProblem> {
    let mut out = Vec::new();
    let cap = |v: Vec<String>| v.into_iter().take(10).collect::<Vec<_>>();
    if !unresolved.is_empty() {
        out.push(BarProblem {
            code: BAR_UNRESOLVED,
            items: cap(unresolved.to_vec()),
            message: format!(
                "{} item{} no longer resolve{} to a model element.",
                unresolved.len(),
                if unresolved.len() == 1 { "" } else { "s" },
                if unresolved.len() == 1 { "s" } else { "" }
            ),
        });
    }
    let by_id: std::collections::HashMap<&str, &BarNode> =
        nodes.iter().map(|n| (n.id.as_str(), n)).collect();
    let unplaced: Vec<String> = nodes
        .iter()
        .filter(|n| n.x.is_none() || n.y.is_none() || n.w.is_none() || n.h.is_none())
        .map(|n| n.id.clone())
        .collect();
    if !unplaced.is_empty() {
        out.push(BarProblem {
            code: BAR_NO_LAYOUT,
            message: format!("{} nodes have no saved position.", unplaced.len()),
            items: cap(unplaced),
        });
    }
    fn abs(by_id: &std::collections::HashMap<&str, &BarNode>, id: &str) -> Option<Rect> {
        let (mut x, mut y, mut w, mut h) = (0.0, 0.0, 0.0, 0.0);
        let mut cur = id;
        for depth in 0..100 {
            let n = by_id.get(cur)?;
            let (nx, ny) = (n.x?, n.y?);
            if depth == 0 {
                w = n.w?;
                h = n.h?;
            }
            x += nx;
            y += ny;
            match n.parent.as_deref() {
                Some(p) => cur = p,
                None => return Some((x, y, w, h)),
            }
        }
        None
    }
    let ancestors = |start: &str| -> std::collections::HashSet<&str> {
        let mut v = std::collections::HashSet::new();
        let mut k = start;
        while let Some(p) = by_id.get(k).and_then(|n| n.parent.as_deref()) {
            if !v.insert(p) {
                break;
            }
            k = p;
        }
        v
    };
    let rects: Vec<(&str, Rect)> = nodes
        .iter()
        .filter_map(|n| Some((n.id.as_str(), abs(&by_id, &n.id)?)))
        .collect();
    let routes: Vec<(String, Vec<Pt>)> = edges
        .iter()
        .filter(|e| e.points.len() >= 2)
        .map(|e| (e.id.clone(), e.points.clone()))
        .collect();
    let pairs = crossing_pairs(&routes);
    if pairs.len() > max_crossings {
        let mut ids: Vec<String> = Vec::new();
        for (a, b) in &pairs {
            for i in [a, b] {
                if !ids.contains(i) {
                    ids.push(i.clone());
                }
            }
        }
        out.push(BarProblem {
            code: BAR_CROSSINGS,
            message: format!(
                "{} line crossings, more than the {max_crossings} the bar allows.",
                pairs.len()
            ),
            items: cap(ids),
        });
    }
    let mut through = Vec::new();
    for e in edges.iter().filter(|e| e.points.len() >= 2) {
        let skip: std::collections::HashSet<&str> = [e.source.as_str(), e.target.as_str()]
            .into_iter()
            .chain(ancestors(&e.source))
            .chain(ancestors(&e.target))
            .collect();
        for (id, r) in &rects {
            let inside_end = ancestors(id).contains(e.source.as_str())
                || ancestors(id).contains(e.target.as_str());
            if skip.contains(id) || inside_end {
                continue;
            }
            let shrunk = (r.0 + 1.0, r.1 + 1.0, r.2 - 2.0, r.3 - 2.0);
            if shrunk.2 > 0.0
                && shrunk.3 > 0.0
                && e.points
                    .windows(2)
                    .any(|w| segment_hits_rect(w[0], w[1], shrunk))
            {
                through.push(format!("{} x {id}", e.id));
            }
        }
    }
    if !through.is_empty() {
        out.push(BarProblem {
            code: BAR_LINE_THROUGH_NODE,
            message: format!("{} lines run through a node.", through.len()),
            items: cap(through),
        });
    }
    let mut overlapping = Vec::new();
    for i in 0..rects.len() {
        for &(b, rb) in &rects[i + 1..] {
            let (a, ra) = rects[i];
            if ancestors(a).contains(b) || ancestors(b).contains(a) {
                continue;
            }
            if overlaps(ra, rb) {
                overlapping.push(format!("{a} x {b}"));
            }
        }
    }
    if !overlapping.is_empty() {
        out.push(BarProblem {
            code: BAR_NODE_OVERLAP,
            message: format!("{} pairs of nodes overlap.", overlapping.len()),
            items: cap(overlapping),
        });
    }
    out
}

/// Whether the segment `p`-`q` passes through the interior of `r` (Liang-Barsky).
fn segment_hits_rect(p: Pt, q: Pt, r: Rect) -> bool {
    let (dx, dy) = (q.0 - p.0, q.1 - p.1);
    let (mut t0, mut t1) = (0.0f64, 1.0f64);
    for (pk, qk) in [
        (-dx, p.0 - r.0),
        (dx, r.0 + r.2 - p.0),
        (-dy, p.1 - r.1),
        (dy, r.1 + r.3 - p.1),
    ] {
        if pk == 0.0 {
            if qk <= 0.0 {
                return false;
            }
        } else {
            let t = qk / pk;
            if pk < 0.0 {
                t0 = t0.max(t);
            } else {
                t1 = t1.min(t);
            }
            if t0 >= t1 {
                return false;
            }
        }
    }
    t0 < t1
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

    fn bn(id: &str, x: f64, y: f64, w: f64, h: f64) -> BarNode {
        BarNode {
            id: id.into(),
            x: Some(x),
            y: Some(y),
            w: Some(w),
            h: Some(h),
            ..Default::default()
        }
    }

    #[test]
    fn bar_clean_diagram_has_no_problem() {
        let n = [
            bn("a", 0.0, 0.0, 50.0, 30.0),
            bn("b", 200.0, 0.0, 50.0, 30.0),
        ];
        let e = [BarEdge {
            id: "e1".into(),
            source: "a".into(),
            target: "b".into(),
            points: vec![(50.0, 15.0), (200.0, 15.0)],
        }];
        assert!(bar_problems(&n, &e, &[], 10).is_empty());
    }

    #[test]
    fn bar_names_each_problem_code() {
        let mut n = vec![
            bn("a", 0.0, 0.0, 50.0, 30.0),
            bn("b", 400.0, 0.0, 50.0, 30.0),
            bn("c", 200.0, 0.0, 50.0, 30.0),
            bn("d", 210.0, 10.0, 50.0, 30.0),
        ];
        let e = [BarEdge {
            id: "e1".into(),
            source: "a".into(),
            target: "b".into(),
            points: vec![(50.0, 15.0), (400.0, 15.0)],
        }];
        let codes: Vec<&str> = bar_problems(&n, &e, &["n9".to_string()], 10)
            .iter()
            .map(|p| p.code)
            .collect();
        assert!(codes.contains(&BAR_LINE_THROUGH_NODE));
        assert!(codes.contains(&BAR_NODE_OVERLAP));
        assert!(codes.contains(&BAR_UNRESOLVED));
        n[0].x = None;
        let codes: Vec<&str> = bar_problems(&n, &[], &[], 10)
            .iter()
            .map(|p| p.code)
            .collect();
        assert!(codes.contains(&BAR_NO_LAYOUT));
    }

    #[test]
    fn bar_counts_crossings_against_the_limit() {
        let e = |id: &str, p: [Pt; 2]| BarEdge {
            id: id.into(),
            points: p.to_vec(),
            ..Default::default()
        };
        let edges = [
            e("h", [(0.0, 50.0), (100.0, 50.0)]),
            e("v", [(50.0, 0.0), (50.0, 100.0)]),
        ];
        assert!(bar_problems(&[], &edges, &[], 1).is_empty());
        let p = bar_problems(&[], &edges, &[], 0);
        assert_eq!(p[0].code, BAR_CROSSINGS);
    }
}
