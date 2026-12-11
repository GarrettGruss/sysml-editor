//! Declarations: identification plus specialization parts, multiplicities, feature values,
//! connector and flow ends.

use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

impl Parser<'_> {
    /// True when the current token starts a specialization/multiplicity part.
    pub(crate) fn at_spec_start(&self) -> bool {
        match self.kind() {
            Colon | ColonGt | ColonGtGt | ColonColonGt | FatArrow | Lbrack | OrderedKw
            | NonuniqueKw | Tilde | SubsetsKw | SpecializesKw | RedefinesKw | ReferencesKw
            | CrossesKw | ConjugatesKw | UnionsKw | IntersectsKw | DifferencesKw | ChainsKw => true,
            TypedKw | DefinedKw | FeaturedKw => self.nth(1) == ByKw,
            DisjointKw => self.nth(1) == FromKw,
            InverseKw => self.nth(1) == OfKw,
            _ => false,
        }
    }

    /// `all? identification? (specialization parts)*` wrapped in a node of `kind`
    /// (nothing is created when the declaration is empty).
    pub(crate) fn declaration(&mut self, kind: SyntaxKind, def_mode: bool) {
        if !(self.at(AllKw) || self.at_identification() || self.at_spec_start()) {
            return;
        }
        self.start(kind);
        self.eat(AllKw);
        self.identification();
        self.spec_loop(def_mode);
        self.finish();
    }

    pub(crate) fn spec_loop(&mut self, def_mode: bool) {
        loop {
            match self.kind() {
                Colon => self.rel_part(Typings, OwnedFeatureTyping, 1),
                TypedKw | DefinedKw if self.nth(1) == ByKw => {
                    self.rel_part(Typings, OwnedFeatureTyping, 2)
                }
                ColonGt | SubsetsKw | SpecializesKw => {
                    if def_mode {
                        self.rel_part(SubclassificationPart, OwnedSubclassification, 1)
                    } else {
                        self.rel_part(Subsettings, OwnedSubsetting, 1)
                    }
                }
                ColonColonGt | ReferencesKw => {
                    self.rel_part(ReferenceSubsetting, OwnedReferenceSubsetting, 1)
                }
                FatArrow | CrossesKw => self.rel_part(CrossSubsetting, OwnedCrossSubsetting, 1),
                ColonGtGt | RedefinesKw => self.rel_part(Redefinitions, OwnedRedefinition, 1),
                Tilde | ConjugatesKw => self.rel_part(ConjugationPart, OwnedConjugation, 1),
                DisjointKw if self.nth(1) == FromKw => {
                    self.rel_part(DisjoiningPart, OwnedDisjoining, 2)
                }
                UnionsKw => self.rel_part(UnioningPart, OwnedUnioning, 1),
                IntersectsKw => self.rel_part(IntersectingPart, OwnedIntersecting, 1),
                DifferencesKw => self.rel_part(DifferencingPart, OwnedDifferencing, 1),
                ChainsKw => self.rel_part(ChainingPart, OwnedChaining, 1),
                InverseKw if self.nth(1) == OfKw => {
                    self.rel_part(InvertingPart, OwnedFeatureInverting, 2)
                }
                FeaturedKw if self.nth(1) == ByKw => {
                    self.rel_part(TypeFeaturingPart, OwnedTypeFeaturing, 2)
                }
                Lbrack | OrderedKw | NonuniqueKw => self.multiplicity_part(),
                _ => break,
            }
        }
    }

    fn rel_part(&mut self, part: SyntaxKind, item: SyntaxKind, kws: usize) {
        self.start(part);
        for _ in 0..kws {
            self.bump();
        }
        self.rel_items(item);
        self.finish();
    }

    /// Comma separated chains; `~Name` is allowed for typings.
    pub(crate) fn rel_items(&mut self, item: SyntaxKind) {
        loop {
            if self.at(Tilde) {
                self.start(ConjugatedPortTyping);
                self.bump();
                self.qualified_name();
                self.finish();
            } else if self.at_qname() {
                self.chain(item);
            } else {
                self.error("expected name");
                break;
            }
            if self.at(Comma) && (self.nth(1) == Tilde || self.name_at(1) || self.nth(1) == Dollar)
            {
                self.bump();
            } else {
                break;
            }
        }
    }

    pub(crate) fn multiplicity_part(&mut self) {
        self.start(MultiplicityPart);
        if self.at(Lbrack) {
            self.multiplicity_bounds();
        }
        while matches!(self.kind(), OrderedKw | NonuniqueKw) {
            self.bump();
        }
        self.finish();
    }

    pub(crate) fn multiplicity_bounds(&mut self) {
        self.start(OwnedMultiplicity);
        self.bump();
        self.sequence_list(Rbrack);
        self.expect(Rbrack, "`]`");
        self.finish();
    }

    /// `= expr`, `:= expr`, `default ( = | := )? expr`
    pub(crate) fn value_part(&mut self) {
        if matches!(self.kind(), Eq | ColonEq | DefaultKw) {
            self.start(FeatureValue);
            let was_default = self.at(DefaultKw);
            self.bump();
            if was_default && matches!(self.kind(), Eq | ColonEq) {
                self.bump();
            }
            self.expression();
            self.finish();
        }
    }

    // ---- connector and flow ends --------------------------------------------------------

    /// Offset past a balanced `[ ... ]` at lookahead `n`, or `n` when there is none.
    pub(crate) fn skip_brackets(&self, n: usize) -> usize {
        if self.nth(n) != Lbrack {
            return n;
        }
        let mut depth = 0usize;
        let mut i = n;
        loop {
            match self.nth(i) {
                Lbrack => depth += 1,
                Rbrack => {
                    depth -= 1;
                    if depth == 0 {
                        return i + 1;
                    }
                }
                Eof | Semi | Lbrace | Rbrace => return n,
                _ => {}
            }
            i += 1;
        }
    }

    /// Lookahead: offset after a connector end at the current position, if one starts here.
    pub(crate) fn end_ahead(&self) -> Option<usize> {
        let mut i = self.skip_brackets(0);
        if self.name_at(i) && matches!(self.nth(i + 1), ColonColonGt | ReferencesKw) {
            i += 2;
        }
        let e = self.chain_end(i);
        if e == i {
            return None;
        }
        Some(self.skip_brackets(e))
    }

    pub(crate) fn binary_ahead(&self) -> bool {
        self.end_ahead().is_some_and(|e| self.nth(e) == ToKw)
    }

    /// `[mult]? ( name ::> )? chain [mult]?`
    pub(crate) fn connector_end(&mut self) {
        self.start(ConnectorEnd);
        if self.at(Lbrack) {
            self.multiplicity_bounds();
        }
        if self.at_name() && matches!(self.nth(1), ColonColonGt | ReferencesKw) {
            self.name();
            self.bump();
        }
        if self.at_qname() {
            self.chain(OwnedReferenceSubsetting);
        } else {
            self.error("expected connector end");
        }
        if self.at(Lbrack) {
            self.multiplicity_bounds();
        }
        self.finish();
    }

    pub(crate) fn binary_connector_part(&mut self) {
        self.start(BinaryConnectorPart);
        self.connector_end();
        self.expect(ToKw, "`to`");
        self.connector_end();
        self.finish();
    }

    pub(crate) fn nary_connector_part(&mut self) {
        self.start(NaryConnectorPart);
        self.bump();
        loop {
            self.connector_end();
            if !self.eat(Comma) {
                break;
            }
        }
        self.expect(Rparen, "`)`");
        self.finish();
    }

    pub(crate) fn connector_part(&mut self) {
        if self.at(Lparen) {
            self.nary_connector_part();
        } else {
            self.binary_connector_part();
        }
    }

    pub(crate) fn flow_end(&mut self) {
        if self.at_qname() {
            self.start(FlowEnd);
            self.chain(FeatureChain);
            self.finish();
        } else {
            self.error("expected flow end");
        }
    }

    /// `of payload`
    fn payload(&mut self) {
        self.start(PayloadFeature);
        self.bump();
        let before = self.spos;
        self.payload_body();
        if self.spos == before {
            self.error("expected a payload type");
        }
        self.finish();
    }

    /// The payload feature itself: a typing (with multiplicity) or a declaration.
    pub(crate) fn payload_body(&mut self) {
        let e = self.chain_end(0);
        let typing_only = e > 0
            && (e > 1
                || matches!(
                    self.nth(e),
                    FromKw
                        | ToKw
                        | Semi
                        | Lbrace
                        | Lbrack
                        | Eq
                        | ColonEq
                        | DefaultKw
                        | ViaKw
                        | ThenKw
                        | IfKw
                        | DoKw
                        | AtKw
                        | AfterKw
                        | WhenKw
                ));
        if typing_only {
            self.chain(OwnedFeatureTyping);
            if self.at(Lbrack) {
                self.multiplicity_bounds();
            }
        } else {
            self.declaration(UsageDeclaration, false);
        }
        self.value_part();
    }

    /// Everything after `flow` / `message` up to the body: `all? end to end` or
    /// `declaration value? (of payload)? (from end to end)?`.
    pub(crate) fn flow_head(&mut self) {
        self.eat(AllKw);
        let e = self.chain_end(0);
        if e > 0 && self.nth(e) == ToKw {
            self.flow_end();
            self.bump();
            self.flow_end();
            return;
        }
        self.declaration(UsageDeclaration, false);
        self.value_part();
        if self.at(OfKw) {
            self.payload();
        }
        if self.at(FromKw) {
            self.bump();
            self.flow_end();
            self.expect(ToKw, "`to`");
            self.flow_end();
        }
    }
}
