//! Deterministic synthetic workspace generator shared by the benches and the CI tests (included
//! with `#[path]`). File `i` declares package `P<i>` that imports a few earlier packages and
//! defines `part def`s that specialize and are used across files, so edits have dependents.

#![allow(dead_code)]

use std::path::{Path, PathBuf};

/// xorshift64*: a seeded generator without dependencies.
pub struct Rng(pub u64);

impl Rng {
    pub fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(0x2545F4914F6CDD1D)
    }
    pub fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
}

/// Text of file `i` with about `defs` part definitions (each with a small body, around 5
/// elements) and `pad` bytes of comment padding per definition.
pub fn file_text(i: usize, defs: usize, pad: usize, seed: u64) -> String {
    let mut rng = Rng(seed ^ (i as u64 + 1).wrapping_mul(0x9E3779B97F4A7C15) | 1);
    let mut s = String::new();
    s.push_str(&format!("package P{i} {{\n"));
    let mut imported = Vec::new();
    if i > 0 {
        for _ in 0..2 {
            let a = rng.below(i);
            if !imported.contains(&a) {
                // Some imports re-export, so names flow through chains of files.
                let vis = if rng.below(3) == 0 {
                    "public "
                } else {
                    "private "
                };
                imported.push(a);
                s.push_str(&format!("    {vis}import P{a}::*;\n"));
            }
        }
        // Aliases of imported definitions, used by later files.
        for j in 0..defs.min(3) {
            let a = imported[rng.below(imported.len())];
            s.push_str(&format!(
                "    alias A{i}_{j} for D{a}_{};\n",
                rng.below(defs)
            ));
        }
    }
    let filler = "x".repeat(pad.saturating_sub(4));
    for j in 0..defs {
        let sup = match imported.as_slice() {
            [] => String::new(),
            l if rng.below(2) == 0 => {
                let a = l[rng.below(l.len())];
                format!(" :> D{a}_{}", rng.below(defs))
            }
            _ => String::new(),
        };
        s.push_str(&format!("    part def D{i}_{j}{sup} {{\n"));
        if pad > 0 {
            s.push_str(&format!("        // {filler}\n"));
        }
        s.push_str(&format!("        attribute a{j};\n"));
        let t = match imported.as_slice() {
            l if !l.is_empty() && rng.below(3) > 0 => {
                let f = l[rng.below(l.len())];
                if f > 0 && rng.below(3) == 0 {
                    format!("A{f}_{}", rng.below(defs.min(3)))
                } else {
                    format!("D{f}_{}", rng.below(defs))
                }
            }
            _ => format!("D{i}_{}", rng.below(j + 1)),
        };
        s.push_str(&format!("        part p{j} : {t};\n"));
        s.push_str(&format!("        part q{j} : D{i}_{};\n", rng.below(j + 1)));
        s.push_str("    }\n");
    }
    s.push_str("}\n");
    s
}

/// Write `files` generated files into `dir`; returns (key, path) for each.
pub fn write_workspace(
    dir: &Path,
    files: usize,
    defs: usize,
    pad: usize,
    seed: u64,
) -> Vec<(String, PathBuf)> {
    std::fs::create_dir_all(dir).unwrap();
    (0..files)
        .map(|i| {
            let p = dir.join(format!("f{i:05}.sysml"));
            std::fs::write(&p, file_text(i, defs, pad, seed)).unwrap();
            (format!("file://{}", p.display()), p)
        })
        .collect()
}

/// One random edit of a generated file: renames a definition, drops a line, adds a member, or
/// breaks a reference. Always returns text that differs from the input.
pub fn mutate(text: &str, rng: &mut Rng) -> String {
    let lines: Vec<&str> = text.lines().collect();
    let mut out: Vec<String> = lines.iter().map(|l| l.to_string()).collect();
    let n = out.len().max(1);
    match rng.below(6) {
        5 => {
            // retarget an alias
            if let Some(k) = (0..n)
                .map(|o| (rng.below(n) + o) % n)
                .find(|k| out[*k].contains("alias A"))
            {
                out[k] = out[k].replacen(" for D", " for Q", 1);
            }
        }
        0 => {
            // rename a definition (dependents lose the old name, maybe gain a new one)
            if let Some(k) = (0..n)
                .map(|o| (rng.below(n) + o) % n)
                .find(|k| out[*k].trim_start().starts_with("part def D"))
            {
                out[k] = out[k].replacen(" D", " Z", 1);
            }
        }
        1 => {
            let k = rng.below(n);
            out.remove(k);
        }
        2 => {
            let k = rng.below(n);
            out.insert(k, format!("    part def N{} ;", rng.below(50)));
        }
        3 => {
            if let Some(k) = (0..n)
                .map(|o| (rng.below(n) + o) % n)
                .find(|k| out[*k].contains(" : D"))
            {
                out[k] = out[k].replacen(" : D", " : Missing", 1);
            }
        }
        _ => {
            let k = rng.below(n);
            out.insert(k, format!("    part def D0_{} ;", rng.below(8)));
        }
    }
    let mut r = out.join("\n");
    r.push('\n');
    if r == text {
        r.push_str("// edit\n");
    }
    r
}
