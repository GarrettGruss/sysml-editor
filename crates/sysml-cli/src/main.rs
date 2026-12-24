//! The `sysml` command line tool (D134: JSON envelope, exit codes, help with examples).

mod apply_cmd;
mod args;
mod check_cmd;
mod commands;
mod diagram_check_cmd;
mod diagrams_cmd;
mod discovery;
mod envelope;
mod extension_init;
mod fmt_cmd;
mod headless;
mod help;
mod index_cmd;
mod mcp;
mod physical_cmd;
mod project_cmd;
mod query_cmd;
mod server_cmd;
mod skills_cmd;
#[cfg(test)]
mod skills_test;
mod verbs;

use clap::error::ErrorKind;

fn main() {
    // clap builds the whole command tree on the stack; Windows gives the main thread only 1 MiB, which a debug
    // build of this CLI overflows (STATUS_STACK_OVERFLOW). Run on a thread with a larger stack everywhere.
    let worker = std::thread::Builder::new()
        .name("sysml-main".into())
        .stack_size(16 * 1024 * 1024)
        .spawn(run)
        .expect("start the main thread");
    if worker.join().is_err() {
        std::process::exit(101);
    }
}

fn run() {
    let cli = match args::parse_from(&extension_init::registry(), std::env::args_os()) {
        Ok(cli) => cli,
        Err(err) => {
            let words: Vec<String> = std::env::args().skip(1).collect();
            match err.kind() {
                ErrorKind::DisplayHelp | ErrorKind::DisplayVersion => {
                    print!("{}", help::render(&err.to_string(), &words));
                    std::process::exit(0);
                }
                _ => {
                    eprint!("{err}");
                    let json = words
                        .windows(2)
                        .any(|w| w[0] == "--format" && w[1] == "json")
                        || words.iter().any(|w| w == "--format=json");
                    if let (true, Some(cmd)) = (json, help::path(&words).first()) {
                        let msg = err.to_string();
                        let env = envelope::build(
                            cmd,
                            2,
                            serde_json::json!({}),
                            vec![],
                            Some(msg.trim()),
                        );
                        println!("{env}");
                    }
                    std::process::exit(2);
                }
            }
        }
    };
    std::process::exit(commands::run(&cli));
}
