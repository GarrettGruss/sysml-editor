/**
 * Edit plans of the requirements editor: verify, derivation (and their removal), moving members, document
 * sections and paragraphs. Nothing here imports `vscode`.
 */
import { type Element } from "../model/types.js";

export type MoveTarget = { owner?: Element; position?: "start" | "end"; after?: Element; before?: Element };

