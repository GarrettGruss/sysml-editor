import { describe, expect, it } from "vitest";
import { describeWebviewMessage } from "./logger";

describe("describeWebviewMessage", () => {
  it("names type, intent kind and ids only", () => {
    expect(describeWebviewMessage({ type: "model", intent: { kind: "connect", sourceId: "A", targetId: "B", name: "secret text" } })).toBe("model/connect A B");
  });
  it("limits ids and truncates long ones", () => {
    expect(describeWebviewMessage({ type: "selection", ids: ["a", "b", "c", "d", "e", "f"] })).toContain("+2 more");
    expect(describeWebviewMessage({ type: "hover", id: "x".repeat(100) }).length).toBeLessThan(80);
  });
  it("does not leak cell values", () => {
    expect(describeWebviewMessage({ type: "intent", intent: { type: "setCell", qn: "M::R", value: "private" } })).toBe("intent/setCell M::R");
  });
  it("tolerates junk", () => {
    expect(describeWebviewMessage(null)).toBe("(invalid message)");
  });
});
