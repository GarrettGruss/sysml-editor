//! Documentation added to an element whose first member starts with a prefix keyword goes in front
//! of the keyword, not between it and the member (#1053).

use super::tests::{id_of, project, text_after};
use super::*;

/// (source, owner, the first member as written)
const CASES: &[(&str, &str, &str)] = &[
    (
        "package T {\n    calc def C {\n        return x : ScalarValues::Integer;\n    }\n}\n",
        "T::C",
        "return x : ScalarValues::Integer;",
    ),
    (
        "package T {\n    action def A {\n        then action b;\n    }\n}\n",
        "T::A",
        "then action b;",
    ),
    (
        "package T {\n    action def A {\n        first start;\n        then action b;\n    }\n}\n",
        "T::A",
        "first start;",
    ),
    (
        "package T {\n    state def S {\n        entry action e;\n    }\n}\n",
        "T::S",
        "entry action e;",
    ),
    (
        "package T {\n    state def S {\n        do action d;\n    }\n}\n",
        "T::S",
        "do action d;",
    ),
    (
        "package T {\n    state def S {\n        exit action x;\n    }\n}\n",
        "T::S",
        "exit action x;",
    ),
    (
        "package T {\n    requirement def R {\n        subject s : T::P;\n    }\n    part def P;\n}\n",
        "T::R",
        "subject s : T::P;",
    ),
    (
        "package T {\n    verification def V {\n        objective o { }\n    }\n}\n",
        "T::V",
        "objective o { }",
    ),
    // On one line.
    (
        "package T { calc def C { return x : ScalarValues::Integer; } }\n",
        "T::C",
        "return x : ScalarValues::Integer;",
    ),
];

fn set_doc(src: &str, owner: &str, text: Option<&str>) -> Result<String, String> {
    text_after(src, |p| Op::SetDocumentation {
        id: id_of(p, owner),
        documentation: text.map(String::from),
    })
}

#[test]
fn documentation_goes_in_front_of_a_prefix_keyword() {
    for (src, owner, member) in CASES {
        let out = set_doc(src, owner, Some("About")).unwrap_or_else(|e| panic!("{member}: {e}"));
        let doc_at = out
            .find("doc /*")
            .unwrap_or_else(|| panic!("{member}: {out}"));
        let member_at = out
            .find(member)
            .unwrap_or_else(|| panic!("{member}: {out}"));
        assert!(
            doc_at < member_at,
            "doc must come before `{member}`:\n{out}"
        );
        // Between the doc and the member there is only white space: the prefix is not split.
        let between = &out[doc_at..member_at];
        assert_eq!(
            between.matches("*/").count(),
            1,
            "`{member}` was split:\n{out}"
        );
        assert!(
            between[between.find("*/").unwrap() + 2..].trim().is_empty(),
            "`{member}` was split:\n{out}"
        );
        // The text still parses as the same model: the member is still a member of the owner.
        let p = project(&[("a.sysml", out.as_str())]);
        let kids = p.docs[0]
            .tree
            .elements
            .iter()
            .filter(|e| e.kind == "doc")
            .count();
        assert_eq!(kids, 1, "{out}");
        // Undo: removing the documentation gives the source back.
        let back = set_doc(&out, owner, None).unwrap_or_else(|e| panic!("{member}: {e}\n{out}"));
        assert_eq!(&back, src, "{member}");
    }
}
