/** Moving an element by dropping it in the tree (D118). Pure: the move itself goes through the model service. */
import type { Element } from "../shared/model/types.js";
import { projectName, projectOf, readerFor, type ModelReader } from "../shared/model/reader.js";
import { resolveNode, isFileNode, isFolderNode, isErrorNode, type ModelNode } from "./tree-model.js";
import { inLibraryFolder } from "./filters.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { Dragged } from "../diagram/protocol.js";
import { kindProblem } from "../model-service/kinds.js";

export interface DropMove {
  element: Element;
  owner: Element;
}

export type DropPlan = { ok: true; moves: DropMove[] } | { ok: false; reason: string };

/** The elements named by the dragged qualified names, moved into the element the drop landed on; the first problem refuses the whole drop. */
export function planTreeDrop(index: ModelReader, names: readonly Dragged[], target: ModelNode | undefined, libraryFolders: readonly string[] = []): DropPlan {
  if (!target) return { ok: false, reason: "Drop the element onto another element in the tree." };
  if (isFolderNode(target) || isFileNode(target) || isErrorNode(target) || target.kind) return { ok: false, reason: "Drop onto an element: a folder or file cannot own a moved declaration." };
  const owner = resolveNode(index, target);
  if (!owner) return { ok: false, reason: "The drop target is no longer in the model." };
  if (isLibraryUri(owner.uri) || inLibraryFolder(owner.uri, libraryFolders)) return { ok: false, reason: `${owner.name ?? "The target"} is in a read-only library, so nothing can be moved into it.` };
  const moves: DropMove[] = [];
  // A name alone is looked up in the project of the drop target: copied projects share names (D249).
  const own = readerFor(index, owner);
  for (const d of names) {
    const qn = typeof d === "string" ? d : d.name;
    const el = typeof d === "string" ? own.findByQualifiedName(qn)[0] : index.findByQualifiedName(qn).find((e) => e.uri === d.uri);
    if (!el) return { ok: false, reason: `${qn} is no longer in the model.` };
    const label = el.name ?? qn;
    if (isLibraryUri(el.uri) || inLibraryFolder(el.uri, libraryFolders)) return { ok: false, reason: `${label} is in a read-only library and cannot be moved.` };
    if (projectOf(index, el) !== projectOf(index, owner))
      return { ok: false, reason: `'${label}' is in project ${projectName(index, el)} and '${owner.name ?? owner.kind}' in project ${projectName(index, owner)}. Elements are not moved or copied between projects. Nothing was changed.` };
    if (el === owner) return { ok: false, reason: `${label} cannot be moved into itself.` };
    for (let o: Element | undefined = owner.owner; o; o = o.owner) if (o === el) return { ok: false, reason: `${label} cannot be moved into its own content.` };
    for (let o: Element | undefined = owner; o; o = o.owner) if (o === el) return { ok: false, reason: `${label} cannot be moved into its own content.` };
    if (el.owner === owner) return { ok: false, reason: `${label} is already in ${owner.name ?? "that element"}.` };
    const why = kindProblem(owner, el.kind, index);
    if (why) return { ok: false, reason: why };
    moves.push({ element: el, owner });
  }
  if (!moves.length) return { ok: false, reason: "Nothing to move." };
  return { ok: true, moves };
}
