use super::*;
use crate::cst::SyntaxNode;

fn clean(src: &str) -> Parse {
    let p = parse(src);
    assert_eq!(p.cst.text(), src, "round trip");
    assert!(p.is_clean(), "errors in {src:?}: {:?}", p.errors);
    p
}

fn nodes_of<'a>(p: &'a Parse, kind: SyntaxKind) -> Vec<SyntaxNode<'a>> {
    p.cst
        .root()
        .descendants()
        .into_iter()
        .filter(|n| n.kind() == kind)
        .collect()
}

fn texts(p: &Parse, kind: SyntaxKind) -> Vec<std::string::String> {
    nodes_of(p, kind)
        .iter()
        .map(|n| n.text().trim().to_string())
        .collect()
}

#[test]
fn package_with_definitions_and_usages() {
    let p = clean(
        "package P {\n  private import Q::*;\n  part def Car :> Vehicle { attribute mass : Real = 1.5; }\n  part car : Car[1];\n}\n",
    );
    assert_eq!(texts(&p, Package).len(), 1);
    assert_eq!(nodes_of(&p, PartDefinition).len(), 1);
    assert_eq!(nodes_of(&p, PartUsage).len(), 1);
    assert_eq!(nodes_of(&p, AttributeUsage).len(), 1);
    assert_eq!(nodes_of(&p, NamespaceImport).len(), 1);
    assert_eq!(nodes_of(&p, SubclassificationPart).len(), 1);
}

#[test]
fn expression_precedence() {
    let p = clean("attribute x = 1 + 2 * 3 ** 2 ** 2 == 7 and not y;");
    let bin = texts(&p, BinaryExpression);
    // `and` is the root; `==` below it; `+` below that; `*` and the right-associative `**`.
    assert_eq!(bin[0], "1 + 2 * 3 ** 2 ** 2 == 7 and not y");
    assert!(bin.contains(&"1 + 2 * 3 ** 2 ** 2 == 7".to_owned()));
    assert!(bin.contains(&"1 + 2 * 3 ** 2 ** 2".to_string()));
    assert!(bin.contains(&"2 * 3 ** 2 ** 2".to_string()));
    assert!(bin.contains(&"3 ** 2 ** 2".to_string()));
    assert!(bin.contains(&"2 ** 2".to_string()));
    assert_eq!(texts(&p, UnaryExpression), ["not y"]);
}

#[test]
fn expression_postfix_and_invocation() {
    let p = clean(
        "calc c { in x; x->select{in i; i > 0}->collect{in i; i * 2}.size + f(a = 1, b = 2)[0] }",
    );
    assert_eq!(nodes_of(&p, ArrowInvocation).len(), 2);
    assert_eq!(nodes_of(&p, NamedArgument).len(), 2);
    assert_eq!(nodes_of(&p, IndexExpression).len(), 1);
    assert_eq!(nodes_of(&p, ResultExpressionMember).len(), 3);
}

#[test]
fn conditional_and_classification() {
    let p = clean("attribute a = if x istype Foo::Bar ? 1 else 2 ?? 3;");
    assert_eq!(nodes_of(&p, ConditionalExpression).len(), 1);
    assert_eq!(nodes_of(&p, ClassificationExpression).len(), 1);
}

#[test]
fn redefinition_and_subsetting() {
    let p = clean("part p { :>> a = 1; attribute :>> b redefines c :> d, e; ref x ::> y; }");
    assert_eq!(nodes_of(&p, Redefinitions).len(), 3);
    assert_eq!(texts(&p, Subsettings).len(), 1);
    assert_eq!(nodes_of(&p, OwnedSubsetting).len(), 2);
    assert_eq!(nodes_of(&p, ReferenceSubsetting).len(), 1);
}

#[test]
fn prefix_metadata() {
    let p = clean("#Safety #Other part def X; #Meta part y : X; @Rationale { :>> text = \"hi\"; }");
    assert_eq!(nodes_of(&p, PrefixMetadataMember).len(), 3);
    assert_eq!(nodes_of(&p, MetadataFeature).len(), 1);
}

#[test]
fn successions_and_transitions() {
    let p = clean(
        "action a {
            first start;
            then action b;
            first b then c;
            action c;
            then done;
            if g then c;
        }
        state s {
            entry action init;
            transition t1 first s1 accept sig if x > 1 do send y via p then s2;
            state s3;
            accept sig2 then s3;
            then s1;
        }",
    );
    assert_eq!(nodes_of(&p, InitialNode).len(), 1);
    assert_eq!(nodes_of(&p, SuccessionAsUsage).len(), 1);
    assert_eq!(nodes_of(&p, SourceSuccessionMember).len(), 1);
    assert_eq!(nodes_of(&p, TargetSuccession).len(), 2);
    assert_eq!(nodes_of(&p, GuardedTargetSuccession).len(), 1);
    assert_eq!(nodes_of(&p, TransitionUsage).len(), 1);
    assert_eq!(nodes_of(&p, TargetTransitionUsage).len(), 1);
    assert_eq!(nodes_of(&p, EntryAction).len(), 1);
}

#[test]
fn accept_via_and_send() {
    let p = clean(
        "action a { accept s : Sig via port1; send new Sig() via port2 to dst; assign x := 1; }",
    );
    assert_eq!(nodes_of(&p, AcceptNode).len(), 1);
    assert_eq!(nodes_of(&p, AcceptParameterPart).len(), 1);
    assert_eq!(nodes_of(&p, SendNode).len(), 1);
    assert_eq!(nodes_of(&p, SenderReceiverPart).len(), 1);
    assert_eq!(nodes_of(&p, AssignmentNode).len(), 1);
}

#[test]
fn flows_and_connections() {
    let p = clean(
        "part p {
            flow f of Torque from a.o to b.i;
            flow x.y to z.w;
            connection c : C connect a.b to c.d;
            connect (a, b, c);
            interface i : I connect p1 to p2;
            bind x = y;
            succession flow g from a to b;
        }",
    );
    assert_eq!(nodes_of(&p, FlowUsage).len(), 2);
    assert_eq!(nodes_of(&p, FlowEnd).len(), 6);
    assert_eq!(nodes_of(&p, ConnectionUsage).len(), 2);
    assert_eq!(nodes_of(&p, NaryConnectorPart).len(), 1);
    assert_eq!(nodes_of(&p, InterfaceUsage).len(), 1);
    assert_eq!(nodes_of(&p, BindingConnectorAsUsage).len(), 1);
    assert_eq!(nodes_of(&p, SuccessionFlowUsage).len(), 1);
}

#[test]
fn requirements_and_views() {
    let p = clean(
        "requirement def R { doc /* text */ subject s : S; attribute v : Real; require constraint { s.v > 1 } }
         requirement r : R { satisfy r by s; }
         view v { expose P::*; filter @Safety; render asTree; }
         verification def V { objective { verify r; } }
         use case def U { actor a; include use case u2; }",
    );
    assert_eq!(nodes_of(&p, Documentation).len(), 1);
    assert_eq!(nodes_of(&p, RequirementConstraintUsage).len(), 1);
    assert_eq!(nodes_of(&p, ViewUsage).len(), 1);
    assert_eq!(nodes_of(&p, UseCaseDefinition).len(), 1);
}

#[test]
fn comments_are_elements_and_notes_are_trivia() {
    let p = clean("package P { /* a comment */ // note\n comment c about P /* body */ part x; }");
    assert_eq!(nodes_of(&p, Comment).len(), 2);
}

#[test]
fn kerml_constructs() {
    let p = parse_with(
        "library package L { abstract classifier A :> B { feature f : T[0..1] subsets g; }\n  datatype D; behavior b { in x : T; return r : T; }\n  function fn { in a; a + 1 }\n  connector c from x to y;\n  step entry[1]; specialization s subtype A :> B; }",
        Dialect::KerML,
    );
    assert!(p.is_clean(), "{:?}", p.errors);
    assert_eq!(nodes_of(&p, Classifier).len(), 1);
    assert_eq!(nodes_of(&p, Function).len(), 1);
    assert_eq!(nodes_of(&p, Connector).len(), 1);
    assert_eq!(nodes_of(&p, Specialization).len(), 1);
}

#[test]
fn error_recovery_keeps_going() {
    let src = "package P { part def { ; ??? } part y : Y; attribute = ; part z; }";
    let p = parse(src);
    assert_eq!(p.cst.text(), src);
    assert!(!p.errors.is_empty());
    assert!(nodes_of(&p, ErrorNode).len() + p.error_node_count() > 0);
    // Later members are still recognised.
    assert!(texts(&p, PartUsage).iter().any(|t| t.starts_with("part y")));
    assert!(texts(&p, PartUsage).iter().any(|t| t.starts_with("part z")));
}

#[test]
fn never_panics_on_truncated_or_garbage_input() {
    let src = "package P { part def A :> B { attribute x : Real = 1 + 2; } action a { first s; then t; accept e via p; } }";
    for end in (0..src.len()).filter(|i| src.is_char_boundary(*i)) {
        let p = parse(&src[..end]);
        assert_eq!(p.cst.text(), &src[..end]);
    }
    for junk in [
        "}",
        "{{{{",
        ";;;",
        "))))",
        "\"unterminated",
        "/* open",
        "'x",
        "#",
        "@@",
        "->->",
        "part def",
        "then",
        "if",
    ] {
        let p = parse(junk);
        assert_eq!(p.cst.text(), junk);
    }
}

fn has_error_node(src: &str, inside: SyntaxKind) -> bool {
    let p = parse(src);
    assert_eq!(p.cst.text(), src);
    !p.errors.is_empty()
        && nodes_of(&p, ErrorNode)
            .iter()
            .any(|n| n.children().any(|c| c.kind() == inside))
}

#[test]
fn members_not_allowed_in_a_body_are_errors() {
    assert!(has_error_node(
        "part def P { require constraint { x } }",
        RequirementConstraintUsage
    ));
    assert!(has_error_node(
        "part def P { entry action a; }",
        EntryAction
    ));
    assert!(has_error_node("package P { entry; }", EntryAction));
    assert!(has_error_node("part def P { first a; }", InitialNode));
    assert!(has_error_node("part def P { send x; }", SendNode));
    assert!(has_error_node("part def P { subject s; }", SubjectUsage));
    // The same members are fine where the grammar allows them.
    clean("state s { entry action a; transition t first x then y; }");
    clean("action a { first s; send x; then done; }");
    clean("requirement r { subject s; require constraint { x } }");
    clean("part p { first a then b; }");
    // KerML files are not restricted.
    assert!(parse_with("class C { feature f; }", Dialect::KerML).is_clean());
}

#[test]
fn enum_values_are_enumeration_usages() {
    let p = clean("enum def E { A; B = 1; enum C; }");
    assert_eq!(nodes_of(&p, EnumerationUsage).len(), 3);
}

#[test]
fn deep_nesting_does_not_overflow_the_stack() {
    let handle = std::thread::spawn(|| {
        let parens = format!("attribute a = {};", "(".repeat(100_000));
        let p = parse(&parens);
        assert_eq!(p.cst.text(), parens);
        assert!(!p.is_clean());
        let braces = format!("part p {}", "{ part q ".repeat(100_000));
        let p = parse(&braces);
        assert_eq!(p.cst.text(), braces);
        assert!(!p.is_clean());
        let minus = format!("attribute a = {}1;", "-".repeat(100_000));
        let p = parse(&minus);
        assert_eq!(p.cst.text(), minus);
    });
    handle.join().expect("no stack overflow");
}

#[test]
fn visibility_after_end_is_rejected_and_prefixed_require_names_a_usage() {
    // endUsagePrefix: END ownedCrossFeatureMember, no visibility in between (the TypeScript parser rejects it too).
    assert!(!parse("part def A { end private port p; }").is_clean());
    assert!(parse("part def A { private end port p; }").is_clean());
    let p = clean("requirement d { require #goal r1; }");
    assert!(nodes_of(&p, RequirementConstraintUsage)[0]
        .child(UsageDeclaration)
        .is_some());
}

/// What the ANTLR grammar accepts after a node: target successions and transitions follow only
/// behavior usages, initial nodes and entry actions (verified against SysMLv2Parser.g4).
#[test]
fn trailing_target_statements_follow_the_grammar() {
    let cases: &[(bool, &str)] = &[
        (
            false,
            "package P { state s { state a; transition first a then b; then done; } }",
        ),
        (
            false,
            "package P { state s { state a; transition first a then b; accept X then c; } }",
        ),
        (
            false,
            "package P { state s { state a; transition first a then b; if g then c; } }",
        ),
        (true, "package P { state s { state a; then b; } }"),
        (true, "package P { state s { state a; accept X then b; } }"),
        (
            true,
            "package P { state s { state a; if g then b; then c; } }",
        ),
        (true, "package P { state s { entry action f; then done; } }"),
        (true, "package P { state s { entry; then done; } }"),
        (
            false,
            "package P { state s { entry action f; accept X then done; } }",
        ),
        (
            true,
            "package P { state s { entry action f; if g then done; } }",
        ),
        (false, "package P { state s { do action f; then done; } }"),
        (false, "package P { state s { exit action f; then done; } }"),
        (false, "package P { state s { attribute x; then done; } }"),
        (false, "package P { state s { first a then b; then c; } }"),
        (true, "package P { action s { action a; then b; } }"),
        (true, "package P { action s { first start; then b; } }"),
        (false, "package P { action s { first a then b; then c; } }"),
        (false, "package P { action s { attribute x; then c; } }"),
        (
            false,
            "package P { action s { first a if g then b; then c; } }",
        ),
        (
            true,
            "package P { action s { action a; if g then c; else d; } }",
        ),
        (
            true,
            "package P { action s { decide; if g then c; else d; } }",
        ),
        (
            false,
            "package P { action s { action a; accept X then c; } }",
        ),
        (true, "package P { action s { accept X; then c; } }"),
        (false, "package P { action s { part x; then c; } }"),
        (true, "package P { action s { then action a; then c; } }"),
        (true, "package P { action s { action a; then b; then c; } }"),
        (true, "package P { action s { action a { } then c; } }"),
        (
            false,
            "package P { action s { flow from a to b; then c; } }",
        ),
        (
            true,
            "package P { state s { transition first a then b; transition first b then c; } }",
        ),
        (true, "package P { state s { state a; then b; then c; } }"),
        (
            true,
            "package P { state s { state a; then b; if g then c; } }",
        ),
    ];
    for (ok, src) in cases {
        let p = parse(src);
        assert_eq!(p.is_clean(), *ok, "{src}: {:?}", p.errors);
    }
}

#[test]
fn end_end_and_visibility_after_end_are_rejected() {
    // endUsagePrefix: END ownedCrossFeatureMember; no second `end`, no visibility after it.
    assert!(!parse("connection def A { end end port p; }").is_clean());
    assert!(!parse("connection def A { end private port p; }").is_clean());
    assert!(parse("connection def A { private end port p; }").is_clean());
}
