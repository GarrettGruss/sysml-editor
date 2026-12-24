//! The JSON envelope of D134 (`$defs/Envelope` in architecture/logical/requirements/cli/cli.schema.json).

use serde_json::{json, Value};

pub const EXIT_OK: i32 = 0;
pub const EXIT_FINDINGS: i32 = 1;
pub const EXIT_IO: i32 = 3;
pub const EXIT_SERVER: i32 = 4;

pub fn build(
    command: &str,
    exit_code: i32,
    data: Value,
    diagnostics: Vec<Value>,
    error: Option<&str>,
) -> Value {
    let mut v = json!({
        "schemaVersion": "1.0",
        "cliVersion": env!("CARGO_PKG_VERSION"),
        "command": command,
        "ok": exit_code == EXIT_OK,
        "exitCode": exit_code,
        "data": data,
        "diagnostics": diagnostics,
    });
    if let Some(e) = error {
        v["error"] = json!(e);
    }
    v
}
