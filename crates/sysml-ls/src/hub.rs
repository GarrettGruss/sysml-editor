//! Socket clients of the server (design D127, D128): `sysml mcp` and other local tools.
//!
//! Every socket client works on the same model as the editor, open buffers included. A socket
//! client cannot apply a write plan itself, because the documents belong to the editor and D127
//! has the client apply a plan with the document versions it was planned against. So:
//!
//! - `sysml/tool` with `apply: true` and an editor attached (it declared `reverseRequests` in its
//!   initialization options): the server sends the plan to the editor as the reverse request
//!   `sysml/applyPlan` `{tool, plan}` (the plan as `model/plan` returns it: UTF-16 offset edits).
//!   The editor applies it through the same path as its own `model/plan` edits (checking the
//!   plan's sources, saving at once, honouring `createOnly`, open diagrams following in memory)
//!   and answers
//!   `{ok, reason?, stale?, unsaved?}`; the server then answers the socket client.
//! - With no editor attached (a server whose client does not answer reverse requests) the server
//!   writes the plan to disk itself and reloads the files, which also updates `.sysml/ids.json`.
//! - Tools only the editor serves (`sysml_ui_*`, `sysml_build_diagrams`, and tools the core refuses with "VS Code must be
//!   open") go to the editor as the reverse request `sysml/uiTool` `{name, arguments}`, answered
//!   with the tool result `{text, isError, structured?, image?}`. Without an editor they are
//!   refused.
//! - Trust: a socket call inherits the editor's workspace trust (initialization option
//!   `trusted`, updated by the `sysml/trust` notification). When the client never said, the server
//!   is trusted unless `SYSML_WORKSPACE_TRUSTED=0`, as headless `sysml mcp` is.
//!
//! Other requests (`model/*`) are answered as for the editor.

use crate::socket::{self, SockEvent, Writer};
use crate::Server;
use lsp_server::{Connection, Message, Request, RequestId, Response};
use serde_json::{json, Value};
use std::collections::HashMap;

enum Kind {
    /// The tool's own reply, sent once the editor applied the plan; with the sidecar to go back
    /// to when it did not (`sysml/applyOps` adopts the transaction's IDs before it applies).
    Apply(Value, Option<Before>),
    Ui,
}

/// The IDs of a model before a transaction, and the layout of the models it was made in.
struct Before {
    model: usize,
    layout: u64,
    ids: sysml_core::ids::Sidecar,
}

impl Before {
    /// Give the model its IDs back. When the models were rebuilt since (D248) they were reconciled
    /// with the files as they are, and the model may be another one: nothing is put back then.
    fn restore(self, server: &mut Server) {
        if self.layout == server.layout {
            server.models[self.model].ids.adopt(self.ids);
        }
    }
}

struct Pending {
    client: u64,
    id: Value,
    kind: Kind,
}

#[derive(Default)]
pub(crate) struct Hub {
    clients: HashMap<u64, Writer>,
    pending: HashMap<String, Pending>,
    next: u64,
}

fn ok(id: &Value, result: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "result": result })
}

fn tool_error(text: String) -> Value {
    json!({ "text": text, "isError": true, "structured": null })
}

impl Hub {
    pub(crate) fn event(&mut self, server: &mut Server, conn: &Connection, ev: SockEvent) {
        match ev {
            SockEvent::Open(id, w) => {
                self.clients.insert(id, w);
            }
            SockEvent::Closed(id) => {
                self.clients.remove(&id);
            }
            SockEvent::Msg(client, msg) => self.message(server, conn, client, msg),
        }
    }

    fn reply(&self, client: u64, msg: &Value) {
        if let Some(w) = self.clients.get(&client) {
            socket::send(w, msg);
        }
    }

    fn message(&mut self, server: &mut Server, conn: &Connection, client: u64, msg: Value) {
        let Some(method) = msg.get("method").and_then(Value::as_str) else {
            return;
        };
        let Some(id) = msg.get("id").cloned() else {
            return; // notifications (`initialized`, `exit`) need nothing
        };
        let params = msg.get("params").cloned().unwrap_or(Value::Null);
        if crate::SYNC_METHODS.contains(&method) {
            server.sync_disk(conn);
        }
        let out = match method {
            "initialize" => ok(
                &id,
                json!({ "capabilities": {},
                        "serverInfo": { "name": "sysml", "version": env!("CARGO_PKG_VERSION") } }),
            ),
            "shutdown" => ok(&id, Value::Null),
            "sysml/unsaved" => ok(&id, server.unsaved(&params)),
            "sysml/applyOps" => match self.apply_ops(server, conn, client, &id, &params) {
                Some(v) => ok(&id, v),
                None => return, // answered when the editor replies
            },
            "sysml/tool" => match self.tool(server, conn, client, &id, &params) {
                Some(v) => ok(&id, v),
                None => return, // answered when the editor replies
            },
            _ => match server.request(method, params) {
                Ok(v) => ok(&id, v),
                Err((code, m)) => json!({ "jsonrpc": "2.0", "id": id,
                                          "error": { "code": code as i32, "message": m } }),
            },
        };
        self.reply(client, &out);
    }

    fn trusted(server: &Server) -> bool {
        server.client_trust.unwrap_or_else(|| {
            std::env::var("SYSML_WORKSPACE_TRUSTED").map_or(true, |v| v != "0" && v != "false")
        })
    }

    fn reverse(&mut self, conn: &Connection, method: &str, params: Value, p: Pending) {
        self.next += 1;
        let rid = format!("sysml-rev-{}", self.next);
        let req = Request::new(RequestId::from(rid.clone()), method.to_string(), params);
        if conn.sender.send(Message::Request(req)).is_ok() {
            self.pending.insert(rid, p);
        }
    }

    /// Answer `sysml/tool` now (`Some`) or once the editor replies (`None`).
    fn tool(
        &mut self,
        server: &mut Server,
        conn: &Connection,
        client: u64,
        id: &Value,
        params: &Value,
    ) -> Option<Value> {
        let Some(name) = params.get("name").and_then(Value::as_str) else {
            return Some(tool_error("missing tool name".to_string()));
        };
        let args = params.get("arguments").cloned().unwrap_or(json!({}));
        let apply = params.get("apply").and_then(Value::as_bool).unwrap_or(true);
        // The physical-model tools run on the files of the workspace (D179); they plan nothing.
        if sysml_physical::tools::is_physical_tool(name) {
            let root = match server.physical_root(params) {
                Ok(Some(r)) => r,
                Ok(None) => return Some(tool_error("No workspace folder is open.".to_string())),
                Err(e) => return Some(tool_error(e)),
            };
            return Some(
                match sysml_physical::tools::call(&root, name, &args, Self::trusted(server)) {
                    Ok(r) => {
                        json!({ "text": r.text, "isError": false, "structured": r.structured })
                    }
                    Err(e) => tool_error(e),
                },
            );
        }
        // DoDAF generation (not a plan, not the library copy) draws its images in the editor's diagram view, so with an
        // editor attached it runs there, as it does over MCP; with none it runs here and links no images.
        let draws_images = server.reverse
            && name == "sysml_dodaf_generate"
            && args["plan"].as_bool() != Some(true)
            && args["addLibrary"].as_bool() != Some(true);
        // The diagram build (D218) lays diagrams out in the editor's diagram view; with an editor attached it runs there.
        let builds = server.reverse && name == "sysml_build_diagrams";
        let ui = name.starts_with("sysml_ui_") || draws_images || builds;
        // The diagrams open in the editor, as it holds them now (the tool plans against these, not the files on disk).
        let open = crate::open_diagrams(params);
        let mut tool_mi = 0;
        let mut args = args;
        let out = if ui {
            // What the editor runs on the model needs its project too, the folder of the call included (D244).
            if server.divided && !name.starts_with("sysml_ui_") {
                match server.model_for("sysml/tool", params) {
                    Ok(mi) => server.name_project(mi, &mut args),
                    Err(e) => return Some(server.refusal(e)),
                }
            }
            None
        } else {
            match server.model_for("sysml/tool", params) {
                Ok(_) if server.lists_all(params) => {
                    Some(server.tool_all(name, &args, Self::trusted(server), &open))
                }
                Ok(mi) => {
                    tool_mi = mi;
                    let mut o = server.tool(mi, name, &args, Self::trusted(server), &open);
                    server.narrow_to_project(params, &mut o);
                    Some(o)
                }
                Err(e) => return Some(server.refusal(e)),
            }
        };
        let editor_only = ui
            || out
                .as_ref()
                .is_some_and(|o| o.result.is_error && sysml_core::tools::needs_editor(name, &args));
        if editor_only {
            if server.reverse {
                if !ui {
                    server.name_project(tool_mi, &mut args);
                }
                let p = Pending {
                    client,
                    id: id.clone(),
                    kind: Kind::Ui,
                };
                self.reverse(
                    conn,
                    "sysml/uiTool",
                    json!({ "name": name, "arguments": args }),
                    p,
                );
                return None;
            }
            return Some(tool_error(format!(
                "{name} needs the editor: VS Code must be open on the workspace. No VS Code window is attached to this SysML server."
            )));
        }
        let out = out.expect("not a UI tool");
        let mut reply = json!({
            "text": out.result.text,
            "isError": out.result.is_error,
            "structured": out.result.structured(),
        });
        if !server.lists_all(params) {
            server.tag_reply(tool_mi, &mut reply);
            if let Some(p) = out.plan.as_ref().filter(|p| p.nest.is_some()) {
                let mut probe = json!({
                    "plan": serde_json::to_value(p).unwrap_or(Value::Null),
                    "text": reply["text"].clone(),
                });
                server.annotate_move(tool_mi, &mut probe);
                if let Some(u) = probe.get("unresolvedInDependents") {
                    reply["unresolvedInDependents"] = u.clone();
                    reply["text"] = probe["text"].clone();
                }
            }
        }
        let Some(plan) = out.plan.filter(|_| !out.result.is_error) else {
            return Some(reply);
        };
        if !apply {
            reply["plan"] = serde_json::to_value(&plan).unwrap_or(Value::Null);
            return Some(reply);
        }
        if server.reverse {
            // The editor applies it through its own apply path, which takes UTF-16 offsets.
            let text_of = |uri: &str| server.text_of(&crate::canonical(uri)).map(String::as_str);
            let params = json!({ "tool": name, "plan": crate::plan::ts_plan(&plan, &text_of) });
            let p = Pending {
                client,
                id: id.clone(),
                kind: Kind::Apply(reply, None),
            };
            self.reverse(conn, "sysml/applyPlan", params, p);
            return None;
        }
        match server.apply_to_disk(conn, &plan) {
            Ok(()) => Some(reply),
            Err(e) => Some(tool_error(format!("The edit was not applied: {e}"))),
        }
    }

    /// Answer `sysml/applyOps` `{ops, apply}` now (`Some`) or once the editor replies (`None`):
    /// every operation runs on one snapshot, and the one resulting plan is applied once, by the
    /// editor when one is attached, else to disk. Any failing operation changes nothing.
    fn apply_ops(
        &mut self,
        server: &mut Server,
        conn: &Connection,
        client: u64,
        id: &Value,
        params: &Value,
    ) -> Option<Value> {
        let ops = match sysml_core::apply::parse_ops(
            &params
                .get("ops")
                .cloned()
                .unwrap_or(Value::Null)
                .to_string(),
        ) {
            Ok(o) => o,
            Err(e) => return Some(tool_error(e)),
        };
        let apply = params.get("apply").and_then(Value::as_bool).unwrap_or(true);
        let mi = match server.model_for("sysml/applyOps", params) {
            Ok(mi) => mi,
            Err(e) => return Some(server.refusal(e)),
        };
        let done = match server.run_ops(mi, &ops, Self::trusted(server)) {
            Ok(d) => d,
            Err(f) => {
                return Some(json!({
                    "text": format!("operation {} ({}) failed: {} Nothing was written.", f.index, f.tool, f.error),
                    "isError": true,
                    "structured": {"failed": {"index": f.index, "tool": f.tool, "error": f.error}},
                }))
            }
        };
        let mut reply = json!({
            "text": format!("{} operations applied", done.results.len()),
            "isError": false,
            "structured": {
                "operations": done.results.iter()
                    .map(|r| json!({"index": r.index, "tool": r.tool, "summary": r.summary}))
                    .collect::<Vec<_>>(),
                "filesWritten": done.files.iter().map(|f| f.0.clone()).collect::<Vec<_>>(),
            },
        });
        server.tag_reply(mi, &mut reply);
        if !done.followed.is_empty() {
            reply["structured"]["followed"] = json!(done.followed);
        }
        let not_updated = match done.follows {
            true => server.unloaded_dependents(mi),
            false => Vec::new(),
        };
        if !not_updated.is_empty() {
            reply["structured"]["notUpdated"] = json!(not_updated);
        }
        if done.files.is_empty() {
            return Some(reply);
        }
        if !apply {
            reply["plan"] = serde_json::to_value(&done.plan).unwrap_or(Value::Null);
            return Some(reply);
        }
        let before = Before {
            model: mi,
            layout: server.layout,
            ids: server.models[mi].ids.sidecar().clone(),
        };
        server.models[mi].ids.adopt(done.sidecar.clone());
        if server.reverse {
            let text_of = |uri: &str| server.text_of(&crate::canonical(uri)).map(String::as_str);
            let params = json!({ "tool": "sysml/applyOps", "plan": crate::plan::ts_plan(&done.plan, &text_of) });
            let p = Pending {
                client,
                id: id.clone(),
                kind: Kind::Apply(reply, Some(before)),
            };
            self.reverse(conn, "sysml/applyPlan", params, p);
            return None;
        }
        match server.apply_to_disk(conn, &done.plan) {
            Ok(()) => Some(reply),
            Err(e) => {
                before.restore(server);
                Some(tool_error(format!("The edit was not applied: {e}")))
            }
        }
    }

    /// The editor answered a reverse request.
    pub(crate) fn response(&mut self, server: &mut Server, resp: Response) {
        let key = resp.id.to_string().trim_matches('"').to_string();
        let Some(p) = self.pending.remove(&key) else {
            return;
        };
        let result = match resp.response_result {
            Err(e) => match p.kind {
                Kind::Apply(_, back) => {
                    if let Some(b) = back {
                        b.restore(server);
                    }
                    tool_error(format!("The edit was not applied: {}", e.message))
                }
                Kind::Ui => tool_error(e.message),
            },
            Ok(r) => match p.kind {
                Kind::Ui => r,
                Kind::Apply(mut reply, back) => {
                    if r.get("ok").and_then(Value::as_bool) != Some(true) {
                        if let Some(b) = back {
                            b.restore(server);
                        }
                    }
                    if r.get("ok").and_then(Value::as_bool) == Some(true) {
                        if let Some(u) = r.get("unsaved").and_then(Value::as_array) {
                            if !u.is_empty() {
                                let t = reply["text"].as_str().unwrap_or_default().to_string();
                                reply["text"] = json!(format!(
                                    "{t}\nApplied, but not saved: {}.",
                                    u.iter()
                                        .filter_map(Value::as_str)
                                        .collect::<Vec<_>>()
                                        .join(", ")
                                ));
                            }
                        }
                        reply
                    } else if r.get("stale").and_then(Value::as_bool) == Some(true) {
                        tool_error("The edit was not applied: the document changed since the plan was made. Call the tool again.".to_string())
                    } else {
                        tool_error(format!(
                            "The edit was not applied: {}",
                            r.get("reason")
                                .and_then(Value::as_str)
                                .unwrap_or("VS Code refused it.")
                        ))
                    }
                }
            },
        };
        self.reply(p.client, &ok(&p.id, result));
    }
}
