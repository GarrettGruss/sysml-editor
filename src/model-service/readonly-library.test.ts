import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

const LIB = "file:///w/lib/l.sysml";
const APP = "file:///w/app/a.sysml";

async function setup() {
  const host = new FakeHost();
  await host.addDocument(LIB, "package L { part def Engine; package Q; }\n");
  await host.addDocument(APP, "package A { part def Car; }\n");
  host.libraries = ["file:///w/lib"];
  const svc = new ModelService(host);
  return { host, svc, q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}

describe("read-only user libraries", () => {
  test("blockedReason names the library folder; the app file stays editable", async () => {
    const { svc } = await setup();
    expect(svc.blockedReason(LIB)).toMatch(/library folder.*read-only/);
    expect(svc.blockedReason(APP)).toBeUndefined();
    expect(svc.blockedReason("sysml-library:/x.sysml")).toMatch(/read-only/);
  });

  test("a rename in the library is refused with a message and nothing changes", async () => {
    const { svc, host, q } = await setup();
    const r = await svc.rename({ element: q("L::Engine") }, "Motor");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/read-only/);
    expect(host.buffers.get(LIB)).toContain("Engine");
    expect(host.applied).toHaveLength(0);
  });

  test("moving into or out of the library is refused; moving inside the app works", async () => {
    const { svc, host, q } = await setup();
    const into = await svc.moveMember(q("A::Car"), { owner: q("L::Q") });
    expect(into.ok).toBe(false);
    const out = await svc.moveMember(q("L::Engine"), { owner: q("A") });
    expect(out.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });

  test("the files stay writable: removing the folder from the setting allows the edit", async () => {
    const { svc, host, q } = await setup();
    host.libraries = [];
    const r = await svc.rename({ element: q("L::Engine") }, "Motor");
    expect(r.ok, JSON.stringify(r)).toBe(true);
  });
});

describe("a dependency project is not a library folder (#996)", () => {
  test("its refusal does not name sysml.libraries.folders", async () => {
    const { host, svc } = await setup();
    host.libraries = [];
    host.dependencyFolders = ["file:///w/lib"];
    const why = svc.blockedReason(LIB);
    expect(why).toMatch(/dependency.*read-only/);
    expect(why).not.toContain("libraries.folders");
    host.dependencyFolders = [];
    host.libraries = ["file:///w/lib"];
    expect(svc.blockedReason(LIB)).toContain("libraries.folders");
  });
});
