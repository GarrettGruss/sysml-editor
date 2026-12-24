//! Checks an answer of `sysml ... --format json` against the published CLI schema.

use serde_json::{json, Value};

pub fn schema() -> Value {
    serde_json::from_str(include_str!(
        "../../../../architecture/logical/requirements/cli/cli.schema.json"
    ))
    .unwrap()
}

/// The envelope validates, and its `data` against `$defs/<definition>` (`None`: an answer with an
/// `error`, whose data may be empty).
pub fn assert_answer(what: &str, answer: &Value, definition: Option<&str>) {
    let schema = schema();
    let check = |schema: &Value, v: &Value, part: &str| {
        let errors: Vec<String> = jsonschema::validator_for(schema)
            .unwrap()
            .iter_errors(v)
            .map(|e| e.to_string())
            .collect();
        assert!(errors.is_empty(), "{what}: {part}: {errors:?}\n{answer}");
    };
    check(&schema, answer, "envelope");
    if let Some(d) = definition {
        assert!(schema["$defs"][d].is_object(), "{what}: no $defs/{d}");
        let of_data = json!({"$ref": format!("#/$defs/{d}"), "$defs": schema["$defs"]});
        check(&of_data, &answer["data"], d);
    }
}
