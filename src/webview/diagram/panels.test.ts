import { describe, expect, it } from "vitest";
import { clampWidth, dragWidth, initialHidden, MAX_WIDTH, mergeUser, MIN_CANVAS, MIN_WIDTH, stepWidth, userView, widthOf } from "./panels.js";

describe("panel widths (D199)", () => {
  it("clamp to the limits and to 40% of a narrow window", () => {
    expect(clampWidth("palette", 10, 1280)).toBe(MIN_WIDTH.palette);
    expect(clampWidth("props", 9999, 1280)).toBe(MAX_WIDTH.props);
    expect(clampWidth("props", 9999, 600)).toBe(240);
    expect(clampWidth("props", 100, 200)).toBe(MIN_WIDTH.props);
  });
  it("use the default without a choice and the choice when there is one", () => {
    expect(widthOf({}, "palette", 1280)).toBe(142);
    expect(widthOf({}, "props", 1280)).toBe(250);
    expect(widthOf({ propsW: 300 }, "props", 1280)).toBe(300);
  });
  it("the arrow that grows a panel points away from its edge's side", () => {
    expect(stepWidth("palette", 128, "ArrowRight", false, 1280)).toBe(144);
    expect(stepWidth("palette", 128, "ArrowLeft", false, 1280)).toBe(112);
    expect(stepWidth("props", 250, "ArrowLeft", false, 1280)).toBe(266);
    expect(stepWidth("props", 250, "ArrowRight", true, 1280)).toBe(MIN_WIDTH.props);
  });
  it("Home and End go to the smallest and largest width; other keys are not the separator's", () => {
    expect(stepWidth("props", 250, "Home", false, 1280)).toBe(MIN_WIDTH.props);
    expect(stepWidth("props", 250, "End", false, 1280)).toBe(MAX_WIDTH.props);
    expect(stepWidth("props", 250, "ArrowUp", false, 1280)).toBeUndefined();
    expect(stepWidth("props", 250, "Tab", false, 1280)).toBeUndefined();
  });
  it("a drag to the right grows the palette and shrinks Properties", () => {
    expect(dragWidth("palette", 128, 40, 1280)).toBe(168);
    expect(dragWidth("props", 250, 40, 1280)).toBe(210);
    expect(dragWidth("props", 250, -40, 1280)).toBe(290);
  });
});

describe("panels at opening (D199)", () => {
  it("leave both in a wide window", () => {
    expect(initialHidden({}, 1280)).toEqual({ palette: false, props: false });
  });
  it("hide Properties first, then the palette, while less than the minimum canvas is left", () => {
    expect(initialHidden({}, 700)).toEqual({ palette: false, props: true });
    expect(initialHidden({}, 500)).toEqual({ palette: true, props: true });
    // 640 px, as 1280 at 200% zoom: 640 - 16 - 150 - 258 = 216 free, so Properties goes; the palette leaves 474.
    const h = initialHidden({}, 640);
    expect(h.props).toBe(true);
    expect(h.palette).toBe(false);
    expect(640 - 16 - 150).toBeGreaterThanOrEqual(MIN_CANVAS);
  });
  it("keep the choice of the user, whatever the room", () => {
    expect(initialHidden({ propsHidden: false, paletteHidden: false }, 500)).toEqual({ palette: false, props: false });
    expect(initialHidden({ propsHidden: false, paletteHidden: false }, 320)).toEqual({ palette: false, props: true }); // they would cover each other
    expect(initialHidden({ propsHidden: true }, 1280)).toEqual({ palette: false, props: true });
  });
});

describe("panel choices of the user (D199)", () => {
  it("the user keeps the widths and the hidden panels; showing a panel in a narrow window holds for that view only", () => {
    expect(userView({ paletteHidden: true, propsHidden: false, propsW: 300 })).toEqual({ paletteHidden: true, propsW: 300 });
  });
  it("another diagram and a restart start with them, and still leave room for the canvas", () => {
    const v = mergeUser({}, userView({ paletteHidden: false, propsHidden: false, propsW: 300 }));
    expect(v).toEqual({ propsW: 300 });
    expect(initialHidden(v, 640).props).toBe(true);
    expect(mergeUser({}, { paletteHidden: true })).toEqual({ paletteHidden: true });
  });
  it("an open view follows a panel hidden or shown elsewhere, and keeps one it shows on purpose", () => {
    expect(mergeUser({ propsHidden: false }, { propsHidden: true }).propsHidden).toBe(true);
    expect(mergeUser({ propsHidden: true }, {}).propsHidden).toBeUndefined();
    expect(mergeUser({ propsHidden: false }, {}).propsHidden).toBe(false);
  });
});
