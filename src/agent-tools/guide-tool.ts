import { SKILLS } from "../skills/bundle.generated.js";
import type { ToolDefinition } from "./types.js";

const topics = SKILLS.map((s) => s.name);

export const guideTool: ToolDefinition = {
  name: "sysml_guide",
  description:
    "Return the usage guide (a skill) for a kind of SysML Editor work. Call it before DoDAF generation, diagram or requirements work, UI testing or teaching, and whenever unsure how to use the sysml_* tools. " +
    "`topic` is one of: " + SKILLS.map((s) => `${s.name} (${s.description})`).join("; ") + ". Without `topic` it lists the topics with their descriptions. Returns the guide as Markdown text.",
  inputSchema: {
    type: "object",
    properties: { topic: { type: "string", enum: topics, description: "The guide to return. Default: list the topics." } },
    additionalProperties: false,
  },
  readOnly: true,
  handler(input) {
    const topic = input["topic"] as string | undefined;
    if (topic === undefined) return { text: SKILLS.map((s) => `${s.name}: ${s.description}`).join("\n") };
    return { text: SKILLS.find((s) => s.name === topic)!.body };
  },
};
