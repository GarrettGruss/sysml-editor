//! Hand-written recursive-descent parser for the full KerML/SysML v2 grammar (design D125).
//! It follows the rule structure of the vendored ANTLR grammar and produces a lossless CST:
//! every lexer token, trivia included, becomes a leaf, and the parser never panics. Input it
//! cannot understand is wrapped in `ErrorNode`s and parsing resumes at `;`, `}` or the next
//! member keyword.

mod grammar;

use crate::cst::{Child, Cst, NodeData, NodeId};
use crate::lexer::{lex, Token};
use crate::syntax_kind::SyntaxKind::{self, *};

/// A parse error with the byte offset where it was detected.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParseError {
    pub offset: usize,
    pub message: std::string::String,
}

/// Result of parsing: the tree plus every error found (the tree is always complete).
#[derive(Debug, Clone)]
pub struct Parse {
    pub cst: Cst,
    pub errors: Vec<ParseError>,
}

impl Parse {
    /// Number of `ErrorNode` nodes and lexer `Error` tokens in the tree.
    pub fn error_node_count(&self) -> usize {
        let nodes = self.cst.count_nodes(ErrorNode);
        let toks = self.cst.tokens().iter().filter(|t| t.kind == Error).count();
        nodes + toks
    }

    /// True when the input parsed without any error.
    pub fn is_clean(&self) -> bool {
        self.errors.is_empty() && self.error_node_count() == 0
    }
}

/// Which keyword set is reserved. KerML files (`.kerml`) do not reserve the SysML-only
/// keywords, so `step entry[1];` or `default frame.localClock` are legal there.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Dialect {
    #[default]
    SysML,
    KerML,
}

impl Dialect {
    /// `.kerml` files use the KerML keyword set, everything else SysML.
    pub fn from_extension(ext: &str) -> Dialect {
        if ext.eq_ignore_ascii_case("kerml") {
            Dialect::KerML
        } else {
            Dialect::SysML
        }
    }
}

/// Keywords of SysML that are ordinary identifiers in KerML.
const SYSML_ONLY: &[SyntaxKind] = &[
    AcceptKw,
    ActionKw,
    ActorKw,
    AfterKw,
    AllocateKw,
    AllocationKw,
    AnalysisKw,
    AssertKw,
    AssignKw,
    AssumeKw,
    AtKw,
    AttributeKw,
    BindKw,
    CalcKw,
    CaseKw,
    ConcernKw,
    ConnectKw,
    ConnectionKw,
    ConstantKw,
    ConstraintKw,
    DecideKw,
    DefKw,
    DoKw,
    EntryKw,
    EnumKw,
    EventKw,
    ExhibitKw,
    ExitKw,
    ExposeKw,
    ForkKw,
    FrameKw,
    IncludeKw,
    IndividualKw,
    InterfaceKw,
    ItemKw,
    JoinKw,
    LoopKw,
    MergeKw,
    MessageKw,
    ObjectiveKw,
    OccurrenceKw,
    ParallelKw,
    PartKw,
    PerformKw,
    PortKw,
    RenderKw,
    RenderingKw,
    RequireKw,
    RequirementKw,
    SatisfyKw,
    SendKw,
    SnapshotKw,
    StakeholderKw,
    StateKw,
    SubjectKw,
    TerminateKw,
    TimesliceKw,
    TransitionKw,
    UntilKw,
    UseKw,
    VariantKw,
    VariationKw,
    VerificationKw,
    VerifyKw,
    ViaKw,
    ViewKw,
    ViewpointKw,
    WhenKw,
    WhileKw,
];

/// Parse a whole SysML source file.
pub fn parse(src: &str) -> Parse {
    parse_with(src, Dialect::SysML)
}

/// Parse a source file in the given dialect.
pub fn parse_with(src: &str, dialect: Dialect) -> Parse {
    let mut p = Parser::new(src);
    p.strict = dialect == Dialect::SysML;
    if dialect == Dialect::KerML {
        for t in &mut p.toks {
            if SYSML_ONLY.contains(&t.kind) {
                t.kind = Identifier;
            }
        }
    }
    p.root();
    p.finish_tree()
}

pub(crate) struct Snapshot {
    spos: usize,
    raw: usize,
    nodes_len: usize,
    stack_len: usize,
    top_children: usize,
    errors_len: usize,
}

pub(crate) struct Parser<'a> {
    src: &'a str,
    toks: Vec<Token>,
    /// Indices into `toks` of the non-trivia tokens.
    sig: Vec<usize>,
    /// Next significant token (index into `sig`).
    spos: usize,
    /// Next raw token not yet placed in the tree.
    raw: usize,
    nodes: Vec<NodeData>,
    stack: Vec<NodeId>,
    errors: Vec<ParseError>,
    /// Body context of the members being parsed (see `grammar::Ctx`).
    ctx: grammar::Ctx,
    /// Enforce the SysML grammar's per-body member rules (off for KerML files).
    strict: bool,
    /// Current member/expression nesting depth.
    depth: usize,
}

impl<'a> Parser<'a> {
    fn new(src: &'a str) -> Parser<'a> {
        let toks = lex(src);
        let sig = toks
            .iter()
            .enumerate()
            .filter(|(_, t)| !t.kind.is_trivia())
            .map(|(i, _)| i)
            .collect();
        let root = NodeData {
            kind: Root,
            parent: None,
            children: Vec::new(),
            start: 0,
            end: 0,
        };
        Parser {
            src,
            toks,
            sig,
            spos: 0,
            raw: 0,
            nodes: vec![root],
            stack: vec![0],
            errors: Vec::new(),
            ctx: grammar::Ctx::Package,
            strict: true,
            depth: 0,
        }
    }

    fn root(&mut self) {
        loop {
            if self.at(Eof) && self.pending_comment().is_none() {
                break;
            }
            if !self.member(false) {
                self.recover("unexpected token");
            }
        }
        self.flush();
    }

    /// Append a hint to the errors of a statement in which a reserved keyword stands where a name
    /// was meant (`attribute state : T;`, `in type : String;`).
    fn hint_keyword_names(&mut self) {
        use crate::syntax_kind::KEYWORDS;
        let sig: Vec<usize> = self.sig.clone();
        let is_stop = |k: SyntaxKind| matches!(k, Semi | Lbrace | Rbrace);
        for e in &mut self.errors {
            let at = sig.partition_point(|&i| self.toks[i].start < e.offset);
            let mut lo = at;
            while lo > 0 && !is_stop(self.toks[sig[lo - 1]].kind) {
                lo -= 1;
            }
            let mut hi = at;
            while hi < sig.len() && !is_stop(self.toks[sig[hi]].kind) {
                hi += 1;
            }
            let hi = (hi + 1).min(sig.len());
            let is_kw = |t: &Token| {
                let tx = &self.src[t.start..t.end];
                KEYWORDS.binary_search_by(|k| k.0.cmp(tx)).is_ok()
            };
            // "X is not allowed in Y" is reported at the end of the body the misparsed
            // keyword ended up in (`in type : String; }`): look back to the body's `{`.
            let misplaced = e.message.contains(" is not allowed in ");
            let (mut lo, mut hi) = (lo, hi);
            if misplaced {
                hi = (at + 1).min(sig.len());
                lo = at;
                let mut depth = 0usize;
                while lo > 0 {
                    match self.toks[sig[lo - 1]].kind {
                        Rbrace => depth += 1,
                        Lbrace if depth == 0 => break,
                        Lbrace => depth -= 1,
                        _ => {}
                    }
                    lo -= 1;
                }
            }
            for w in lo + 1..hi.saturating_sub(1) {
                let (prev, cur, next) = (
                    &self.toks[sig[w - 1]],
                    &self.toks[sig[w]],
                    &self.toks[sig[w + 1]],
                );
                // Only when the error is at the keyword or just after it: an anonymous
                // `ref part : T` elsewhere in a broken statement is not the cause.
                if (misplaced || (e.offset >= cur.start && e.offset <= next.end))
                    && is_kw(cur)
                    && is_kw(prev)
                    && matches!(
                        next.kind,
                        Colon | ColonGt | ColonGtGt | Semi | Lbrace | Lbrack | Eq
                    )
                {
                    let w = &self.src[cur.start..cur.end];
                    e.message = format!(
                        "{}: `{w}` is a reserved keyword and cannot be used as a name; quote it as `'{w}'` or choose another name",
                        e.message
                    );
                    break;
                }
            }
        }
    }

    fn finish_tree(mut self) -> Parse {
        if !self.errors.is_empty() {
            self.hint_keyword_names();
        }
        let cst = Cst::new(self.src.to_string(), self.toks, self.nodes);
        Parse {
            cst,
            errors: self.errors,
        }
    }

    // ---- token access -------------------------------------------------------------------

    pub(crate) fn nth(&self, n: usize) -> SyntaxKind {
        self.sig
            .get(self.spos + n)
            .map_or(Eof, |&i| self.toks[i].kind)
    }

    pub(crate) fn kind(&self) -> SyntaxKind {
        self.nth(0)
    }

    pub(crate) fn at(&self, k: SyntaxKind) -> bool {
        self.kind() == k
    }

    pub(crate) fn offset(&self) -> usize {
        match self.sig.get(self.spos) {
            Some(&i) => self.toks[i].start,
            None => self.src.len(),
        }
    }

    // ---- tree building ------------------------------------------------------------------

    fn top(&self) -> NodeId {
        *self.stack.last().expect("root is never popped")
    }

    fn push_token(&mut self, raw_idx: usize) {
        let t = self.top();
        self.nodes[t as usize]
            .children
            .push(Child::Token(raw_idx as u32));
    }

    /// Place pending trivia (everything before the next significant token) in the open node.
    pub(crate) fn flush(&mut self) {
        let end = self.sig.get(self.spos).copied().unwrap_or(self.toks.len());
        self.flush_until(end);
    }

    fn flush_until(&mut self, end: usize) {
        while self.raw < end {
            self.push_token(self.raw);
            self.raw += 1;
        }
    }

    /// Consume the current token into the open node.
    pub(crate) fn bump(&mut self) {
        if let Some(&i) = self.sig.get(self.spos) {
            self.flush_until(i);
            self.push_token(i);
            self.raw = i + 1;
            self.spos += 1;
        }
    }

    pub(crate) fn eat(&mut self, k: SyntaxKind) -> bool {
        if self.at(k) {
            self.bump();
            true
        } else {
            false
        }
    }

    pub(crate) fn expect(&mut self, k: SyntaxKind, what: &str) -> bool {
        if self.eat(k) {
            true
        } else {
            self.error(&format!("expected {what}"));
            false
        }
    }

    pub(crate) fn error(&mut self, msg: &str) {
        let offset = self.offset();
        self.errors.push(ParseError {
            offset,
            message: msg.to_string(),
        });
    }

    pub(crate) fn start(&mut self, kind: SyntaxKind) {
        self.flush();
        let id = self.nodes.len() as NodeId;
        self.nodes.push(NodeData {
            kind,
            parent: None,
            children: Vec::new(),
            start: 0,
            end: 0,
        });
        let t = self.top();
        self.nodes[t as usize].children.push(Child::Node(id));
        self.stack.push(id);
    }

    pub(crate) fn finish(&mut self) {
        self.stack.pop();
    }

    /// Position in the open node's children, after pending trivia.
    pub(crate) fn checkpoint(&mut self) -> usize {
        self.flush();
        let t = self.top();
        self.nodes[t as usize].children.len()
    }

    /// Open a node that takes over the open node's children from `cp` on.
    pub(crate) fn start_at(&mut self, cp: usize, kind: SyntaxKind) {
        let t = self.top();
        let moved = self.nodes[t as usize].children.split_off(cp);
        let id = self.nodes.len() as NodeId;
        self.nodes.push(NodeData {
            kind,
            parent: None,
            children: moved,
            start: 0,
            end: 0,
        });
        self.nodes[t as usize].children.push(Child::Node(id));
        self.stack.push(id);
    }

    pub(crate) fn snapshot(&self) -> Snapshot {
        Snapshot {
            spos: self.spos,
            raw: self.raw,
            nodes_len: self.nodes.len(),
            stack_len: self.stack.len(),
            top_children: self.nodes[self.top() as usize].children.len(),
            errors_len: self.errors.len(),
        }
    }

    pub(crate) fn restore(&mut self, s: Snapshot) {
        self.nodes.truncate(s.nodes_len);
        self.stack.truncate(s.stack_len);
        let t = self.top();
        self.nodes[t as usize].children.truncate(s.top_children);
        self.errors.truncate(s.errors_len);
        self.spos = s.spos;
        self.raw = s.raw;
    }

    pub(crate) fn error_count(&self) -> usize {
        self.errors.len()
    }

    // ---- regular comments (`/* ... */`) as elements ---------------------------------------

    /// Raw index of a block comment in the pending trivia, if any.
    pub(crate) fn pending_comment(&self) -> Option<usize> {
        let end = self.sig.get(self.spos).copied().unwrap_or(self.toks.len());
        (self.raw..end).find(|&i| self.toks[i].kind == BlockComment)
    }

    /// A free-standing `/* ... */` becomes a `Comment` element.
    pub(crate) fn comment_element(&mut self) {
        if let Some(idx) = self.pending_comment() {
            self.flush_until(idx);
            self.start_raw(Comment);
            self.push_token(idx);
            self.raw = idx + 1;
            self.finish();
        }
    }

    /// The body text of `comment`, `doc` or `rep`.
    pub(crate) fn comment_body(&mut self) {
        if let Some(idx) = self.pending_comment() {
            self.flush_until(idx);
            self.push_token(idx);
            self.raw = idx + 1;
        } else {
            self.error("expected /* ... */ comment text");
        }
    }

    fn start_raw(&mut self, kind: SyntaxKind) {
        let id = self.nodes.len() as NodeId;
        self.nodes.push(NodeData {
            kind,
            parent: None,
            children: Vec::new(),
            start: 0,
            end: 0,
        });
        let t = self.top();
        self.nodes[t as usize].children.push(Child::Node(id));
        self.stack.push(id);
    }

    // ---- error recovery -------------------------------------------------------------------

    /// Wrap unexpected tokens in an `ErrorNode`, resynchronising at `;`, `}` or the next
    /// member keyword. Always consumes at least one token unless at `}` inside a body.
    pub(crate) fn recover(&mut self, msg: &str) {
        self.error(msg);
        self.start(ErrorNode);
        let mut depth = 0usize;
        let mut first = true;
        loop {
            let k = self.kind();
            match k {
                Eof => break,
                Semi if depth == 0 => {
                    self.bump();
                    break;
                }
                Lbrace => {
                    depth += 1;
                    self.bump();
                }
                Rbrace => {
                    if depth == 0 {
                        if first {
                            self.bump();
                        }
                        break;
                    }
                    depth -= 1;
                    self.bump();
                    if depth == 0 {
                        break;
                    }
                }
                _ if depth == 0 && !first && grammar::is_member_start(k) => break,
                _ => self.bump(),
            }
            first = false;
        }
        self.finish();
    }
}

#[cfg(test)]
mod tests;
