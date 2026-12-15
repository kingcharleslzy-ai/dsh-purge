import {AsyncLocalStorage} from "node:async_hooks";

// Suppress the nested event only during the matching call. The same sections
// can be reused after an edit, a preset switch or a change of working directory.
const assembly = new AsyncLocalStorage();
export async function runNativeAssembly(slot, context, assemble) {
  const scope = {slot, context, active:true};
  try { return await assembly.run(scope, assemble); }
  finally { scope.active = false; }
}
export function isAssembleGuardInnerPass(context) {
  const scope = assembly.getStore();
  return !!scope?.active && typeof scope.slot.rewrite === "function" && scope.context === context;
}
