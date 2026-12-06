import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { FILE_TEMPLATES, packageNameFor, templateText } from "./templates.js";

describe("file templates", () => {
  it("derive a valid package name from the file name", () => {
    expect(packageNameFor("my-model.sysml")).toBe("my_model");
    expect(packageNameFor("1st.sysml")).toBe("_1st");
    expect(packageNameFor("..sysml")).toBe("Model");
  });
  it.each(FILE_TEMPLATES.map((t) => [t.id, t] as const))("%s parses without errors and declares the package", (_id, t) => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/x.sysml", templateText(t, "Demo.sysml"));
    expect(ix.getDocument("file:///w/x.sysml")!.errors).toHaveLength(0);
    expect(ix.findByQualifiedName("Demo")).toHaveLength(1);
  });
});
