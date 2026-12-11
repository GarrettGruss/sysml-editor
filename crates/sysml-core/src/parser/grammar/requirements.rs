//! Requirement, case and view members: usages that refer to or declare another usage.

use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

impl Parser<'_> {
    /// `keyword (reference | declaration) value? body`
    pub(crate) fn ref_usage(
        &mut self,
        cp: usize,
        kind: SyntaxKind,
        decl_kw: SyntaxKind,
        calc: bool,
    ) {
        self.bump();
        self.start_at(cp, kind);
        self.ref_or_decl(decl_kw);
        self.body(calc);
        self.finish();
    }

    /// Either a reference to an existing usage (`X::y spec*`) or a keyworded declaration
    /// (`decl_kw name? ...`), followed by an optional value.
    pub(crate) fn ref_or_decl(&mut self, decl_kw: SyntaxKind) {
        let mut prefixed = false;
        while self.at(Hash) {
            self.prefix_metadata();
            prefixed = true;
        }
        if self.at(decl_kw) {
            self.bump();
            if decl_kw == UseKw {
                self.expect(CaseKw, "`case`");
            }
            self.declaration(UsageDeclaration, false);
        } else if self.at_qname() && !(prefixed && decl_kw != ActionKw) {
            // With prefix metadata the grammar only allows the declaration alternative (`require #goal r1;` names a new usage).
            self.chain(OwnedReferenceSubsetting);
            self.spec_loop(false);
        } else {
            self.declaration(UsageDeclaration, false);
        }
        self.value_part();
    }

    /// `satisfy ref-or-requirement (by subject)? body` (after any `assert`/`not`).
    pub(crate) fn satisfy(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, SatisfyRequirementUsage);
        self.ref_or_decl(RequirementKw);
        if self.at(ByKw) {
            self.start(SatisfactionSubject);
            self.bump();
            if self.at_qname() {
                self.chain(FeatureChain);
            } else {
                self.error("expected satisfaction subject");
            }
            self.finish();
        }
        self.body(false);
        self.finish();
    }

    /// `subject`, `actor`, `stakeholder`, `objective`: keyword, metadata, declaration.
    pub(crate) fn simple_usage(&mut self, cp: usize, kind: SyntaxKind) {
        self.bump();
        self.start_at(cp, kind);
        while self.at(Hash) {
            self.prefix_metadata();
        }
        self.declaration(UsageDeclaration, false);
        self.value_part();
        self.body(false);
        self.finish();
    }
}
