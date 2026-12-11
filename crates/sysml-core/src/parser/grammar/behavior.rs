//! Actions, control nodes, successions, states and transitions.

use super::members::Mods;
use crate::parser::Parser;
use crate::syntax_kind::SyntaxKind::{self, *};

impl Parser<'_> {
    /// Behavior and requirement keywords not handled by the main dispatcher.
    pub(crate) fn dispatch_behavior(&mut self, cp: usize, _m: Mods) -> bool {
        match self.kind() {
            ActionKw => self.action(cp),
            FirstKw => self.first_member(cp),
            ElseKw => {
                self.start_at(cp, DefaultTargetSuccession);
                self.bump();
                self.connector_end();
                self.body(false);
                self.finish();
            }
            IfKw => self.if_member(cp),
            AcceptKw | SendKw | AssignKw | TerminateKw | WhileKw | LoopKw | ForKw => {
                self.action_node(cp)
            }
            MergeKw => self.control_node(cp, MergeNode),
            DecideKw => self.control_node(cp, DecisionNode),
            JoinKw => self.control_node(cp, JoinNode),
            ForkKw => self.control_node(cp, ForkNode),
            EntryKw => self.state_action(cp, EntryAction),
            DoKw => self.state_action(cp, DoAction),
            ExitKw => self.state_action(cp, ExitAction),
            TransitionKw => self.transition(cp),
            PerformKw => self.ref_usage(cp, PerformActionUsage, ActionKw, false),
            ExhibitKw => self.ref_usage(cp, ExhibitStateUsage, StateKw, false),
            IncludeKw => self.ref_usage(cp, IncludeUseCaseUsage, UseKw, true),
            EventKw => self.ref_usage(cp, EventOccurrenceUsage, OccurrenceKw, false),
            RenderKw => self.ref_usage(cp, ViewRenderingUsage, RenderingKw, false),
            FrameKw => self.ref_usage(cp, FramedConcernUsage, ConcernKw, false),
            VerifyKw => self.ref_usage(cp, RequirementVerificationUsage, RequirementKw, false),
            AssumeKw | RequireKw => {
                self.ref_usage(cp, RequirementConstraintUsage, ConstraintKw, true)
            }
            AssertKw => {
                self.bump();
                self.eat(NotKw);
                if self.at(SatisfyKw) {
                    self.satisfy(cp);
                } else {
                    self.start_at(cp, AssertConstraintUsage);
                    self.ref_or_decl(ConstraintKw);
                    self.body(true);
                    self.finish();
                }
            }
            NotKw if self.nth(1) == SatisfyKw => {
                self.bump();
                self.satisfy(cp);
            }
            SatisfyKw => self.satisfy(cp),
            SubjectKw => self.simple_usage(cp, SubjectUsage),
            ActorKw => self.simple_usage(cp, ActorUsage),
            StakeholderKw => self.simple_usage(cp, StakeholderUsage),
            ObjectiveKw => self.simple_usage(cp, ObjectiveRequirementUsage),
            MessageKw => {
                self.bump();
                self.start_at(cp, Message);
                self.flow_head();
                self.body(false);
                self.finish();
            }
            _ => return false,
        }
        true
    }

    // ---- successions --------------------------------------------------------------------

    /// `then target;` (a target succession or default transition target).
    pub(crate) fn target_succession(&mut self, cp: usize) {
        self.start_at(cp, TargetSuccession);
        self.bump();
        self.connector_end();
        self.body(false);
        self.finish();
    }

    /// `(action name?)? { items }` — the body of an if/while/loop/for node.
    fn action_body_parameter(&mut self) {
        if self.at(ActionKw) {
            self.bump();
            self.declaration(UsageDeclaration, false);
        }
        self.body(false);
    }

    fn guard(&mut self) {
        self.start(GuardExpression);
        self.bump();
        self.expression();
        self.finish();
    }

    /// `first a then b`, `first a if g then b`, or an initial node `first a;`.
    fn first_member(&mut self, cp: usize) {
        self.bump();
        self.connector_end();
        match self.kind() {
            ThenKw => {
                self.start_at(cp, SuccessionAsUsage);
                self.bump();
                self.connector_end();
            }
            IfKw => {
                self.start_at(cp, GuardedSuccession);
                self.guard();
                self.expect(ThenKw, "`then`");
                self.connector_end();
            }
            _ => self.start_at(cp, InitialNode),
        }
        self.body(false);
        self.finish();
    }

    /// `if guard then target;` (guarded succession) or an `if` action node.
    fn if_member(&mut self, cp: usize) {
        self.bump();
        self.expression();
        match self.kind() {
            ThenKw => {
                self.start_at(cp, GuardedTargetSuccession);
                self.bump();
                self.connector_end();
                self.body(false);
            }
            DoKw => {
                self.start_at(cp, TargetTransitionUsage);
                self.effect();
                self.expect(ThenKw, "`then`");
                self.connector_end();
                self.body(false);
            }
            _ => {
                self.start_at(cp, IfNode);
                self.action_body_parameter();
                if self.at(ElseKw) {
                    self.bump();
                    if self.at(IfKw) {
                        let cp2 = self.checkpoint();
                        self.if_member(cp2);
                    } else {
                        self.action_body_parameter();
                    }
                }
            }
        }
        self.finish();
    }

    // ---- action nodes ---------------------------------------------------------------------

    /// `action` keyword: definition, usage, or an action node with an `action name` head.
    fn action(&mut self, cp: usize) {
        self.bump();
        if self.at(DefKw) {
            self.def_tail(cp, ActionDefinition, false);
            return;
        }
        self.declaration(UsageDeclaration, false);
        self.value_part();
        if matches!(
            self.kind(),
            SendKw | AcceptKw | AssignKw | TerminateKw | WhileKw | LoopKw | ForKw
        ) {
            self.action_node(cp);
        } else if self.at(IfKw) {
            self.if_member(cp);
        } else {
            self.start_at(cp, ActionUsage);
            self.body(false);
            self.finish();
        }
    }

    fn action_node(&mut self, cp: usize) {
        match self.kind() {
            SendKw => {
                self.start_at(cp, SendNode);
                self.send_rest();
                self.body(false);
                self.finish();
            }
            AcceptKw => {
                self.accept_part();
                if matches!(self.kind(), IfKw | DoKw | ThenKw) {
                    self.start_at(cp, TargetTransitionUsage);
                    if self.at(IfKw) {
                        self.guard();
                    }
                    if self.at(DoKw) {
                        self.effect();
                    }
                    self.expect(ThenKw, "`then`");
                    self.connector_end();
                } else {
                    self.start_at(cp, AcceptNode);
                }
                self.body(false);
                self.finish();
            }
            AssignKw => {
                self.start_at(cp, AssignmentNode);
                self.assign_rest();
                self.body(false);
                self.finish();
            }
            TerminateKw => {
                self.start_at(cp, TerminateNode);
                self.bump();
                if !matches!(self.kind(), Semi | Lbrace) {
                    self.expression();
                }
                self.body(false);
                self.finish();
            }
            WhileKw => {
                self.start_at(cp, WhileLoopNode);
                self.bump();
                self.expression();
                self.action_body_parameter();
                self.until();
                self.finish();
            }
            LoopKw => {
                self.start_at(cp, WhileLoopNode);
                self.bump();
                self.action_body_parameter();
                self.until();
                self.finish();
            }
            _ => {
                // for
                self.start_at(cp, ForLoopNode);
                self.bump();
                self.declaration(UsageDeclaration, false);
                self.expect(InKw, "`in`");
                self.expression();
                self.action_body_parameter();
                self.finish();
            }
        }
    }

    fn until(&mut self) {
        if self.eat(UntilKw) {
            self.expression();
            self.expect(Semi, "`;`");
        }
    }

    fn send_rest(&mut self) {
        self.bump();
        if !matches!(self.kind(), ViaKw | ToKw | Semi | Lbrace) {
            self.expression();
        }
        if matches!(self.kind(), ViaKw | ToKw) {
            self.start(SenderReceiverPart);
            if self.eat(ViaKw) {
                self.expression();
            }
            if self.eat(ToKw) {
                self.expression();
            }
            self.finish();
        }
    }

    fn assign_rest(&mut self) {
        self.bump();
        self.expression();
        self.expect(ColonEq, "`:=`");
        self.expression();
    }

    /// `accept payload (via expr)?`
    pub(crate) fn accept_part(&mut self) {
        self.bump();
        self.start(AcceptParameterPart);
        if matches!(self.kind(), AtKw | AfterKw | WhenKw) {
            self.trigger();
        } else if self.at_identification() || self.at_spec_start() || self.at_qname() {
            self.start(PayloadFeature);
            self.payload_body();
            self.finish();
            if matches!(self.kind(), AtKw | AfterKw | WhenKw) {
                self.trigger();
            }
        } else {
            self.error("expected a payload or trigger after `accept`");
        }
        if self.at(ViaKw) {
            self.bump();
            self.expression();
        }
        self.finish();
    }

    fn trigger(&mut self) {
        self.start(TriggerExpression);
        self.bump();
        self.expression();
        self.finish();
    }

    fn control_node(&mut self, cp: usize, kind: SyntaxKind) {
        self.bump();
        self.start_at(cp, kind);
        self.declaration(UsageDeclaration, false);
        self.body(false);
        self.finish();
    }

    // ---- states and transitions -----------------------------------------------------------

    /// `entry`, `do`, `exit` state actions.
    fn state_action(&mut self, cp: usize, kind: SyntaxKind) {
        self.bump();
        self.start_at(cp, kind);
        match self.kind() {
            AcceptKw => self.accept_part(),
            SendKw => self.send_rest(),
            AssignKw => self.assign_rest(),
            ActionKw => {
                self.bump();
                self.declaration(UsageDeclaration, false);
                self.value_part();
            }
            _ if self.at_qname() => {
                self.chain(OwnedReferenceSubsetting);
                self.spec_loop(false);
                self.value_part();
            }
            _ => {}
        }
        self.body(false);
        self.finish();
    }

    /// `do effect` in a transition.
    fn effect(&mut self) {
        self.start(EffectBehavior);
        self.bump();
        match self.kind() {
            AcceptKw => self.accept_part(),
            SendKw => self.send_rest(),
            AssignKw => self.assign_rest(),
            ActionKw => {
                self.bump();
                self.declaration(UsageDeclaration, false);
                self.value_part();
            }
            _ if self.at_qname() => {
                self.chain(OwnedReferenceSubsetting);
                self.spec_loop(false);
                self.value_part();
            }
            _ => {}
        }
        if self.at(Lbrace) {
            self.body(false);
        }
        self.finish();
    }

    fn transition(&mut self, cp: usize) {
        self.bump();
        self.start_at(cp, TransitionUsage);
        let snap = self.snapshot();
        self.declaration(UsageDeclaration, false);
        if !self.eat(FirstKw) {
            self.restore(snap);
        }
        if self.at_qname() {
            self.chain(OwnedReferenceSubsetting);
        } else {
            self.error("expected transition source");
        }
        if self.at(AcceptKw) {
            self.start(TriggerAction);
            self.accept_part();
            self.finish();
        }
        if self.at(IfKw) {
            self.guard();
        }
        if self.at(DoKw) {
            self.effect();
        }
        self.expect(ThenKw, "`then`");
        self.connector_end();
        self.body(false);
        self.finish();
    }
}
