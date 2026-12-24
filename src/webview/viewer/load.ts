/** Where the viewer's data lives and how it is read (D253, D254). The page is `<site>/<version>/viewer/index.html`; a case's data is `../<case>/viewer/...`. No DOM; `fetch` is passed in. */
import type { ViewModel } from "../../diagram/view-model.js";
import { MISMATCH } from "./router.js";
import { FORMAT_VERSION, type Details, type Manifest } from "./data.js";

/** A gallery case name; checked before it is put in a request URL. */
export const CASE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const segments = (id: string): string => id.split("/").map(encodeURIComponent).join("/");

export const manifestUrl = (c: string): string => `../${c}/viewer/manifest.json`;
export const diagramUrl = (c: string, id: string): string => `../${c}/viewer/diagrams/${segments(id)}.json`;
export const detailsUrl = (c: string, id: string): string => `../${c}/viewer/details/${segments(id)}.json`;

export { parseHash } from "./router.js";

/** The server has no such file: the address does not match this release (D254). */
export class NotFoundError extends Error {}

async function get<T>(fetcher: Fetcher, url: string): Promise<T> {
  const r = await fetcher(url);
  if (r.status === 404) throw new NotFoundError(`${url}: 404`);
  if (!r.ok) throw new Error(`The file ${url} could not be loaded (status ${r.status}).`);
  return (await r.json()) as T;
}

export async function loadManifest(fetcher: Fetcher, c: string): Promise<Manifest> {
  if (!CASE_NAME.test(c)) throw new NotFoundError(MISMATCH);
  const m = await get<Manifest>(fetcher, manifestUrl(c));
  if (m.formatVersion !== FORMAT_VERSION) throw new Error(`This viewer reads format ${FORMAT_VERSION}; the data is format ${String(m.formatVersion)}.`);
  return m;
}

export const loadDiagram = (fetcher: Fetcher, c: string, id: string): Promise<ViewModel> => get<ViewModel>(fetcher, diagramUrl(c, id));
export const loadDetails = (fetcher: Fetcher, c: string, id: string): Promise<Record<string, Details>> => get(fetcher, detailsUrl(c, id));
