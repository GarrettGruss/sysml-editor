/** A click on a requirement always reports the selection, so the editor becomes the last surface even when the row was already selected (#872). Returns whether the selection changed (only then is a redraw or style update needed). */
export function reportSelection(current: string | undefined, qn: string, post: (qn: string) => void): boolean {
  post(qn);
  return current !== qn;
}
