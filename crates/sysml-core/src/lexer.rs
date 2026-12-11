//! Lossless hand-written lexer (design D125). Every byte of the input belongs to exactly one
//! token, trivia included, so concatenating the token texts reproduces the input. Malformed
//! input becomes `Error` tokens; the lexer never panics.

use crate::syntax_kind::{SyntaxKind, KEYWORDS, PUNCTUATION};

/// A token: kind plus byte range into the source.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Token {
    pub kind: SyntaxKind,
    pub start: usize,
    pub end: usize,
}

impl Token {
    /// The token text within `src`.
    pub fn text<'a>(&self, src: &'a str) -> &'a str {
        &src[self.start..self.end]
    }
}

/// Lex the whole input.
pub fn lex(src: &str) -> Vec<Token> {
    let mut tokens = Vec::with_capacity(src.len() / 2 + 16);
    let mut pos = 0;
    while pos < src.len() {
        let (kind, len) = next_token(&src[pos..]);
        debug_assert!(len > 0);
        tokens.push(Token {
            kind,
            start: pos,
            end: pos + len,
        });
        pos += len;
    }
    tokens
}

fn is_ws(c: &u8) -> bool {
    matches!(c, b' ' | b'\t' | b'\r' | b'\n')
}

fn next_token(s: &str) -> (SyntaxKind, usize) {
    let b = s.as_bytes();
    match b[0] {
        b' ' | b'\t' | b'\r' | b'\n' => (
            SyntaxKind::Whitespace,
            b.iter().take_while(|c| is_ws(c)).count(),
        ),
        b'a'..=b'z' | b'A'..=b'Z' | b'_' => {
            let n = b
                .iter()
                .take_while(|c| c.is_ascii_alphanumeric() || **c == b'_')
                .count();
            let word = &s[..n];
            // No keyword starts with an upper-case letter, `_` or is longer than 24 bytes.
            let kind = if b[0].is_ascii_lowercase() && n <= 24 {
                KEYWORDS
                    .binary_search_by(|(k, _)| (*k).cmp(word))
                    .map_or(SyntaxKind::Identifier, |i| KEYWORDS[i].1)
            } else {
                SyntaxKind::Identifier
            };
            (kind, n)
        }
        b'0'..=b'9' => number(b),
        b'.' if b.get(1).is_some_and(u8::is_ascii_digit) => number(b),
        b'\'' => quoted(s, b'\'', SyntaxKind::UnrestrictedName),
        b'"' => quoted(s, b'"', SyntaxKind::String),
        b'/' if s.starts_with("//*") => block_comment(s, 3),
        b'/' if s.starts_with("/*") => block_comment(s, 2),
        b'/' if s.starts_with("//") => {
            let n = b
                .iter()
                .position(|c| matches!(c, b'\r' | b'\n'))
                .unwrap_or(b.len());
            (SyntaxKind::LineComment, n)
        }
        _ => {
            for (text, kind) in PUNCTUATION {
                if s.starts_with(text) {
                    return (*kind, text.len());
                }
            }
            // Unknown character: one whole char as an Error token.
            (
                SyntaxKind::Error,
                s.chars().next().map_or(1, char::len_utf8),
            )
        }
    }
}

fn digits(b: &[u8], from: usize) -> usize {
    b[from..].iter().take_while(|c| c.is_ascii_digit()).count()
}

/// `[0-9]+`, `[0-9]* . [0-9]+ exp?` or `[0-9]+ exp`.
fn number(b: &[u8]) -> (SyntaxKind, usize) {
    let mut end = digits(b, 0);
    let mut real = false;
    if b.get(end) == Some(&b'.') {
        let frac = digits(b, end + 1);
        if frac > 0 {
            end += 1 + frac;
            real = true;
        }
    }
    if let Some(e) = exponent(b, end) {
        end = e;
        real = true;
    }
    let kind = if real {
        SyntaxKind::Real
    } else {
        SyntaxKind::Integer
    };
    (kind, end)
}

fn exponent(b: &[u8], at: usize) -> Option<usize> {
    if !matches!(b.get(at), Some(b'e' | b'E')) {
        return None;
    }
    let mut i = at + 1;
    if matches!(b.get(i), Some(b'+' | b'-')) {
        i += 1;
    }
    let d = digits(b, i);
    (d > 0).then_some(i + d)
}

/// A quoted literal with backslash escapes; unterminated input is an `Error` to the end.
fn quoted(s: &str, quote: u8, kind: SyntaxKind) -> (SyntaxKind, usize) {
    let b = s.as_bytes();
    let mut i = 1;
    while i < b.len() {
        match b[i] {
            b'\\' => {
                i += 1;
                // Skip the whole escaped character.
                if i < b.len() {
                    i += s[i..].chars().next().map_or(1, char::len_utf8);
                }
            }
            c if c == quote => return (kind, i + 1),
            _ => i += 1,
        }
    }
    (SyntaxKind::Error, line_end(s))
}

/// Length up to (not including) the first line break, at least 1 for non-empty input.
fn line_end(s: &str) -> usize {
    s.bytes()
        .position(|c| matches!(c, b'\r' | b'\n'))
        .unwrap_or(s.len())
}

fn block_comment(s: &str, open: usize) -> (SyntaxKind, usize) {
    match s[open..].find("*/") {
        Some(i) => (SyntaxKind::BlockComment, open + i + 2),
        None => (SyntaxKind::Error, line_end(s)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use SyntaxKind::*;

    fn kinds(src: &str) -> Vec<SyntaxKind> {
        lex(src)
            .into_iter()
            .map(|t| t.kind)
            .filter(|k| *k != Whitespace)
            .collect()
    }

    fn roundtrip(src: &str) -> bool {
        lex(src)
            .iter()
            .map(|t| t.text(src))
            .collect::<std::string::String>()
            == src
    }

    #[test]
    fn keywords_and_identifiers() {
        assert_eq!(
            kinds("part def Foo_1 partx"),
            [PartKw, DefKw, Identifier, Identifier]
        );
        assert_eq!(kinds("about xor"), [AboutKw, XorKw]);
    }

    #[test]
    fn every_keyword_lexes() {
        for (text, kind) in KEYWORDS {
            assert_eq!(kinds(text), [*kind], "{text}");
        }
        let mut sorted: Vec<_> = KEYWORDS.iter().map(|k| k.0).collect();
        sorted.sort_unstable();
        assert_eq!(sorted, KEYWORDS.iter().map(|k| k.0).collect::<Vec<_>>());
    }

    #[test]
    fn every_punctuation_lexes() {
        for (text, kind) in PUNCTUATION {
            assert_eq!(kinds(text), [*kind], "{text}");
        }
    }

    #[test]
    fn longest_operator_wins() {
        assert_eq!(
            kinds(":>> ::> :> ::"),
            [ColonGtGt, ColonColonGt, ColonGt, ColonColon]
        );
        assert_eq!(kinds("!== != ==="), [BangEqEq, BangEq, EqEqEq]);
        assert_eq!(kinds("1..5"), [Integer, DotDot, Integer]);
    }

    #[test]
    fn quoted_names_and_strings() {
        assert_eq!(kinds("'my name' \"text\""), [UnrestrictedName, String]);
        assert_eq!(kinds(r"'it\'s'"), [UnrestrictedName]);
        assert_eq!(kinds(r#""a\"b""#), [String]);
    }

    #[test]
    fn unterminated_is_error() {
        assert_eq!(kinds("'abc"), [Error]);
        assert_eq!(kinds("\"abc"), [Error]);
        assert_eq!(kinds("/* abc"), [Error]);
        assert_eq!(kinds("'abc\\"), [Error]);
    }

    #[test]
    fn unterminated_error_stops_at_end_of_line() {
        assert_eq!(kinds("/* abc\npart"), [Error, PartKw]);
        assert_eq!(kinds("//* abc\r\npart"), [Error, PartKw]);
        assert_eq!(kinds("'abc\npart"), [Error, PartKw]);
        assert_eq!(kinds("\"abc\npart"), [Error, PartKw]);
    }

    #[test]
    fn numbers() {
        assert_eq!(kinds("42"), [Integer]);
        assert_eq!(kinds("3.14 .5 1e5 1E+5 2.5e-3"), [Real; 5]);
        assert_eq!(kinds("1e"), [Integer, Identifier]);
        assert_eq!(kinds("1."), [Integer, Dot]);
    }

    #[test]
    fn comments() {
        assert_eq!(kinds("// a\nx"), [LineComment, Identifier]);
        assert_eq!(kinds("//"), [LineComment]);
        assert_eq!(kinds("/* a\n b */ x"), [BlockComment, Identifier]);
        assert_eq!(kinds("//* note */ x"), [BlockComment, Identifier]);
        assert_eq!(kinds("/**/"), [BlockComment]);
        assert_eq!(kinds("/ /"), [Slash, Slash]);
        assert_eq!(kinds("doc /* body */"), [DocKw, BlockComment]);
    }

    #[test]
    fn unknown_chars_are_errors() {
        assert_eq!(kinds("`é`"), [Error, Error, Error]);
        assert!(roundtrip("a é \u{1F600} b"));
    }

    #[test]
    fn ranges_are_contiguous() {
        let src = "part def A { /* c */ attribute x = 1.5; }";
        let mut pos = 0;
        for t in lex(src) {
            assert_eq!(t.start, pos);
            pos = t.end;
        }
        assert_eq!(pos, src.len());
        assert!(lex("").is_empty());
    }

    #[test]
    fn fuzz_random_bytes_roundtrip() {
        // Small xorshift generator; no external crates.
        let mut state: u64 = 0x9E37_79B9_7F4A_7C15;
        let mut next = move || {
            state ^= state << 13;
            state ^= state >> 7;
            state ^= state << 17;
            state
        };
        let alphabet = b" \t\r\n/*'\"\\.:;{}()[]<>=!-+eE019azAZ_#@?&|~^%$,";
        for round in 0..3000 {
            let len = (next() % 64) as usize;
            let bytes: Vec<u8> = (0..len)
                .map(|_| {
                    let r = next();
                    if round % 2 == 0 {
                        (r >> 8) as u8
                    } else {
                        alphabet[(r >> 8) as usize % alphabet.len()]
                    }
                })
                .collect();
            let src = std::string::String::from_utf8_lossy(&bytes);
            assert!(roundtrip(&src), "{src:?}");
        }
    }

    #[test]
    fn fixtures_roundtrip_without_errors() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures");
        let mut files = Vec::new();
        collect(&dir, &mut files);
        if files.is_empty() {
            assert!(
                std::env::var_os("CI").is_none(),
                "no fixtures found under {} in CI",
                dir.display()
            );
            eprintln!("skipping: no fixtures under {}", dir.display());
            return;
        }
        let mut bad = Vec::new();
        for f in &files {
            let bytes = match std::fs::read(f) {
                Ok(b) => b,
                Err(e) => {
                    bad.push(format!("unreadable {}: {e}", f.display()));
                    continue;
                }
            };
            let src = std::string::String::from_utf8_lossy(&bytes);
            let toks = lex(&src);
            let joined: std::string::String = toks.iter().map(|t| t.text(&src)).collect();
            if joined != src {
                bad.push(format!("round-trip: {}", f.display()));
            } else if let Some(t) = toks.iter().find(|t| t.kind == Error) {
                bad.push(format!("error {:?} in {}", t.text(&src), f.display()));
            }
        }
        eprintln!("lexed {} fixture files", files.len());
        assert!(
            bad.is_empty(),
            "{} failures:\n{}",
            bad.len(),
            bad.join("\n")
        );
    }

    fn collect(dir: &std::path::Path, out: &mut Vec<std::path::PathBuf>) {
        let Ok(rd) = std::fs::read_dir(dir) else {
            return;
        };
        for e in rd.flatten() {
            let p = e.path();
            if p.is_dir() {
                collect(&p, out);
            } else if matches!(
                p.extension().and_then(|x| x.to_str()),
                Some("sysml" | "kerml")
            ) {
                out.push(p);
            }
        }
    }
}
