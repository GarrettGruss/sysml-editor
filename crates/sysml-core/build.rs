//! Parses the standard libraries into the binary snapshot embedded by `src/snapshot.rs`
//! (design D130). The parser sources are compiled into this script with `#[path]`, so the
//! snapshot always matches the parser it is built with. When the library sources are absent the
//! snapshot is empty and a cargo warning is emitted; the build does not fail.

#![allow(dead_code, unused_imports)]

#[path = "src/cst.rs"]
mod cst;
#[path = "src/lexer.rs"]
mod lexer;
#[path = "src/model/mod.rs"]
mod model;
#[path = "src/parser/mod.rs"]
mod parser;
#[path = "src/snapshot_codec.rs"]
mod snapshot_codec;
#[path = "src/syntax_kind.rs"]
mod syntax_kind;

use std::path::{Path, PathBuf};

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<PathBuf> = rd.flatten().map(|e| e.path()).collect();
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

fn collect_rs(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<PathBuf> = rd.flatten().map(|e| e.path()).collect();
    entries.sort();
    for p in entries {
        if p.is_dir() {
            collect_rs(&p, out);
        } else if p.extension().and_then(|e| e.to_str()) == Some("rs") {
            out.push(p);
        }
    }
}

fn main() {
    let manifest = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
    let out_dir = PathBuf::from(std::env::var("OUT_DIR").unwrap());
    let lib_dir = manifest.join("../../fixtures/sysml-v2-release/sysml.library");
    let extra = manifest.join("../../src/requirements/DocumentAnnotations.sysml");
    println!("cargo:rerun-if-changed=src");
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed=../../fixtures/sysml-v2-release/sysml.library");
    println!("cargo:rerun-if-changed=../../src/requirements/DocumentAnnotations.sysml");

    println!("cargo:rerun-if-env-changed=SYSML_ALLOW_EMPTY_LIBRARY");
    let allow_empty = std::env::var("SYSML_ALLOW_EMPTY_LIBRARY").is_ok_and(|v| v == "1");
    let mut files = Vec::new();
    collect(&lib_dir, &mut files);
    let mut inputs: Vec<(String, PathBuf)> = files
        .iter()
        .map(|f| {
            let rel = f.strip_prefix(&lib_dir).unwrap_or(f);
            (rel.to_string_lossy().replace('\\', "/"), f.clone())
        })
        .collect();
    if !inputs.is_empty() && extra.exists() {
        inputs.push(("DocumentAnnotations.sysml".to_string(), extra));
    }

    let mut docs = Vec::new();
    let mut hash_input = Vec::new();
    for (rel, path) in &inputs {
        let Ok(text) = std::fs::read_to_string(path) else {
            if allow_empty {
                println!("cargo:warning=cannot read library file {}", path.display());
                continue;
            }
            panic!(
                "cannot read library file {}; fix the file or set SYSML_ALLOW_EMPTY_LIBRARY=1 to build without it",
                path.display()
            );
        };
        hash_input.extend_from_slice(rel.as_bytes());
        hash_input.extend_from_slice(text.as_bytes());
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
        let parsed = parser::parse_with(&text, parser::Dialect::from_extension(ext));
        docs.push(snapshot_codec::LibraryDoc {
            path: rel.clone(),
            tree: model::ElementTree::build(&parsed.cst),
        });
    }
    // Parser or model changes change the snapshot version.
    for rel in [
        "src/lexer.rs",
        "src/cst.rs",
        "src/syntax_kind.rs",
        "src/snapshot_codec.rs",
    ] {
        hash_input.extend(std::fs::read(manifest.join(rel)).unwrap_or_default());
    }
    for sub in ["src/parser", "src/model"] {
        let mut srcs = Vec::new();
        collect_rs(&manifest.join(sub), &mut srcs);
        for f in srcs {
            hash_input.extend(std::fs::read(f).unwrap_or_default());
        }
    }
    let bytes = if docs.is_empty() {
        assert!(
            allow_empty,
            "standard library sources not found at {} (run `git submodule update --init`); set SYSML_ALLOW_EMPTY_LIBRARY=1 to build with an empty library",
            lib_dir.display()
        );
        println!(
            "cargo:warning=standard library sources not found at {}; the embedded library snapshot is empty (run `git submodule update --init`)",
            lib_dir.display()
        );
        snapshot_codec::encode("empty", &[])
    } else {
        let version = format!(
            "sysml-v2-release+{:016x}",
            snapshot_codec::checksum(&hash_input)
        );
        snapshot_codec::encode(&version, &docs)
    };
    std::fs::write(out_dir.join("libraries.bin"), bytes).unwrap();
}
