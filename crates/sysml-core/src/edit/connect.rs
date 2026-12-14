//! Connectors and relationship statements (port of `src/edit/connect.ts`): connect, interface,
//! bind, satisfy, flow, allocate and dependency.

use super::comment::{escape_terminator, new_comment_decl, trim_blank_lines};
use super::insert::name_clash;
use super::refs::{
    enclosing_package, insert_with_imports, reference_text, widen_to_package_import, ImportNeed,
    RefText,
};
use super::text::detect_indent_unit;
use super::{refuse, PlanResult, Position, Project, Refused};
use crate::model::names::quote_name;
use crate::resolve::Resolver;
use crate::workspace::Eid;

/// An end of a relationship: an element, or text written as is.
pub(super) enum EndArg {
    El(Eid),
    Text(String),
}

fn end_text(p: &Project, owner: Eid, end: &EndArg) -> Result<RefText, Refused> {
    let end = match end {
        EndArg::Text(s) => {
            let t = s.trim();
            if t.is_empty() || t.contains([';', '{', '}', '\n']) {
                return refuse("The connection end is not a valid reference.");
            }
            return Ok(RefText {
                text: t.to_string(),
                need: None,
            });
        }
        EndArg::El(e) => *e,
    };
    let mut names: Vec<String> = Vec::new();
    let mut e = Some(end);
    while let Some(x) = e {
        if x == owner {
            break;
        }
        match &p.el(x).name {
            Some(n) => names.insert(0, quote_name(n)),
            None => {
                names.clear();
                e = None;
                break;
            }
        }
        e = p.ws.owner(x);
    }
    if e == Some(owner) && !names.is_empty() {
        let chain = names.join(".");
        if Resolver::new(&p.ws).resolve(&chain, owner) == Some(end) {
            return Ok(RefText {
                text: chain,
                need: None,
            });
        }
    }
    reference_text(p, end, owner)
}

fn plan_in(
    p: &Project,
    owner: Eid,
    decl: String,
    needs: Vec<ImportNeed>,
    description: String,
    affected: &[Eid],
) -> PlanResult {
    let edits = insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?;
    p.finish_resolving(edits, affected, description)
}

/// `decl;` becomes `decl { doc ... }`: a doc comment in the statement's body.
fn with_doc_body(source: &str, mut decl: String, documentation: &str) -> String {
    let unit = detect_indent_unit(source);
    let body = new_comment_decl(
        "doc",
        &escape_terminator(&trim_blank_lines(&documentation.replace("\r\n", "\n"))),
        "\n",
        "",
    );
    decl.pop();
    decl.push_str(&format!(
        " {{\n{unit}{}\n}}",
        body.split('\n')
            .collect::<Vec<_>>()
            .join(&format!("\n{unit}"))
    ));
    decl
}

pub(super) fn plan_connect(
    p: &Project,
    owner: Eid,
    a: &EndArg,
    b: &EndArg,
    form: &str,
    documentation: Option<&str>,
) -> PlanResult {
    let doc_text = p.check_element(owner)?;
    if !matches!(form, "connect" | "interface" | "bind") {
        return refuse("The form must be connect, interface or bind.");
    }
    let at = end_text(p, owner, a)?;
    let bt = end_text(p, owner, b)?;
    let needs: Vec<ImportNeed> = at.need.iter().chain(bt.need.iter()).cloned().collect();
    let mut decl = if form == "bind" {
        format!("bind {} = {};", at.text, bt.text)
    } else {
        format!("{form} {} to {};", at.text, bt.text)
    };
    if let Some(d) = documentation.filter(|d| !d.trim().is_empty()) {
        decl = with_doc_body(&doc_text.text, decl, d);
    }
    let what = match form {
        "bind" => "Bind",
        "interface" => "Interface",
        _ => "Connect",
    };
    let description = format!(
        "{what} {} {} {} in {}",
        at.text,
        if form == "bind" { "=" } else { "to" },
        bt.text,
        p.describe(owner)
    );
    let mut affected = vec![owner];
    affected.extend([a, b].into_iter().filter_map(|x| match x {
        EndArg::El(e) => Some(*e),
        _ => None,
    }));
    plan_in(p, owner, decl, needs, description, &affected)
}

pub(super) fn plan_satisfy(
    p: &Project,
    requirement: Eid,
    by: Eid,
    owner: Option<Eid>,
) -> PlanResult {
    let Some(target) = owner.or_else(|| enclosing_package(p, p.ws.owner(by).unwrap_or(by))) else {
        return refuse(format!(
            "{} is not inside a package; choose where the satisfy statement goes.",
            p.describe(by)
        ));
    };
    p.check_element(target)?;
    let req = p.el(requirement);
    if !req.kind.contains("requirement") {
        return refuse(format!(
            "{} is a {}, not a requirement.",
            p.describe(requirement),
            req.kind
        ));
    }
    let r = reference_text(p, requirement, target)?;
    let b = end_text(p, target, &EndArg::El(by))?;
    // One wildcard import of the requirement's package, so later satisfy calls add no import of their own.
    let needs: Vec<ImportNeed> = r
        .need
        .iter()
        .map(|n| widen_to_package_import(p, requirement, n.clone()))
        .chain(b.need.iter().cloned())
        .collect();
    plan_in(
        p,
        target,
        format!("satisfy {} by {};", r.text, b.text),
        needs,
        format!("{} satisfies {}", p.describe(by), p.describe(requirement)),
        &[target, requirement, by],
    )
}

/// The optional parts of a flow.
#[derive(Default)]
pub(super) struct FlowSpec {
    pub name: Option<String>,
    pub item_type: Option<EndArg>,
    pub documentation: Option<String>,
}

pub(super) fn plan_flow(
    p: &Project,
    owner: Eid,
    from: &str,
    to: &str,
    spec: &FlowSpec,
) -> PlanResult {
    let doc = p.check_element(owner)?;
    for t in [from, to] {
        if t.trim().is_empty() || t.contains([';', '{', '}', '\n']) {
            return refuse("A flow end must be a feature path or an element name or qualified name, such as answer.out or Pkg::RecordIncident.");
        }
    }
    let mut needs: Vec<ImportNeed> = Vec::new();
    let mut head = "flow".to_string();
    if let Some(n) = &spec.name {
        if n.is_empty() || n.chars().any(|c| c.is_control()) {
            return refuse("The name must be a single line of text.");
        }
        if let Some(clash) = name_clash(p, Some(owner), &[Some(n.as_str())], None) {
            return refuse(clash);
        }
        head.push(' ');
        head.push_str(&quote_name(n));
    }
    if let Some(it) = &spec.item_type {
        let t = match it {
            EndArg::Text(s) => s.trim().to_string(),
            EndArg::El(e) => {
                let r = reference_text(p, *e, owner)?;
                needs.extend(r.need);
                r.text
            }
        };
        if t.is_empty() || t.contains([';', '{', '}', '\n']) || t.chars().any(char::is_whitespace) {
            return refuse("The item type is not a valid reference.");
        }
        head.push_str(&format!(" of {t}"));
    }
    let mut decl = format!("{head} from {} to {};", from.trim(), to.trim());
    if let Some(d) = spec
        .documentation
        .as_deref()
        .filter(|d| !d.trim().is_empty())
    {
        decl = with_doc_body(&doc.text, decl, d);
    }
    let edits = insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?;
    p.finish(
        edits,
        &[owner],
        format!(
            "Flow from {} to {} in {}",
            from.trim(),
            to.trim(),
            p.describe(owner)
        ),
    )
}

pub(super) fn plan_allocate(
    p: &Project,
    source: Eid,
    target: Eid,
    owner: Option<Eid>,
) -> PlanResult {
    if source == target {
        return refuse("An allocation needs two different elements.");
    }
    let Some(wh) = owner.or_else(|| enclosing_package(p, p.ws.owner(source).unwrap_or(source)))
    else {
        return refuse(format!(
            "{} is not inside a package; choose where the allocation goes.",
            p.describe(source)
        ));
    };
    p.check_element(wh)?;
    let a = end_text(p, wh, &EndArg::El(source))?;
    let b = end_text(p, wh, &EndArg::El(target))?;
    let needs: Vec<ImportNeed> = a.need.iter().chain(b.need.iter()).cloned().collect();
    plan_in(
        p,
        wh,
        format!("allocate {} to {};", a.text, b.text),
        needs,
        format!("Allocate {} to {}", p.describe(source), p.describe(target)),
        &[wh, source, target],
    )
}

pub(super) fn plan_dependency(
    p: &Project,
    client: Eid,
    supplier: Eid,
    owner: Option<Eid>,
) -> PlanResult {
    if client == supplier {
        return refuse("A dependency needs two different elements.");
    }
    let Some(target) = owner.or_else(|| enclosing_package(p, p.ws.owner(client).unwrap_or(client)))
    else {
        return refuse(format!(
            "{} is not inside a package; choose where the dependency goes.",
            p.describe(client)
        ));
    };
    p.check_element(target)?;
    let a = reference_text(p, client, target)?;
    let b = reference_text(p, supplier, target)?;
    let needs: Vec<ImportNeed> = a.need.iter().chain(b.need.iter()).cloned().collect();
    plan_in(
        p,
        target,
        format!("dependency from {} to {};", a.text, b.text),
        needs,
        format!("{} depends on {}", p.describe(client), p.describe(supplier)),
        &[target, client, supplier],
    )
}
