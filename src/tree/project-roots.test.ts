import { describe, expect, it } from "vitest";
import { projectNames, treeRoots } from "./project-roots.js";

const key = (r: string) => "file://" + r;
const folders = [{ name: "ws", uri: "file:///ws" }];

describe("treeRoots", () => {
  it("keeps the workspace folders with one project", () => {
    expect(treeRoots(folders, [{ name: "A", root: "/ws" }], key)).toEqual(folders);
    expect(treeRoots(folders, [], key)).toEqual(folders);
  });
  it("makes one node per project, named by manifest or folder", () => {
    const r = treeRoots(folders, [{ name: "Alpha", root: "/ws/a" }, { name: null, root: "/ws/b" }], key);
    expect(r).toEqual([{ name: "Alpha", uri: "file:///ws/a" }, { name: "b", uri: "file:///ws/b" }, { name: "ws", uri: "file:///ws" }]);
  });
  it("leaves out a workspace folder that holds nothing but the projects", () => {
    const list = [{ name: "A", root: "/ws/a" }, { name: "B", root: "/ws/b" }];
    expect(treeRoots(folders, list, key, () => false).map((r) => r.name)).toEqual(["A", "B"]);
  });
  it("adds the folder when two names are equal", () => {
    expect(projectNames([{ name: "P", root: "/x/a" }, { name: "P", root: "/x/b" }])).toEqual(["P (x/a)", "P (x/b)"]);
  });
  it("drops a workspace folder that is a project root", () => {
    expect(treeRoots(folders, [{ name: "A", root: "/ws" }, { name: "B", root: "/ws/b" }], key).map((r) => r.uri)).toEqual(["file:///ws", "file:///ws/b"]);
  });
});
