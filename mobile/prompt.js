import fs from 'node:fs';
import { openSlot } from './table-read.js';
import { paths } from './state.js';

let bundledPrompt;

export function normalizeText(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim();
}

export function readPrompt(home, config = {}) {
  const configured = normalizeText(config.text);
  if (configured) return { text: configured, source: 'config' };
  if (home) {
    try {
      const text = normalizeText(fs.readFileSync(paths(home).prompt, 'utf8'));
      if (text) return { text, source: 'prompt-inject.md' };
    } catch { /* Missing or unreadable user files fall back to the bundled prompt. */ }
  }
  if (bundledPrompt === undefined) bundledPrompt = normalizeText(openSlot());
  return { text: bundledPrompt, source: 'bundled' };
}
