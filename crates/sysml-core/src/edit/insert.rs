//! Create a member (port of `src/edit/insert.ts` and `src/edit/body.ts`).

use super::connect::EndArg;
use super::decl::decl_start;
use super::refs::{reference_text, ImportNeed};
use super::text::*;
use super::{
    refuse, Doc, Op, Plan, PlanResult, Position, Project, Refused, SidecarChange, TextEdit,
};
use crate::model::names::quote_name;
use crate::model::ElementId;
use crate::resolve::Resolver;
use crate::syntax_kind::KEYWORDS;
use crate::workspace::Eid;

type Edits = Result<Vec<TextEdit>, Refused>;

/// Members written inside the owner's body braces.
fn body_members(doc: &Doc, owner: ElementId) -> Vec<ElementId> {
    let o = &doc.tree.elements[owner];
    let Some(b) = o.body_span else {
        return Vec::new();
    };
    o.children
        .iter()
        .copied()
        .filter(|&m| {
            let s = &doc.tree.elements[m].span;
            s.start >= b.start && s.end <= b.end
        })
        .collect()
}

/// Edits that insert declarations (each possibly several lines, without indentation) into the
/// body of `owner`, creating the body when the owner ends with `;`. Preserves line endings and
/// indentation; copies the indentation of the owner's existing members.
pub(super) fn insert_decls(
    doc: &Doc,
    owner: ElementId,
    decls: &[String],
    position: &Position,
    after_el: Option<ElementId>,
) -> Edits {
    let text = &doc.text;
    let eol = detect_eol(text);
    let unit = detect_indent_unit(text);
    let o = &doc.tree.elements[owner];
    let owner_indent = line_indent(text, decl_start(doc, o));
    let (os, oe) = (o.span.start, o.span.end);
    let lines = |indent: &str| {
        decls
            .iter()
            .map(|d| indent_lines(d, indent, eol))
            .collect::<Vec<_>>()
            .join(eol)
    };
    let flat = || {
        decls
            .iter()
            .map(|d| flatten(d))
            .collect::<Vec<_>>()
            .join(" ")
    };
    let ed = |start: usize, end: usize, new_text: String| -> Edits {
        Ok(vec![TextEdit {
            uri: doc.uri.clone(),
            start,
            end,
            new_text,
        }])
    };

    let Some(body) = o.body_span else {
        if text.as_bytes().get(oe.wrapping_sub(1)) != Some(&b';') {
            return refuse(format!(
                "A {} cannot have members, so nothing was inserted into it.",
                o.kind
            ));
        }
        let mut ws = oe - 1;
        while ws > os && matches!(text.as_bytes()[ws - 1], b' ' | b'\t') {
            ws -= 1;
        }
        let inner = format!("{owner_indent}{unit}");
        return ed(
            ws,
            oe,
            format!(" {{{eol}{}{eol}{owner_indent}}}", lines(&inner)),
        );
    };

    let (open, close) = (body.start, body.end - 1);
    let members = body_members(doc, owner);
    let toks = &doc.toks;
    let own_line = |m: ElementId| starts_own_line(text, decl_start(doc, &doc.tree.elements[m]));
    let indent_of = |m: Option<ElementId>| {
        m.filter(|&m| own_line(m))
            .map(|m| line_indent(text, decl_start(doc, &doc.tree.elements[m])))
    };
    let last_own = members.iter().copied().rfind(|&m| own_line(m));
    let fallback = || indent_of(last_own).unwrap_or_else(|| format!("{owner_indent}{unit}"));

    let after = |a: ElementId| -> Edits {
        let ae = doc.tree.elements[a].span.end;
        let nl = line_break_at(text, ae);
        let next = toks
            .iter()
            .find(|t| t.start >= ae && (is_code(t) || is_block_comment(t)));
        let inline = match next {
            None => false,
            Some(t) => nl.is_none_or(|n| t.start < n),
        };
        if inline {
            return ed(ae, ae, format!(" {}", flat()));
        }
        match nl {
            None => ed(
                ae,
                ae,
                format!(
                    "{eol}{}",
                    lines(&indent_of(Some(a)).unwrap_or_else(fallback))
                ),
            ),
            Some(n) => ed(
                n + 1,
                n + 1,
                format!(
                    "{}{eol}",
                    lines(&indent_of(Some(a)).unwrap_or_else(fallback))
                ),
            ),
        }
    };
    let before = |f: ElementId| -> Edits {
        let ds = decl_start(doc, &doc.tree.elements[f]);
        if starts_own_line(text, ds) {
            let at = super::decl::attached_start(doc, f);
            return ed(
                at,
                at,
                format!(
                    "{}{eol}",
                    lines(&indent_of(Some(f)).unwrap_or_else(fallback))
                ),
            );
        }
        ed(ds, ds, format!("{} ", flat()))
    };
    let empty = || -> Edits {
        let inner = &text[open + 1..close];
        let close_own_line =
            starts_own_line(text, close) && line_start(text, close) > line_start(text, open);
        if close_own_line {
            let at = line_start(text, close);
            return ed(
                at,
                at,
                format!("{}{eol}", lines(&format!("{owner_indent}{unit}"))),
            );
        }
        if inner.trim().is_empty() {
            return ed(
                open + 1,
                close,
                format!(
                    "{eol}{}{eol}{owner_indent}",
                    lines(&format!("{owner_indent}{unit}"))
                ),
            );
        }
        let sep = if inner.ends_with(char::is_whitespace) {
            ""
        } else {
            " "
        };
        ed(close, close, format!("{sep}{} ", flat()))
    };

    match position {
        Position::End => match members.last() {
            Some(&m) => after(m),
            None => empty(),
        },
        Position::Start => match members.first() {
            Some(&m) => before(m),
            None => empty(),
        },
        Position::After(_) => match after_el.filter(|a| members.contains(a)) {
            Some(a) => after(a),
            None => refuse("The element to insert after is not a member of the target owner."),
        },
    }
}

fn keyword_ok(w: &str) -> bool {
    KEYWORDS.binary_search_by(|k| k.0.cmp(w)).is_ok()
}

/// Short names of requirements are written quoted (`<'R2'>`); others only when needed.
pub(super) fn short_name_text(kind_words: &[&str], short_name: &str) -> String {
    let q = quote_name(short_name);
    if kind_words.contains(&"requirement") && !q.starts_with('\'') {
        format!("'{q}'")
    } else {
        q
    }
}

pub(super) fn normalize_multiplicity(m: &str) -> Option<String> {
    let t = m.trim();
    let inner = if t.starts_with('[') && t.ends_with(']') && t.len() >= 2 {
        t[1..t.len() - 1].trim()
    } else {
        t
    };
    if inner.is_empty() || inner.contains(['[', ']', ';', '{', '}']) {
        return None;
    }
    Some(format!("[{inner}]"))
}

/// Why names cannot go into `owner` (or why `ignore`, already there, cannot take them).
pub(super) fn name_clash(
    p: &Project,
    owner: Option<Eid>,
    names: &[Option<&str>],
    ignore: Option<Eid>,
) -> Option<String> {
    let wanted: Vec<&str> = names.iter().flatten().copied().collect();
    let taken = |m: Eid| {
        Some(m) != ignore && {
            let k = &p.el(m).kind;
            k != "import" && k != "expose"
        }
    };
    let Some(owner) = owner else {
        let ignore = ignore?;
        let mut roots: Vec<Eid> = p.ws.doc_roots(ignore.doc).collect();
        for n in &wanted {
            roots.extend(
                p.ws.with_qualified_name(&quote_name(n))
                    .into_iter()
                    .filter(|x| p.el(*x).owner.is_none()),
            );
        }
        let hit = wanted.iter().find(|n| {
            roots.iter().any(|&m| {
                taken(m)
                    && (p.el(m).name.as_deref() == Some(**n)
                        || p.el(m).short_name.as_deref() == Some(**n))
            })
        });
        return hit.map(|n| format!("There is already a top-level element named '{n}'."));
    };
    let oe = p.el(owner);
    let mut owners = vec![owner];
    if let Some(qn) = &oe.qualified_name {
        for o in p.ws.with_qualified_name(qn) {
            if o != owner && p.el(o).kind == oe.kind {
                owners.push(o);
            }
        }
    }
    for o in owners {
        for n in &wanted {
            if p.ws.members(o).any(|m| {
                taken(m)
                    && (p.el(m).name.as_deref() == Some(*n)
                        || p.el(m).short_name.as_deref() == Some(*n))
            }) {
                return Some(format!(
                    "{} already has a member named '{n}'.",
                    p.describe(owner)
                ));
            }
        }
    }
    let r = Resolver::new(&p.ws);
    for i in r.inherited_members(owner) {
        if Some(i.member) == ignore {
            continue;
        }
        let m = p.el(i.member);
        if let Some(n) = wanted
            .iter()
            .find(|w| m.name.as_deref() == Some(**w) || m.short_name.as_deref() == Some(**w))
        {
            return Some(format!(
                "'{n}' is already inherited by {} from {}; redefinition is not offered, so choose another name.",
                p.describe(owner),
                p.describe(i.declared_in)
            ));
        }
    }
    None
}

/// A declaration built from parts (TypeScript `MemberSpec`): `part <s> 'name' : Type[0..1];`.
#[derive(Default)]
pub(super) struct MemberSpec {
    /// Kind keywords, e.g. `part`, `part def`, `variant part`.
    pub kind: String,
    pub name: Option<String>,
    pub short_name: Option<String>,
    /// An element (written through the reference writer, possibly adding an import) or text as is.
    pub ty: Option<EndArg>,
    pub multiplicity: Option<String>,
    pub visibility: Option<String>,
    pub direction: Option<String>,
}

/// Build the declaration text of a spec and the imports its type needs (TypeScript `buildDeclaration`).
pub(super) fn build_decl(
    p: &Project,
    owner: Eid,
    spec: &MemberSpec,
) -> Result<(String, Vec<ImportNeed>), Refused> {
    let mut needs = Vec::new();
    let type_text = match &spec.ty {
        None => None,
        Some(EndArg::Text(t)) => Some(t.clone()),
        Some(EndArg::El(e)) => {
            let r = reference_text(p, *e, owner)?;
            needs.extend(r.need);
            Some(r.text)
        }
    };
    let text = build_declaration(
        &spec.kind,
        spec.name.as_deref(),
        spec.short_name.as_deref(),
        type_text.as_deref(),
        spec.multiplicity.as_deref(),
        spec.visibility.as_deref(),
        spec.direction.as_deref(),
    )?;
    Ok((text, needs))
}

#[allow(clippy::too_many_arguments)]
fn build_declaration(
    kind: &str,
    name: Option<&str>,
    short_name: Option<&str>,
    type_text: Option<&str>,
    multiplicity: Option<&str>,
    visibility: Option<&str>,
    direction: Option<&str>,
) -> Result<String, Refused> {
    let words: Vec<&str> = kind.split_whitespace().collect();
    if words.is_empty() || words.iter().any(|w| !keyword_ok(w)) {
        return refuse(format!(
            "'{kind}' is not a valid SysML v2 declaration kind."
        ));
    }
    let is_def = words.last() == Some(&"def");
    if type_text.is_some() && is_def {
        return refuse("A definition has no type; specialization is not supported by this edit.");
    }
    if let Some(d) = direction {
        if !["in", "out", "inout"].contains(&d) {
            return refuse("The direction must be in, out or inout.");
        }
        let kw = words.iter().find(|w| **w != "ref");
        if is_def || !matches!(kw, Some(&"port" | &"item" | &"attribute")) {
            return refuse("Only a port, item or attribute usage has a direction.");
        }
    }
    let mut out = String::new();
    if let Some(v) = visibility {
        out.push_str(v);
        out.push(' ');
    }
    if let Some(d) = direction {
        out.push_str(d);
        out.push(' ');
    }
    out.push_str(&words.join(" "));
    if let Some(s) = short_name {
        out.push_str(&format!(" <{}>", short_name_text(&words, s)));
    }
    if let Some(n) = name {
        if n.is_empty() || n.chars().any(|c| c.is_control()) {
            return refuse("The name must be a single line of text.");
        }
        out.push(' ');
        out.push_str(&quote_name(n));
    }
    if let Some(t) = type_text {
        let t = t.trim();
        if t.is_empty() || t.contains([';', '{', '}', '\n']) {
            return refuse("The type is not a valid reference.");
        }
        out.push_str(&format!(" : {t}"));
    }
    if let Some(m) = multiplicity {
        let Some(m) = normalize_multiplicity(m) else {
            return refuse(format!("'{m}' is not a valid multiplicity."));
        };
        out.push_str(&m);
    }
    out.push(';');
    Ok(out)
}

pub(super) fn plan_create(p: &Project, owner: Eid, op: &Op) -> PlanResult {
    let Op::Create {
        decl,
        kind,
        name,
        short_name,
        type_text,
        multiplicity,
        visibility,
        direction,
        documentation,
        value,
        resolve_type,
        position,
        ..
    } = op
    else {
        unreachable!()
    };
    let doc = p.check_element(owner)?;
    let unit = super::text::detect_indent_unit(&doc.text);
    let mut needs: Vec<super::refs::ImportNeed> = Vec::new();
    let (text, label, new_name, new_kind): (String, String, Option<String>, String) = match (
        decl, kind,
    ) {
        (Some(d), _) => {
            let t = d.trim().to_string();
            if t.is_empty() {
                return refuse("The declaration is empty.");
            }
            let label = if t.chars().count() > 40 {
                format!("{}...", t.chars().take(37).collect::<String>())
            } else {
                t.clone()
            };
            (t, label, None, "unknown".into())
        }
        (None, Some(k)) => {
            if let Some(reason) = name_clash(
                p,
                Some(owner),
                &[name.as_deref(), short_name.as_deref()],
                None,
            ) {
                return refuse(reason);
            }
            // A type given as text is resolved against the workspace and the library; the plan
            // writes the reference as the model needs it and adds the import it requires.
            let mut written = type_text.clone().filter(|t| !t.trim().is_empty());
            if let Some(t) = written.clone().filter(|_| *resolve_type) {
                let t = t.trim().to_string();
                let mut found = p.ws.with_qualified_name(&t);
                if found.is_empty() {
                    found = crate::resolve::Resolver::new(&p.ws).resolve_all(&t, owner);
                }
                written = Some(match found.as_slice() {
                        [] => {
                            return refuse(format!(
                                "The type '{t}' does not resolve to an element of the model or the library; nothing was changed."
                            ))
                        }
                        [e] => {
                            let r = super::refs::reference_text(p, *e, owner)?;
                            needs.extend(r.need);
                            r.text
                        }
                        many => {
                            let names: Vec<String> = many
                                .iter()
                                .map(|e| {
                                    p.ws.el(*e)
                                        .qualified_name
                                        .clone()
                                        .unwrap_or_else(|| p.describe(*e))
                                })
                                .collect();
                            return refuse(format!(
                                "The type '{t}' is ambiguous: it could be {}. Give the qualified name.",
                                names.join(", ")
                            ));
                        }
                    });
            }
            let t = build_declaration(
                k,
                name.as_deref(),
                short_name.as_deref(),
                written.as_deref(),
                multiplicity.as_deref(),
                visibility.as_deref(),
                direction.as_deref(),
            )?;
            let t = with_body(t, value.as_deref(), documentation.as_deref(), &unit);
            let label = format!(
                "{k}{}",
                name.as_deref().map(|n| format!(" {n}")).unwrap_or_default()
            );
            (t, label, name.clone(), k.clone())
        }
        _ => return refuse("A create operation needs a declaration or a kind."),
    };
    let after_el = match position {
        Position::After(id) => match p.eid_of_id(id) {
            Some(e) if e.doc == owner.doc => Some(e.el as usize),
            _ => None,
        },
        _ => None,
    };
    let edits = super::refs::insert_with_imports(p, owner, &[text], &needs, position, after_el)?;
    p.validate(&edits)?;
    let owner_id = p.id_of(owner).unwrap_or_default().to_string();
    Ok(Plan {
        description: format!("Add {label} to {}", p.describe(owner)),
        edits,
        affected_ids: vec![owner_id.clone()],
        sidecar: vec![SidecarChange::Create {
            owner: owner_id,
            kind: new_kind,
            name: new_name,
        }],
        ..Plan::default()
    })
}

/// The declaration with a value (`= v`) and a `doc` body when given; the body is indented by one `unit`.
fn with_body(decl: String, value: Option<&str>, documentation: Option<&str>, unit: &str) -> String {
    let mut t = decl.trim_end().trim_end_matches(';').to_string();
    if let Some(v) = value.map(str::trim).filter(|v| !v.is_empty()) {
        t.push_str(&format!(" = {v}"));
    }
    match documentation.map(str::trim).filter(|d| !d.is_empty()) {
        Some(d) => {
            let doc = super::comment::new_comment_decl(
                "doc",
                &super::comment::escape_terminator(d),
                "\n",
                "",
            );
            let body = doc
                .split('\n')
                .collect::<Vec<_>>()
                .join(&format!("\n{unit}"));
            format!("{t} {{\n{unit}{body}\n}}")
        }
        None => format!("{t};"),
    }
}
