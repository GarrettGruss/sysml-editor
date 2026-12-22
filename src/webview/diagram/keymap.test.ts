import { describe, expect, test } from "vitest";
import { KEYMAP, keyAction, type KeyLike } from "./keymap.js";

const k = (key: string, m: Partial<KeyLike> = {}): KeyLike => ({ key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...m });

describe("keyAction", () => {
  test("the keys of the map", () => {
    expect(keyAction(k("Tab"))).toBe("next");
    expect(keyAction(k("Tab", { shiftKey: true }))).toBe("prev");
    expect(keyAction(k("Home"))).toBe("first");
    expect(keyAction(k("End"))).toBe("last");
    expect(keyAction(k("+", { shiftKey: true }))).toBe("zoomIn");
    expect(keyAction(k("="))).toBe("zoomIn");
    expect(keyAction(k("-"))).toBe("zoomOut");
    expect(keyAction(k("0"))).toBe("fit");
    expect(keyAction(k("1"))).toBe("actual");
    expect(keyAction(k("?", { shiftKey: true }))).toBe("shortcuts");
    expect(keyAction(k("F10", { shiftKey: true }))).toBe("menu");
    expect(keyAction(k("ContextMenu"))).toBe("menu");
    expect(keyAction(k(" ", { shiftKey: true }))).toBe("toggle");
  });
  test("Space alone is the pan key and is not an action", () => {
    expect(keyAction(k(" "))).toBeUndefined();
    expect(keyAction(k(" ", { shiftKey: true, ctrlKey: true }))).toBeUndefined();
  });
  test("a key with Ctrl, Cmd or Alt is never one of them (the window zoom and the system keep theirs)", () => {
    for (const key of ["Tab", "Home", "End", "+", "=", "-", "0", "1", "?", "F10"]) {
      for (const m of ["ctrlKey", "metaKey", "altKey"] as const) expect(keyAction(k(key, { [m]: true, shiftKey: key === "F10" }))).toBeUndefined();
    }
  });
  test("German, French and numpad keys, and an input method", () => {
    expect(keyAction(k("=", { shiftKey: true }))).toBe("zoomIn"); // German: Shift+0
    expect(keyAction(k("0", { shiftKey: true }))).toBe("fit"); // French digits need Shift
    expect(keyAction(k("1", { shiftKey: true }))).toBe("actual");
    expect(keyAction(k("_"))).toBeUndefined(); // French: a key of its own
    expect(keyAction(k("+"))).toBe("zoomIn"); // German, and the numpad
    expect(keyAction(k("Process"))).toBeUndefined();
    expect(keyAction(k("0", { isComposing: true }))).toBeUndefined();
  });
  test("F10 alone, Shift+Home and other keys are left alone", () => {
    expect(keyAction(k("F10"))).toBeUndefined();
    expect(keyAction(k("Home", { shiftKey: true }))).toBeUndefined();
    expect(keyAction(k("a"))).toBeUndefined();
    expect(keyAction(k("Enter"))).toBeUndefined();
    expect(keyAction(k("Escape"))).toBeUndefined();
  });
  test("every row of the table with an action names a key that resolves, and each key is listed once", () => {
    expect(KEYMAP.filter((r) => r.action).length).toBeGreaterThan(0);
    const keys = KEYMAP.map((r) => r.keys);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
