// News image, Friday 4 December 2026 (Node 22, standard library only).
// The entry is the entry.png beside this file: a one-page newspaper drawn
// with PIL from local DejaVu fonts. This program copies it to the output
// directory and then reads it back to prove the copy is a real 1024x1024
// PNG within the gate's 1 MiB cap before reporting success.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, openSync, readSync, closeSync, fstatSync } from 'node:fs';
import { join } from 'node:path';

const source = new URL('./entry.png', import.meta.url);
const target = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');

copyFileSync(source, target);
const bytes = checkPng(target);
console.log(`wrote ${target} (1024x1024 PNG, ${bytes} bytes)`);

// Read the file just written and confirm it is a PNG of 1024x1024 within
// the 1 MiB cap: the 8-byte PNG signature, then the IHDR chunk with
// big-endian width/height. Returns the file size in bytes.
function checkPng(file: string): number {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    if (size > 1048576) {
      throw new Error(`output is ${size} bytes, over the 1 MiB cap`);
    }
    const head = Buffer.alloc(24);
    const n = readSync(fd, head, 0, head.length, 0);
    if (n < 24) throw new Error('output is too short to be a PNG file');
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (!signature.every((v, i) => head[i] === v)) {
      throw new Error('output is not a PNG file');
    }
    if (head.subarray(12, 16).toString('ascii') !== 'IHDR') {
      throw new Error('output PNG has no IHDR chunk');
    }
    const width = head.readUInt32BE(16);
    const height = head.readUInt32BE(20);
    if (width !== 1024 || height !== 1024) {
      throw new Error(`output PNG is ${width}x${height}, expected 1024x1024`);
    }
    return size;
  } finally {
    closeSync(fd);
  }
}
