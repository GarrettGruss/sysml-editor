/**
 * Labels of lines that read as the name of another line (#1014), for tests: a label whose nearest line is not its own. No DOM.
 * A line that is drawn on the same points as the label's own (a merged twin) is the same line.
 */
import type { Box, Pt } from "../../src/webview/diagram/geometry.js";
import { boxRouteDist } from "../../src/webview/diagram/routing.js";

export interface NearerLabel { edge: string; other: string; own: number; near: number }

const centre = (b: Box, r: readonly Pt[]): number => boxRouteDist({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: 0, h: 0 }, r);
const key = (r: readonly Pt[]): string => r.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ");

/**
 * The labels (box by edge id) whose nearest line is another than their own: another line is nearer to the box, or as near and its middle nearer to that line. `routes` are the lines as drawn.
 */
export function labelsNearerToOtherLine(labels: ReadonlyMap<string, Box>, routes: ReadonlyMap<string, readonly Pt[]>): NearerLabel[] {
  const out: NearerLabel[] = [];
  for (const [id, box] of labels) {
    const own = routes.get(id);
    if (!own || own.length < 2) continue;
    const mine = key(own), d = boxRouteDist(box, own);
    let worst: NearerLabel | undefined;
    for (const [other, r] of routes) {
      if (other === id || r.length < 2 || key(r) === mine || key([...r].reverse()) === mine) continue;
      const e = boxRouteDist(box, r);
      // As near as its own line (a label on its own line that touches another at its edge): the line through the middle is the one it names.
      if ((e < d - 0.5 || (e <= d + 0.5 && centre(box, r) < centre(box, own))) && (!worst || e < worst.near)) worst = { edge: id, other, own: d, near: e };
    }
    if (worst) out.push(worst);
  }
  return out;
}
