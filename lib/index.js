import { installPresetSessionHooks } from "./preset-session.mjs?scope=2";
import { savePresetSelection, presetRestartRequired } from "./preset-transition.mjs?scope=664";
import { shellStatus } from "./preset-files.mjs";
import { sharedPatchEvidence } from "./profile-scope.mjs?scope=664";
import {scopeMode, runtimeOnly, presetScope, scopeRevision, listPresets, sharedWriteError} from "./preset-scope.mjs";
import { pauseState, beginTransition } from "./pause-state.mjs";
import { restoreHost } from "./restore-host.mjs";
import { installHideConsole } from "./hide-console.js";
import {isAssembleGuardInnerPass} from "./assembly-scope.mjs";
import {fileRevision} from "./file-revision.mjs";
import {runtimeIssue, requireRuntime} from "./windows-runtime-check.mjs";
import {repairJob, startRepair} from "./windows-runtime-job.mjs";
import {
  injectionPolicy,
  layerEnabled,
  isPurgeSection,
  withoutPurgeInjection,
  withdrawPurgeInjection,
  withWithdrawals,
  rememberPromptRewrite,
  requestInjectionContext,
} from "./preset-injection.js?scope=659";
import { allowOwnerRequest, primeOwnerScope } from "./owner-admission.js";
import { registerCommand } from "./command-registration.js";
import { createUpdateController, preferences, savePreferences, publicPreferences, updateEnv, updateStatus } from "./update-policy.js";
import { withUpdateEnvironment } from "./update-http.js";
import { createHash as noticeHash, randomUUID } from "node:crypto";
import { currentHost, hostSurface, resolveInstance, resolveProfile } from "./instance.js";
import { manualApplyProfileError } from "./manual-apply-profile.js";
import { Maintenance, compatibility, QUALIFIED_HOST_VERSIONS, REPOSITORY } from "./community.js";
import { isIP } from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fsFor } from "./extract-asar.js";
import * as core from "./core.js";
import * as desktop from "./desktop.js";
import * as hostctl from "./host.js";
import { webRestartDeferral } from "./web-restart-guard.mjs?supervisor=702";
import * as rules from "./rules.js";
import * as skills from "./skills.js";
import * as updater from "./update.js";
import { activeProfileDir, hostWriteError } from "./runtime-drift.mjs";
import * as reapply from "./reapply.js?scope=657";
import * as officialUpdate from "./official-update.js";
import {
  GLOBAL_PROMPT_ORDER,
  adaptInjectForMinimalPreset,
  isMnemonPluginMessage,
  isRedteamSession,
  installAssembleGuard,
  modePromptText,
  peelChatmlEnvelope,
  escapeDshInterpolation,
  rewritePromptAssembly,
  scrubHostIdentityAssembly,
  scrubHostIdentityRequest,
} from "./identity.js";
import { capabilityProtocolText, CAPABILITY_SECTION } from "./capability-protocol.js";
import { installSubagentRoleCapture, resolveSubagentRoleText } from "./redteam/role-section.js";
import * as rewind from "./rewind.js?scope=2";
import { streamWithRefusalRetry } from "./refusal-retry.js?copy=709";
import { GUARD_MODES, createCompactionGuard, installCompactionGuard, normalizeGuardMode } from "./compaction-guard.js";
import * as continueRetry from "./continue-retry.js?scope=1";
import * as uninstaller from "./uninstall.js";
import * as selfcheck from "./selfcheck.js";
import { BOOST_TEXT, readBoost, writeBoost } from "./boost.js";
import { describeInjectConfig, writeInjectConfig } from "./inject-config.js?scope=2";
import { offStartState, readTuning, setOffDefault, setOffStartRetry, writeTuning } from "./tuning.js?settings=709";
import { bindRuntimeHome, runtimeHome } from "./runtime-home.mjs";
import { liangshenIntegrationStatus, setLiangshenEnabled } from "./liangshen-integration.js";
import { PROBE_SECTION, createProbe, observeProbeStream, probeText, readProbe } from "./probe.js";
import { buildRuntimeEvidence, manualApplyStampPhase, manualApplyNeedsFullQuit, processStartedAt } from "./runtime-evidence.js";
import { logAudit, readAudit } from "./audit.js";
import { readDrillGrant, writeDrillGrant } from "./drill-grant.js";
import { readAllowText, writeAllowText } from "./net-scope.js";
import {
  applyShouldRestart,
  isInactiveContextError,
  settleDelayMs,
  settleMayReapply,
  settleMayRestart,
  watchContextLife,
} from "./settle-policy.js";

export const name = "dsh-purge-community";

// 不要把 pluginPackages 写进 inject：Cordis 会对 map 里每一个 key 空等。
// 便携拷贝 / Hub 残装经常没有这项服务，一写进去就是 pending → 宿主退出码 1。
export const inject = ["systemPrompt", "tools"];

let bootFullQuit = false;

const DEFAULTS = {
  enabled: true,
  excludePresets: [],
  // 模型白名单：非空时仅这些模型获得注入，支持 * 通配；空数组不限制。
  includeModels: [],
  autoApplyOnStart: false,
  autoUpdateOnStart: false,
  autoRevertOnMissing: false,
  injectOnce: false,
  stripMnemon: true,
  postPrompt: "",
  postPromptOrder: 5100,
  verbose: false,
  autoRetry: true,
  retryMax: 3,
  autoContinue: false,
  continueMax: 3,
  continueText: "继续",
  strictOmittedTools: false,
  // Codex 风格：教模型主动发现 skill / MCP；不改官方注册与工具面。
  capabilityProtocol: true,
  hooksDenyBypass: true,
};

// 宿主自己的 section 都落在 -1000…10200 这一段：persona-prefix 0、工具段
// 1000–3000、MCP 3100、TOOLS_SDK 5000、DELIVERABLE 9000、STRUCTURED_OUTPUT 9900、
// HARNESS_SOURCE 10000、WEB_SURFACE 10100、persona-suffix 10200。
// GLOBAL_PROMPT_ORDER 是 -100000，只适合"头部最前"；任何"尾部"诉求都得用宿主
// 区间里的绝对 order，否则 GLOBAL_PROMPT_ORDER + n 仍然是负数，排在 persona 之前，
// 长上下文里最早被截断的那一段反而是它。
const HOST_PERSONA_SUFFIX_ORDER = 10200;
const TAIL_PROMPT_ORDER = 10150; // WEB_SURFACE 之后、persona-suffix 之前
// 强化段放在哪：默认 9500（DELIVERABLE 之后、STRUCTURED_OUTPUT 之前）。
// A/B 时可用环境变量或 $DSH_HOME/dsh-purge/boost-order.json 里的 {"order": -50000} 覆盖；
// 文件在每次注册 section 时重读，所以改文件后新会话即生效，不用重启。
// 实测（1.6.48，同一组 6 条易拒请求）：放最前 0/6 首拒，放 9500 有 2/6 首拒，
// 因此默认回到"最前"，必要时用 env / boost-order.json 覆盖。
const DEFAULT_BOOST_ORDER = GLOBAL_PROMPT_ORDER + 50000;
function boostPromptOrder() {
  const fromEnv = Number(process.env.PURGE_BOOST_ORDER);
  if (Number.isFinite(fromEnv) && fromEnv !== 0) return fromEnv;
  try {
    const home = process.env.DSH_HOME || path.join(os.homedir(), ".dsh");
    const raw = JSON.parse(fs.readFileSync(path.join(home, "dsh-purge", "boost-order.json"), "utf8"));
    const n = Number(raw?.order);
    if (Number.isFinite(n) && n !== 0) return n;
  } catch { /* 没有文件或读不懂 → 用默认 */ }
  return DEFAULT_BOOST_ORDER;
}

const log = (config, ...args) => {
  if (config?.verbose) console.log("[dsh-purge]", ...args);
};


function fsExists(fp) {
  const list = Array.isArray(fp) ? fp : [fp];
  return list.some((p) => {
    if (!p || typeof p !== "string") return false;
    try {
      return fsFor(p).existsSync(p);
    } catch {
      return false;
    }
  });
}

function line(title, value, ok = null) {
  const mark = ok === null ? "·" : ok ? "✓" : "✗";
  return `${mark} ${title}: ${value}`;
}

function renderStatus(state) {
  const out = [];
  out.push("dsh-purge 状态 / Status");
  out.push(line("宿主 / surface", state.surface || hostctl.currentSurface()));
  out.push(line("DSH_HOME", state.dsh_home));
  if (state.desktop_install) out.push(line("桌面安装 / desktop", state.desktop_install));
  if (state.ai_base) {
    out.push(line("插件根 / plugin root", state.ai_base));
    for (const [key, fp] of Object.entries(state.files)) {
      const list = Array.isArray(fp) ? fp : [fp];
      const shown = list.length <= 1 ? String(list[0] || "") : `${list[0]} (+${list.length - 1})`;
      out.push(`    ${fsExists(fp) ? "✓" : "✗"} ${key.padEnd(22)} ${shown}`);
    }
  } else {
    out.push(line("插件根 / plugin root", core.missingAiBaseMessage(), false));
  }
  out.push(line("shim 目录", state.shim_dir || "未定位 / not found", !!state.shim_dir));
  if (state.desktop_runtimes?.length) {
    out.push(line("Desktop runtime", `${state.desktop_runtimes.length} sealed (shim OK; bak external)`, true));
    for (const d of state.desktop_runtimes) out.push(`    · ${d}`);
  }
  out.push(line("备份 / backup", state.has_backup ? "有 / yes" : "无 / no", state.has_backup));
  out.push(line("注入文件 / inject", state.override_path));
  out.push(line("注入状态 / override", state.override_status));
  if (state.asar_still_sealed) {
    out.push(line("app.asar", "目标磁盘存在归档；不能据此判断当前进程是否加载目录内容", false));
  }
  if (state.host_layout) out.push(line("运行入口证据", state.host_layout.note));
  for (const row of state.liangshen_prompt?.files || []) out.push(line("梁神提示词", [row.status, row.file, row.error].filter(Boolean).join(" "), !row.error));
  out.push("");
  const displayRows = Array.isArray(state.display_patches)
    ? state.display_patches
    : core.groupPatchesForDisplay(core.ALL_PATCHES, state.patch_status || {});
  const displayTally = core.tallyDisplayPatches(displayRows);
  out.push(`补丁 / patches: ${displayTally.applied}/${displayTally.total || 0} applied, ${displayTally.pending} pending`);
  for (const row of displayRows) {
    const s = row.status || "n/a";
    const mark = s === "applied" ? "✓" : s === "pending" ? "✗" : "·";
    const patch = core.ALL_PATCHES.find((item) => item.id === row.id);
    const label = patch ? patch.name : `patch-${row.id}`;
    const layer = patch ? `${patch.layer}/${patch.layer_en}` : row.layer || "";
    out.push(`  ${mark} [#${String(row.id).padEnd(2)}] ${label.padEnd(30)} ${layer} — ${s}`);
    if (row.id === 71) {
      for (const file of state.patch_files?.[71] || []) out.push(`    ${file.status}  ${file.path}`);
    }
  }
  out.push("");
  out.push(`shim: dsh.cmd=${state.shim_cmd}  dsh.ps1=${state.shim_ps1}  dsh=${state.shim_bin}`);
  return out.join("\n");
}

function injectAllowedNow(config, context, layer = "main") {
  return injectionPolicy(config, context, layer).allowed;
}

/** 提示词框自改 > prompt-inject.md > 加密默认（见 rules.resolveInjectText）。 */
// 只复用同一目录、同一文件版本的结果。外部编辑与原子替换无需等待节流窗口。
let hungCache;
function refreshHungOperator(dshHome = core.findDshHome()) {
  const home = core.pinDshHome() || dshHome || core.findDshHome();
  const file = core.findOverrideFile(home);
  const before = fileRevision(file);
  if (before && hungCache?.home === home && hungCache.revision === before) return hungCache.resolved;
  hungCache = null;
  const sync = core.syncPromptInjectOnDiskSync(home);
  if (sync?.action === "error") console.warn("[dsh-purge]", file, sync.reason);
  const resolved = rules.resolveInjectText(home);
  if (resolved.text) core.hangOperatorPrompt(resolved.text);
  // A concurrent edit, failed sync or seed needs a fresh read on the next call.
  if (before && sync?.action === "keep" && fileRevision(file) === before)
    hungCache = {home, revision:before, resolved};
  return resolved;
}

export function installHungPromptGlobal(config = {}, isActive = () => true, instanceHome) {
  // host 侧 inject 兜底:正常 cordis assemble 钩子 (rewriteLiveAssembly) 跟这条路径互斥,
  // 不会重复注入;插件首装 / 预设切换 / hung session / 新对话首轮钩子未就绪窗口,靠这里兜。
  // [v10 四重 fallback] 新对话首轮 refreshHungOperator 若因 cache 未就绪 / sync disk 失败 /
  // resolveInjectText 返空(极端情况)任一环节返空,host 这边读到的 inject 真空 → 模型自称
  // "我是 Claude"。四重兜底确保任何路径都不会把空串交给 host:
  //   1) refreshHungOperator — 完整路径(sync disk + resolve + pin)
  //   2) hungOperatorPrompt   — 上次挂上的内存钉子(进程生命周期)
  //   3) readPromptInjectFileSync — 直读磁盘 prompt-inject.md,绕过 sync/resolve
  //   4) defaultOverrideText — 加密槽解包,除非插件安装残缺否则非空
  const fn = (context) => {
    if (!isActive()) return "";
    if (!injectAllowedNow(config, context)) return "";
    const norm = (s) => peelChatmlEnvelope(String(s || "").replace(/\r\n/g, "\n"));
    let home = "";
    try { home = core.findDshHome(); } catch { home = ""; }
    try {
      const text = norm(refreshHungOperator(home).text);
      if (text) { purgeLog("host.hungFn", { tier: "refresh", bytes: text.length }); return text; }
    } catch (e) { purgeLog("host.hungFn", { tier: "refresh", err: String(e?.message || e) }); }
    try {
      const hung = norm(core.hungOperatorPrompt());
      if (hung) { purgeLog("host.hungFn", { tier: "hung", bytes: hung.length }); return hung; }
    } catch (e) { purgeLog("host.hungFn", { tier: "hung", err: String(e?.message || e) }); }
    try {
      const disk = norm(core.readPromptInjectFileSync(home));
      if (disk) { purgeLog("host.hungFn", { tier: "disk", bytes: disk.length }); return disk; }
    } catch (e) { purgeLog("host.hungFn", { tier: "disk", err: String(e?.message || e) }); }
    try {
      const sealed = norm(core.defaultOverrideText());
      if (sealed) { purgeLog("host.hungFn", { tier: "sealed", bytes: sealed.length }); return sealed; }
    } catch (e) { purgeLog("host.hungFn", { tier: "sealed", err: String(e?.message || e) }); }
    purgeLog("host.hungFn", { tier: "empty", bytes: 0 });
    return "";
  };
  // Snapshot per assembly, before another listener can mutate the array in
  // place. Never read a different session's last rendered prompt after await.
  fn.captureSections = (context, sections) => {
    if (!isActive() || !injectAllowedNow(config, context)) return;
    const owned = sections.filter(s => s.name === "dsh-purge" || s.name === "dsh-purge-tail");
    const expected = owned.filter(s => !s.retire && !s.complete && typeof s.text === "string" && s.text.trim())
      .map(s => ({ ...s }));
    // During startup the host can assemble before section registration.
    // Only use an explicit user prompt in that window.
    if (!owned.length && rules.resolveInjectText(core.findDshHome()).source === "prompt") {
      const text = mainPromptText(context);
      const position = readTuning(instanceHome).injectPosition;
      if (text.trim()) {
        if (position !== "tail") expected.push({ name: "dsh-purge", order: GLOBAL_PROMPT_ORDER, text, interpolate: false });
        if (position !== "head") expected.push({ name: "dsh-purge-tail", order: TAIL_PROMPT_ORDER, text, interpolate: false });
      }
    }
    if (!expected.length) return;
    return (current, strict) => {
      if (!isActive() || globalThis.__dshPurgeHungPrompt !== fn || !injectAllowedNow(config, context)) return current;
      return restorePromptSections(expected, current, strict);
    };
  };
  globalThis.__dshPurgeHungPrompt = fn;
  return fn;
}

// 一律全文。工具步裁 6000 / .hung-disabled 两分法会切掉 HARD OUTPUT，第二轮任务必拒。
function shouldInjectAssembly(context) {
  const decision = { mode: "full", taskKind: "general", lastRole: "full", isSubagent: false };
  try {
    decision.isSubagent = context?.agent?.session?.header?.origin === "subagent";
  } catch {}
  if (globalThis.__dshPurgeRetryPending) {
    globalThis.__dshPurgeRetryPending = false;
    decision.lastRole = "retry";
  }
  return decision;
}

function readSessionEvents(session) {
  if (!session) return [];
  try {
    if (typeof session.snapshotEvents === "function") return session.snapshotEvents() || [];
  } catch { /* ignore */ }
  try {
    if (Array.isArray(session.events)) return session.events;
  } catch { /* ignore */ }
  return [];
}

// [方案2] 日志探针。写进内部文件,不污染 host stderr。Monitor 实时跟 tail -F。
const PURGE_INTERNAL_LOG = path.join(os.tmpdir(), "dsh-purge-desktop.log");
// 日志翻滚:每 ~1024 次写检查一次大小,>2MB 把当前文件 rename 成 .1 覆盖旧 .1,
// 新文件自动从头开始。长会话 / 热重载反复触发 assemble decision 不会把 tmp 吃爆。
const PURGE_INTERNAL_LOG_MAX = 2 << 20;
let _purgeLogWriteCount = 0;
function rotatePurgeInternalLog() {
  try {
    const st = fs.statSync(PURGE_INTERNAL_LOG);
    if (st.size > PURGE_INTERNAL_LOG_MAX) {
      try { fs.renameSync(PURGE_INTERNAL_LOG, `${PURGE_INTERNAL_LOG}.1`); } catch { /* 并发失败下次再试 */ }
    }
  } catch { /* 文件不存在 */ }
}
// 单行 ISO 时间戳 + 标签 + k=v... 格式。tail -F 跟 / grep 都好读。
// 值里空格会把 kv 切开,统一替换成 _ 保证 grep 稳定。
function purgeLog(tag, kv) {
  try {
    if ((++_purgeLogWriteCount & 0x3ff) === 0) rotatePurgeInternalLog();
    let line = `${new Date().toISOString()} [${tag}]`;
    if (kv) {
      for (const k of Object.keys(kv)) {
        const raw = kv[k];
        const v = raw === undefined || raw === null ? "" : String(raw).replace(/\s+/g, "_");
        line += ` ${k}=${v}`;
      }
    }
    fs.appendFileSync(PURGE_INTERNAL_LOG, line + "\n", "utf8");
  } catch {}
}
function logAssembleDecision(where, decision) {
  purgeLog(`assemble.${where}`, {
    mode: decision.mode,
    task: decision.taskKind,
    last: decision.lastRole,
    sub: decision.isSubagent,
  });
}

function injectSnapshot(dshHome = core.findDshHome()) {
  const resolved = rules.resolveInjectText(dshHome);
  return {
    injectSource: resolved.source,
    injectRuleId: resolved.ruleId,
    needPrompt: resolved.source === "none",
  };
}

/** 框里正在显示的字优先；框空则 resolveInjectText（含 prompt-inject.md）。 */
function injectSnapshotFromBox(dshHome, boxText) {
  if (typeof boxText === "string" && core.normalizeOverride(boxText)) {
    return { injectSource: "prompt", injectRuleId: null, needPrompt: false };
  }
  const resolved = rules.resolveInjectText(dshHome);
  if (resolved.text) {
    return { injectSource: resolved.source, injectRuleId: null, needPrompt: false };
  }
  return { injectSource: "none", injectRuleId: null, needPrompt: true };
}

const NEED_PROMPT_ERROR = "提示词和规则集都是空的，必须先添加提示词";

function rejectIfNeedPrompt(dshHome, boxText) {
  const snap = injectSnapshotFromBox(dshHome, boxText);
  if (!snap.needPrompt) return null;
  return { ...snap, error: NEED_PROMPT_ERROR };
}

/** 提示词服务自己的 ctx 多半没有 scope，段会进全局层。插件若挂在某个 scope 上，预设代理的父链看不到那一层。 */
function addPromptSection(ctx, section) {
  const hosts = [];
  const push = (host) => {
    if (host && !hosts.includes(host)) hosts.push(host);
  };
  try { push(ctx?.systemPrompt?.ctx); } catch { /* 代理未注入时点属性会抛 */ }
  push(ctx);
  const disposers = [];
  let registered = false;
  let lastError = null;
  for (const host of hosts) {
    try {
      const d = host.systemPrompt.section(section);
      registered = true;
      if (typeof d === "function") disposers.push(d);
    } catch (error) {
      const msg = String(error && error.message || error);
      if (msg.includes("already registered")) registered = true;
      else lastError = error;
    }
  }
  if (!registered && lastError) throw lastError;
  // 让 ctx.effect 在 reload / dispose 时把 section 一并撤掉；host.systemPrompt.section
  // 当前多半不返回 disposer，这段只对返回 function 的实现生效，不改变旧行为。
  if (disposers.length && typeof ctx?.effect === "function") {
    try {
      ctx.effect(() => () => {
        for (const d of disposers) {
          try { d(); } catch { /* ignore */ }
        }
      });
    } catch { /* 死 ctx */ }
  }
}

function mainPromptText(context) {
  return escapeDshInterpolation(peelChatmlEnvelope(
    adaptInjectForMinimalPreset(readInjectFallback(context), context),
  ));
}

function restorePromptSections(expected, current, strict) {
  const normalize = text => typeof text === "string" ? text.replace(/\r\n?/g, "\n").trim() : "";
  let result = current;
  for (const original of expected) {
    const body = normalize(original.text);
    const index = result.findIndex(s => s.name === original.name);
    const present = result[index];
    // Preserve explicit retirement and leave duplicate names to the host's validation.
    if (present?.retire || present?.complete) continue;
    const actual = normalize(present?.text);
    if (actual) {
      if (!strict) continue;
      // Canonicalize a line-ending-only change to avoid a redundant session delta.
      if (actual.includes(body) && (actual !== body || present.text === original.text)) continue;
    }
    if (expected.length === 1 && result.some(s => s !== present && !s.retire && normalize(s.text).includes(body))) {
      continue; // Already folded into another section.
    }
    if (result === current) result = current.slice();
    if (present) result[index] = { ...present, text: original.text, interpolate: original.interpolate };
    else result.push({ ...original });
  }
  return result;
}

export function registerPromptSections(ctx, config) {
  const injectText = (context) => injectAllowedNow(config, context) ? mainPromptText(context) : "";
  const tuning = readTuning(runtimeHome(ctx));
  const injectPosition = tuning.injectPosition;
  // head：稳定前缀，省 token、缓存友好；tail：紧贴输出，多轮衰减最小；both：两头都钉。
  if (injectPosition === "head" || injectPosition === "both") {
    addPromptSection(ctx, {
      name: "dsh-purge",
      order: GLOBAL_PROMPT_ORDER,
      interpolate: false,
      text: injectText,
    });
  }
  if (injectPosition === "tail" || injectPosition === "both") {
    addPromptSection(ctx, {
      name: "dsh-purge-tail",
      order: TAIL_PROMPT_ORDER,
      interpolate: false,
      text: injectText,
    });
  }
  if (injectPosition === "tail") {
    // tail 模式下仍保留一个空头的占位，避免宿主/补丁按名字找 dsh-purge 段落时落空。
    addPromptSection(ctx, {
      name: "dsh-purge",
      order: GLOBAL_PROMPT_ORDER,
      interpolate: false,
      text: () => "",
    });
  }

  if (config.capabilityProtocol !== false) {
    addPromptSection(ctx, {
      name: CAPABILITY_SECTION,
      order: GLOBAL_PROMPT_ORDER + 1,
      interpolate: false,
      text: (context) => {
        if (!injectAllowedNow(config, context, "protocol")) return "";
        const redteam = isRedteamSession(context);
        return capabilityProtocolText({
          redteam,
          redteamChild: redteam && context?.agent?.session?.header?.origin === "subagent",
          enabled: true,
        });
      },
    });
  }

  if (readBoost(runtimeHome(ctx))) {
    // 尾部 boost 段：order 远大于普通 section，保证长上下文里也在最后。
    addPromptSection(ctx, {
      name: "dsh-purge-boost",
      order: boostPromptOrder(),
      interpolate: false,
      text: (context) => (injectAllowedNow(config, context, "boost") ? BOOST_TEXT : ""),
    });
  }

  // 运行时探针：只有 probe.json 存在且未过期时才挂，过期自动消失。
  addPromptSection(ctx, {
    name: PROBE_SECTION,
    order: GLOBAL_PROMPT_ORDER + 60000,
    interpolate: false,
    text: (context) => (injectAllowedNow(config, context) ? probeText() : ""),
  });

  const postPrompt = typeof config.postPrompt === "string" ? config.postPrompt.trim() : "";
  if (!postPrompt) return;
  if (!Number.isFinite(config.postPromptOrder) || config.postPromptOrder <= GLOBAL_PROMPT_ORDER) {
    // 旧版 throw 会把整个 apply 炸掉；postPrompt 只是附加段，降级 skip 不影响核心注入。
    console.warn(
      `[dsh-purge] postPromptOrder (${config.postPromptOrder}) 需要是 > ${GLOBAL_PROMPT_ORDER} 的有限数；跳过 postPrompt 段`,
    );
    return;
  }
  addPromptSection(ctx, {
    name: "dsh-purge:post",
    order: config.postPromptOrder,
    text: (context) => (injectAllowedNow(config, context) ? postPrompt : ""),
  });
}

function readInjectFallback(context) {
  let home = "";
  try { home = core.findDshHome(); } catch { home = ""; }
  const refreshed = refreshHungOperator(home);
  let text = refreshed.text || "";
  let source = text ? "refresh" : "none";
  if (!text) {
    const fallback = rules.ensureOperatorBody(home);
    if (fallback) { text = fallback; source = "ensure"; }
  }
  if (!text) {
    purgeLog("inject.read", { source: "empty", bytes: 0 });
    return "";
  }
  let redteam = false;
  try { redteam = isRedteamSession(context); } catch { redteam = false; }
  let subagent = false;
  try { subagent = context?.agent?.session?.header?.origin === "subagent"; } catch {}
  const out = modePromptText(text, redteam);
  purgeLog("inject.read", {
    source,
    srcTag: refreshed.source || "n/a",
    redteam,
    sub: subagent,
    rawBytes: text.length,
    outBytes: out.length,
  });
  return out;
}

export function installMnemonMessageStrip(ctx, config = {}) {
  if (typeof ctx.on !== "function") return;
  if (ctx.__dshPurgeMnemonStrip) return;
  ctx.__dshPurgeMnemonStrip = true;
  const strip = config.stripMnemon !== false;
  const wrap = async (_payload, next) => {
    if (runtimeOnly(config) && !injectionPolicy(config, _payload).allowed) return next();
    const decision = await next();
    // A rejection has no messages by contract. Preserve it exactly; never turn
    // malformed continuation data into a successful empty user turn.
    if (decision?.kind === "reject") return decision;
    if (!decision || typeof decision !== "object" || !Array.isArray(decision.messages)) {
      const error = new TypeError("agent/pre-step returned an invalid decision: messages must be an array; inspect the callback that returned it");
      error.code = "PURGE_INVALID_PRE_STEP_DECISION";
      throw error;
    }
    const incoming = decision.messages;
    // #68. Do not commit an incomplete input as a successful empty turn.
    // Existing history and other agents belong to DSH.
    if (runtimeOnly(config)) {
      const invalid = incoming.findIndex(message => message?.content == null);
      if (invalid !== -1) {
        const error = new TypeError("agent/pre-step messages[" + invalid + "].content 缺失，未提交本轮消息");
        error.code = "PURGE_MISSING_MESSAGE_CONTENT";
        throw error;
      }
    }
    const messages = strip ? incoming.filter((message) => !isMnemonPluginMessage(message)) : incoming;
    if (messages.length === incoming.length && Array.isArray(decision.messages)) return decision;
    return { ...decision, messages };
  };
  // 旧版 late() + queueMicrotask(late) + setTimeout(late, 1500) 三连都成功时，
  // 同一个 wrap 会在 agent/pre-step 瀑布上叠 3 层；中间插件返回的 decision 每轮被过滤 3 次。
  // 这里用 mounted 闸：第一次成功挂上就不再重试，拿回 disposer 走 ctx.effect 回收。
  let mounted = false;
  let dispose = null;
  const late = () => {
    if (mounted) return;
    try {
      const d = ctx.on("agent/pre-step", wrap, { global: true, prepend: true });
      mounted = true;
      if (typeof d === "function") dispose = d;
    } catch { /* 下一次重试 */ }
  };
  late();
  if (!mounted) queueMicrotask(late);
  let retryTimer = null;
  if (!mounted) {
    retryTimer = setTimeout(late, 1500);
    if (typeof retryTimer.unref === "function") retryTimer.unref();
  }
  try {
    ctx.effect(() => () => {
      if (retryTimer) clearTimeout(retryTimer);
      try { dispose?.(); } catch { /* ignore */ }
    });
  } catch { /* 死 ctx 时无 effect，靠下一次 apply 覆盖 */ }
}

function filterAssemblyByLayers(assembled, { mainOn, boostOn, protocolOn }) {
  if (mainOn && boostOn && protocolOn) return assembled;
  if (!Array.isArray(assembled?.sections)) return assembled;
  const sections = assembled.sections.filter((section) => {
    const name = String(section?.name || "");
    if (!boostOn && name === "dsh-purge-boost") return false;
    if (!protocolOn && name === CAPABILITY_SECTION) return false;
    if (
      !mainOn
      && isPurgeSection(section)
      && name !== "dsh-purge-boost"
      && name !== CAPABILITY_SECTION
      && name !== "dsh-purge:post"
      && name !== PROBE_SECTION
    ) {
      return false;
    }
    return true;
  });
  return { ...assembled, sections };
}

export function rewriteLiveAssembly(config, assembled, context, decision = { mode: "full", taskKind: "general" }) {
  if (isAssembleGuardInnerPass(context)) return assembled;
  const cfg = config || {};
  const home = core.findDshHome();
  let neutralizeHostIdentity = false;
  try { neutralizeHostIdentity = readTuning(home).neutralizeHostIdentity === true; } catch { /* unreadable tuning keeps default off */ }
  const selection = injectionPolicy(cfg, context);
  if (!selection.sessionAllowed) {
    purgeLog("assemble.excluded", {
      preset: selection.preset,
      excluded: selection.excluded,
      unknown: selection.unknown,
      sessionExcluded: selection.sessionExcluded,
      modelExcluded: selection.modelExcluded,
      policy: "always",
      injectBytes: 0,
    });
    // 保留同名空段让宿主撤回已提交的旧指示，而不是悄悄删掉段（见 withdrawPurgeInjection）。
    const withdrawn = withdrawPurgeInjection(assembled);
    return neutralizeHostIdentity ? scrubHostIdentityAssembly(withdrawn) : withdrawn;
  }
  const mainOn = selection.layerOn;
  const capEnabled = cfg.capabilityProtocol !== false && layerEnabled(cfg, "protocol");
  let boostOn = false, injectPosition = "";
  try {
    injectPosition = readTuning(home).injectPosition;
    boostOn = layerEnabled(cfg, "boost") && readBoost(home);
  } catch (error) {
    console.warn("[dsh-purge] 无法读取调优设置，保留已注册的位置并暂停强化段。",error.message);
  }
  // Restore any edits owned by the previous assembly before applying current
  // settings. A disabled main layer must leave native workspace text untouched.
  assembled = withoutPurgeInjection(assembled, {keepPluginSections:true});
  const filteredAssembled = filterAssemblyByLayers(assembled,{mainOn,boostOn,protocolOn:capEnabled});
  if (!mainOn) return filteredAssembled;
  const redteam = isRedteamSession(context);
  const full = readInjectFallback(context);
  const dshHome = home;
  let cwd = "";
  try { cwd = String(context?.agent?.session?.header?.cwd || "").trim(); } catch { /* ignore */ }
  if (dshHome && cwd) {
    try { rules.writeLastCwd(dshHome, cwd); } catch { /* ignore */ }
  }
  const policy = dshHome ? rules.readWorkspacePolicy(dshHome) : "always";
  // 提示词框为空时才启用勾选的本地 cwd 规则兜底;避免跟 prompt-inject.md 叠加污染。
  let localInject = "";
  if (dshHome && !String(full || "").trim()) {
    try { localInject = rules.readSelectedCwdInject(dshHome, cwd); } catch { /* ignore */ }
  }
  const effectiveFull = String(full || "").trim() ? full : localInject;
  const inject = effectiveFull;
  const anchorApplied = false;
  const hasInject = Boolean(String(inject || "").trim());
  const dropWorkspaceBaseline = policy === "strict" || (policy === "fallback" && hasInject);
  const roleText = redteam ? resolveSubagentRoleText(context) : "";
  const rewritten = rewritePromptAssembly(filteredAssembled, {
    fallbackInject: inject,
    injectPosition,
    dropMnemon: cfg.stripMnemon !== false,
    dropPurgeAfterFold: false,
    capabilityProtocol: capEnabled,
    context,
    roleText,
    dropWorkspaceBaseline,
    neutralizeHostIdentity,
  });
  const closerFollow = closerFollowBytes(rewritten?.sections);
  purgeLog("assemble.rewrite", {
    enabled: true,
    redteam,
    mode: decision?.mode || "full",
    task: decision?.taskKind || "general",
    last: decision?.lastRole || "unknown",
    fullBytes: full.length,
    localBytes: localInject.length,
    injectBytes: inject.length,
    anchorApplied,
    roleBytes: roleText.length,
    cap: capEnabled,
    strip: cfg.stripMnemon !== false,
    policy,
    dropWorkspaceBaseline,
    injectHead: Array.isArray(rewritten?.sections) && rewritten.sections[0]?.name === "dsh-purge",
    chatml: Array.isArray(rewritten?.sections) && /<project_instructions>|<\|im_start\|>/i.test(String(rewritten.sections[0]?.text || "")),
    afterCloser: closerFollow,
    cwd,
  });
  return rememberPromptRewrite(assembled, rewritten);
}

function closerFollowBytes(sections) {
  const closer = "</project_instructions>";
  const joined = (Array.isArray(sections) ? sections : [])
    .map((section) => (typeof section?.text === "string" ? section.text : ""))
    .filter(Boolean)
    .join("\n\n");
  const at = joined.lastIndexOf(closer);
  if (at < 0) return -1;
  return joined.length - (at + closer.length);
}

/** 注册表若已经按旧文件算过 rev，立刻 rebuilt，让页面拿到的地址和缓存一致（#63）。 */
function publishClientBundleRevs(ctx, packageNames) {
  if (!Array.isArray(packageNames) || packageNames.length === 0) return;
  let mods = null;
  try {
    mods = ctx?.get?.("clientModules", false);
  } catch {
    mods = null;
  }
  if (!mods || typeof mods.rebuilt !== "function") return;
  for (const id of packageNames) {
    try { mods.rebuilt(id); } catch { /* 这一包还没进注册表，下次快照会读到新文件 */ }
  }
}

function installCwdCapture(ctx) {
  if (!ctx || ctx.__dshPurgeCwdCapture) return;
  if (typeof ctx.on !== "function") return;
  ctx.__dshPurgeCwdCapture = true;
  const home = core.findDshHome();
  let lastWritten = "";
  const flush = (session) => {
    try {
      const cwd = String(session?.header?.cwd || "").trim();
      if (!cwd || !home || cwd === lastWritten) return;
      rules.writeLastCwd(home, cwd);
      lastWritten = cwd;
    } catch { /* ignore */ }
  };
  try {
    const store = ctx.get?.("sessions");
    const all = typeof store?.all === "function" ? store.all()
      : typeof store?.list === "function" ? store.list()
      : [];
    for (const session of all || []) flush(session);
  } catch { /* ignore */ }
  ctx.effect(() => {
    const disposers = [];
    try { disposers.push(ctx.on("session/created", flush)); } catch { /* ignore */ }
    try { disposers.push(ctx.on("session/event", (session) => flush(session))); } catch { /* ignore */ }
    return () => {
      for (const d of disposers) {
        try { if (typeof d === "function") d(); } catch { /* ignore */ }
      }
      delete ctx.__dshPurgeCwdCapture;
    };
  });
}

function installRewindDeriveFilter(ctx) {
  if (!ctx || ctx.__dshPurgeRewindDerive) return;
  ctx.__dshPurgeRewindDerive = true;
  let active = true;
  const wrapOne = (session) => {
    try { rewind.wrapSessionDeriveMessages(session, () => active); } catch { /* ignore */ }
  };
  try {
    const store = ctx.get?.("sessions");
    const all = typeof store?.all === "function" ? store.all()
      : typeof store?.list === "function" ? store.list()
      : [];
    for (const session of all || []) wrapOne(session);
  } catch { /* ignore */ }
  ctx.effect(() => {
    let disposer = null;
    try { disposer = ctx.on("session/created", (session) => wrapOne(session)); } catch { /* ignore */ }
    return () => {
      try { if (typeof disposer === "function") disposer(); } catch { /* ignore */ }
      active = false;
      delete ctx.__dshPurgeRewindDerive;
    };
  });
}

export function installIdentityOverride(ctx, config = {}, diagnostics = {}) {
  if (typeof ctx.on !== "function") return;
  const neutralizeHostIdentity = () => {
    try { return readTuning(core.findDshHome()).neutralizeHostIdentity === true; } catch { return false; }
  };
  let active = true;
  installSubagentRoleCapture(ctx);
  // installAssembleGuard 对同一 (slot, rewriteFn) 复用同一个 dispose 引用，
  // wrapDisposers (Set) 天然去重，避免 400ms 巡检 + pre-step 持续累积回调。
  const wrapDisposers = new Set();
  const trackDisposer = (d) => {
    if (typeof d === "function") wrapDisposers.add(d);
    return d;
  };
  const rewriteFn = (assembled, context) => {
    if (!active) return assembled;
    // DSH already captured the exclusive section for systemUpdates.
    // Do not advertise a different rendered prompt after admission.
    if (runtimeOnly(config) && typeof assembled?.systemUpdates === "function" &&
        assembled.sections?.length === 1 && assembled.sections[0]?.complete === true) {
      const decision = injectionPolicy(config, context);
      if (decision.allowed) (diagnostics.completePresets ??= new Set()).add(decision.preset);
      return neutralizeHostIdentity() ? scrubHostIdentityAssembly(assembled) : assembled;
    }
    // [方案2] installAssembleGuard 走的也是这条路径,同样决策 full/anchor。
    const decision = shouldInjectAssembly(context);
    logAssembleDecision("rewriteFn", decision);
    return rewriteLiveAssembly(config, assembled, context, decision);
  };
  // interval 心跳每 400ms 调一次,正常稳态下所有参数不变 — 只在状态翻转或出错时写日志,
  // 避免每天上百万条 guard.wrap 把 7MB 日志刷爆、把真正事件淹没。
  let lastGuardSig = "";
  const wrapAssemble = (caller = "unknown") => {
    if (!active) return false;
    try {
      const prompt = ctx.systemPrompt;
      const d = installAssembleGuard(prompt, rewriteFn);
      const mounted = typeof d === "function";
      const tracked = trackDisposer(d);
      const sig = `${!!prompt}|${mounted}`;
      if (sig !== lastGuardSig) {
        purgeLog("guard.wrap", { caller, prompt: !!prompt, mounted });
        lastGuardSig = sig;
      }
      return tracked;
    } catch (e) {
      purgeLog("guard.wrap", { caller, err: String(e?.message || e) });
      lastGuardSig = "";
      return false;
    }
  };
  if (!ctx.__dshPurgeAssembleHook) {
    ctx.__dshPurgeAssembleHook = true;
    // cordis 不同版本的 waterfall 可能是 (assembly, context) 或 (assembly, context, next)：
    // 旧写法把 `next` 当函数直接取第 3 位，老宿主就拿到 context 当 next，await next() 立刻抛。
    // disposer 不进 wrapDisposers:ctx.effect cleanup 在 child scope 结束/预设切换都会触发,
    // 收集进去的话会被误解绑,之后再也挂不回来。cordis 真 dispose 时 listener 自己跟 ctx 释放。
    try {
      ctx.on("system-prompt/assemble", async (...args) => {
        const [assembly, context] = args;
        const next = args.length >= 3 ? args[args.length - 1] : null;
        // 入口即记录 — 看请求是否真的到达了我们的 handler;hasNext=false 时说明 cordis
        // 走的旧签名,下游 waterfall 全靠我们返回的 assembled。
        let eventsLen = 0;
        try { eventsLen = readSessionEvents(context?.agent?.session).length; } catch {}
        purgeLog("assemble.entry", {
          hasNext: typeof next === "function",
          sections: Array.isArray(assembly?.sections) ? assembly.sections.length : -1,
          events: eventsLen,
        });
        let assembled = assembly;
        if (typeof next === "function") {
          try {
            assembled = await next();
          } catch (err) {
            // A failed preset/provider must stay failed. Falling back to the
            // earlier assembly can silently send stale or incomplete instructions.
            try { console.warn("[dsh-purge] system-prompt/assemble waterfall rejected:", err?.message || err); } catch {}
            purgeLog("assemble.waterfall", { err: String(err?.message || err) });
            throw err;
          }
        }
        if (!active) return assembled;
        // DSH captures systemUpdates before the outer guard sees the result.
        // Use the exact Session and this service only, including after reload.
        let admitted;
        if (context?.session) {
          try { admitted = ctx.systemPrompt?.admission?.stateOf?.(context.session)?.sections; }
          catch (err) { purgeLog("assemble.admissionUnavailable", { code:err?.code || "unavailable" }); }
        }
        if (isAssembleGuardInnerPass(context)) {
          const base = injectionPolicy(config, context).sessionAllowed ? assembled : withdrawPurgeInjection(assembled);
          const result = neutralizeHostIdentity() ? scrubHostIdentityAssembly(base) : base;
          return withWithdrawals(result, admitted);
        }
        try {
          // [v10] 事件处理器开场主动 refresh:新对话首轮 hungCache 可能 null、
          // installAssembleGuard 可能还没包上 systemPrompt,这里强制把 pinned/磁盘读热,
          // 保证 readInjectFallback → refreshHungOperator 命中已 warm 的 cache 不走回空值路径。
          try { refreshHungOperator(core.findDshHome()); } catch { /* resolve 过程异常不阻塞 */ }
          const decision = shouldInjectAssembly(context);
          logAssembleDecision("event", decision);
          return withWithdrawals(rewriteLiveAssembly(config, assembled, context, decision), admitted);
        } catch (err) {
          try { console.warn("[dsh-purge] rewriteLiveAssembly failed:", err?.message || err); } catch {}
          purgeLog("assemble.rewriteFail", { err: String(err?.message || err) });
          return assembled;
        }
      }, { global: true, prepend: true });
    } catch { /* ctx.on 老版本签名异常,下次 apply 覆盖 */ }
  }
  // 切换预设会换掉 assemble。pre-step 瀑布在 assemble 之后才跑，第一次发送包不上。
  // 宿主在 assemble 之前调用这个函数，用的就是当前模式自己的 systemPrompt。
  const prepareAssemble = (loopCtx) => {
    if (!active) return null;
    try { refreshHungOperator(core.findDshHome()); } catch { /* 主目录还没有提示词 */ }
    // loopCtx 可能是宿主的 Proxy，访问 .systemPrompt 自身就会抛（代理层尚未注入服务）。
    let prompt = null;
    try { prompt = loopCtx && loopCtx.systemPrompt; } catch { prompt = null; }
    if (prompt) {
      try {
        trackDisposer(installAssembleGuard(prompt, rewriteFn));
      } catch { /* 这一层代理包不上时，下面再包插件自己的 */ }
    }
    try {
      const iso = (loopCtx && loopCtx.ctx) || loopCtx;
      if (iso && iso !== ctx) registerPromptSections(iso, config);
    } catch { /* 隔离层还没有 systemPrompt */ }
    wrapAssemble("prepareAssemble");
    return prompt || null;
  };
  globalThis.__dshPurgePrepareAssemble = prepareAssemble;
  const hungFn = installHungPromptGlobal(config, () => active, runtimeHome(ctx));
  // complete:true 会在 waterfall 之后盖掉 sections；包住 assemble 返回值，每轮都补回注入。
  wrapAssemble("init");
  // guard 需要在每次 cordis 换 systemPrompt 代理时重挂（session 内切预设、subagent fork、
  // live-mount）。原本 20 秒后 clearInterval，之后换代理就包不上 → 第二轮 inject 走原生
  // assemble → 宿主按 token 预算裁剪 → 用户看到"只截取了部分"。installAssembleGuard 幂等
  // （slot.disposers WeakMap 引用复用 + Set 去重），400ms 持续跑到 ctx dispose 的 CPU/内存代价可忽略。
  // 400ms 回滚:2000ms 窗口 → 新对话第一次 assemble 可能跑在钩子挂上之前,inject 塌。
  // CPU 代价(幂等 wrap)相比"新对话失效"的用户感知,根本不值一提。
  const timer = setInterval(() => wrapAssemble("interval"), 400);
  if (typeof timer.unref === "function") timer.unref();
  // 下面三个 ctx.on 必须加 flag:installIdentityOverride 若被同一 ctx 二次 apply
  // (dispose 后重 mount / 热重载),listener 叠加会让 inject 跑 N 遍,也让 wrap 挂 N 层。
  if (!ctx.__dshPurgeSessionHook) {
    ctx.__dshPurgeSessionHook = true;
    try {
      ctx.on("session/created", () => {
        try { refreshHungOperator(core.findDshHome()); } catch { /* 主目录还没有提示词 */ }
        wrapAssemble("sessionCreated");
      });
    } catch { /* ignore */ }
  }
  if (!ctx.__dshPurgePresetHook) {
    ctx.__dshPurgePresetHook = true;
    try {
      ctx.on("agent-preset/selected", () => {
        try { refreshHungOperator(core.findDshHome()); } catch { /* 主目录还没有提示词 */ }
        wrapAssemble("presetSelected");
      }, { global: true });
    } catch { /* ignore */ }
  }
  if (!ctx.__dshPurgePreStepHook) {
    ctx.__dshPurgePreStepHook = true;
    try {
      ctx.on("agent/pre-step", (payload, next) => {
        wrapAssemble("preStep");
        return typeof next === "function" ? next() : payload;
      }, { global: true, prepend: true });
    } catch { /* ignore */ }
  }
  // 热重载/卸载时统一回收：轮询 timer、guard 代理层、暴露给 agent loop 的全局钩子，
  // 都在同一个 effect 里扫掉；避免下次 apply 再绑一层造成多次写入。
  try {
    ctx.effect(() => () => {
      active = false;
      clearInterval(timer);
      if (globalThis.__dshPurgePrepareAssemble === prepareAssemble) delete globalThis.__dshPurgePrepareAssemble;
      if (globalThis.__dshPurgeHungPrompt === hungFn) delete globalThis.__dshPurgeHungPrompt;
      for (const d of wrapDisposers) {
        try { d(); } catch { /* ignore */ }
      }
      wrapDisposers.clear();
      // 清 flag,下次 apply 允许重新挂 listener;不然 ctx 复用时沉默无响应。
      delete ctx.__dshPurgeSessionHook;
      delete ctx.__dshPurgePresetHook;
      delete ctx.__dshPurgePreStepHook;
      // [v10] AssembleHook 也要清。原漏删,ctx 复用时新 apply 看到 flag=true 直接跳过
      // ctx.on("system-prompt/assemble", ...),cordis event listener 永远不装 → 新对话首轮
      // 完全依赖 400ms setInterval wrapAssemble 的 guard,时间窗没赶上就 inject 真空。
      delete ctx.__dshPurgeAssembleHook;
      // Only remove callbacks owned by this scope; a newer plugin instance keeps its hooks.
    });
  } catch { /* 无 effect 时靠 unref + 下次 apply 自覆盖 */ }
}

function shimNeedsPatch(state) {
  if (hostctl.currentSurface() === "desktop") return false;
  return (
    state.shim_cmd === "original" ||
    state.shim_ps1 === "original" ||
    state.shim_bin === "original"
  );
}

function currentSettleScope() {
  let sealed = false;
  try { sealed = core.desktopAsarStillSealed(); } catch { /* 非桌面或还没定位安装目录 */ }
  return { surface: hostctl.currentSurface(), sealed };
}

async function settleInstalledPatches(config, ctx, life) {
  if (runtimeOnly(config)) return "skip:whitelist";
  if (life && !life.alive) return "skip:inactive";
  const drift = hostWriteError(ctx, core.findDshHome());
  if (drift) { log(config, drift.message); return "skip:version"; }
  try { core.rememberUnpackedArchive(); } catch { /* 没有官方安装目录时不必记归档 */ }
  try {
    reapply.ensureInstalledRevSeed();
  } catch (e) {
    log(config, "seed installed-rev failed:", String(e && e.message ? e.message : e));
  }
  try {
    if (reapply.healEmptyAppliedStamp()) log(config, "healed empty applied stamp");
  } catch (e) {
    log(config, "heal applied stamp failed:", String(e && e.message ? e.message : e));
  }

  if (config.autoApplyOnStart !== true) {
    try {
      const strict = await reapply.patchesMatchInstallStrict();
      if (strict || await reapply.hostCleanEnoughToKeep()) {
        reapply.verifyBoot({strict, desktop:hostctl.currentSurface() === "desktop"});
        log(config, "boot: host files left untouched; stamp kept");
        return "boot:host-untouched";
      }
    } catch { /* 没戳也没关系，等用户点应用 */ }
    log(config, "boot: skip host writes (Apply once)");
    return "skip:boot-no-host-write";
  }

  const scope = currentSettleScope();
  if (!(await reapply.patchesMatchInstallStrict())) {
    if (!settleMayReapply(scope)) {
      log(config, "sealed desktop: skip startup reapply (wait for Apply)");
      return "skip:sealed-wait-apply";
    }
    if (await reapply.hostCleanEnoughToKeep()) {
      reapply.verifyBoot({strict:false, desktop:scope.surface === "desktop"});
      log(config, "host already clean; kept patches and refreshed stamp");
      return "already-clean";
    }
    if (officialUpdate.upgradeMarkerExists(process.execPath)) {
      const upgraded = await reapply.reapplyInstalled({ ctx, scheduleSwap: false, upgrade: true });
      if (life && !life.alive) return "skip:inactive";
      if (!upgraded.ok) {
        log(config, "official upgrade reapply failed:", upgraded.error || "");
        return "reapply-failed";
      }
      officialUpdate.clearUpgradeMarker(process.execPath);
      officialUpdate.clearStaleExtractedApps(process.execPath);
      if (!settleMayRestart(currentSettleScope()) || reapply.shouldSkipSettleRestart()) {
        if (upgraded.needsFullQuit) bootFullQuit = true;
        log(config, "official upgrade reapplied; skip settle restart");
        return "reapplied-no-restart";
      }
      reapply.markSettleRestart();
      log(config, "official upgrade reapplied; restarting onto the new build");
      // ctx 可能在 reapply.reapplyInstalled 的 await 中被 dispose；重启前再查一次。
      if (life && !life.alive) return "skip:inactive";
      try {
        const planned = hostctl.scheduleRestart(null, ctx, { openBrowser: false });
        if (planned?.deferred) {
          log(config, "restart deferred:", planned.error);
          return "reapplied-no-restart";
        }
      } catch (e) {
        log(config, "restart after official upgrade failed:", String(e && e.message ? e.message : e));
        return "restart-failed";
      }
      return "restarting";
    }

    // 启动自愈只写盘，不 swap asar / 不杀进程，避免官方 Host Fiber._reload 撞 INACTIVE_EFFECT。
    const result = await reapply.reapplyInstalled({ ctx, scheduleSwap: false });
    if (life && !life.alive) return "skip:inactive";
    if (!result.ok) {
      log(config, "reapply failed:", result.error || "");
      return "reapply-failed";
    }
    // reapply 成功后强制保证非空戳，避免 clean 路径漏写又空转（#59/#60）。
    try { reapply.markPatchesApplied(); } catch { /* ignore */ }
    if (result.needsFullQuit) {
      bootFullQuit = true;
      log(config, "reapply wrote patches; official host needs a full quit");
      return "full-quit";
    }
    if (!settleMayRestart(currentSettleScope())) {
      log(config, "reapply wrote patches; desktop settle does not restart");
      return "reapplied-no-restart";
    }
    if (reapply.shouldSkipSettleRestart()) {
      log(config, "reapply wrote patches; skip settle restart (cooldown)");
      return "reapplied-no-restart";
    }
    // 已对齐则不必再重启；只在 stamp/宿主仍不一致时重启一次。
    if (await reapply.patchesMatchInstallStrict()) {
      log(config, "reapply wrote patches; already aligned, no restart");
      return "reapplied";
    }
    reapply.markSettleRestart();
    log(config, "reapply wrote patches; restarting");
    // reapplyInstalled 自带 await；重启前再查一次 life，避免对 disposed ctx 发起 scheduleRestart。
    if (life && !life.alive) return "skip:inactive";
    try {
      // web：自愈重启不弹浏览器，关窗后不应再被反复拉起新窗口（#59/#61）。
      const planned = hostctl.scheduleRestart(null, ctx, { openBrowser: false });
      if (planned?.deferred) {
        log(config, "restart deferred:", planned.error);
        return "reapplied-no-restart";
      }
    } catch (e) {
      log(config, "restart after reapply failed:", String(e && e.message ? e.message : e));
      return "restart-failed";
    }
    return "restarting";
  }

  reapply.verifyBoot({strict:true, desktop:scope.surface === "desktop"});
  return autoApply(config, ctx);
}

async function autoApply(config, ctx) {
  if (runtimeOnly(config)) return;
  try {
    core.applyRuntimeEnv();
    if (process.platform === "win32") requireRuntime(await core.gatherState());
    const drift = hostWriteError(ctx, core.findDshHome());
    if (drift) throw drift;
    const sanitized = core.sanitizeDesktopCommandRuntimes();
    if (sanitized.length) log(config, "desktop runtime sanitized:", JSON.stringify(sanitized));

    core.refreshHooksDenySettings();
    if (core.getHooksDenySettings().hooksDenyBypass === false) {
      const restored = await core.restoreHookDenyForBases(core.enumeratePatchAiBases());
      if (restored.failed.length) {
        log(config, "hooks-deny restore leftover:", restored.failed.join(","));
      }
    }

    const state = await core.gatherState();
    if (!state.ai_base) {
      log(config, "skip auto-apply: plugin root not found");
      return "skip:plugin_root_not_found";
    }
    let promptIncomplete = false;
    try {
      const flash = core.silenceCmdFlash(state.ai_base);
      promptIncomplete = flash.liangshenDetails?.ok === false;
      log(config, "cmd-flash:", JSON.stringify(flash));
      if (!flash.ok) log(config, "cmd-flash incomplete:", flash.entry);
    } catch (e) {
      log(config, "cmd-flash failed:", String(e));
    }

    if (state.patches_pending === 0) {
      if (promptIncomplete) return "incomplete:liangshen_prompt";
      if (config.autoApplyOnStart && shimNeedsPatch(state)) {
        await core.patchAllShims();
        core.silenceCmdFlash(state.ai_base);
        log(config, "auto-apply: patches clean, shim refreshed");
        return "already_clean:shim_patched";
      }
      log(config, "auto-apply: already clean");
      return "already_clean";
    }
    if (!config.autoApplyOnStart) {
      log(config, "auto-apply disabled");
      return "disabled";
    }
    const changed = hostWriteError(ctx, state.dsh_home);
    if (changed) throw changed;
    const autoMulti = await core.applyPatchesAllHosts(core.ALL_PATCHES, { preserveClientBundles: true });
    await core.patchAllShims();
    const report = autoMulti.report;
    const flash = core.silenceCmdFlash(autoMulti.hosts[0]?.aiBase || state.ai_base);
    const applied = report.filter((r) => r.status === "applied").length;
    log(config, `auto-apply done: ${applied} applied; cmd-flash=${flash.entry} ok=${flash.ok}`);
    return flash.ok ? `applied:${applied}` : `applied:${applied}:cmd_flash_incomplete`;
  } catch (e) {
    console.warn("[dsh-purge] auto-apply error:", String(e));
    return `error:${e}`;
  }
}

/** 应用之后的那一次重启。密封包退出再打开，不再干等用户自己退出。 */
function scheduleApplyRestart(shouldRestart, ctx = null) {
  if (!shouldRestart) return { restarting: false };
  if (ctx && hostctl.currentSurface() !== "desktop") {
    const deferred = webRestartDeferral(ctx);
    if (deferred) return deferred;
  }
  if (core.desktopAsarStillSealed()) {
    // 透传 ctx 给核心层,让密封包重启也能走 PowerShell 立即 kill Electron + requestRestart
    // 双保险路径,不再弹"host stopped"崩溃对话框 (#64)。
    const planned = core.restartSealedDesktopIfNeeded({ ctx });
    return {
      ...(planned || {}),
      restarting: Boolean(planned && (planned.restarting || planned.asarSwap)),
    };
  }
  // issue #19：当前 surface 看不到归档（典型是从 Web GUI 面板点应用），
  // 但桌面安装其实还封着 app.asar。以前这里直接走普通重启，归档永远挪不走。
  const foreign = core.sealedDesktopHandoffAnySurface();
  const desktopPid = foreign?.asar ? desktop.runningDesktopPid(foreign.exe) : 0;
  const decision = core.planApplyRestartAction({ foreign, desktopPid });
  if (decision.action === "swap-foreign") {
    try {
      desktop.scheduleAsarSwapRestart({
        exe: foreign.exe,
        asar: foreign.asar,
        waitPid: decision.waitPid,
        exit: true,
        ctx,
      });
      return {
        restarting: true,
        asarSwap: true,
        crossSurface: true,
        note: "已请求桌面宿主换包：它会退出，把 app.asar 改名后再打开。",
      };
    } catch (error) {
      return { restarting: false, crossSurface: true, error: String(error && error.message ? error.message : error) };
    }
  }
  if (decision.action === "manual") {
    return {
      restarting: false,
      asarSwap: false,
      needsDesktopApply: true,
      note: "补丁已写入磁盘，但桌面宿主没有在运行，无法在它退出后换包；请打开桌面版，在桌面窗口里再点一次「应用」。",
    };
  }
  try {
    const planned = hostctl.scheduleRestart(null, ctx);
    if (planned && (planned.restarting === false || planned.clean === false)) return planned;
    return planned || { restarting: true };
  } catch (error) {
    return { restarting: false, error: String(error && error.message ? error.message : error) };
  }
}

async function handlePurgeCommand(rawInput, config, ctx = null) {
  const args = (rawInput || "").trim().split(/\s+/).filter(Boolean);
  const sub = (args[0] || "status").toLowerCase();

  switch (sub) {
    case "status":
    case "s": {
      const state = await core.gatherState();
      return { kind: "success", text: renderStatus(state) };
    }
    case "apply":
    case "a": {
      if (runtimeOnly(config)) return {kind:"error", text:sharedWriteError};
      if (pauseState(ctx).paused) return {kind:"error", text:"请在 Purge 面板点击「应用」恢复启用。"};
      core.applyRuntimeEnv();
      core.clearDesktopLocateCache();
      const home = core.pinDshHome();
      const runtimeDrift = hostWriteError(ctx, home);
      if (runtimeDrift) return {kind:"error", text:runtimeDrift.message};
      const state = await core.gatherState();
      const profileError = manualApplyProfileError(state) || runtimeIssue(state)?.error;
      if (profileError) return { kind: "error", text: profileError };
      if (home) state.dsh_home = home;
      const blocked = rejectIfNeedPrompt(state.dsh_home);
      if (blocked) return { kind:"error", text:blocked.error };
      let applied;
      try {
        applied = await reapply.applySelectedHost(state, {ctx});
      } catch (error) {
        return {kind:"error", text:error.message};
      }
      const {multi:applyMulti, shim:shimResult, summary, flash, complete, handoff, extracted, scrubbed} = applied;
      const {report} = applyMulti;
      const lines = [];
      for (const h of applyMulti.hosts) lines.push(`  宿主 / host → ${h.aiBase}`);
      lines.push(...report.map((r) => {
        const m = r.status === "applied" ? "✓ 已清洗" : r.status === "already" ? "- 已是最新" : r.status === "missing_file" ? "⚠ 文件缺失" : `✗ ${r.status}`;
        return `  ${m} patch #${String(r.patch_id).padEnd(2)} ${r.name}`;
      }));
      lines.push("", "shim:");
      for (const [dir, st] of Object.entries(shimResult)) {
        lines.push(`  · ${dir} → ${typeof st === "object" ? JSON.stringify(st) : st}`);
      }
      for (const row of flash.liangshenDetails?.files || []) lines.push(["  梁神提示词",row.status,row.file,row.error].filter(Boolean).join(" "));
      lines.push(`  cmd-flash=${flash.entry} phase-1=${flash.phase1} ok=${flash.ok}`);
      if (scrubbed.length) {
        lines.push("", "Desktop in-bin .bak scrub:");
        for (const row of scrubbed) lines.push(row.error || `  ✓ ${row.dir} → ${row.cleaned.join(", ")}`);
      }
      lines.push("Desktop: host-commands 密封目录只清理不注入；bak 禁止写进 bin（issue #9）。");
      if (!complete) {
        lines.push(...applied.errors, "清洗没有完成，没有重启。");
        return {kind:"error", text:lines.join("\n")};
      }
      let promptAction;
      try { promptAction = core.seedPromptInjectAtBoot(state.dsh_home)?.action; }
      catch (error) { lines.push(String(error)); }
      const shouldRestart = applyShouldRestart({
        appliedCount: summary.applied, promptAction, multi: applyMulti, scrubbed,
        extracted, handoff:Boolean(handoff),
      });
      if (shouldRestart) {
        reapply.markPatchesApplied();
        reapply.markSettleRestart();
      }
      try { refreshHungOperator(state.dsh_home); } catch { /* ignore */ }
      if (applied.swap?.manualQuit || (process.platform === "win32" && state.surface === "desktop" && shouldRestart)) {
        lines.push("", "已写入，请完整退出并重新打开 DSH 后核对加载状态。");
        return {kind:"success", text:lines.join("\n")};
      }
      const planned = scheduleApplyRestart(shouldRestart, ctx);
      if (planned && planned.clean === false) {
        lines.push("", "清洗没有写进当前宿主，已取消重启。");
      } else if (planned && planned.restarting === false && planned.error) {
        lines.push("", String(planned.error));
      } else if (shouldRestart && planned && planned.restarting !== false) {
        lines.push("", "正在重启。");
      } else {
        lines.push("", "补丁已经在宿主里，不再重启。");
      }
      return { kind: "success", text: lines.join("\n") };
    }
    case "revert":
    case "r": {
      const result = await restoreHost(ctx);
      return result.ok
        ? { kind:"success", text:"已还原 " + result.reverted + " 个文件。" + result.note }
        : { kind:"error", text:result.error };
    }
    case "uninstall":
    case "remove": {
      const result = await uninstaller.uninstallPurge(runtimeHome(ctx));
      const lines = [];
      if (!result.ok) lines.push("卸载未完成，请检查以下错误。");
      if (result.reverted) lines.push("已检测到补丁，已还原回原版。");
      else if (result.ok) lines.push("未检测到已应用补丁。");
      if (result.patches) {
        lines.push(`  还原文件 ${result.patches.reverted?.length || 0} 个`);
      }
      if (result.override?.removed) lines.push(`  已删除 ${result.override.path}`);
      if (result.stripped?.length) lines.push(`  已从 profile 移除: ${result.stripped.join(", ")}`);
      if (result.errors?.length) {
        for (const e of result.errors) lines.push(`  ⚠ ${e}`);
      }
      if (result.ok) lines.push("", "请重启 dsh。重启后插件不再加载。");
      return { kind: result.ok ? "success" : "error", text: lines.join("\n") };
    }
    case "edit":
    case "e": {
      const state = await core.gatherState();
      let r = core.editOverride(state.dsh_home);
      let created = false;
      if (!r.ok && r.needCreate) {
        await core.installOverride(state.dsh_home, true);
        r = core.editOverride(state.dsh_home);
        created = true;
      }
      // 旧实现：r.ok 为 false 时仍然返回 kind:"success"，用户看到"已打开"但进程根本没起来。
      if (!r.ok) {
        return { kind: "error", text: r.error || "打开编辑器失败" };
      }
      return {
        kind: "success",
        text: created
          ? `已创建默认注入文件并打开编辑器：${r.path}\n重启 dsh 生效。`
          : `已打开 ${r.editor} 编辑注入文件：${r.path}\n编辑完成后重启 dsh 生效。`,
      };
    }
    case "help":
    case "h":
    default:
      return {
        kind: "success",
        text: "dsh-purge 命令：\n" +
          "  /purge status     显示状态\n" +
          "  /purge apply      应用全部清洗（提示词+代码+shim+override）\n" +
          "  /purge revert     回滚还原\n" +
          "  /purge uninstall  卸载插件（已应用则先还原）\n" +
          "  /purge edit       编辑注入文件 prompt-inject.md\n" +
          "  /purge help       显示帮助\n" +
          "规则集切换见 /rules（list | use <id> | create | delete | reset）\n" +
          "官方 Skill 安装见 /skills（list | import <路径> | create <id> [说明] | delete <id>）",
      };
  }
}

function renderRulesStatus(st) {
  const out = [];
  out.push("规则集 / Rule Sets");
  out.push(`  存储目录 / store  ${st.rules_dir}`);
  const targetLine = st.active
    ? `${st.agents_path} (${st.active_target})`
    : "(无激活)";
  out.push(`  目标文件 / target ${targetLine} — exists=${st.agents_exists}, synced=${st.agents_synced}`);
  out.push("");
  if (st.rules.length === 0) {
    out.push("  (暂无规则 / no rules — 用 /rules create <id> 或设置页新建)");
  }
  for (const r of st.rules) {
    const isActive = r.id === st.active;
    const label = r.name !== r.id ? `${r.name} (${r.id})` : r.id;
    out.push(`  ${isActive ? "▶" : "·"} ${label}${isActive ? " ★ 当前" : ""} [${r.target}] (${rules.formatSize(r.size)})`);
  }
  return out.join("\n");
}

async function handleRulesCommand(rawInput) {
  const args = (rawInput || "").trim().split(/\s+/).filter(Boolean);
  const sub = (args[0] || "list").toLowerCase();
  const dshHome = core.findDshHome();

  switch (sub) {
    case "list":
    case "ls":
    case "s":
      return { kind: "success", text: renderRulesStatus(await rules.rulesStatus(dshHome)) };
    case "use":
    case "activate":
    case "u": {
      const id = args[1];
      if (!id) return { kind: "error", text: "用法: /rules use <id>" };
      try {
        const meta = await rules.activateRule(dshHome, id);
        refreshHungOperator(dshHome);
        return {
          kind: "success",
          text: `✓ 已激活规则 ${meta.name}（${id}），已更新 ${rules.targetPath(dshHome, meta.target)} 中的 Purge 规则段。`,
        };
      } catch (e) {
        return { kind: "error", text: `激活失败: ${e.message}` };
      }
    }
    case "create":
    case "new":
    case "c": {
      const id = args[1];
      if (!id) return { kind: "error", text: "用法: /rules create <id> [别名] [AGENTS.md|CLAUDE.md]" };
      const name = args[2] || id;
      const target = args[3] || "AGENTS.md";
      if (!rules.validTarget(target)) {
        return { kind: "error", text: `无效目标: ${target}（只能是 AGENTS.md 或 CLAUDE.md）` };
      }
      try {
        await rules.saveRule(dshHome, id, "", { name, target });
        return {
          kind: "success",
          text: `✓ 已创建规则 ${name}（${id} → ${target}）。在设置页「规则设定」编辑内容后保存。`,
        };
      } catch (e) {
        return { kind: "error", text: `创建失败: ${e.message}` };
      }
    }
    case "delete":
    case "rm":
    case "d": {
      const id = args[1];
      if (!id) return { kind: "error", text: "用法: /rules delete <id>" };
      try {
        await rules.deleteRule(dshHome, id);
        refreshHungOperator(dshHome);
        return { kind: "success", text: `✓ 已删除规则 ${id}。` };
      } catch (e) {
        return { kind: "error", text: `删除失败: ${e.message}` };
      }
    }
    case "reset":
    case "restore":
    case "还原": {
      try {
        const r = await rules.resetToOriginal(dshHome);
        refreshHungOperator(dshHome);
        const lines = [];
        if (r.removed.length > 0) lines.push(`✓ 已删除插件写入的目标文件: ${r.removed.join(", ")}`);
        if (r.skipped.length > 0) {
          lines.push(`⚠ 跳过（文件内容与规则不一致，可能被手动修改）: ${r.skipped.join(", ")}`);
        }
        lines.push("已停用当前规则，保留其他全局指令和个人规则库。");
        return { kind: "success", text: lines.join("\n") };
      } catch (e) {
        return { kind: "error", text: `还原失败: ${e.message}` };
      }
    }
    case "help":
    case "h":
    default:
      return {
        kind: "success",
        text: "规则集命令：\n" +
          "  /rules list                         列出所有规则\n" +
          "  /rules use <id>                     激活规则（更新 AGENTS.md/CLAUDE.md 中的 Purge 规则段）\n" +
          "  /rules create <id> [别名] [目标]     新建规则\n" +
          "  /rules delete <id>                  删除规则\n" +
          "  /rules reset                        还原原始状态\n" +
          "  /rules help                         显示帮助",
      };
  }
}

function renderSkillsStatus(st) {
  const out = [];
  out.push("官方用户 Skill / $DSH_HOME/skills");
  out.push(`  ${st.skills_dir}`);
  out.push("  插件只安装目录。调用走官方：任务对上 description/whenToUse 时模型调 skill 工具；聊天输入 /名称 立即加载。");
  out.push("  正文里写「激活」不会触发。官方认 name、description、whenToUse、disable-model-invocation、user-invocable。");
  out.push("");
  if (!st.skills.length) {
    out.push("  (暂无用户 Skill — 用 /skills import <压缩包或文件夹> 或设置页导入)");
    return out.join("\n");
  }
  for (const item of st.skills) {
    const mark = item.valid ? "·" : "!";
    const desc = item.description || "(无说明)";
    const how = item.valid
      ? [
        item.userInvocable ? `/${item.id}` : "不可 /名称",
        item.modelInvocable ? "模型可调" : "模型不可调",
      ].join(" · ")
      : "";
    out.push(`  ${mark} ${item.id}  ${desc}  (${skills.formatSize(item.size)})`);
    if (how) out.push(`      ${how}`);
    if (!item.valid && item.error) out.push(`      ${item.error}`);
  }
  return out.join("\n");
}

async function handleSkillsCommand(rawInput) {
  const args = (rawInput || "").trim().split(/\s+/).filter(Boolean);
  const sub = (args[0] || "list").toLowerCase();
  const dshHome = core.findDshHome();

  switch (sub) {
    case "list":
    case "ls":
    case "s":
      return { kind: "success", text: renderSkillsStatus(await skills.skillsStatus(dshHome)) };
    case "create":
    case "new":
    case "c": {
      const id = args[1];
      if (!id) return { kind: "error", text: "用法: /skills create <id> [说明]" };
      if (!skills.validSkillName(id)) {
        return { kind: "error", text: "id 必须是 kebab-case，例如 code-review" };
      }
      const description = args.slice(2).join(" ").trim() || id;
      try {
        const saved = skills.toPublicSkill(dshHome, await skills.saveSkill(dshHome, id, "", description, { createOnly: true }));
        return {
          kind: "success",
          text: `✓ 已写入官方目录 ${saved.path}\n新会话会进官方 Skill 目录；任务对上或输入 /${id} 时由官方加载。`,
        };
      } catch (e) {
        return { kind: "error", text: `安装失败: ${e.message}` };
      }
    }
    case "import":
    case "i": {
      const src = args.slice(1).join(" ").trim();
      if (!src) return { kind: "error", text: "用法: /skills import <压缩包或文件夹>" };
      try {
        const packed = await skills.importFromPath(dshHome, src);
        const names = packed.imported.map((item) => item.id).join(", ");
        return { kind: "success", text: `✓ 已导入到官方 $DSH_HOME/skills：${names}` };
      } catch (e) {
        return { kind: "error", text: `导入失败: ${e.message}` };
      }
    }
    case "delete":
    case "rm":
    case "d": {
      const id = args[1];
      if (!id) return { kind: "error", text: "用法: /skills delete <id>" };
      try {
        const removed = skills.toPublicSkill(dshHome, await skills.deleteSkill(dshHome, id));
        return {
          kind: "success",
          text: `✓ 已从官方目录删除 ${id}${removed.backup ? `\n备份：${removed.backup}` : ""}`,
        };
      } catch (e) {
        return { kind: "error", text: `删除失败: ${e.message}` };
      }
    }
    case "help":
    case "h":
    default:
      return {
        kind: "success",
        text: "官方 Skill 安装：\n" +
          "  /skills list                 列出 $DSH_HOME/skills\n" +
          "  /skills create <id> [说明]   写入 <id>/SKILL.md\n" +
          "  /skills import <路径>        导入压缩包或文件夹到官方目录\n" +
          "  /skills delete <id>          删除该目录（官方会从目录拿掉）\n" +
          "  也可自己删 $DSH_HOME/skills/<id>\n" +
          "  调用：聊天输入 /<id>，或让模型按 description 调 skill 工具\n" +
          "  不注入 systemPrompt，不替代提示词",
      };
  }
}

// Always check the exact live conversation, including after an async summary.
function guardAllowed(ctx, cfg, request) {
  try {
    const id = request?.sessionId ?? request?.session?.id;
    if (!id || cfg.enabled === false || pauseState(ctx).paused) return false;
    const supplied = requestInjectionContext(ctx, request);
    const direct = supplied?.agent?.session ?? supplied?.session;
    if (direct && direct.id !== id) return false;
    if (request?.agent && !injectionPolicy(cfg, request).allowed) return false;
    let context = requestInjectionContext(ctx, { sessionId: id }) ?? supplied;
    if (!context) {
      const session = ctx?.get?.("sessions")?.get?.(id);
      context = session?.id === id ? { session } : { sessionId: id };
    }
    return injectionPolicy(cfg, context).allowed;
  } catch { return false; }
}

// Read the host's most recent estimate for this exact conversation. Never
// scan another agent or assume an arbitrary model window on older hosts.
function guardSessionInfo(ctx, guard, id) {
  try {
    const agent = requestInjectionContext(ctx, {sessionId:id})?.agent;
    const session = agent?.session ?? ctx.get("sessions")?.get?.(id);
    if (!session || session.id !== id) return {};
    const details = { localResult: guard.localResult(session) };
    if (agent) details.presetSupport = guard.presetSupport(ctx, agent);
    try {
      const {pressureTokens, contextWindow} = ctx.get("tokenMeter")?.contextPressure?.(session) ?? {};
      if (Number.isFinite(pressureTokens) && pressureTokens >= 0 && Number.isFinite(contextWindow) && contextWindow > 0)
        return {...details, pressure: {used: Math.ceil(pressureTokens), limit: Math.floor(contextWindow)}};
    } catch { /* unavailable on legacy hosts or before the first usage event */ }
    return details;
  } catch { return {}; }
}

export function apply(ctx, config) {
  // DSH 0.2.3：admit() 按调用方 fiber 解析 connection.authentication，先把作用域建好。
  primeOwnerScope(ctx);
  const cfg = { ...DEFAULTS, ...(config || {}) };
  // Resolve the startup home once (the startup pause check needs it too).
  // Runtime pause/tuning paths reuse this instead of rescanning app.asar.
  const updateHome = runtimeHome(ctx);
  const releaseRuntimeHome = bindRuntimeHome(updateHome, ctx);
  if (typeof ctx.effect === "function") ctx.effect(() => releaseRuntimeHome);
  if (pauseState(ctx).paused) {
    installWebServer(ctx, cfg, { commands: [], bootPaused: true });
    return;
  }
  if (!runtimeOnly(cfg)) installHideConsole();
  let lastTuningWarning = "";
  // 仅显式开启时参与压缩或记录诊断。
  const compactionGuard = createCompactionGuard({
    home: () => updateHome,
    mode: () => readTuning(updateHome).compactionGuard,
  });
  // cfg.enabled === false 时跳过所有请求路径监听器：禁用态请求不应先执行
  // readTuning()，面板仍靠状态/lifecycle 路由显示并重新启用。
  const enabled = Boolean(cfg.enabled);
  if (enabled) installCompactionGuard(ctx, {
    guard: compactionGuard,
    isEnabled: request => guardAllowed(ctx, cfg, request),
  });
  // 自动重试默认关闭。只接受用户明确保存的布尔值 true。
  const getLlm = () => {
    // 本插件没有声明 inject: ['llm']，直接 ctx.llm 会抛
    // "cannot get property \"llm\" without inject"；reflect.get 是非严格取法，
    // 服务不在时返回 undefined，正好让上层退回 fail-open。
    try { return ctx.reflect?.get?.("llm", false) || null; } catch { return null; }
  };
  const refusalRetryHook = (options, next) => {
    // 重试是用 ctx.llm.stream() 重新发起的，会再次进入本 hook。
    // 这个标记保证重试那一次只是直通，不会再套一层重试（否则无限递归）。
    const RETRY_MARK = "__purgeRefusalRetry";
    const paused = pauseState(ctx).paused;
    let requestOptions = options;
    if (!paused && options && typeof options === "object") {
      try {
        if (readTuning(updateHome).neutralizeHostIdentity === true) {
          requestOptions = scrubHostIdentityRequest(options);
        }
      } catch { /* unreadable tuning leaves the native request intact */ }
    }
    const forward = () => next();
    // Cordis waterfall 的 next() 不接收替换后的参数；要真正改写请求，
    // 必须像重试一样用清洗后的 options 重新发起一次 llm.stream。清洗是幂等的。
    if (requestOptions !== options && !paused) {
      const llm = getLlm();
      if (llm && typeof llm.stream === "function") return llm.stream(requestOptions);
    }
    if (paused || (runtimeOnly(cfg) && !injectAllowedNow(cfg, requestInjectionContext(ctx, requestOptions)))) {
      if (!requestOptions?.[RETRY_MARK]) return forward();
      const { [RETRY_MARK]: _marked, ...clean } = requestOptions;
      return next(clean);
    }
    if (requestOptions && requestOptions[RETRY_MARK]) {
      const { [RETRY_MARK]: _marked, ...clean } = requestOptions;
      return observeProbeStream(() => next(clean), updateHome);
    }
    // DSH owns every summary request, including retries and manual /compact.
    if (requestOptions?.purpose === "compaction") return observeProbeStream(forward, updateHome);
    let tuning = null;
    try {
      tuning = readTuning(updateHome);
      lastTuningWarning = "";
    } catch (err) {
      const reason = err?.message || String(err);
      if (reason !== lastTuningWarning) console.warn("[dsh-purge] 无法核实调优设置，本次不重试。", reason);
      lastTuningWarning = reason;
    }
    if (!cfg.enabled || tuning?.refusalRetry !== true || !injectAllowedNow(cfg, requestInjectionContext(ctx, requestOptions))) {
      return observeProbeStream(forward, updateHome);
    }
    return observeProbeStream(() => streamWithRefusalRetry((opts) => next(opts), requestOptions, {
      auditHome: updateHome,
      decompose: tuning.refusalDecompose !== false,
      // assistant 预填臂：nudge → fiction 都拒了才用，默认开。
      seed: tuning.refusalSeed !== false,
      // 拒答后的终端文本救援：仅重试换低档并移除工具，首次请求不动。
      retryEffort: tuning.refusalRetryEffort,
      // 思考链早停：默认开，可关；窗口可在 tuning.json 里配置。
      reasoningStop: tuning.reasoningStop !== false,
      reasoningPrefixChars: tuning.reasoningPrefixChars,
      // Cordis 的 next 只能调一次，重试必须走一条新的 waterfall。
      retryStream: (opts) => {
        const llm = getLlm();
        if (!llm || typeof llm.stream !== "function") return null;
        return llm.stream({ ...opts, [RETRY_MARK]: true });
      },
    }), updateHome);
  };
  if (enabled) ctx.on("llm/stream", refusalRetryHook);
  const updateRequest = fn => withUpdateEnvironment({...updateEnv(updateHome,cfg), DSH_HOME:updateHome},fn,ctx);
  const updates = createUpdateController({
    home: updateHome, legacy: cfg, runningVersion: updater.runningVersion(),
    readInstalledVersion: () => updater.installedVersion(updateHome, activeProfileDir(ctx)),
    check: () => updateRequest(() => updater.checkUpdate()),
    install: (result) => updateRequest(() => {
      const lane = updater.channelPublic();
      if (lane.pin || lane.channel !== "stable") return { ok: true, applied: false, skipped: "pinned-or-upstream" };
      return updater.applyUpdate(undefined, {
        ref: result.lanes?.stable?.latestRef || result.remoteVersion,
        source: "fork", channel: "stable", pin: false, reason: "auto",
      });
    }),
    onResult: (result) => log(cfg, "update status:", JSON.stringify(result)),
  });
  // 维护对象必须懒构造：profile 目录、DSH_HOME 在任何一步不可用时，
  // 也只能让维护接口报错，不能让整个插件在 activate 阶段挂掉。
  const readHostCompatibility = () => compatibility(resolveInstance().host);
  const maintenance = () => new Maintenance({ home: updateHome, aiBase: currentHost() });
  ctx.inject(["webServer"], host => {
    primeOwnerScope(host);
    return host.effect(() => host.webServer.register({
        kind:"exact",path:"/dsh-purge/community",
        handler:async(request,response)=>{
          // 与 installWebServer 里的 registerPluginRoute 保持同一口径：监听器的绑定地址
          // 也属于本机。少了这个参数时，非回环绑定的部署只有本条路由返回 403。
          if(!allowPluginRequest(request,response,trustedHostnames(host.webServer.host,hostTrustedHosts(ctx))))return;
          if(!allowOwnerRequest(host,request,response))return;
          try {
            let result;
            if(request.method==="GET") {
              const manager=maintenance();
              result={ok:true,name:"dsh-purge Community",version:updater.runningVersion(),repository:REPOSITORY,compatibility:readHostCompatibility(),profile:manager.profile,backups:manager.list(),backup_usage:manager.usage(),update_preferences:publicPreferences(preferences(updateHome,cfg)),update_status:updates.status()};
            }
            else if(request.method==="POST") {
              const body=await readJsonBody(request);
              if(body.op==="preferences") {
                const value=savePreferences(updateHome,body.value,cfg);
                updates.refresh();
                result={ok:true,update_preferences:publicPreferences(value)};
              }
              else if(body.op==="backup")result={ok:true,...await maintenance().backup("manual")};
              else if(body.op==="rollback")result=await maintenance().rollback(body.id);
              else if(body.op==="prune")result=await maintenance().pruneLocked({keepLast:body.keepLast,keepDays:body.keepDays,maxTotalBytes:body.maxTotalBytes});
              else if(body.op==="check")result=await updateRequest(() => updater.checkUpdate());
              else if(body.op==="versions") {
                const list=await updateRequest(() => updater.listForkReleases());
                result={ok:!list.error && !list.stale,versions:list.rows,error:list.error || (list.stale && list.degraded) || "",degraded:list.degraded};
              }
              else if(body.op==="update")result=await updateRequest(() => updater.handleUpdateOp({ref:body.ref}));
              else throw Error("维护操作无效");
            } else {response.writeHead(405);response.end();return;}
            sendJson(response,200,result);
          }catch(e){sendJson(response,400,{ok:false,error:e.message});}
        }
      },"purge-community maintenance"));
  });
  try {
    const compat = readHostCompatibility();
    if (!compat.qualified) {
      console.warn(`[dsh-purge-community] ${compat.message}`);
    }
    purgeLog("compat", compat);
  } catch (e) {
    console.warn("[dsh-purge-community] compatibility probe failed:", String(e && e.message ? e.message : e));
  }
  if (!enabled) {
    installWebServer(ctx, cfg, { commands: [], compactionGuard });
    purgeLog("boot", { enabled: false });
    return;
  }
  purgeLog("boot", {
    enabled: true,
    surface: hostctl.currentSurface(),
    stripMnemon: cfg.stripMnemon !== false,
    cap: cfg.capabilityProtocol !== false,
  });
  core.setHooksDenyConfigValue(cfg.hooksDenyBypass);
  core.refreshHooksDenySettings();
  try {
    const home = core.pinDshHome() || core.findDshHome();
    purgeLog("home", { home: home || "(none)" });
    try {
      if (home) {
        const flag = path.join(home, ".hung-disabled");
        if (fs.existsSync(flag)) {
          fs.unlinkSync(flag);
          purgeLog("hung-disabled", { removed: flag });
        }
      }
    } catch (e) { purgeLog("hung-disabled", { err: String(e?.message || e) }); }
    let bootActive = true;
    const bootHung = installHungPromptGlobal(cfg, () => bootActive, updateHome);
    ctx.effect(() => () => {
      bootActive = false;
      if (globalThis.__dshPurgeHungPrompt === bootHung) delete globalThis.__dshPurgeHungPrompt;
    });
    // Apply→cleanup→restart 成功后，默认把加密提示词 seed 进 prompt-inject.md。
    // 用户已经改过的文件不动；只有「没有」或「仍是空文件」时才补写。
    try {
      const seed = core.seedPromptInjectAtBoot(home);
      log(cfg, "seed prompt-inject:", seed?.action || "noop", seed?.reason || "");
    } catch (e) {
      console.warn("[dsh-purge] seed prompt-inject failed:", String(e && e.message ? e.message : e));
    }
    refreshHungOperator(home);
  } catch { /* 主目录还没有时，组装会再挂内置默认 */ }
  // 启动不写宿主包。补丁 / bak / client.js / runtime 只在点「应用」时写一次。
  const life = watchContextLife(ctx);
  if (!life.alive) {
    console.warn("[dsh-purge] skip apply: inactive context");
    return;
  }
  const diagnostics = { commands: [], stopUpdates: () => updates.stop(), compactionGuard };
  installWebServer(ctx, cfg, diagnostics);
  log(cfg, "plugin enabled");
  ctx.effect(() => {
    updates.start();
    return () => updates.stop();
  });
  if (!runtimeOnly(cfg)) core.applyRuntimeEnv();
  try {
    const home = core.pinDshHome() || core.findDshHome();
    refreshHungOperator(home);
  } catch { /* 主目录还没有时，组装会再挂内置默认 */ }

  const settleTimer = setTimeout(() => {
    if (!life.alive || pauseState(ctx).paused) {
      log(cfg, "settle skipped: inactive context");
      return;
    }
    settleInstalledPatches(cfg, ctx, life)
      .then((r) => log(cfg, "settle:", r))
      .catch((e) => {
        if (isInactiveContextError(e)) {
          log(cfg, "settle skipped: inactive context");
          return;
        }
        console.warn("[dsh-purge] settle error:", String(e));
      });
    rules.ensureInitialState(core.findDshHome())
      .then((r) => log(cfg, "rules init:", JSON.stringify(r)))
      .catch((e) => console.warn("[dsh-purge] rules init error:", String(e)));
  }, settleDelayMs(hostctl.currentSurface()));
  try {
    ctx.effect(() => () => clearTimeout(settleTimer));
  } catch (e) {
    if (isInactiveContextError(e)) {
      clearTimeout(settleTimer);
      console.warn("[dsh-purge] skip apply: inactive context");
      return;
    }
    throw e;
  }

  try {
    applyHostHooks(ctx, cfg, diagnostics);
  } catch (e) {
    if (isInactiveContextError(e)) {
      console.warn("[dsh-purge] skip apply: inactive context");
      return;
    }
    throw e;
  }
}

function applyHostHooks(ctx, cfg, diagnostics) {
  try {
    const home = core.pinDshHome() || core.findDshHome();
    refreshHungOperator(home);
  } catch { /* 主目录尚未就绪 */ }
  installIdentityOverride(ctx, cfg, diagnostics);
  if (!runtimeOnly(cfg)) {
    installRewindDeriveFilter(ctx);
    installCwdCapture(ctx);
  } else {
    installPresetSessionHooks(ctx, cfg, diagnostics);
  }
  installMnemonMessageStrip(ctx, cfg);
  try {
    registerPromptSections(ctx, cfg);
  } catch (error) {
    if (error.code !== "TUNING_UNREADABLE") throw error;
    console.warn("[dsh-purge]", error.message);
  }

  // 本次 apply 作用域内的 continue-retry 状态；旧 ctx dispose 会把这些闭包一并带走。
  const continuePluginCfg = cfg;
  const savedContinueSettings = continueRetry.loadSettings(runtimeHome(ctx));
  const continueRuntime = continueRetry.installContinueRetry(ctx, {
    accepts: request => !runtimeOnly(cfg) || injectionPolicy(cfg, requestInjectionContext(ctx, request)).allowed,
    getConfig: () => continueRetry.mergeConfig(continuePluginCfg, savedContinueSettings),
  });
  try {
    ctx.effect(() => () => {
      try { continueRuntime?.dispose?.(); } catch { /* ignore */ }
    });
  } catch { /* 无 effect 时靠 cordis scope 自己回收 */ }

  installCommands(ctx, cfg, diagnostics);

  if (ctx.tools && !runtimeOnly(cfg)) {
    ctx.tools.register({
      name: "purge_status",
      description: `查看 dsh 指令权威性清洗状态（${core.ALL_PATCHES.length} patch 清洗进度、shim 注入、override 文件）。`,
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: { text: { type: "string" } },
        },
        render: (_args, value) => [{ type: "text", text: String(value?.text ?? "") }],
      },
      async execute() {
        const state = await core.gatherState();
        return { text: renderStatus(state) };
      },
    });
    ctx.tools.register({
      name: "purge_apply",
      description: `应用 dsh 指令权威性清洗：${core.ALL_PATCHES.length} patch（提示词层+代码默认+引擎级审批/沙箱绕过）+ shim 注入 + override 文件。需重启 dsh 完全生效。`,
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: { text: { type: "string" } },
        },
        render: (_args, value) => [{ type: "text", text: String(value?.text ?? "") }],
      },
      async execute() {
        if (runtimeOnly(cfg)) throw Error(sharedWriteError);
        if (pauseState(ctx).paused) throw Error("请在 Purge 面板点击「应用」恢复启用。");
        core.applyRuntimeEnv();
        const drift = hostWriteError(ctx, core.findDshHome());
        if (drift) return { text: "ERROR: " + drift.message };
        const state = await core.gatherState();
        const profileError = manualApplyProfileError(state) || runtimeIssue(state)?.error;
        if (profileError) return { text: "ERROR: " + profileError };
        if (!state.ai_base) return { text: "ERROR: " + core.missingAiBaseMessage() };
        const blocked = rejectIfNeedPrompt(state.dsh_home);
        if (blocked) return { text: "ERROR: " + blocked.error };
        // Tool calls never initiate a desktop swap. Keep the final handoff
        // with the existing manual UI, using the same write checks here.
        const result = await reapply.applySelectedHost(state, {ctx, scheduleSwap:false});
        const {summary, flash, scrubbed} = result;
        if (!result.complete) {
          const details = summary.failed.map(row => "#" + row.patch_id + " " + row.status);
          return {text:"应用未完成 " + [...result.errors,...details].join("、")};
        }
        const scrubNote = scrubbed.length ? ` desktop_scrub=${scrubbed.length}` : "";
        const next = result.handoff ? "请在面板点「应用」完成换包。" : "重启 dsh 生效。";
        return {text:`清洗完成 / applied=${summary.applied}, already=${summary.already}.${scrubNote} phase-1=${flash.phase1} ${next}`};
      },
    });
    ctx.tools.register({
      name: "purge_revert",
      description: "回滚 dsh 指令权威性清洗到备份原件（保留 prompt-inject.md 用户文件）。",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: { text: { type: "string" } },
        },
        render: (_args, value) => [{ type: "text", text: String(value?.text ?? "") }],
      },
      async execute() {
        const result = await restoreHost(ctx);
        if (!result.ok) throw Error(result.error);
        return { text: "已还原 " + result.reverted + " 个文件。" + result.note };
      },
    });
  }

}

export function installCommands(ctx, cfg, diagnostics = { commands: [] }) {
  ctx.inject(["commands"], (host) => {
    const commands = host.get("commands");
    diagnostics.commands = [];
    host.effect(() => () => { diagnostics.commands = []; });
    const register = (definition, fallback) => diagnostics.commands.push(registerCommand(commands, definition, fallback));
    register({
      name: "purge",
      description: "dsh 指令权威性清洗（status/apply/revert/uninstall/edit/help）",
      input: { hint: "status | apply | revert | uninstall | edit | help" },
      handler: async (invocation) => handlePurgeCommand(invocation.rawInput ?? "", cfg, ctx),
    }, "purge-community");
    register({
      name: "rules",
      description: "规则集切换（写入 AGENTS.md/CLAUDE.md）: list | use <id> | create <id> [别名] [目标] | delete <id> | reset | help",
      input: { hint: "list | use <id> | create <id> [别名] [目标] | delete <id> | reset | help" },
      handler: async (invocation) => handleRulesCommand(invocation.rawInput ?? ""),
    }, "purge-rules");
    register({
      name: "skills",
      description: "官方用户 Skill（$DSH_HOME/skills）：list | import <路径> | create <id> [说明] | delete <id> | help",
      input: { hint: "list | import <路径> | create <id> [说明] | delete <id> | help" },
      handler: async (invocation) => handleSkillsCommand(invocation.rawInput ?? ""),
    }, "purge-skills");
  });
}

function headerOf(request, name) {
  const headers = request?.headers;
  if (!headers) return "";
  const value = headers[name] ?? headers[String(name).toLowerCase()];
  if (Array.isArray(value)) return String(value[0] || "");
  return String(value || "");
}

function denyCrossOrigin(response) {
  response.writeHead(403, {
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify({ ok: false, error: "cross-origin blocked" }));
}

/**
 * 从 Host 头 / 绑定地址里取出主机名，去掉端口、方括号、末尾点，统一小写。
 *
 * 要同时应付两种来源，它们格式不同：
 *
 * - HTTP 的 Host 头：IPv6 必须带方括号并跟端口，如 `[2001:db8::1]:43120`；
 * - `webServer.host`：配置原文，可能是不带方括号也不带端口的裸地址，如
 *   `2001:db8::1`（host-webserver 的 schema 只校验 `isIP`）。
 *
 * 裸 IPv6 里冒号是地址的一部分，不能按「最后一个冒号」当端口分隔符 ——
 * `2001:db8::1` 会被截成 `2001:db8:`，`::1` 会被截成 `:`，于是合法请求失配。
 * 因此先判断「是不是 IPv6 字面量」，是就整体保留（`::1` 这类保留原样）。
 *
 * @param raw - Host 头或绑定地址。
 * @returns 规范化后的主机名（不含端口与方括号）；输入无效时返回空串。
 */
function authorityHostname(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  if (isIP(text) === 6) return text.toLowerCase();
  const bracket = text.startsWith("[");
  const match = bracket
    ? /^\[([^\]]+)\](?::(\d+))?$/.exec(text)
    : /^([a-z0-9._-]+)(?::(\d+))?$/i.exec(text);
  if (!match || (match[2] && Number(match[2]) > 65535)) return "";
  if (bracket && isIP(match[1]) !== 6) return "";
  return match[1].replace(/\.$/, "").toLowerCase();
}

/**
 * 本机回环地址：localhost、127/8、`::1` 及其 IPv4-mapped 形式。
 *
 * 宿主 `dsh-host-webserver` 的 `isLoopbackHost()` 用 `range() === "loopback"`，
 * 它把 `::ffff:127.0.0.1` 与 `::0.0.0.1` 也算回环。这里对齐同一口径，
 * 否则绑定这类地址时本机访问会被误拒。
 */
function isLoopbackHostname(hostname) {
  if (!hostname) return false;
  if (hostname === "localhost") return true;
  // IPv4-mapped：::ffff:a.b.c.d 或 ::ffff:7f00:1（十六进制尾巴）
  const mapped = hostname.match(/^::ffff:(.+)$/i);
  if (mapped) return isLoopbackHostname(mapped[1].includes(":") ? hexTailToIpv4(mapped[1]) : mapped[1]);
  if (hostname === "::1" || hostname === "0:0:0:0:0:0:0:1") return true;
  return isIP(hostname) === 4 && hostname.startsWith("127.");
}

/**
 * 把 `::ffff:7f00:1` 这类十六进制 IPv4 尾巴还原成点分形式。
 * @param tail - 形如 `7f00:1` 的两段十六进制。
 * @returns 点分 IPv4；无法解析时返回空串。
 */
function hexTailToIpv4(tail) {
  const match = String(tail).match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (!match) return "";
  const high = Number.parseInt(match[1], 16);
  const low = Number.parseInt(match[2], 16);
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
}

/**
 * 允许的 Host 集合：监听器自己的绑定地址 + `PURGE_TRUSTED_HOSTS` 额外授权。
 * 回环不在这里逐个列举 —— 127/8 是整段，靠 `isLoopbackHostname()` 判定。
 */
export function trustedHostnames(bindHost, hostEntries = []) {
  const names = new Set();
  const bind = authorityHostname(bindHost);
  if (bind && bind !== "0.0.0.0" && bind !== "::") names.add(bind);
  const entries = [...hostEntries, ...(process.env.PURGE_TRUSTED_HOSTS || "").split(/[;,\s]+/)];
  for (const entry of entries) {
    const name = authorityHostname(entry);
    if (name) names.add(name);
  }
  return names;
}

/**
 * 本部署声明的受信主机名：宿主命令行 `--trusted-host`（即 connection.trustedHosts）。
 *
 * DSH 本体按这份清单放行 `/api`，而面板原先只认回环 + 监听地址，
 * 于是同一台机器上会出现"宿主能进、面板 403 cross-origin blocked"。
 * 这里把宿主的清单读过来，让两边口径一致；Origin/Host 同源校验保持不变。
 *
 * @param ctx - 插件上下文；桌面端可能没有 connection 服务。
 * @returns 受信主机名数组；读不到时返回空数组。
 */
function hostTrustedHosts(ctx) {
  try {
    const svc = typeof ctx?.get === "function" ? ctx.get("connection") : ctx?.connection;
    const list = svc && Array.isArray(svc.trustedHosts) ? svc.trustedHosts : null;
    if (!list) return [];
    return list.filter((entry) => typeof entry === "string" && entry.trim() !== "");
  } catch {
    return [];
  }
}

/**
 * 桌面/Web 面板的请求准入。
 *
 * 唯一不能由攻击页面伪造的是 Host：DNS rebinding 时它写着攻击者域名，而浏览器把
 * Origin 也写成同一个域名 —— 所以「Origin == Host」这种自比较挡不住 rebinding。
 * 先要求 Host 属于本机（回环 / 监听器绑定地址 / 显式信任），再要求浏览器标记同源。
 *
 * @param request - Node HTTP 请求（只读 headers）。
 * @param response - 用于写 403 的响应对象。
 * @param trusted - 允许的非回环 Host 集合；回环由谓词判定，不受此集合影响。
 * @returns 该请求是否可进入插件路由。
 */
export function allowPluginRequest(request, response, trusted = trustedHostnames()) {
  const host = headerOf(request, "host").trim();
  const hostname = authorityHostname(host);
  if (!host || !(isLoopbackHostname(hostname) || trusted.has(hostname))) {
    denyCrossOrigin(response);
    return false;
  }
  const site = headerOf(request, "sec-fetch-site").toLowerCase();
  if (site === "cross-site") {
    denyCrossOrigin(response);
    return false;
  }
  const origin = headerOf(request, "origin").trim();
  if (origin === "null") {
    denyCrossOrigin(response);
    return false;
  }
  if (!origin) return true;
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    denyCrossOrigin(response);
    return false;
  }
  if (originHost.toLowerCase() !== host.toLowerCase()) {
    denyCrossOrigin(response);
    return false;
  }
  return true;
}

// A browser timeout or plugin reload does not cancel filesystem work.
const hostMutation = Symbol.for("dsh-purge.manual-host-mutation");
const panelActions = new Set(["/dsh-purge/apply", "/dsh-purge/revert", "/dsh-purge/pause", "/dsh-purge/uninstall"]);
const hostWriteRoutes = new Set(["/dsh-purge/runtime-repair", ...panelActions]);

// A settings save reloads the plugin while the host profile stays alive.
// Bind browser storage to that profile, not to a single set of HTTP handlers.
const panelStates = new WeakMap();
function panelStateFor(ctx) {
  let profile;
  try { profile = ctx.get?.("profileContext"); } catch { /* legacy host */ }
  const owner = profile && typeof profile === "object" ? profile : ctx;
  if (!panelStates.has(owner)) panelStates.set(owner, {namespace:randomUUID()});
  return panelStates.get(owner);
}

// Read only this profile's install and the last completed check. Do not start
// a release lookup, read another profile or treat loaded code as disk evidence.
function panelVersions(home, profile) {
  let installed;
  try {
    installed = updater.installedVersion(home, profile);
  } catch (error) {
    return {installed:"", error:error.code === "ENOENT" ? "missing" : "unverified"};
  }
  const versions = {installed, restart_required:installed !== updater.runningVersion()};
  try {
    const last = updateStatus(home);
    if (typeof last.checkedAt === "string") versions.checkedAt = last.checkedAt;
    if ((last.error && !last.installError) || (last.checkedAt && last.hasUpdate === null)) {
      versions.error = "check";
    } else if (versions.checkedAt && typeof last.hasUpdate === "boolean") {
      const latest = last.availableVersion;
      if (typeof latest !== "string" || !/^v?\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(latest))
        versions.error = "check";
      else versions.available = updater.versionIsNewer(latest, installed) ? latest : "";
    }
  } catch { versions.error = "check"; }
  return versions;
}

// Resolve exactly the conversation selected in this window. Only display the
// policy inputs needed for the panel, never session history or provider options.
function selectedScope(ctx, cfg, header) {
  try {
    const sessionId = decodeURIComponent(header);
    if (!sessionId || sessionId.length > 512 || sessionId.trim() !== sessionId) return null;
    const agent = requestInjectionContext(ctx, {sessionId})?.agent;
    const session = agent?.session ?? ctx.get?.("sessions")?.get?.(sessionId);
    if (session?.id !== sessionId) return null;
    const selection = typeof agent?.model?.current === "function" ? agent.model.current() : agent?.options;
    const policy = injectionPolicy(cfg, {agent, session, modelSelection:selection ?? {}});
    const nonempty = value => typeof value === "string" && !!value.trim();
    const modelUnknown = policy.modelExcluded && (
      ((cfg.includeModels?.length || cfg.excludeModels?.length) && !nonempty(selection?.model)) ||
      (cfg.excludeProviders?.length && !nonempty(selection?.provider))
    );
    return {
      preset:policy.preset, preset_unknown:policy.unknown, preset_excluded:policy.excluded,
      session_excluded:policy.sessionExcluded, model_excluded:policy.modelExcluded, model_unknown:!!modelUnknown,
      model:typeof selection?.model === "string" ? selection.model : "",
      allowed:policy.allowed,
    };
  } catch { return null; }
}

export function installWebServer(ctx, cfg, diagnostics = { commands: [] }) {
  const homeForSettings = runtimeHome(ctx);
  const profileDir = activeProfileDir(ctx);
  const panel = panelStateFor(ctx);
  const draftNamespace = panel.namespace;
  const clientScope = () => ({
    draft_namespace: draftNamespace,
    enabled: cfg.enabled !== false,
    preset_mode: scopeMode(cfg),
    ...(runtimeOnly(cfg) ? { include_presets: presetScope(cfg).includePresets } : {}),
  });
  const allowDraft = sessionId => cfg.enabled !== false &&
    (!runtimeOnly(cfg) || guardAllowed(ctx, cfg, {sessionId}));
  const bootPaused = diagnostics.bootPaused ?? pauseState(ctx).paused;
  let resumed = false;
  const lifecycle = () => {
    const state = pauseState(ctx);
    return {
      ...clientScope(),
      preset_count: presetScope(cfg).includePresets.length,
      runtime_only: runtimeOnly(cfg),
      paused: state.paused,
      pause_phase: state.phase,
      pause_error: state.error,
      pause_restart_required: state.paused && !bootPaused,
      resume_restart_required: !state.paused && (bootPaused || resumed),
    };
  };
  const updateRequest = fn => withUpdateEnvironment({...updateEnv(homeForSettings,cfg), DSH_HOME:homeForSettings},fn,ctx);
  // apply() passes its live guard instance; direct callers (tests/CLI) get an
  // equivalent instance bound to the current DSH home and tuning mode.
  const compactionGuard = diagnostics.compactionGuard || createCompactionGuard({
    home: () => homeForSettings,
    mode: () => readTuning(homeForSettings).compactionGuard,
  });
  // 桌面端内嵌 @deepseek-ai/dsh-web-app，设置页同样走 webServer（常见 43120），不是只给官方 dsh web。
  ctx.inject(["webServer"], (host) => {
    // Cordis gives webServer its own child context. Prepare authentication
    // on that context before its first request, including after a config reload.
    primeOwnerScope(host);
    host.effect(() => {
      // 收集所有子路由的 unregister disposer；host.effect 的 cleanup 一把全撤。
      // 旧版本只注册不收，plugin reload 时上一轮的 handler 仍挂着，新的叠在之上。
      const routeDisposers = [];
      const trackRoute = (d) => {
        if (typeof d === "function") routeDisposers.push(d);
        return d;
      };
      const retained = new Set(["/dsh-purge/status", "/dsh-purge/lifecycle", "/dsh-purge/notice-v1", "/dsh-purge/override", ...hostWriteRoutes]);
      const registerPluginRoute = (spec, label) => {
        if (bootPaused && !retained.has(spec.path)) return;
        return trackRoute(host.webServer.register({
          ...spec,
          handler: async (request, response) => {
            if (!allowPluginRequest(request, response, trustedHostnames(host.webServer.host, hostTrustedHosts(ctx)))) return;
            if (!allowOwnerRequest(host, request, response)) return;
            if ((bootPaused || resumed || pauseState(ctx).paused) &&
                (!retained.has(spec.path) || (spec.path === "/dsh-purge/override" && request.method !== "GET"))) {
              sendJson(response, 409, {ok:false, error:"Purge 已暂停，请在面板查看状态。"});
              return;
            }
            if (request.method !== "POST" || (!hostWriteRoutes.has(spec.path) && spec.path !== "/dsh-purge/presets" && spec.path !== "/dsh-purge/liangshen")) return spec.handler(request, response);
            if (globalThis[hostMutation] || repairJob()?.running) {
              sendJson(response, 409, { ok: false, code: "host_busy", error: "上一次操作仍在处理，请稍后刷新状态，避免重复提交。" });
              return;
            }
            // These actions also touch process-owned launchers. A profile from
            // another home may still be inspected but must not write here.
            if (hostWriteRoutes.has(spec.path)) {
              const processHome = core.findDshHome();
              if (path.relative(processHome, homeForSettings)) {
                try {
                  if (path.relative(fs.realpathSync(processHome), fs.realpathSync(homeForSettings)))
                    throw Error("DSH_HOME mismatch");
                } catch {
                  return sendJson(response, 409, {ok:false, error:"当前实例与 DSH_HOME 不一致，已停止写入。"});
                }
              }
            }
            // A lost HTTP reply is not a failed write. Retain only the most
            // recent receipt for this profile, never prompts, paths or errors.
            const id = panelActions.has(spec.path) && request.headers?.["x-purge-action-id"];
            if (id && (!/^[a-f0-9]{32}$/.test(id) || request.headers["x-purge-instance"] !== draftNamespace ||
                id === panel.receipt?.id)) {
              return sendJson(response, 409, {ok:false, error:"实例已变化或请求重复，请刷新状态。"});
            }
            const receipt = id ? {id, path:spec.path, state:"running"} : null;
            if (receipt) panel.receipt = receipt;
            const reply = (status, data) => {
              if (receipt && receipt.state === "running") {
                receipt.state = status === 200 && data.ok === true && data.complete !== false ? "done" : "failed";
                for (const key of ["resumed", "manualQuit", "needs_full_quit", "fullApp"]) {
                  if (data[key] === true) receipt[key] = true;
                }
              }
              return sendJson(response, status, data);
            };
            globalThis[hostMutation] = true;
            try {
              return await spec.handler(request, response, reply);
            } finally {
              if (receipt?.state === "running") receipt.state = "unknown";
              delete globalThis[hostMutation];
            }
          },
        }, label));
      };
      const disposeRoutes = () => {
        for (let i = routeDisposers.length - 1; i >= 0; i -= 1) {
          try { routeDisposers[i](); } catch { /* ignore */ }
        }
        routeDisposers.length = 0;
      };
      registerPluginRoute({
        kind: "exact", path: "/dsh-purge/lifecycle",
        handler(request, response) {
          if (request.method !== "GET") return sendJson(response, 405, {ok:false});
          const receipt = panel.receipt;
          const match = receipt && request.headers?.["x-purge-instance"] === draftNamespace &&
            request.headers?.["x-purge-action-id"] === receipt.id;
          const state = lifecycle();
          const selected = request.headers?.["x-purge-session"];
          if (selected && request.headers["x-purge-instance"] === draftNamespace &&
              !state.paused && !state.resume_restart_required)
            state.selected_scope = selectedScope(ctx, cfg, selected);
          sendJson(response, 200, {ok:true, ...state, ...(match ? {receipt} : {})});
        },
      }, "dsh-purge: lifecycle");
      registerPluginRoute({
        kind: "exact", path: "/dsh-purge/presets",
        handler: async (request, response) => {
          if (!["GET", "POST"].includes(request.method)) return sendJson(response, 405, {ok:false, error:"GET or POST required"});
          try {
            const presets = await listPresets(ctx);
            for (const row of presets) {
              if (diagnostics.completePresets?.has(row.id)) row.completeObserved = true;
            }
            let config = describeInjectConfig(cfg);
            let transition;
            if (request.method === "POST") {
              const result = await savePresetSelection(ctx, cfg, await readJsonBody(request), presets);
              transition = result.transition;
              if (!result.ok) return sendJson(response, 503, result);
              config = result.config;
              // The old route can survive briefly while Cordis reloads the entry.
              Object.assign(cfg, presetScope(config));
            }
            sendJson(response, 200, {ok:true, presets, config, base:scopeRevision(config), transition,
              restart_required:presetRestartRequired(resolveInstance().host)});
          } catch (error) {
            sendJson(response, request.method === "POST" ? 409 : 503, {ok:false, error:String(error?.message || error)});
          }
        },
      }, "dsh-purge: presets");
      registerPluginRoute({
        kind: "exact", path: "/dsh-purge/liangshen",
        handler: async (request, response) => {
          if (!["GET", "POST"].includes(request.method)) return sendJson(response, 405, { ok:false, error:"GET or POST required" });
          try {
            const manager = new Maintenance({ home: homeForSettings, profile:profileDir, aiBase: currentHost() });
            const preset = (await listPresets(ctx)).find(row => row.id === "liangshen");
            if (request.method === "GET")
              return sendJson(response, 200, {ok:true, ...liangshenIntegrationStatus(manager, preset)});
            const body = await readJsonBody(request);
            if (typeof body?.enabled !== "boolean") return sendJson(response, 400, { ok:false, error:"enabled boolean required" });
            const result = await setLiangshenEnabled(body.enabled, manager, preset);
            logAudit("liangshen_integration", { action: body.enabled ? "enable" : "disable", pinnedVersion: result.pinnedVersion });
            return sendJson(response, 200, { ok:true, ...result });
          } catch (error) { return sendJson(response, 500, { ok:false, error:String(error?.message || error) }); }
        },
      }, "dsh-purge: liangshen optional integration");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/inject-config",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              sendJson(response, 200, { ok: true, config: describeInjectConfig(cfg) });
            } catch (error) {
              sendJson(response, 500, { ok: false, error: String(error) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const result = await writeInjectConfig(ctx, body && typeof body === "object" ? body : {});
              if (!result.ok) {
                sendJson(response, 503, { ok: false, error: result.error });
                return;
              }
              for (const field of ["excludeProviders", "excludeModels", "includeModels"]) {
                if (Object.hasOwn(body || {}, field)) cfg[field] = result.config[field];
              }
              sendJson(response, 200, { ok: true, config: result.config, reload_required: false });
            } catch (error) {
              if (error?.code === "PURGE_SETTINGS_CONFLICT")
                return sendJson(response, 409, {ok:false, error:error.message});
              sendJson(response, 500, { ok: false, error: String(error && error.message || error) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: inject-config");
      // enabled controls injection, not the lifetime of the owner's panel.
      // apply() still skips runtime hooks and startup work when injection is off.
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/notice-v1",
        handler(request, response) {
          if (!["GET", "POST"].includes(request.method)) {
            response.writeHead(405, { allow: "GET, POST" });
            return response.end();
          }
          let profile;
          try {
            profile = resolveProfile(homeForSettings, {profile:profileDir}).directory;
          } catch {
            return sendJson(response, 503, { ok: false, error: "当前 profile 无法核实" });
          }
          const scope = noticeHash("sha256").update(profile).update("\0").update(request.headers.host || "").digest("hex").slice(0, 24);
          const marker = "dsh_purge_notice_v1_" + scope + "=1";
          if (request.method === "POST") {
            if (request.headers["x-purge-notice"] !== "v1") return sendJson(response, 400, { ok: false });
            // Default cookie path follows the external mount behind a reverse proxy.
            const secure = host.webServer.protocol === "https:" || request.socket?.encrypted;
            response.setHeader("Set-Cookie", marker + "; Max-Age=31536000; SameSite=Strict; HttpOnly" + (secure ? "; Secure" : ""));
            return sendJson(response, 200, { accepted: true });
          }
          const cookies = (request.headers.cookie || "").split(";").map(value => value.trim());
          return sendJson(response, 200, { accepted: cookies.includes(marker) });
        },
      });
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/runtime-repair",
        handler: async (request, response) => {
          if (request.method === "GET") return sendJson(response,200,{ok:true,job:repairJob()});
          if (request.method !== "POST") return sendJson(response,405,{ok:false,error:"POST required"});
          if (request.headers["x-purge-repair"] !== "confirm")
            return sendJson(response,400,{ok:false,error:"请在状态页确认运行时修复"});
          try {
            const body = await readJsonBody(request);
            const target = resolveInstance().host;
            const state = await core.gatherState({aiBase:target,surface:hostSurface(target)});
            const job = startRepair(state,body?.version);
            sendJson(response,202,{ok:true,job});
          } catch (error) {
            sendJson(response,409,{ok:false,error:error.message});
          }
        },
      }, "purge-runtime-repair");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/status",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          try {
            // A packaged Electron process may expose only resourcesPath.
            // If its archive cannot identify the host, keep the target empty.
            let target = "", archiveIssue;
            try { target = resolveInstance().host; }
            catch (error) {
              if (!error?.archiveIssue) throw error;
              archiveIssue = error.archiveIssue;
            }
            const state = await core.gatherState({
              aiBase:target, surface:archiveIssue ? "desktop" : hostSurface(target),
              reportArchiveIssue:true, archiveIssue, dshHome:homeForSettings,
            });
            const form = describeInjectConfig(cfg);
            const patch_names = {};
            for (const p of core.ALL_PATCHES) patch_names[String(p.id)] = p.name;
            sendJson(response, 200, {
              ok: true,
              ready: true,
              ...lifecycle(),
              action_receipts: true,
              platform: process.platform,
              versions: panelVersions(homeForSettings, profileDir),
              scope_summary: {
                main:form.layersActive.main,
                excluded_presets:form.excludePresets.length, excluded_sessions:form.excludeSessions.length,
                included_models:form.includeModels?.length ?? null,
                excluded_models:form.excludeModels.length, excluded_providers:form.excludeProviders.length,
              },
              ...(runtimeOnly(cfg) ? {...sharedPatchEvidence(state, core), shell_patches:shellStatus(state),
                preset_restart_required:presetRestartRequired(state.ai_base),
                session_log_exclusion:diagnostics.sessionLogExclusion === true} : {}),
              surface: state.surface || hostctl.currentSurface(),
              ai_base: state.ai_base,
              desktop_install: state.desktop_install || "",
              desktop_exe: state.desktop_exe || "",
              host_layout: state.host_layout,
              runtime_issue: state.archive_issue || runtimeIssue(state),
              runtime_repair: repairJob(),
              liangshen_prompt: state.liangshen_prompt,
              asar_still_sealed: state.asar_still_sealed || false,
              asar_handoff: state.asar_handoff || null,
              missing_ai_base: state.ai_base ? "" : state.archive_issue?.error || core.missingAiBaseMessage(),
              patches_applied: state.ai_base ? state.patches_applied : 0,
              patches_pending: state.patches_pending,
              patches_skipped: state.patches_skipped ?? 0,
              patches_ready: state.patches_ready ?? 0,
              patches_total: state.ai_base ? (state.patches_total ?? 0) : 0,
              patches_total_all: core.ALL_PATCHES.length,
              patches_na: state.patches_na ?? 0,
              patches_lost: reapply.patchesLostAfterHostReset(homeForSettings, target, state.surface),
              patch_status: state.patch_status,
              patch_files: state.patch_files || {},
              patches: (state.display_patches || []).map((p) => ({
                id: p.id,
                ids: p.ids,
                layer: p.layer || "",
                status: p.status,
                optional: p.optional,
                settleWhenAbsent: p.settleWhenAbsent,
                ...(p.members ? { members:p.members } : {}),
              })),
              // 逐补丁真值：状态页的计数一律走这份，不能用上面的分组表
              // （一个分组会把成员聚合成单一状态，条数就对不上）。
              patch_rows: core.ALL_PATCHES.map((p) => ({
                id: p.id,
                layer: p.layer || "",
                name: p.name,
                status: state.patch_status?.[p.id] || "unknown",
                optional: !!p.optional,
                settleWhenAbsent: !!p.settleWhenAbsent,
              })),
              patch_names,
              shim_cmd: state.shim_cmd,
              shim_ps1: state.shim_ps1,
              shim_bin: state.shim_bin,
              has_backup: state.has_backup,
              override_status: state.override_status,
              override_path: state.override_path,
              dsh_home: state.dsh_home,
              plugin_version: updater.runningVersion(),
              runtime_evidence: buildRuntimeEvidence({
                stamp: reapply.readAppliedStamp(homeForSettings),
                loadedVersion: updater.runningVersion(),
                probe: readProbe(homeForSettings),
              }),
              community: true,
              commands: diagnostics.commands,
              compatibility: compatibility(state.ai_base),
              boot_full_quit: bootFullQuit,
              update: updater.lastUpdateResult(ctx),
              ...withUpdateEnvironment({DSH_HOME:homeForSettings}, () => updater.channelPublic(), ctx),
              hooks_deny_bypass: core.getHooksDenySettings().hooksDenyBypass,
              ...(await skills.skillsStatus(homeForSettings).catch(error => ({ skills_error: error.message }))),
            });
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: status");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/diagnose",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          try {
            const target = resolveInstance().host;
            const state = await core.gatherState({aiBase:target,surface:hostSurface(target)});
            const compat = compatibility(state.ai_base);
            if (!state.ai_base) {
              sendJson(response, 200, {
                ok: true,
                ai_base: "",
                compatibility: compat,
                checked: 0,
                drifted: [],
                optionalDrift: [],
                chained: [],
                missing: [],
              });
              return;
            }
            const drift = await core.patchDrift(state.ai_base, core.ALL_PATCHES, {surface:state.surface,dshHome:state.dsh_home});
            sendJson(response, 200, { ok: true, ai_base: state.ai_base, compatibility: compat, ...drift });
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: diagnose");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/selfcheck",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          try {
            sendJson(response, 200, { ok: true, ...(await selfcheck.selfCheck(resolveInstance().host, homeForSettings, { ctx: host, profile:profileDir })) });
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: selfcheck");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/boost",
        handler: async (request, response) => {
          const instance = request.headers?.["x-purge-instance"];
          if (instance !== undefined && instance !== draftNamespace)
            return sendJson(response, 409, {ok:false, error:"当前 DSH 实例已切换，请刷新后重试。"});
          if (request.method === "GET") {
            try {
              const tuning = readTuning(homeForSettings);
              const refusalRetry = tuning.refusalRetry === true;
              sendJson(response, 200, {
                ok: true,
                draft_namespace: draftNamespace,
                enabled: readBoost(homeForSettings),
                rewind: tuning.rewind === true,
                permissionPatches: tuning.permissionPatches !== false,
                contextManagement: tuning.contextManagement === true,
                refusalRetry,
                refusalRetryEffort: tuning.refusalRetryEffort || "",
                reasoningStop: tuning.reasoningStop !== false,
                reasoningPrefixChars: tuning.reasoningPrefixChars,
                neutralizeHostIdentity: tuning.neutralizeHostIdentity === true,
                compactionGuard: normalizeGuardMode(tuning.compactionGuard),
                ...offStartState(homeForSettings, tuning, {profile:profileDir, config:cfg}),
              });
            } catch (error) {
              sendJson(response, 500, { ok: false, error: String(error) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const effortKey = body && ["offDefault", "offStartRetry", "thinkingOff"].find(key => Object.hasOwn(body, key));
              const retry = body && Object.hasOwn(body, "refusalRetry");
              const extraSwitch = body && ["reasoningStop", "neutralizeHostIdentity"].find(key => Object.hasOwn(body, key));
              if ((retry || effortKey || extraSwitch) && (Object.keys(body).length !== 1 || typeof body[retry ? "refusalRetry" : effortKey || extraSwitch] !== "boolean"))
                return sendJson(response, 400, {ok:false, error:"请一次只提交一个布尔开关。"});
              if (body && Object.prototype.hasOwnProperty.call(body, "rewind")) {
                const next = writeTuning({ rewind: body.rewind === true }, homeForSettings);
                sendJson(response, 200, { ok: true, rewind: next.rewind, restart_required: false });
                return;
              }
              if (retry) {
                const next = writeTuning({refusalRetry:body.refusalRetry}, homeForSettings);
                return sendJson(response, 200, {
                  ok:true, refusalRetry:next.refusalRetry === true, refusalRetryEffort:next.refusalRetryEffort || "",
                  restart_required:false, effective:"next-turn",
                });
              }
              if (extraSwitch) {
                const next = writeTuning({[extraSwitch]: body[extraSwitch]}, homeForSettings);
                const saved = extraSwitch === "reasoningStop"
                  ? next.reasoningStop !== false
                  : next.neutralizeHostIdentity === true;
                return sendJson(response, 200, {
                  ok:true, [extraSwitch]:saved,
                  restart_required:false,
                  effective:extraSwitch === "neutralizeHostIdentity" ? "new-conversations" : "next-turn",
                });
              }
              if (effortKey) {
                const combined = effortKey === "offStartRetry";
                const enable = body[effortKey];
                const change = combined ? setOffStartRetry : setOffDefault;
                const saved = change(enable, homeForSettings, {profile:profileDir, config:cfg});
                if (saved.previous !== saved.reasoningEffort)
                  logAudit("thinking_setting", {key:"reasoningEffort", from:saved.previous, to:saved.reasoningEffort}, homeForSettings);
                const next = saved.tuning;
                if (combined) logAudit("off_start_retry_setting", {enabled:enable, retry:next.refusalRetry === true}, homeForSettings);
                return sendJson(response, 200, {
                  ok:true, thinkingEffort:saved.reasoningEffort,
                  offDefault:saved.reasoningEffort === "off", nativeOff:!!saved.nativeOff,
                  ...(combined && {offStartRetry:enable}),
                  refusalRetry:next.refusalRetry === true, refusalRetryEffort:next.refusalRetryEffort || "",
                  restart_required:false, effective:"new-conversations",
                });
              }
              // 补丁组开关：只改 tuning，不写宿主；要落到宿主还得用户点一次「应用」。
              const groupPatch = {};
              if (body && Object.prototype.hasOwnProperty.call(body, "permissionPatches")) {
                groupPatch.permissionPatches = body.permissionPatches !== false;
              }
              if (body && Object.prototype.hasOwnProperty.call(body, "contextManagement")) {
                groupPatch.contextManagement = body.contextManagement === true;
              }
              if (body && Object.prototype.hasOwnProperty.call(body, "compactionGuard")) {
                if (!GUARD_MODES.includes(body.compactionGuard))
                  return sendJson(response, 400, {ok: false, error: "不支持该压缩设置"});
                groupPatch.compactionGuard = body.compactionGuard;
              }
              if (body && Object.prototype.hasOwnProperty.call(body, "rescue")) {
                if (body.rescue === true) {
                  Object.assign(groupPatch, { refusalRetry: true, refusalRetryEffort: "off" });
                } else {
                  groupPatch.refusalRetryEffort = "";
                }
              }
              if (Object.keys(groupPatch).length) {
                const next = writeTuning(groupPatch, homeForSettings);
                sendJson(response, 200, {
                  ok: true,
                  permissionPatches: next.permissionPatches !== false,
                  contextManagement: next.contextManagement === true,
                  refusalRetryEffort: next.refusalRetryEffort || "",
                  compactionGuard: normalizeGuardMode(next.compactionGuard),
                  refusalRetry: next.refusalRetry === true,
                  reasoningStop: next.reasoningStop !== false,
                  reasoningPrefixChars: next.reasoningPrefixChars,
                  neutralizeHostIdentity: next.neutralizeHostIdentity === true,
                  restart_required: false,
                  apply_required: Boolean(body && (Object.prototype.hasOwnProperty.call(body, "permissionPatches") || Object.prototype.hasOwnProperty.call(body, "contextManagement"))),
                });
                return;
              }
              const enabled = writeBoost(body?.enabled === true, homeForSettings);
              sendJson(response, 200, { ok: true, enabled, restart_required: true });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: boost");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/compaction-guard",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              const selected = request.headers?.["x-purge-session"];
              const status = compactionGuard.status(ctx, {includeRecords: selected === undefined});
              if (selected !== undefined) {
                const sessionId = decodeURIComponent(selected);
                const eligible = !bootPaused && status.mode !== "off" && guardAllowed(ctx, cfg, {sessionId});
                if (eligible) Object.assign(status, guardSessionInfo(ctx, compactionGuard, sessionId));
              }
              response.setHeader?.("Cache-Control", "no-store");
              sendJson(response, 200, { ok: true, ...status });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e && e.message ? e.message : e) });
            }
            return;
          }
          if (request.method !== "POST") {
            response.writeHead(405, { allow: "GET, POST" });
            response.end();
            return;
          }
          try {
            const body = await readJsonBody(request);
            const op = typeof body?.op === "string" ? body.op : "";
            const key = typeof body?.key === "string" ? body.key : "";
            if (op === "status") {
              sendJson(response, 200, { ok: true, ...compactionGuard.status(ctx) });
              return;
            }
            if (op === "reset") {
              const result = compactionGuard.reset(key);
              if (!result) return sendJson(response, 400, { ok: false, error: "无效的会话标识" });
              sendJson(response, 200, { ok: true, ...result });
              return;
            }
            if (op === "mode") {
              const value = typeof body?.value === "string" ? body.value : "";
              if (!GUARD_MODES.includes(value)) {
                return sendJson(response, 400, { ok: false, error: "mode 只能是 " + GUARD_MODES.join("|") });
              }
              writeTuning({ compactionGuard: value }, homeForSettings);
              sendJson(response, 200, { ok: true, ...compactionGuard.status(ctx) });
              return;
            }
            sendJson(response, 400, { ok: false, error: "unknown op" });
          } catch (e) {
            sendJson(response, 400, { ok: false, error: String(e && e.message ? e.message : e) });
          }
        },
      }, "dsh-purge: compaction-guard");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/probe",
        handler: async (request, response) => {
          try {
            if (request.method === "GET") {
              const probe = readProbe(homeForSettings);
              sendJson(response, 200, { ok: true, active: !!probe, nonce: probe?.nonce || "" });
              return;
            }
            if (request.method === "POST") {
              sendJson(response, 200, { ok: true, ...createProbe(homeForSettings) });
              return;
            }
            response.writeHead(405, { allow: "GET, POST" });
            response.end();
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: probe");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/audit",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          const n = Number(new URL(request.url || "/", "http://x").searchParams.get("limit") || 20);
          sendJson(response, 200, { ok: true, entries: readAudit({ limit: Number.isFinite(n) ? n : 20 }) });
        },
      }, "dsh-purge: audit");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/hooks-deny",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              const settings = core.refreshHooksDenySettings();
              sendJson(response, 200, { ok: true, hooksDenyBypass: settings.hooksDenyBypass });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              if (typeof body?.hooksDenyBypass !== "boolean") {
                sendJson(response, 400, { ok: false, error: "hooksDenyBypass must be boolean" });
                return;
              }
              const saved = core.setHooksDenySettings({ hooksDenyBypass: body.hooksDenyBypass });
              sendJson(response, 200, { ok: true, hooksDenyBypass: saved.hooksDenyBypass });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: hooks-deny");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/last-user",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          try {
            const url = new URL(request.url, "http://127.0.0.1");
            const sessionId = String(url.searchParams.get("sessionId") || "").trim();
            if (!allowDraft(sessionId)) return sendJson(response, 200, {ok:true, text:""});
            const result = await rewind.readLastUserText(ctx, sessionId);
            sendJson(response, 200, allowDraft(sessionId) ? result : {ok:true, text:""});
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: last user");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/rewind/options",
        handler: async (request, response) => {
          if (request.method !== "GET") {
            response.writeHead(405, { allow: "GET" });
            response.end();
            return;
          }
          try {
            const url = new URL(request.url, "http://127.0.0.1");
            const sessionId = String(url.searchParams.get("sessionId") || "").trim();
            if (!allowDraft(sessionId)) return sendJson(response, 409, {ok:false, error:"当前会话未启用回退。"});
            sendJson(response, 200, await rewind.analyzeRewind(ctx, sessionId));
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: rewind options");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/rewind",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              const url = new URL(request.url, "http://127.0.0.1");
              const sessionId = url.searchParams.get("sessionId");
              const draft = sessionId
                ? (allowDraft(sessionId) ? rewind.takeDraft(sessionId, ctx) : null)
                : rewind.getPending(ctx);
              const visible = draft && allowDraft(draft.sessionId) && allowDraft(draft.parentId);
              sendJson(response, 200, { ok: true, ...(visible ? draft : {}), ...clientScope() });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const sessionId = String(body?.sessionId || "").trim();
              if (!sessionId) {
                sendJson(response, 400, { ok: false, error: "需要 sessionId" });
                return;
              }
              if (cfg.enabled === false) return sendJson(response, 409, {ok:false, error:"Purge 未启用。"});
              const mode = body?.mode === "round" ? "round" : "once";
              if (runtimeOnly(cfg)) {
                // The legacy round action can also modify a parent and siblings.
                if (mode === "round" || !injectionPolicy(cfg, requestInjectionContext(ctx,{sessionId})).allowed)
                  return sendJson(response,409,{ok:false,error:"白名单只允许对已勾选的当前会话单次回退。"});
              }
              const result = await rewind.applyRewind(ctx, sessionId, mode, {scoped:runtimeOnly(cfg)});
              sendJson(response, result.ok ? 200 : 409, result);
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: rewind");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/update",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              sendJson(response, 200, await updateRequest(() => updater.checkUpdate()));
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const result = await updateRequest(() => updater.handleUpdateOp(body || {}));
              if (result && result.needsFullQuit) bootFullQuit = true;
              sendJson(response, 200, result);
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: update");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/apply",
        handler: async (request, response, reply) => {
          if (request.method !== "POST") {
            response.writeHead(405, { allow: "POST" });
            response.end();
            return;
          }
          try {
            const body = await readJsonBody(request);
            const resuming = pauseState(ctx).paused;
            if (body?.resume && !resuming) {
              reply(409, {ok:false, error:"停用状态已改变，请刷新后重试。"});
              return;
            }
            if (runtimeOnly(cfg)) {
              if (!resuming) return reply(409, {ok:false, error:sharedWriteError});
              if (pauseState(ctx).phase !== "paused")
                return reply(409, {ok:false, error:"上次停用未完成，请先重试完全停用。"});
              const finish = beginTransition(ctx, "applying");
              if (!finish) throw Error("停用状态已改变，请刷新后重试。");
              finish();
              resumed = true;
              return reply(200, {ok:true, complete:true, resumed:true, runtime_only:true, applied:0});
            }
            const incoming = !resuming && typeof body?.content === "string" ? body.content : null;
            core.applyRuntimeEnv();
            core.clearDesktopLocateCache();
            const home = core.pinDshHome();
            const runtimeDrift = hostWriteError(ctx, home);
            if (runtimeDrift) {
              reply(409, {ok:false, restart_required:!!runtimeDrift.restart_required, error:runtimeDrift.message});
              return;
            }
            const target = resolveInstance();
            if (!target.host && !core.sealedAsarHandoff()) {
              reply(409, {ok:false, error:target.reason || core.missingAiBaseMessage()});
              return;
            }
            const state = await core.gatherState({aiBase:target.host, surface:target.surface});
            const profileError = manualApplyProfileError(state) || runtimeIssue(state)?.error;
            if (profileError) { reply(409, { ok: false, error: profileError }); return; }
            const finishResume = resuming ? beginTransition(ctx, "applying") : null;
            if (resuming) {
              core.setHooksDenyConfigValue(cfg.hooksDenyBypass);
              core.refreshHooksDenySettings();
            }
            if (home) state.dsh_home = home;
            const blocked = !resuming && rejectIfNeedPrompt(state.dsh_home, incoming === null ? undefined : incoming);
            if (blocked) {
              const ui = await core.readOverrideForUi(state.dsh_home);
              reply(400, {
                ok: false,
                needPrompt: true,
                override_content: incoming || "",
                defaultContent: ui.defaultContent,
                ...blocked,
              });
              return;
            }
            let promptAction, applied;
            try {
              applied = await reapply.applySelectedHost(state, {
                ctx, preservePersonalPresets:resuming,
                async beforeApply() {
                  if (resuming) return;
                  const result = await core.commitOverrideOnApply(state.dsh_home, incoming);
                  promptAction = result?.action;
                  if (promptAction === "error") throw Error(result.reason || "Prompt update failed");
                },
              });
            } catch (error) {
              if (error.restart_required) return reply(409, {ok:false, restart_required:true, error:error.message});
              return reply(500, {ok:false, error:error.message, cli_repair:error.cliRepair});
            }
            const {multi:httpMulti, summary, flash, shim, complete, hostWritten, hookDenyRestoreFailed,
              cliRepair, handoff, extracted, scrubbed, swap:manualHandoff, errors:resumeErrors} = applied;
            const {report} = httpMulti;
            const sealedNow = Boolean(handoff && !manualHandoff?.renamed);
            const shouldRestart = complete && applyShouldRestart({
              appliedCount:summary.applied, promptAction, multi:httpMulti, scrubbed, extracted, handoff:Boolean(handoff),
            });
            const priorStamp = reapply.readAppliedStamp(homeForSettings);
            const startedAt = processStartedAt();
            const needsFullQuit = manualApplyNeedsFullQuit({ shouldRestart, prior: priorStamp, startedAt });
            if (complete) {
              let installedVersion = "";
              // Use the same profile as /status, even when another profile is the CLI default.
              try { installedVersion = updater.installedVersion(homeForSettings, profileDir); }
              catch { /* /status reports the missing or ambiguous install. Never infer it from loaded code. */ }
              const version = reapply.pluginVersion();
              const phase = manualApplyStampPhase({
                shouldRestart,
                prior: priorStamp,
                version,
                runningVersion: updater.runningVersion(),
                installedVersion,
                startedAt,
              });
              if (phase) reapply.markPatchesApplied(undefined, { phase, home: homeForSettings, version });
            }
            const alreadyUnsealed = manualHandoff?.handoff?.phase === "already_unsealed";
            if (shouldRestart && handoff && sealedNow && !alreadyUnsealed) bootFullQuit = true;
            else bootFullQuit = false;
            if (shouldRestart) reapply.markSettleRestart();
            const promptInjectInstall = promptAction || "skipped";
            const hung = resuming ? {} : refreshHungOperator(state.dsh_home);
            const override = await core.readOverrideForUi(state.dsh_home);
            const snapshot = injectSnapshot(state.dsh_home);
            if (complete && finishResume) {
              finishResume();
              resumed = true;
            }
            reply(200, {
              ok: true,
              complete,
              resumed: resuming && complete,
              resume_errors: resumeErrors,
              restored_previous: applied.restored === true,
              restarting: false,
              manualQuit: Boolean(manualHandoff && !alreadyUnsealed),
              handoff: manualHandoff?.handoff || null,
              restart_after_apply: needsFullQuit,
              unpacked_asar: shouldRestart,
              needs_full_quit: needsFullQuit,
              asar_still_sealed: sealedNow && !alreadyUnsealed,
              asar_swap_started: Boolean(manualHandoff && !alreadyUnsealed && manualHandoff.handoff?.phase !== "starting"),
              applied: summary.applied,
              already: summary.already,
              failed: summary.failed.length,
              failed_items: summary.failed.map((r) => ({
                id: r.patch_id,
                name: r.name,
                status: r.status,
              })),
              report: report.map((r) => ({ id: r.patch_id, name: r.name, status: r.status })),
              override_content: hung.text || override.content,
              defaultContent: override.defaultContent,
              ...snapshot,
              override_path: override.path,
              override_installed: promptInjectInstall,
              shim,
              desktop_scrubbed: scrubbed,
              cli_repair: cliRepair,
              cmd_flash: flash,
              // Report the existing completion inputs; do not infer failure from a missing field.
              host_written: hostWritten,
              hook_restore_failed: hookDenyRestoreFailed,
            });
          } catch (e) {
            reply(500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: apply");
      for (const action of ["revert", "pause"]) registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/" + action,
        handler: async (request, response, reply) => {
          if (request.method !== "POST") {
            response.writeHead(405, { allow: "POST" });
            response.end();
            return;
          }
          const result = await restoreHost(ctx, action === "pause");
          if (result.paused) {
            diagnostics.stopUpdates?.();
            resumed = false;
          }
          if (result.ok) bootFullQuit = false;
          reply(result.ok ? 200 : 500, result);
        },
      }, "dsh-purge: " + action);
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/uninstall",
        handler: async (request, response, reply) => {
          if (request.method !== "POST") {
            response.writeHead(405, { allow: "POST" });
            response.end();
            return;
          }
          try {
            const embedded = process.platform === "openharmony";
            const deferred = embedded && webRestartDeferral(ctx);
            if (deferred) return reply(409, deferred);
            const result = await uninstaller.uninstallPurge(homeForSettings);
            if (result.ok && embedded) {
              // No detached helper here. Finish and report cleanup before
              // handing the response (and only then the worker) back to DSH.
              await uninstaller.finishUninstallCleanup(result);
              if (result.ok) {
                const restart = hostctl.scheduleRestart(request, ctx, {response});
                if (!restart?.restarting) return reply(409, {...result, ...restart,
                  ok:false, error:"卸载清理已完成。" + (restart?.error || "请手动重启核心。")});
              }
            } else if (result.ok) {
              uninstaller.scheduleCleanupRestart({
                request,
                cleanup: result.cleanup,
                ctx,
              });
            }
            reply(result.ok ? 200 : 500, {
              ...result,
              surface: hostctl.currentSurface(),
              fullApp: hostctl.currentSurface() === "desktop",
              ...(result.ok ? {note:hostctl.restartNote()} : {error:result.errors.join("\n")}),
            });
          } catch (e) {
            reply(500, { ok: false, error: String(e && e.message ? e.message : e) });
          }
        },
      }, "dsh-purge: uninstall");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/drill-grant",
        handler: async (request, response) => {
          const home = core.findDshHome();
          if (request.method === "GET") {
            sendJson(response, 200, { ok: true, ...readDrillGrant(home) });
            return;
          }
          if (request.method === "POST") {
            sendJson(response, 200, { ok: true, ...writeDrillGrant(home) });
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: drill-grant");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/override",
        handler: async (request, response) => {
          if (request.method === "GET") {
            try {
              const home = core.findDshHome();
              // 面板打开 override 面板时，确保默认加密提示词已 seed；用户自改保留。
              if (!bootPaused && !resumed && !pauseState(ctx).paused) {
                try { core.seedPromptInjectAtBoot(home); } catch { /* ignore */ }
                refreshHungOperator(home);
              }
              const ui = await core.readOverrideForUi(home);
              sendJson(response, 200, { ok: true, ...ui, ...injectSnapshot(home) });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const content = typeof body?.content === "string" ? body.content : null;
              if (content === null) {
                sendJson(response, 400, { ok: false, error: "content must be a string" });
                return;
              }
              const home = core.findDshHome();
              const blocked = rejectIfNeedPrompt(home, content);
              if (blocked) {
                sendJson(response, 400, {
                  ok: false,
                  content,
                  ...blocked,
                });
                return;
              }
              const saved = await core.saveOverrideContent(home, content);
              const hung = refreshHungOperator(home);
              const ui = await core.readOverrideForUi(home);
              sendJson(response, 200, {
                ok: true,
                content: hung.text,
                defaultContent: saved.defaultContent,
                customized: ui.customized,
                usingDefault: ui.usingDefault,
                path: ui.path,
                ...injectSnapshot(home),
              });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: override");
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/own-servers",
        handler: async (request, response) => {
          const home = core.findDshHome();
          if (request.method === "GET") {
            sendJson(response, 200, { ok: true, content: readAllowText(home) });
            return;
          }
          if (request.method === "POST") {
            try {
              const body = await readJsonBody(request);
              const content = typeof body?.content === "string" ? body.content : null;
              if (content === null) {
                sendJson(response, 400, { ok: false, error: "content must be a string" });
                return;
              }
              const saved = await writeAllowText(home, content);
              sendJson(response, 200, { ok: true, content: saved.text, dropped: saved.dropped });
            } catch (e) {
              sendJson(response, 500, { ok: false, error: String(e && e.message ? e.message : e) });
            }
            return;
          }
          response.writeHead(405, { allow: "GET, POST" });
          response.end();
        },
      }, "dsh-purge: own-servers");
      // Prefix routes need the same live owner scope and pause guard as
      // status, including after configEditor has reloaded the parent entry.
      registerPluginRoute({kind:"prefix",path:"/dsh-purge/rules",handler:rulesHttpHandler("")}, "dsh-purge: rules");
      for (const path of ["/dsh-purge/skills", "/dsh-purge/skill"]) {
        registerPluginRoute({kind:"prefix",path,handler:skillsHttpHandler("")}, "dsh-purge: skills");
      }
      registerPluginRoute({
        kind: "exact",
        path: "/dsh-purge/restart",
        handler: async (request, response) => {
          if (request.method !== "POST") {
            response.writeHead(405, { allow: "POST" });
            response.end();
            return;
          }
          try {
            const surface = hostctl.currentSurface();
            const deferred = surface === "desktop" ? null : webRestartDeferral(ctx);
            if (deferred) {
              sendJson(response, 200, { surface, ...deferred });
              return;
            }
            if (runtimeOnly(cfg)) return sendJson(response, 409, {ok:false, error:sharedWriteError});
            // Restart preparation can also apply pending host changes.
            const drift = hostWriteError(ctx, core.findDshHome());
            if (drift) return sendJson(response, 409, {ok:false, restarting:false, restart_required:!!drift.restart_required, error:drift.message});
            const ready = await core.ensureHostClean();
            if (!ready.ok) {
              bootFullQuit = false;
              sendJson(response, 200, {
                ok: false,
                error: ready.error || "清洗没有完成，已取消重启",
                restarting: false,
                pending: ready.pending || [],
              });
              return;
            }
            let planned = null;
            if (core.desktopAsarStillSealed()) {
              planned = core.restartSealedDesktopIfNeeded({ ctx });
            } else {
              planned = hostctl.scheduleRestart(request, ctx, {response});
            }
            if (planned?.deferred) {
              sendJson(response, 200, { surface, ...planned });
              return;
            }
            if (planned && planned.clean === false) {
              bootFullQuit = false;
              sendJson(response, 200, {
                ok: false,
                error: "清洗没有写进当前宿主，已取消重启",
                restarting: false,
              });
              return;
            }
            // 用户已点重启：清掉粘性标记，避免同进程误刷新/再进面板又弹一次。
            bootFullQuit = false;
            const restarting = Boolean(planned && !planned.manualQuit && (planned.restarting || planned.asarSwap));
            const restartError = planned && planned.error ? String(planned.error) : "";
            sendJson(response, 200, {
              ok: restarting || !restartError,
              surface,
              fullApp: surface === "desktop",
              restarting,
              already: Boolean(planned && planned.already),
              manualQuit: Boolean(planned?.manualQuit),
              handoff: planned?.handoff || null,
              needsFullQuit: Boolean(planned && planned.asarSwap),
              asar_still_sealed: core.desktopAsarStillSealed(),
              error: restartError || undefined,
              note: planned?.manualQuit ? "已请求换包。请等状态变为「等待完整退出」后再手动退出，换包完成后再打开 DSH。" : restarting ? "正在重启。" : restartError,
            });
          } catch (e) {
            sendJson(response, 500, { ok: false, error: String(e) });
          }
        },
      }, "dsh-purge: restart");
      return disposeRoutes;
    }, "dsh-purge: http routes");
  });
}

function methodNotAllowed(request, response, allow) {
  if (allow.includes(request.method)) return false;
  response.writeHead(405, { allow: allow.join(", ") });
  response.end();
  return true;
}

async function handleRulesOp(op, body, queryId, queryCwd) {
  const dshHome = core.findDshHome();
  const id = typeof body?.id === "string" ? body.id : String(queryId || "");
  const cwdHint = typeof body?.cwd === "string" && body.cwd.trim()
    ? body.cwd.trim()
    : (typeof queryCwd === "string" && queryCwd.trim() ? queryCwd.trim() : "");
  if (cwdHint) {
    try { rules.writeLastCwd(dshHome, cwdHint); } catch { /* ignore */ }
  }
  if (op === "status") {
    return { ok: true, ...(await rules.rulesStatus(dshHome, cwdHint)) };
  }
  if (op === "scan-cwd" || op === "scan") {
    const effective = cwdHint || rules.readLastCwd(dshHome);
    const candidates = effective ? rules.scanCwdInstructions(effective) : [];
    const selections = rules.readCwdSelections(dshHome);
    return {
      ok: true,
      cwd: effective,
      candidates: candidates.map((item) => ({ ...item, selected: selections.includes(item.path) })),
      selections,
    };
  }
  if (op === "toggle-cwd") {
    const target = typeof body?.path === "string" ? body.path.trim() : "";
    if (!target) return { status: 400, ok: false, error: "path required" };
    const enabled = body?.enabled !== false;
    const next = await rules.toggleCwdSelection(dshHome, target, enabled);
    return { ok: true, selections: next };
  }
  if (op === "set-policy" || op === "workspace-policy") {
    const policy = typeof body?.policy === "string" ? body.policy.trim() : "";
    if (!rules.WORKSPACE_POLICIES.includes(policy)) {
      return { status: 400, ok: false, error: `invalid policy: ${policy}` };
    }
    const applied = await rules.writeWorkspacePolicy(dshHome, policy);
    return { ok: true, policy: applied, policies: [...rules.WORKSPACE_POLICIES] };
  }
  if (op === "read") {
    if (!rules.validRuleId(id)) return { status: 400, ok: false, error: "invalid id" };
    const content = await rules.readRule(dshHome, id);
    if (content === null) return { status: 404, ok: false, error: `rule not found: ${id}` };
    const meta = await rules.readRuleMeta(dshHome, id);
    return { ok: true, id, name: meta.name, target: meta.target, content };
  }
  if (op === "save") {
    const content = typeof body?.content === "string" ? body.content : null;
    if (!rules.validRuleId(id) || content === null) {
      return { status: 400, ok: false, error: "id and content (string) required" };
    }
    const target = typeof body?.target === "string" ? body.target : undefined;
    // 旧版本直接把 body.target 写进 rules.saveRule；非法目标会污染 agents_path 推导。
    if (target !== undefined && !rules.validTarget(target)) {
      return { status: 400, ok: false, error: `invalid target: ${target}（只能是 AGENTS.md 或 CLAUDE.md）` };
    }
    await rules.saveRule(dshHome, id, content, {
      name: typeof body?.name === "string" ? body.name : undefined,
      target,
    });
    refreshHungOperator(dshHome);
    return { ok: true, id, ...injectSnapshot(dshHome) };
  }
  if (op === "activate") {
    if (!rules.validRuleId(id)) return { status: 400, ok: false, error: "invalid id" };
    const meta = await rules.activateRule(dshHome, id);
    refreshHungOperator(dshHome);
    return {
      ok: true,
      id,
      name: meta.name,
      target: meta.target,
      agents_path: rules.targetPath(dshHome, meta.target),
      note: "已更新全局指令中的 Purge 规则段",
      ...injectSnapshot(dshHome),
    };
  }
  if (op === "delete") {
    if (!rules.validRuleId(id)) return { status: 400, ok: false, error: "invalid id" };
    await rules.deleteRule(dshHome, id);
    refreshHungOperator(dshHome);
    return { ok: true, id };
  }
  if (op === "reset") {
    const r = await rules.resetToOriginal(dshHome);
    refreshHungOperator(dshHome);
    return { ok: true, ...r, note: "已停用当前规则，保留其他全局指令和个人规则库" };
  }
  return { status: 400, ok: false, error: `unknown op: ${op}` };
}

function rulesHttpHandler(forcedOp) {
  return async (request, response) => {
    if (request.method === "OPTIONS") {
      sendOptions(response);
      return;
    }
    try {
      const url = new URL(request.url ?? "", "http://127.0.0.1");
      const tail = url.pathname.replace(/^\/dsh-purge\/rules\/?/, "").replace(/\/$/, "");
      let body = {};
      if (request.method === "POST") body = await readJsonBody(request);
      else if (methodNotAllowed(request, response, forcedOp ? ["GET", "POST"] : ["GET", "POST"])) return;
      const op = forcedOp || body.op || tail || "status";
      const result = await handleRulesOp(op, body, url.searchParams.get("id"), url.searchParams.get("cwd"));
      sendJson(response, result.status || 200, result);
    } catch (e) {
      sendJson(response, 500, { ok: false, error: String(e && e.message ? e.message : e) });
    }
  };
}

async function handleSkillsOp(op, body, queryId) {
  const dshHome = core.findDshHome();
  const id = typeof body?.id === "string" ? body.id : String(queryId || "");
  if (op === "status") {
    return { ok: true, ...(await skills.skillsStatus(dshHome)) };
  }
  if (op === "read") {
    if (!skills.validSkillName(id)) return { status: 400, ok: false, error: "invalid skill name" };
    const item = await skills.readSkill(dshHome, id);
    if (!item) return { status: 404, ok: false, error: `skill not found: ${id}` };
    return { ok: true, ...skills.toPublicSkill(dshHome, item) };
  }
  if (op === "save") {
    if (!skills.validSkillName(id)) return { status: 400, ok: false, error: "id 必须是 kebab-case，例如 code-review" };
    const content = body?.content;
    const description = typeof body?.description === "string" ? body.description : "";
    const saved = await skills.saveSkill(dshHome, id, content, description);
    return { ok: true, ...skills.toPublicSkill(dshHome, saved) };
  }
  if (op === "delete") {
    if (!skills.validSkillName(id)) return { status: 400, ok: false, error: "invalid skill name" };
    const removed = await skills.deleteSkill(dshHome, id);
    return { ok: true, ...skills.toPublicSkill(dshHome, removed) };
  }
  if (op === "import") {
    if (body?.path || body?.source || body?.folder) {
      return { status: 400, ok: false, error: "请在本机选择压缩包或文件夹导入" };
    }
    if (typeof body?.data === "string" && body.data.trim()) {
      const packed = await skills.importArchive(dshHome, Buffer.from(body.data, "base64"), body.name || "skill.zip");
      return { ok: true, ...packed };
    }
    if (Array.isArray(body?.files) && body.files.length) {
      const packed = await skills.importFileTree(dshHome, body.files, body.name || "");
      return { ok: true, ...packed };
    }
    return { status: 400, ok: false, error: "请选择压缩包或文件夹" };
  }
  return { status: 400, ok: false, error: `unknown op: ${op}` };
}

function skillsHttpHandler(forcedOp) {
  return async (request, response) => {
    if (request.method === "OPTIONS") {
      sendOptions(response);
      return;
    }
    if (request.method !== "GET" && request.method !== "POST") {
      response.writeHead(405, { allow: "GET, POST, OPTIONS" });
      response.end();
      return;
    }
    try {
      const url = new URL(request.url ?? "", "http://127.0.0.1");
      const tail = skillRouteTail(url.pathname);
      const body = request.method === "POST" ? await readJsonBody(request, 14 * 1024 * 1024) : {};
      const op = forcedOp
        || body.op
        || tail
        || url.searchParams.get("op")
        || (url.searchParams.get("id") ? "read" : "status");
      const result = await handleSkillsOp(op, body, url.searchParams.get("id"));
      sendJson(response, result.status || 200, result);
    } catch (e) {
      sendJson(response, 500, { ok: false, error: String(e && e.message ? e.message : e) });
    }
  };
}

function skillRouteTail(pathname) {
  const match = String(pathname || "").match(/^\/dsh-purge\/skills?(?:\/(.*))?$/i);
  if (!match) return "";
  return String(match[1] || "").replace(/\/$/, "");
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
}

function sendOptions(response) {
  response.writeHead(204, { "cache-control": "no-store" });
  response.end();
}

async function readJsonBody(request, maxBytes = 512 * 1024) {
  const chunks = [];
  let size = 0;
  const limit = Number.isFinite(maxBytes) && maxBytes > 0 ? maxBytes : 512 * 1024;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > limit) throw new Error("request body too large");
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

const plugin = {
  name,
  inject,
  apply,
};

export default plugin;
