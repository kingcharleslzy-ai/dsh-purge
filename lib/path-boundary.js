import fs from 'node:fs';
import path from 'node:path';
import { within } from './checked-path.js';

// Preserve the existing API for callers that use this module for extraction.
export { within, realDestination, resolveWithinRoots, assertWithinRoots } from './checked-path.js';

/** Extraction must not write through pre-existing links, even internal ones. */
export function assertNoLinkedDescendants(root, target, io = fs) {
  root = path.resolve(root); target = path.resolve(target);
  if (!within(root, target)) throw new Error(`Extraction path outside destination: ${target}`);
  const parts = path.relative(root, target).split(path.sep).filter(Boolean);
  let cursor = root;
  for (let i = 0; i <= parts.length; i++) {
    if (i) cursor = path.join(cursor, parts[i - 1]);
    try {
      if (io.lstatSync(cursor).isSymbolicLink()) throw new Error(`Extraction path is a symbolic link: ${cursor}`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return target;
}
