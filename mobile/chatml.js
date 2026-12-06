// Keep the user's project-instruction wrapper well formed without leaking a
// second ChatML envelope into the host system prompt. Mirrors the desktop
// normalizeChatmlLayout() rules (issue #107).
const CHATML_LINE = '<|im_start|>system:';
const PROJECT_OPEN = '<project_instructions>';
const PROJECT_CLOSE = '</project_instructions>';

export function normalizeChatmlLayout(text) {
  let out = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!out) return out;
  out = out.replace(
    /<\|im_start\|>\s*system\s*:\s*<project_instructions>/gi,
    `${CHATML_LINE}\n${PROJECT_OPEN}`,
  );
  out = out.replace(/<\|im_start\|>\s*system\s*:(?!\s*\n)/gi, `${CHATML_LINE}\n`);
  out = out.replace(
    /<\|im_start\|>system:\n+<project_instructions>/i,
    `${CHATML_LINE}\n${PROJECT_OPEN}`,
  );
  if (/<\|im_start\|>/i.test(out) && !/<\|im_end\|>/i.test(out)) {
    out = out.replace(/<\|im_start\|>\s*system\s*:\s*/gi, '');
  }
  if (/<project_instructions>/i.test(out) && !/<\/project_instructions>/i.test(out)) {
    out = `${out.replace(/\s+$/, '')}\n${PROJECT_CLOSE}`;
  }
  return out.replace(/[ \t]+$/gm, '').replace(/^\s+/, '').replace(/\s+$/, '');
}
