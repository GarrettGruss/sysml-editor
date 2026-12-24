// Atomic file writes for diagram files: a reader never sees an empty or partial file, and a crash mid-write cannot corrupt the target.
// Core is vscode-free (path and bytes). Temp files are named `.<base>.<pid>.<random>.tmp`, which never matches `*.sysmld`.
import { randomBytes } from "node:crypto";
import { constants, promises as fs } from "node:fs";
import * as path from "node:path";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function writeTemp(target: string, bytes: Uint8Array): Promise<string> {
  const tmp = path.join(path.dirname(target), `.${path.basename(target)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`);
  const h = await fs.open(tmp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, 0o666);
  try {
    await h.writeFile(bytes);
    await h.sync();
  } catch (e) {
    await h.close().catch(() => {});
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
  await h.close();
  return tmp;
}

/** Replaces `target` (or creates it) atomically. On Windows a rename over a file that is open can fail: retried, then written directly. */
export async function writeFileAtomic(target: string, bytes: Uint8Array): Promise<void>;
/** With `mustExist`, a file that is gone (deleted before the write, or while it was prepared) is not created: nothing is written and the result is false (#1040). */
export async function writeFileAtomic(target: string, bytes: Uint8Array, opts: { mustExist: true }): Promise<boolean>;
export async function writeFileAtomic(target: string, bytes: Uint8Array, opts?: { mustExist: true }): Promise<boolean | void> {
  const gone = () => fs.access(target).then(() => false, (e: NodeJS.ErrnoException) => e.code === "ENOENT");
  if (opts && (await gone())) return false;
  // A rename replaces a file whatever its own permissions are, so a read-only one is refused here.
  await fs.access(target, constants.W_OK).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== "ENOENT") throw new Error(`${path.basename(target)} is read-only (${e.code ?? "no access"}); it was not changed`);
  });
  let tmp: string;
  try {
    tmp = await writeTemp(target, bytes);
  } catch (e) {
    if (opts && (e as NodeJS.ErrnoException).code === "ENOENT") return false; // its folder went too
    throw e;
  }
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        // The last look before the rename: a file deleted meanwhile stays deleted.
        if (opts && (await gone())) return false;
        await fs.rename(tmp, target);
        return opts ? true : undefined;
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (opts && code === "ENOENT") return false;
        if ((code === "EPERM" || code === "EBUSY" || code === "EACCES") && process.platform === "win32") {
          if (attempt < 5) {
            await wait(20 * (attempt + 1));
            continue;
          }
          await fs.writeFile(target, bytes);
          return opts ? true : undefined;
        }
        throw e;
      }
    }
  } finally {
    await fs.rm(tmp, { force: true }).catch(() => {});
  }
}

/** Creates `target` with complete content, never replacing an existing entry (throws EEXIST). */
export async function createFileExclusive(target: string, bytes: Uint8Array): Promise<void> {
  const tmp = await writeTemp(target, bytes);
  try {
    try {
      await fs.link(tmp, target); // atomic, fails with EEXIST rather than replacing
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EEXIST" || code === "ENOENT") throw e;
      await fs.writeFile(target, bytes, { flag: "wx" }); // no hard links on this file system
    }
  } finally {
    await fs.rm(tmp, { force: true }).catch(() => {});
  }
}
