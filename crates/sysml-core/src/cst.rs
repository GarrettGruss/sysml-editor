//! Lossless concrete syntax tree (design D125). Nodes live in an arena with parent links
//! (green storage, red cursors): every token, trivia included, is a leaf, so the text of the
//! root equals the input.

use crate::lexer::Token;
use crate::syntax_kind::SyntaxKind;

/// Index of a node in the arena.
pub type NodeId = u32;

/// A child of a node: another node, or a token (index into [`Cst::tokens`]).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Child {
    Node(NodeId),
    Token(u32),
}

#[derive(Debug, Clone)]
pub(crate) struct NodeData {
    pub kind: SyntaxKind,
    pub parent: Option<NodeId>,
    pub children: Vec<Child>,
    pub start: usize,
    pub end: usize,
}

/// The whole tree: source text, tokens and node arena. Node 0 is the root.
#[derive(Debug, Clone)]
pub struct Cst {
    src: String,
    tokens: Vec<Token>,
    nodes: Vec<NodeData>,
}

impl Cst {
    pub(crate) fn new(src: String, tokens: Vec<Token>, mut nodes: Vec<NodeData>) -> Cst {
        // Fill parents and byte ranges by walking from the root (wrapping can reorder ids).
        let mut order = Vec::with_capacity(nodes.len());
        let mut stack = vec![0u32];
        while let Some(n) = stack.pop() {
            order.push(n);
            let kids: Vec<NodeId> = nodes[n as usize]
                .children
                .iter()
                .filter_map(|c| match c {
                    Child::Node(id) => Some(*id),
                    Child::Token(_) => None,
                })
                .collect();
            for id in kids {
                nodes[id as usize].parent = Some(n);
                stack.push(id);
            }
        }
        for &n in order.iter().rev() {
            let (mut s, mut e) = (usize::MAX, 0);
            for c in &nodes[n as usize].children {
                let (cs, ce) = match c {
                    Child::Token(t) => (tokens[*t as usize].start, tokens[*t as usize].end),
                    Child::Node(id) => (nodes[*id as usize].start, nodes[*id as usize].end),
                };
                s = s.min(cs);
                e = e.max(ce);
            }
            let d = &mut nodes[n as usize];
            if s == usize::MAX {
                d.start = 0;
                d.end = 0;
            } else {
                d.start = s;
                d.end = e;
            }
        }
        Cst { src, tokens, nodes }
    }

    /// The source text the tree was built from.
    pub fn source(&self) -> &str {
        &self.src
    }

    /// Number of nodes of `kind` reachable from the root (no allocation per node).
    pub fn count_nodes(&self, kind: SyntaxKind) -> usize {
        let mut n = 0;
        let mut stack = vec![self.root().id];
        while let Some(id) = stack.pop() {
            let d = &self.nodes[id as usize];
            if d.kind == kind {
                n += 1;
            }
            for c in &d.children {
                if let Child::Node(k) = c {
                    stack.push(*k);
                }
            }
        }
        n
    }

    /// All lexer tokens in order.
    pub fn tokens(&self) -> &[Token] {
        &self.tokens
    }

    /// The root node.
    pub fn root(&self) -> SyntaxNode<'_> {
        SyntaxNode { cst: self, id: 0 }
    }

    /// Reconstruct the text by concatenating every leaf token in tree order.
    pub fn text(&self) -> String {
        let mut out = String::with_capacity(self.src.len());
        self.root().for_each_token(&mut |t| out.push_str(t.text));
        out
    }
}

/// A token in the tree.
#[derive(Debug, Clone, Copy)]
pub struct SyntaxToken<'a> {
    pub kind: SyntaxKind,
    pub text: &'a str,
    pub start: usize,
    pub end: usize,
}

/// A node cursor (the "red" view over the arena).
#[derive(Clone, Copy)]
pub struct SyntaxNode<'a> {
    cst: &'a Cst,
    id: NodeId,
}

impl std::fmt::Debug for SyntaxNode<'_> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{:?}@{}..{}", self.kind(), self.start(), self.end())
    }
}

/// A child element as seen through a cursor.
#[derive(Debug, Clone, Copy)]
pub enum SyntaxElement<'a> {
    Node(SyntaxNode<'a>),
    Token(SyntaxToken<'a>),
}

impl<'a> SyntaxNode<'a> {
    fn data(&self) -> &'a NodeData {
        &self.cst.nodes[self.id as usize]
    }
    pub fn kind(&self) -> SyntaxKind {
        self.data().kind
    }
    pub fn start(&self) -> usize {
        self.data().start
    }
    pub fn end(&self) -> usize {
        self.data().end
    }
    /// Exact source text of this node.
    pub fn text(&self) -> &'a str {
        &self.cst.src[self.start()..self.end()]
    }
    pub fn parent(&self) -> Option<SyntaxNode<'a>> {
        self.data()
            .parent
            .map(|id| SyntaxNode { cst: self.cst, id })
    }
    pub fn children_with_tokens(&self) -> impl Iterator<Item = SyntaxElement<'a>> + 'a {
        let cst = self.cst;
        self.data().children.iter().map(move |c| match *c {
            Child::Node(id) => SyntaxElement::Node(SyntaxNode { cst, id }),
            Child::Token(t) => {
                let tok = cst.tokens[t as usize];
                SyntaxElement::Token(SyntaxToken {
                    kind: tok.kind,
                    text: &cst.src[tok.start..tok.end],
                    start: tok.start,
                    end: tok.end,
                })
            }
        })
    }
    /// Child nodes only.
    pub fn children(&self) -> impl Iterator<Item = SyntaxNode<'a>> + 'a {
        self.children_with_tokens().filter_map(|e| match e {
            SyntaxElement::Node(n) => Some(n),
            SyntaxElement::Token(_) => None,
        })
    }
    /// This node and all nodes below it, depth first.
    pub fn descendants(&self) -> Vec<SyntaxNode<'a>> {
        let mut out = Vec::new();
        let mut stack = vec![*self];
        while let Some(n) = stack.pop() {
            out.push(n);
            let mut kids: Vec<_> = n.children().collect();
            kids.reverse();
            stack.extend(kids);
        }
        out
    }
    /// Visit every leaf token below this node in order.
    pub fn for_each_token(&self, f: &mut impl FnMut(SyntaxToken<'a>)) {
        let mut stack = vec![SyntaxElement::Node(*self)];
        while let Some(e) = stack.pop() {
            match e {
                SyntaxElement::Token(t) => f(t),
                SyntaxElement::Node(n) => {
                    let mut kids: Vec<_> = n.children_with_tokens().collect();
                    kids.reverse();
                    stack.extend(kids);
                }
            }
        }
    }
    /// First child node of the given kind.
    pub fn child(&self, kind: SyntaxKind) -> Option<SyntaxNode<'a>> {
        self.children().find(|c| c.kind() == kind)
    }
}
