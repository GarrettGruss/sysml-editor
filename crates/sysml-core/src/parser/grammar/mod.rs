//! Grammar rules, grouped by area. All rules are methods on `Parser`.

mod behavior;
mod declarations;
mod expressions;
mod members;
pub(crate) use members::{Ctx, MAX_DEPTH};
mod names;
mod requirements;

use crate::syntax_kind::SyntaxKind::{self, *};

/// Keywords that can be used as a name (`unreservedKeyword` in the grammar).
pub(crate) fn is_unreserved_keyword(k: SyntaxKind) -> bool {
    matches!(
        k,
        TypeKw
            | MultiplicityKw
            | VarKw
            | LanguageKw
            | LocaleKw
            | CrossesKw
            | StepKw
            | FeatureKw
            | BehaviorKw
            | FunctionKw
            | MemberKw
            | PredicateKw
            | InteractionKw
            | MetaclassKw
    )
}

pub(crate) fn is_name_kind(k: SyntaxKind) -> bool {
    matches!(k, Identifier | UnrestrictedName) || is_unreserved_keyword(k)
}

/// Modifier keywords that can precede a member's main keyword.
pub(crate) fn is_modifier(k: SyntaxKind) -> bool {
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
            | Hash
    )
}

/// Keywords that start a body element (used to resynchronise after an error).
pub(crate) fn is_member_start(k: SyntaxKind) -> bool {
    is_modifier(k)
        || matches!(
            k,
            AliasKw
                | ImportKw
                | FilterKw
                | ExposeKw
                | DependencyKw
                | CommentKw
                | DocKw
                | RepKw
                | LanguageKw
                | AtSign
                | MetadataKw
                | PackageKw
                | LibraryKw
                | NamespaceKw
                | TypeKw
                | ClassifierKw
                | DatatypeKw
                | ClassKw
                | StructKw
                | AssocKw
                | MetaclassKw
                | BehaviorKw
                | FunctionKw
                | PredicateKw
                | InteractionKw
                | MultiplicityKw
                | FeatureKw
                | StepKw
                | ExprKw
                | BoolKw
                | InvKw
                | ConnectorKw
                | BindingKw
                | SuccessionKw
                | FlowKw
                | SpecializationKw
                | ConjugationKw
                | ConjugateKw
                | SubclassifierKw
                | DisjoiningKw
                | DisjointKw
                | InverseKw
                | InvertingKw
                | TypingKw
                | SubsetKw
                | RedefinitionKw
                | FeaturingKw
                | SubtypeKw
                | MemberKw
                | AttributeKw
                | EnumKw
                | OccurrenceKw
                | ItemKw
                | PartKw
                | PortKw
                | ConnectionKw
                | InterfaceKw
                | AllocationKw
                | ActionKw
                | CalcKw
                | StateKw
                | ConstraintKw
                | RequirementKw
                | ConcernKw
                | CaseKw
                | AnalysisKw
                | VerificationKw
                | UseKw
                | ViewKw
                | ViewpointKw
                | RenderingKw
                | ThenKw
                | FirstKw
                | ElseKw
                | IfKw
                | AcceptKw
                | SendKw
                | AssignKw
                | TerminateKw
                | MergeKw
                | DecideKw
                | JoinKw
                | ForkKw
                | WhileKw
                | LoopKw
                | ForKw
                | PerformKw
                | ExhibitKw
                | IncludeKw
                | AssertKw
                | SatisfyKw
                | NotKw
                | RequireKw
                | AssumeKw
                | SubjectKw
                | ActorKw
                | StakeholderKw
                | FrameKw
                | VerifyKw
                | ObjectiveKw
                | EntryKw
                | DoKw
                | ExitKw
                | TransitionKw
                | RenderKw
                | EventKw
                | MessageKw
                | ConnectKw
                | AllocateKw
                | BindKw
                | DefKw
        )
}
