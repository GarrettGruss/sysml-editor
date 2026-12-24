import { describe, expect, it } from "vitest";
import { workspaceUris } from "../tree/tree-model.js";
import { rootCandidates } from "../dodaf/command-flow.js";
import { ServerIndex, type ServerDocumentDto } from "./server-index.js";
import { layoutNotice, namedProjects, isDependencyUri, affectsServerOptions, bundledLibraries, dependencyFolders, initArgs, initExtensionLines, initFailure, initializationOptions, resolveLibraryPaths, severalProjects } from "./project-options.js";

describe("project options", () => {
  it("passes exclude, library paths, bundled folders and noProject to the server", () => {
    const o = initializationOptions({ exclude: ["a/**"], libraryPaths: ["libs", "/abs"], ignoreManifest: true }, { reverseRequests: true, trusted: false }, "/ext", "/w", (p) => p === "/ext/dist/resources/dodaf");
    expect(o).toEqual({ reverseRequests: true, trusted: false, exclude: ["a/**"], libraryPaths: ["/w/libs", "/abs"], bundledLibraries: { dodaf: "/ext/dist/resources/dodaf" }, noProject: true });
  });
  it("omits noProject by default and falls back to the development resources folder", () => {
    const o = initializationOptions({ exclude: [], libraryPaths: [], ignoreManifest: false }, { reverseRequests: true, trusted: true }, "/ext", undefined, (p) => p.startsWith("/ext/resources"));
    expect(o.noProject).toBeUndefined();
    expect(o.bundledLibraries).toEqual({ dodaf: "/ext/resources/dodaf", "nasa-se": "/ext/resources/nasa-se" });
  });
  it("resolves library paths", () => {
    expect(resolveLibraryPaths([" ", "x"], "/w")).toEqual(["/w/x"]);
    expect(bundledLibraries("/e", () => false)).toEqual({});
  });
  it("restarts only for the settings the server reads at initialization", () => {
    expect(affectsServerOptions((k) => k === "sysml.libraryPaths")).toBe(true);
    expect(affectsServerOptions((k) => k === "sysml.trace.server")).toBe(false);
    expect(affectsServerOptions((k) => k === "sysml.inlayHints")).toBe(true);
  });
  it("lists dependency folders once", () => {
    expect(dependencyFolders({ projects: [{ root: "/a", dependencies: [{ name: "x", version: "1", source: "path", root: "/l" }, { name: "d", version: "2", source: "bundled", root: null }] }, { root: "/b", dependencies: [{ name: "x", version: "1", source: "path", root: "/l" }] }] })).toEqual(["/l"]);
    expect(dependencyFolders(undefined)).toEqual([]);
  });
  it("leaves the roots of open projects out of the read-only dependency folders", () => {
    const reply = { projects: [{ root: "/w/app", dependencies: [{ name: "lib", version: "1", source: "path", root: "/w/lib" }, { name: "x", version: "1", source: "path", root: "/ext/x" }] }, { root: "/w/lib", dependencies: [] }] };
    // Not divided: every path dependency is read-only, as before.
    expect(dependencyFolders(reply)).toEqual(["/w/lib", "/ext/x"]);
    expect(dependencyFolders({ ...reply, models: [{ name: "app", root: "/w/app" }, { name: "lib", root: "/w/lib" }] })).toEqual(["/ext/x"]);
  });
  it("asks for several projects only when told to, in one place", () => {
    const has = (f: string) => f !== "/w/plain";
    expect(severalProjects(true, ["/w/a", "/w/b"], has)).toBe(true);
    expect(severalProjects(true, ["/w/a"], has)).toBe(false);
    expect(severalProjects(true, ["/w/a", "/w/plain"], has)).toBe(false);
    expect(severalProjects(true, [], has)).toBe(false);
    expect(severalProjects(false, ["/w/a", "/w/b"], has)).toBe(false);
    const dirs: Record<string, string[]> = { "/w": ["/w/app", "/w/lib", "/w/node_modules", "/w/plain"], "/w/plain": ["/w/plain/deep"] };
    const nested = (f: string) => (dirs[f] ?? []).filter((d) => !d.endsWith("node_modules"));
    expect(severalProjects(true, ["/w"], (f) => f === "/w/app" || f === "/w/lib", nested)).toBe(true);
    expect(severalProjects(true, ["/w"], (f) => f === "/w/app", nested)).toBe(false);
    expect(severalProjects(true, ["/w"], (f) => f === "/w/app" || f === "/w/plain/deep", nested)).toBe(true);
    const base = { exclude: [], libraryPaths: [], ignoreManifest: false };
    expect(initializationOptions(base, { reverseRequests: true, trusted: true }, "/e", undefined, () => false)).not.toHaveProperty("projects");
    expect(initializationOptions({ ...base, projects: true }, { reverseRequests: true, trusted: true }, "/e", undefined, () => false)).toMatchObject({ projects: true });
  });
  it("builds the init arguments", () => {
    expect(initArgs("/p", "n", true)).toEqual(["init", "/p", "--name", "n", "--from-folder", "--format", "json"]);
    expect(initArgs("/p", "", false)).toEqual(["init", "/p", "--format", "json"]);
  });
});

describe("dependency documents in the extension index (#704)", () => {
  const rng = { start: { offset: 0, line: 0, column: 0 }, end: { offset: 1, line: 0, column: 0 } };
  const pkg = (uri: string): ServerDocumentDto => ({ uri, library: false, text: "package DoDAF {}", errors: [], roots: [0], elements: [{
    kind: "package", isDefinition: false, isUsage: false, isReference: false, name: "DoDAF", shortName: null, nameImplicit: false, qualifiedName: "DoDAF", owner: null, members: [],
    types: [], typeNames: [], typeConjugated: [], payloadTypes: [], specializes: [], subsets: [], redefines: [], references: [], ends: [], multiplicity: null, direction: null,
    visibility: null, aliasFor: null, importInfo: null, documentation: null, range: rng, nameRange: null, shortNameRange: null, bodyRange: null, expressionRefs: [], scopeNames: [], resolved: {},
  }] } as ServerDocumentDto);
  const find = async (uri: string, include: (k: string) => boolean) => {
    const ix = new ServerIndex({ request: <T,>() => Promise.resolve({ revision: 1, documents: [pkg(uri)], missing: [] } as T), onChanged: () => () => undefined }, { key: (u) => u, include });
    await ix.ready;
    return ix.findByQualifiedName("DoDAF").some((e) => e.kind === "package");
  };
  // The workspace filter: only file: documents inside the workspace (the old behaviour refused the dependency package).
  const workspaceOnly = (k: string) => k.startsWith("file:///w/");
  const withDeps = (k: string) => workspaceOnly(k) || isDependencyUri(k, !k.startsWith("file:///w/") ? false : true);
  it("keeps bundled and out-of-workspace dependency files", async () => {
    for (const uri of ["sysml-dependency:///dodaf/DoDAF.sysml", "file:///home/u/.vscode/extensions/x/dist/resources/dodaf/DoDAF.sysml"]) {
      expect(await find(uri, workspaceOnly)).toBe(false);
      expect(await find(uri, withDeps)).toBe(true);
    }
  });
  it("does not widen the filter for workspace files", () => {
    expect(isDependencyUri("file:///w/a.sysml", true)).toBe(false);
    expect(isDependencyUri("file:///x/a.txt", false)).toBe(false);
  });
  it("marks dependency documents read-only and keeps them out of the workspace listings", async () => {
    const dep = "sysml-dependency:///dodaf/DoDAF.sysml";
    const ws = "file:///w/m.sysml";
    const ix = new ServerIndex({ request: <T,>() => Promise.resolve({ revision: 1, documents: [pkg(dep), { ...pkg(ws), elements: [{ ...pkg(ws).elements[0]!, name: "M", qualifiedName: "M" }] }], missing: [] } as T), onChanged: () => () => undefined },
      { key: (u) => u, include: withDeps, dependency: (k) => isDependencyUri(k, k.startsWith("file:///w/")), readDisk: (k) => { if (k.startsWith("sysml-dependency:")) throw new Error("read " + k); return Promise.resolve(undefined); } });
    await ix.ready;
    expect(ix.isReadOnly(dep)).toBe(true);
    expect(ix.isReadOnly(ws)).toBe(false);
    expect(ix.findByQualifiedName("DoDAF")).toHaveLength(1);
    expect(workspaceUris(ix)).toEqual([ws]);
    expect(rootCandidates(ix)).toEqual(["M"]);
    await ix.settled(200, true);
  });
});

import { defaultProjectName } from "./project-options.js";
describe("defaultProjectName", () => {
  it("makes a valid name from a folder name", () => {
    expect(defaultProjectName("My Model (v2)")).toBe("my-model-v2");
    expect(defaultProjectName("___")).toBe("project");
    expect(defaultProjectName("app")).toBe("app");
  });
});

describe("inlay hint options", () => {
  it("are passed to the server when given", () => {
    const hints = { inheritedTypes: true, implicitSpecializations: false, defaultMultiplicities: true, resolvedReferences: true };
    const o = initializationOptions({ exclude: [], libraryPaths: [], ignoreManifest: false, inlayHints: hints }, { reverseRequests: true, trusted: true }, "/ext", undefined, () => false);
    expect(o.inlayHints).toEqual(hints);
  });
});

describe("namedProjects", () => {
  it("lists projects and dependencies by manifest name, a folder once, and a project without a name by its folder", () => {
    const dep = (name: string, root: string | null) => ({ name, version: "0.1.0", source: "path", root });
    expect(namedProjects({ projects: [
      { root: "/w/app", name: "app", dependencies: [dep("lib", "/w/lib-checkout"), dep("dodaf", null), dep("far", "/x/far-1")] },
      { root: "/w/lib-checkout", name: "lib", dependencies: [] },
      { root: "/w/plain", name: null, dependencies: [] },
    ] })).toEqual([{ root: "/w/app", name: "app" }, { root: "/w/lib-checkout", name: "lib" }, { root: "/w/plain", name: "plain" }, { root: "/x/far-1", name: "far" }]);
    expect(namedProjects(undefined)).toEqual([]);
  });
});

describe("layoutNotice", () => {
  it("asks once when a manifest makes a second project, not at the start, not again, and not on the way back", () => {
    const manifests = new Set(["/w/lib"]);
    let asked = 0;
    const now = () => severalProjects(true, ["/w/lib", "/w/app"], (f) => manifests.has(f));
    const check = layoutNotice(now(), now, () => void asked++);
    check();
    expect(asked).toBe(0);
    manifests.add("/w/app");
    check();
    check();
    expect(asked).toBe(1);
    manifests.delete("/w/app");
    check();
    expect(asked).toBe(1);
    manifests.add("/w/app");
    check();
    expect(asked).toBe(2);
  });
  it("asks when a deleted manifest leaves one project", () => {
    let several = true, asked = 0;
    const check = layoutNotice(true, () => several, () => void asked++);
    several = false;
    check();
    expect(asked).toBe(1);
  });
});

describe("initExtensionLines", () => {
  it("lists what the extensions changed and skips what was done", () => {
    const out = JSON.stringify({ data: { extensions: [{ name: "physical", steps: [{ kind: "table", target: "physical", action: "update" }] }, { name: "x", steps: [{ kind: "file", target: "a.md", action: "unchanged" }, { kind: "file", target: "b.md", action: "differs" }] }] } });
    expect(initExtensionLines(out)).toEqual(["physical: added [physical] to sysml.toml", "x: kept b.md (it differs from what init writes)"]);
  });
  it("is empty for text that is not the answer", () => {
    expect(initExtensionLines("oops")).toEqual([]);
    expect(initExtensionLines("null")).toEqual([]);
    expect(initExtensionLines('{"data":{"extensions":3}}')).toEqual([]);
  });
});

describe("initFailure", () => {
  it("takes the error of the JSON answer, else stderr, else the message", () => {
    expect(initFailure('{"error":"sysml.toml already exists"}', "", "Command failed")).toBe("sysml.toml already exists");
    expect(initFailure("", "error: unexpected argument\n", "Command failed")).toBe("error: unexpected argument");
    expect(initFailure("", "", "spawn sysml ENOENT")).toBe("spawn sysml ENOENT");
    expect(initFailure("null", "", "m")).toBe("m");
  });
});
