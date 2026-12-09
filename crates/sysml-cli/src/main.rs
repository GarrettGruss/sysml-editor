//! The `sysml` command line tool (D134: JSON envelope, exit codes, help with examples).

mod args;
mod commands;
mod envelope;
mod help;

use clap::error::ErrorKind;
use clap::Parser;

fn main() {
    let cli = match args::Cli::try_parse() {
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
                    std::process::exit(2);
                }
            }
        }
    };
    std::process::exit(commands::run(&cli));
}
