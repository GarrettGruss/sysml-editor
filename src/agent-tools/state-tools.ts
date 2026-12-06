/** The state action tool (D115). Transport-free; it calls the same `ModelService.stateAction` as the state node menu. */
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const stateAction: ToolDefinition = {
  name: "sysml_state_action",
  description:
    "Add, change or remove the entry, do or exit action of a state, state definition or `exhibit state`, as the state node's menu in a State Transition View does. " +
    "`op: \"add\"` writes `entry action <name>;` (or `do action ...;`, `exit action ...;`) first in the body, `op: \"set\"` replaces the text of the existing action, `op: \"remove\"` deletes it. " +
    "`action` is a name (`initialize`, written as `action initialize`) or the text `action name` / `perform name`, on one line without `;` or braces. A state has at most one action of each kind; one with a body is changed in the text. " +
    "A state a usage only inherits is not changed from the usage (the error names the declaring definition). Saved at once, one undo step. Refused for files with syntax errors and in an untrusted workspace. " +
    "To add the start or done state use `sysml_create_element` with kind `start` (optional `target`, the state it leads into) or `done`; to add a transition use `sysml_create_relationship` with kind `transition`.",
  inputSchema: {
    type: "object",
    properties: {
      state: { type: "string", minLength: 1, description: "Qualified name of the state." },
      kind: { type: "string", enum: ["entry", "do", "exit"], description: "Which action." },
      op: { type: "string", enum: ["add", "set", "remove"], description: "add, set or remove." },
      action: { type: "string", description: "The action, a name or `action name`; not for remove." },
    },
    required: ["state", "kind", "op"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const t = locate(ctx, ed, input.state as string, "state");
    const op = input.op as "add" | "set" | "remove";
    const kind = input.kind as "entry" | "do" | "exit";
    if (op !== "remove" && (typeof input.action !== "string" || input.action.trim() === "")) throw new ToolError(`\`op: "${op}"\` needs \`action\`.`);
    const r = ok(await ed.service.stateAction(t, op, kind, typeof input.action === "string" ? input.action : undefined));
    return summary(ctx, r, { state: input.state, kind, op, ...(typeof input.action === "string" && op !== "remove" ? { action: input.action } : {}) });
  },
};

export const stateToolDefinitions: readonly ToolDefinition[] = [stateAction];
