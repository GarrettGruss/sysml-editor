import { expect, test } from "vitest";
import { ModelIndex } from "./index.js";

test("an unnamed redefinition takes the redefined feature's name", () => {
  const ix = new ModelIndex();
  ix.setDocument(
    "file:///w/a.sysml",
    "package P { part def Engine; part def Aircraft { part engines : Engine[2]; } part tail01 : Aircraft { part :>> engines : Engine[4]; } }\n",
  );
  const el = ix.findByQualifiedName("P::tail01::engines")[0];
  expect(el).toBeDefined();
  expect(el!.name).toBe("engines");
});
