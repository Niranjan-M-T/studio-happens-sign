import "server-only";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";

export const STORAGE_DIR = process.env.STORAGE_DIR || "./data/documents";

function resolvePath(relPath: string): string {
  const normalized = path.normalize(relPath);
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) {
    throw new Error(`Invalid storage path: ${relPath}`);
  }
  return path.join(STORAGE_DIR, normalized);
}

export async function saveObject(relPath: string, bytes: Buffer | Uint8Array): Promise<void> {
  const full = resolvePath(relPath);
  await fsp.mkdir(path.dirname(full), { recursive: true });
  await fsp.writeFile(full, bytes);
}

/** Read a stored object's raw bytes as a plain ArrayBuffer (a valid Response body). */
export async function readObject(relPath: string): Promise<ArrayBuffer> {
  const buf = await fsp.readFile(resolvePath(relPath));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export function objectSize(relPath: string): number | null {
  try {
    return fs.statSync(resolvePath(relPath)).size;
  } catch {
    return null;
  }
}

export async function removeObjects(paths: (string | null | undefined)[]): Promise<void> {
  const clean = paths.filter((p): p is string => typeof p === "string" && p.length > 0);
  await Promise.all(
    clean.map((p) =>
      fsp.unlink(resolvePath(p)).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== "ENOENT") throw err;
      }),
    ),
  );
}
