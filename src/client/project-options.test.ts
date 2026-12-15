import { describe, expect, it } from "vitest";
import { affectsServerOptions, bundledLibraries, dependencyFolders, initArgs, initializationOptions, resolveLibraryPaths } from "./project-options.js";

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
    expect(affectsServerOptions((k) => k === "sysml.core")).toBe(false);
  });
  it("lists dependency folders once", () => {
    expect(dependencyFolders({ projects: [{ root: "/a", dependencies: [{ name: "x", version: "1", source: "path", root: "/l" }, { name: "d", version: "2", source: "bundled", root: null }] }, { root: "/b", dependencies: [{ name: "x", version: "1", source: "path", root: "/l" }] }] })).toEqual(["/l"]);
    expect(dependencyFolders(undefined)).toEqual([]);
  });
  it("builds the init arguments", () => {
    expect(initArgs("/p", "n", true)).toEqual(["init", "/p", "--name", "n", "--from-folder"]);
    expect(initArgs("/p", "", false)).toEqual(["init", "/p"]);
  });
});
