//! The `sysml` command line tool.

mod discovery;
mod server_cmd;

fn banner() -> String {
    format!(
        "sysml {} ({})",
        env!("CARGO_PKG_VERSION"),
        sysml_core::name()
    )
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.first().map(String::as_str) == Some("server") {
        std::process::exit(server_cmd::run(&args[1..]));
    }
    println!("{}", banner());
}

#[cfg(test)]
mod tests {
    #[test]
    fn banner_has_version() {
        assert!(super::banner().starts_with("sysml 0.9.0"));
    }
}
