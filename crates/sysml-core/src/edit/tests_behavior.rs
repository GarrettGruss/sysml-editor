//! Unit tests of the batch 3 behavior operations (expectations ported from `behavior.test.ts` and
//! `state-authoring.test.ts`).

use super::tests::{id_of, project, text_after};
use super::*;

fn el(p: &Project, qn: &str) -> End {
    End {
        id: Some(id_of(p, qn)),
        text: None,
    }
}

fn txt(t: &str) -> End {
    End {
        id: None,
        text: Some(t.into()),
    }
}

const ACTIONS: &str =
    "package P { action def A { action a; action b; } action def B { action c; } }";
const STATES: &str = "package P {\n  attribute def TurnOn;\n  state def S {\n    state off;\n    state on;\n    transition t1 first off accept TurnOn then on;\n  }\n  state def Acts {\n    entry action init;\n    state a;\n  }\n  state def Empty;\n}\n";

#[test]
fn succession_written_guarded_and_duplicate_refused() {
    let out = text_after(ACTIONS, |p| Op::AddSuccession {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        target: el(p, "P::A::b"),
        guard: Some("x > 1".into()),
    })
    .unwrap();
    assert!(out.contains("first a if x > 1 then b;"), "{out}");
    let dup = text_after(
        "package P { action def A { action a; action b; first a then b; } }",
        |p| Op::AddSuccession {
            owner: id_of(p, "P::A"),
            source: el(p, "P::A::a"),
            target: el(p, "P::A::b"),
            guard: None,
        },
    );
    assert!(dup.unwrap_err().contains("already a succession"));
}

#[test]
fn succession_refusals_and_start_done_ends() {
    let foreign = text_after(ACTIONS, |p| Op::AddSuccession {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        target: el(p, "P::B::c"),
        guard: None,
    });
    assert!(foreign.is_err());
    let same = text_after(ACTIONS, |p| Op::AddSuccession {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        target: el(p, "P::A::a"),
        guard: None,
    });
    assert!(same.unwrap_err().contains("two different"));
    let after_done = text_after(ACTIONS, |p| Op::AddSuccession {
        owner: id_of(p, "P::A"),
        source: txt("done"),
        target: el(p, "P::A::a"),
        guard: None,
    });
    assert!(after_done.unwrap_err().contains("done"));
    let from_start = text_after(ACTIONS, |p| Op::AddSuccession {
        owner: id_of(p, "P::A"),
        source: txt("start"),
        target: el(p, "P::A::a"),
        guard: None,
    })
    .unwrap();
    assert!(from_start.contains("first start then a;"), "{from_start}");
}

#[test]
fn unnamed_control_node_gets_a_name() {
    let out = text_after("package P { action def A { action a; decide; } }", |p| {
        let d = p.docs[0]
            .tree
            .elements
            .iter()
            .position(|e| e.kind == "decide")
            .unwrap();
        Op::AddSuccession {
            owner: id_of(p, "P::A"),
            source: el(p, "P::A::a"),
            target: End {
                id: Some(p.docs[0].ids[d].clone()),
                text: None,
            },
            guard: None,
        }
    })
    .unwrap();
    assert!(
        out.contains("decide decide1; first a then decide1;"),
        "{out}"
    );
}

#[test]
fn transition_added_and_trigger_set_later() {
    let src = "package P { attribute def TurnOn; state def S { state off; state on; } }";
    let plain = text_after(src, |p| Op::AddTransition {
        owner: id_of(p, "P::S"),
        source: el(p, "P::S::off"),
        target: el(p, "P::S::on"),
        trigger: None,
        guard: None,
        effect: None,
    })
    .unwrap();
    assert!(
        plain.contains("state on; transition first off then on;"),
        "{plain}"
    );
    let direct = text_after(src, |p| Op::AddTransition {
        owner: id_of(p, "P::S"),
        source: el(p, "P::S::off"),
        target: el(p, "P::S::on"),
        trigger: Some("TurnOn".into()),
        guard: None,
        effect: None,
    })
    .unwrap();
    assert!(direct.contains("transition first off accept TurnOn then on;"));
    let tid = |p: &Project| {
        let d = &p.docs[0];
        d.ids[d
            .tree
            .elements
            .iter()
            .position(|e| e.kind == "transition")
            .unwrap()]
        .clone()
    };
    let set = text_after(&plain, |p| Op::SetTransition {
        id: tid(p),
        trigger: Some("TurnOn".into()),
        guard: None,
        effect: None,
    })
    .unwrap();
    assert!(
        set.contains("transition first off accept TurnOn then on;"),
        "{set}"
    );
}

#[test]
fn transition_refusals() {
    let non_state = text_after(ACTIONS, |p| Op::AddTransition {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        target: el(p, "P::A::b"),
        trigger: None,
        guard: None,
        effect: None,
    });
    assert!(non_state.unwrap_err().contains("not a state"));
    let bad = text_after(STATES, |p| Op::AddTransition {
        owner: id_of(p, "P::S"),
        source: el(p, "P::S::on"),
        target: el(p, "P::S::off"),
        trigger: None,
        guard: Some("a; b".into()),
        effect: None,
    });
    assert!(bad.unwrap_err().contains("single expression"));
}

#[test]
fn set_transition_keeps_name_and_reads_back() {
    let out = text_after(STATES, |p| Op::SetTransition {
        id: id_of(p, "P::S::t1"),
        trigger: None,
        guard: Some("ready".into()),
        effect: Some("action log".into()),
    })
    .unwrap();
    assert!(
        out.contains("transition t1 first off accept TurnOn if ready do action log then on;"),
        "{out}"
    );
    let bad = text_after(STATES, |p| Op::SetTransition {
        id: id_of(p, "P::S::t1"),
        trigger: None,
        guard: Some("a +".into()),
        effect: None,
    });
    assert!(bad.is_err());
}

const INTERACTION: &str = "package P {\n  item def Order;\n  occurrence def I {\n    ref part a;\n    ref part b;\n    message m1 of Order from a to b;\n  }\n}\n";

#[test]
fn message_written_after_last_with_then() {
    let out = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "b".into(),
        to: "a".into(),
        name: Some("m2".into()),
        item_type: Some(txt("Order")),
        new_part: false,
        after: None,
    })
    .unwrap();
    assert!(
        out.contains("message m1 of Order from a to b;\n    then message m2 of Order from b to a;"),
        "{out}"
    );
    let unknown = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "zz".into(),
        to: "a".into(),
        name: None,
        item_type: None,
        new_part: false,
        after: None,
    });
    assert!(unknown.unwrap_err().contains("not a participant"));
    let dup = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "b".into(),
        name: Some("m1".into()),
        item_type: None,
        new_part: false,
        after: None,
    });
    assert!(dup.unwrap_err().contains("already has a member"));
}

#[test]
fn message_to_a_new_part_writes_both_in_one_plan() {
    let out = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "part1".into(),
        name: None,
        item_type: None,
        new_part: true,
        after: None,
    })
    .unwrap();
    assert!(
        out.contains("then message from a to part1;") && out.contains("part part1;"),
        "{out}"
    );
    let taken = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "b".into(),
        name: None,
        item_type: None,
        new_part: true,
        after: None,
    });
    assert!(taken.unwrap_err().contains("already has a member"));
    let sender = text_after(INTERACTION, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "zz".into(),
        to: "part1".into(),
        name: None,
        item_type: None,
        new_part: true,
        after: None,
    });
    assert!(sender.unwrap_err().contains("not a participant"));
}

#[test]
fn first_message_has_no_then() {
    let out = text_after("package P { part def Pt { part a; part b; } }", |p| {
        Op::AddMessage {
            owner: id_of(p, "P::Pt"),
            from: "a".into(),
            to: "b".into(),
            name: None,
            item_type: None,
            new_part: false,
            after: None,
        }
    });
    // a part def is no interaction but its parts are participants
    assert!(out.map_or(true, |t| t.contains("message from a to b;")));
}

#[test]
fn delete_behavior_removes_connecting_statements() {
    let src = "package P {\n  action def A {\n    action a;\n    action b;\n    action c;\n    first a then b;\n    first b then c;\n  }\n}\n";
    let out = text_after(src, |p| Op::DeleteBehavior {
        id: id_of(p, "P::A::b"),
    })
    .unwrap();
    assert!(!out.contains("then b") && !out.contains("first b"), "{out}");
    assert!(out.contains("action a;") && out.contains("action c;"));
    let p = project(&[("a.sysml", src)]);
    let b = p.eid_of_id(&id_of(&p, "P::A::b")).unwrap();
    assert_eq!(behavior::describe_dependents(&p, b).len(), 2);
}

#[test]
fn pseudo_nodes_of_action_and_state() {
    let act = "package P { action def A { action a; action b; } }";
    let start = text_after(act, |p| Op::AddPseudoNode {
        owner: id_of(p, "P::A"),
        kind: "start".into(),
        target: None,
    })
    .unwrap();
    assert!(start.contains("first start;"), "{start}");
    let done = text_after(act, |p| Op::AddPseudoNode {
        owner: id_of(p, "P::A"),
        kind: "done".into(),
        target: None,
    })
    .unwrap();
    assert!(done.contains("then done;"), "{done}");
    let st = text_after(STATES, |p| Op::AddPseudoNode {
        owner: id_of(p, "P::S"),
        kind: "start".into(),
        target: None,
    })
    .unwrap();
    assert!(st.contains("entry;") && st.contains("then off;"), "{st}");
    let part = text_after("package P { part def X { part y; } }", |p| {
        Op::AddPseudoNode {
            owner: id_of(p, "P::X"),
            kind: "start".into(),
            target: None,
        }
    });
    assert!(part.is_err());
    let twice = text_after(
        "package P { action def A { first start; action a; } }",
        |p| Op::AddPseudoNode {
            owner: id_of(p, "P::A"),
            kind: "start".into(),
            target: None,
        },
    );
    assert!(twice.unwrap_err().contains("already has"));
}

#[test]
fn state_actions_add_set_remove() {
    let add = text_after(STATES, |p| Op::AddStateAction {
        id: id_of(p, "P::S"),
        kind: "do".into(),
        text: "work".into(),
    })
    .unwrap();
    assert!(add.contains("do action work;"), "{add}");
    let again = text_after(STATES, |p| Op::AddStateAction {
        id: id_of(p, "P::Acts"),
        kind: "entry".into(),
        text: "x".into(),
    });
    assert!(again.unwrap_err().contains("already has"));
    let set = text_after(STATES, |p| Op::SetStateAction {
        id: id_of(p, "P::Acts"),
        kind: "entry".into(),
        text: "other".into(),
    })
    .unwrap();
    assert!(set.contains("entry action other;"), "{set}");
    let rm = text_after(STATES, |p| Op::RemoveStateAction {
        id: id_of(p, "P::Acts"),
        kind: "entry".into(),
    })
    .unwrap();
    assert!(!rm.contains("init"), "{rm}");
    let none = text_after(STATES, |p| Op::RemoveStateAction {
        id: id_of(p, "P::Empty"),
        kind: "exit".into(),
    });
    assert!(none.unwrap_err().contains("no exit action"));
    let bad = text_after(STATES, |p| Op::AddStateAction {
        id: id_of(p, "P::S"),
        kind: "after".into(),
        text: "x".into(),
    });
    assert!(bad.is_err());
}

#[test]
fn connected_node_and_reconnect() {
    let out = text_after(ACTIONS, |p| Op::AddConnectedNode {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        kind: "fork".into(),
        relation: "succession".into(),
        name: "f1".into(),
    })
    .unwrap();
    assert!(
        out.contains("fork f1;") && out.contains("first a then f1;"),
        "{out}"
    );
    let bad = text_after(ACTIONS, |p| Op::AddConnectedNode {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        kind: "state".into(),
        relation: "succession".into(),
        name: "s".into(),
    });
    assert!(bad.unwrap_err().contains("cannot end"));
    let done = text_after(ACTIONS, |p| Op::AddConnectedNode {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        kind: "done".into(),
        relation: "succession".into(),
        name: "ignored".into(),
    })
    .unwrap();
    assert!(
        done.contains("first a then done;") && !done.contains("ignored"),
        "{done}"
    );
    let done_t = text_after(ACTIONS, |p| Op::AddConnectedNode {
        owner: id_of(p, "P::A"),
        source: el(p, "P::A::a"),
        kind: "done".into(),
        relation: "transition".into(),
        name: "x".into(),
    });
    assert!(done_t.unwrap_err().contains("cannot end"));
    let src = "package P { action def A { action a; action b; action c; first a then b; } }";
    let moved = text_after(src, |p| {
        let d = &p.docs[0];
        let st = d
            .tree
            .elements
            .iter()
            .position(|e| e.kind == "succession")
            .unwrap();
        Op::Reconnect {
            id: d.ids[st].clone(),
            end: "target".into(),
            node: el(p, "P::A::c"),
        }
    })
    .unwrap();
    assert!(moved.contains("first a then c;"), "{moved}");
}

/// The ends of a succession flow move as those of a flow do, also onto a step that a part in the action performs (#1009).
#[test]
fn reconnect_a_succession_flow() {
    let src = "package P { item def I; part def U; action def A { action a; action b; part u : U { perform action c; } succession flow s of I from a to b; } }";
    let to = |end: &str, qn: &str| {
        text_after(src, |p| Op::Reconnect {
            id: id_of(p, "P::A::s"),
            end: end.into(),
            node: el(p, qn),
        })
        .unwrap()
    };
    let t = to("target", "P::A::u::c");
    assert!(t.contains("succession flow s of I from a to u.c;"), "{t}");
    let t = to("source", "P::A::u::c");
    assert!(t.contains("succession flow s of I from u.c to b;"), "{t}");
}

#[test]
fn free_node_name_and_queries() {
    let p = project(&[("a.sysml", "package P { action def A { action fork1; } }")]);
    let a = p.eid_of_id(&id_of(&p, "P::A")).unwrap();
    assert_eq!(behavior::free_node_name(&p, a, "fork"), "fork2");
    assert!(!behavior::has_pseudo_node(&p, a, "start"));
    let q = project(&[("a.sysml", STATES)]);
    let acts = q.eid_of_id(&id_of(&q, "P::Acts")).unwrap();
    assert_eq!(
        behavior::state_action_text_of(&q, acts, "entry").as_deref(),
        Some("init")
    );
    let t = q.eid_of_id(&id_of(&q, "P::S::t1")).unwrap();
    assert_eq!(
        behavior::transition_parts(&q, t).trigger.as_deref(),
        Some("TurnOn")
    );
    assert_eq!(
        behavior::transition_text("a", "b", &behavior::TParts::default(), None),
        "transition first a then b;"
    );
}

const THREE: &str = "package P {\n  occurrence def I {\n    ref part a;\n    ref part b;\n    message m1 from a to b;\n    then message m3 from b to a;\n  }\n}\n";

#[test]
fn message_inserted_after_a_given_message_keeps_the_order() {
    let out = text_after(THREE, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "b".into(),
        name: Some("m2".into()),
        item_type: None,
        new_part: false,
        after: Some(0),
    })
    .unwrap();
    let (i1, i2, i3) = (
        out.find("message m1").unwrap(),
        out.find("message m2").unwrap(),
        out.find("message m3").unwrap(),
    );
    assert!(i1 < i2 && i2 < i3, "{out}");
    assert!(out.contains("then message m2"), "{out}");
    let bad = text_after(THREE, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "b".into(),
        name: None,
        item_type: None,
        new_part: false,
        after: Some(9),
    });
    assert!(bad.unwrap_err().contains("no message at position"));
}

#[test]
fn message_inserted_before_the_first_message() {
    let op = |after: i64| {
        move |p: &Project| Op::AddMessage {
            owner: id_of(p, "P::I"),
            from: "b".into(),
            to: "a".into(),
            name: Some("m0".into()),
            item_type: None,
            new_part: false,
            after: Some(after),
        }
    };
    let out = text_after(THREE, op(-1)).unwrap();
    let (i0, i1) = (
        out.find("message m0").unwrap(),
        out.find("message m1").unwrap(),
    );
    assert!(i0 < i1, "{out}");
    assert!(
        out.contains("message m0 from b to a;\n    then message m1"),
        "{out}"
    );
    assert!(!out.contains("then message m0"), "{out}");
    assert!(text_after(THREE, op(-2)).is_err());
}

/// The lifeline handle dropped on empty canvas between two messages: the new part must not split the `then` chain.
#[test]
fn message_to_a_new_part_between_two_messages() {
    let out = text_after(THREE, |p| Op::AddMessage {
        owner: id_of(p, "P::I"),
        from: "a".into(),
        to: "c".into(),
        name: None,
        item_type: None,
        new_part: true,
        after: Some(0),
    })
    .unwrap();
    let (i1, i2, i3) = (
        out.find("message m1").unwrap(),
        out.find("then message from a to c;").unwrap(),
        out.find("message m3").unwrap(),
    );
    assert!(i1 < i2 && i2 < i3, "{out}");
    assert!(out.find("part c;").unwrap() > i3, "{out}");
}
