//! SysML v2 language server, built on `sysml-core`.

/// Name of the core crate this server builds on.
pub fn core_name() -> &'static str {
    sysml_core::name()
}

#[cfg(test)]
mod tests {
    #[test]
    fn uses_core() {
        assert_eq!(super::core_name(), "sysml-core");
    }
}
