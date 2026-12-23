// Keep the legacy entry point for installer consumers. Desktop callers use
// the new module URL directly: a live pre-upgrade ESM cache can still hold
// the old junction writer and does not export the upgrade guard.
export {PNPM_ENTRY, findPnpmEntry, ensureAppRuntimeLink, repairRuntimeForCli} from "./desktop-runtime.mjs";
