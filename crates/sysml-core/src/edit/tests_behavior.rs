//! Unit tests of the batch 3 behavior operations.

use super::tests::{apply, id_of, project, text_after};
use super::*;

#[test]
fn scratch_probe() {
    let src = std::fs::read_to_string(
        std::env::var("PROBE_FILE").unwrap_or("/dev/null".into()),
    )
    .unwrap_or_default();
    if src.is_empty() {
        return;
    }
    let p = project(&[("a.sysml", &src)]);
    let q = std::env::var("PROBE_QN").unwrap();
    let o = p.eid_of_id(&id_of(&p, &q)).unwrap();
    for m in p.ws.members(o) {
        let e = p.el(m);
        eprintln!(
            "{} {:?} {}..{} ends={:?} usage={} body={:?} refs={:?}",
            e.kind, e.name, e.span.start, e.span.end, e.ends, e.is_usage, e.body_span.is_some(), e.references
        );
    }
}
