/**
 * Where an artifact is (D273): its `path` starts at the folder of the SysML file that declares it. A path is refused when it is
 * not relative, or when it leaves the workspace folders. No `vscode`; URIs are strings.
 */

export type ArtifactTarget = { uri: string; html: boolean } | { error: string };

const normalize = (segments: string[]): string[] | undefined => {
  const out: string[] = [];
  for (const s of segments) {
    if (s === "" || s === ".") continue;
    if (s === "..") {
      if (!out.length) return undefined;
      out.pop();
    } else out.push(s);
  }
  return out;
};

/** `declUri`: the file with the artifact; `roots`: the URIs of the workspace folders. */
export function resolveArtifactPath(declUri: string, path: string, roots: readonly string[]): ArtifactTarget {
  if (path.trim() === "") return { error: "The artifact names no path." };
  if (path.startsWith("/") || path.startsWith("\\") || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(path) || path.includes("\\")) {
    return { error: `The path "${path}" is not relative to the SysML file. Only files of the workspace are opened.` };
  }
  let decl: URL;
  try {
    decl = new URL(declUri);
  } catch {
    return { error: "The file of the artifact has no usable address." };
  }
  const dir = decl.pathname.split("/").slice(0, -1);
  const segs = normalize([...dir, ...path.split("/").map((s) => encodeURIComponent(s))]);
  const inside = (r: string): boolean => {
    try {
      const root = new URL(r);
      if (root.protocol !== decl.protocol || root.host !== decl.host) return false;
      const base = normalize(root.pathname.split("/"));
      return !!segs && !!base && base.length <= segs.length && base.every((s, i) => s === segs[i]);
    } catch {
      return false;
    }
  };
  if (!segs || !roots.some(inside)) return { error: `The path "${path}" leaves the workspace. Only files of the workspace are opened.` };
  const target = new URL(declUri);
  target.pathname = "/" + segs.join("/");
  target.search = "";
  target.hash = "";
  return { uri: target.toString(), html: /\.html?$/i.test(path) };
}
