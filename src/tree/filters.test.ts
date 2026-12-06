import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import {
  DEFAULT_TREE_FILTERS, LIBRARIES_ID, LIBRARIES_STANDARD_ID, LIBRARIES_USER_ID, hideLibraryNodes, libraryFolderUris, libraryKind, librariesChildren, librariesContent, librariesParent, librariesRoot, readTreeFilters,
} from "./filters.js";
import { rootNodes, setMembershipsVisible, childNodes } from "./tree-model.js";
import { DEFAULT_TREE_OPTIONS } from "./options.js";

const ROOTS = [{ name: "app", uri: "file:///w/app" }, { name: "lib", uri: "file:///w/lib" }];

describe("tree filters", () => {
  test("settings are read with defaults", () => {
    expect(readTreeFilters((_k, d) => d)).toEqual(DEFAULT_TREE_FILTERS);
    expect(readTreeFilters((k, d) => (k === "tree.showStandardLibraries" ? (true as never) : d)).standardLibraries).toBe(true);
  });

  test("library folders resolve a workspace folder name or a path below one", () => {
    expect(libraryFolderUris(["my lib(v1)'x"], ROOTS)).toEqual(["file:///w/app/my%20lib%28v1%29%27x"]);
    expect(libraryFolderUris(["lib", "app/vendor/", "other"], ROOTS)).toEqual(["file:///w/lib", "file:///w/app/vendor", "file:///w/app/other"]);
    expect(libraryKind("file:///w/lib/a.sysml", ["file:///w/lib"])).toBe("user");
    expect(libraryKind("file:///w/library2/a.sysml", ["file:///w/lib"])).toBeUndefined();
    expect(libraryKind("sysml-library:/x.sysml", [])).toBe("standard");
  });

  test("the Libraries category lists standard and user libraries by toggle", () => {
    const uris = ["file:///w/app/a.sysml", "file:///w/lib/l.sysml", "sysml-library:/Std.sysml"];
    const all = { ...DEFAULT_TREE_FILTERS, standardLibraries: true };
    const c = librariesContent(uris, ["file:///w/lib"], all);
    expect(c).toEqual({ standard: ["sysml-library:/Std.sysml"], user: ["file:///w/lib/l.sysml"] });
    const root = librariesRoot(c)!;
    expect(root.id).toBe(LIBRARIES_ID);
    expect(librariesChildren(root, c).map((n) => n.id)).toEqual([LIBRARIES_STANDARD_ID, LIBRARIES_USER_ID]);
    expect(librariesChildren({ id: LIBRARIES_USER_ID, uri: "", kind: "libraries" }, c).map((n) => n.uri)).toEqual(["file:///w/lib/l.sysml"]);
    expect(librariesParent("file:///w/lib/l.sysml", ["file:///w/lib"])?.id).toBe(LIBRARIES_USER_ID);
    expect(librariesContent(uris, ["file:///w/lib"], { ...all, userLibraries: false }).user).toEqual([]);
    expect(librariesRoot(librariesContent(uris, [], DEFAULT_TREE_FILTERS))).toBeUndefined();
  });

  test("library folders leave the folder tree", () => {
    const nodes = [{ id: "file:///w/lib", uri: "file:///w/lib", kind: "folder" as const }, { id: "file:///w/app", uri: "file:///w/app", kind: "folder" as const }];
    expect(hideLibraryNodes(nodes, ["file:///w/lib"]).map((n) => n.uri)).toEqual(["file:///w/app"]);
  });

  test("memberships and root namespaces toggles change what a file shows", () => {
    const index = new ModelIndex();
    index.setDocument("file:///w/app/m.sysml", "package P { private import ScalarValues::*; part def A; }");
    try {
      const file = rootNodes(index)[0]!;
      expect(childNodes(index, file)).toHaveLength(1);
      setMembershipsVisible(true);
      expect(childNodes(index, file).length).toBe(2);
    } finally {
      setMembershipsVisible(false);
    }
    expect(rootNodes(index, { ...DEFAULT_TREE_OPTIONS, rootNamespaces: false })).toHaveLength(1);
  });
});
