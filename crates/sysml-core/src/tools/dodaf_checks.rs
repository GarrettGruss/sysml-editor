//! Plan checks beyond the tables (port of `src/dodaf/checks.ts`): intentionally empty views, a
//! missing measurable requirement, a missing Standard and weak SV-4 flows.

use super::dodaf_tables::*;
use crate::workspace::Eid;
use std::collections::HashMap;

/// Units that make a number a measurable target when it follows the number (lower case).
const UNITS: &[&str] = &[
    "ms", "s", "sec", "secs", "second", "seconds", "min", "mins", "minute", "minutes", "h", "hr",
    "hrs", "hour", "hours", "hz", "khz", "mhz", "ghz", "kb", "mb", "gb", "tb", "m", "km", "cm",
    "mm", "kg", "mph", "kph", "db", "percent", "fps", "bps", "kbps", "mbps", "gbps",
];

fn is_word(c: Option<&char>) -> bool {
    c.is_some_and(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '.')
}

/// `hasMeasurable`: `text` holds a number with a unit or a number compared with `<` or `>`.
pub(super) fn has_measurable(text: &str) -> bool {
    let t: Vec<char> = text.chars().collect();
    let mut i = 0;
    while i < t.len() {
        if !t[i].is_ascii_digit() || (i > 0 && is_word(t.get(i - 1))) {
            i += 1;
            continue;
        }
        let mut j = i;
        while j < t.len()
            && (t[j].is_ascii_digit()
                || (t[j] == '.' && t.get(j + 1).is_some_and(|c| c.is_ascii_digit())))
        {
            j += 1;
        }
        let mut b = i as isize - 1;
        while b >= 0 && t[b as usize] == ' ' {
            b -= 1;
        }
        if b >= 0 && (t[b as usize] == '<' || t[b as usize] == '>') {
            return true;
        }
        while t.get(j) == Some(&' ') {
            j += 1;
        }
        if t.get(j) == Some(&'[') || t.get(j) == Some(&'%') {
            return true;
        }
        let mut k = j;
        while k < t.len() && t[k].is_ascii_alphabetic() {
            k += 1;
        }
        if k > j
            && !t
                .get(k)
                .is_some_and(|c| c.is_ascii_alphanumeric() || *c == '_')
        {
            let w: String = t[j..k].iter().collect::<String>().to_lowercase();
            if UNITS.contains(&w.as_str()) {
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
    Some(Gap::new("SV-5a", None, "No requirement states a measurable target (a number with a unit, such as `5 [s]` or `within 5 seconds`, or a comparison such as `< 5`): add the timing or performance requirement the architecture must meet".into()))
}

/// `standardGap`: no `@Standard` under `root`, so StdV-1 is empty.
pub(super) fn standard_gap(d: &Dx, root: Eid) -> Option<Gap> {
    if !d.annotated(root, "Standard").is_empty() {
        return None;
    }
    Some(Gap::new("StdV-1", None, "No @Standard is modelled, so StdV-1 is empty: tag the standards the architecture follows with @Standard, or mark the view intentionally empty with @IntentionallyEmpty { viewId = \"StdV-1\"; reason = \"...\"; }".into()))
}

/// `declaredEmpty`: views marked `@IntentionallyEmpty { viewId = "OV-4"; reason = "..."; }` under
/// `root`, view id to reason. The first reason given for a view wins.
pub(super) fn declared_empty(d: &Dx, root: Eid) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for el in d.descendants(root) {
        for m in d.metadata_members(el, "IntentionallyEmpty") {
            let view = d.attribute_value(m, "viewId").filter(|v| !v.is_empty());
            let reason = d
                .attribute_value(m, "reason")
                .map(|r| r.trim().to_string())
                .filter(|r| !r.is_empty());
            let (Some(view), Some(reason)) = (view, reason) else {
                continue;
            };
            for v in view.split(|c: char| c == ',' || c.is_whitespace()) {
                if !v.is_empty() && !out.contains_key(v) {
                    out.insert(v.to_string(), reason.clone());
                }
            }
        }
    }
    out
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
