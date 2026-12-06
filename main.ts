// Entry for make.fun "Sum up 5 December's world news in one image".
// Copies the front-page image next to this file to /output/entry.png.
// The image is a JPEG (the intake tells PNG from JPEG by the first bytes);
// the output name stays entry.png either way. Node 22, stdlib only, no network.
//
// The copy is guarded end to end: the source must exist, be a regular file and
// stay under the 1 MiB cap; the output directory must exist; bytes land in a
// temporary file first and are renamed into place, so a failed run never leaves
// a half-written entry.png behind.
import { copyFileSync, existsSync, renameSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MAX_BYTES = 1024 * 1024;

const src = new URL('./entry.png', import.meta.url);

if (!existsSync(src)) {
  throw new Error(`source image not found: ${src.href}`);
}
const srcStat = statSync(src);
if (!srcStat.isFile()) {
  throw new Error(`source image is not a regular file: ${src.href}`);
}
if (srcStat.size > MAX_BYTES) {
  throw new Error(`source image is ${srcStat.size} bytes, over the 1 MiB cap`);
}

const rawOutDir = process.env.MAKEFUN_OUTPUT_DIR;
if (rawOutDir !== undefined && rawOutDir.trim() === '') {
  throw new Error('MAKEFUN_OUTPUT_DIR is set but empty');
}
const outDir = resolve(rawOutDir ?? '/output');
if (!existsSync(outDir) || !statSync(outDir).isDirectory()) {
  throw new Error(`output directory missing or not a directory: ${outDir}`);
}

const dest = join(outDir, 'entry.png');
const tmp = join(outDir, '.entry.png.tmp');
try {
  copyFileSync(src, tmp);
  if (statSync(tmp).size !== srcStat.size) {
    throw new Error('copied bytes do not match the source image');
  }
  renameSync(tmp, dest);
  if (statSync(dest).size !== srcStat.size) {
    throw new Error('landed entry.png does not match the source image');
  }
} catch (err) {
  rmSync(tmp, { force: true });
  throw err;
}
