//! Variability planners (port of `src/edit/variability.ts` and `src/model/variability.ts`, D116):
//! `variation` and `variant` declarations, marking an element a variation, and choosing a
//! variant of a variation point in a usage (`part :>> engine = engine::'4cylEngine';`).

use super::connect::EndArg;
use super::delete::plan_delete;
use super::insert::{build_decl, name_clash, MemberSpec};
use super::redefine::{plan_redefine, RedefineSpec};
use super::refs::{insert_with_imports, ImportNeed};
use super::text::detect_indent_unit;
use super::{refuse, PlanResult, Position, Project, Refused, SidecarChange, TextEdit};
use crate::model::names::{quote_name, split_qualified};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use std::collections::HashSet;

/// A variant to add: a name and, optionally, the definition it is typed by.
pub(super) struct VariantSpec {
    pub name: String,
    pub ty: Option<EndArg>,
}

pub(super) struct VariationSpec {
    /// Usage keyword: `part`, `item`, `attribute`, `action`, ...
    pub kind: String,
    /// Declare a `variation <kind> def` instead of a usage.
    pub definition: bool,
    pub name: String,
    pub ty: Option<EndArg>,
    pub variants: Vec<VariantSpec>,
}

/// Usage kinds a variation can be of.
const VARIATION_KINDS: [&str; 18] = [
    "part",
    "item",
    "attribute",
    "port",
    "action",
    "state",
    "requirement",
    "verification",
    "occurrence",
    "connection",
    "interface",
    "allocation",
    "constraint",
    "calc",
    "view",
    "use case",
    "analysis",
    "concern",
];

/// The usage keyword of a declaration kind: `part def` gives `part`.
fn usage_kind(kind: &str) -> &str {
    kind.strip_suffix(" def").unwrap_or(kind)
}

const PREFIX_WORDS: [&str; 15] = [
    "public",
    "private",
    "protected",
    "abstract",
    "variation",
    "variant",
    "ref",
    "readonly",
    "derived",
    "end",
    "individual",
    "timeslice",
    "snapshot",
    "in",
    "out",
];

fn char_boundary_down(s: &str, mut i: usize) -> usize {
    i = i.min(s.len());
    while !s.is_char_boundary(i) {
        i -= 1;
    }
    i
}

fn char_boundary_up(s: &str, mut i: usize) -> usize {
    while i < s.len() && !s.is_char_boundary(i) {
        i += 1;
    }
    i.min(s.len())
}

/// The modifier words written before the declaration's kind (`variation`, `variant`, `abstract`, ...).
pub(super) fn leading_words(p: &Project, e: Eid) -> Vec<String> {
    let Some(doc) = p.doc_of(e) else {
        return Vec::new();
    };
    let text = &doc.text;
    let s = p.el(e).span.start;
    // `variant` (and `abstract`) may be written before the element's own range starts.
    let lo = char_boundary_up(text, s.saturating_sub(60));
    let mut before = &text[lo..s];
    let mut words: Vec<String> = Vec::new();
    let mut chain: Vec<String> = Vec::new();
    loop {
        let trimmed = before.trim_end();
        if trimmed.len() == before.len() {
            break;
        }
        let w_start = trimmed
            .rfind(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
            .map_or(0, |i| i + 1);
        let word = &trimmed[w_start..];
        if !matches!(
            word,
            "variant" | "variation" | "abstract" | "individual" | "timeslice" | "snapshot"
        ) {
            break;
        }
        // `\b` before the word: start of the window or a non-word character is there.
        chain.insert(0, word.to_string());
        before = &trimmed[..w_start];
    }
    words.extend(chain);
    let end = char_boundary_down(text, s + 200);
    let slice = &text[s..end];
    let n = prefix_len(slice);
    words.extend(slice[..n].split_whitespace().map(str::to_string));
    words
}

/// Length of the leading `(modifier\s+)*` of `s`.
fn prefix_len(s: &str) -> usize {
    let mut pos = 0;
    loop {
        let rest = &s[pos..];
        let w_end = rest
            .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
            .unwrap_or(rest.len());
        let word = &rest[..w_end];
        let after = &rest[w_end..];
        let ws = after.len() - after.trim_start().len();
        if ws == 0 || !(PREFIX_WORDS.contains(&word) || word == "inout") {
            return pos;
        }
        pos += w_end + ws;
    }
}

pub(crate) fn is_variation(p: &Project, e: Eid) -> bool {
    leading_words(p, e).iter().any(|w| w == "variation")
}

/// The name of a variant: a `variant part a;` is named `a`, a `variant a;` by what it refers to.
pub(crate) fn variant_name(p: &Project, e: Eid) -> Option<String> {
    let el = p.el(e);
    el.name.clone().or_else(|| {
        if el.kind == "variant" {
            el.ends.first().map(|s| {
                if s.len() >= 2 && s.starts_with('\'') && s.ends_with('\'') {
                    s[1..s.len() - 1].to_string()
                } else {
                    s.clone()
                }
            })
        } else {
            None
        }
    })
}

pub(crate) fn is_variant(p: &Project, e: Eid) -> bool {
    p.el(e).kind == "variant" || leading_words(p, e).iter().any(|w| w == "variant")
}

/// A time slice or snapshot of an occurrence: `timeslice t;` has that kind, `timeslice part t;` the
/// kind `part`.
pub(crate) fn is_portion(p: &Project, e: Eid) -> bool {
    let el = p.el(e);
    matches!(el.kind.as_str(), "timeslice" | "snapshot")
        || (el.is_usage
            && leading_words(p, e)
                .iter()
                .any(|w| w == "timeslice" || w == "snapshot"))
}

/// The variants a variation point offers: its own `variant` members, or those of the variation
/// definition that types it.
pub(crate) fn variants_of(p: &Project, variation: Eid) -> Vec<Eid> {
    fn go(p: &Project, r: &Resolver, v: Eid, seen: &mut HashSet<Eid>) -> Vec<Eid> {
        if !seen.insert(v) {
            return Vec::new();
        }
        let own: Vec<Eid> = p.ws.members(v).filter(|&m| is_variant(p, m)).collect();
        if !own.is_empty() {
            return own;
        }
        let el = p.el(v);
        for n in el.type_names.iter().chain(&el.specializes) {
            let scope = p.ws.owner(v).unwrap_or(v);
            if let Some(def) = r.resolve(n, scope) {
                if is_variation(p, def) {
                    let found = go(p, r, def, seen);
                    if !found.is_empty() {
                        return found;
                    }
                }
            }
        }
        Vec::new()
    }
    go(p, &Resolver::new(&p.ws), variation, &mut HashSet::new())
}

/// Where the declaration's kind keyword starts: after a visibility keyword, before the other
/// modifiers' kind.
fn kind_start(p: &Project, e: Eid) -> usize {
    let text = p.doc_of(e).map(|d| d.text.as_str()).unwrap_or("");
    let s = p.el(e).span.start;
    let end = char_boundary_down(text, s + 200);
    let slice = &text[s..end];
    let mut pos = 0;
    loop {
        let rest = &slice[pos..];
        let w_end = rest
            .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
            .unwrap_or(rest.len());
        let word = &rest[..w_end];
        let after = &rest[w_end..];
        let ws = after.len() - after.trim_start().len();
        if ws == 0
            || !matches!(
                word,
                "public" | "private" | "protected" | "abstract" | "variation" | "variant"
            )
        {
            return s + pos;
        }
        pos += w_end + ws;
    }
}

fn variant_decl(
    p: &Project,
    owner: Eid,
    kind: &str,
    v: &VariantSpec,
) -> Result<(String, Vec<ImportNeed>), Refused> {
    build_decl(
        p,
        owner,
        &MemberSpec {
            kind: format!("variant {kind}"),
            name: Some(v.name.clone()),
            ty: v.ty.as_ref().map(clone_end),
            ..MemberSpec::default()
        },
    )
}

fn clone_end(e: &EndArg) -> EndArg {
    match e {
        EndArg::El(x) => EndArg::El(*x),
        EndArg::Text(t) => EndArg::Text(t.clone()),
    }
}

/// Why `el` cannot be a variation, or None.
fn variation_problem(p: &Project, e: Eid) -> Option<String> {
    let el = p.el(e);
    if !(el.is_definition || el.is_usage) {
        return Some(format!(
            "{} is a {} and cannot be a variation.",
            p.describe(e),
            el.kind
        ));
    }
    if matches!(
        el.kind.as_str(),
        "ref" | "connection" | "interface" | "allocation"
    ) || !VARIATION_KINDS.contains(&usage_kind(&el.kind))
    {
        return Some(format!("A {} cannot be a variation.", el.kind));
    }
    None
}

fn created(p: &Project, owner: Eid, kind: &str, name: &str) -> SidecarChange {
    SidecarChange::Create {
        owner: p.id_of(owner).unwrap_or_default().to_string(),
        kind: kind.to_string(),
        name: Some(name.to_string()),
    }
}

/// Add a `variant <kind> name [: Type];` to a variation.
pub(super) fn plan_add_variant(p: &Project, variation: Eid, spec: &VariantSpec) -> PlanResult {
    p.check_element(variation)?;
    if !is_variation(p, variation) {
        return refuse(format!(
            "{} is not a variation; make it one first (sysml_create_variation) or choose a variation.",
            p.describe(variation)
        ));
    }
    if spec.name.trim().is_empty() {
        return refuse("Give the variant a name.");
    }
    if let Some(dup) = name_clash(p, Some(variation), &[Some(&spec.name)], None) {
        return refuse(dup);
    }
    let kind = usage_kind(&p.el(variation).kind).to_string();
    let (text, needs) = variant_decl(p, variation, &kind, spec)?;
    let edits = insert_with_imports(p, variation, &[text], &needs, &Position::End, None)?;
    let mut plan = p.finish(
        edits,
        &[variation],
        format!("Add variant {} to {}", spec.name, p.describe(variation)),
    )?;
    plan.sidecar.push(created(p, variation, &kind, &spec.name));
    Ok(plan)
}

/// `variation part def V { variant part a; variant part b; }` (or a usage) as a new member of `owner`.
pub(super) fn plan_create_variation(p: &Project, owner: Eid, spec: &VariationSpec) -> PlanResult {
    let doc = p.check_element(owner)?;
    if !VARIATION_KINDS.contains(&spec.kind.as_str()) {
        return refuse(format!(
            "'{}' cannot be a variation; use part, item, attribute, port, action, state or another usage kind.",
            spec.kind
        ));
    }
    if spec.definition && spec.ty.is_some() {
        return refuse("A variation definition has no type; its variants are its members.");
    }
    let mut names: Vec<Option<&str>> = vec![Some(&spec.name)];
    names.extend(spec.variants.iter().map(|v| Some(v.name.as_str())));
    if let Some(dup) = name_clash(p, Some(owner), &names, None) {
        return refuse(dup);
    }
    let vnames: Vec<&str> = spec.variants.iter().map(|v| v.name.as_str()).collect();
    let uniq: HashSet<&&str> = vnames.iter().collect();
    if uniq.len() != vnames.len() {
        return refuse("Two variants have the same name.");
    }
    let (head, mut needs) = build_decl(
        p,
        owner,
        &MemberSpec {
            kind: format!(
                "variation {}{}",
                spec.kind,
                if spec.definition { " def" } else { "" }
            ),
            name: Some(spec.name.clone()),
            ty: spec.ty.as_ref().map(clone_end),
            ..MemberSpec::default()
        },
    )?;
    let unit = detect_indent_unit(&doc.text);
    let mut lines: Vec<String> = Vec::new();
    for v in &spec.variants {
        let (t, n) = variant_decl(p, owner, &spec.kind, v)?;
        lines.push(format!("{unit}{t}"));
        needs.extend(n);
    }
    let decl = if lines.is_empty() {
        head
    } else {
        let h = head.strip_suffix(';').unwrap_or(&head);
        format!("{h} {{\n{}\n}}", lines.join("\n"))
    };
    let edits = insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?;
    let kind = format!("{}{}", spec.kind, if spec.definition { " def" } else { "" });
    let mut plan = p.finish(
        edits,
        &[owner],
        format!("Add variation {} to {}", spec.name, p.describe(owner)),
    )?;
    plan.sidecar.push(created(p, owner, &kind, &spec.name));
    Ok(plan)
}

/// Turn a definition or usage into a variation (`on`), or back into an ordinary element (`off`,
/// only when it has no variants).
pub(super) fn plan_set_variation(p: &Project, e: Eid, on: bool) -> PlanResult {
    let doc = p.check_element(e)?;
    let el = p.el(e);
    let d = p.describe(e);
    let is_var = is_variation(p, e);
    if on {
        if let Some(problem) = variation_problem(p, e) {
            return refuse(problem);
        }
        if is_var {
            return refuse(format!("{d} is already a variation."));
        }
        if is_variant(p, e) {
            return refuse(format!(
                "{d} is a variant; a variant is not also a variation here."
            ));
        }
        if leading_words(p, e).iter().any(|w| w == "abstract") {
            return refuse(format!(
                "{d} is abstract; remove abstract first, a variation is written without it here."
            ));
        }
        let at = kind_start(p, e);
        return p.finish(
            vec![TextEdit {
                uri: doc.uri.clone(),
                start: at,
                end: at,
                new_text: "variation ".into(),
            }],
            &[e],
            format!("Make {d} a variation"),
        );
    }
    if !is_var {
        return refuse(format!("{d} is not a variation."));
    }
    if p.ws.members(e).any(|m| is_variant(p, m)) {
        return refuse(format!("{d} still has variants; delete them first."));
    }
    // Only the element's own header: the keyword right before the range, or among the modifiers
    // at its start (never an earlier element's).
    let text = &doc.text;
    let s0 = el.span.start;
    let lo = char_boundary_up(text, s0.saturating_sub(40));
    let back = &text[lo..s0];
    let (at, len);
    let bt = back.trim_end();
    let back_hit = bt.ends_with("variation") && bt.len() < back.len();
    if back_hit {
        // `variation\s+$`: the keyword (and the blanks after it) right before the range.
        let kw = bt.len() - "variation".len();
        at = lo + kw;
        len = back.len() - kw;
    } else {
        let end = char_boundary_down(text, s0 + 200);
        let slice = &text[s0..end];
        // `^(?:(?:public|private|protected|abstract)\s+)*?(variation\s+)`
        let mut pos = 0;
        let mut found = None;
        loop {
            let rest = &slice[pos..];
            let w_end = rest
                .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_'))
                .unwrap_or(rest.len());
            let word = &rest[..w_end];
            let after = &rest[w_end..];
            let ws = after.len() - after.trim_start().len();
            if ws == 0 {
                break;
            }
            if word == "variation" {
                found = Some((pos, w_end + ws));
                break;
            }
            if !matches!(word, "public" | "private" | "protected" | "abstract") {
                break;
            }
            pos += w_end + ws;
        }
        let Some((o, l)) = found else {
            return refuse("The variation keyword was not found.");
        };
        at = s0 + o;
        len = l;
    }
    p.finish(
        vec![TextEdit {
            uri: doc.uri.clone(),
            start: at,
            end: at + len,
            new_text: String::new(),
        }],
        &[e],
        format!("Make {d} an ordinary {}", el.kind),
    )
}

/// Mark an existing member of a variation as a variant (`variant part a;`).
pub(super) fn plan_mark_variant(p: &Project, e: Eid) -> PlanResult {
    let doc = p.check_element(e)?;
    let el = p.el(e);
    let d = p.describe(e);
    let owner_ok = p.ws.owner(e).is_some_and(|o| is_variation(p, o));
    if !owner_ok {
        return refuse(format!(
            "{d} is not a member of a variation; only members of a variation are variants."
        ));
    }
    if is_variant(p, e) {
        return refuse(format!("{d} is already a variant."));
    }
    if !el.is_usage {
        return refuse(format!("{d} is a {}; a variant is a usage.", el.kind));
    }
    if leading_words(p, e).iter().any(|w| w == "abstract") {
        return refuse(format!(
            "{d} is abstract; remove abstract first, a variant is written without it here."
        ));
    }
    let at = kind_start(p, e);
    p.finish(
        vec![TextEdit {
            uri: doc.uri.clone(),
            start: at,
            end: at,
            new_text: "variant ".into(),
        }],
        &[e],
        format!("Make {d} a variant"),
    )
}

fn same_name(r: &str, name: &str) -> bool {
    split_qualified(r).pop().as_deref() == Some(name)
}

/// The member of `usage` that redefines the variation point called `name`, when it has one.
pub(super) fn choice_member(p: &Project, usage: Eid, name: &str) -> Option<Eid> {
    p.ws.members(usage)
        .find(|&m| p.el(m).redefines.iter().any(|r| same_name(r, name)))
}

/// The text of a choice: `engine::'4cylEngine'`.
pub(super) fn choice_text(p: &Project, point: Eid, variant: Eid) -> String {
    format!(
        "{}::{}",
        quote_name(p.el(point).name.as_deref().unwrap_or_default()),
        quote_name(&variant_name(p, variant).unwrap_or_default())
    )
}

/// Where the `= value` of a declaration header is (offsets in `head`): from the blank before
/// `=`, the value, and the end of the value.
pub(super) fn value_span(head: &str) -> Option<(usize, usize, usize)> {
    let bytes = head.as_bytes();
    let is_ws = |b: u8| matches!(b, b' ' | b'\t' | b'\n' | b'\r' | 0x0b | 0x0c);
    // Try each start; a start is either the beginning of the head or one char not in `=!<>:` and not blank.
    let mut starts: Vec<(usize, usize)> = vec![(0, 0)]; // (match start, prefix length)
    for (i, c) in head.char_indices() {
        if !(matches!(c, '=' | '!' | '<' | '>' | ':') || c.is_whitespace()) {
            starts.push((i, c.len_utf8()));
        }
    }
    starts.sort();
    for (ms, pre) in starts {
        let mut k = ms + pre;
        let ws1 = k;
        while k < bytes.len() && is_ws(bytes[k]) {
            k += 1;
        }
        if k >= bytes.len() || bytes[k] != b'=' || bytes.get(k + 1) == Some(&b'=') {
            continue;
        }
        let w1 = k - ws1;
        k += 1;
        let ws2 = k;
        while k < bytes.len() && is_ws(bytes[k]) {
            k += 1;
        }
        let w2 = k - ws2;
        let vstart = k;
        while k < bytes.len() && bytes[k] != b';' && bytes[k] != b'{' {
            k += 1;
        }
        let value = &head[vstart..k];
        let from = ms + pre;
        let value_from = from + w1 + 1 + w2;
        return Some((from, value_from, value_from + value.trim_end().len()));
    }
    None
}

/// The declaration header of `e`: from its start to its body, or to before the final `;`.
pub(super) fn head_of(p: &Project, e: Eid) -> String {
    let text = p.doc_of(e).map(|d| d.text.as_str()).unwrap_or("");
    let el = p.el(e);
    let end = el
        .body_span
        .map_or(el.span.start.max(el.span.end.saturating_sub(1)), |b| {
            b.start
        });
    text[el.span.start..end.max(el.span.start)].to_string()
}

/// Choose the variant of the variation point `point` (a feature `usage` inherits) in `usage`:
/// `part :>> engine = engine::'4cylEngine';` is added, or the value of the redefinition already
/// there is replaced. Without a `variant` the choice is cleared.
pub(super) fn plan_set_variant(
    p: &Project,
    usage: Eid,
    point: Eid,
    variant: Option<Eid>,
) -> PlanResult {
    p.check_element(usage)?;
    let ue = p.el(usage);
    if !ue.is_usage {
        return refuse(format!(
            "{} is a {}; a variant is chosen in a usage that inherits the variation point.",
            p.describe(usage),
            ue.kind
        ));
    }
    let Some(pname) = p.el(point).name.clone() else {
        return refuse("The variation point has no name.");
    };
    let vs = variants_of(p, point);
    if vs.is_empty() {
        return refuse(format!("{} is not a variation point.", p.describe(point)));
    }
    if let Some(v) = variant {
        if !vs.contains(&v) {
            return refuse(format!(
                "{} is not a variant of {}.",
                variant_name(p, v).unwrap_or_else(|| "variant".into()),
                p.describe(point)
            ));
        }
    }
    let Some(own) = choice_member(p, usage, &pname) else {
        let Some(v) = variant else {
            return refuse(format!(
                "{} has not chosen a variant of {}.",
                p.describe(usage),
                p.describe(point)
            ));
        };
        return plan_redefine(
            p,
            usage,
            point,
            &RedefineSpec {
                value: Some(choice_text(p, point, v)),
                ..RedefineSpec::default()
            },
        );
    };
    let head = head_of(p, own);
    let v = value_span(&head);
    let oe = p.el(own);
    let s = oe.span.start;
    let uri = p.doc_of(own).map(|d| d.uri.clone()).unwrap_or_default();
    let edit = match variant {
        None => {
            let Some((from, _, to)) = v else {
                return refuse(format!(
                    "{} has not chosen a variant of {}.",
                    p.describe(usage),
                    p.describe(point)
                ));
            };
            if oe.body_span.is_none() && oe.types.is_empty() && oe.multiplicity.is_none() {
                return plan_delete(p, own);
            }
            TextEdit {
                uri,
                start: s + from,
                end: s + to,
                new_text: String::new(),
            }
        }
        Some(vr) => match v {
            Some((_, value_from, to)) => TextEdit {
                uri,
                start: s + value_from,
                end: s + to,
                new_text: choice_text(p, point, vr),
            },
            None => {
                let at = s + head.trim_end().len();
                TextEdit {
                    uri,
                    start: at,
                    end: at,
                    new_text: format!(" = {}", choice_text(p, point, vr)),
                }
            }
        },
    };
    let what = match variant {
        Some(vr) => format!(
            "Choose {} for",
            variant_name(p, vr).unwrap_or_else(|| "variant".into())
        ),
        None => "Clear the choice of".into(),
    };
    p.finish(
        vec![edit],
        &[usage, point],
        format!("{what} {} in {}", p.describe(point), p.describe(usage)),
    )
}
