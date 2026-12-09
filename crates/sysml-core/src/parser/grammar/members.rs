//! Body elements: the member dispatcher, bodies, packages, imports, annotations, KerML
//! classifiers/features/connectors and the SysML definition/usage table.

use super::{is_member_start, is_modifier};
use crate::cst::Child;
use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

/// Modifier flags collected before a member's main keyword.
#[derive(Default, Clone, Copy)]
pub(crate) struct Mods {
    pub end: bool,
    pub ref_: bool,
    pub variant: bool,
    pub meta: bool,
    pub any: bool,
    /// A visibility keyword (`public`, `private`, `protected`) was seen.
    pub vis: bool,
    /// `individual` prefix.
    pub individual: bool,
}

impl Parser<'_> {
    /// `;` or `{ members }` (also `parallel { ... }`).
    pub(crate) fn body(&mut self, calc: bool) {
        let owner = self.nodes[self.top() as usize].kind;
        self.start(Body);
        match self.kind() {
            Semi => self.bump(),
            ParallelKw | Lbrace => {
                self.eat(ParallelKw);
                if self.expect(Lbrace, "`{`") {
                    let saved = std::mem::replace(&mut self.ctx, Ctx::of(owner));
                    self.body_items(calc);
                    self.ctx = saved;
                    self.expect(Rbrace, "`}`");
                }
            }
            _ => self.error("expected `;` or `{`"),
        }
        self.finish();
    }

    pub(crate) fn body_items(&mut self, calc: bool) {
        loop {
            if matches!(self.kind(), Rbrace | Eof) && self.pending_comment().is_none() {
                break;
            }
            if !self.member(calc) {
                if matches!(self.kind(), Rbrace | Eof) {
                    break;
                }
                self.recover("unexpected token");
            }
        }
    }

    pub(crate) fn prefix_metadata(&mut self) {
        self.start(PrefixMetadataMember);
        self.bump();
        if self.at_qname() {
            self.chain(OwnedFeatureTyping);
        } else {
            self.error("expected metadata type after `#`");
        }
        self.finish();
    }

    /// Parse one body element. Returns false (consuming nothing) at `}` or end of input.
    pub(crate) fn member(&mut self, calc: bool) -> bool {
        if self.depth >= MAX_DEPTH {
            self.recover("nesting too deep");
            return true;
        }
        self.depth += 1;
        let cp = self.nodes[self.top() as usize].children.len();
        let ok = self.member_inner(calc);
        self.depth -= 1;
        if ok && self.strict {
            self.check_allowed(cp);
        }
        ok
    }

    /// Wrap the element just parsed in an `ErrorNode` when its body context forbids it.
    fn check_allowed(&mut self, cp: usize) {
        let t = self.top() as usize;
        let Some(&Child::Node(id)) = self.nodes[t].children.last() else {
            return;
        };
        if self.nodes[t].children.len() <= cp {
            return;
        }
        let kind = self.nodes[id as usize].kind;
        if !self.ctx.allows(kind) || !self.follows_allowed(t, cp, kind) {
            self.error(&format!("{kind:?} is not allowed in {:?}", self.ctx));
            self.start_at(cp, ErrorNode);
            self.finish();
        }
    }

    /// Whether a trailing target succession or transition (`then x;`, `if g then x;`, `accept t then x;`)
    /// may follow the member before it: only an initial node, a behavior usage or action node (action
    /// bodies), a behavior usage or an `entry` (state bodies) or another trailing statement can precede it.
    fn follows_allowed(&self, t: usize, cp: usize, kind: SyntaxKind) -> bool {
        let trailing = |k: SyntaxKind| {
            matches!(
                k,
                TargetSuccession
                    | GuardedTargetSuccession
                    | DefaultTargetSuccession
                    | TargetTransitionUsage
            )
        };
        if !trailing(kind) || !matches!(self.ctx, Ctx::Action | Ctx::Calc | Ctx::Case | Ctx::State)
        {
            return true;
        }
        let children = &self.nodes[t].children;
        let last = children.len().saturating_sub(1);
        let mut head = None;
        let mut i = last.min(children.len());
        while i > 0 {
            i -= 1;
            if let Child::Node(id) = children[i] {
                let k = self.nodes[id as usize].kind;
                if k == SourceSuccessionMember || (i >= cp && i < last) {
                    continue;
                }
                if trailing(k) {
                    continue;
                }
                head = Some(k);
                break;
            }
        }
        let Some(head) = head else {
            return false;
        };
        let behavior = matches!(
            head,
            ActionUsage
                | CalculationUsage
                | StateUsage
                | ConstraintUsage
                | RequirementUsage
                | ConcernUsage
                | CaseUsage
                | AnalysisCaseUsage
                | VerificationCaseUsage
                | UseCaseUsage
                | ViewpointUsage
                | PerformActionUsage
                | ExhibitStateUsage
                | IncludeUseCaseUsage
                | AssertConstraintUsage
                | SatisfyRequirementUsage
                | ErrorNode
        );
        if self.ctx == Ctx::State {
            return match head {
                EntryAction => !matches!(kind, TargetTransitionUsage | DefaultTargetSuccession),
                _ => behavior && kind != DefaultTargetSuccession,
            };
        }
        behavior
            || matches!(
                head,
                InitialNode
                    | MergeNode
                    | DecisionNode
                    | JoinNode
                    | ForkNode
                    | AcceptNode
                    | SendNode
                    | AssignmentNode
                    | TerminateNode
                    | IfNode
                    | WhileLoopNode
                    | ForLoopNode
            )
    }

    fn member_inner(&mut self, calc: bool) -> bool {
        if self.pending_comment().is_some() {
            self.comment_element();
            return true;
        }
        if matches!(self.kind(), Rbrace | Eof) {
            return false;
        }
        let cp = self.checkpoint();
        let begin = self.spos;
        if self.at(ThenKw) {
            if is_member_start(self.nth(1)) {
                if self.strict && matches!(self.ctx, Ctx::Package | Ctx::Enum) {
                    self.error("a source succession is not allowed in a package");
                }
                self.start(SourceSuccessionMember);
                self.bump();
                self.finish();
            } else {
                self.target_succession(cp);
                return true;
            }
        }
        let mut m = Mods::default();
        let mut seen: Vec<SyntaxKind> = Vec::new();
        let mut end_decl = false;
        loop {
            let k = self.kind();
            if k == Hash {
                self.prefix_metadata();
                m.meta = true;
                m.any = true;
            } else if m.end && !end_decl && (self.at_name() || k == Lbrack) && self.end_cross_decl()
            {
                end_decl = true;
            } else if k == MemberKw && is_member_start(self.nth(1)) {
                self.bump();
                m.any = true;
            } else if k == VarKw && !self.at_name_after_var() {
                break;
            } else if is_modifier(k) {
                if self.strict {
                    // Grammar: the visibility indicator comes first; no prefix keyword repeats.
                    if matches!(k, PublicKw | PrivateKw | ProtectedKw) && m.any {
                        self.error("visibility must come first");
                    } else if seen.contains(&k) {
                        self.error("repeated modifier");
                    }
                    seen.push(k);
                }
                match k {
                    EndKw => m.end = true,
                    RefKw => m.ref_ = true,
                    VariantKw => m.variant = true,
                    PublicKw | PrivateKw | ProtectedKw => m.vis = true,
                    IndividualKw => m.individual = true,
                    _ => {}
                }
                m.any = true;
                self.bump();
            } else {
                break;
            }
        }
        let k = self.kind();
        // A result expression: only the last item of a function-like body.
        if calc
            && !m.any
            && self.at_expr_start()
            && (!is_member_start(k) || matches!(k, IfKw | NotKw | AtSign))
        {
            let snap = self.snapshot();
            let before = self.error_count();
            self.start(ResultExpressionMember);
            self.expression();
            self.finish();
            if self.at(Rbrace) && self.error_count() == before {
                return true;
            }
            self.restore(snap);
        }
        if self.dispatch(cp, m) {
            return true;
        }
        // Nothing recognised after the modifiers: a reference usage without keyword.
        if m.any || self.spos > begin || self.at_identification() || self.at_spec_start() {
            self.default_usage(cp, m, calc);
            return true;
        }
        if matches!(self.kind(), Eq | ColonEq | DefaultKw | Semi) {
            self.default_usage(cp, m, calc);
            return true;
        }
        false
    }

    fn default_usage(&mut self, cp: usize, m: Mods, calc: bool) {
        let kind = if m.end {
            EndFeatureUsage
        } else if m.variant {
            VariantReference
        } else if m.meta {
            ExtendedUsage
        } else if m.ref_ {
            ReferenceUsage
        } else if self.ctx == Ctx::Enum {
            EnumerationUsage
        } else {
            DefaultReferenceUsage
        };
        self.start_at(cp, kind);
        if kind == VariantReference && self.at_qname() {
            // `variant q { .. }`: the grammar's variantReference starts with a reference subsetting.
            self.chain(OwnedReferenceSubsetting);
            self.spec_loop(false);
        } else {
            self.declaration(UsageDeclaration, false);
        }
        self.value_part();
        self.body(calc);
        self.finish();
    }

    /// Dispatch on the main keyword. Returns false when the keyword starts no element.
    fn dispatch(&mut self, cp: usize, m: Mods) -> bool {
        let k = self.kind();
        match k {
            ImportKw => {
                if self.strict && !m.vis {
                    // The grammar requires a visibility indicator before `import` (SysML).
                    self.error("`import` needs `public`, `private` or `protected`");
                }
                self.import(cp)
            }
            AliasKw => self.alias(cp),
            FilterKw => {
                self.start_at(cp, ElementFilterMember);
                self.bump();
                self.expression();
                self.expect(Semi, "`;`");
                self.finish();
            }
            ExposeKw => self.expose(cp),
            DependencyKw => self.dependency(cp),
            CommentKw | DocKw | RepKw | LanguageKw => self.annotation(cp),
            LocaleKw if self.nth(1) == String => self.annotation(cp),
            AtSign => self.metadata_feature(cp),
            MetadataKw if self.nth(1) != DefKw => self.metadata_feature(cp),
            MetadataKw => self.def_or_usage(cp, MetadataDefinition, MetadataDefinition, false),
            PackageKw => self.package(cp, Package),
            LibraryKw => {
                self.bump();
                while self.at(Hash) {
                    self.prefix_metadata();
                }
                if self.at(PackageKw) {
                    self.package(cp, LibraryPackage);
                } else {
                    self.error("expected `package` after `library`");
                    self.start_at(cp, LibraryPackage);
                    self.finish();
                }
            }
            NamespaceKw => {
                self.bump();
                self.start_at(cp, Namespace);
                self.identification();
                self.body(false);
                self.finish();
            }
            // ---- KerML -------------------------------------------------------------
            TypeKw => self.kerml(cp, Type, TypeDeclaration, true, false),
            ClassifierKw => self.kerml(cp, Classifier, ClassifierDeclaration, true, false),
            DatatypeKw => self.kerml(cp, DataType, ClassifierDeclaration, true, false),
            ClassKw => self.kerml(cp, Class, ClassifierDeclaration, true, false),
            StructKw => self.kerml(cp, Structure, ClassifierDeclaration, true, false),
            MetaclassKw => self.kerml(cp, Metaclass, ClassifierDeclaration, true, false),
            BehaviorKw => self.kerml(cp, Behavior, ClassifierDeclaration, true, false),
            InteractionKw => self.kerml(cp, Interaction, ClassifierDeclaration, true, false),
            FunctionKw => self.kerml(cp, Function, ClassifierDeclaration, true, true),
            PredicateKw => self.kerml(cp, Predicate, ClassifierDeclaration, true, true),
            AssocKw => {
                if self.nth(1) == StructKw {
                    self.bump();
                    self.kerml(cp, AssociationStructure, ClassifierDeclaration, true, false);
                } else {
                    self.kerml(cp, Association, ClassifierDeclaration, true, false);
                }
            }
            MultiplicityKw => self.kerml(cp, MultiplicityRange, FeatureDeclaration, false, false),
            FeatureKw => self.kerml(cp, Feature, FeatureDeclaration, false, false),
            StepKw => self.kerml(cp, Step, FeatureDeclaration, false, false),
            ExprKw => self.kerml(cp, Expression, FeatureDeclaration, false, true),
            BoolKw => self.kerml(cp, BooleanExpression, FeatureDeclaration, false, true),
            InvKw => {
                self.bump();
                if matches!(self.kind(), TrueKw | FalseKw) {
                    self.bump();
                }
                self.start_at(cp, Invariant);
                self.declaration(FeatureDeclaration, false);
                self.value_part();
                self.body(true);
                self.finish();
            }
            ConnectorKw => {
                self.bump();
                self.start_at(cp, Connector);
                self.connector_rest();
                self.finish();
            }
            BindingKw => self.binding(cp),
            BindKw => {
                self.bump();
                self.start_at(cp, BindingConnectorAsUsage);
                self.binding_tail();
                self.finish();
            }
            SuccessionKw => {
                self.bump();
                if self.at(FlowKw) {
                    self.bump();
                    let kind = if self.strict {
                        SuccessionFlowUsage
                    } else {
                        SuccessionFlow
                    };
                    self.start_at(cp, kind);
                    self.flow_head();
                } else {
                    let kind = if self.strict {
                        SuccessionAsUsage
                    } else {
                        Succession
                    };
                    self.start_at(cp, kind);
                    self.succession_head();
                }
                self.body(false);
                self.finish();
            }
            FlowKw => {
                self.bump();
                if self.at(DefKw) {
                    self.def_tail(cp, FlowDefinition, false);
                } else {
                    self.start_at(cp, FlowUsage);
                    self.flow_head();
                    self.body(false);
                    self.finish();
                }
            }
            SpecializationKw | SubtypeKw => self.relationship(cp, Specialization, SubtypeKw),
            SubclassifierKw => self.relationship(cp, Subclassification, SubclassifierKw),
            SubsetKw => self.relationship(cp, Subsetting, SubsetKw),
            RedefinitionKw => self.relationship(cp, Redefinition, RedefinitionKw),
            TypingKw => self.relationship(cp, FeatureTyping, TypingKw),
            ConjugationKw | ConjugateKw => self.relationship(cp, Conjugation, ConjugateKw),
            DisjoiningKw | DisjointKw => self.relationship(cp, Disjoining, DisjointKw),
            InvertingKw | InverseKw => self.relationship(cp, FeatureInverting, InverseKw),
            FeaturingKw => self.relationship(cp, TypeFeaturing, FeaturingKw),
            // ---- SysML definitions and usages -------------------------------------------
            AttributeKw => self.def_or_usage(cp, AttributeDefinition, AttributeUsage, false),
            EnumKw => self.def_or_usage(cp, EnumerationDefinition, EnumerationUsage, false),
            OccurrenceKw => self.def_or_usage(cp, OccurrenceDefinition, OccurrenceUsage, false),
            ItemKw => self.def_or_usage(cp, ItemDefinition, ItemUsage, false),
            PartKw => self.def_or_usage(cp, PartDefinition, PartUsage, false),
            PortKw => self.def_or_usage(cp, PortDefinition, PortUsage, false),
            ViewKw => self.def_or_usage(cp, ViewDefinition, ViewUsage, false),
            ViewpointKw => self.def_or_usage(cp, ViewpointDefinition, ViewpointUsage, false),
            RenderingKw => self.def_or_usage(cp, RenderingDefinition, RenderingUsage, false),
            StateKw => self.def_or_usage(cp, StateDefinition, StateUsage, false),
            ConcernKw => self.def_or_usage(cp, ConcernDefinition, ConcernUsage, false),
            RequirementKw => self.def_or_usage(cp, RequirementDefinition, RequirementUsage, false),
            CalcKw => self.def_or_usage(cp, CalculationDefinition, CalculationUsage, true),
            ConstraintKw => self.def_or_usage(cp, ConstraintDefinition, ConstraintUsage, true),
            CaseKw => self.def_or_usage(cp, CaseDefinition, CaseUsage, true),
            AnalysisKw => self.def_or_usage(cp, AnalysisCaseDefinition, AnalysisCaseUsage, true),
            VerificationKw => {
                self.def_or_usage(cp, VerificationCaseDefinition, VerificationCaseUsage, true)
            }
            UseKw if self.nth(1) == CaseKw => {
                self.bump();
                self.def_or_usage(cp, UseCaseDefinition, UseCaseUsage, true);
            }
            DefKw => {
                // `#meta def X` / `abstract def X`
                if self.strict && !m.meta && !m.individual {
                    self.error("`def` needs a keyword or a `#metadata` prefix");
                }
                let kind = if m.individual {
                    IndividualDefinition
                } else {
                    ExtendedDefinition
                };
                self.def_tail(cp, kind, false);
            }
            ConnectionKw => self.connection(cp),
            ConnectKw => {
                self.start_at(cp, ConnectionUsage);
                self.bump();
                self.connector_part();
                self.body(false);
                self.finish();
            }
            InterfaceKw => self.interface(cp),
            AllocationKw | AllocateKw => self.allocation(cp),
            _ => return self.dispatch_behavior(cp, m),
        }
        true
    }

    /// After the keyword: `def` tail or a usage tail.
    pub(crate) fn def_or_usage(
        &mut self,
        cp: usize,
        def_kind: SyntaxKind,
        usage_kind: SyntaxKind,
        calc: bool,
    ) {
        self.bump();
        if self.at(DefKw) {
            self.def_tail(cp, def_kind, calc);
        } else {
            self.start_at(cp, usage_kind);
            self.declaration(UsageDeclaration, false);
            self.value_part();
            self.body(calc);
            self.finish();
        }
    }

    /// At `def`: definition declaration and body.
    pub(crate) fn def_tail(&mut self, cp: usize, kind: SyntaxKind, calc: bool) {
        self.expect(DefKw, "`def`");
        self.start_at(cp, kind);
        self.declaration(DefinitionDeclaration, true);
        self.value_part();
        self.body(calc);
        self.finish();
    }

    /// KerML type/feature: keyword, declaration, value and body.
    fn kerml(&mut self, cp: usize, kind: SyntaxKind, decl: SyntaxKind, def_mode: bool, calc: bool) {
        self.bump();
        self.start_at(cp, kind);
        self.declaration(decl, def_mode);
        self.value_part();
        self.body(calc);
        self.finish();
    }

    fn package(&mut self, cp: usize, kind: SyntaxKind) {
        self.bump();
        self.start_at(cp, kind);
        self.identification();
        self.body(false);
        self.finish();
    }

    /// `import all? qualifiedName (:: * | :: **)? [filter]* body`
    fn import(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, Import);
        self.eat(AllKw);
        self.import_target();
        self.body(false);
        self.finish();
    }

    /// Target of an import or expose: membership/namespace import plus filters.
    fn import_target(&mut self) {
        let icp = self.checkpoint();
        if self.at_qname() {
            self.qualified_name();
        } else {
            self.error("expected qualified name");
        }
        let mut namespace = false;
        while self.at(ColonColon) && matches!(self.nth(1), Star | StarStar) {
            if self.nth(1) == Star {
                namespace = true;
            }
            self.bump();
            self.bump();
        }
        self.start_at(
            icp,
            if namespace {
                NamespaceImport
            } else {
                MembershipImport
            },
        );
        self.finish();
        while self.at(Lbrack) {
            self.start(FilterPackageMember);
            self.bump();
            self.expression();
            self.expect(Rbrack, "`]`");
            self.finish();
        }
    }

    fn expose(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, Expose);
        self.import_target();
        self.body(false);
        self.finish();
    }

    /// `alias <short>? name? for qualifiedName body`
    fn alias(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, Alias);
        self.identification();
        self.expect(ForKw, "`for`");
        if self.at_qname() {
            self.qualified_name();
        } else {
            self.error("expected qualified name");
        }
        self.body(false);
        self.finish();
    }

    fn dependency(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, Dependency);
        if self.at(Lt) || (self.at_name() && self.nth(1) == FromKw) {
            self.identification();
        }
        self.eat(FromKw);
        self.chain_list(QualifiedName);
        self.expect(ToKw, "`to`");
        self.chain_list(QualifiedName);
        self.body(false);
        self.finish();
    }

    /// `comment`, `doc`, `rep`/`language`
    fn annotation(&mut self, cp: usize) {
        match self.kind() {
            LocaleKw => {
                self.start_at(cp, Comment);
                self.locale();
            }
            CommentKw => {
                self.bump();
                self.start_at(cp, Comment);
                self.identification_before_comment();
                if self.eat(AboutKw) {
                    self.chain_list(QualifiedName);
                }
                self.locale();
                self.comment_body();
            }
            DocKw => {
                self.bump();
                self.start_at(cp, Documentation);
                self.identification_before_comment();
                self.locale();
                self.comment_body();
            }
            _ => {
                if self.eat(RepKw) {
                    self.start_at(cp, TextualRepresentation);
                    self.identification_before_comment();
                } else {
                    self.start_at(cp, TextualRepresentation);
                }
                self.expect(LanguageKw, "`language`");
                if !self.eat(String) {
                    self.error("expected language name");
                }
                self.comment_body();
            }
        }
        self.finish();
    }

    fn locale(&mut self) {
        if self.eat(LocaleKw) && !self.eat(String) {
            self.error("expected locale string");
        }
    }

    /// `@Type about ... { ... }` / `metadata Type ...`
    fn metadata_feature(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, MetadataFeature);
        let named = self.at(Lt)
            || self.at(Colon)
            || (self.at_name() && (self.nth(1) == Colon || self.nth(1) == TypedKw));
        if named {
            self.identification();
            if self.at(Colon) || (self.at(TypedKw) && self.nth(1) == ByKw) {
                let n = if self.at(Colon) { 1 } else { 2 };
                for _ in 0..n {
                    self.bump();
                }
            }
        }
        if self.at_qname() {
            self.chain(OwnedFeatureTyping);
        } else {
            self.error("expected metadata type");
        }
        if self.eat(AboutKw) {
            self.chain_list(QualifiedName);
        }
        self.body(false);
        self.finish();
    }

    // ---- relationships written as statements -------------------------------------------

    /// `specialization id? subtype a :> b;` and friends.
    fn relationship(&mut self, cp: usize, kind: SyntaxKind, main: SyntaxKind) {
        if self.kind() != main {
            // Prefix keyword (`specialization`, `conjugation`, ...) with optional identification.
            self.bump();
            self.start_at(cp, kind);
            self.identification();
            if self.at(main)
                || (main == SubtypeKw
                    && matches!(
                        self.kind(),
                        SubclassifierKw | SubsetKw | RedefinitionKw | TypingKw
                    ))
                || (main == ConjugateKw && self.at(ConjugateKw))
            {
                self.bump();
            } else {
                self.error("expected relationship keyword");
            }
        } else {
            self.bump();
            self.start_at(cp, kind);
            if main == FeaturingKw && (self.at(Lt) || (self.at_name() && self.nth(1) == OfKw)) {
                self.identification();
                self.expect(OfKw, "`of`");
            }
        }
        if self.at_qname() {
            self.chain(FeatureChain);
        } else {
            self.error("expected name");
        }
        // The operator between the two sides.
        match self.kind() {
            ColonGt | ColonGtGt | SpecializesKw | SubsetsKw | RedefinesKw | Tilde
            | ConjugatesKw | Colon | FromKw | OfKw | ByKw => self.bump(),
            TypedKw if self.nth(1) == ByKw => {
                self.bump();
                self.bump();
            }
            _ => self.error("expected relationship operator"),
        }
        if self.at_qname() {
            self.chain(FeatureChain);
        } else {
            self.error("expected name");
        }
        self.body(false);
        self.finish();
    }

    // ---- connectors ---------------------------------------------------------------------

    /// After `connector`: `all? binary | nary | declaration value? (from binary | nary)?`.
    fn connector_rest(&mut self) {
        self.eat(AllKw);
        if self.binary_ahead() {
            self.binary_connector_part();
        } else if self.at(Lparen) {
            self.nary_connector_part();
        } else {
            self.declaration(FeatureDeclaration, false);
            self.value_part();
            if self.eat(FromKw) {
                self.binary_connector_part();
            } else if self.at(Lparen) {
                self.nary_connector_part();
            }
        }
        self.body(false);
    }

    /// `binding` keyword, then KerML (`of a = b`) or SysML (`bind a = b`) forms.
    fn binding(&mut self, cp: usize) {
        self.bump();
        let eq_ahead = self.end_ahead().is_some_and(|e| self.nth(e) == Eq);
        if !eq_ahead && !self.at(BindKw) && !self.at(OfKw) {
            self.declaration(UsageDeclaration, false);
        }
        if self.at(BindKw) {
            self.bump();
            self.start_at(cp, BindingConnectorAsUsage);
        } else {
            self.start_at(cp, BindingConnector);
        }
        self.binding_tail();
        self.finish();
    }

    fn binding_tail(&mut self) {
        self.eat(AllKw);
        self.eat(OfKw);
        if self.end_ahead().is_some() {
            self.connector_end();
            self.expect(Eq, "`=`");
            self.connector_end();
        }
        self.body(false);
    }

    fn succession_head(&mut self) {
        self.eat(AllKw);
        if self.eat(FirstKw) {
            self.connector_end();
            if self.at(IfKw) {
                self.start(GuardExpression);
                self.bump();
                self.expression();
                self.finish();
            }
            self.expect(ThenKw, "`then`");
            self.connector_end();
            return;
        }
        if self.end_ahead().is_some_and(|e| self.nth(e) == ThenKw) {
            self.connector_end();
            self.bump();
            self.connector_end();
            return;
        }
        self.declaration(UsageDeclaration, false);
        if self.eat(FirstKw) {
            self.connector_end();
            if self.at(IfKw) {
                self.start(GuardExpression);
                self.bump();
                self.expression();
                self.finish();
            }
            self.expect(ThenKw, "`then`");
            self.connector_end();
        }
    }

    fn connection(&mut self, cp: usize) {
        self.bump();
        if self.at(DefKw) {
            self.def_tail(cp, ConnectionDefinition, false);
            return;
        }
        self.start_at(cp, ConnectionUsage);
        self.declaration(UsageDeclaration, false);
        self.value_part();
        if self.eat(ConnectKw) {
            self.connector_part();
        }
        self.body(false);
        self.finish();
    }

    fn interface(&mut self, cp: usize) {
        self.bump();
        if self.at(DefKw) {
            self.def_tail(cp, InterfaceDefinition, false);
            return;
        }
        self.start_at(cp, InterfaceUsage);
        if self.binary_ahead() || self.at(Lparen) {
            self.connector_part();
        } else {
            self.declaration(UsageDeclaration, false);
            self.value_part();
            if self.eat(ConnectKw) {
                self.connector_part();
            }
        }
        self.body(false);
        self.finish();
    }

    fn allocation(&mut self, cp: usize) {
        let is_allocate = self.at(AllocateKw);
        self.bump();
        if !is_allocate && self.at(DefKw) {
            self.def_tail(cp, AllocationDefinition, false);
            return;
        }
        self.start_at(cp, AllocationUsage);
        if is_allocate {
            self.connector_part();
        } else {
            self.declaration(UsageDeclaration, false);
            if self.eat(AllocateKw) {
                self.connector_part();
            }
        }
        self.body(false);
        self.finish();
    }
}

impl Parser<'_> {
    /// `end` cross-feature prefix: a declaration (name, multiplicity, specializations) that is
    /// followed by the feature's own keyword, e.g. `end x_cross [1..1] feature x : X;`.
    /// `var` is a modifier unless the next token cannot continue a declaration (`ref var[0..1]`).
    fn at_name_after_var(&self) -> bool {
        !matches!(
            self.nth(1),
            Lbrack | Colon | ColonGt | ColonGtGt | Semi | Lbrace | Eq | ColonEq
        )
    }

    fn end_cross_decl(&mut self) -> bool {
        let snap = self.snapshot();
        self.declaration(UsageDeclaration, false);
        let k = self.kind();
        if is_member_start(k) && !self.at_name() || matches!(k, FeatureKw | StepKw) {
            return true;
        }
        self.restore(snap);
        false
    }
}

/// Maximum member/expression nesting before the parser gives up on a subtree.
pub(crate) const MAX_DEPTH: usize = 256;

/// The kind of body whose members are being parsed; decides which members the grammar allows.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Ctx {
    /// Package, namespace or file level.
    Package,
    /// Definition or usage body (`definitionBodyItem`, interface bodies).
    Plain,
    Action,
    State,
    Requirement,
    /// Calculation or constraint body (action items plus a result expression).
    Calc,
    /// Case bodies: calc items plus subject, actor and objective.
    Case,
    View,
    Enum,
    /// KerML types and features, metadata bodies: no member checks.
    Free,
}

impl Ctx {
    pub(crate) fn of(owner: SyntaxKind) -> Ctx {
        match owner {
            Package | LibraryPackage | Namespace | Root => Ctx::Package,
            ActionDefinition
            | ActionUsage
            | PerformActionUsage
            | IfNode
            | WhileLoopNode
            | ForLoopNode
            | SendNode
            | AcceptNode
            | AssignmentNode
            | TerminateNode
            | MergeNode
            | DecisionNode
            | JoinNode
            | ForkNode
            | EntryAction
            | DoAction
            | ExitAction
            | EffectBehavior
            | TransitionUsage
            | TargetTransitionUsage
            | GuardedTargetSuccession
            | TargetSuccession
            | DefaultTargetSuccession
            | InitialNode => Ctx::Action,
            StateDefinition | StateUsage | ExhibitStateUsage => Ctx::State,
            RequirementDefinition
            | RequirementUsage
            | ConcernDefinition
            | ConcernUsage
            | ViewpointDefinition
            | ViewpointUsage
            | SatisfyRequirementUsage
            | RequirementVerificationUsage
            | FramedConcernUsage
            | ObjectiveRequirementUsage => Ctx::Requirement,
            CalculationDefinition
            | CalculationUsage
            | ConstraintDefinition
            | ConstraintUsage
            | AssertConstraintUsage
            | RequirementConstraintUsage
            | BodyExpression => Ctx::Calc,
            CaseDefinition
            | CaseUsage
            | AnalysisCaseDefinition
            | AnalysisCaseUsage
            | VerificationCaseDefinition
            | VerificationCaseUsage
            | UseCaseDefinition
            | UseCaseUsage
            | IncludeUseCaseUsage => Ctx::Case,
            ViewDefinition | ViewUsage => Ctx::View,
            EnumerationDefinition => Ctx::Enum,
            AttributeDefinition
            | AttributeUsage
            | EnumerationUsage
            | OccurrenceDefinition
            | OccurrenceUsage
            | ItemDefinition
            | ItemUsage
            | PartDefinition
            | PartUsage
            | PortDefinition
            | PortUsage
            | ConnectionDefinition
            | ConnectionUsage
            | InterfaceDefinition
            | InterfaceUsage
            | AllocationDefinition
            | AllocationUsage
            | FlowDefinition
            | FlowUsage
            | SuccessionFlowUsage
            | Message
            | RenderingDefinition
            | RenderingUsage
            | ViewRenderingUsage
            | ReferenceUsage
            | DefaultReferenceUsage
            | EndFeatureUsage
            | ExtendedDefinition
            | ExtendedUsage
            | EventOccurrenceUsage
            | IndividualDefinition
            | IndividualUsage
            | PortionUsage
            | VariantUsage
            | SubjectUsage
            | ActorUsage
            | StakeholderUsage
            | MetadataDefinition
            | BindingConnectorAsUsage
            | SuccessionAsUsage
            | GuardedSuccession => Ctx::Plain,
            _ => Ctx::Free,
        }
    }

    /// Whether a member of this node kind may appear in a body of this context.
    pub(crate) fn allows(self, kind: SyntaxKind) -> bool {
        use Ctx::*;
        match kind {
            EntryAction | DoAction | ExitAction | TransitionUsage | TargetTransitionUsage => {
                matches!(self, State | Free)
            }
            InitialNode | GuardedSuccession | MergeNode | DecisionNode | JoinNode | ForkNode
            | AcceptNode | SendNode | AssignmentNode | TerminateNode | IfNode | WhileLoopNode
            | ForLoopNode => matches!(self, Action | Calc | Case | Free),
            TargetSuccession | GuardedTargetSuccession | DefaultTargetSuccession => {
                matches!(self, Action | State | Calc | Case | Free)
            }
            SubjectUsage | ActorUsage => matches!(self, Requirement | Case | Free),
            StakeholderUsage => matches!(self, Requirement | Free),
            ObjectiveRequirementUsage => matches!(self, Case | Free),
            RequirementConstraintUsage | FramedConcernUsage | RequirementVerificationUsage => {
                matches!(self, Requirement | Free)
            }
            ViewRenderingUsage | Expose => matches!(self, View | Free),
            ElementFilterMember => matches!(self, Package | View | Free),
            Type | Classifier | DataType | Class | Structure | Metaclass | Association
            | AssociationStructure | Interaction | Behavior | Function | Predicate
            | MultiplicityRange | Feature | Step | Expression | BooleanExpression | Invariant
            | Connector | BindingConnector | Succession | Flow | SuccessionFlow
            | Specialization | Conjugation | Subclassification | Disjoining | FeatureInverting
            | FeatureTyping | Subsetting | Redefinition | TypeFeaturing => matches!(self, Free),
            Comment | Documentation | TextualRepresentation | MetadataFeature | ErrorNode => true,
            EnumerationUsage => true,
            _ => self != Enum,
        }
    }
}
