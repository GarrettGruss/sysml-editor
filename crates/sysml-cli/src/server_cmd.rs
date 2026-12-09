//! `sysml server --stdio`: run the language server on stdio.

/// Handle `sysml server ARGS`; returns the process exit code.
pub fn run(args: &[String]) -> i32 {
    if args.iter().any(|a| a == "--stdio") {
        return match sysml_ls::run_stdio() {
            Ok(code) => code,
            Err(e) => {
                eprintln!("sysml server: {e}");
                3
            }
        };
    }
    eprintln!("usage: sysml server --stdio");
    2
}
