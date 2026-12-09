//! Expressions with precedence climbing, following `ownedExpression` / `primaryExpression`.

use super::Ctx;
use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

/// Binding power of the prefix operators (above every binary operator).
const PREFIX_BP: u8 = 14;

struct Infix {
    bp: u8,
    right: bool,
    /// The right operand is a type reference, not an expression.
    typeref: bool,
}

fn infix(k: SyntaxKind) -> Option<Infix> {
    let (bp, right, typeref) = match k {
        QuestionQuestion => (1, false, false),
        ImpliesKw => (2, false, false),
        Pipe | OrKw => (3, false, false),
        XorKw => (4, false, false),
        Amp | AndKw => (5, false, false),
        EqEq | BangEq | EqEqEq | BangEqEq => (6, false, false),
        AsKw => (7, false, true),
        IstypeKw | HastypeKw | AtSign => (8, false, true),
        Lt | Gt | Le | Ge => (9, false, false),
        DotDot => (10, false, false),
        Plus | Minus => (11, false, false),
        Star | Slash | Percent => (12, false, false),
        StarStar | Caret => (13, true, false),
        _ => return None,
    };
    Some(Infix { bp, right, typeref })
}

impl Parser<'_> {
    /// True when the current token can begin an expression.
    pub(crate) fn at_expr_start(&self) -> bool {
        matches!(
            self.kind(),
            Plus | Minus
                | Tilde
                | NotKw
                | AllKw
                | IstypeKw
                | HastypeKw
                | AtSign
                | AsKw
                | IfKw
                | NullKw
                | TrueKw
                | FalseKw
                | String
                | Integer
                | Real
                | Star
                | NewKw
                | Lbrace
                | Lparen
        ) || self.at_qname()
    }

    pub(crate) fn expression(&mut self) {
        self.expr_bp(0);
    }

    fn type_reference(&mut self) {
        self.start(TypeReference);
        self.qualified_name();
        self.finish();
    }

    fn expr_bp(&mut self, min: u8) {
        if self.depth >= super::MAX_DEPTH {
            self.start(ErrorNode);
            self.error("expression nesting too deep");
            if !matches!(self.kind(), Eof | Semi | Rbrace) {
                self.bump();
            }
            self.finish();
            return;
        }
        self.depth += 1;
        self.expr_bp_inner(min);
        self.depth -= 1;
    }

    fn expr_bp_inner(&mut self, min: u8) {
        let cp = self.checkpoint();
        match self.kind() {
            Plus | Minus | Tilde | NotKw => {
                self.start(UnaryExpression);
                self.bump();
                self.expr_bp(PREFIX_BP);
                self.finish();
            }
            AllKw | IstypeKw | HastypeKw | AtSign | AsKw => {
                self.start(ClassificationExpression);
                self.bump();
                self.type_reference();
                self.finish();
            }
            IfKw => {
                self.start(ConditionalExpression);
                self.bump();
                self.expr_bp(0);
                self.expect(Question, "`?`");
                self.expr_bp(0);
                self.expect(ElseKw, "`else`");
                self.expr_bp(0);
                self.finish();
            }
            _ => self.primary(),
        }
        while let Some(op) = infix(self.kind()) {
            if op.bp < min {
                break;
            }
            self.start_at(
                cp,
                if op.typeref {
                    ClassificationExpression
                } else {
                    BinaryExpression
                },
            );
            self.bump();
            if op.typeref {
                self.type_reference();
            } else {
                self.expr_bp(if op.right { op.bp } else { op.bp + 1 });
            }
            self.finish();
        }
    }

    fn primary(&mut self) {
        let cp = self.checkpoint();
        self.base_expression();
        loop {
            match self.kind() {
                Dot if self.nth(1) == Lbrace => {
                    self.start_at(cp, CollectExpression);
                    self.bump();
                    self.body_expression();
                    self.finish();
                }
                Dot if self.nth(1) == MetadataKw => {
                    self.start_at(cp, MetadataAccessExpression);
                    self.bump();
                    self.bump();
                    self.finish();
                }
                Dot if self.name_at(1) || self.nth(1) == Dollar => {
                    self.start_at(cp, FeatureChainExpression);
                    self.bump();
                    self.qualified_name();
                    self.finish();
                    if self.at(Lparen) {
                        self.start_at(cp, InvocationExpression);
                        self.argument_list();
                        self.finish();
                    }
                }
                DotQuestion => {
                    self.start_at(cp, SelectExpression);
                    self.bump();
                    self.body_expression();
                    self.finish();
                }
                Lbrack => {
                    self.start_at(cp, IndexExpression);
                    self.bump();
                    self.sequence_list(Rbrack);
                    self.expect(Rbrack, "`]`");
                    self.finish();
                }
                Hash if self.nth(1) == Lparen => {
                    self.start_at(cp, IndexExpression);
                    self.bump();
                    self.bump();
                    self.sequence_list(Rparen);
                    self.expect(Rparen, "`)`");
                    self.finish();
                }
                Arrow => {
                    self.start_at(cp, ArrowInvocation);
                    self.bump();
                    if self.at_qname() {
                        self.chain(FeatureChain);
                    } else {
                        self.error("expected function name after `->`");
                    }
                    if self.at(Lbrace) {
                        self.body_expression();
                    } else if self.at(Lparen) {
                        self.argument_list();
                    } else if self.at_qname() {
                        self.qualified_name();
                    }
                    self.finish();
                }
                AtAt | MetaKw => {
                    self.start_at(cp, MetadataAccessExpression);
                    self.bump();
                    self.type_reference();
                    self.finish();
                }
                _ => break,
            }
        }
    }

    fn base_expression(&mut self) {
        match self.kind() {
            NullKw => {
                self.start(NullExpression);
                self.bump();
                self.finish();
            }
            TrueKw | FalseKw => self.literal(LiteralBoolean),
            String => self.literal(LiteralString),
            Integer => self.literal(LiteralInteger),
            Real => self.literal(LiteralReal),
            Star => self.literal(LiteralInfinity),
            NewKw => {
                self.start(ConstructorExpression);
                self.bump();
                self.chain(FeatureChain);
                if self.at(Lparen) {
                    self.argument_list();
                } else {
                    self.error("expected argument list");
                }
                self.finish();
            }
            Lbrace => self.body_expression(),
            Lparen => {
                self.start(ParenthesizedExpression);
                self.bump();
                if !self.at(Rparen) {
                    self.sequence_list(Rparen);
                }
                self.expect(Rparen, "`)`");
                self.finish();
            }
            _ if self.at_qname() => {
                let cp = self.checkpoint();
                self.qualified_name();
                if self.at(Lparen) {
                    self.start_at(cp, InvocationExpression);
                    self.argument_list();
                    self.finish();
                } else {
                    self.start_at(cp, FeatureReferenceExpression);
                    self.finish();
                }
            }
            _ => {
                self.error("expected expression");
            }
        }
    }

    fn literal(&mut self, kind: SyntaxKind) {
        self.start(kind);
        self.bump();
        self.finish();
    }

    /// `{ functionBodyPart }`
    pub(crate) fn body_expression(&mut self) {
        self.start(BodyExpression);
        if self.expect(Lbrace, "`{`") {
            let saved = std::mem::replace(&mut self.ctx, Ctx::Calc);
            self.body_items(true);
            self.ctx = saved;
            self.expect(Rbrace, "`}`");
        }
        self.finish();
    }

    /// `expr ( , expr )* ,?` up to (not including) `close`.
    pub(crate) fn sequence_list(&mut self, close: SyntaxKind) {
        self.start(SequenceExpressionList);
        while !self.at(close) && self.at_expr_start() {
            self.expression();
            if !self.eat(Comma) {
                break;
            }
        }
        self.finish();
    }

    /// `( positional | named arguments )`
    pub(crate) fn argument_list(&mut self) {
        self.start(ArgumentList);
        self.bump();
        let named = self.at_qname() && {
            let e = self.qname_end(0);
            self.nth(e) == Eq
        };
        while !self.at(Rparen) && self.at_expr_start() {
            if named {
                self.start(NamedArgument);
                self.qualified_name();
                self.expect(Eq, "`=`");
                self.expression();
                self.finish();
            } else {
                self.expression();
            }
            if !self.eat(Comma) {
                break;
            }
        }
        self.expect(Rparen, "`)`");
        self.finish();
    }
}
