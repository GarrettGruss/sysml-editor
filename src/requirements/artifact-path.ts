/**
 * Where an artifact is (D273): its `path` starts at the folder of the SysML file that declares it. A path is refused when it is
 * not relative, or when it leaves the workspace folders, also through a link. No `vscode`; URIs are strings.
 */
import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import { relative, isAbsolute, sep } from "node:path";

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

/** The segments of a URI path as names, so that two spellings of one path (`%3A` and `:`, `C:` and `c:`) are equal. */
const names = (pathname: string): string[] =>
  pathname.split("/").map((s) => {
    const n = decodeURIComponent(s);
    return /^[A-Za-z]:$/.test(n) ? n.toLowerCase() : n;
  });

/**
 * Whether a file is outside every folder once links are followed (a link in the workspace may point anywhere). Paths of the
 * file system; a folder that is itself reached through a link counts with what it holds.
 */
export async function leavesByLink(file: string, folders: readonly string[]): Promise<boolean> {
  return outside(await realpath(file), folders);
}

/** The bytes of a file, read from the very path that was checked: a link that changes in between is not followed. Nothing when it is outside. */
export async function readInside(file: string, folders: readonly string[]): Promise<Uint8Array | undefined> {
  const real = await realpath(file);
  if (await outside(real, folders)) return undefined;
  const h = await open(real, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    return await h.readFile();
  } finally {
    await h.close();
  }
}

async function outside(real: string, folders: readonly string[]): Promise<boolean> {
  for (const f of folders) {
    const r = relative(await realpath(f).catch(() => f), real);
    if (r !== ".." && !r.startsWith(".." + sep) && !isAbsolute(r)) return false;
  }
  return true;
}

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
  let segs: string[] | undefined;
  try {
    // The path is a name of a file, not a URL: `%2e%2e` is a folder of that name, not a step up.
    segs = normalize([...names(decl.pathname).slice(0, -1), ...path.split("/")]);
  } catch {
    return { error: "The file of the artifact has no usable address." };
  }
  const inside = (r: string): boolean => {
    try {
      const root = new URL(r);
      if (root.protocol !== decl.protocol || root.host !== decl.host) return false;
      const base = normalize(names(root.pathname));
      return !!segs && !!base && base.length <= segs.length && base.every((s, i) => s === segs[i]);
    } catch {
      return false;
    }
  };
  if (!segs || !roots.some(inside)) return { error: `The path "${path}" leaves the workspace. Only files of the workspace are opened.` };
  const target = new URL(declUri);
  target.pathname = "/" + segs.map(encodeURIComponent).join("/");
  target.search = "";
  target.hash = "";
  return { uri: target.toString(), html: /\.html?$/i.test(path) };
}
