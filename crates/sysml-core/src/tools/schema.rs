//! The JSON Schema subset validator of the tool inputs (port of `src/agent-tools/schema.ts`),
//! with the same messages.

use serde_json::Value;

fn num(f: f64) -> String {
    if f.fract() == 0.0 {
        format!("{}", f as i64)
    } else {
        f.to_string()
    }
}

/// Validate `value` against `schema`; returns the messages (empty when valid).
pub fn validate_schema(value: &Value, schema: &Value, path: &str, root: &Value) -> Vec<String> {
    if let Some(r) = schema.get("$ref").and_then(Value::as_str) {
        let target = r
            .strip_prefix("#/definitions/")
            .and_then(|n| root.get("definitions")?.get(n));
        return match target {
            Some(t) => validate_schema(value, t, path, root),
            None => vec![format!("{path}: unresolvable schema reference {r}")],
        };
    }
    if let Some(Value::Array(alts)) = schema.get("type") {
        let ok = alts.iter().any(|a| {
            let mut s = schema.clone();
            s["type"] = a.clone();
            validate_schema(value, &s, path, root).is_empty()
        });
        let names: Vec<&str> = alts.iter().filter_map(Value::as_str).collect();
        return if ok {
            vec![]
        } else {
            vec![format!(
                "{path} must be one of the types {}",
                names.join(", ")
            )]
        };
    }
    let mut errs = Vec::new();
    let t = schema.get("type").and_then(Value::as_str);
    if t == Some("null") && !value.is_null() {
        return vec![format!("{path} must be null")];
    }
    if let Some(Value::Array(alts)) = schema.get("oneOf") {
        let n = alts
            .iter()
            .filter(|a| validate_schema(value, a, path, root).is_empty())
            .count();
        if n != 1 {
            errs.push(format!(
                "{path} must match exactly one of {} alternatives (matched {n})",
                alts.len()
            ));
        }
    }
    if t == Some("object") {
        let Some(obj) = value.as_object() else {
            return vec![format!("{path} must be an object")];
        };
        if let Some(Value::Array(req)) = schema.get("required") {
            for r in req.iter().filter_map(Value::as_str) {
                if !obj.contains_key(r) {
                    errs.push(format!("{path}.{r} is required"));
                }
            }
        }
        let props = schema.get("properties").and_then(Value::as_object);
        for (k, v) in obj {
            match props.and_then(|p| p.get(k)) {
                None => {
                    if schema.get("additionalProperties") == Some(&Value::Bool(false)) {
                        let known: Vec<&str> = props
                            .map(|p| p.keys().map(String::as_str).collect())
                            .unwrap_or_default();
                        errs.push(format!(
                            "{path}.{k} is not a known property (known: {})",
                            if known.is_empty() {
                                "none".to_string()
                            } else {
                                known.join(", ")
                            }
                        ));
                    }
                }
                Some(p) => errs.extend(validate_schema(v, p, &format!("{path}.{k}"), root)),
            }
        }
        return errs;
    }
    match t {
        Some("string") if !value.is_string() => return vec![format!("{path} must be a string")],
        Some("boolean") if !value.is_boolean() => return vec![format!("{path} must be a boolean")],
        Some("number" | "integer") if !value.is_number() => {
            return vec![format!("{path} must be a number")]
        }
        Some("integer") if value.as_f64().is_some_and(|f| f.fract() != 0.0) => {
            return vec![format!("{path} must be an integer")]
        }
        Some("array") if !value.is_array() => return vec![format!("{path} must be an array")],
        _ => {}
    }
    if let Some(s) = value.as_str() {
        let len = s.encode_utf16().count() as u64;
        if let Some(m) = schema.get("minLength").and_then(Value::as_u64) {
            if len < m {
                errs.push(format!("{path} must have at least {m} characters"));
            }
        }
        if let Some(m) = schema.get("maxLength").and_then(Value::as_u64) {
            if len > m {
                errs.push(format!("{path} must have at most {m} characters"));
            }
        }
    }
    if let Some(n) = value.as_f64().filter(|_| value.is_number()) {
        if let Some(m) = schema.get("minimum").and_then(Value::as_f64) {
            if n < m {
                errs.push(format!("{path} must be >= {}", num(m)));
            }
        }
        if let Some(m) = schema.get("maximum").and_then(Value::as_f64) {
            if n > m {
                errs.push(format!("{path} must be <= {}", num(m)));
            }
        }
    }
    if let Some(a) = value.as_array() {
        if let Some(m) = schema.get("minItems").and_then(Value::as_u64) {
            if (a.len() as u64) < m {
                errs.push(format!("{path} must have at least {m} items"));
            }
        }
        if let Some(items) = schema.get("items") {
            for (i, v) in a.iter().enumerate() {
                errs.extend(validate_schema(v, items, &format!("{path}[{i}]"), root));
            }
        }
    }
    if let Some(Value::Array(e)) = schema.get("enum") {
        if !e.contains(value) {
            let list: Vec<String> = e.iter().map(Value::to_string).collect();
            errs.push(format!("{path} must be one of {}", list.join(", ")));
        }
    }
    errs
}
