//! The SysML/KerML formatter (design D230 to D237). It changes whitespace and line breaks only:
//! every token, comment, doc body and quoted name is kept, and the result parses to the same tree.
//!
//! Entry point: [`format_text`]. It takes the text, the dialect and the options, and returns the
//! formatted text or an error (a syntax error in the input, or an internal error when the safety
//! check of D233 found a difference, in which case nothing may be written).

mod rules;
mod trivia;

#[cfg(test)]
mod tests;

use crate::cst::{Cst, SyntaxElement, SyntaxNode};
use crate::edit::text::{detect_eol, detect_indent_unit};
use crate::parser::{parse_with, Dialect};
use crate::syntax_kind::SyntaxKind;

/// One member per line with the short bodies kept on one line (D231 rule 10).
const SPLIT_MEMBERS: bool = true;

/// Formatter options. The only one is the indent unit (D237).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct FormatOptions {
    /// The text of one indent level: `"\t"` or 1 to 8 spaces. `None` takes the unit the file
    /// already uses (`detect_indent_unit`), else 4 spaces.
    pub indent: Option<String>,
}

impl FormatOptions {
    /// `n` spaces per level.
    pub fn spaces(n: usize) -> FormatOptions {
        FormatOptions {
            indent: Some(" ".repeat(n.clamp(1, 8))),
        }
    }
    /// A tab per level.
    pub fn tab() -> FormatOptions {
        FormatOptions {
            indent: Some("\t".into()),
        }
    }
}

impl FormatOptions {
    /// The options a project's `[format]` table sets (D237).
    pub fn from_config(cfg: &crate::manifest::FormatConfig) -> FormatOptions {
        FormatOptions {
            indent: cfg.indent.clone(),
        }
    }
}

/// Why a text was not formatted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FormatError {
    /// The input has a syntax error; `offset` is the byte offset of the first one.
    Syntax { offset: usize, message: String },
    /// The result differed from the input in more than layout (`format-internal-error`).
    Internal(String),
}

impl std::fmt::Display for FormatError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            FormatError::Syntax { message, .. } => write!(f, "{message}"),
            FormatError::Internal(m) => write!(f, "format-internal-error: {m}"),
        }
    }
}

impl std::error::Error for FormatError {}

/// Format `text`. Returns the formatted text (equal to `text` when nothing changes).
pub fn format_text(
    text: &str,
    dialect: Dialect,
    opts: &FormatOptions,
) -> Result<String, FormatError> {
    let parse = parse_with(text, dialect);
    if !parse.is_clean() {
        let (offset, message) = match parse.errors.first() {
            Some(e) => (e.offset, e.message.clone()),
            None => (0, "syntax error".to_string()),
        };
        return Err(FormatError::Syntax { offset, message });
    }
    let unit = match &opts.indent {
        Some(u) => u.clone(),
        None => detect_indent_unit(text),
    };
    let info = rules::analyze(&parse.cst, SPLIT_MEMBERS);
    let out = trivia::Emitter::new(
        text,
        parse.cst.tokens(),
        &info,
        &unit,
        detect_eol(text),
        SPLIT_MEMBERS,
    )
    .run();
    if out == text {
        return Ok(out);
    }
    let again = parse_with(&out, dialect);
    if !again.is_clean() {
        return Err(FormatError::Internal("the result does not parse".into()));
    }
    if shape(&parse.cst) != shape(&again.cst) {
        return Err(FormatError::Internal(
            "the result differs in tokens or tree".into(),
        ));
    }
    Ok(out)
}

#[derive(PartialEq, Eq)]
enum Item<'a> {
    Enter(SyntaxKind),
    Exit,
    Tok(SyntaxKind, &'a str),
}

/// Nodes and non-whitespace tokens in order: what must not change (D233). Whitespace at the end
/// of a `//` comment is ignored.
fn shape(cst: &Cst) -> Vec<Item<'_>> {
    enum Ev<'a> {
        N(SyntaxNode<'a>),
        Exit,
        E(SyntaxElement<'a>),
    }
    let mut out = Vec::new();
    let mut stack = vec![Ev::N(cst.root())];
    while let Some(ev) = stack.pop() {
        match ev {
            Ev::N(n) => {
                out.push(Item::Enter(n.kind()));
                stack.push(Ev::Exit);
                let kids: Vec<_> = n.children_with_tokens().collect();
                for k in kids.into_iter().rev() {
                    stack.push(match k {
                        SyntaxElement::Node(c) => Ev::N(c),
                        t => Ev::E(t),
                    });
                }
            }
            Ev::Exit => out.push(Item::Exit),
            Ev::E(SyntaxElement::Token(t)) => match t.kind {
                SyntaxKind::Whitespace => {}
                SyntaxKind::LineComment => {
                    out.push(Item::Tok(t.kind, trivia::trim_comment(t.text)))
                }
                _ => out.push(Item::Tok(t.kind, t.text)),
            },
            Ev::E(SyntaxElement::Node(_)) => {}
        }
    }
    out
}
