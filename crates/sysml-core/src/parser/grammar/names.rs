//! Names, qualified names, feature chains and identification.

use super::is_name_kind;
use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

impl Parser<'_> {
    pub(crate) fn at_name(&self) -> bool {
        is_name_kind(self.kind())
    }

    pub(crate) fn name_at(&self, n: usize) -> bool {
        is_name_kind(self.nth(n))
    }

    /// True at the start of a qualified name (`$::` prefix or a name).
    pub(crate) fn at_qname(&self) -> bool {
        self.at_name() || (self.at(Dollar) && self.nth(1) == ColonColon)
    }

    /// Token offset just past the qualified name that starts at lookahead `n` (or `n` if none).
    pub(crate) fn qname_end(&self, n: usize) -> usize {
        let mut i = n;
        if self.nth(i) == Dollar && self.nth(i + 1) == ColonColon {
            i += 2;
        }
        if !self.name_at(i) {
            return n;
        }
        i += 1;
        while self.nth(i) == ColonColon && self.name_at(i + 1) {
            i += 2;
        }
        i
    }

    /// Token offset just past a feature chain (`a::b.c.d`) starting at lookahead `n`.
    pub(crate) fn chain_end(&self, n: usize) -> usize {
        let mut i = self.qname_end(n);
        if i == n {
            return n;
        }
        while self.nth(i) == Dot && self.name_at(i + 1) {
            i = self.qname_end(i + 1);
        }
        i
    }

    pub(crate) fn name(&mut self) {
        if self.at_name() {
            self.start(Name);
            self.bump();
            self.finish();
        } else {
            self.error("expected name");
        }
    }

    pub(crate) fn qualified_name(&mut self) {
        if !self.at_qname() {
            self.error("expected qualified name");
            return;
        }
        self.start(QualifiedName);
        if self.at(Dollar) {
            self.bump();
            self.bump();
        }
        self.name();
        while self.at(ColonColon) && self.name_at(1) {
            self.bump();
            self.name();
        }
        self.finish();
    }

    /// `qualifiedName ( . qualifiedName )*` wrapped in a node of `kind`.
    pub(crate) fn chain(&mut self, kind: SyntaxKind) {
        self.start(kind);
        self.qualified_name();
        while self.at(Dot) && self.name_at(1) {
            self.bump();
            self.qualified_name();
        }
        self.finish();
    }

    pub(crate) fn at_identification(&self) -> bool {
        self.at(Lt) || self.at_name()
    }

    /// `< shortName > name | < shortName > | name`
    pub(crate) fn identification(&mut self) {
        if self.at(Lt) {
            self.start(Identification);
            self.bump();
            self.name();
            self.expect(Gt, "`>`");
            if self.at_name() {
                self.name();
            }
            self.finish();
        } else if self.at_name() {
            self.start(Identification);
            self.name();
            self.finish();
        }
    }

    /// Identification of `comment`/`doc`/`rep`: a name that comes before the comment text.
    pub(crate) fn identification_before_comment(&mut self) {
        if self.pending_comment().is_none() && !(self.at(LocaleKw) && self.nth(1) == String) {
            self.identification();
        }
    }

    /// `, item` repeated while another qualified name follows the comma.
    pub(crate) fn chain_list(&mut self, kind: SyntaxKind) {
        self.chain(kind);
        while self.at(Comma) && (self.name_at(1) || self.nth(1) == Dollar) {
            self.bump();
            self.chain(kind);
        }
    }
}
