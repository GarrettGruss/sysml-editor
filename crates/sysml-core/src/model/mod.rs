//! Element tree derived from the CST (design D125, D126): kind, names, qualified names, spans,
//! owner and children, and unresolved relationship targets as written. The element kinds and
//! their fields mirror `src/model/types.ts` so the two outputs can be compared. There is no
//! name resolution here.

pub mod names;

use crate::cst::{Cst, SyntaxElement, SyntaxNode, SyntaxToken};
use crate::syntax_kind::SyntaxKind;
use crate::syntax_kind::SyntaxKind::{
    AbstractKw, AllKw, AssumeKw, BlockComment, Body, BodyExpression, CompositeKw,
    ConjugatedPortTyping, ConjugationPart, ConstKw, ConstantKw, DefKw, DerivedKw, EndKw,
    EnumerationDefinition, ErrorNode, FeatureReferenceExpression, FeatureValue, FrameKw,
    Identification, Identifier, InKw, IndividualKw, InoutKw, Lbrace, Lt, MembershipImport, Name,
    NamespaceImport, ObjectiveKw, OutKw, OwnedFeatureTyping, OwnedMultiplicity, OwnedRedefinition,
    OwnedReferenceSubsetting, OwnedSpecialization, OwnedSubclassification, OwnedSubsetting,
    PayloadFeature, PortionKw, PrivateKw, ProtectedKw, PublicKw, QualifiedName, Redefinitions,
    RefKw, ReferenceSubsetting, RequireKw, ResultExpressionMember, ReturnKw, SnapshotKw,
    SourceSuccessionMember, SpecializationPart, StandardKw, StarStar, SubclassificationPart,
    Subsettings, TimesliceKw, TypeReference, Typings, UnrestrictedName, VarKw, VariantKw,
    VariationKw, VerifyKw, Whitespace,
};
use crate::syntax_kind::SyntaxKind::{EntryAction, LoopKw, RenderKw};
use names::{quote_name, unquote_name};

/// Index of an element in [`ElementTree::elements`].
pub type ElementId = usize;

/// A 0-based line and column (UTF-16 code units, as in the TypeScript model).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Position {
    pub line: u32,
    pub column: u32,
}

/// A source range: byte offsets plus line/column positions. `end` is exclusive.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Span {
    pub start: usize,
    pub end: usize,
    pub start_pos: Position,
    pub end_pos: Position,
}

/// One declared element.
#[derive(Debug, Clone, Default)]
pub struct Element {
    /// Stable kind string: `package`, `part def`, `part`, `connect`, `import`, ...
    pub kind: String,
    pub is_definition: bool,
    pub is_usage: bool,
    /// Declared name, unquoted.
    pub name: Option<String>,
    /// Short name (`<x>`), unquoted.
    pub short_name: Option<String>,
    /// The short-name token including quotes, if there is one (without the angle brackets).
    pub short_name_span: Option<Span>,
    /// `A::B::c`, segments needing quotes are quoted. `None` when this or an ancestor is unnamed.
    pub qualified_name: Option<String>,
    pub owner: Option<ElementId>,
    pub children: Vec<ElementId>,
    /// The whole declaration (from its first keyword, visibility excluded).
    pub span: Span,
    /// The name token including quotes, if named.
    pub name_span: Option<Span>,
    /// Declared types as written (`: T`, `defined by T`).
    pub types: Vec<String>,
    /// `:>` on a definition, as written.
    pub specializes: Vec<String>,
    /// `:>` / `subsets` on a usage, as written.
    pub subsets: Vec<String>,
    /// `:>>` / `redefines`, as written.
    pub redefines: Vec<String>,
    /// `::>` / `references`, as written.
    pub references: Vec<String>,
    /// For `alias` elements: the aliased qualified name as written.
    pub alias_for: Option<String>,
    /// `types` without a leading `~`, parallel to `types`.
    pub type_names: Vec<String>,
    /// Whether the type at the same index of `types` is conjugated (`~P`).
    pub type_conjugated: Vec<bool>,
    /// `flow f of Payload from a to b`: the payload types as written.
    pub payload_types: Vec<String>,
    /// Endpoint texts of relationship statements (connect, bind, ...).
    pub ends: Vec<String>,
    /// Multiplicity as written without whitespace, e.g. `[0..1]`.
    pub multiplicity: Option<String>,
    pub direction: Option<Direction>,
    /// A usage written with the `ref` keyword.
    pub is_reference: bool,
    pub visibility: Option<Visibility>,
    pub import_info: Option<ImportInfo>,
    /// The name was derived from the redefined feature, not written.
    pub name_implicit: bool,
    /// From `{` to `}` inclusive.
    pub body_span: Option<Span>,
    pub expression_refs: Vec<ExpressionRef>,
    /// Names declared in the header or parameters that are not elements themselves.
    pub scope_names: Vec<String>,
}

/// Add the names `e` refers to (see [`ElementTree::referenced_names`]) to `out`.
pub fn element_referenced_names(e: &Element, out: &mut std::collections::HashSet<String>) {
    let mut add = |text: &str| {
        for seg in text.split("::").flat_map(|s| s.split('.')) {
            let u = unquote_name(seg.trim().trim_start_matches('~'));
            if !u.is_empty() {
                out.insert(u);
            }
        }
        for run in text.split(|c: char| !(c.is_alphanumeric() || c == '_')) {
            if !run.is_empty() {
                out.insert(run.to_string());
            }
        }
    };
    for list in [
        &e.types,
        &e.specializes,
        &e.subsets,
        &e.redefines,
        &e.references,
        &e.ends,
        &e.payload_types,
    ] {
        for t in list {
            add(t);
        }
    }
    if let Some(a) = &e.alias_for {
        add(a);
    }
    if let Some(i) = &e.import_info {
        add(&i.target);
    }
    for r in &e.expression_refs {
        add(&r.name);
    }
}

/// `public`, `private` or `protected` as written.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Visibility {
    Public,
    Private,
    Protected,
}

/// A feature direction keyword.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Direction {
    In,
    Out,
    Inout,
}

impl Direction {
    pub fn as_str(self) -> &'static str {
        match self {
            Direction::In => "in",
            Direction::Out => "out",
            Direction::Inout => "inout",
        }
    }
}

/// What an `import` or `expose` element imports.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ImportInfo {
    /// The imported qualified name as written, without `::*` / `::**`.
    pub target: String,
    /// `A::*`: import the members of the target namespace.
    pub wildcard: bool,
    /// `::**`: also all nested members.
    pub recursive: bool,
    /// `import all`: also private members are imported.
    pub all: bool,
}

/// A feature reference in an expression (guard, value, constraint body).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ExpressionRef {
    pub name: String,
    pub span: Span,
}

/// All elements of one document, in source order of their declarations.
#[derive(Debug, Clone, Default)]
pub struct ElementTree {
    pub elements: Vec<Element>,
    /// Top-level elements in source order.
    pub roots: Vec<ElementId>,
}

impl ElementTree {
    /// Build the element tree of a parsed document.
    pub fn build(cst: &Cst) -> ElementTree {
        let mut b = Builder {
            cst,
            lines: line_starts(cst.source()),
            tree: ElementTree::default(),
        };
        b.visit(cst.root(), None);
        b.tree
    }

    pub fn get(&self, id: ElementId) -> &Element {
        &self.elements[id]
    }

    /// Every name and short name this tree declares.
    pub fn declared_names(&self) -> std::collections::HashSet<String> {
        let mut out = std::collections::HashSet::new();
        for e in &self.elements {
            if let Some(n) = &e.name {
                out.insert(n.clone());
            }
            if let Some(n) = &e.short_name {
                out.insert(n.clone());
            }
        }
        out
    }

    /// A superset of the names this tree refers to: every `::` and `.` segment (unquoted) and
    /// every identifier run of its type, specialization, redefinition, alias, end, import and
    /// expression references. Used for the name-to-files reverse index (design D130).
    pub fn referenced_names(&self) -> std::collections::HashSet<String> {
        let mut out = std::collections::HashSet::new();
        for e in &self.elements {
            element_referenced_names(e, &mut out);
        }
        out
    }

    /// Compact golden JSON, the same shape as `scripts/dump-element-tree.ts`.
    pub fn to_golden_json(&self) -> String {
        let mut out = String::from("[\n");
        for (i, r) in self.roots.iter().enumerate() {
            if i > 0 {
                out.push_str(",\n");
            }
            self.write_json(*r, 1, &mut out);
        }
        out.push_str("\n]\n");
        out
    }

    fn write_json(&self, id: ElementId, depth: usize, out: &mut String) {
        let e = &self.elements[id];
        let ind = " ".repeat(depth);
        out.push_str(&ind);
        out.push_str("{\"kind\":");
        json_str(&e.kind, out);
        for (key, v) in [
            ("name", &e.name),
            ("shortName", &e.short_name),
            ("qualifiedName", &e.qualified_name),
        ] {
            if let Some(v) = v {
                out.push_str(&format!(",\"{key}\":"));
                json_str(v, out);
            }
        }
        let s = e.span;
        out.push_str(&format!(
            ",\"range\":\"{}:{}-{}:{}\"",
            s.start_pos.line, s.start_pos.column, s.end_pos.line, s.end_pos.column
        ));
        for (key, v) in [
            ("types", &e.types),
            ("specializes", &e.specializes),
            ("subsets", &e.subsets),
            ("redefines", &e.redefines),
        ] {
            if !v.is_empty() {
                out.push_str(&format!(",\"{key}\":["));
                for (i, x) in v.iter().enumerate() {
                    if i > 0 {
                        out.push(',');
                    }
                    json_str(x, out);
                }
                out.push(']');
            }
        }
        if !e.children.is_empty() {
            out.push_str(",\"children\":[\n");
            for (i, c) in e.children.iter().enumerate() {
                if i > 0 {
                    out.push_str(",\n");
                }
                self.write_json(*c, depth + 1, out);
            }
            out.push('\n');
            out.push_str(&ind);
            out.push(']');
        }
        out.push('}');
    }
}

fn json_str(s: &str, out: &mut String) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '\u{8}' => out.push_str("\\b"),
            '\u{c}' => out.push_str("\\f"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
}

fn line_starts(src: &str) -> Vec<usize> {
    let mut v = vec![0];
    v.extend(src.match_indices('\n').map(|(i, _)| i + 1));
    v
}

// ---------------------------------------------------------------- classification

/// Kind names (Debug) of nodes that are elements besides the `*Definition` / `*Usage` ones.
const EXTRA_ELEMENTS: &[&str] = &[
    "Package",
    "LibraryPackage",
    "Namespace",
    "Dependency",
    "Import",
    "Alias",
    "Comment",
    "Documentation",
    "TextualRepresentation",
    "MetadataFeature",
    "Expose",
    "ElementFilterMember",
    "EnumeratedValue",
    "Message",
    "Type",
    "Classifier",
    "DataType",
    "Class",
    "Structure",
    "Metaclass",
    "Association",
    "AssociationStructure",
    "Interaction",
    "Behavior",
    "Function",
    "Predicate",
    "MultiplicitySubset",
    "MultiplicityRange",
    "Feature",
    "Step",
    "Expression",
    "BooleanExpression",
    "Invariant",
    "Connector",
    "BindingConnector",
    "Succession",
    "Flow",
    "SuccessionFlow",
    "SendNode",
    "AcceptNode",
    "AssignmentNode",
    "TerminateNode",
    "IfNode",
    "WhileLoopNode",
    "ForLoopNode",
    "MergeNode",
    "DecisionNode",
    "JoinNode",
    "ForkNode",
    "TargetSuccession",
    "GuardedTargetSuccession",
    "DefaultTargetSuccession",
    "GuardedSuccession",
    "InitialNode",
    "EntryAction",
    "DoAction",
    "ExitAction",
    "VariantReference",
];

/// `*Definition` / `*Usage` nodes that are not elements of their own.
const NOT_ELEMENTS: &[&str] = &[
    "ConjugatedPortDefinition",
    "PrefixMetadataUsage",
    "StateActionUsage",
    "StatePerformActionUsage",
    "StateAcceptActionUsage",
    "StateSendActionUsage",
    "StateAssignmentActionUsage",
    "EffectBehaviorUsage",
    "TransitionPerformActionUsage",
    "TransitionAcceptActionUsage",
    "TransitionSendActionUsage",
    "TransitionAssignmentActionUsage",
];

const KERML_CLASSIFIERS: &[&str] = &[
    "Type",
    "Classifier",
    "DataType",
    "Class",
    "Structure",
    "Metaclass",
    "Association",
    "AssociationStructure",
    "Interaction",
    "Behavior",
    "Function",
    "Predicate",
];

const EXTRA_USAGES: &[&str] = &[
    "EnumeratedValue",
    "Message",
    "Feature",
    "Step",
    "Expression",
    "BooleanExpression",
    "Invariant",
    "Connector",
    "BindingConnector",
    "Succession",
    "Flow",
    "SuccessionFlow",
    "SendNode",
    "AcceptNode",
    "AssignmentNode",
    "TerminateNode",
    "IfNode",
    "WhileLoopNode",
    "ForLoopNode",
    "MergeNode",
    "DecisionNode",
    "JoinNode",
    "ForkNode",
    "VariantReference",
];

fn is_element_name(n: &str) -> bool {
    EXTRA_ELEMENTS.contains(&n)
        || ((n.ends_with("Definition") || n.ends_with("Usage")) && !NOT_ELEMENTS.contains(&n))
}

/// The `Debug` name of a kind, formatted once per kind.
fn kind_name(k: SyntaxKind) -> &'static str {
    thread_local! {
        static NAMES: std::cell::RefCell<Vec<Option<&'static str>>> = const { std::cell::RefCell::new(Vec::new()) };
    }
    NAMES.with(|c| {
        let mut c = c.borrow_mut();
        let i = k as u16 as usize;
        if c.len() <= i {
            c.resize(i + 1, None);
        }
        *c[i].get_or_insert_with(|| Box::leak(format!("{k:?}").into_boxed_str()))
    })
}

fn is_element_kind(k: SyntaxKind) -> bool {
    thread_local! {
        /// Per `SyntaxKind` (0 unknown, 1 no, 2 yes): the check formats the kind name, which is slow.
        static CACHE: std::cell::RefCell<Vec<u8>> = const { std::cell::RefCell::new(Vec::new()) };
    }
    CACHE.with(|c| {
        let mut c = c.borrow_mut();
        let i = k as u16 as usize;
        if c.len() <= i {
            c.resize(i + 1, 0);
        }
        if c[i] == 0 {
            c[i] = if k.is_node() && is_element_name(&format!("{k:?}")) {
                2
            } else {
                1
            };
        }
        c[i] == 2
    })
}

/// Kind overrides: keywords are not the direct children, or several spellings share a kind.
fn kind_override(n: &str) -> Option<&'static str> {
    Some(match n {
        "Package" => "package",
        "LibraryPackage" => "library package",
        "Namespace" => "namespace",
        "Import" => "import",
        "Alias" => "alias",
        "ElementFilterMember" => "filter",
        "EndFeatureUsage" => "end",
        "Comment" => "comment",
        "Documentation" => "doc",
        "TextualRepresentation" => "rep",
        "MetadataFeature" => "metadata",
        "Feature" => "feature",
        "DefaultReferenceUsage" | "ReferenceUsage" => "ref",
        "PerformActionUsage" => "perform",
        "FlowUsage" => "flow",
        // `message from a to b` without `of`: the kind is `message` whatever the optional parts (#837).
        "Message" => "message",
        "SuccessionFlowUsage" => "succession flow",
        "AllocationUsage" => "allocation",
        "EnumeratedValue" => "enum",
        "BindingConnectorAsUsage" => "bind",
        "SuccessionAsUsage" => "succession",
        "TargetSuccession"
        | "GuardedSuccession"
        | "GuardedTargetSuccession"
        | "DefaultTargetSuccession" => "succession",
        "SendNode" => "send",
        "TerminateNode" => "terminate",
        "ForLoopNode" => "for",
        "WhileLoopNode" => "while",
        "TargetTransitionUsage" | "TransitionUsage" => "transition",
        "SatisfyRequirementUsage" => "satisfy",
        "AcceptNode" => "accept",
        "AssignmentNode" => "assign",
        "EntryAction" => "entry",
        "DoAction" => "do",
        "ExitAction" => "exit",
        "VariantReference" => "variant",
        "SubjectUsage" => "subject",
        "ActorUsage" => "actor",
        "StakeholderUsage" => "stakeholder",
        "Dependency" => "dependency",
        "AssertConstraintUsage" => "assert",
        _ => return None,
    })
}

/// Direct keyword children that are prefixes, not part of the element kind.
fn is_prefix_keyword(k: SyntaxKind) -> bool {
    matches!(
        k,
        AbstractKw
            | VariationKw
            | DerivedKw
            | ConstantKw
            | ConstKw
            | VarKw
            | CompositeKw
            | PortionKw
            | InKw
            | OutKw
            | InoutKw
            | IndividualKw
            | SnapshotKw
            | TimesliceKw
            | StandardKw
            | RefKw
            | EndKw
            | ReturnKw
            | VariantKw
            | PublicKw
            | PrivateKw
            | ProtectedKw
    )
}

fn is_visibility(k: SyntaxKind) -> bool {
    matches!(k, PublicKw | PrivateKw | ProtectedKw)
}

/// Node kinds searched for the identification that names an element.
fn is_name_container(n: &str) -> bool {
    n.ends_with("Declaration")
}

// ---------------------------------------------------------------- builder

struct Builder<'a> {
    cst: &'a Cst,
    lines: Vec<usize>,
    tree: ElementTree,
}

/// Text of a node as ANTLR's `ctxText`: the significant tokens joined without trivia.
fn node_text(n: SyntaxNode) -> String {
    let mut s = String::new();
    n.for_each_token(&mut |t| {
        if !t.kind.is_trivia() {
            s.push_str(t.text);
        }
    });
    s
}

/// [`node_text`] without a leading `by` keyword.
fn node_text_after_by(n: SyntaxNode) -> String {
    let t = node_text(n);
    match first_token(n) {
        Some(f) if f.text == "by" => t[2..].to_string(),
        _ => t,
    }
}

fn first_token<'a>(n: SyntaxNode<'a>) -> Option<SyntaxToken<'a>> {
    for c in n.children_with_tokens() {
        match c {
            SyntaxElement::Token(t) if !t.kind.is_trivia() => return Some(t),
            SyntaxElement::Token(_) => {}
            SyntaxElement::Node(k) => {
                if let Some(t) = first_token(k) {
                    return Some(t);
                }
            }
        }
    }
    None
}

fn last_token<'a>(n: SyntaxNode<'a>) -> Option<SyntaxToken<'a>> {
    let kids: Vec<_> = n.children_with_tokens().collect();
    for c in kids.into_iter().rev() {
        match c {
            SyntaxElement::Token(t) if !t.kind.is_trivia() => return Some(t),
            SyntaxElement::Token(_) => {}
            SyntaxElement::Node(k) => {
                if let Some(t) = last_token(k) {
                    return Some(t);
                }
            }
        }
    }
    None
}

impl Builder<'_> {
    fn pos(&self, off: usize) -> Position {
        let line = self.lines.partition_point(|&s| s <= off) - 1;
        let column = self.cst.source()[self.lines[line]..off]
            .encode_utf16()
            .count();
        Position {
            line: line as u32,
            column: column as u32,
        }
    }

    fn span(&self, start: usize, end: usize) -> Span {
        Span {
            start,
            end,
            start_pos: self.pos(start),
            end_pos: self.pos(end),
        }
    }

    fn visit(&mut self, node: SyntaxNode, owner: Option<ElementId>) {
        let kind = node.kind();
        if matches!(kind, BodyExpression | ErrorNode) {
            return;
        }
        if kind == FeatureValue
            || (!is_element_kind(kind) && format!("{kind:?}").ends_with("Expression"))
        {
            if let Some(o) = owner {
                let mut refs = Vec::new();
                self.collect_refs(node, &mut refs);
                self.tree.elements[o].expression_refs.extend(refs);
            }
            return;
        }
        // The TypeScript model keeps metadata bodies opaque.
        let in_metadata = owner.is_some_and(|o| self.tree.elements[o].kind == "metadata");
        if in_metadata {
            return;
        }
        let mut owner = owner;
        if is_element_kind(kind) {
            if let Some(id) = self.make(node, owner) {
                owner = Some(id);
            }
        }
        for c in node.children() {
            self.visit(c, owner);
        }
    }

    /// Feature references of an expression subtree: plain names and heads of chains, not
    /// invocations, type references or anything inside a `{ }` body expression.
    fn collect_refs(&self, node: SyntaxNode, out: &mut Vec<ExpressionRef>) {
        match node.kind() {
            BodyExpression | TypeReference | ErrorNode => return,
            FeatureReferenceExpression
                if node
                    .parent()
                    .is_some_and(|p| p.kind() == SyntaxKind::MetadataAccessExpression) =>
            {
                return
            }
            FeatureReferenceExpression => {
                let qns: Vec<_> = node
                    .children()
                    .filter(|c| c.kind() == QualifiedName)
                    .collect();
                if qns.len() == 1 {
                    if let (Some(f), Some(l)) = (first_token(qns[0]), last_token(qns[0])) {
                        out.push(ExpressionRef {
                            name: node_text(qns[0]),
                            span: self.span(f.start, l.end),
                        });
                    }
                    return;
                }
            }
            _ => {}
        }
        for c in node.children() {
            self.collect_refs(c, out);
        }
    }

    /// Names in the identification of the header (and parameters) that are not elements.
    fn collect_scope_names(&self, node: SyntaxNode, top: bool, out: &mut Vec<String>) {
        let k = node.kind();
        if !top && (matches!(k, FeatureValue | BodyExpression | ErrorNode) || is_element_kind(k)) {
            return;
        }
        if k == Identification {
            for c in node.children().filter(|c| c.kind() == Name) {
                if let Some((t, _)) = self.name_of(c) {
                    out.push(t);
                }
            }
            return;
        }
        for c in node.children() {
            self.collect_scope_names(c, false, out);
        }
    }

    fn make(&mut self, node: SyntaxNode, owner: Option<ElementId>) -> Option<ElementId> {
        let rn = kind_name(node.kind());
        let last = self.end_of(node, rn)?;
        let start = self.start_of(node, rn).or_else(|| {
            // A bare `/* ... */` comment is only trivia.
            node.children_with_tokens().find_map(|c| match c {
                SyntaxElement::Token(t) if t.kind == BlockComment => Some(t.start),
                _ => None,
            })
        })?;
        let mut el = Element {
            kind: self.kind_of(node, rn),
            is_definition: rn.ends_with("Definition") || KERML_CLASSIFIERS.contains(&rn),
            is_usage: rn.ends_with("Usage") || EXTRA_USAGES.contains(&rn),
            owner,
            span: self.span(start, last.max(start)),
            ..Element::default()
        };
        self.apply_name(node, rn, &mut el);
        // The TypeScript model leaves `for` and `loop` nodes and variant references unnamed.
        if rn == "ForLoopNode"
            || rn == "VariantReference"
            || (rn == "WhileLoopNode" && has_token(node, LoopKw))
        {
            el.name = None;
            el.short_name = None;
            el.name_span = None;
        }
        if rn == "WhileLoopNode" && has_token(node, LoopKw) {
            el.kind = "loop".to_string();
        }
        if rn == "TargetSuccession" {
            // `entry; then s;` is part of the entry action, not an element; in a state body a
            // lone `then s;` is a transition (as in the TypeScript model).
            if node
                .parent()
                .and_then(|p| {
                    let kids: Vec<_> = p.children().collect();
                    let i = kids.iter().position(|k| k.start() == node.start())?;
                    i.checked_sub(1).map(|j| kids[j].kind())
                })
                .is_some_and(|k| k == EntryAction)
            {
                return None;
            }
            if owner.is_some_and(|o| {
                let k = &self.tree.elements[o].kind;
                k == "state" || k == "state def" || k.ends_with(" state")
            }) {
                el.kind = "transition".to_string();
            }
        }
        self.scan_own(node, &mut el);
        let mut scope = Vec::new();
        self.collect_scope_names(node, true, &mut scope);
        el.scope_names = scope;
        for t in &el.types {
            let conj = t.starts_with('~');
            el.type_conjugated.push(conj);
            el.type_names.push(if conj {
                t[1..].trim().to_string()
            } else {
                t.clone()
            });
        }
        for c in node.children_with_tokens() {
            if let SyntaxElement::Token(t) = c {
                match t.kind {
                    PublicKw if el.visibility.is_none() => el.visibility = Some(Visibility::Public),
                    PrivateKw if el.visibility.is_none() => {
                        el.visibility = Some(Visibility::Private)
                    }
                    ProtectedKw if el.visibility.is_none() => {
                        el.visibility = Some(Visibility::Protected)
                    }
                    InKw | OutKw | InoutKw if el.is_usage && el.direction.is_none() => {
                        el.direction = Some(match t.kind {
                            InKw => Direction::In,
                            OutKw => Direction::Out,
                            _ => Direction::Inout,
                        })
                    }
                    RefKw if el.is_usage => el.is_reference = true,
                    _ => {}
                }
            }
        }
        if matches!(rn, "Import" | "Expose") {
            el.import_info = self.import_info(node);
        }
        // An unnamed usage that redefines a feature takes the redefined feature's name.
        if el.name.is_none()
            && el.is_usage
            && !el.redefines.is_empty()
            && el.kind != "import"
            && el.kind != "expose"
        {
            let raw = el.redefines[0]
                .split("::")
                .map(|s| s.trim())
                .last()
                .unwrap_or("");
            let quoted = raw.len() >= 2 && raw.starts_with('\'') && raw.ends_with('\'');
            let last = if quoted {
                unquote_name(raw)
            } else {
                raw.to_string()
            };
            let mut cs = last.chars();
            // A quoted name may hold anything (`'Zed Name'`); a plain one must be an identifier.
            if (quoted && !last.is_empty())
                || (matches!(cs.next(), Some(c) if c.is_alphabetic() || c == '_')
                    && cs.all(|c| c.is_alphanumeric() || c == '_'))
            {
                el.name = Some(last);
                el.name_implicit = true;
            }
        }
        if let Some(n) = &el.name {
            let prefix = match owner {
                None => Some(String::new()),
                Some(o) => self.tree.elements[o]
                    .qualified_name
                    .as_ref()
                    .map(|q| format!("{q}::")),
            };
            if let Some(p) = prefix {
                el.qualified_name = Some(format!("{p}{}", quote_name(n)));
            }
        }
        let id = self.tree.elements.len();
        self.tree.elements.push(el);
        match owner {
            Some(o) => self.tree.elements[o].children.push(id),
            None => self.tree.roots.push(id),
        }
        Some(id)
    }

    /// Start of the declaration: the member prefix (visibility, requirement-member keywords)
    /// belongs to the owning membership, not to the element.
    fn start_of(&self, node: SyntaxNode, rn: &str) -> Option<usize> {
        let keep_visibility = matches!(rn, "Import" | "Alias" | "InitialNode");
        let skip_member_kw = matches!(
            rn,
            "RequirementConstraintUsage"
                | "FramedConcernUsage"
                | "RequirementVerificationUsage"
                | "ObjectiveRequirementUsage"
                | "ViewRenderingUsage"
        );
        let mut skipping_end = false;
        for c in node.children_with_tokens() {
            match c {
                SyntaxElement::Token(t) if t.kind.is_trivia() => {}
                SyntaxElement::Token(t) => {
                    if is_visibility(t.kind) && !keep_visibility {
                        continue;
                    }
                    if skip_member_kw
                        && matches!(
                            t.kind,
                            AssumeKw
                                | RequireKw
                                | FrameKw
                                | VerifyKw
                                | ObjectiveKw
                                | SyntaxKind::RenderKw
                        )
                    {
                        continue;
                    }
                    if matches!(t.kind, ReturnKw | VariantKw | RenderKw) {
                        continue;
                    }
                    if t.kind == EndKw && rn != "EndFeatureUsage" {
                        skipping_end = true;
                        continue;
                    }
                    if skipping_end && is_prefix_keyword(t.kind) {
                        continue;
                    }
                    return Some(t.start);
                }
                SyntaxElement::Node(n) => {
                    if skipping_end || n.kind() == SourceSuccessionMember {
                        continue;
                    }
                    if let Some(t) = first_token(n) {
                        return Some(t.start);
                    }
                }
            }
        }
        None
    }

    fn end_of(&self, node: SyntaxNode, rn: &str) -> Option<usize> {
        if matches!(rn, "Comment" | "Documentation" | "TextualRepresentation") {
            // The comment body is trivia in the CST; it belongs to the declaration.
            let mut end = None;
            for c in node.children_with_tokens().collect::<Vec<_>>() {
                if let SyntaxElement::Token(t) = c {
                    if t.kind != Whitespace {
                        end = Some(t.end);
                    }
                } else if let SyntaxElement::Node(n) = c {
                    end = last_token(n).map(|t| t.end).or(end);
                }
            }
            return end;
        }
        last_token(node).map(|t| t.end)
    }

    fn kind_of(&self, node: SyntaxNode, rn: &str) -> String {
        if rn == "EnumerationUsage"
            && node
                .parent()
                .and_then(|b| b.parent())
                .is_some_and(|d| d.kind() == EnumerationDefinition)
        {
            return "enum".to_string();
        }
        if matches!(rn, "ReferenceUsage" | "DefaultReferenceUsage") {
            // `individual snapshot s` is a snapshot: the more specific keyword wins.
            let mut individual = None;
            for c in node.children_with_tokens() {
                if let SyntaxElement::Token(t) = c {
                    match t.kind {
                        TimesliceKw | SnapshotKw => return t.text.to_string(),
                        IndividualKw => individual = Some(t.text.to_string()),
                        _ => {}
                    }
                }
            }
            if let Some(i) = individual {
                return i;
            }
        }
        if rn == "IndividualDefinition" {
            return "individual def".to_string();
        }
        if rn == "EndFeatureUsage" && has_token(node, RefKw) {
            return "ref".to_string();
        }
        if let Some(o) = kind_override(rn) {
            return o.to_string();
        }
        let is_def = rn.ends_with("Definition");
        let mut words: Vec<&str> = Vec::new();
        for c in node.children_with_tokens() {
            match c {
                SyntaxElement::Token(t) => {
                    if t.kind.is_trivia()
                        || is_prefix_keyword(t.kind)
                        || !t.text.bytes().all(|b| b.is_ascii_lowercase())
                        || matches!(t.kind, Identifier | UnrestrictedName)
                    {
                        continue;
                    }
                    words.push(t.text);
                    if t.kind == DefKw {
                        break;
                    }
                }
                SyntaxElement::Node(n) if n.kind() == SyntaxKind::PrefixMetadataMember => {}
                SyntaxElement::Node(_) if !words.is_empty() && !is_def => break,
                SyntaxElement::Node(_) => {}
            }
        }
        if !words.is_empty() {
            return words.join(" ");
        }
        // Fall back to the node name: `ExtendedUsage` -> `extended`.
        let base = if let Some(b) = rn.strip_suffix("Usage") {
            b.to_string()
        } else if let Some(b) = rn.strip_suffix("Definition") {
            format!("{b} def")
        } else {
            rn.to_string()
        };
        let mut out = String::new();
        for ch in base.chars() {
            if ch.is_ascii_uppercase() {
                out.push(' ');
                out.push(ch.to_ascii_lowercase());
            } else {
                out.push(ch);
            }
        }
        let out = out.trim().to_string();
        if out.is_empty() {
            "unknown".to_string()
        } else {
            out
        }
    }

    /// `{` to the end of the body.
    fn body_span(&self, body: SyntaxNode) -> Option<Span> {
        for c in body.children_with_tokens() {
            match c {
                SyntaxElement::Token(t) if t.kind == Lbrace => {
                    let end = last_token(body)?.end;
                    return Some(self.span(t.start, end));
                }
                SyntaxElement::Node(n) if n.kind() == Body => return self.body_span(n),
                _ => {}
            }
        }
        None
    }

    fn import_info(&self, node: SyntaxNode) -> Option<ImportInfo> {
        let decl = node.children().find(|c| {
            matches!(c.kind(), MembershipImport | NamespaceImport)
                && c.child(QualifiedName).is_some()
        })?;
        let qn = decl.child(QualifiedName)?;
        let has = |n: SyntaxNode, k: SyntaxKind| {
            n.children_with_tokens()
                .any(|c| matches!(c, SyntaxElement::Token(t) if t.kind == k))
        };
        Some(ImportInfo {
            target: node_text(qn),
            wildcard: decl.kind() != MembershipImport,
            recursive: has(decl, StarStar),
            all: has(node, AllKw) || has(decl, AllKw),
        })
    }

    fn name_of(&self, name: SyntaxNode) -> Option<(String, Span)> {
        let t = first_token(name)?;
        if t.text.is_empty() {
            return None;
        }
        Some((unquote_name(t.text), self.span(t.start, t.end)))
    }

    fn find_identification<'a>(&self, node: SyntaxNode<'a>) -> Option<SyntaxNode<'a>> {
        let mut found = None;
        for c in node.children() {
            if c.kind() == Identification {
                return Some(c);
            }
            if is_name_container(kind_name(c.kind())) {
                if let Some(r) = self.find_identification(c) {
                    // `end inCart[1] item cart: T`: the declared name is the last one.
                    found = Some(r);
                }
            }
        }
        found
    }

    fn apply_name(&self, node: SyntaxNode, rn: &str, el: &mut Element) {
        // The TypeScript model does not name state actions (`do action a`).
        let unnamed = matches!(
            rn,
            "EntryAction" | "DoAction" | "ExitAction" | "MetadataFeature"
        );
        if unnamed {
            return;
        }
        if let Some(ident) = self.find_identification(node) {
            let names: Vec<SyntaxNode> = ident.children().filter(|c| c.kind() == Name).collect();
            let has_short = ident
                .children_with_tokens()
                .any(|c| matches!(c, SyntaxElement::Token(t) if t.kind == Lt));
            let (short, name) = if has_short {
                (names.first(), names.get(1))
            } else {
                (None, names.first())
            };
            if let Some((t, s)) = short.and_then(|n| self.name_of(*n)) {
                el.short_name = Some(t);
                el.short_name_span = Some(s);
            }
            if let Some((t, s)) = name.and_then(|n| self.name_of(*n)) {
                el.name = Some(t);
                el.name_span = Some(s);
            }
        }
        if rn == "Alias" {
            if let Some(q) = node.child(QualifiedName) {
                el.alias_for = Some(node_text(q));
            }
        }
    }

    /// Collect typings, specializations, subsettings and redefinitions from the declaration
    /// parts of an element (not its body, nested elements or expressions).
    fn scan_own(&self, node: SyntaxNode, el: &mut Element) {
        for c in node.children() {
            let k = c.kind();
            if k == Body {
                if el.body_span.is_none() {
                    el.body_span = self.body_span(c);
                }
                continue;
            }
            // The loop variable is not a typing of the loop itself.
            if k == SyntaxKind::UsageDeclaration && node.kind() == SyntaxKind::ForLoopNode {
                continue;
            }
            if k == PayloadFeature {
                collect(c, &[OwnedFeatureTyping], &mut el.payload_types);
                continue;
            }
            if matches!(
                k,
                FeatureValue
                    | BodyExpression
                    | ErrorNode
                    | PayloadFeature
                    | ResultExpressionMember
                    | SyntaxKind::EffectBehavior
                    | SyntaxKind::TriggerAction
                    | SyntaxKind::GuardExpression
                    | SyntaxKind::ActionBodyParameter
                    | SyntaxKind::ConjugatedPortDefinition
            ) || is_element_kind(k)
            {
                continue;
            }
            match k {
                SyntaxKind::ConnectorEnd
                | SyntaxKind::InterfaceEnd
                | SyntaxKind::FlowEnd
                | SyntaxKind::MessageEvent
                | OwnedReferenceSubsetting => el.ends.push(node_text(c)),
                // The grammar keeps `by` outside `satisfactionSubjectMember`; our CST puts it inside.
                SyntaxKind::SatisfactionSubject => el.ends.push(node_text_after_by(c)),
                QualifiedName if matches!(el.kind.as_str(), "dependency" | "first") => {
                    el.ends.push(node_text(c))
                }
                OwnedMultiplicity => {
                    if el.multiplicity.is_none() {
                        el.multiplicity = Some(node_text(c));
                    }
                }
                Typings => collect(
                    c,
                    &[OwnedFeatureTyping, ConjugatedPortTyping],
                    &mut el.types,
                ),
                Subsettings => collect(c, &[OwnedSubsetting], &mut el.subsets),
                Redefinitions => collect(c, &[OwnedRedefinition], &mut el.redefines),
                ReferenceSubsetting => collect(c, &[OwnedReferenceSubsetting], &mut el.references),
                SubclassificationPart | SpecializationPart => collect(
                    c,
                    &[OwnedSubclassification, OwnedSpecialization],
                    &mut el.specializes,
                ),
                ConjugationPart => {}
                // `end [0..1] item x : T[1]`: the declaration before the keyword is the cross feature's.
                SyntaxKind::UsageDeclaration
                    if node.children().any(|o| {
                        o.kind() == SyntaxKind::UsageDeclaration && o.start() > c.start()
                    }) => {}
                _ => self.scan_own(c, el),
            }
        }
    }
}

fn has_token(node: SyntaxNode, kind: SyntaxKind) -> bool {
    node.children_with_tokens()
        .any(|c| matches!(c, SyntaxElement::Token(t) if t.kind == kind))
}

fn collect(node: SyntaxNode, kinds: &[SyntaxKind], out: &mut Vec<String>) {
    for c in node.children() {
        if kinds.contains(&c.kind()) {
            out.push(node_text(c));
        } else {
            collect(c, kinds, out);
        }
    }
}

#[cfg(test)]
mod tests;
