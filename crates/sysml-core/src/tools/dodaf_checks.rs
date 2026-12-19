//! Plan checks beyond the tables (port of `src/dodaf/checks.ts`): intentionally empty views, a
//! missing measurable requirement, a missing Standard and weak SV-4 flows.

use super::dodaf_gen::VIEW_IDS;
use super::dodaf_tables::*;
use crate::workspace::Eid;
use std::collections::HashMap;

/// Units that make a number a measurable target when it follows the number (lower case).
const UNITS: &[&str] = &[
    "ms", "us", "\u{b5}s", "\u{3bc}s", "s", "sec", "secs", "second", "seconds", "min", "mins",
    "minute", "minutes", "h", "hr", "hrs", "hour", "hours", "hz", "khz", "mhz", "ghz", "kb", "mb",
    "gb", "tb", "m", "km", "cm", "mm", "ft", "kg", "lb", "mph", "kph", "db", "percent", "fps",
    "bps", "kbps", "mbps", "gbps", "n", "w", "kw", "k", "\u{b0}c",
];

fn is_word(c: Option<&char>) -> bool {
    c.is_some_and(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '.')
}

fn is_space(c: Option<&char>) -> bool {
    matches!(c, Some(' ' | '\t' | '\u{a0}'))
}

fn is_unit_char(c: char) -> bool {
    c.is_ascii_alphabetic() || c == '\u{b5}' || c == '\u{3bc}' || c == '\u{b0}'
}

fn ends_word(c: Option<&char>) -> bool {
    !c.is_some_and(|c| c.is_ascii_alphanumeric() || *c == '_')
}

fn is_unit(t: &[char], from: usize, to: usize) -> bool {
    let w: String = t[from..to].iter().collect::<String>().to_lowercase();
    UNITS.contains(&w.as_str())
}

fn starts_with_at(t: &[char], i: usize, w: &str) -> bool {
    w.chars().enumerate().all(|(n, c)| t.get(i + n) == Some(&c))
}

/// `hasMeasurable`: `text` holds a number (or TBR / TBD) with a unit, or compared with `<` or `>`
/// (not the arrow `->`).
pub(super) fn has_measurable(text: &str) -> bool {
    let t: Vec<char> = text.chars().collect();
    let mut i = 0;
    while i < t.len() {
        let before = if i > 0 { t.get(i - 1) } else { None };
        let mut j = i;
        if t[i].is_ascii_digit() && !is_word(before) {
            while j < t.len()
                && (t[j].is_ascii_digit()
                    || (t[j] == '.' && t.get(j + 1).is_some_and(|c| c.is_ascii_digit())))
            {
                j += 1;
            }
        } else if (starts_with_at(&t, i, "TBD") || starts_with_at(&t, i, "TBR"))
            && !is_word(before)
            && ends_word(t.get(i + 3))
        {
            j = i + 3;
        } else {
            i += 1;
            continue;
        }
        let mut b = i as isize - 1;
        while b >= 0 && is_space(t.get(b as usize)) {
            b -= 1;
        }
        if b >= 0 && t[b as usize] == '=' {
            b -= 1;
        }
        if b >= 0
            && (t[b as usize] == '<' || t[b as usize] == '>')
            && !(b >= 1 && t[b as usize - 1] == '-')
        {
            return true;
        }
        while is_space(t.get(j)) {
            j += 1;
        }
        if t.get(j) == Some(&'[') || t.get(j) == Some(&'%') {
            return true;
        }
        let mut k = j;
        while k < t.len() && is_unit_char(t[k]) {
            k += 1;
        }
        if k > j && ends_word(t.get(k)) && is_unit(&t, j, k) {
            return true;
        }
        if t.get(k) == Some(&'/') {
            let mut e = k + 1;
            while e < t.len() && is_unit_char(t[e]) {
                e += 1;
            }
            if e > k + 1 && ends_word(t.get(e)) && is_unit(&t, k + 1, e) {
                return true;
            }
        }
        i = j;
    }
    false
}

/// `measurableGap`: requirements exist under `root` but none states a measurable target.
pub(super) fn measurable_gap(d: &Dx, root: Eid) -> Option<Gap> {
    let reqs: Vec<Eid> = d
        .descendants(root)
        .into_iter()
        .filter(|&e| matches!(d.el(e).kind.as_str(), "requirement" | "requirement def"))
        .collect();
    if reqs.is_empty() || reqs.iter().any(|&r| has_measurable(d.text(r))) {
        return None;
    }
    Some(Gap::new("SV-5a", None, "No requirement states a measurable target (a number with a unit, such as `5 [s]` or `within 5 seconds`, or a comparison such as `< 5`): state a target value, using TBR for an estimate or TBD when unknown, for the timing or performance the architecture must meet".into()))
}

/// `standardGap`: no `@Standard` under `root`, so StdV-1 is empty.
pub(super) fn standard_gap(d: &Dx, root: Eid) -> Option<Gap> {
    if !d.annotated(root, "Standard").is_empty() {
        return None;
    }
    Some(Gap::new("StdV-1", None, "No @Standard is modelled, so StdV-1 is empty: tag the standards the architecture follows with @Standard, or mark the view intentionally empty with a comment: comment /* StdV-1 is intentionally left empty: <reason> */".into()))
}

const EMPTY_PHRASE: &str = "intentionally left empty";

fn is_id_char(c: Option<char>) -> bool {
    c.is_some_and(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
}

/// `declaredEmpty`: views marked intentionally empty by a standard SysML `comment` under `root`
/// whose text names a view id (case ignored) and says "intentionally left empty": view id to the
/// reason (the text after the phrase, or the whole text). The first comment for a view wins. The
/// second result holds the comment that gave each reason.
pub(super) fn declared_empty(d: &Dx, root: Eid) -> (HashMap<String, String>, HashMap<String, Eid>) {
    let mut out: HashMap<String, String> = HashMap::new();
    let mut comments: HashMap<String, Eid> = HashMap::new();
    for el in d.descendants(root) {
        if d.el(el).kind != "comment" {
            continue;
        }
        let doc = d.doc(el);
        let text = doc.trim();
        let lower = text.to_lowercase();
        let chars: Vec<char> = lower.chars().collect();
        let phrase: Vec<char> = EMPTY_PHRASE.chars().collect();
        let Some(at) = (0..chars.len()).find(|&i| chars[i..].starts_with(&phrase)) else {
            continue;
        };
        let orig: Vec<char> = text.chars().collect();
        let tail: String = orig.iter().skip(at + phrase.len()).collect();
        let after = tail
            .trim_start_matches(|c: char| c.is_whitespace() || ":;,.-".contains(c))
            .trim();
        let reason = if after.is_empty() { text } else { after };
        for id in VIEW_IDS.iter() {
            let l: Vec<char> = id.to_lowercase().chars().collect();
            let found = (0..at.min(chars.len())).any(|i| {
                chars[i..].starts_with(&l)
                    && !is_id_char(i.checked_sub(1).map(|j| chars[j]))
                    && !is_id_char(chars.get(i + l.len()).copied())
            });
            if found && !out.contains_key(*id) {
                out.insert(id.to_string(), reason.to_string());
                comments.insert(id.to_string(), el);
            }
        }
    }
    (out, comments)
}

/// `flowItem`: the item type named by `flow of X from ... to ...`.
pub(super) fn flow_item(text: &str) -> Option<String> {
    let mut clean = String::new();
    let mut rest = text;
    while let Some(a) = rest.find("/*") {
        clean.push_str(&rest[..a]);
        clean.push(' ');
        match rest[a + 2..].find("*/") {
            Some(e) => rest = &rest[a + 2 + e + 2..],
            None => {
                rest = "";
                break;
            }
        }
    }
    clean.push_str(rest);
    let t: Vec<&str> = clean.split_whitespace().collect();
    let from = t.iter().position(|x| *x == "from");
    let of = t.iter().position(|x| *x == "of")?;
    let next = t.get(of + 1)?;
    (from.is_none_or(|f| of < f) && *next != "from")
        .then(|| next.trim_end_matches([';', ',']).to_string())
}

/// `weakFlowGap`: SV-4 flows between two system functions that only connect them (no item, or an
/// item that is not the type of the output or input it joins).
pub(super) fn weak_flow_gap(d: &Dx, root: Eid) -> Option<Gap> {
    let fns: Vec<Eid> = d
        .annotated(root, "SystemFunction")
        .into_iter()
        .filter(|&f| d.kind(f).starts_with("action"))
        .collect();
    if fns.len() < 2 {
        return None;
    }
    let fn_of = |n: &str, from: Eid| -> Option<Eid> {
        let f = d.resolve(n.split('.').next().unwrap_or(""), from)?;
        fns.contains(&f).then_some(f)
    };
    let kin = |e: Eid| -> Vec<Eid> {
        let mut v = vec![e];
        v.extend(d.el(e).specializes.iter().filter_map(|s| d.resolve(s, e)));
        v
    };
    let mut weak: Vec<String> = Vec::new();
    for m in d.descendants(root) {
        let x = d.el(m);
        if x.kind != "flow" || x.ends.len() < 2 {
            continue;
        }
        let (Some(a), Some(b)) = (fn_of(&x.ends[0], m), fn_of(&x.ends[1], m)) else {
            continue;
        };
        if a == b {
            continue;
        }
        let name = format!(
            "{} to {}",
            d.name(a).unwrap_or("undefined"),
            d.name(b).unwrap_or("undefined")
        );
        let Some(item) = flow_item(d.text(m)) else {
            weak.push(format!("{name} carries no item"));
            continue;
        };
        let Some(it) = d.resolve(&item, m) else {
            continue;
        };
        for end in &x.ends[..2] {
            if !end.contains('.') {
                continue;
            }
            let ft = d.resolve(end, m).map(|f| d.types(f)).unwrap_or_default();
            if !ft.is_empty()
                && !ft
                    .iter()
                    .any(|&t| kin(t).contains(&it) || kin(it).contains(&t))
            {
                let names: Vec<String> = ft
                    .iter()
                    .map(|&t| d.name(t).map(str::to_string).unwrap_or_else(|| d.label(t)))
                    .collect();
                weak.push(format!(
                    "{name} carries {item} but {end} is typed {}",
                    names.join(", ")
                ));
                break;
            }
        }
    }
    if weak.is_empty() {
        return None;
    }
    let more = if weak.len() > 12 { "; ..." } else { "" };
    Some(Gap::new("SV-4", None, format!(
        "SV-4 function chain is weak: {}{more}. Give each flow between functions the item that one function outputs and the next takes in (matching types)",
        weak.iter().take(12).cloned().collect::<Vec<_>>().join("; ")
    )))
}

/// Flows under `root` that carry a named item: (flow, item name, resolved item, end elements).
fn item_flows(d: &Dx, root: Eid) -> Vec<(Eid, String, Eid, Vec<Option<Eid>>)> {
    let mut out = Vec::new();
    for m in d.descendants(root) {
        let x = d.el(m);
        if x.kind != "flow" || x.ends.len() < 2 {
            continue;
        }
        let Some(name) = flow_item(d.text(m)) else {
            continue;
        };
        let Some(it) = d.resolve(&name, m) else {
            continue;
        };
        let ends = x.ends[..2]
            .iter()
            .map(|e| d.resolve(e.split('.').next().unwrap_or(""), m))
            .collect();
        out.push((m, name, it, ends));
    }
    out
}

fn related(d: &Dx, a: Eid, b: Eid) -> bool {
    let kin = |e: Eid| -> Vec<Eid> {
        let mut v = vec![e];
        v.extend(d.el(e).specializes.iter().filter_map(|s| d.resolve(s, e)));
        v
    };
    kin(a).contains(&b) || kin(b).contains(&a)
}

/// Exchanges (item flows between tagged performers or systems) that no `#OperationalActivity` or
/// `#SystemFunction` takes in or puts out (as a typed member, or as a flow inside or between them), and OV-2 exchanges with no SV-2 counterpart.
pub(super) fn exchange_gaps(d: &Dx, root: Eid, sv2: bool) -> Vec<Gap> {
    let perf = d.annotated(root, "OperationalPerformer");
    let sys = d.annotated(root, "System");
    let mut acts = d.annotated(root, "OperationalActivity");
    acts.extend(d.annotated(root, "SystemFunction"));
    let flows = item_flows(d, root);
    let ties = |e: Option<Eid>, set: &[Eid]| e.is_some_and(|e| set.contains(&e));
    let ov: Vec<_> = flows
        .iter()
        .filter(|f| ties(f.3[0], &perf) || ties(f.3[1], &perf))
        .collect();
    let sv: Vec<_> = flows
        .iter()
        .filter(|f| ties(f.3[0], &sys) && ties(f.3[1], &sys))
        .collect();
    let mut gaps = Vec::new();
    if !acts.is_empty() {
        // Items that flow inside an activity or function, or between activities or functions.
        let inner: Vec<Eid> = flows
            .iter()
            .filter(|g| {
                g.3.iter().any(|e| ties(*e, &acts))
                    || acts.iter().any(|&a| d.descendants(a).contains(&g.0))
            })
            .map(|g| g.2)
            .collect();
        let mut seen: Vec<Eid> = Vec::new();
        for f in ov.iter().chain(sv.iter()) {
            if seen.contains(&f.2) {
                continue;
            }
            seen.push(f.2);
            let used = acts.iter().any(|&a| {
                d.descendants(a)
                    .into_iter()
                    .any(|m| d.types(m).iter().any(|&t| related(d, t, f.2)))
            }) || inner.iter().any(|&i| related(d, i, f.2));
            if !used {
                gaps.push(Gap::new(
                    if sv.iter().any(|g| g.2 == f.2) { "SV-2" } else { "OV-2" },
                    Some(d.label(f.0)),
                    format!(
                        "exchange of {} is produced or consumed by no OV-5 activity or SV-4 function: give an activity or function an `out item` or `in item` of type {}",
                        f.1, f.1
                    ),
                ));
            }
        }
    }
    if sv2 && !sys.is_empty() {
        let mut seen: Vec<Eid> = Vec::new();
        for f in &ov {
            if seen.contains(&f.2) || sv.iter().any(|g| related(d, g.2, f.2)) {
                continue;
            }
            seen.push(f.2);
            gaps.push(Gap::new(
                "SV-2",
                Some(d.label(f.0)),
                format!(
                    "OV-2 exchange of {} has no SV-2 exchange between systems (an external performer such as the caller is missing from SV-2): add a #System for that performer and a flow of {} to or from it",
                    f.1, f.1
                ),
            ));
        }
    }
    gaps
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measurable_numbers() {
        assert!(has_measurable("within 5 seconds"));
        assert!(has_measurable("latency <= 200 [ms]"));
        assert!(has_measurable("uptime of 99.9%"));
        assert!(has_measurable("value < 5"));
        assert!(!has_measurable("shall dispatch quickly"));
        assert!(!has_measurable("version2 and 3 units"));
        assert!(has_measurable("within TBD s"));
        assert!(has_measurable("latency TBD [ms]"));
        assert!(!has_measurable("value is TBD"));
        assert!(!has_measurable("a -> 5 b"));
        assert!(has_measurable("x >= 5"));
        assert!(has_measurable("5\u{a0}ms"));
        assert!(has_measurable("10 calls/min"));
        assert!(has_measurable("20 \u{b0}C"));
        assert!(has_measurable("3 \u{b5}s"));
        assert!(has_measurable("40 W"));
    }

    #[test]
    fn flow_items() {
        assert_eq!(
            flow_item("flow of Msg from a.o to b.i;").as_deref(),
            Some("Msg")
        );
        assert_eq!(flow_item("flow from a to b;"), None);
    }
}
