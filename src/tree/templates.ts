/** Bundled file templates for "New from Template" (design D118, #65). Pure: no `vscode`. */

export interface FileTemplate {
  id: string;
  label: string;
  description: string;
  /** The file text; `{{name}}` is replaced by the package name. */
  text: string;
}

export const FILE_TEMPLATES: readonly FileTemplate[] = [
  { id: "empty", label: "Empty package", description: "A package with a doc comment", text: "package {{name}} {\n  doc /* {{name}} */\n}\n" },
  {
    id: "structure",
    label: "System structure",
    description: "A system definition with parts, ports and an interface",
    text: "package {{name}} {\n  part def System {\n    part subsystem : Subsystem;\n    port external : ExternalPort;\n  }\n  part def Subsystem;\n  port def ExternalPort;\n}\n",
  },
  {
    id: "requirements",
    label: "Requirements",
    description: "A requirement definition and two requirements",
    text: "package {{name}} {\n  requirement def Need {\n    doc /* A statement the system shall satisfy. */\n  }\n  requirement performance : Need {\n    doc /* The system shall meet its performance target. */\n  }\n  requirement safety : Need {\n    doc /* The system shall be safe to operate. */\n  }\n}\n",
  },
  {
    id: "behavior",
    label: "Behavior",
    description: "An action definition with two steps",
    text: "package {{name}} {\n  action def Mission {\n    action start;\n    action finish;\n    first start then finish;\n  }\n}\n",
  },
];

/** A valid package name from a file name: `my-model.sysml` becomes `my_model`; a leading digit gets an underscore. */
export function packageNameFor(fileName: string): string {
  const base = fileName.replace(/\.sysml$/i, "").replace(/[^A-Za-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
  if (!base) return "Model";
  return /^[0-9]/.test(base) ? `_${base}` : base;
}

/** The text of a template with `packageName` as the name of its package. */
export function templateText(t: FileTemplate, packageName: string): string {
  return t.text.replace(/\{\{name\}\}/g, packageName);
}

/** A package name from `base` that `taken` does not report as used: `Model`, `Model2`, `Model3`, ... */
export function freePackageName(base: string, taken: (name: string) => boolean): string {
  if (!taken(base)) return base;
  for (let n = 2; n < 10000; n++) if (!taken(base + n)) return base + n;
  return base;
}
