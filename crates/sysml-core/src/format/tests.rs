use super::*;

fn fmt(s: &str) -> String {
    format_text(s, Dialect::SysML, &FormatOptions::spaces(4)).unwrap()
}

#[test]
fn spacing_examples() {
    assert_eq!(
        fmt("part def Car{\n    part x;\n}\n"),
        "part def Car {\n    part x;\n}\n"
    );
    assert_eq!(fmt("attribute mass:Real;"), "attribute mass : Real;\n");
    assert_eq!(fmt("part x :>Base;"), "part x :> Base;\n");
    assert_eq!(fmt("attribute n=3;"), "attribute n = 3;\n");
    assert_eq!(
        fmt("part wheels : Wheel [ 0 .. * ];"),
        "part wheels : Wheel[0..*];\n"
    );
    assert_eq!(
        fmt("attribute < 'M' > mass:Real [ 0 .. * ]=3;"),
        "attribute <'M'> mass : Real[0..*] = 3;\n"
    );
}

use crate::ids::reconcile::{reconcile, FileInput};
use crate::ids::sidecar::Sidecar;
use crate::model::ElementTree;
use std::path::{Path, PathBuf};

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<_> = rd.flatten().map(|e| e.path()).collect();
    entries.sort();
    for p in entries {
        if p.is_dir() {
            collect(&p, out);
        } else if matches!(
            p.extension().and_then(|e| e.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
}

fn ids_of(text: &str, dialect: Dialect, prev: &Sidecar) -> (Vec<String>, Sidecar) {
    let p = parse_with(text, dialect);
    let tree = ElementTree::build(&p.cst);
    let inputs = [FileInput {
        file: "f.sysml",
        tree: &tree,
        source: text,
    }];
    let r = reconcile(prev, &inputs, 0).unwrap();
    (r.ids[0].clone(), r.sidecar)
}

/// Format every official fixture: tokens and tree equal (checked inside `format_text`), IDs kept,
/// a second run changes nothing.
#[test]
fn fixtures_round_trip() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures");
    let mut files = Vec::new();
    collect(&root.join("sysml-v2-release"), &mut files);
    collect(&root.join("sysml-v2-models"), &mut files);
    if files.is_empty() {
        eprintln!("fixtures absent; skipped");
        return;
    }
    let (mut changed, mut refused, mut failures) = (0usize, Vec::new(), Vec::new());
    let (mut slowest, mut slow_name) = (std::time::Duration::ZERO, String::new());
    for f in &files {
        let Ok(src) = std::fs::read_to_string(f) else {
            continue;
        };
        let name = f.strip_prefix(&root).unwrap().display().to_string();
        let d = Dialect::from_extension(f.extension().and_then(|e| e.to_str()).unwrap_or(""));
        let t = std::time::Instant::now();
        let out = match format_text(&src, d, &FormatOptions::default()) {
            Ok(o) => o,
            Err(FormatError::Syntax { message, .. }) => {
                refused.push(format!("{name}: {message}"));
                continue;
            }
            Err(e) => {
                failures.push(format!("{name}: {e}"));
                continue;
            }
        };
        let el = t.elapsed();
        if el > slowest {
            slowest = el;
            slow_name = format!("{name} ({} bytes)", src.len());
        }
        if out != src {
            changed += 1;
        }
        match format_text(&out, d, &FormatOptions::default()) {
            Ok(again) if again == out => {}
            Ok(_) => failures.push(format!("{name}: second run changed the text")),
            Err(e) => failures.push(format!("{name}: second run: {e}")),
        }
        let (before, side) = ids_of(&src, d, &Sidecar::default());
        let (after, _) = ids_of(&out, d, &side);
        if before != after {
            failures.push(format!("{name}: element IDs changed"));
        }
    }
    eprintln!(
        "format fixtures: {} files, {} changed, {} refused, slowest {:?} for {}",
        files.len(),
        changed,
        refused.len(),
        slowest,
        slow_name
    );
    for r in &refused {
        eprintln!("refused: {r}");
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}

fn fmt_k(s: &str) -> String {
    format_text(s, Dialect::KerML, &FormatOptions::spaces(4)).unwrap()
}

#[test]
fn braces_and_indent() {
    assert_eq!(
        fmt("part def Car\n{\n\tpart x;\n  part y;\n}\n"),
        "part def Car {\n    part x;\n    part y;\n}\n"
    );
    assert_eq!(fmt("part def A { }\n"), "part def A {}\n");
    assert_eq!(fmt("part def A {\n\n}\n"), "part def A {}\n");
    // A comment before the brace keeps the brace on its own line, at the owner's indent.
    assert_eq!(
        fmt("package P {\npart def Car // the car\n{\npart x;\n}\n}\n"),
        "package P {\n    part def Car // the car\n    {\n        part x;\n    }\n}\n"
    );
    assert_eq!(
        format_text(
            "package P {\npart x;\n}\n",
            Dialect::SysML,
            &FormatOptions::tab()
        )
        .unwrap(),
        "package P {\n\tpart x;\n}\n"
    );
}

#[test]
fn expressions_kept() {
    let s = "constraint c {\n    a+b < 1000 [kg] and c>d\n}\n";
    assert_eq!(fmt(s), s);
    assert_eq!(fmt("attribute x = f(a ,b);"), "attribute x = f(a, b);\n");
    assert_eq!(fmt("attribute x : T =\n3;"), "attribute x : T =\n    3;\n");
    assert_eq!(
        fmt("part p {\nattribute x = f(a,\nb,\n(c +\nd));\n}"),
        "part p {\n    attribute x = f(a,\n            b,\n            (c +\n                d));\n}\n"
    );
}

#[test]
fn connector_end_multiplicity() {
    let s = "connection c {\n    connect [1] a to [1] b;\n}\n";
    assert_eq!(fmt(s), s);
}

#[test]
fn blank_lines_and_file_end() {
    assert_eq!(
        fmt("package P {\n\n  part a;\n\n\n\n  part b;\n\n}\n\n\n"),
        "package P {\n    part a;\n\n    part b;\n}\n"
    );
    assert_eq!(fmt("part a;\npart b;"), "part a;\npart b;\n");
    assert_eq!(fmt(""), "");
    assert_eq!(fmt("   \n\n"), "");
    assert_eq!(fmt("part a;   \r\npart b;  \r\n"), "part a;\r\npart b;\r\n");
    assert_eq!(fmt("part a;\r\npart b;"), "part a;\r\npart b;\r\n");
    assert_eq!(
        fmt("package P {\r\npart a;\r\n}"),
        "package P {\r\n    part a;\r\n}\r\n"
    );
}

#[test]
fn comments_kept() {
    // Same-line comments stay on the line, one space after the code.
    assert_eq!(
        fmt("package P {   // top\npart a;      // after a\n  // own line\npart b; /* block */\n}\n"),
        "package P { // top\n    part a; // after a\n    // own line\n    part b; /* block */\n}\n"
    );
    // Own-line comment before the closing brace takes the member indent.
    assert_eq!(
        fmt("package P {\n  part a;\n// last\n}\n"),
        "package P {\n    part a;\n    // last\n}\n"
    );
    // Trailing whitespace of a // comment goes; a block comment is untouched.
    assert_eq!(fmt("// c   \npart a;\n"), "// c\npart a;\n");
    let blk = "/* a\n      b   \n\tc */\npart a;\n";
    assert_eq!(fmt(blk), blk);
    assert_eq!(
        fmt("//* x\n   y */\npart a;\n"),
        "//* x\n   y */\npart a;\n"
    );
    // Comment inside an expression.
    assert_eq!(
        fmt("attribute x = 1 + // one\n  2;\n"),
        "attribute x = 1 + // one\n    2;\n"
    );
    // Comment between a name and the brace.
    assert_eq!(
        fmt("part def A /* c */ {\npart x;\n}\n"),
        "part def A /* c */ {\n    part x;\n}\n"
    );
    // Comment on the first line of a body.
    assert_eq!(
        fmt("part def A { // c\npart x;\n}\n"),
        "part def A { // c\n    part x;\n}\n"
    );
}

#[test]
fn doc_and_textual_bodies() {
    let s = "part def A {\n    doc /* one\n      two   \n   three */\n    part x;\n}\n";
    assert_eq!(fmt(s), s);
    // A doc body on a new line keeps that line, at the indent of `doc`.
    assert_eq!(
        fmt("part def A {\n        doc\n      /* text */\n  part x;\n}\n"),
        "part def A {\n    doc\n    /* text */\n    part x;\n}\n"
    );
    assert_eq!(
        fmt("part def A {\ndoc /* text */\ncomment c about A /* note */\n}\n"),
        "part def A {\n    doc /* text */\n    comment c about A /* note */\n}\n"
    );
    let rep = "action def A {\n    language \"alf\" /*  x := 1  ;\n  y   */\n}\n";
    assert_eq!(fmt(rep), rep);
    assert_eq!(
        fmt("action def A { rep inl language \"alf\" /*  x   :=  1;  */\n}\n"),
        "action def A {\n    rep inl language \"alf\" /*  x   :=  1;  */\n}\n"
    );
}

#[test]
fn quoted_names_kept() {
    let s = "part 'Brake  Pedal' : 'My  Type';\n";
    assert_eq!(fmt(s), s);
}

#[test]
fn kerml_files() {
    assert_eq!(
        fmt_k("classifier A{feature x:Real;}\n"),
        "classifier A {\n    feature x : Real;\n}\n"
    );
}

#[test]
fn syntax_errors_are_refused() {
    let r = format_text("part def A {\n", Dialect::SysML, &FormatOptions::default());
    assert!(matches!(r, Err(FormatError::Syntax { .. })));
}

#[test]
fn indent_unit_from_the_file() {
    let s = "package P {\n  part a {\n    part b;\n  }\n}\n";
    let o = format_text(s, Dialect::SysML, &FormatOptions::default()).unwrap();
    assert_eq!(o, s);
    let t = "package P {\n\tpart a;\n}\n";
    let o = format_text(t, Dialect::SysML, &FormatOptions::default()).unwrap();
    assert_eq!(o, t);
    // Lines inside a block comment do not decide the unit.
    let c = "/*\n        deep\n        deeper\n        deepest\n*/\npackage P {\n  part a;\n}\n";
    let o = format_text(c, Dialect::SysML, &FormatOptions::default()).unwrap();
    assert!(o.contains("\n  part a;"), "{o}");
}

#[test]
fn one_member_per_line() {
    assert_eq!(
        fmt("part x { attribute y; attribute z; }\n"),
        "part x {\n    attribute y;\n    attribute z;\n}\n"
    );
    assert_eq!(fmt("part a; part b;\n"), "part a;\npart b;\n");
    assert_eq!(
        fmt("package P { part def A { part x; } part def B; }\n"),
        "package P {\n    part def A {\n        part x;\n    }\n    part def B;\n}\n"
    );
    // A body on several lines is never joined.
    let s = "part x {\n    attribute y;\n}\n";
    assert_eq!(fmt(s), s);
    // A comment stays with the member before it.
    assert_eq!(
        fmt("part x { attribute y; /* c */ attribute z; }\n"),
        "part x {\n    attribute y; /* c */\n    attribute z;\n}\n"
    );
    // A body with a comment is never kept on one line.
    assert_eq!(
        fmt("calc c { /* c */ in x; }\n"),
        "calc c { /* c */\n    in x;\n}\n"
    );
}

#[test]
fn short_bodies_kept() {
    let kept = [
        "part p {\n    constraint { mass < limit }\n}\n",
        "part p {\n    attribute p : Factor { :>> quantity = isq.L; :>> exponent = 1; }\n}\n",
        "part p {\n    attribute p : Factor { :>> quantity { :>> a = 1; } }\n}\n",
        "part p {\n    @Safety { isMandatory = true; }\n}\n",
        "state s {\n    entry; then off;\n    state off;\n}\n",
        "part p {\n    attribute x = items->collect {in x; x.mass};\n}\n",
    ];
    for s in kept {
        assert_eq!(fmt(s), s, "{s}");
    }
    assert_eq!(
        fmt("part p {\nconstraint {mass<limit}\n}\n"),
        "part p {\n    constraint { mass<limit }\n}\n"
    );
    // Parameters are split.
    assert_eq!(
        fmt("action a { in x; out y; }\n"),
        "action a {\n    in x;\n    out y;\n}\n"
    );
    // A short body written over several lines stays that way.
    let s = "part p {\n    constraint {\n        mass < limit\n    }\n}\n";
    assert_eq!(fmt(s), s);
}

/// Everything but whitespace, in order, from the lexer alone: a check that does not depend on
/// the one inside `format_text`.
fn words(s: &str) -> Vec<&str> {
    crate::lexer::lex(s)
        .into_iter()
        .filter(|t| t.kind != SyntaxKind::Whitespace)
        .map(|t| match t.kind {
            SyntaxKind::LineComment => t.text(s).trim_end_matches([' ', '\t']),
            _ => t.text(s),
        })
        .collect()
}

/// Comments, blank lines and line breaks at random token borders of fixture files: nothing but
/// whitespace changes, the safety check never fires, and a second run changes nothing.
#[test]
fn comments_at_random_borders() {
    const INSERTS: &[&str] = &[
        "/* c */",
        "// c\n",
        "\n\n\n",
        "\n",
        "\t  ",
        "//* x\n   y */",
        " /* m\n\t m2  */ ",
        "\r\n",
        " // \u{e9} \r\n",
        "\n/* own */\n",
        "\n// own\n",
    ];
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures");
    let mut files = Vec::new();
    collect(&root.join("sysml-v2-release"), &mut files);
    collect(&root.join("sysml-v2-models"), &mut files);
    let mut seed = 0x9E37_79B9_7F4A_7C15_u64;
    let mut rnd = |n: usize| {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        (seed % n as u64) as usize
    };
    let mut bad = Vec::new();
    let mut runs = 0;
    for f in &files {
        let Ok(src) = std::fs::read_to_string(f) else {
            continue;
        };
        if src.is_empty() || src.len() > 6000 {
            continue;
        }
        let d = Dialect::from_extension(f.extension().and_then(|e| e.to_str()).unwrap_or(""));
        let toks = crate::lexer::lex(&src);
        // Few inserts, so that most of the results still parse (a comment before a doc body is
        // a syntax error).
        let mut at: Vec<_> = (0..1 + toks.len() / 100)
            .map(|_| (rnd(toks.len() + 1), rnd(INSERTS.len())))
            .collect();
        at.sort_unstable();
        let mut text = String::new();
        let mut from = 0;
        for (i, ins) in at {
            let to = toks.get(i).map_or(src.len(), |t| t.start);
            text.push_str(&src[from..to]);
            text.push_str(INSERTS[ins]);
            from = to;
        }
        text.push_str(&src[from..]);
        let opts = FormatOptions::default();
        let out = match format_text(&text, d, &opts) {
            Ok(o) => o,
            Err(FormatError::Syntax { .. }) => continue,
            Err(e) => {
                bad.push(format!("{}: {e}", f.display()));
                continue;
            }
        };
        runs += 1;
        if words(&text) != words(&out) {
            bad.push(format!("{}: words differ", f.display()));
        }
        if format_text(&out, d, &opts).as_ref() != Ok(&out) {
            bad.push(format!("{}: second run differs", f.display()));
        }
    }
    assert!(files.is_empty() || runs > 100, "only {runs} runs");
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}

#[test]
fn indent_unit_is_stable() {
    // Continuation lines and expression bodies are indented by more than one unit; they must not
    // decide the unit, or each run would indent deeper.
    for s in [
        "attribute x = f(a,\n b);\n",
        "part p {\n  attribute x = a->collect {\n in y; y\n };\n  attribute z = a->collect {\n in y; y\n };\n}\n",
        "/* a\n        b */ part p {\n   part x;\n}\n",
    ] {
        let o = format_text(s, Dialect::SysML, &FormatOptions::default()).unwrap();
        let again = format_text(&o, Dialect::SysML, &FormatOptions::default()).unwrap();
        assert_eq!(again, o);
    }
}

#[test]
fn comments_in_odd_places() {
    // No space before `;` and `,` after a comment; the other rules hold next to a comment too.
    assert_eq!(fmt("part x /* c */ ;\n"), "part x /* c */;\n");
    assert_eq!(
        fmt("attribute a/* c */:Real[/* m */0..*];\n"),
        "attribute a /* c */ : Real[ /* m */0..*];\n"
    );
    assert_eq!(
        fmt("action a {\nif x { action b; } else /* c */ if y { action d; }\n}\n"),
        "action a {\n    if x {\n        action b;\n    } else /* c */ if y {\n        action d;\n    }\n}\n"
    );
    // Only comments.
    assert_eq!(fmt("\n\n  // a\n\n\n\n  /* b */  "), "// a\n\n/* b */\n");
    // A no-break space at the end of a comment is text.
    assert_eq!(fmt("// a\u{a0}  \n"), "// a\u{a0}\n");
}

#[test]
fn byte_order_mark_is_a_syntax_error() {
    // The parser does not accept one, so the caller must take it off and put it back.
    let r = format_text(
        "\u{feff}part a;\n",
        Dialect::SysML,
        &FormatOptions::default(),
    );
    assert!(matches!(r, Err(FormatError::Syntax { .. })));
}

#[test]
fn mixed_endings_tabs_and_long_lines() {
    assert_eq!(
        fmt("package P {\r\n \tpart a;\n  \t part b;\r\n}\n"),
        "package P {\r\n    part a;\r\n    part b;\r\n}\r\n"
    );
    // The first line break goes away (the brace moves up); the one in the comment does not count.
    let once = fmt("package P\r\n{ /* x\n y */\r\npart a;\r\n}\r\n");
    assert_eq!(once, "package P { /* x\n y */\r\n    part a;\r\n}\r\n");
    assert_eq!(fmt(&once), once);
    // A line ending inside a comment is part of the comment.
    assert_eq!(
        fmt("part a;\r\n/* x\n y */\n"),
        "part a;\r\n/* x\n y */\r\n"
    );
    let long = format!("attribute s = \"{}\";\n", "x  ".repeat(5000));
    assert_eq!(fmt(&long), long);
}

/// Examples of D231 that the tests above do not hold: rules 3, 5, 6 and 9.
#[test]
fn more_rule_examples() {
    assert_eq!(fmt("part def A;\n"), "part def A;\n");
    assert_eq!(fmt("part x:>>y=3;\n"), "part x :>> y = 3;\n");
    assert_eq!(fmt("part x  specializes   A;\n"), "part x specializes A;\n");
    assert_eq!(
        fmt("attribute n:Real default  =3;\n"),
        "attribute n : Real default = 3;\n"
    );
    assert_eq!(fmt("attribute n:=3;\n"), "attribute n := 3;\n");
    assert_eq!(
        fmt("requirement def < 'R1' >  Mass;\n"),
        "requirement def <'R1'> Mass;\n"
    );
    assert_eq!(
        fmt("part def {\n  :>>x;\n}\n"),
        "part def {\n  :>> x;\n}\n".replace("  ", "    ")
    );
    // A unit or an index is kept as written.
    assert_eq!(
        fmt("attribute a = 5[kg] + 5 [kg];\n"),
        "attribute a = 5[kg] + 5 [kg];\n"
    );
}
