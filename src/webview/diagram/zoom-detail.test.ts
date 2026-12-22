import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { FONT_SIZE, type Box } from "./geometry.js";
import { buildSvg } from "./svg.js";
import { fitName, freeRects, isLowDetail, MIN_NAME_PX, MIN_WHOLE_PX, nameOverlays, pieces, zoomBucket, HYSTERESIS } from "./zoom-detail.js";

const vm: ViewModel = {
  kind: "general", root: "P", edges: [], descriptions: true,
  nodes: [
    { id: "a", shape: "definition", label: "FlightControlSystem", keyword: "«part def»", resolved: true, compartments: [{ title: "attributes", lines: ["mass : Real"] }] },
    { id: "w", shape: "package", label: "Whole", resolved: true },
    { id: "c", shape: "usage", label: "child", resolved: true, parent: "w" },
  ],
};
const at = (w: number, h: number): Box[] => [{ x: 0, y: 0, w, h }];
const rel = new Map<string, Box>([["a", { x: 0, y: 0, w: 160, h: 90 }], ["w", { x: 200, y: 0, w: 300, h: 200 }], ["c", { x: 10, y: 60, w: 100, h: 50 }]]);

describe("less detail when zoomed out (#883)", () => {
  it("switches below a name of 7 px and back only past a gap, so that the wheel does not flicker", () => {
    const edge = MIN_NAME_PX / FONT_SIZE;
    expect(isLowDetail(edge * 0.99, false)).toBe(true);
    expect(isLowDetail(edge * 1.01, false)).toBe(false);
    expect(isLowDetail(edge * 1.05, true)).toBe(true);
    expect(isLowDetail(edge * (HYSTERESIS + 0.01), true)).toBe(false);
  });
  it("draws the name larger than before, inside its box, on at most three lines", () => {
    const fit = fitName("FlightControlSystem", "«part def»", at(160, 90), 0.3, measure)!;
    const size = Math.max(...fit.lines.filter((l) => !l.keyword).map((l) => l.size));
    expect(size).toBeGreaterThan(FONT_SIZE);
    expect(fit.lines.filter((l) => !l.keyword).length).toBeLessThanOrEqual(3);
    for (const l of fit.lines) {
      expect(l.y).toBeLessThanOrEqual(90);
      expect((measure(l.text, l.keyword ? "italic" : "bold") * l.size) / FONT_SIZE).toBeLessThanOrEqual(160);
    }
    expect(fit.truncated).toBe(false);
  });
  it("breaks after _ :: . - and spaces, and at a capital inside a word", () => {
    expect(pieces("src_requirements_document_model")).toEqual(["src_", "requirements_", "document_", "model"]);
    expect(pieces("Pkg::FlightHTTPServer2.x-y : T")).toEqual(["Pkg::", "Flight", "HTTP", "Server2.", "x-", "y : ", "T"]);
  });
  it("gives a long name the whole of a small box: larger than before on two lines, without the keyword", () => {
    const fit = fitName("src_requirements_document_model", "«part»", at(216, 46), 0.35, measure)!;
    expect(fit.lines.map((l) => l.text)).toEqual(["src_requirements_", "document_model"]);
    expect(fit.lines[0]!.size).toBeGreaterThan(FONT_SIZE * 1.4);
    expect(fit.truncated).toBe(false);
  });
  it("cuts a name in the middle only when the whole one would be unreadable, and keeps it when nothing readable fits", () => {
    const k = 0.2, name = "An extremely long name that cannot possibly fit into this small box at all";
    const fit = fitName(name, undefined, at(170, 90), k, measure)!;
    expect(fit.truncated).toBe(true);
    expect(fit.lines.at(-1)!.text).toMatch(/\u2026.*l$/);
    for (const l of fit.lines) {
      expect(l.size * k).toBeGreaterThanOrEqual(MIN_NAME_PX - 1e-9);
      expect((measure(l.text, "bold") * l.size) / FONT_SIZE).toBeLessThanOrEqual(170);
      expect(l.y).toBeLessThanOrEqual(90);
    }
    const whole = fitName("FlightControlSystem", undefined, at(160, 40), 0.1, measure)!;
    expect(whole.truncated).toBe(false);
    expect(whole.lines[0]!.size * 0.1).toBeLessThan(MIN_WHOLE_PX);
    expect(fitName("X", undefined, at(6, 6), 0.2, measure)).toBeUndefined();
  });
  it("keeps names clear of the marker, the pins on the border, the pin mark and the icon", () => {
    const n = (id: string, over: object = {}) => ({ id, shape: "usage" as const, label: "core : SysmlCore", resolved: true, ...over });
    const box: Box = { x: 100, y: 100, w: 130, h: 50 }, port: Box = { x: 160, y: 93, w: 14, h: 14 };
    const v: ViewModel = { kind: "interconnection", root: "P", edges: [], descriptions: true, icons: true, nodes: [n("a", { pinned: true }), n("p", { shape: "port", attachedTo: "a" })] };
    const svg = nameOverlays(v, new Map([["a", box], ["p", port]]), 0.4, measure, { marked: new Set(["a"]) }).get("a")!.svg;
    const texts = [...svg.matchAll(/ x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => { const w = (measure(m[4]!, "bold") * Number(m[3])) / FONT_SIZE, s = Number(m[3]); return { x: Number(m[1]) - w / 2, y: Number(m[2]) - s * 0.8, w, h: s }; });
    expect(texts.length).toBeGreaterThan(0);
    const taken: Box[] = [{ x: 112, y: 2, w: 16, h: 16 }, { x: 60, y: -7, w: 14, h: 14 }, { x: 98, y: 4, w: 8, h: 14 }, { x: 4, y: 4, w: 12, h: 12 }];
    for (const t of texts) for (const o of taken) expect(t.x < o.x + o.w && o.x < t.x + t.w && t.y < o.y + o.h && o.y < t.y + t.h).toBe(false);
    expect(freeRects({ x: 0, y: 0, w: 100, h: 60 }, [{ x: 80, y: 0, w: 20, h: 20 }])).toEqual([{ x: 0, y: 0, w: 80, h: 60 }, { x: 0, y: 20, w: 100, h: 40 }]);
  });
  it("keeps a container's name above its contents, and the colour the user gave the text", () => {
    const styled: ViewModel = { ...vm, nodes: vm.nodes.map((x) => (x.id === "w" ? { ...x, style: { fontColor: "#ff0000" } } : x)) };
    const boxes = new Map([["w", { x: 0, y: 0, w: 300, h: 200 }], ["c", { x: 10, y: 34, w: 100, h: 50 }]]);
    const svg = nameOverlays(styled, boxes, 0.2, measure).get("w")!.svg;
    expect(svg).toContain('data-fill="#ff0000"');
    for (const m of svg.matchAll(/ y="([\d.]+)"/g)) expect(Number(m[1])).toBeLessThan(34);
  });
  it("rebuilds only when the zoom crosses a step", () => {
    expect(zoomBucket(0.30)).toBe(zoomBucket(0.31));
    expect(zoomBucket(0.30)).not.toBe(zoomBucket(0.2));
  });
  it("builds an overlay for a leaf and for a container's header strip, with the full name for the pointer while it is small or cut", () => {
    const boxes = new Map([["a", rel.get("a")!], ["w", { x: 200, y: 0, w: 300, h: 200 }], ["c", rel.get("c")!]]);
    const o = nameOverlays(vm, boxes, 0.3, measure);
    expect(o.get("a")!.tip).toBeUndefined();
    expect(nameOverlays(vm, boxes, 0.12, measure).get("a")!.tip).toBe("«part def» FlightControlSystem");
    expect(o.has("w")).toBe(true);
    expect(o.has("c")).toBe(true);
  });
  it("marks detail only in the drawing for the screen: an export is byte for byte the same", () => {
    const plain = buildSvg(vm, rel, measure).content;
    expect(plain).not.toContain("data-zd");
    const screen = buildSvg(vm, rel, measure, { screen: true }).content;
    expect(screen).toContain('data-zd="d"');
    expect(screen).toContain('data-zd="n"');
    expect(screen.replace(/ data-zd="[dn]"/g, "")).toBe(plain);
  });
  it("names the bands of titles for the screen only, and the pin of a pin label", () => {
    const v: ViewModel = { ...vm, frame: { kind: "bdd", title: "Whole" }, nodes: [...vm.nodes, { id: "p", shape: "port", label: "out", resolved: true, attachedTo: "c" }] } as ViewModel;
    const boxes = new Map([...rel, ["p", { x: 93, y: 20, w: 14, h: 14 }]]);
    const plain = buildSvg(v, boxes, measure).content, screen = buildSvg(v, boxes, measure, { screen: true }).content;
    expect(screen).toContain('data-zd-title="bdd Whole"');
    expect(screen).toContain('data-port-label="p"');
    expect(screen.replace(/ data-(zd|zd-band|zd-title|zd-keyword|port-label)="[^"]*"/g, "")).toBe(plain);
  });
});
