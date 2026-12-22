/** A `ServerIndex` fed from one `model/documents` answer, without a language server: the unit tests and the gallery viewer data script share it. No `vscode` import. */
import { ServerIndex, type DocumentsResult } from "./server-index.js";

export async function indexFromDocuments(answer: DocumentsResult): Promise<ServerIndex> {
  const index = new ServerIndex(
    { request: <T>() => Promise.resolve(answer as unknown as T), onChanged: () => () => {} },
    { key: (u) => u, include: (k) => /\.(sysml|kerml)$/.test(k), retries: 1 },
  );
  await index.ready;
  return index;
}
