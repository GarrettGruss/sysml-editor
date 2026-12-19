import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { FILE_TEMPLATES, freePackageName, packageNameFor, templateText } from "./templates.js";

describe("file templates", () => {
  it("derive a valid package name from the file name", () => {
    expect(packageNameFor("my-model.sysml")).toBe("my_model");
    expect(packageNameFor("1st.sysml")).toBe("_1st");
    expect(packageNameFor("..sysml")).toBe("Model");
  });
  it("picks a package name that is not taken yet", () => {
    const used = new Set(["Model", "Model2"]);
    expect(freePackageName("Model", (n) => used.has(n))).toBe("Model3");
    expect(freePackageName("Fresh", (n) => used.has(n))).toBe("Fresh");
  });
  it.each(FILE_TEMPLATES.map((t) => [t.id, t] as const))("%s parses without errors and declares the package", async (_id, t) => {
    const ix = await modelOf({ "file:///w/x.sysml": templateText(t, "Demo") }, { library: false });
    expect(ix.getDocument("file:///w/x.sysml")!.errors).toHaveLength(0);
    expect(ix.findByQualifiedName("Demo")).toHaveLength(1);
  });
});
