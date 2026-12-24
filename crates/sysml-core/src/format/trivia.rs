//! The emitter: walks the code tokens, decides the gap before each one (line break, space or
//! nothing) and places comments (D231 rules 1, 2, 11 to 14 and D232).

use super::rules::{safe_join, spacing, Info, Layout, Sp};
use crate::lexer::Token;
use crate::syntax_kind::SyntaxKind::{self, *};
use std::string::String;

/// A `//` comment without the spaces and tabs at its end; other characters are the author's.
pub(super) fn trim_comment(text: &str) -> &str {
    text.trim_end_matches([' ', '\t'])
}

/// One level of enclosing body: brackets open in the current member, and what it started with.
#[derive(Default, Clone, Copy)]
struct Frame {
    open: usize,
    first: Option<SyntaxKind>,
}

pub(super) struct Emitter<'a> {
    src: &'a str,
    toks: &'a [Token],
    info: &'a [Info],
    unit: &'a str,
    eol: &'a str,
    split: bool,
    pub out: String,
    level: usize,
    frames: Vec<Frame>,
    inline_depth: usize,
}

impl<'a> Emitter<'a> {
    pub fn new(
        src: &'a str,
        toks: &'a [Token],
        info: &'a [Info],
        unit: &'a str,
        eol: &'a str,
        split: bool,
    ) -> Self {
        Emitter {
            src,
            toks,
            info,
            unit,
            eol,
            split,
            out: String::with_capacity(src.len() + src.len() / 8),
            level: 0,
            frames: vec![Frame::default()],
            inline_depth: 0,
        }
    }

    pub fn run(mut self) -> String {
        let mut prev: Option<usize> = None;
        let mut from = 0;
        for i in 0..self.toks.len() {
            if self.toks[i].kind.is_trivia() {
                continue;
            }
            self.gap(prev, from, i, Some(i));
            self.token(i);
            prev = Some(i);
            from = i + 1;
        }
        self.gap(prev, from, self.toks.len(), None);
        if !self.out.is_empty() && !self.out.ends_with('\n') {
            self.out.push_str(self.eol);
        }
        self.out
    }

    fn text(&self, i: usize) -> &'a str {
        self.toks[i].text(self.src)
    }

    fn newline(&mut self, blank: bool) {
        if self.out.is_empty() {
            return;
        }
        self.out.push_str(self.eol);
        if blank {
            self.out.push_str(self.eol);
        }
    }

    fn indent(&mut self, n: usize) {
        for _ in 0..n {
            self.out.push_str(self.unit);
        }
    }

    fn is_body_brace(&self, i: usize) -> bool {
        self.info[i].is_body_brace(self.toks[i].kind)
    }

    fn is_closer(&self, i: usize) -> bool {
        match self.toks[i].kind {
            Rparen | Rbrack => true,
            Rbrace => !self.is_body_brace(i),
            _ => false,
        }
    }

    /// Indent of a continuation line that starts with `n`.
    fn cont(&self, n: usize) -> usize {
        let open = self.frames[self.level].open;
        self.level + 1 + open.saturating_sub(usize::from(self.is_closer(n)))
    }

    /// Indent of the line `n` starts, `prev` being the code token before it.
    fn indent_of(&self, prev: Option<usize>, n: usize) -> usize {
        let k = self.toks[n].kind;
        if self.is_body_brace(n) {
            return if k == Rbrace {
                self.level.saturating_sub(1)
            } else {
                self.level
            };
        }
        if self.info[n].member_start
            || prev.is_some_and(|p| self.is_body_brace(p) && self.toks[p].kind == Rbrace)
        {
            return self.level;
        }
        self.cont(n)
    }

    /// Gap between the code tokens `prev` and `next`: the trivia in `from..to`.
    fn gap(&mut self, prev: Option<usize>, from: usize, to: usize, next: Option<usize>) {
        let open_multi = self.split
            && prev.is_some_and(|p| {
                self.is_body_brace(p)
                    && self.toks[p].kind == Lbrace
                    && self.info[p].layout == Layout::Multi
            });
        let mut nl = 0usize; // line breaks in the whitespace just before the item
        let mut had_ws = false;
        let mut first_item = true;
        let mut after_line_comment = false;
        let mut any_comment = false;
        for i in from..to {
            let t = self.toks[i];
            match t.kind {
                Whitespace => {
                    nl = t.text(self.src).bytes().filter(|b| *b == b'\n').count();
                    had_ws = true;
                }
                LineComment | BlockComment => {
                    let same_line = nl == 0 && !self.out.is_empty() && !after_line_comment;
                    if same_line {
                        self.out.push(' ');
                    } else {
                        let after_open = first_item
                            && prev.is_some_and(|p| {
                                self.is_body_brace(p) && self.toks[p].kind == Lbrace
                            });
                        self.newline(nl >= 2 && !after_open);
                        let lvl = self.comment_indent(i, next);
                        self.indent(lvl);
                    }
                    let text = t.text(self.src);
                    if t.kind == LineComment {
                        self.out.push_str(trim_comment(text));
                        after_line_comment = true;
                    } else {
                        self.out.push_str(text);
                        after_line_comment = false;
                    }
                    any_comment = true;
                    first_item = false;
                    nl = 0;
                    had_ws = false;
                }
                _ => {}
            }
        }
        let Some(n) = next else {
            return;
        };
        let Some(p) = prev else {
            // First token of the file: no leading blank lines.
            if any_comment {
                self.newline(false);
            }
            return;
        };
        let nk = self.toks[n].kind;
        let n_close = self.is_body_brace(n) && nk == Rbrace && self.info[n].layout == Layout::Multi;
        let then_stays = nk == ThenKw
            && nl == 0
            && !any_comment
            && self.toks[p].kind == Semi
            && self.frames[self.level].first == Some(EntryKw);
        let n_member = self.info[n].member_start && self.inline_depth == 0 && !then_stays;
        let structural = self.split && (n_close || n_member || open_multi);
        let brace_open = self.is_body_brace(n) && nk == Lbrace;
        let empty_pair = self.is_open_brace(p)
            && self.info[p].layout == Layout::Empty
            && self.is_body_brace(n)
            && nk == Rbrace;
        let joins = matches!(nk, Semi | Comma) || empty_pair;
        let source_break = nl >= 1 && !joins && !brace_open;
        let brace_break = brace_open && after_line_comment;
        let line_comment_break = after_line_comment && !brace_open;
        let wants_break = structural
            || brace_break
            || line_comment_break
            || (source_break && !(self.info[n].member_start && self.inline_depth > 0));
        if wants_break {
            let blank = nl >= 2 && !n_close && !(first_item && self.is_open_brace(p));
            self.newline(blank);
            let l = self.indent_of(Some(p), n);
            self.indent(l);
            return;
        }
        let sp = spacing(&self.toks[p], &self.info[p], &self.toks[n], &self.info[n]);
        if any_comment {
            if !matches!(nk, Semi | Comma) && (had_ws || sp == Sp::One) {
                self.out.push(' ');
            }
            return;
        }
        let space = match sp {
            Sp::One => true,
            Sp::Keep => had_ws,
            Sp::None => {
                had_ws
                    && !safe_join(
                        self.text(p),
                        self.text(n),
                        self.toks[p].kind,
                        self.toks[n].kind,
                    )
            }
        };
        let member_in_inline = self.info[n].member_start && self.inline_depth > 0;
        if space || member_in_inline {
            self.out.push(' ');
        }
    }

    fn is_open_brace(&self, p: usize) -> bool {
        self.is_body_brace(p) && self.toks[p].kind == Lbrace
    }

    /// Indent of a comment on its own line.
    fn comment_indent(&self, c: usize, next: Option<usize>) -> usize {
        if matches!(
            self.info[c].parent,
            Documentation | Comment | TextualRepresentation
        ) {
            return self.level;
        }
        match next {
            None => self.level,
            Some(n) => {
                if (self.is_body_brace(n) && self.toks[n].kind == Rbrace)
                    || self.info[n].member_start
                {
                    self.level
                } else {
                    self.cont(n)
                }
            }
        }
    }

    fn token(&mut self, i: usize) {
        let k = self.toks[i].kind;
        let inf = self.info[i];
        self.out.push_str(self.text(i));
        if inf.member_start && self.inline_depth == 0 {
            let f = &mut self.frames[self.level];
            f.open = 0;
            f.first = Some(k);
        }
        if inf.is_body_brace(k) {
            if k == Lbrace {
                self.level += 1;
                self.frames.push(Frame::default());
                if inf.layout == Layout::Inline {
                    self.inline_depth += 1;
                }
            } else {
                self.level = self.level.saturating_sub(1);
                self.frames.pop();
                if inf.layout == Layout::Inline {
                    self.inline_depth = self.inline_depth.saturating_sub(1);
                }
            }
            return;
        }
        let f = &mut self.frames[self.level];
        match k {
            Lparen | Lbrack | Lbrace => f.open += 1,
            Rparen | Rbrack | Rbrace => f.open = f.open.saturating_sub(1),
            _ => {}
        }
    }
}
