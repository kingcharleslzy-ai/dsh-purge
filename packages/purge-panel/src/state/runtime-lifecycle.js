import { createRewindDraft } from "./rewind-draft.js";
import { readSessionAgentPreset } from "./redteam-mode.js";

// Owned by one panel installation, including its injected child contexts.
// Unknown sessions in allowlist mode must never inherit the previous one.
export function createRuntime(initial = {}) {
  let active = true;
  let revision = 0;
  let scope = initial;
  const namespace = initial.draft_namespace;
  function update(value) {
    revision++;
    if (!value || (namespace && namespace !== value.draft_namespace)) {
      active = false;
      return;
    }
    active =
      value.enabled !== false &&
      !value.paused &&
      !value.resume_restart_required;
    if (value.preset_mode !== undefined) scope = value;
  }
  function limited() {
    return (
      scope.runtime_only ||
      ![undefined, "all", "exclude"].includes(scope.preset_mode)
    );
  }
  function allowed(sessionId) {
    if (!active) return false;
    if (!limited()) return true;
    if (!sessionId || scope.preset_mode !== "allowlist") return false;
    try {
      const row = drafts.hostSessions()?.list?.getSnapshot()?.byId?.[sessionId];
      const id = readSessionAgentPreset(row);
      return (
        !!id &&
        Array.isArray(scope.include_presets) &&
        scope.include_presets.includes(id)
      );
    } catch {
      return false;
    }
  }
  const drafts = createRewindDraft(allowed, namespace);
  update(initial);
  return {
    drafts,
    allowed,
    limited,
    active: () => active,
    revision: () => revision,
    update,
    suspend: () => {
      revision++;
      active = false;
    },
  };
}
