//! Syntax analysis and spacing rules of the formatter (D231). `analyze` reads the syntax tree once
//! and records, for every token, what the layout needs to know (declaration or expression, member
//! start, body layout). `spacing` then decides the gap between two code tokens on one line.

use crate::cst::{Cst, SyntaxElement, SyntaxNode, SyntaxToken};
use crate::lexer::{lex, Token};
use crate::syntax_kind::SyntaxKind::{self, *};

/// Layout of a `{ }` body, decided once from the source.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub(super) enum Layout {
    /// Not a body with braces (`;`) or not a body token.
    #[default]
    None,
    /// `{}`: no members and no comments.
    Empty,
    /// A short body kept on one line (D231 rule 10).
    Inline,
    /// Members on lines of their own.
    Multi,
}

/// What the layout needs to know about one token (indexed like `Cst::tokens`).
#[derive(Debug, Clone, Copy)]
pub(super) struct Info {
    pub parent: SyntaxKind,
    /// Some ancestor is an expression node.
    pub in_expr: bool,
    /// Some ancestor is an `OwnedMultiplicity`.
    pub in_mult: bool,
    /// First code token of a member of a body or of the file.
    pub member_start: bool,
    /// Layout of the body this `{` or `}` belongs to.
    pub layout: Layout,
}

impl Default for Info {
    fn default() -> Info {
        Info {
            parent: Root,
            in_expr: false,
            in_mult: false,
            member_start: false,
            layout: Layout::None,
        }
    }
}

impl Info {
    /// `{` or `}` of a body of declarations (not of an expression).
    pub fn is_body_brace(&self, kind: SyntaxKind) -> bool {
        matches!(kind, Lbrace | Rbrace) && self.parent == Body && !self.in_expr
    }
}

pub(super) fn is_expr_kind(k: SyntaxKind) -> bool {
    (k as u16) >= (LiteralBoolean as u16) && (k as u16) <= (OperatorExpression as u16)
}

pub(super) fn is_keyword(k: SyntaxKind) -> bool {
    (k as u16) >= (AboutKw as u16) && (k as u16) <= (XorKw as u16)
}

enum Ev<'a> {
    Enter(SyntaxNode<'a>),
    Exit,
    Tok(SyntaxToken<'a>),
}

/// Walk the tree and fill one [`Info`] per token.
pub(super) fn analyze(cst: &Cst, short_bodies: bool) -> Vec<Info> {
    let toks = cst.tokens();
    let mut info = vec![Info::default(); toks.len()];
    let mut stack = vec![Ev::Enter(cst.root())];
    let mut parents: Vec<SyntaxKind> = Vec::new();
    let mut layouts: Vec<Layout> = Vec::new();
    let (mut expr_depth, mut mult_depth) = (0usize, 0usize);
    // Depth of the node whose first code token starts a member, until that token is seen.
    let mut pending_member: Option<usize> = None;
    while let Some(ev) = stack.pop() {
        match ev {
            Ev::Enter(n) => {
                let kind = n.kind();
                let parent = parents.last().copied();
                if matches!(parent, Some(Root | Body)) && expr_depth == 0 && n.parent().is_some() {
                    pending_member = Some(parents.len());
                }
                parents.push(kind);
                if is_expr_kind(kind) {
                    expr_depth += 1;
                }
                if kind == OwnedMultiplicity {
                    mult_depth += 1;
                }
                if kind == Body && expr_depth == 0 {
                    // A body inside a kept one-line body stays on that line too.
                    layouts.push(match body_layout(n, short_bodies) {
                        Layout::Multi if layouts.last() == Some(&Layout::Inline) => Layout::Inline,
                        l => l,
                    });
                } else if kind == Body {
                    layouts.push(Layout::None);
                }
                stack.push(Ev::Exit);
                let mut kids: Vec<_> = n.children_with_tokens().collect();
                kids.reverse();
                for k in kids {
                    stack.push(match k {
                        SyntaxElement::Node(c) => Ev::Enter(c),
                        SyntaxElement::Token(t) => Ev::Tok(t),
                    });
                }
            }
            Ev::Exit => {
                let kind = parents.pop().unwrap_or(Root);
                if pending_member == Some(parents.len()) {
                    pending_member = None;
                }
                if is_expr_kind(kind) {
                    expr_depth -= 1;
                }
                if kind == OwnedMultiplicity {
                    mult_depth -= 1;
                }
                if kind == Body {
                    layouts.pop();
                }
            }
            Ev::Tok(t) => {
                let Ok(i) = toks.binary_search_by_key(&t.start, |x| x.start) else {
                    continue;
                };
                let parent = parents.last().copied().unwrap_or(Root);
                let mut inf = Info {
                    parent,
                    in_expr: expr_depth > 0,
                    in_mult: mult_depth > 0,
                    member_start: false,
                    layout: Layout::None,
                };
                if !t.kind.is_trivia() {
                    if pending_member.take().is_some() {
                        inf.member_start = true;
                    }
                    if matches!(t.kind, Lbrace | Rbrace) && parent == Body && expr_depth == 0 {
                        inf.layout = layouts.last().copied().unwrap_or(Layout::None);
                    }
                }
                info[i] = inf;
            }
        }
    }
    info
}

fn first_code_kind(n: SyntaxNode<'_>) -> Option<SyntaxKind> {
    let mut found = None;
    n.for_each_token(&mut |t| {
        if found.is_none() && !t.kind.is_trivia() {
            found = Some(t.kind);
        }
    });
    found
}

fn has_comment(n: SyntaxNode<'_>) -> bool {
    let mut c = false;
    n.for_each_token(&mut |t| {
        if matches!(t.kind, LineComment | BlockComment) {
            c = true;
        }
    });
    c
}

fn body_layout(body: SyntaxNode<'_>, short_bodies: bool) -> Layout {
    let has_brace = body
        .children_with_tokens()
        .any(|e| matches!(e, SyntaxElement::Token(t) if t.kind == Lbrace));
    if !has_brace {
        return Layout::None;
    }
    if body.children().next().is_none() && !has_comment(body) {
        return Layout::Empty;
    }
    if short_bodies && inline_ok(body) {
        Layout::Inline
    } else {
        Layout::Multi
    }
}

/// A body the official models write on one line (D231 rule 10): only a result expression, only
/// redefinitions (nested ones by the same rule) or only the values of a metadata annotation, and
/// written on one line without a comment.
fn inline_ok(body: SyntaxNode<'_>) -> bool {
    let mut lb = None;
    let mut rb = None;
    for e in body.children_with_tokens() {
        if let SyntaxElement::Token(t) = e {
            match t.kind {
                Lbrace => lb = Some(t.start),
                Rbrace => rb = Some(t.end),
                _ => {}
            }
        }
    }
    let (Some(s), Some(e)) = (lb, rb) else {
        return false;
    };
    let text = body.text();
    let rel = (
        s.saturating_sub(body.start()),
        e.saturating_sub(body.start()),
    );
    if text.get(rel.0..rel.1).is_none_or(|t| t.contains('\n')) || has_comment(body) {
        return false;
    }
    let members: Vec<_> = body.children().collect();
    if members.is_empty() {
        return false;
    }
    if members.iter().all(|m| m.kind() == ResultExpressionMember) {
        return true;
    }
    if body.parent().is_some_and(|p| p.kind() == MetadataFeature) {
        return true;
    }
    members.iter().all(|m| {
        matches!(first_code_kind(*m), Some(ColonGtGt | RedefinesKw))
            && m.children().filter(|c| c.kind() == Body).all(|b| {
                let braces = b
                    .children_with_tokens()
                    .any(|e| matches!(e, SyntaxElement::Token(t) if t.kind == Lbrace));
                !braces || b.children().next().is_none() || inline_ok(b)
            })
    })
}

/// Space between two code tokens that stay on one line.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Sp {
    None,
    One,
    /// One space when the source had whitespace, none otherwise.
    Keep,
}

fn symbolic_spec(k: SyntaxKind) -> bool {
    matches!(k, Colon | ColonGt | ColonGtGt | ColonColonGt | FatArrow)
}

fn spec_start(t: &Token, i: &Info) -> bool {
    symbolic_spec(t.kind)
        && matches!(
            i.parent,
            Typings
                | Subsettings
                | SubclassificationPart
                | ReferenceSubsetting
                | CrossSubsetting
                | Redefinitions
        )
}

fn fv_lead(t: &Token, i: &Info) -> bool {
    i.parent == FeatureValue && matches!(t.kind, Eq | ColonEq | DefaultKw)
}

/// Spacing between `p` and `n` (D231 rules 4 to 9). Never decides on a line break.
pub(super) fn spacing(p: &Token, pi: &Info, n: &Token, ni: &Info) -> Sp {
    if matches!(n.kind, Semi | Comma) {
        return Sp::None;
    }
    if p.kind == Comma {
        return if matches!(n.kind, Rparen | Rbrack) {
            Sp::Keep
        } else {
            Sp::One
        };
    }
    // Body braces.
    if pi.is_body_brace(p.kind) && p.kind == Lbrace {
        if n.kind == Rbrace && ni.is_body_brace(n.kind) && pi.layout == Layout::Empty {
            return Sp::None;
        }
        return Sp::One;
    }
    if ni.is_body_brace(n.kind) {
        return Sp::One;
    }
    // Multiplicity.
    if p.kind == Lbrack && pi.parent == OwnedMultiplicity {
        return Sp::None;
    }
    if n.kind == Rbrack && ni.parent == OwnedMultiplicity {
        return Sp::None;
    }
    if pi.in_mult && ni.in_mult && (p.kind == DotDot || n.kind == DotDot) {
        return Sp::None;
    }
    if n.kind == Lbrack && ni.parent == OwnedMultiplicity {
        return if is_keyword(p.kind) {
            Sp::One
        } else {
            Sp::None
        };
    }
    // Short name.
    if p.kind == Lt && pi.parent == Identification {
        return Sp::None;
    }
    if n.kind == Gt && ni.parent == Identification {
        return Sp::None;
    }
    if (n.kind == Lt && ni.parent == Identification)
        || (p.kind == Gt && pi.parent == Identification)
    {
        return Sp::One;
    }
    // Typing, specialization, redefinition, values.
    if spec_start(n, ni) || spec_start(p, pi) || fv_lead(n, ni) || fv_lead(p, pi) {
        return Sp::One;
    }
    Sp::Keep
}

/// True when `a` and `b` written together lex as the same two tokens.
pub(super) fn safe_join(a: &str, b: &str, ka: SyntaxKind, kb: SyntaxKind) -> bool {
    let s = format!("{a}{b}");
    let t = lex(&s);
    t.len() == 2 && t[0].kind == ka && t[1].kind == kb && t[0].end == a.len()
}
