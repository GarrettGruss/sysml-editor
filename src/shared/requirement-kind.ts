/** Whether an element kind is a requirement usage or definition. No `vscode`, no model imports. */
export const isRequirement = (e: { readonly kind: string }): boolean => e.kind === "requirement" || e.kind === "requirement def";
