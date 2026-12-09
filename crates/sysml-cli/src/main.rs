//! The `sysml` command line tool.

fn banner() -> String {
    format!(
        "sysml {} ({})",
        env!("CARGO_PKG_VERSION"),
        sysml_core::name()
    )
}

fn main() {
    println!("{}", banner());
}

#[cfg(test)]
mod tests {
    #[test]
    fn banner_has_version() {
        assert!(super::banner().starts_with("sysml 0.9.0"));
    }
}
