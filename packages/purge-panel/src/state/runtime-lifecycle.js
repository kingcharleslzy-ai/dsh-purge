// Shared runtime gate for client background pollers. The panel lifecycle
// payload (and a disabled host lifecycle state) switches it off; absent or
// unknown fields keep the historical active default for older hosts.
let active = true;

export function noteLifecycle(value) {
  if (!value || typeof value !== "object") return;
  active =
    value.enabled !== false &&
    value.paused !== true &&
    value.resume_restart_required !== true;
}

export function markRuntimeDisabled() {
  active = false;
}

export function runtimeActive() {
  return active;
}
