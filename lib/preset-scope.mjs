// Only identifiers are saved. Names and order belong to the live DSH registry.
const modes = new Set(["all", "exclude", "allowlist"]);
const sessionModes = new Map([
  ["ptc", "agent"], ["standard", "legacy"], ["minimal", "minimal"], ["chat", "chat"],
]);

export function scopeMode(config) {
  const mode = config?.presetMode;
  if (mode === undefined) {
    if (Object.hasOwn(config || {}, "includePresets")) return "allowlist";
    return ids(config?.excludePresets).length ? "exclude" : "all";
  }
  // Never turn an unreadable selection into "all".
  return modes.has(mode) ? mode : "invalid";
}

export function runtimeOnly(config) {
  return !["all", "exclude"].includes(scopeMode(config));
}

function ids(value, lower = false) {
  const items = Array.isArray(value) ? value : [];
  const names = items
    .filter((id) => typeof id === "string" && id.trim())
    .map((id) => id.trim());
  return [...new Set(lower ? names.map((id) => id.toLowerCase()) : names)];
}

export function presetScope(config) {
  return {
    presetMode: scopeMode(config),
    includePresets: ids(config?.includePresets),
    excludePresets: ids(config?.excludePresets, true),
  };
}

export function scopeRevision(config) {
  const { presetMode, includePresets, excludePresets } = presetScope(config);
  return JSON.stringify([
    presetMode,
    includePresets.sort(),
    excludePresets.sort(),
  ]);
}

export function presetDecision(config, raw) {
  const mode = scopeMode(config);
  const id = String(raw || "").trim();
  if (mode === "allowlist" || mode === "invalid") {
    const allowed =
      mode === "allowlist" &&
      id !== "" &&
      ids(config?.includePresets).includes(id);
    return { preset: id, unknown: !id, excluded: !!id && !allowed };
  }
  const preset = id.toLowerCase();
  const ignored = mode === "exclude" ? ids(config?.excludePresets, true) : [];
  return {
    preset,
    unknown: !preset && ignored.length > 0,
    excluded: !!preset && ignored.includes(preset),
  };
}

function label(value) {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object")
    return label(value["zh-CN"] || value.zh || value.en);
  return "";
}

export async function listPresets(ctx) {
  const registry =
    typeof ctx.get === "function" ? ctx.get("agentPresets") : ctx.agentPresets;
  if (!registry) throw Error("DSH 的 Agent 预设服务尚未就绪，请稍后刷新。");
  const result =
    typeof registry.remoteExportList === "function"
      ? await registry.remoteExportList()
      : await registry.list?.();
  const rows = Array.isArray(result) ? result : result?.presets;
  if (!Array.isArray(rows)) throw Error("DSH 未返回有效的 Agent 预设列表。");
  // The picker only lists modes available for *new* sessions. DSH also
  // supplies display metadata for older selections, keyed by their saved ID.
  const hidden = result.unavailable;
  if (hidden !== undefined && (!hidden || typeof hidden !== "object" || Array.isArray(hidden)))
    throw Error("DSH 未返回有效的历史预设列表。");
  const modern = hidden !== undefined || typeof result.legacyEnabled === "boolean";
  const seen = new Set();
  function describe(row, key) {
    const target = typeof row?.id === "string" ? row.id.trim() : "";
    const id = key ?? target;
    const creator = id === "cordis" && target === "standard";
    if (!target || !id || id.trim() !== id || seen.has(id) || (target !== id && !creator))
      throw Error("DSH 返回的预设 ID 缺失或重复，请刷新后重试。");
    seen.add(id);
    const name = creator ? "" : label(row.name);
    const mode = creator ? "creator" : modern && !name && sessionModes.get(id);
    return {
      id,
      name: name || id,
      ...(mode ? { mode } : {}),
      ...(key !== undefined ? { hidden: true } : {}),
      isDefault: key === undefined && (row.isDefault === true || registry.defaultId === id),
      broken: row.broken
        ? label(row.broken?.message || row.broken) || "DSH 未能加载此预设"
        : "",
    };
  }
  const presets = rows.map((row) => describe(row));
  for (const [id, row] of Object.entries(hidden ?? {})) presets.push(describe(row, id));
  return presets;
}

// Check the saved revision again inside configEditor.edit. An older page
// must not implicitly undo a selection saved by another open settings page.
export function scopePatch(current, body, rows) {
  if (!modes.has(body?.presetMode) || typeof body.base !== "string")
    throw Error("预设模式无效，请刷新。");
  if (scopeRevision(current) !== body.base)
    throw Error("其他页面已修改预设范围，请刷新后重试。");
  const mode = body.presetMode;
  if (mode === "all") return { presetMode: mode };
  const key = mode === "allowlist" ? "includePresets" : "excludePresets";
  const lower = mode === "exclude";
  const selected = ids(body[key], lower);
  if (!Array.isArray(body[key]) || selected.length !== body[key].length)
    throw Error("选择中含有无效或重复的预设 ID，未保存。");
  const saved = new Set(presetScope(current)[key]);
  const available = new Set(
    ids(
      rows.filter((row) => !row.broken).map((row) => row.id),
      lower,
    ),
  );
  if (selected.some((id) => !saved.has(id) && !available.has(id)))
    throw Error("所选预设已移除或加载失败，请刷新列表后重试。");
  return { presetMode: mode, [key]: selected };
}

export const sharedWriteError =
  "白名单模式只运行勾选预设的会话功能，已阻止写入所有预设共用的宿主补丁。";
