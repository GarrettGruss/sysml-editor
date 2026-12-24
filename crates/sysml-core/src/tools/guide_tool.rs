//! Port of `guide-tool.ts`: the usage guides (skills), embedded from the same `SKILL.md` files
//! that `scripts/generate-skills.ts` bundles for the TypeScript tool.

use super::{Handled, Out, ToolContext};
use serde_json::Value;

/// The skill files in name order (the generator sorts by directory name).
const SKILLS: [&str; 6] = [
    include_str!("../../../../src/skills/sysml-dodaf/SKILL.md"),
    include_str!("../../../../src/skills/sysml-dodaf-reference/SKILL.md"),
    include_str!("../../../../src/skills/sysml-modeling/SKILL.md"),
    include_str!("../../../../src/skills/sysml-planning/SKILL.md"),
    include_str!("../../../../src/skills/sysml-tutor/SKILL.md"),
    include_str!("../../../../src/skills/sysml-ui-testing/SKILL.md"),
];
const NAMES: [&str; 6] = [
    "sysml-dodaf",
    "sysml-dodaf-reference",
    "sysml-modeling",
    "sysml-planning",
    "sysml-tutor",
    "sysml-ui-testing",
];

/// (name, description, body) of each skill.
fn skills() -> Vec<(&'static str, String, String)> {
    SKILLS
        .iter()
        .zip(NAMES)
        .map(|(raw, name)| {
            let text = raw.replace("\r\n", "\n");
            let rest = text.strip_prefix("---\n").unwrap_or(&text);
            let end = rest.find("\n---\n").unwrap_or(0);
            let front = &rest[..end];
            let body = rest[end + 5..].trim_start_matches('\n').to_string();
            let description = front
                .lines()
                .find_map(|l| l.strip_prefix("description: "))
                .unwrap_or_default()
                .to_string();
            (name, description, body)
        })
        .collect()
}

pub(super) fn call(_ctx: &ToolContext, a: &Value) -> Handled {
    let all = skills();
    match a["topic"].as_str() {
        None => Ok((
            Out::Text(
                all.iter()
                    .map(|(n, d, _)| format!("{n}: {d}"))
                    .collect::<Vec<_>>()
                    .join("\n"),
            ),
            None,
        )),
        Some(t) => match all.into_iter().find(|(n, _, _)| *n == t) {
            Some((_, _, body)) => Ok((Out::Text(body), None)),
            None => Err(format!("Unknown guide \"{t}\".")),
        },
    }
}
