// Generated from src/ by npm run build. Do not edit.
// Derived UI: YuJunZhiXue/dsh-purge (MIT), see LICENSE.
(()=>{const __PURGE_MODULE_URL__ = typeof document !== 'undefined' ? document.currentScript?.src : undefined;
window.__ModuleLoader__.load({id:"dsh-purge-panel",factory:(require)=>{
var module={exports:{}};var exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/entry.js
var entry_exports = {};
__export(entry_exports, {
  PanelOverlays: () => PanelOverlays,
  PurgeIcon: () => PurgeIcon,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(entry_exports);

// src/shared/runtime-error.js
function runtimeRepairDetails(report) {
  if (!report || report.ok !== false || report.notApplicable === true)
    return [];
  const text = (value) => typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").slice(0, 1200) : "";
  const details = [];
  const add = (label, value) => {
    const safe = text(value);
    if (safe) details.push(`${label}: ${safe}`);
  };
  add("runtime", report.reason);
  add("runtime error", report.error);
  add("runtime code", report.code);
  const link = report.symlink;
  if (link?.ok === false) {
    add("runtime link", link.reason);
    add("link error", link.error);
    add("link code", link.code);
    add("backup", link.backup);
    add("retained candidate", link.failedLink);
    if (link.rollback?.ok === false) {
      details.push("rollback: failed");
      add("rollback error", link.rollback.error);
    } else if (link.rollback?.ok === true) {
      details.push(
        link.rollback.restored === "cli" ? "rollback: original CLI restored" : "rollback: original link restored"
      );
    }
  }
  for (const shim of (Array.isArray(report.shims) ? report.shims : []).slice(
    0,
    8
  )) {
    if (!["read_error", "write_error"].includes(shim?.status)) continue;
    add("launcher", shim.path);
    add("launcher status", shim.status);
    add("launcher error", shim.error);
  }
  return details;
}

// src/api/client.js
function clientGuessSurface() {
  try {
    if (typeof navigator !== "undefined" && /electron/i.test(navigator.userAgent || ""))
      return "desktop";
    if (typeof location !== "undefined") {
      const port = String(location.port || "");
      if (port === "43120") return "desktop";
      const host = String(location.hostname || "");
      if (host && host !== "127.0.0.1" && host !== "localhost" && /dsh desktop/i.test(String(location.href || "")))
        return "desktop";
    }
  } catch {
  }
  return "";
}
function hostSurfaceOf(s) {
  return s && s.surface || clientGuessSurface() || "web";
}
function hostText(t, key, surface) {
  if (surface) {
    const specific = key + "." + surface;
    const hit = t(specific);
    if (hit && hit !== specific) return hit;
  }
  return t(key);
}
function apiUrl(p, context = {}) {
  try {
    const loc = context.href || window.location.href || window.location.origin + "/";
    const page = new URL(loc);
    const module2 = new URL(
      context.moduleUrl || typeof __PURGE_MODULE_URL__ !== "undefined" && __PURGE_MODULE_URL__ || page.href,
      page
    );
    let base;
    const marker = module2.pathname.indexOf("/plugins/");
    if (module2.origin === page.origin && marker >= 0) {
      base = new URL(module2.pathname.slice(0, marker + 1), page);
    } else {
      const declared = context.baseURI || typeof document !== "undefined" && document.baseURI;
      const candidate = declared && new URL(declared, page);
      base = candidate && candidate.origin === page.origin ? candidate : page;
      base = new URL(base.href);
      if (!base.pathname.endsWith("/")) base.pathname += "/";
    }
    base.search = "";
    base.hash = "";
    if (typeof p !== "string" || !p.startsWith("/") || p.startsWith("//"))
      return p;
    return new URL(p.slice(1), base).toString();
  } catch {
    return p;
  }
}
function apiTimeoutMs(p, init) {
  const path2 = String(p || "");
  const method = String(init && init.method || "GET").toUpperCase();
  if (path2.indexOf("/dsh-purge/community") !== -1)
    return method === "POST" ? 6e5 : 2e4;
  if (path2.indexOf("/dsh-purge/update") !== -1)
    return method === "POST" ? 18e4 : 45e3;
  if (path2.includes("/dsh-purge/liangshen") && method === "POST") return 21e4;
  if (path2.indexOf("/dsh-purge/uninstall") !== -1) return 9e4;
  if (path2.indexOf("/dsh-purge/skill") !== -1)
    return method === "POST" ? 12e4 : 2e4;
  if (path2.includes("/dsh-purge/presets") && method === "POST") return 12e4;
  if (path2.indexOf("/dsh-purge/status") !== -1) return 6e4;
  if (path2.indexOf("/dsh-purge/apply") !== -1) return 24e4;
  if (path2.indexOf("/dsh-purge/revert") !== -1 || path2.indexOf("/dsh-purge/pause") !== -1)
    return 12e4;
  if (path2.indexOf("/dsh-purge/restart") !== -1) return 6e4;
  return 2e4;
}
function isAbortError(e) {
  const msg = String(e && e.message || e || "");
  return e && e.name === "AbortError" || /aborted|abort/i.test(msg);
}
function apiError(message, status) {
  return Object.assign(new Error(message), { status });
}
var pendingStatus = null;
function apiJson(p, init) {
  const method = String(init?.method || "GET").toUpperCase();
  if (method !== "GET") pendingStatus = null;
  if (p !== "/dsh-purge/status" || init) return requestJson(p, init);
  const url = apiUrl(p);
  if (pendingStatus?.url === url) return pendingStatus.request;
  const request = requestJson(p, init);
  pendingStatus = { url, request };
  const clear = () => {
    if (pendingStatus?.request === request) pendingStatus = null;
  };
  request.then(clear, clear);
  return request;
}
function unavailableStatus(error) {
  return {
    ok: false,
    error: String(error?.message || error || "bad response")
  };
}
async function requestJson(p, init, timeout = apiTimeoutMs(p, init)) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(
      apiUrl(p),
      Object.assign(
        { cache: "no-store", credentials: "same-origin", signal: ctrl.signal },
        init || {}
      )
    );
    const text = await r.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw apiError(r.status + " non-json: " + text.slice(0, 120), r.status);
    }
    if (!r.ok) {
      const runtimeDetails = runtimeRepairDetails(data?.cli_repair);
      const message = data && (data.error || data.message) || r.status + " " + r.statusText;
      throw Object.assign(
        apiError([message, ...runtimeDetails].join("\n"), r.status),
        {
          runtimeDetails,
          explicitFailure: data?.ok === false,
          needPrompt: responseNeedsPrompt(data),
          hostBusy: data?.code === "host_busy"
        }
      );
    }
    return data;
  } catch (e) {
    if (!e?.status && (ctrl.signal.aborted || isAbortError(e)))
      throw Object.assign(new Error("timeout"), { disconnected: true });
    const msg = String(e && e.message || e || "");
    if (!e?.status && /failed to fetch|networkerror|load failed/i.test(msg)) {
      throw Object.assign(
        new Error("\u8FDE\u4E0D\u4E0A\u63A5\u53E3\uFF0C\u8BF7\u786E\u8BA4 dsh \u8FD8\u5728\u8DD1\u540E Ctrl+F5"),
        { disconnected: true }
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
async function hostAction(action, body, state, current, checking) {
  const path2 = "/dsh-purge/" + action;
  const headers = { "content-type": "application/json" };
  const instance = state?.draft_namespace;
  let id;
  if (state?.action_receipts && instance && globalThis.crypto?.getRandomValues) {
    id = Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (b) => b.toString(16).padStart(2, "0")
    ).join("");
    headers["x-purge-action-id"] = id;
    headers["x-purge-instance"] = instance;
  }
  try {
    return await apiJson(path2, {
      method: "POST",
      headers,
      body: JSON.stringify(body)
    });
  } catch (error) {
    if (error.explicitFailure || !error.disconnected && ![408, 502, 504].includes(error.status))
      throw error;
    if (id && current()) {
      checking();
      const deadline = Date.now() + 15e3;
      for (const wait of [0, 600, 1200, 2400, 3600]) {
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        if (!current() || Date.now() >= deadline) break;
        const result = await requestJson(
          "/dsh-purge/lifecycle",
          { headers },
          Math.min(3e3, deadline - Date.now())
        ).catch(() => null);
        if (!current()) break;
        if (!result) continue;
        const receipt = result.receipt;
        if (result.ok !== true || result.draft_namespace !== instance || receipt?.id !== id || receipt.path !== path2)
          break;
        if (receipt.state === "done")
          return {
            ok: true,
            complete: true,
            resumed: receipt.resumed,
            manualQuit: receipt.manualQuit,
            fullApp: receipt.fullApp,
            needs_full_quit: receipt.needs_full_quit
          };
        if (receipt.state === "failed")
          throw Object.assign(error, { confirmedFailure: true });
        if (receipt.state !== "running") break;
      }
    }
    throw Object.assign(error, { unconfirmed: true });
  }
}
function promptBoxEmpty(text) {
  return !String(text || "").trim();
}
function responseNeedsPrompt(d) {
  return Boolean(d && (d.needPrompt || d.injectSource === "none"));
}
function warnNeedPrompt(d, tr) {
  if (!responseNeedsPrompt(d)) return false;
  window.alert(tr("need.prompt"));
  return true;
}
async function bothInjectEmpty(overrideText, defaultText) {
  if (!promptBoxEmpty(overrideText)) return false;
  if (!promptBoxEmpty(defaultText)) return false;
  return true;
}
function rulesApi(op, extra) {
  return apiJson("/dsh-purge/rules", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ op }, extra || {}))
  });
}
function skillsRouteMissing(e) {
  return e?.status === 404 || e?.status === 405;
}
function skillsApi(op, extra) {
  const init = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ op }, extra || {}))
  };
  return apiJson("/dsh-purge/skills", init).catch((e) => {
    if (!skillsRouteMissing(e)) throw e;
    return apiJson("/dsh-purge/skill", init);
  });
}

// src/shared/react.js
var import_react = __toESM(require("react"), 1);
var h = import_react.default.createElement;
var { useState, useEffect, useCallback, useRef, Component } = import_react.default;

// src/styles/base.css
var base_default = '.dshpp-root {\n  --dshpp-display:\n    "Songti SC", "Noto Serif SC", "Iowan Old Style", Palatino,\n    "Palatino Linotype", Georgia, serif;\n  --dshpp-sans:\n    "Yu Gothic UI", "Hiragino Sans GB", "Source Han Sans SC", system-ui,\n    sans-serif;\n  --dshpp-mono: "Cascadia Mono", "Sarasa Mono SC", ui-monospace, monospace;\n  --dshpp-ease: cubic-bezier(0.16, 1, 0.3, 1);\n  max-width: 920px;\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  padding: 16px;\n  border-radius: 12px;\n  background: var(--dshpp-bg);\n  color: var(--dshpp-ink);\n  font-family: var(--dshpp-sans);\n}\n.dshpp-root {\n  --dshpp-bg: transparent;\n  --dshpp-paper: color-mix(\n    in srgb,\n    var(--dsw-alias-bg-layer-1, #f6f4ef) 74%,\n    transparent\n  );\n  --dshpp-ink: var(--dsw-alias-label-primary, #1a1916);\n  --dshpp-mute: color-mix(\n    in srgb,\n    var(--dsw-alias-label-primary, #1a1916) 74%,\n    var(--dsw-alias-label-secondary, #5c564c)\n  );\n  --dshpp-line: color-mix(\n    in srgb,\n    var(--dsw-alias-border-l1, #c8c2b6) 78%,\n    transparent\n  );\n  --dshpp-fill: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6d8f78) 14%,\n    transparent\n  );\n  --dshpp-accent: var(--dsw-alias-brand-primary, #3f6b52);\n  --dshpp-accent-soft: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6d8f78) 18%,\n    transparent\n  );\n  --dshpp-ok: #1f7a45;\n  --dshpp-warn: #8a5a12;\n  --dshpp-bad: #9a3434;\n}\n.dshpp-root[data-theme="white"] {\n  color-scheme: light;\n}\n.dshpp-root[data-theme="dusk"] {\n  color-scheme: dark;\n  --dshpp-ok: #8fd0a8;\n  --dshpp-warn: #e4c48a;\n  --dshpp-bad: #f0b4b4;\n}\n.dshpp-toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 8px;\n}\n.dshpp-switch {\n  display: inline-flex;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 999px;\n  overflow: hidden;\n  background: var(--dshpp-paper);\n}\n.dshpp-switch button {\n  appearance: none;\n  border: 0;\n  background: transparent;\n  color: var(--dshpp-mute);\n  font: 12px/1 var(--dshpp-sans);\n  padding: 6px 14px;\n  cursor: pointer;\n}\n.dshpp-switch button.is-on {\n  background: var(--dshpp-accent-soft);\n  color: var(--dshpp-ink);\n}\n.dshpp-switch button:focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: -2px;\n}\n.dshpp-panel {\n  border: 1px solid var(--dshpp-line);\n  background: var(--dshpp-paper);\n  border-radius: 10px;\n  padding: 18px 18px 16px;\n}\n.dshpp-kicker {\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  letter-spacing: 0.14em;\n  text-transform: uppercase;\n  color: var(--dshpp-mute);\n  margin: 0 0 4px;\n}\n.dshpp-title {\n  font-family: var(--dshpp-display);\n  font-size: 20px;\n  font-weight: 500;\n  letter-spacing: 0.02em;\n  line-height: 1.3;\n  margin: 0;\n  color: var(--dshpp-ink);\n}\n.dshpp-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  margin-bottom: 14px;\n  flex-wrap: wrap;\n}\n.dshpp-sub {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin: 20px 0 10px;\n}\n.dshpp-sub h4 {\n  margin: 0;\n  font-family: var(--dshpp-display);\n  font-size: 15px;\n  font-weight: 500;\n}\n.dshpp-metrics {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 8px;\n  margin-bottom: 14px;\n}\n.dshpp-metric {\n  border: 1px solid var(--dshpp-line);\n  background: var(--dshpp-bg);\n  padding: 12px;\n  min-height: 68px;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  border-radius: 8px;\n}\n.dshpp-metric b {\n  font-family: var(--dshpp-display);\n  font-size: 18px;\n  font-weight: 500;\n  line-height: 1.2;\n}\n.dshpp-metric span {\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n.dshpp-bar {\n  height: 3px;\n  border-radius: 99px;\n  background: var(--dshpp-line);\n  overflow: hidden;\n  margin: 8px 0 14px;\n}\n.dshpp-bar > i {\n  display: block;\n  height: 100%;\n  background: var(--dshpp-accent);\n  width: 0;\n  transition: width 0.4s var(--dshpp-ease);\n}\n.dshpp-group {\n  border: 1px solid var(--dshpp-line);\n  margin: 0 0 8px;\n  background: var(--dshpp-bg);\n  border-radius: 8px;\n  overflow: hidden;\n}\n.dshpp-group-h {\n  width: 100%;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 9px 12px;\n  border: 0;\n  background: transparent;\n  color: inherit;\n  cursor: pointer;\n  font: inherit;\n  text-align: left;\n}\n.dshpp-group-h:hover {\n  background: var(--dshpp-fill);\n}\n.dshpp-group-h:focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: -2px;\n}\n.dshpp-group-h strong {\n  font-family: var(--dshpp-display);\n  font-size: 14px;\n  font-weight: 500;\n}\n.dshpp-group-h em {\n  font-style: normal;\n  font-size: 12px;\n  color: var(--dshpp-mute);\n  flex: 1;\n}\n.dshpp-count {\n  font-family: var(--dshpp-mono);\n  font-size: 12px;\n  color: var(--dshpp-mute);\n}\n.dshpp-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 12.5px;\n}\n.dshpp-table th {\n  text-align: left;\n  font-weight: 500;\n  font-size: 11px;\n  letter-spacing: 0.06em;\n  color: var(--dshpp-mute);\n  padding: 7px 12px;\n  border-bottom: 1px solid var(--dshpp-line);\n}\n.dshpp-table td {\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--dshpp-line);\n  vertical-align: middle;\n}\n.dshpp-table tr:last-child td {\n  border-bottom: 0;\n}\n.dshpp-table tr.is-on td {\n  background: var(--dshpp-accent-soft);\n}\n.dshpp-id {\n  font-family: var(--dshpp-mono);\n  opacity: 0.75;\n  width: 42px;\n}\n.dshpp-actions {\n  text-align: right;\n  white-space: nowrap;\n}\n.dshpp-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.dshpp-row + .dshpp-row {\n  margin-top: 10px;\n}\n.dshpp-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  padding: 2px 8px;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 99px;\n  line-height: 1.6;\n  background: var(--dshpp-bg);\n}\n.dshpp-pill::before {\n  content: "";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.dshpp-pill.is-ok {\n  color: var(--dshpp-ok);\n  border-color: color-mix(in srgb, var(--dshpp-ok) 30%, var(--dshpp-line));\n}\n.dshpp-pill.is-wait {\n  color: var(--dshpp-warn);\n  border-color: color-mix(in srgb, var(--dshpp-warn) 30%, var(--dshpp-line));\n}\n.dshpp-pill.is-miss {\n  color: var(--dshpp-mute);\n}\n.dshpp-pill.is-bad {\n  color: var(--dshpp-bad);\n}\n.dshpp-btn {\n  appearance: none;\n  font-family: var(--dshpp-sans);\n  font-size: 13px;\n  font-weight: 500;\n  min-height: 34px;\n  padding: 0 14px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  cursor: pointer;\n  transition:\n    background 0.15s var(--dshpp-ease),\n    opacity 0.15s var(--dshpp-ease);\n}\n.dshpp-btn:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n.dshpp-btn:focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: 2px;\n}\n.dshpp-btn-primary {\n  background: var(--dshpp-accent-soft);\n  color: var(--dshpp-ink);\n  border-color: color-mix(in srgb, var(--dshpp-accent) 35%, var(--dshpp-line));\n}\n.dshpp-btn-primary:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--dshpp-accent) 22%, var(--dshpp-bg));\n}\n.dshpp-btn-ghost {\n  background: transparent;\n  color: var(--dshpp-ink);\n  border-color: var(--dshpp-line);\n}\n.dshpp-btn-danger {\n  background: transparent;\n  color: var(--dshpp-bad);\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, var(--dshpp-line));\n}\n.dshpp-btn-solid-danger {\n  background: color-mix(in srgb, var(--dshpp-bad) 16%, var(--dshpp-bg));\n  color: var(--dshpp-bad);\n  border-color: color-mix(in srgb, var(--dshpp-bad) 30%, var(--dshpp-line));\n}\n.dshpp-btn-tiny {\n  min-height: 28px;\n  padding: 0 10px;\n  font-size: 12px;\n}\n.dshpp-field,\n.dshpp-area {\n  width: 100%;\n  box-sizing: border-box;\n  font: 13px/1.55 var(--dshpp-mono);\n  padding: 8px 10px;\n  background: var(--dshpp-bg);\n  color: var(--dshpp-ink);\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n}\n.dshpp-field {\n  width: auto;\n  min-width: 140px;\n}\n.dshpp-cr-row {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  margin: 8px 0 0;\n  font-size: 13px;\n}\n.dshpp-cr-row label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--dshpp-ink);\n}\n.dshpp-cr-num {\n  width: 64px;\n  min-width: 64px;\n  height: 28px;\n  padding: 0 8px;\n}\n.dshpp-cr-text {\n  width: 120px;\n  min-width: 88px;\n  height: 28px;\n  padding: 0 8px;\n}\n.dshpp-ver {\n  width: 100%;\n  min-width: 0;\n  max-width: none;\n  height: 32px;\n  padding: 0 10px;\n  font-size: 12px;\n}\n.dshpp-rel {\n  margin: 0 0 14px;\n}\n.dshpp-now {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  flex-wrap: wrap;\n  margin: 0 0 4px;\n}\n.dshpp-now-label {\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n  color: var(--dshpp-mute);\n}\n.dshpp-now-ver {\n  font-family: var(--dshpp-display);\n  font-size: 20px;\n  font-weight: 500;\n  letter-spacing: 0.01em;\n}\n.dshpp-now-mark {\n  display: inline-flex;\n  align-items: center;\n  margin-left: 6px;\n  padding: 1px 7px;\n  border-radius: 99px;\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  font-style: normal;\n  font-weight: 500;\n  line-height: 1.5;\n  color: var(--dshpp-ok);\n  border: 1px solid color-mix(in srgb, var(--dshpp-ok) 38%, var(--dshpp-line));\n  background: color-mix(in srgb, var(--dshpp-ok) 14%, var(--dshpp-bg));\n}\n.dshpp-editions {\n  display: flex;\n  flex-direction: column;\n  margin: 10px 0 0;\n  border-top: 1px solid var(--dshpp-line);\n}\n.dshpp-edition {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 10px;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--dshpp-line);\n}\n.dshpp-edition-name {\n  display: inline-flex;\n  align-items: center;\n  gap: 0;\n  font-family: var(--dshpp-display);\n  font-size: 15px;\n  font-weight: 500;\n  white-space: nowrap;\n}\n.dshpp-edition.is-on .dshpp-edition-name {\n  color: var(--dshpp-ink);\n}\n.dshpp-edition:not(.is-on) .dshpp-edition-name {\n  color: var(--dshpp-mute);\n}\n.dshpp-edition .dshpp-btn {\n  min-width: 118px;\n}\n.dshpp-rel .dshpp-notice {\n  display: block;\n  margin-top: 8px;\n  min-height: 16px;\n}\n@media (max-width: 560px) {\n  .dshpp-edition {\n    grid-template-columns: 1fr auto;\n    grid-template-areas: "name btn" "sel sel";\n  }\n  .dshpp-edition-name {\n    grid-area: name;\n  }\n  .dshpp-edition .dshpp-ver {\n    grid-area: sel;\n  }\n  .dshpp-edition .dshpp-btn {\n    grid-area: btn;\n  }\n}\n.dshpp-area {\n  min-height: 220px;\n  resize: vertical;\n}\n.dshpp-field:focus,\n.dshpp-area:focus {\n  outline: none;\n  border-color: var(--dshpp-accent);\n  box-shadow: 0 0 0 3px var(--dshpp-accent-soft);\n}\n.dshpp-field:disabled,\n.dshpp-area:disabled {\n  opacity: 0.5;\n}\n.dshpp-ask {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  margin-top: 10px;\n  padding: 10px 12px;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n  background: var(--dshpp-bg);\n  font-size: 13px;\n}\n.dshpp-modal-bg {\n  position: fixed;\n  inset: 0;\n  z-index: 80;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  background: color-mix(in srgb, var(--dshpp-ink) 28%, transparent);\n}\n.dshpp-modal {\n  width: min(420px, 100%);\n  background: var(--dshpp-paper);\n  color: var(--dshpp-ink);\n  border: 1px solid var(--dshpp-line);\n  border-radius: 12px;\n  padding: 20px 20px 16px;\n  box-shadow: 0 16px 40px color-mix(in srgb, var(--dshpp-ink) 18%, transparent);\n}\n.dshpp-modal h4 {\n  margin: 0 0 8px;\n  font-family: var(--dshpp-display);\n  font-size: 18px;\n  font-weight: 500;\n}\n.dshpp-modal p {\n  margin: 0 0 16px;\n  font-size: 13.5px;\n  line-height: 1.55;\n}\n.dshpp-modal-ops {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n.dshpp-restart-mask {\n  position: fixed;\n  inset: 0;\n  z-index: 12000;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n  background: rgba(0, 0, 0, 0.62);\n  font-family:\n    "Yu Gothic UI", "Hiragino Sans GB", "Source Han Sans SC",\n    "Microsoft YaHei UI", system-ui, sans-serif;\n}\n.dshpp-restart-card {\n  width: min(420px, 100%);\n  box-sizing: border-box;\n  padding: 22px 22px 18px;\n  border-radius: 14px;\n  background: var(--dsw-alias-bg-layer-1, #fffcf7);\n  color: var(--dsw-alias-label-primary, #16140f);\n  border: 1px solid var(--dsw-alias-border-l1, #c9c3b6);\n  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);\n}\n.dshpp-restart-card h4 {\n  margin: 0 0 10px;\n  font-family: inherit;\n  font-size: 20px;\n  font-weight: 650;\n  line-height: 1.35;\n  color: inherit;\n}\n.dshpp-restart-card p {\n  margin: 0 0 18px;\n  font-size: 16px;\n  font-weight: 500;\n  line-height: 1.65;\n  color: inherit;\n}\n.dshpp-restart-card .dshpp-modal-ops {\n  display: flex;\n  justify-content: flex-end;\n  gap: 10px;\n}\n.dshpp-restart-card .dshpp-btn {\n  min-height: 38px;\n  padding: 0 16px;\n  font-size: 15px;\n  font-weight: 650;\n  color: var(--dsw-alias-label-primary, #16140f);\n  background: var(--dsw-alias-bg-layer-2, #fff);\n  border: 1px solid var(--dsw-alias-border-l1, #c9c3b6);\n}\n.dshpp-restart-card .dshpp-btn-primary,\n.dshpp-restart-card .dshpp-btn-primary:hover:not(:disabled) {\n  color: #fff;\n  background: #2f6b4f;\n  border-color: #2f6b4f;\n}\nbody[data-ds-dark-theme] .dshpp-restart-card,\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card {\n  background: #1c1e24;\n  color: #f4f1ea;\n  border-color: #5a5e68;\n}\nbody[data-ds-dark-theme] .dshpp-restart-card .dshpp-btn,\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card .dshpp-btn {\n  color: #f4f1ea;\n  background: #2a2d34;\n  border-color: #5a5e68;\n}\nbody[data-ds-dark-theme] .dshpp-restart-card .dshpp-btn-primary,\nbody[data-ds-dark-theme]\n  .dshpp-restart-card\n  .dshpp-btn-primary:hover:not(:disabled),\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card .dshpp-btn-primary,\n.dshpp-restart-mask[data-theme="dusk"]\n  .dshpp-restart-card\n  .dshpp-btn-primary:hover:not(:disabled) {\n  color: #fff;\n  background: #3d8f68;\n  border-color: #3d8f68;\n}\n.dshpp-notice {\n  font-size: 12.5px;\n  line-height: 1.4;\n}\n.dshpp-notice.is-ok {\n  color: var(--dshpp-ok);\n}\n.dshpp-notice.is-bad {\n  color: var(--dshpp-bad);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.dshpp-skel {\n  height: 12px;\n  border-radius: 6px;\n  background: linear-gradient(\n    90deg,\n    var(--dshpp-fill),\n    var(--dshpp-line),\n    var(--dshpp-fill)\n  );\n  background-size: 200% 100%;\n  animation: dshpp-pulse 1.2s ease-in-out infinite;\n}\n.dshpp-active {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding: 10px 12px;\n  margin-bottom: 12px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dshpp-bg);\n  border-radius: 8px;\n}\n.dshpp-active b {\n  font-family: var(--dshpp-display);\n  font-weight: 500;\n}\n.dshpp-empty {\n  padding: 28px 12px;\n  font-size: 13px;\n  color: var(--dshpp-mute);\n  text-align: center;\n}\n.dshpp-split {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n.dshpp-rulelist {\n  display: flex;\n  flex-direction: column;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n  background: var(--dshpp-bg);\n  overflow: hidden;\n}\n.dshpp-rulebody {\n  max-height: 240px;\n  overflow: auto;\n}\n.dshpp-ruleitem {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  padding: 10px 12px;\n  border: 0;\n  border-bottom: 1px solid var(--dshpp-line);\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n}\n.dshpp-ruleitem:hover {\n  background: var(--dshpp-fill);\n}\n.dshpp-ruleitem.is-edit {\n  background: var(--dshpp-accent-soft);\n}\n.dshpp-rule-main {\n  flex: 1;\n  min-width: 0;\n}\n.dshpp-rule-name {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-family: var(--dshpp-display);\n  font-size: 14px;\n  line-height: 1.35;\n}\n.dshpp-rule-meta {\n  display: block;\n  margin-top: 3px;\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n.dshpp-rule-ops {\n  display: flex;\n  flex-direction: row;\n  align-items: center;\n  gap: 6px;\n  flex-shrink: 0;\n}\n.dshpp-create {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px 12px;\n  border-top: 1px solid var(--dshpp-line);\n  background: var(--dshpp-paper);\n}\n.dshpp-create-row {\n  display: flex;\n  gap: 6px;\n  align-items: center;\n}\n.dshpp-create .dshpp-field {\n  flex: 1;\n  min-width: 0;\n  width: auto;\n}\n.dshpp-editor {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n  background: var(--dshpp-bg);\n  padding: 12px;\n  min-height: 320px;\n}\n.dshpp-editor .dshpp-area {\n  flex: 1;\n  min-height: 240px;\n}\n.dshpp-editor-empty {\n  flex: 1;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  color: var(--dshpp-mute);\n  font-size: 13px;\n  min-height: 160px;\n}\n.dshpp-block {\n  padding: 14px 0;\n  border-top: 1px solid var(--dshpp-line);\n}\n.dshpp-block-head {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin: 0 0 8px;\n}\n.dshpp-block-head h4 {\n  margin: 0;\n  font-family: var(--dshpp-display);\n  font-size: 14px;\n  font-weight: 500;\n  flex: 1;\n  color: var(--dshpp-ink);\n}\n.dshpp-block-hint {\n  margin: 8px 0 0;\n  font-size: 12px;\n  line-height: 1.55;\n  color: var(--dshpp-mute);\n}\n.dshpp-policy-row {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.dshpp-policy-row > label {\n  font-size: 12px;\n  color: var(--dshpp-mute);\n  flex: 0 0 auto;\n}\n.dshpp-cwd-path {\n  margin: 0 0 8px;\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  color: var(--dshpp-mute);\n  word-break: break-all;\n  line-height: 1.5;\n}\n.dshpp-cwd-list {\n  display: flex;\n  flex-direction: column;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n  background: var(--dshpp-bg);\n  overflow: hidden;\n}\n.dshpp-cwd-item {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 10px 12px;\n  border-bottom: 1px solid var(--dshpp-line);\n  cursor: pointer;\n  margin: 0;\n}\n.dshpp-cwd-item:last-child {\n  border-bottom: 0;\n}\n.dshpp-cwd-item:hover {\n  background: var(--dshpp-fill);\n}\n.dshpp-cwd-item.is-on {\n  background: var(--dshpp-accent-soft);\n}\n.dshpp-cwd-item input {\n  margin: 3px 0 0;\n  flex: 0 0 auto;\n}\n.dshpp-cwd-main {\n  flex: 1;\n  min-width: 0;\n}\n.dshpp-cwd-name {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-family: var(--dshpp-display);\n  font-size: 13.5px;\n  line-height: 1.35;\n  color: var(--dshpp-ink);\n}\n.dshpp-cwd-badge {\n  font-family: var(--dshpp-mono);\n  font-size: 10px;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  padding: 1px 7px;\n  border-radius: 99px;\n  border: 1px solid var(--dshpp-line);\n  color: var(--dshpp-mute);\n  line-height: 1.6;\n}\n.dshpp-cwd-size {\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n.dshpp-cwd-sub {\n  margin-top: 3px;\n  font-family: var(--dshpp-mono);\n  font-size: 11px;\n  color: var(--dshpp-mute);\n  word-break: break-all;\n}\n.dshpp-cwd-prev {\n  margin-top: 4px;\n  font-size: 11px;\n  line-height: 1.5;\n  color: var(--dshpp-mute);\n  max-height: 34px;\n  overflow: hidden;\n}\n@keyframes dshpp-pulse {\n  0% {\n    background-position: 200% 0;\n  }\n  100% {\n    background-position: -200% 0;\n  }\n}\n@media (max-width: 640px) {\n  .dshpp-metrics {\n    grid-template-columns: 1fr;\n  }\n  .dshpp-ruleitem {\n    flex-wrap: wrap;\n  }\n  .dshpp-rule-ops {\n    width: 100%;\n    justify-content: flex-end;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshpp-btn,\n  .dshpp-bar > i {\n    transition: none;\n  }\n  .dshpp-skel {\n    animation: none;\n  }\n}\nbody:not([data-ds-dark-theme]) .dshpp-auth-modal {\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-bg-layer-1, #fffcf7) 92%,\n    transparent\n  );\n  color: var(--dsw-alias-label-primary, #1a1916);\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-border-l1, #c9c3b6) 80%,\n    transparent\n  );\n  backdrop-filter: blur(18px) saturate(1.3);\n  -webkit-backdrop-filter: blur(18px) saturate(1.3);\n}\nbody:not([data-ds-dark-theme]) .dshpp-auth-legal {\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-bg-layer-2, #f3f0e8) 90%,\n    transparent\n  );\n  color: var(--dsw-alias-label-primary, #1a1916);\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-border-l1, #c9c3b6) 80%,\n    transparent\n  );\n}\nbody:not([data-ds-dark-theme]) .dshpp-auth-warn {\n  background: color-mix(in srgb, #f5e6c8 88%, transparent);\n  color: #6b4a10;\n}\nbody:not([data-ds-dark-theme]) .dshpp-auth-ops button {\n  border-color: var(--dsw-alias-border-l1, #c9c3b6);\n  color: var(--dsw-alias-label-primary, #1a1916);\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-bg-layer-1, #fff) 88%,\n    transparent\n  );\n}\nbody:not([data-ds-dark-theme]) .dshpp-auth-ops button.primary {\n  background: var(--dsw-alias-brand-primary, #3f6b52);\n  border-color: var(--dsw-alias-brand-primary, #3f6b52);\n  color: #fff;\n}\n.dshpp-env-dialog {\n  position: fixed;\n  inset: 0;\n  width: min(480px, calc(100% - 32px));\n  max-height: calc(100% - 32px);\n  margin: auto;\n  border: 0;\n  padding: 0;\n  border-radius: 12px;\n  background: transparent;\n}\n.dshpp-env-dialog::backdrop {\n  background: rgba(0, 0, 0, 0.55);\n}\n.dshpp-env-dialog .dshpp-auth-modal {\n  box-sizing: border-box;\n  width: 100%;\n  overflow: auto;\n}\n.dshpp-auth-mask {\n  position: fixed;\n  inset: 0;\n  z-index: 10100;\n  background: rgba(0, 0, 0, 0.62);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  pointer-events: auto;\n}\n.dshpp-auth-modal {\n  width: min(680px, 100%);\n  max-height: min(88vh, 820px);\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 16px;\n  border: 1px solid var(--dsw-alias-border-l1, #333);\n  border-radius: 12px;\n  background: var(--dsw-alias-bg-layer-1, #1a1a1a);\n  color: var(--dsw-alias-label-primary, #eee);\n}\n.dshpp-auth-modal h2 {\n  margin: 0;\n  font-size: 16px;\n  font-weight: 600;\n}\n.dshpp-auth-warn {\n  padding: 8px 10px;\n  border-radius: 8px;\n  background: #3a2e18;\n  color: #f0d48a;\n  font-size: 13px;\n}\n.dshpp-auth-legal {\n  overflow: auto;\n  height: 300px;\n  margin: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--dsw-alias-border-l1, #333);\n  border-radius: 8px;\n  background: #121212;\n  font-size: 13px;\n  line-height: 1.55;\n}\n.dshpp-auth-legal h3 {\n  margin: 14px 0 4px;\n  font-size: 13px;\n}\n.dshpp-auth-legal h3:first-child {\n  margin-top: 0;\n}\n.dshpp-auth-legal p {\n  margin: 0 0 8px;\n}\n.dshpp-auth-checks {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  font-size: 13px;\n}\n.dshpp-auth-checks label {\n  display: flex;\n  gap: 8px;\n  align-items: flex-start;\n}\n.dshpp-auth-checks label.locked {\n  opacity: 0.45;\n}\n.dshpp-auth-ops {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n.dshpp-auth-ops button {\n  appearance: none;\n  border: 1px solid var(--dsw-alias-border-l1, #444);\n  background: transparent;\n  color: inherit;\n  border-radius: 8px;\n  padding: 6px 12px;\n  cursor: pointer;\n  font: inherit;\n}\n.dshpp-auth-ops button.primary {\n  background: #2a4033;\n  border-color: #8fbf9a;\n}\n.dshpp-auth-ops button:disabled {\n  opacity: 0.45;\n  cursor: default;\n}\n.dshpp-icon-btn {\n  appearance: none;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  height: 32px;\n  padding: 0 10px;\n  border: 1px solid\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 45%, transparent);\n  border-radius: 8px;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, currentColor);\n  cursor: pointer;\n  font: 13px/1 inherit;\n  white-space: nowrap;\n  flex: 0 0 auto;\n}\n.dshpp-icon-btn:hover {\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6dbf8c) 12%,\n    transparent\n  );\n  color: var(--dsw-alias-label-primary, currentColor);\n}\n.dshpp-icon-btn.on {\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\n  color: var(--dsw-alias-brand-primary, #6dbf8c);\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6dbf8c) 16%,\n    transparent\n  );\n  box-shadow: 0 0 0 1px\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 28%, transparent);\n}\n.dshpp-hbtn {\n  appearance: none;\n  display: inline-flex;\n  flex: 0 0 auto;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 55%, transparent);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, currentColor);\n  cursor: pointer;\n  font: 12px/1 inherit;\n  padding: 5px 10px;\n  border-radius: 8px;\n  white-space: nowrap;\n}\n.dshpp-hbtn:hover {\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6dbf8c) 12%,\n    transparent\n  );\n  color: var(--dsw-alias-label-primary, currentColor);\n}\n.dshpp-hbtn.on {\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\n  color: var(--dsw-alias-brand-primary, #6dbf8c);\n  background: color-mix(\n    in srgb,\n    var(--dsw-alias-brand-primary, #6dbf8c) 18%,\n    transparent\n  );\n  box-shadow: 0 0 0 1px\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 32%, transparent);\n}\n.dshpp-live-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  flex: none;\n  background: var(--dsw-alias-brand-primary, #6dbf8c);\n  box-shadow: 0 0 0 3px\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 28%, transparent);\n}\n/* \u73BB\u7483\u8DDF\u968F\u5BBF\u4E3B\u989C\u8272\u3002\u5B57\u91CD\u548C\u5E95\u7684\u4E0D\u900F\u660E\u5EA6\u5206\u5F00\uFF1A\u58F3\u900F\uFF0C\u5B57\u5750\u5728\u66F4\u5B9E\u7684\u4E00\u5C42\u4E0A\u3002 */\n\n/* Keep the historical IDs addressable by sessions. Collapse a healthy alias\n   in Settings only while a usable canonical child is in the same roster. */\nul:has(\n    > li[data-agent-preset-id^="unrestricted-child-"]\n      > button[aria-disabled="false"]\n      [title$=" \xB7 \u5B50\u4EFB\u52A1"]\n  )\n  > li[data-agent-preset-id^="unrestricted-child-"]:has(\n    > button[aria-disabled="false"][aria-pressed="false"]\n      [title*=" \xB7 \u5B50\u4EFB\u52A1\uFF08\u5386\u53F2\u517C\u5BB9 \xB7 "][title$="\uFF09"]\n  ) {\n  display: none;\n}\n\nbutton[data-purge-collapsed-alias] {\n  display: none !important;\n}\n';

// src/styles/compaction-guard.css
var compaction_guard_default = "/* Compaction guard notice (global shell overlay) and status-page section. */\n.dshpp-cg-notice {\n  position: fixed;\n  top: 12px;\n  left: 50%;\n  transform: translateX(-50%);\n  z-index: 2147482900;\n  width: min(680px, calc(100vw - 24px));\n  box-sizing: border-box;\n  color: var(--dsw-alias-label-primary, #171717);\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 1.55;\n  text-align: left;\n}\n.dshpp-cg-notice .dshpp-cg-card {\n  max-height: 82vh;\n  overflow: auto;\n  padding: 14px 16px;\n  border: 1px solid\n    color-mix(in srgb, var(--dshpp-warn, #8a5a12) 45%, var(--dshpp-line, #ddd));\n  border-radius: 12px;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  box-shadow: 0 12px 40px rgb(0 0 0 / 22%);\n}\n.dshpp-cg-section {\n  margin-top: 12px;\n}\n.dshpp-cg-section > details {\n  margin-top: 10px;\n}\n.dshpp-cg-diagnostics,\n.dshpp-cg-row {\n  padding: 10px 0;\n}\n.dshpp-cg-row {\n  border-top: 1px solid var(--dshpp-line);\n  margin-top: 8px;\n}\n.dshpp-cg-error {\n  color: var(--dshpp-warn);\n}\n.dshpp-cg-note {\n  color: var(--dshpp-mute);\n  margin: 6px 0;\n  font-size: 13px;\n  overflow-wrap: anywhere;\n}\n";

// src/styles/native.css
var native_default = '.dshpp-native.dshpp-root {\n  --dshpp-display: inherit;\n  --dshpp-sans: inherit;\n  --dshpp-paper: var(--dsw-alias-bg-base, transparent);\n  --dshpp-bg: transparent;\n  --dshpp-line: var(--dsw-alias-border-l1, #ddd);\n  --dshpp-ink: var(--dsw-alias-label-primary, #171717);\n  --dshpp-mute: var(--dsw-alias-label-secondary, #777);\n  --dshpp-accent: var(--dsw-alias-brand-primary, #4775ed);\n  --dshpp-fill: var(--dsw-alias-interactive-bg-hover, #f3f3f3);\n  container: purge-settings / inline-size;\n  font: inherit;\n  font-size: var(--dsh-content-font-size, 14px);\n  width: 100%;\n  height: 100%;\n  min-height: 0;\n  max-width: none;\n  padding: 0;\n  gap: 0;\n  border-radius: 0;\n  overflow: hidden;\n  box-sizing: border-box;\n}\n.dshpp-native * {\n  box-sizing: border-box;\n}\n.dshpp-native [hidden] {\n  display: none !important;\n}\n.dshpp-native-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 20px 20px 12px;\n  gap: 12px;\n  flex: none;\n}\n.dshpp-native-head h2 {\n  font: inherit;\n  font-size: 1.3em;\n  font-weight: 600;\n  margin: 0;\n}\n.dshpp-native-head p {\n  margin: 4px 0 0;\n  font-size: 0.85em;\n  color: var(--dshpp-mute);\n}\n.dshpp-native-badge {\n  font-size: 0.8em;\n  color: var(--dshpp-mute);\n}\n.dshpp-native-nav {\n  display: flex;\n  gap: 4px;\n  padding: 0 16px;\n  border-bottom: 1px solid var(--dshpp-line);\n  flex: none;\n  overflow-x: auto;\n}\n.dshpp-native-nav button {\n  font: inherit;\n  font-size: 0.92em;\n  border: 0;\n  border-bottom: 2px solid transparent;\n  background: none;\n  color: var(--dshpp-mute);\n  padding: 10px 8px;\n  white-space: nowrap;\n  cursor: pointer;\n}\n.dshpp-native-nav button[aria-pressed="true"] {\n  color: var(--dshpp-ink);\n  border-bottom-color: var(--dshpp-accent);\n}\n.dshpp-native-content {\n  min-height: 0;\n  flex: 1;\n  overflow: auto;\n  padding: 16px 20px;\n  scrollbar-gutter: stable;\n  overscroll-behavior: contain;\n}\n.dshpp-native .dshpp-panel {\n  border: 0;\n  border-radius: 0;\n  padding: 0;\n  background: transparent;\n  min-width: 0;\n}\n.dshpp-native\n  :is(\n    h3,\n    h4,\n    .dshpp-title,\n    .dshpp-group-h strong,\n    .dshpp-metric b,\n    .dshpp-now-ver,\n    .dshpp-edition-name\n  ) {\n  font-family: inherit;\n  font-size: 1em;\n  letter-spacing: normal;\n  font-weight: 550;\n}\n.dshpp-native .dshpp-metric b {\n  font-size: 1.12em;\n}\n.dshpp-native .dshpp-head {\n  margin-bottom: 12px;\n}\n.dshpp-native .dshpp-sub {\n  margin-top: 0;\n  flex-wrap: wrap;\n}\n.dshpp-native :is(button, input, select, textarea) {\n  font-family: inherit;\n  box-shadow: none;\n  background-image: none;\n  max-width: 100%;\n}\n.dshpp-native .dshpp-btn {\n  font-size: 0.9em;\n  min-height: 32px;\n  border-radius: 7px;\n  padding: 6px 10px;\n  transform: none;\n  box-shadow: none;\n}\n.dshpp-native .dshpp-btn:hover:not(:disabled) {\n  background: var(--dshpp-fill);\n  box-shadow: none;\n  transform: none;\n}\n.dshpp-native .dshpp-btn-primary {\n  background: var(--dsw-alias-label-primary, #171717);\n  color: var(\n    --dsw-alias-label-primary-inverted,\n    var(--dsw-alias-bg-layer-1, #fff)\n  );\n  border-color: transparent;\n}\n.dshpp-native .dshpp-btn-primary:hover:not(:disabled) {\n  opacity: 0.85;\n  background: var(--dsw-alias-label-primary, #171717);\n}\n.dshpp-native :is(button, input, select, textarea):focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: 2px;\n  box-shadow: none;\n}\n.dshpp-native .dshpp-area {\n  font-family: inherit;\n  font-size: 0.92em;\n  line-height: 1.6;\n  min-height: 260px;\n  width: 100%;\n  border-radius: 8px;\n  background: transparent;\n  color: inherit;\n}\n.dshpp-native .dshpp-field {\n  font-size: 0.92em;\n  background: transparent;\n  color: inherit;\n}\n.dshpp-native .dshpp-metrics {\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n}\n.dshpp-native .dshpp-metric:nth-child(2) {\n  display: none;\n}\n.dshpp-native .dshpp-metric {\n  min-height: 60px;\n  padding: 12px;\n  background: var(--dshpp-fill);\n  border: 0;\n}\n.dshpp-native .dshpp-metric span {\n  font-size: 0.85em;\n}\n.dshpp-native .dshpp-editions {\n  margin: 10px 0;\n  border: 0;\n}\n.dshpp-native summary {\n  cursor: pointer;\n  color: var(--dshpp-mute);\n  padding: 8px 0;\n  font-size: 0.9em;\n}\n.dshpp-native .dshpp-edition {\n  grid-template-columns: 1fr auto;\n  gap: 8px;\n}\n.dshpp-native .dshpp-edition-name {\n  grid-column: 1/-1;\n}\n.dshpp-native .dshpp-edition .dshpp-btn {\n  min-width: 0;\n}\n.dshpp-native .dshpp-table {\n  table-layout: fixed;\n  font-size: 0.83em;\n}\n.dshpp-native .dshpp-table td {\n  word-break: break-word;\n  padding: 8px;\n}\n.dshpp-native .dshpp-table th {\n  padding: 8px;\n}\n.dshpp-native .dshpp-group-h {\n  flex-wrap: wrap;\n  gap: 6px;\n}\n.dshpp-native .dshpp-group-h em {\n  font-size: 0.85em;\n}\n.dshpp-native .dshpp-row {\n  gap: 8px;\n}\n.dshpp-native .dshpp-hint {\n  font-size: 0.85em !important;\n  line-height: 1.6;\n  color: var(--dshpp-mute);\n}\n.dshpp-native .dshpp-more {\n  border-top: 1px solid var(--dshpp-line);\n  padding-top: 20px;\n  margin-top: 24px;\n}\n.dshpp-native .dshpp-more p {\n  font-size: 0.9em;\n  line-height: 1.6;\n  color: var(--dshpp-mute);\n}\n.dshpp-native .dshpp-attribution {\n  margin-top: 32px;\n  font-size: 0.78em !important;\n}\n\n/* \u6F14\u7EC3\u53F0\uFF1A\u65E7\u7248\u8DD1\u5728\u53EF\u62D6\u62FD\u60AC\u6D6E\u7A97\u91CC\uFF0C\u73B0\u5728\u5D4C\u5728\u53F3\u4FA7\u680F\uFF0C\u5FC5\u987B\u81EA\u5DF1\u6491\u5F00\u5E76\u5141\u8BB8\u6EDA\u52A8 */\n.dshpp-native-drill {\n  width: 100%;\n  min-width: 0;\n  min-height: 72vh;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding-bottom: 24px;\n  box-sizing: border-box;\n}\n.dshpp-native-drill > .rt-dock.rt-embedded {\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n  width: 100%;\n  height: auto;\n  overflow: visible;\n}\n/* \u53F3\u4FA7\u680F\u5F88\u7A84\uFF1A\u5185\u90E8\u6240\u6709 flex \u884C\u90FD\u5F97\u80FD\u6362\u884C\uFF0C\u8F93\u5165\u6846\u4E0D\u80FD\u628A\u5144\u5F1F\u5143\u7D20\u6324\u6210 1ch \u5BBD */\n.dshpp-native-drill .rt-dock,\n.dshpp-native-drill .rt-dock * {\n  box-sizing: border-box;\n  min-width: 0;\n  word-break: normal;\n  overflow-wrap: anywhere;\n}\n.dshpp-native-drill .rt-dock input,\n.dshpp-native-drill .rt-dock textarea,\n.dshpp-native-drill .rt-dock select {\n  width: 100%;\n  max-width: 100%;\n}\n\n/* \u300C\u66F4\u65B0\u901A\u9053\u300D\u4E0E\u300C\u81EA\u52A8\u68C0\u67E5\u66F4\u65B0 / \u6BCF N \u5C0F\u65F6\u300D\u540C\u884C\u5E76\u6392\uFF1A\u9AD8\u5EA6\u3001\u5706\u89D2\u3001\u5B57\u53F7\u5BF9\u9F50 select\u3002\n   \u540C\u4E00\u7EC4\u4EF6\u540C\u65F6\u6302\u5728\u63D2\u4EF6\u8BBE\u7F6E\u9875(.dshpp-native)\u548C\u5DE6\u4FA7 Purge \u6574\u9875(.dshpp-page)\uFF0C\n   \u4E24\u5904\u6839 class \u4E0D\u540C\uFF0C\u9009\u62E9\u5668\u5FC5\u987B\u90FD\u8986\u76D6\u3002 */\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-open {\n  min-height: 32px;\n  padding: 4px 12px;\n  border-radius: 7px;\n  font-size: 0.9em;\n  white-space: nowrap;\n}\n/* \u65E7\u7248\u6807\u9898\u884C\u53F3\u5BF9\u9F50\u5E03\u5C40\u4FDD\u7559\u7ED9\u53EF\u80FD\u7684\u5916\u90E8\u8C03\u7528\uFF0C\u4F46\u4E3B\u5165\u53E3\u5DF2\u79FB\u5230\u8BBE\u7F6E\u884C\u3002 */\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-head h3 {\n  margin: 0;\n}\n/* \u66F4\u65B0\u901A\u9053\u5BF9\u8BDD\u6846\uFF1A\u9762\u677F\u91CC\u6CA1\u6709\u53EF\u9760\u7684 react-dom portal\uFF0C\u7528\u56FA\u5B9A\u5B9A\u4F4D + \u906E\u7F69\u81EA\u5DF1\u5B9E\u73B0 */\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-mask {\n  position: fixed;\n  inset: 0;\n  z-index: 12050;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  background: rgba(0, 0, 0, 0.55);\n  pointer-events: auto;\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-card {\n  width: min(440px, 100%);\n  max-height: min(88vh, 720px);\n  overflow: auto;\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 18px;\n  border-radius: 12px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dsw-alias-bg-layer-1, #fffcf7);\n  color: var(--dshpp-ink);\n  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-title {\n  margin: 0 0 2px;\n  font-family: inherit;\n  font-size: 1em;\n  font-weight: 600;\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-label {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  font-size: 0.88em;\n  color: var(--dshpp-mute);\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-field {\n  width: 100%;\n  min-width: 0;\n  font-size: 0.92em;\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-check {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.88em;\n  color: var(--dshpp-mute);\n}\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-ops {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 4px;\n}\n\n:is(.dshpp-native, .dshpp-page) .dshpp-composer-settings {\n  padding-block: 2px 8px;\n  margin-bottom: 12px;\n  border-bottom: 1px solid var(--dshpp-line);\n}\n.dshpp-composer-settings h3 {\n  margin: 0;\n  font: inherit;\n  font-weight: 600;\n}\n.dshpp-setting-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  min-height: 44px;\n  cursor: pointer;\n}\n.dshpp-setting-row input[role="switch"] {\n  appearance: none;\n  flex: none;\n  box-sizing: border-box;\n  width: 32px;\n  height: 20px;\n  margin: 0 2px;\n  padding: 2px;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 12px;\n  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.23));\n  cursor: pointer;\n}\n.dshpp-setting-row input::before {\n  content: "";\n  display: block;\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  background: var(--dsw-alias-label-secondary, #777);\n}\n.dshpp-setting-row input:checked {\n  background: var(--dshpp-accent);\n  border-color: var(--dshpp-accent);\n}\n.dshpp-setting-row input:checked::before {\n  transform: translateX(12px);\n  background: white;\n}\n.dshpp-setting-row input:focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: 3px;\n}\n.dshpp-setting-row input:disabled {\n  opacity: 0.6;\n}\n@media (forced-colors: active) {\n  .dshpp-setting-row input[role="switch"] {\n    appearance: auto;\n  }\n  .dshpp-setting-row input::before {\n    content: none;\n  }\n}\n@container purge-settings (max-width: 520px) {\n  .dshpp-native-head {\n    padding: 14px 12px 8px;\n  }\n  .dshpp-native-nav {\n    padding-inline: 8px;\n    gap: 0;\n  }\n  .dshpp-native-nav button {\n    flex: 1 0 auto;\n    min-height: 44px;\n  }\n  .dshpp-native-content {\n    padding: 12px;\n    scrollbar-gutter: auto;\n  }\n}\n';

// src/styles/page.css
var page_default = '/* \u6574\u9875\uFF08\u5DE6\u4FA7\u680F\u5165\u53E3\uFF09\u6837\u5F0F\uFF1A\u6CBF\u7528 DSH \u81EA\u5DF1\u7684\u5B57\u4F53\u3001\u95F4\u8DDD\u4E0E\u4E3B\u9898\u53D8\u91CF\uFF0C\u4E0D\u5F15\u5165\u81EA\u5B9A\u4E49\u5B57\u4F53\u3002 */\n.dshpp-page {\n  --dshpp-line: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));\n  --dshpp-line-strong: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.4));\n  --dshpp-fg: var(--dsw-alias-label-primary, currentColor);\n  --dshpp-mute: var(\n    --dsw-alias-label-secondary,\n    color-mix(in srgb, currentColor 62%, transparent)\n  );\n  --dshpp-bg: var(--dsw-alias-bg-layer-1, transparent);\n  --dshpp-bg-2: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));\n  --dshpp-accent: var(--dsw-alias-brand-primary, #4d6bfe);\n  --dshpp-ok: var(--dsw-alias-state-success-primary, #1f9d55);\n  --dshpp-warn: var(--dsw-alias-state-warn-primary, #b7791f);\n  --dshpp-bad: var(--dsw-alias-state-error-primary, #d14343);\n  box-sizing: border-box;\n  container: purge-page / inline-size;\n  width: 100%;\n  min-width: 0;\n  height: 100%;\n  min-height: 0;\n  overflow: auto;\n  padding: 20px clamp(12px, 3%, 32px) 32px;\n  color: var(--dshpp-fg);\n  font: inherit;\n  font-size: var(--dsh-content-font-size, 14px);\n  line-height: 1.55;\n  -webkit-font-smoothing: antialiased;\n}\n.dshpp-page *,\n.dshpp-page *::before,\n.dshpp-page *::after {\n  box-sizing: border-box;\n}\n\n.dshpp-page-head {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n.dshpp-page-glyph {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 34px;\n  height: 34px;\n  border-radius: 10px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dshpp-bg-2);\n  color: var(--dshpp-accent);\n  flex: none;\n}\n.dshpp-page-title {\n  min-width: 0;\n}\n.dshpp-page-title h1 {\n  margin: 0;\n  font-size: 1.3em;\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n.dshpp-page-title p {\n  margin: 2px 0 0;\n  font-size: 0.86em;\n  color: var(--dshpp-mute);\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.dshpp-page-ver {\n  padding: 1px 6px;\n  border-radius: 999px;\n  border: 1px solid var(--dshpp-line);\n  font-size: 0.92em;\n}\n\n/* \u9876\u90E8\u4E00\u884C\u72B6\u6001\u6458\u8981\uFF1A\u4E0D\u7528\u5361\u7247\uFF0C\u8DDF DSH \u7684 subtitle \u884C\u4E00\u81F4 */\n.dshpp-strip {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 18px;\n  margin: 0;\n  padding: 0 0 12px;\n  border-bottom: 1px solid var(--dshpp-line);\n  font-size: 0.86em;\n  color: var(--dshpp-mute);\n}\n.dshpp-strip-item {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n}\n.dshpp-strip-item b {\n  color: var(--dshpp-fg);\n  font-weight: 600;\n}\n.dshpp-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: var(--dshpp-mute);\n  flex: none;\n}\n.dshpp-dot.is-ok {\n  background: var(--dshpp-ok);\n}\n.dshpp-dot.is-warn {\n  background: var(--dshpp-warn);\n}\n.dshpp-dot.is-bad {\n  background: var(--dshpp-bad);\n}\n\n/* \u9875\u7B7E\uFF1A\u4E0B\u5212\u7EBF\u5F0F\uFF0C\u8DDF DSH \u8BBE\u7F6E\u9875\u7684 tab \u4E00\u81F4 */\n.dshpp-page-tabs {\n  display: flex;\n  gap: 2px;\n  margin: 10px 0 0;\n  border-bottom: 1px solid var(--dshpp-line);\n  overflow-x: auto;\n  scrollbar-width: none;\n}\n.dshpp-page-tabs::-webkit-scrollbar {\n  display: none;\n}\n.dshpp-page-tabs button {\n  appearance: none;\n  border: 0;\n  background: transparent;\n  color: var(--dshpp-mute);\n  font: inherit;\n  font-size: 1em;\n  padding: 10px 12px;\n  border-bottom: 2px solid transparent;\n  margin-bottom: -1px;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.dshpp-page-tabs button:hover {\n  color: var(--dshpp-fg);\n}\n.dshpp-page-tabs button[aria-selected="true"] {\n  color: var(--dshpp-fg);\n  border-bottom-color: var(--dshpp-accent);\n  font-weight: 600;\n}\n\n.dshpp-page-body {\n  padding-top: 18px;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n.dshpp-sec {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n.dshpp-sec[hidden] {\n  display: none;\n}\n\n/* \u5361\u7247\uFF1ADSH \u7684 layer-1 \u9762\u677F */\n.dshpp-page .dshpp-card,\n.dshpp-page section.dshpp-panel {\n  border: 1px solid var(--dshpp-line);\n  border-radius: var(--dsw-radius-md, 10px);\n  background: var(--dshpp-bg);\n  padding: 16px 18px;\n  margin: 0;\n  min-width: 0;\n}\n.dshpp-page .dshpp-card > h3:first-child,\n.dshpp-page section.dshpp-panel > h3:first-child {\n  margin: 0 0 12px;\n  font-size: 1em;\n  font-weight: 600;\n}\n.dshpp-page .dshpp-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n/* \u5B57\u6BB5\u884C\uFF1A\u5DE6\u6807\u9898\u53F3\u63A7\u4EF6\uFF1B\u7A84\u5C4F\u81EA\u52A8\u6362\u884C */\n.dshpp-page .dshpp-field {\n  display: grid;\n  grid-template-columns: minmax(120px, 190px) 1fr;\n  gap: 8px 14px;\n  align-items: center;\n}\n.dshpp-page .dshpp-field > .dshpp-field-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.92em;\n  color: var(--dshpp-fg);\n}\n.dshpp-page .dshpp-field > .dshpp-field-body {\n  min-width: 0;\n}\n@container purge-page (max-width: 640px) {\n  .dshpp-page .dshpp-field {\n    grid-template-columns: 1fr;\n  }\n}\n\n.dshpp-page .dshpp-muted,\n.dshpp-page .dshpp-hint {\n  color: var(--dshpp-mute) !important;\n  font-size: 0.86em !important;\n  line-height: 1.6;\n  margin: 0;\n}\n\n.dshpp-page .dshpp-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 10px;\n  align-items: center;\n  min-width: 0;\n}\n.dshpp-page input,\n.dshpp-page select,\n.dshpp-page textarea {\n  font: inherit;\n  color: var(--dshpp-fg);\n  background: var(--dshpp-bg-2);\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n  padding: 7px 10px;\n  max-width: 100%;\n}\n.dshpp-page input:focus-visible,\n.dshpp-page select:focus-visible,\n.dshpp-page textarea:focus-visible {\n  outline: 2px solid color-mix(in srgb, var(--dshpp-accent) 55%, transparent);\n  outline-offset: 1px;\n}\n.dshpp-page textarea {\n  width: 100%;\n  min-height: 320px;\n  resize: vertical;\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n  font-size: 0.86em;\n  line-height: 1.6;\n}\n\n.dshpp-page .dshpp-btn {\n  font: inherit;\n  font-size: 0.9em;\n  border-radius: 8px;\n  padding: 6px 12px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dshpp-bg-2);\n  color: var(--dshpp-fg);\n  cursor: pointer;\n  white-space: nowrap;\n}\n.dshpp-page .dshpp-btn:hover:not(:disabled) {\n  border-color: var(--dshpp-line-strong);\n}\n.dshpp-page .dshpp-btn:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n/* \u4E3B\u6309\u94AE\uFF1A\u4E0D\u8981\u7528 brand-primary \u5F53\u5E95\u8272\u2014\u2014\u6DF1\u8272\u6A21\u5F0F\u4E0B\u5B83\u662F\u9AD8\u4EAE\u6587\u5B57\u8272\uFF0C\n   \u76F4\u63A5\u94FA\u6210\u80CC\u666F\u5C31\u6210\u4E86"\u767D\u5E95\u767D\u5B57"\u7684\u65B9\u5757\u3002\u8FD9\u91CC\u7528\u56FA\u5B9A\u7684\u5B9E\u5FC3\u7EFF + \u767D\u5B57\u3002 */\n.dshpp-page {\n  --dshpp-solid: #2f6b4f;\n  --dshpp-solid-hover: #3a8260;\n  --dshpp-solid-danger: #a63b3b;\n  --dshpp-solid-danger-hover: #bd4747;\n}\n.dshpp-page .dshpp-btn-primary {\n  background: var(--dshpp-solid);\n  border-color: var(--dshpp-solid);\n  color: #fff;\n  font-weight: 600;\n}\n.dshpp-page .dshpp-btn-primary:hover:not(:disabled) {\n  background: var(--dshpp-solid-hover);\n  border-color: var(--dshpp-solid-hover);\n}\n.dshpp-page .dshpp-btn-solid-danger {\n  background: var(--dshpp-solid-danger);\n  border-color: var(--dshpp-solid-danger);\n  color: #fff;\n}\n.dshpp-page .dshpp-btn-solid-danger:hover:not(:disabled) {\n  background: var(--dshpp-solid-danger-hover);\n  border-color: var(--dshpp-solid-danger-hover);\n}\n.dshpp-page .dshpp-btn-danger {\n  color: var(--dshpp-bad);\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, transparent);\n}\n.dshpp-page .dshpp-btn-tiny {\n  padding: 3px 8px;\n  font-size: 0.82em;\n}\n\n.dshpp-page .dshpp-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 8px;\n  border-radius: 999px;\n  font-size: 0.8em;\n  border: 1px solid var(--dshpp-line);\n  color: var(--dshpp-mute);\n}\n.dshpp-page .dshpp-pill.is-ok {\n  color: var(--dshpp-ok);\n  border-color: color-mix(in srgb, var(--dshpp-ok) 35%, transparent);\n}\n.dshpp-page .dshpp-pill.is-wait {\n  color: var(--dshpp-warn);\n  border-color: color-mix(in srgb, var(--dshpp-warn) 35%, transparent);\n}\n.dshpp-page .dshpp-pill.is-bad {\n  color: var(--dshpp-bad);\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, transparent);\n}\n\n.dshpp-page .dshpp-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.86em;\n}\n.dshpp-page .dshpp-table th,\n.dshpp-page .dshpp-table td {\n  text-align: left;\n  padding: 7px 10px;\n  border-bottom: 1px solid var(--dshpp-line);\n  vertical-align: top;\n  overflow-wrap: anywhere;\n}\n.dshpp-page .dshpp-table th {\n  color: var(--dshpp-mute);\n  font-weight: 500;\n  font-size: 0.95em;\n}\n.dshpp-page .dshpp-group-h {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  width: 100%;\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  padding: 8px 0;\n  cursor: pointer;\n}\n.dshpp-page .dshpp-count {\n  color: var(--dshpp-mute);\n  font-size: 0.85em;\n}\n\n/* \u6F14\u7EC3\u53F0\u5360\u6EE1\u5269\u4F59\u9AD8\u5EA6 */\n.dshpp-page-drill {\n  min-height: 60vh;\n}\n.dshpp-page-drill .rt-dock.rt-embedded {\n  width: 100%;\n  min-width: 0;\n}\n\n.dshpp-page-foot {\n  margin-top: 28px;\n  padding-top: 14px;\n  border-top: 1px solid var(--dshpp-line);\n  font-size: 0.8em;\n  color: var(--dshpp-mute);\n}\n\n/* \u540D\u8BCD\u89E3\u91CA\uFF1A\u6807\u9898\u540E\u9762\u7684\u5C0F\u95EE\u53F7 */\n.dshpp-help {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n}\n.dshpp-help-btn {\n  appearance: none;\n  border: 0;\n  background: transparent;\n  color: var(--dshpp-mute);\n  font: inherit;\n  font-size: 0.85em;\n  line-height: 1;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  border: 1px solid var(--dshpp-line);\n  cursor: help;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0;\n}\n.dshpp-help-btn:hover,\n.dshpp-help-btn[aria-expanded="true"] {\n  color: var(--dshpp-fg);\n  border-color: var(--dshpp-line-strong);\n  background: var(--dshpp-bg-2);\n}\n.dshpp-tip {\n  position: absolute;\n  left: 0;\n  top: calc(100% + 6px);\n  z-index: 2147483000;\n  width: max-content;\n  max-width: min(340px, 70vw);\n  padding: 9px 11px;\n  border-radius: 8px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dsw-alias-bg-overlay, canvas);\n  color: var(--dshpp-fg);\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);\n  font-size: 0.82em;\n  line-height: 1.6;\n  white-space: normal;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.dshpp-tip b {\n  font-weight: 600;\n}\n\n.dshpp-page .dshpp-warn {\n  margin: 10px 0 0;\n  padding: 8px 12px;\n  border-radius: 8px;\n  border: 1px solid color-mix(in srgb, var(--dshpp-warn) 45%, transparent);\n  color: var(--dshpp-warn);\n  background: color-mix(in srgb, var(--dshpp-warn) 10%, transparent);\n  font-size: 0.86em;\n}\n\n/* \u64CD\u4F5C\u6761\uFF1A\u6700\u5E38\u7528\u7684\u300C\u5E94\u7528\u300D\u56FA\u5B9A\u5728\u5185\u5BB9\u533A\u9876\u90E8 */\n.dshpp-page .dshpp-actions {\n  position: sticky;\n  top: 0;\n  z-index: 5;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 0 12px;\n  margin: -4px 0 6px;\n  background: linear-gradient(\n    var(--dsw-alias-bg-base, canvas) 78%,\n    transparent\n  );\n  backdrop-filter: blur(2px);\n  border-bottom: 1px solid var(--dshpp-line);\n}\n.dshpp-page .dshpp-actions .dshpp-pill {\n  margin-left: auto;\n}\n\n/* \u6307\u6807\uFF1A\u4E09\u5217\u7D27\u51D1 */\n.dshpp-page .dshpp-metrics {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));\n  gap: 10px;\n  margin: 4px 0 2px;\n}\n.dshpp-page .dshpp-metric {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 10px;\n  padding: 10px 12px;\n  background: var(--dshpp-bg-2);\n  min-width: 0;\n}\n.dshpp-page .dshpp-metric b {\n  display: block;\n  font-size: 1.05em;\n  font-weight: 600;\n  margin-bottom: 2px;\n  overflow-wrap: anywhere;\n}\n.dshpp-page .dshpp-metric span {\n  color: var(--dshpp-mute);\n  font-size: 0.82em;\n}\n\n/* \u6298\u53E0\u5757\uFF1A\u8865\u4E01\u660E\u7EC6 / \u7EF4\u62A4 / \u81EA\u68C0 */\n.dshpp-page .dshpp-fold,\n.dshpp-page .dshpp-fold-inline {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 10px;\n  background: var(--dshpp-bg);\n  padding: 0 12px;\n}\n.dshpp-page .dshpp-fold > summary,\n.dshpp-page .dshpp-fold-inline > summary {\n  cursor: pointer;\n  padding: 10px 0;\n  font-size: 0.92em;\n  color: var(--dshpp-fg);\n  list-style: none;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.dshpp-page .dshpp-fold > summary::-webkit-details-marker,\n.dshpp-page .dshpp-fold-inline > summary::-webkit-details-marker {\n  display: none;\n}\n.dshpp-page .dshpp-fold > summary::before,\n.dshpp-page .dshpp-fold-inline > summary::before {\n  content: "\u25B8";\n  color: var(--dshpp-mute);\n  font-size: 0.9em;\n  transition: transform 0.12s ease;\n}\n.dshpp-page .dshpp-fold[open] > summary::before,\n.dshpp-page .dshpp-fold-inline[open] > summary::before {\n  transform: rotate(90deg);\n}\n.dshpp-page .dshpp-fold > summary b,\n.dshpp-page .dshpp-fold-inline > summary b {\n  color: var(--dshpp-mute);\n  font-weight: 500;\n  margin-left: auto;\n}\n\n/* \u72B6\u6001\u884C\uFF08\u81EA\u68C0 / \u5F3A\u5316\u6BB5\uFF09 */\n.dshpp-page .dshpp-line {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding: 6px 0;\n}\n.dshpp-page .dshpp-line + .dshpp-line {\n  border-top: 1px solid var(--dshpp-line);\n}\n.dshpp-page .dshpp-line-main {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 0.92em;\n  min-width: 0;\n}\n.dshpp-page .dshpp-line-main b {\n  font-weight: 600;\n}\n.dshpp-page .dshpp-fold-inline {\n  border: 0;\n  padding: 0;\n  background: transparent;\n}\n.dshpp-page .dshpp-fold-inline > summary {\n  padding: 2px 0;\n  color: var(--dshpp-mute);\n  font-size: 0.86em;\n}\n.dshpp-page .dshpp-fold-inline[open] {\n  flex-basis: 100%;\n}\n\n/* \u9010\u5C42\u81EA\u68C0\uFF1A\u4E24\u5217/\u591A\u5217\u7F51\u683C\uFF0C\u4E0D\u518D\u4E00\u6761\u4E00\u884C */\n.dshpp-page .dshpp-checks {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));\n  gap: 2px 14px;\n  padding: 6px 0 10px;\n}\n.dshpp-page .dshpp-check {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.84em;\n  min-width: 0;\n  padding: 2px 0;\n}\n.dshpp-page .dshpp-check.is-bad {\n  color: var(--dshpp-bad);\n}\n.dshpp-page .dshpp-check-name {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  min-width: 0;\n}\n.dshpp-page .dshpp-check-val {\n  margin-left: auto;\n  color: var(--dshpp-mute);\n  font-variant-numeric: tabular-nums;\n}\n\n/* \u72B6\u6001\u9875 hero\uFF1A\u4E00\u773C\u770B\u5230"\u73B0\u5728\u4EC0\u4E48\u72B6\u6001\u3001\u4E0B\u4E00\u6B65\u70B9\u54EA" */\n.dshpp-page .dshpp-hero {\n  border: 1px solid var(--dshpp-line);\n  border-radius: var(--dsw-radius-md, 10px);\n  background: var(--dshpp-bg);\n  padding: 16px 18px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.dshpp-page .dshpp-hero-state {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 1.02em;\n  min-width: 0;\n}\n.dshpp-page .dshpp-hero-state b {\n  font-weight: 600;\n}\n.dshpp-page .dshpp-hero-sub {\n  margin-left: auto;\n  color: var(--dshpp-mute);\n  font-size: 0.82em;\n}\n.dshpp-page .dshpp-hero-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n.dshpp-page .dshpp-btn-lead {\n  padding: 9px 20px;\n  font-size: 0.98em;\n  font-weight: 600;\n  border-radius: 10px;\n}\n.dshpp-page .dshpp-hero-hint {\n  margin: 0;\n  color: var(--dshpp-mute);\n  font-size: 0.84em;\n  line-height: 1.6;\n}\n.dshpp-check.is-warn {\n  color: var(--dshpp-warn);\n}\n\n.dshpp-page .dshpp-probe-msg {\n  margin: 6px 0 0;\n  padding: 8px 10px;\n  border-radius: 8px;\n  border: 1px dashed var(--dshpp-line);\n  background: var(--dshpp-bg-2);\n  font-size: 0.82em;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n@container purge-page (max-width: 520px) {\n  .dshpp-page-head {\n    gap: 8px;\n  }\n  .dshpp-page-tabs {\n    gap: 0;\n  }\n  .dshpp-page-tabs button {\n    flex: 1 0 auto;\n    padding-inline: 6px;\n    min-height: 44px;\n  }\n  .dshpp-page-body {\n    padding-top: 12px;\n  }\n  .dshpp-sec {\n    gap: 12px;\n  }\n  .dshpp-page :is(.dshpp-card, section.dshpp-panel, .dshpp-hero) {\n    padding: 12px;\n  }\n  .dshpp-strip {\n    column-gap: 12px;\n  }\n  .dshpp-page :is(.dshpp-row, .dshpp-sub, .dshpp-hero-state) {\n    flex-wrap: wrap;\n  }\n  .dshpp-page :is(input, select, textarea) {\n    max-width: 100%;\n    min-width: 0;\n  }\n  .dshpp-page .dshpp-table {\n    table-layout: fixed;\n    overflow-wrap: anywhere;\n  }\n}\n\n/* The detail route owns scrolling; the sidebar owns its own viewport. */\n.dshpp-detail-settings .dshpp-page {\n  height: auto;\n  overflow: visible;\n  padding-inline: 0;\n}\n\n/* \u2500\u2500 \u72B6\u6001\u9875\u91CD\u6392\uFF081.7.18\uFF09\uFF1A\u5065\u5EB7\u5EA6 / \u8865\u4E01\u7EC4\u5F00\u5173 / \u8FC7\u6EE4 / \u5199\u5165\u6D41\u7A0B \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\n\n.dshpp-scan {\n  border: 0;\n  background: transparent;\n  color: var(--dshpp-mute);\n  font: inherit;\n  font-size: 12px;\n  padding: 6px 2px;\n  cursor: pointer;\n  text-decoration: underline;\n  text-underline-offset: 2px;\n  white-space: nowrap;\n}\n.dshpp-scan:hover {\n  color: var(--dshpp-fg);\n}\n.dshpp-scan:disabled {\n  cursor: default;\n  opacity: 0.55;\n}\n\n.dshpp-health {\n  min-width: 0;\n  margin: 16px 0 12px;\n}\n.dshpp-verdict p,\n.dshpp-scope-values,\n.dshpp-versions,\n.dshpp-copy {\n  color: var(--dshpp-mute);\n  font-size: 12.5px;\n}\n.dshpp-verdict p {\n  margin: 3px 0 0;\n}\n.dshpp-status-title,\n.dshpp-versions,\n.dshpp-admin-actions,\n.dshpp-copy,\n.dshpp-scope-title,\n.dshpp-scope-values {\n  display: flex;\n  align-items: center;\n  gap: 6px 12px;\n  flex-wrap: wrap;\n}\n.dshpp-status-title .dshpp-dot {\n  width: 10px;\n  height: 10px;\n}\n.dshpp-status-title .dshpp-dot.is-ok {\n  box-shadow: 0 0 0 4px color-mix(in srgb, var(--dshpp-ok) 12%, transparent);\n}\n.dshpp-versions {\n  font-size: inherit;\n  gap: 6px 18px;\n}\n.dshpp-strip-item,\n.dshpp-versions,\n.dshpp-copy,\n.dshpp-scope,\n.dshpp-status-body,\n.dshpp-tools {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.dshpp-strip-item {\n  flex-wrap: wrap;\n}\n.dshpp-snapshot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 10px 18px;\n  padding: 12px 0;\n  border-top: 1px solid var(--dshpp-line);\n}\n.dshpp-scope {\n  flex: 1 1 320px;\n}\n.dshpp-shared {\n  margin-bottom: 10px;\n}\n.dshpp-shared p {\n  font-size: 13px;\n  margin: 6px 0 12px;\n  line-height: 1.6;\n}\n.dshpp-scope-title {\n  gap: 6px;\n  font-size: 13px;\n}\n.dshpp-scope-title b {\n  margin-left: 4px;\n  font-weight: 500;\n  color: var(--dshpp-mute);\n}\n.dshpp-scope-values {\n  margin-top: 4px;\n  column-gap: 20px;\n}\n.dshpp-scope-values b {\n  color: var(--dshpp-fg);\n  font-weight: 500;\n}\n.dshpp-status-body .dshpp-notice {\n  display: block;\n  white-space: pre-wrap;\n  margin: 10px 0;\n}\n.dshpp-notice.is-wait {\n  color: var(--dshpp-warn);\n}\n.dshpp-copy:has(textarea) {\n  flex-basis: 100%;\n}\n.dshpp-copy label,\n.dshpp-copy textarea {\n  display: block;\n  width: 100%;\n}\n.dshpp-copy textarea {\n  margin-top: 6px;\n  font:\n    12px/1.6 ui-monospace,\n    monospace;\n  color: var(--dshpp-fg);\n  background: var(--dshpp-bg-2);\n  padding: 10px;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 8px;\n}\n.dshpp-admin {\n  margin-top: 12px;\n}\n.dshpp-page .dshpp-tools[open],\n.dshpp-page .dshpp-admin[open] {\n  padding-bottom: 14px;\n}\n.dshpp-tools > :not(summary) {\n  margin-top: 10px;\n}\n.dshpp-scope-values > span,\n.dshpp-status-ops {\n  min-width: 0;\n}\n.dshpp-page :is(.dshpp-tools, .dshpp-admin, .dshpp-patch-details) > summary {\n  min-height: 42px;\n  font-weight: 550;\n}\n.dshpp-admin-actions {\n  margin: 5px 0;\n}\n.dshpp-page .dshpp-table .dshpp-id {\n  padding-inline: 7px;\n  white-space: nowrap;\n  width: 52px;\n}\n.dshpp-tolerance {\n  margin-top: 16px;\n}\n.dshpp-tolerance-head {\n  display: flex;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 10px;\n  margin-bottom: 10px;\n}\n.dshpp-tolerance-head strong {\n  font-size: 14px;\n  font-weight: 600;\n}\n.dshpp-tolerance-head span {\n  color: var(--dshpp-mute);\n  font-size: 12.5px;\n}\n.dshpp-tolerance-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  align-items: start;\n  gap: 12px;\n}\n.dshpp-tolerance-grid > *,\n.dshpp-tolerance-pair,\n.dshpp-tolerance-pair > div {\n  min-width: 0;\n}\n.dshpp-tolerance-pair .dshpp-switches {\n  margin-top: 0;\n}\n.dshpp-tolerance-grid > .dshpp-cg-section {\n  margin-top: 0;\n}\n.dshpp-tolerance .dshpp-sw {\n  min-height: 136px;\n}\n@container purge-page (min-width: 740px) {\n  .dshpp-tolerance-grid.is-triple {\n    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);\n  }\n  .dshpp-tolerance-grid.is-triple .dshpp-tolerance-pair .dshpp-switches {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .dshpp-tolerance-grid.is-triple:has(.dshpp-cg-section details[open]) {\n    display: block;\n  }\n  .dshpp-tolerance-grid.is-triple:has(.dshpp-cg-section details[open])\n    .dshpp-cg-section {\n    margin-top: 12px;\n  }\n}\n.dshpp-options > * {\n  min-width: 0;\n}\n@container purge-page (min-width: 740px) {\n  .dshpp-options.is-pair {\n    display: grid;\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 12px;\n  }\n  .dshpp-options.is-pair:has(.dshpp-cg-section details[open]) {\n    display: block;\n  }\n  .dshpp-options.is-pair .dshpp-sw {\n    min-height: 128px;\n  }\n}\n.dshpp-page .dshpp-status-body :is(button, summary):focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: 3px;\n}\n.dshpp-bar {\n  display: flex;\n  height: 5px;\n  border-radius: 99px;\n  overflow: hidden;\n  background: var(--dshpp-bg-2);\n  margin: 10px 0 12px;\n}\n.dshpp-bar i {\n  display: block;\n  height: 100%;\n}\n.dshpp-bar .is-ok {\n  background: var(--dshpp-ok);\n}\n.dshpp-bar .is-wait {\n  background: var(--dshpp-warn);\n}\n.dshpp-bar .is-bad {\n  background: var(--dshpp-bad);\n}\n.dshpp-tile.is-bad .dshpp-tile-v {\n  color: var(--dshpp-bad);\n}\n.dshpp-tiles {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 10px;\n}\n.dshpp-tile {\n  padding: 6px 10px;\n  background: var(--dshpp-bg-2);\n  border-radius: 8px;\n  min-width: 0;\n}\n.dshpp-tile-k {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n  white-space: nowrap;\n}\n.dshpp-tile-v {\n  margin-top: 2px;\n  font-size: 18px;\n  font-weight: 640;\n  font-variant-numeric: tabular-nums;\n}\n.dshpp-tile.is-ok .dshpp-tile-v {\n  color: var(--dshpp-ok);\n}\n.dshpp-tile.is-wait .dshpp-tile-v {\n  color: var(--dshpp-warn);\n}\n.dshpp-tile.is-off .dshpp-tile-v {\n  color: var(--dshpp-mute);\n}\n\n.dshpp-switches {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 12px;\n  margin-top: 12px;\n}\n.dshpp-sw {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 12px;\n  padding: 12px 14px;\n  background: var(--dshpp-bg);\n  min-width: 0;\n}\n.dshpp-sw.is-on {\n  box-shadow: inset 3px 0 0 var(--dshpp-accent);\n}\n.dshpp-sw-h {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n.dshpp-sw-t {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-weight: 600;\n  min-width: 0;\n}\n.dshpp-sw-d {\n  margin: 6px 0 8px;\n  font-size: 12.5px;\n  line-height: 1.5;\n  color: var(--dshpp-mute);\n}\n.dshpp-sw-f {\n  display: flex;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.dshpp-chip {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 99px;\n  padding: 2px 8px;\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n}\n.dshpp-chip.is-on {\n  color: var(--dshpp-accent);\n  border-color: currentColor;\n}\n.dshpp-chip-effect {\n  border-color: transparent;\n  background: var(--dshpp-bg-2);\n}\n.dshpp-track {\n  position: relative;\n  width: 42px;\n  height: 24px;\n  flex: none;\n  padding: 0;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 99px;\n  background: var(--dshpp-bg-2);\n  cursor: pointer;\n}\n.dshpp-track.is-on {\n  background: var(--dshpp-accent);\n  border-color: var(--dshpp-accent);\n}\n.dshpp-track:disabled {\n  cursor: default;\n  opacity: 0.55;\n}\n.dshpp-knob {\n  position: absolute;\n  top: 2px;\n  left: 2px;\n  width: 18px;\n  height: 18px;\n  border-radius: 99px;\n  background: #fff;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);\n  transition: transform 0.15s ease;\n}\n.dshpp-track.is-on .dshpp-knob {\n  transform: translateX(18px);\n}\n.dshpp-sw-note {\n  margin: 6px 0 0;\n  font-size: 12.5px;\n  color: var(--dshpp-ok);\n}\n.dshpp-sw-note.is-bad {\n  color: var(--dshpp-bad);\n}\n.dshpp-sw-hint {\n  margin: 6px 2px 0;\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n}\n\n.dshpp-filter {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  margin: 10px 0 8px;\n}\n.dshpp-fbtn {\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--dshpp-mute);\n  border-radius: 99px;\n  padding: 4px 10px;\n  min-height: 32px;\n  font: inherit;\n  font-size: 12.5px;\n  cursor: pointer;\n}\n.dshpp-fbtn:hover {\n  background: var(--dshpp-bg-2);\n}\n.dshpp-fbtn.is-cur {\n  color: var(--dshpp-accent);\n  border-color: currentColor;\n  background: color-mix(in srgb, var(--dshpp-accent) 10%, transparent);\n}\n.dshpp-fbtn-n {\n  margin-left: 5px;\n  opacity: 0.7;\n  font-variant-numeric: tabular-nums;\n}\n.dshpp-filter-hint {\n  margin-left: auto;\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n}\n\n.dshpp-caret {\n  width: 12px;\n  flex: none;\n  color: var(--dshpp-mute);\n  font-size: 10px;\n}\n.dshpp-group-chips {\n  margin-left: auto;\n  display: flex;\n  gap: 4px;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n}\n.dshpp-group-notes {\n  margin: 0;\n  padding: 0 12px 8px 30px;\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n}\n.dshpp-row-note {\n  display: block;\n  margin-top: 1px;\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n\n.dshpp-flow {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 12px;\n  padding: 13px 15px;\n  margin-top: 12px;\n  background: var(--dshpp-bg);\n}\n.dshpp-flow h4 {\n  margin: 0 0 10px;\n  font-size: 13px;\n  font-weight: 600;\n}\n.dshpp-steps {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 12px;\n}\n.dshpp-step {\n  display: flex;\n  gap: 9px;\n  min-width: 0;\n}\n.dshpp-step-no {\n  width: 20px;\n  height: 20px;\n  flex: none;\n  border: 1px solid var(--dshpp-line);\n  border-radius: 99px;\n  display: grid;\n  place-items: center;\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n.dshpp-step b {\n  display: block;\n  font-size: 12.5px;\n  font-weight: 600;\n}\n.dshpp-step span {\n  font-size: 11.5px;\n  color: var(--dshpp-mute);\n}\n.dshpp-flow-foot {\n  margin: 10px 0 0;\n  font-size: 11px;\n  color: var(--dshpp-mute);\n}\n\n/* \u7A84\u5C4F\uFF1A\u4E24\u5217 \u2192 \u5355\u5217\uFF0C\u56DB\u683C \u2192 2\xD72\uFF0C\u5F00\u5173\u52A0\u5927\u89E6\u6478\u76EE\u6807 */\n@container purge-page (max-width: 640px) {\n  .dshpp-page .dshpp-status-ops :is(button, .dshpp-scan),\n  .dshpp-page .dshpp-copy button {\n    min-height: 40px;\n  }\n  .dshpp-status-ops {\n    width: 100%;\n  }\n  .dshpp-tiles {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  .dshpp-switches {\n    grid-template-columns: 1fr;\n  }\n  .dshpp-steps {\n    grid-template-columns: 1fr;\n  }\n  .dshpp-filter-hint {\n    display: none;\n  }\n  .dshpp-track {\n    width: 46px;\n    height: 26px;\n  }\n  .dshpp-knob {\n    width: 20px;\n    height: 20px;\n  }\n  .dshpp-track.is-on .dshpp-knob {\n    transform: translateX(20px);\n  }\n  .dshpp-group-notes {\n    padding-left: 12px;\n  }\n  /* \u7A84\u5C4F\uFF1A\u7EC4\u5934\u5141\u8BB8\u6362\u884C\uFF0C\u72B6\u6001\u80F6\u56CA\u72EC\u5360\u4E00\u884C\uFF0C\u5426\u5219\u53EA\u4F1A\u9732\u51FA\u7B2C\u4E00\u4E2A */\n  .dshpp-group-h {\n    flex-wrap: wrap;\n    row-gap: 4px;\n  }\n  .dshpp-group-chips {\n    flex: 1 0 100%;\n    margin-left: 0;\n    justify-content: flex-start;\n  }\n  .dshpp-group-h {\n    justify-content: flex-start;\n    column-gap: 8px;\n  }\n  .dshpp-group-h .dshpp-count {\n    margin-left: auto;\n  }\n  /* \u4E09\u5217\u8868\u683C\u5728 360px \u4F1A\u9876\u7834\u5BB9\u5668\uFF1A\u56FA\u5B9A\u5217\u5BBD + \u5141\u8BB8\u72B6\u6001\u8BCD\u6362\u884C */\n  .dshpp-page .dshpp-table {\n    width: 100%;\n    table-layout: fixed;\n  }\n  .dshpp-page .dshpp-table :is(th, td):first-child {\n    width: 44px;\n  }\n  .dshpp-page .dshpp-table :is(th, td):last-child {\n    width: 88px;\n  }\n  .dshpp-page .dshpp-table .dshpp-pill {\n    white-space: normal;\n    text-align: center;\n  }\n  .dshpp-sw-d,\n  .dshpp-sw-hint,\n  .dshpp-group-notes {\n    overflow-wrap: anywhere;\n  }\n}\n\n@container purge-page (max-width: 400px) {\n  .dshpp-tile-k {\n    white-space: normal;\n  }\n  .dshpp-fbtn {\n    padding: 4px 8px;\n    font-size: 12px;\n  }\n  .dshpp-sw {\n    padding: 11px 12px;\n  }\n}\n\n/* \u8865\u4E01\u660E\u7EC6 */\n.dshpp-patch-details {\n  display: block;\n}\n.dshpp-fold-t {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  margin: 0;\n  font-size: 13px;\n  font-weight: 600;\n}\n.dshpp-fold-n {\n  color: var(--dshpp-mute);\n  font-weight: 500;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n\n/* \u2500\u2500 \u89C6\u89C9\u5BF9\u9F50\u6837\u7A3F\uFF081.7.18\uFF09\uFF1A\u6570\u5B57\u3001\u95F4\u8DDD\u3001\u5706\u89D2\u3001\u989C\u8272\u7EDF\u4E00\u5230\u540C\u4E00\u5957\u523B\u5EA6 \u2500\u2500\u2500\u2500\u2500\u2500\n   DSH \u81EA\u8EAB\u7684 brand \u8272\u662F\u5355\u8272\u9ED1\u767D\uFF0C\u6837\u7A3F\u7528\u7684\u662F\u54C1\u724C\u84DD/\u7EFF\uFF1B\u8FD9\u91CC\u53EA\u5728\u672C\u9875\u8303\u56F4\u5185\n   \u8986\u76D6\uFF0C\u907F\u514D\u5F71\u54CD\u9762\u677F\u5176\u5B83\u533A\u5757\u3002 */\n.dshpp-page {\n  --pg-accent: #2563eb;\n  --pg-ok: #15803d;\n  --pg-warn: #b45309;\n}\n\n/* \u6807\u9898\u884C\uFF1A\u9875\u9762\u540D + \u64CD\u4F5C\u7EC4 + \u626B\u63CF\u65F6\u95F4 */\n.dshpp-status-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 14px;\n  flex-wrap: wrap;\n  margin: 2px 0 16px;\n}\n.dshpp-status-title {\n  margin: 0;\n  font-size: 19px;\n  font-weight: 650;\n  letter-spacing: -0.2px;\n}\n.dshpp-status-ops {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.dshpp-status-note {\n  margin: -8px 0 12px;\n  font-size: 12.5px;\n  color: var(--dshpp-mute);\n}\n\n/* \u4E3B\u6309\u94AE\u6CBF\u7528\u4E0A\u9762\u7684\u5B9E\u5FC3\u914D\u8272\uFF0C\u5BBF\u4E3B\u9875\u9762\u80CC\u666F\u53EF\u80FD\u900F\u660E\u3002 */\n.dshpp-page .dshpp-btn {\n  font-size: 13px;\n  padding: 7px 13px;\n  border-radius: 9px;\n  line-height: 1.2;\n}\n\n.dshpp-tile-k {\n  font-size: 11.5px;\n}\n.dshpp-tile-v {\n  font-size: 19px;\n  font-weight: 640;\n}\n\n/* \u5F00\u5173\uFF1A\u54C1\u724C\u84DD\u800C\u4E0D\u662F\u5355\u8272\u9ED1 */\n.dshpp-sw {\n  padding: 15px 17px;\n  border-radius: 12px;\n}\n.dshpp-sw-t {\n  font-size: 14px;\n}\n.dshpp-sw-d {\n  font-size: 12.5px;\n}\n.dshpp-chip {\n  font-size: 11.5px;\n  padding: 2px 8px;\n}\n.dshpp-track.is-on {\n  background: var(--pg-accent);\n  border-color: var(--pg-accent);\n}\n\n/* \u8FC7\u6EE4\u6761\uFF1A\u9009\u4E2D\u6001\u7528\u6837\u7A3F\u7684\u84DD\u8272\u63CF\u8FB9 + \u6D45\u5E95 */\n.dshpp-fbtn {\n  font-size: 12.5px;\n}\n.dshpp-fbtn.is-cur {\n  color: var(--pg-accent);\n  border-color: var(--pg-accent);\n  background: color-mix(in srgb, var(--pg-accent) 10%, transparent);\n}\n\n/* \u660E\u7EC6\u8868\uFF1A13px \u6B63\u6587\u300111.5px \u72B6\u6001\u80F6\u56CA */\n.dshpp-page .dshpp-table {\n  font-size: 13px;\n}\n.dshpp-page .dshpp-table th {\n  font-size: 11.5px;\n  letter-spacing: 0.03em;\n  padding: 7px 15px;\n}\n.dshpp-page .dshpp-table td {\n  padding: 7px 15px;\n}\n.dshpp-page .dshpp-pill {\n  font-size: 11.5px;\n  padding: 2px 8px;\n}\n.dshpp-caret {\n  font-size: 10px;\n}\n.dshpp-group-notes {\n  font-size: 11.5px;\n}\n\n/* \u5199\u5165\u6D41\u7A0B */\n.dshpp-flow {\n  padding: 16px 18px;\n  border-radius: 12px;\n}\n.dshpp-flow h4 {\n  font-size: 13.5px;\n}\n.dshpp-step b {\n  font-size: 13px;\n}\n.dshpp-step span {\n  font-size: 12.5px;\n}\n\n/* \u660E\u7EC6\u8868\u7B2C\u4E8C\u884C\uFF1A\u82F1\u6587\u6807\u8BC6\u7B26\uFF08\u5BF9\u9F50\u6837\u7A3F\u7684\u4E24\u884C\u7ED3\u6784\uFF09 */\n.dshpp-row-en {\n  display: block;\n  margin-top: 1px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n  font-size: 11px;\n  color: var(--dshpp-mute);\n  letter-spacing: 0.01em;\n}\n\n.dshpp-scope-head,\n.dshpp-scope-toolbar,\n.dshpp-scope-actions {\n  display: flex;\n  gap: 10px;\n  flex-wrap: wrap;\n  align-items: center;\n}\n.dshpp-scope-head {\n  justify-content: space-between;\n}\n.dshpp-scope-body {\n  min-width: 0;\n}\n.dshpp-scope-muted {\n  color: var(--dshpp-mute);\n  font-size: 13px;\n}\n/* Keep the next checkbox under the same finger, including when counts wrap. */\n.dshpp-scope-feedback,\n.dshpp-scope-counts {\n  display: grid;\n  font-variant-numeric: tabular-nums;\n}\n.dshpp-scope-feedback {\n  margin: 4px 0;\n}\n.dshpp-scope-ok {\n  color: var(--dshpp-ok);\n}\n.dshpp-scope-feedback::before,\n.dshpp-scope-counts::before {\n  content: attr(data-size);\n  visibility: hidden;\n}\n.dshpp-scope-feedback::before,\n.dshpp-scope-feedback > span,\n.dshpp-scope-counts::before,\n.dshpp-scope-counts > span {\n  grid-area: 1 / 1;\n}\n.dshpp-scope-info {\n  border-radius: 12px;\n  padding: 14px 16px;\n  border: 1px solid color-mix(in srgb, var(--dshpp-accent) 22%, transparent);\n  background: color-mix(in srgb, var(--dshpp-accent) 5%, transparent);\n  margin: 12px 0;\n}\n.dshpp-scope-info p {\n  margin: 4px 0;\n  font-size: 13px;\n  line-height: 1.65;\n}\n.dshpp-scope-info button {\n  margin-top: 6px;\n}\n.dshpp-scope-modes {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 3px;\n  background: var(--dshpp-bg-2);\n  padding: 4px;\n  border-radius: 12px;\n  border: 1px solid var(--dshpp-line);\n}\n.dshpp-scope-modes button {\n  border: 0;\n  border-radius: 8px;\n  background: none;\n  color: var(--dshpp-mute);\n  font: inherit;\n  padding: 8px 2px;\n  cursor: pointer;\n}\n.dshpp-scope-modes button:hover,\n.dshpp-scope-row:hover {\n  background: var(--dshpp-bg-2);\n}\n.dshpp-scope-modes button[aria-pressed="true"] {\n  font-weight: 600;\n  color: var(--dshpp-accent);\n  background: color-mix(in srgb, var(--dshpp-accent) 10%, transparent);\n}\n.dshpp-scope-toolbar {\n  margin: 22px 0 10px;\n}\n.dshpp-scope-toolbar input {\n  margin-left: auto;\n  color: inherit;\n  font: inherit;\n  padding: 7px 12px;\n  border-radius: 9px;\n  border: 1px solid var(--dshpp-line);\n  background: transparent;\n  min-width: 0;\n}\n.dshpp-scope-list {\n  border: 1px solid var(--dshpp-line);\n  border-radius: 12px;\n  overflow: hidden;\n}\n.dshpp-scope-row {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 13px 16px;\n  overflow-wrap: anywhere;\n}\nlabel.dshpp-scope-row {\n  cursor: pointer;\n}\n.dshpp-scope-row + .dshpp-scope-row {\n  border-top: 1px solid var(--dshpp-line);\n}\n.dshpp-scope-row input {\n  flex: none;\n  width: 17px;\n  height: 17px;\n  margin: 0;\n  accent-color: var(--dshpp-accent);\n}\n.dshpp-scope-row code {\n  display: block;\n  font-size: 12px;\n  color: var(--dshpp-mute);\n  margin-top: 2px;\n}\n.dshpp-scope-row .dshpp-chip {\n  margin-left: auto;\n  flex-shrink: 0;\n}\n.dshpp-scope-row.is-checked {\n  background: color-mix(in srgb, var(--dshpp-accent) 5%, transparent);\n}\n.dshpp-presets :focus-visible {\n  outline: 2px solid var(--dshpp-accent);\n  outline-offset: 1px;\n}\n@container purge-page (max-width: 520px) {\n  .dshpp-scope-toolbar input {\n    width: 100%;\n  }\n  .dshpp-scope-row {\n    padding: 12px;\n  }\n  .dshpp-scope-head {\n    gap: 14px;\n  }\n  .dshpp-scope-modes button {\n    font-size: 13px;\n  }\n}\n\n.dshpp-scope-dialog {\n  width: min(420px, calc(100vw - 32px));\n  max-height: calc(100dvh - 48px);\n  overflow: auto;\n  border-radius: 18px;\n  border: 1px solid var(--dshpp-line);\n  background: var(--dsw-alias-bg-layer-1, Canvas);\n  color: var(--dsw-alias-label-primary, CanvasText);\n  box-shadow: 0 16px 68px #0003;\n  padding: 24px;\n  margin: auto;\n  text-align: left;\n  font: inherit;\n}\n.dshpp-scope-dialog::backdrop {\n  background: rgb(0 0 0 / 36%);\n}\n.dshpp-scope-dialog h3 {\n  font-size: 18px;\n  margin: 0 0 12px;\n}\n.dshpp-scope-dialog p {\n  font-size: 14px;\n  line-height: 1.65;\n  margin: 8px 0;\n}\n.dshpp-scope-dialog .dshpp-scope-actions {\n  justify-content: flex-end;\n  margin-top: 20px;\n}\n';

// src/styles/index.js
var PURGE_CSS = base_default + "\n" + compaction_guard_default;

// src/shared/category-counts.js
var validCount = (n) => Number.isSafeInteger(n) && n >= 0 ? n : null;
function categoryCounts(files) {
  const fileCount = validCount(files.total);
  const rows = Array.isArray(files.byCategory) ? files.byCategory : [];
  const counts = /* @__PURE__ */ new Map();
  let conflict = false;
  for (const row of rows) {
    if (!row?.code) continue;
    const n = validCount(row.n);
    if (fileCount != null && n != null && n > fileCount || counts.has(row.code) && counts.get(row.code) !== n) {
      conflict = true;
      counts.set(row.code, null);
    } else {
      counts.set(row.code, n);
    }
  }
  const localCount = ({ code }) => counts.has(code) ? counts.get(code) : fileCount === 0 ? 0 : null;
  const catShown = (category) => {
    const local = localCount(category);
    const stored = validCount(category.n);
    if (local == null || stored == null) return stored ? "\u5E93 " + stored : "\u2014";
    return String(stored + local);
  };
  return { fileCount, localCount, catShown, conflict };
}

// src/vendor/drill.js
var import_react2 = __toESM(require("react"), 1);

// ../../lib/platform-display.js
function platformDisplay(nodePlatform, configuredMode) {
  if (configuredMode === "windows" || configuredMode === "linux") return configuredMode;
  if (nodePlatform === "win32") return "windows";
  if (nodePlatform === "darwin") return "macos";
  return nodePlatform || "unknown";
}
function platformLabel(platform) {
  switch (platform) {
    case "macos":
      return "macOS";
    case "windows":
      return "Windows";
    case "linux":
      return "Linux";
    case "unknown":
      return "\u672A\u77E5\u5E73\u53F0";
    default:
      return platform;
  }
}

// src/vendor/drill.js
var __dshPurgeDrill = (() => {
  var module2 = { exports: {} };
  var exports = module2.exports;
  var module2 = { exports: {} };
  var exports = module2.exports;
  Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
  const h2 = import_react2.default.createElement;
  const CSS = `
.rt-dock{position:fixed;top:12px;right:12px;z-index:20;display:flex;flex-direction:column;box-sizing:border-box;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1,#1c1c1c) 52%,transparent);
  backdrop-filter:blur(20px) saturate(1.3);-webkit-backdrop-filter:blur(20px) saturate(1.3);
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1,#444) 70%,transparent);
  border-radius:12px;
  box-shadow:0 18px 48px color-mix(in srgb,#000 28%,transparent);pointer-events:auto;color:var(--dsw-alias-label-primary);
  font-size:13px;line-height:1.5}
.rt-dock.rt-embedded{position:relative;inset:auto;width:100%;height:100%;max-width:none;border:0;border-radius:0;box-shadow:none;background:transparent!important;backdrop-filter:none;-webkit-backdrop-filter:none}
.rt-grip,.rt-resize-r,.rt-resize-b,.rt-resize-c{position:absolute;z-index:3;touch-action:none}
.rt-grip{left:-3px;top:0;bottom:0;width:8px;cursor:ew-resize;background:transparent}
.rt-resize-r{right:-3px;top:0;bottom:14px;width:8px;cursor:ew-resize}
.rt-resize-b{left:8px;right:14px;bottom:-3px;height:8px;cursor:ns-resize}
.rt-resize-c{right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize}
.rt-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rt-title{font-weight:600;font-size:14px;display:flex;align-items:center;gap:6px;white-space:nowrap}
.rt-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-brand-primary)}
.rt-spacer{flex:1}
.rt-btn{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:inherit;
  border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer;font-family:inherit;white-space:nowrap}
.rt-btn:hover{border-color:var(--dsw-alias-border-l2)}
/* brand-primary \u5728\u6DF1\u8272\u4E3B\u9898\u4E0B\u662F\u8FD1\u767D\u8272\uFF08#f9fafb\uFF09\uFF0C\u5F53\u5E95\u8272\u914D #fff \u4F1A\u767D\u5E95\u767D\u5B57\u3002
   \u4F7F\u7528\u5BBF\u4E3B\u7684\u53CD\u8272\u6807\u7B7E\u3002\u58C1\u7EB8\u53EF\u5C06 bg-base \u8BBE\u4E3A\u900F\u660E\uFF0C\u4E0D\u80FD\u4F5C\u6587\u5B57\u8272\u3002 */
.rt-btn-primary{background:var(--dsw-alias-label-primary,#111);border-color:var(--dsw-alias-label-primary,#111);color:var(--dsw-alias-label-primary-inverted,var(--dsw-alias-bg-layer-1,#fff))}
.rt-btn-primary:hover{opacity:.9}
.rt-btn:disabled{opacity:.5;cursor:default}
.rt-tabs{display:flex;flex-wrap:wrap;gap:2px;padding:6px 12px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rt-tab{padding:8px 10px 7px;border-radius:0;cursor:pointer;font-size:12.5px;color:var(--dsw-alias-label-secondary);
  display:inline-flex;align-items:center;gap:5px;border-bottom:2px solid transparent;margin-bottom:-1px;background:transparent}
.rt-tab:hover{color:var(--dsw-alias-label-primary)}
.rt-tab.on{color:var(--dsw-alias-label-primary);background:transparent;font-weight:600;border-bottom-color:var(--dsw-alias-brand-primary,#6dbf8c)}
/* \u672A\u8BFB\u7EA2\u70B9\uFF1A\u8BE5\u9875\u7B7E\u6709\u65B0\u5185\u5BB9\uFF08\u65B0\u8D44\u4EA7/\u65B0\u6F0F\u6D1E/\u65B0\u5F97\u5206/\u65B0\u6B65\u9AA4\u2026\uFF09\uFF0C\u70B9\u5F00\u770B\u8FC7\u5C31\u6D88\u5931 */
.rt-tab-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;flex:none;
  box-shadow:0 0 0 2px color-mix(in srgb, #ef4444 22%, transparent)}
.rt-body{flex:1;min-height:0;display:flex;flex-direction:column}
.rt-split{flex:1;min-height:0;display:flex}
.rt-side{width:200px;flex:none;border-right:1px solid var(--dsw-alias-border-l1);overflow:auto;padding:8px}
.rt-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.rt-seg{padding:7px 8px;border-radius:6px;cursor:pointer;margin-bottom:4px;border:1px solid transparent}
.rt-seg:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-seg.on{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-brand-primary)}
.rt-seg-cidr{font-family:ui-monospace,Menlo,monospace;font-size:12.5px}
.rt-seg-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.rt-toolbar{display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap;align-items:center}
.rt-input{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:inherit;
  border-radius:6px;padding:4px 8px;font-size:12px;font-family:inherit;outline:none;min-width:0}
.rt-input:focus{border-color:var(--dsw-alias-brand-primary)}
.rt-input option,.rt-eng-select option{background:var(--dsw-alias-bg-layer-1,#1c1c1c);color:var(--dsw-alias-label-primary,#f2f2f2)}
.rt-eng-select{color:var(--dsw-alias-label-primary,#f2f2f2);background:var(--dsw-alias-bg-layer-2,#2a2a2a)}
.rt-table{flex:1;overflow:auto}
.rt-row{display:grid;grid-template-columns:150px 74px 104px 1.15fr 1fr;gap:8px;padding:6px 10px;
  border-bottom:1px solid var(--dsw-alias-border-l1);align-items:center;cursor:pointer;font-size:12.5px}
.rt-row:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-row.head{cursor:default;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;position:sticky;top:0;
  background:var(--dsw-alias-bg-layer-1);z-index:1}
.rt-row.head:hover{background:var(--dsw-alias-bg-layer-1)}
.rt-mono{font-family:ui-monospace,Menlo,monospace}
.rt-tag{display:inline-block;padding:0 5px;border-radius:4px;font-size:11px;margin-right:4px;
  border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-tag-passive{color:#8b5cf6;border-color:#8b5cf655;background:#8b5cf61a}
.rt-tag-active{color:#f59e0b;border-color:#f59e0b55;background:#f59e0b1a}
.rt-tag-live{color:#10b981;border-color:#10b98155;background:#10b9811a}
.rt-tag-warn{color:#ef4444;border-color:#ef444455;background:#ef44441a}
/* \u7EAA\u5F8B\u63D0\u793A\u6761\uFF1A\u4E0D\u6EE1\u8DB3\u4EA4\u4ED8\u8981\u6C42\uFF08\u975E\u51B0\u874E/\u54E5\u65AF\u62C9\u9A6C\u3001\u6CA1\u6709 suo5 \u96A7\u9053\uFF09\u65F6\u9876\u5728\u533A\u5757\u6700\u4E0A\u65B9 */
.rt-hint{border-radius:6px;padding:7px 9px;margin-bottom:8px;font-size:11.5px;line-height:1.6;
  border:1px dashed #ef444488;background:#ef44440f;color:var(--dsw-alias-label-primary)}
.rt-hint b{color:#ef4444}
.rt-tag-dead{color:var(--dsw-alias-label-secondary)}
.rt-expand{grid-column:1/-1;padding:8px 4px 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rt-kv{display:flex;gap:8px;margin-bottom:3px;align-items:baseline}
.rt-kv b{color:var(--dsw-alias-label-primary);font-weight:600;min-width:64px;flex:none}
/* \u56FE\u8C31\u89C6\u56FE\u5DF2\u79FB\u9664\uFF08\u89C1 AssetsTab\uFF1A\u8D44\u4EA7\u5173\u7CFB\u7531\u300C\u57DF\u540D\u7EF4\u5EA6\u300D\u4E0E redteam_attack_path \u5DE5\u5177\u627F\u62C5\uFF09 */
.rt-pane{flex:1;min-height:0;overflow:auto;padding:12px}
.rt-card{border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1,#444) 75%,transparent);border-radius:8px;padding:10px;margin-bottom:10px;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#2a2a2a) 48%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.rt-card h4{margin:0 0 6px;font-size:13px}
.rt-env-head,.rt-env-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rt-env-head{justify-content:space-between}
.rt-env-head h4{margin:0}
.rt-env-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:6px 18px;margin:10px 0}
.rt-env-line{min-width:0;justify-content:space-between;border-bottom:1px solid var(--dsw-alias-border-l1);padding:5px 0}
.rt-env-line .rt-tag{white-space:normal;overflow-wrap:anywhere;margin:0}
.rt-env-note{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);margin:6px 0 0}
.rt-textarea{width:100%;min-height:260px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);
  color:inherit;border-radius:6px;padding:8px;font-size:12.5px;font-family:ui-monospace,Menlo,monospace;
  line-height:1.6;resize:vertical;outline:none;box-sizing:border-box}
.rt-textarea:focus{border-color:var(--dsw-alias-brand-primary)}
.rt-list{width:210px;flex:none;border-right:1px solid var(--dsw-alias-border-l1);overflow:auto;padding:8px}
.rt-item{padding:7px 8px;border-radius:6px;cursor:pointer;margin-bottom:4px;border:1px solid transparent}
.rt-item:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-item.on{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-brand-primary)}
.rt-item-name{font-weight:600;font-size:12.5px}
.rt-item-desc{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rt-empty{padding:24px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12.5px}
.rt-err{color:var(--dsw-alias-state-error-primary);font-size:12px;padding:6px 10px}
.rt-foot{padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;
  color:var(--dsw-alias-label-secondary);display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.rt-icon-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;border:1px solid var(--dsw-alias-border-l1);
  background:transparent;color:inherit;border-radius:6px;padding:6px 8px;cursor:pointer;font-family:inherit;font-size:12.5px}
.rt-icon-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-icon-btn.on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.rt-hbtn{border:1px solid var(--dsw-alias-border-l1);background:transparent;color:inherit;border-radius:6px;
  padding:2px 8px;font-size:12px;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:5px}
.rt-hbtn:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-hbtn.on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.rt-test{display:inline-block;padding:0 5px;border-radius:4px;font-size:11px;white-space:nowrap;
  border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.rt-test-testing{color:#f59e0b;border-color:#f59e0b55;background:#f59e0b1a}
.rt-test-tested{color:#10b981;border-color:#10b98155;background:#10b9811a}
.rt-test-blocked{color:#fff;background:#ef4444;border-color:#ef4444}
.rt-test-abandoned{color:#94a3b8;border-color:#94a3b855;background:#94a3b81a}
.rt-test-no_surface{color:#6366f1;border-color:#6366f155;background:#6366f11a}
.rt-scope-testing{color:#5b21b6;background:#ddd6fe}
.rt-pri{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;font-weight:600;white-space:nowrap}
.rt-pri-high{color:#fff;background:#ef4444}
.rt-pri-medium{color:#fff;background:#f59e0b}
.rt-pri-low{color:#fff;background:#94a3b8}
.rt-score-row{display:grid;grid-template-columns:16px 62px minmax(0,1fr) 116px 66px;gap:8px;padding:7px 10px;
  border-bottom:1px solid var(--dsw-alias-border-l1);align-items:center;font-size:12.5px;cursor:pointer}
.rt-score-row:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-score-row.head{cursor:default;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;
  position:sticky;top:0;background:var(--dsw-alias-bg-layer-1);z-index:1}
.rt-score-detail{grid-column:1/-1;padding:8px 4px 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
/* \u5F97\u5206\u76EE\u6807\u6309\u5408\u5E76\u7248\u7684 8 \u4E2A\u7C7B\u522B\u5206\u7EC4\uFF1A\u7C7B\u522B\u5934 + \u7EC4\u5185\u6309\u5206\u503C\u5347\u5E8F */
.rt-score-group{display:flex;align-items:center;gap:8px;padding:7px 10px 5px;margin-top:2px;
  font-size:12px;font-weight:600;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.rt-score-group:first-child{border-top:none}
.rt-score-group .rt-sg-sub{font-weight:400;font-size:11px;color:var(--dsw-alias-label-secondary)}
/* \u2500\u2500 \u4F1A\u8BDD\u4E0E\u5165\u53E3\uFF1A\u6BCF\u5F20\u5361\u7247\u5206\u300C\u6807\u9898\u884C / \u5173\u952E\u4E8B\u5B9E / \u53EF\u7528\u547D\u4EE4 / \u5907\u6CE8\u300D\u56DB\u6BB5\uFF0C\u907F\u514D\u4E00\u884C\u7CCA\u5728\u4E00\u8D77 \u2500\u2500 */
.rt-sess-facts{display:flex;flex-direction:column;gap:2px;margin-top:5px}
.rt-sess-fact{display:flex;gap:6px;font-size:11.5px;line-height:1.5}
.rt-sess-fact>b{flex:none;min-width:62px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.rt-sess-fact>span{min-width:0;overflow-wrap:anywhere}
.rt-sess-cmd{margin-top:6px}
.rt-sess-cmd>b{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:3px;font-weight:600}
.rt-sess-fold{margin-top:6px;font-size:11.5px}
.rt-sess-fold>summary{cursor:pointer;color:var(--dsw-alias-label-secondary);user-select:none}
.rt-sess-fold>summary:hover{color:var(--dsw-alias-label-primary)}
.rt-score-row .rt-scope{font-size:10.5px;color:var(--dsw-alias-label-secondary)}
.rt-score-form{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px}
.rt-score-form input,.rt-score-form select{width:100%;box-sizing:border-box}
.rt-vrow{display:grid;grid-template-columns:62px minmax(0,1fr) 132px 108px 74px 52px;gap:8px;padding:6px 10px;
  border-bottom:1px solid var(--dsw-alias-border-l1);align-items:center;font-size:12.5px;cursor:pointer}
.rt-vrow:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-vrow.head{cursor:default;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;
  position:sticky;top:0;background:var(--dsw-alias-bg-layer-1);z-index:1}
.rt-vdetail{grid-column:1/-1;padding:8px 4px 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rt-vdetail .rt-kv{margin-bottom:4px}
.rt-actions{display:flex;gap:6px;margin-top:6px}
.rt-section{padding:8px 10px 2px;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.rt-link{color:var(--dsw-alias-brand-primary);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-link:hover{text-decoration:underline}
.rt-full{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;
  background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;
  border-top:3px solid var(--dsw-alias-brand-primary)}
.rt-full .rt-head{padding:12px 18px}
.rt-full .rt-tabs{padding:10px 18px 0;gap:6px;flex-wrap:wrap}
.rt-full .rt-side{width:260px}
.rt-full .rt-list{width:280px}
.rt-full .rt-row{grid-template-columns:190px 90px 130px 1.4fr 1.2fr}
.rt-full .rt-vrow{grid-template-columns:80px minmax(0,1.6fr) 200px 150px 90px 64px}
.rt-full .rt-pane{padding:18px}
.rt-full .rt-textarea{min-height:60vh}
.rt-full .rt-foot{padding:10px 18px;font-size:12px}
.rt-full .rt-body{max-width:1400px;width:100%;margin:0 auto;flex:1;min-height:0;display:flex;flex-direction:column}
.rt-chain{flex:1;overflow:auto;padding:10px 12px}
.rt-step{display:flex;gap:10px;padding:8px 6px;border-left:2px solid var(--dsw-alias-border-l1);margin-left:6px}
.rt-step:last-child{border-left-color:transparent}
.rt-step-dot{width:22px;height:22px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:11px;font-weight:700;color:#fff;background:#64748b;margin-left:-13px}
.rt-step-body{min-width:0}
.rt-step-title{font-weight:600;font-size:13px}
.rt-step-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:2px;word-break:break-word}
.rt-stage-recon{background:#6366f1}
.rt-stage-vuln{background:#f59e0b}
.rt-stage-exploit{background:#ef4444}
.rt-stage-access{background:#10b981}
.rt-stage-pivot{background:#8b5cf6}
.rt-stage-data{background:#0ea5e9}
.rt-stage-other{background:#64748b}
.rt-step-head{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.rt-step-time{font-size:11px;color:var(--dsw-alias-label-secondary);margin-left:auto;white-space:nowrap}
.rt-step-detail{font-size:12px;margin-top:5px;white-space:pre-wrap;word-break:break-word;
  border-left:2px solid var(--dsw-alias-border-l1);padding:2px 0 2px 9px;line-height:1.6}
.rt-chip{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;padding:1px 7px;border-radius:5px;
  border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);margin:4px 5px 0 0;max-width:100%}
.rt-chip>i{font-style:normal;color:var(--dsw-alias-label-secondary);font-size:10.5px}
.rt-chip>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:420px}
.rt-stage-tag{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;color:#fff;font-weight:600}
.rt-st-recon{background:#6366f1}.rt-st-vuln{background:#f59e0b}.rt-st-exploit{background:#ef4444}
.rt-st-access{background:#10b981}.rt-st-pivot{background:#8b5cf6}.rt-st-data{background:#0ea5e9}.rt-st-other{background:#64748b}
.rt-sev{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;font-weight:600;border:1px solid transparent}
.rt-sev-critical{color:#fff;background:#b91c1c}.rt-sev-high{color:#fff;background:#ef4444}
.rt-sev-medium{color:#7c2d12;background:#fdba74}.rt-sev-low{color:#1e3a8a;background:#bfdbfe}
.rt-sev-info{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}
.rt-dot-on{display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 3px #10b98133}
.rt-dot-off{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 3px #ef444433}
.rt-dot-unk{display:inline-block;width:7px;height:7px;border-radius:50%;background:#94a3b8;box-shadow:0 0 0 3px #94a3b833}
.rt-sess-grid{display:grid;grid-template-columns:1fr;gap:8px;padding:10px 12px}
.rt-sess{border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:9px 10px;background:var(--dsw-alias-bg-layer-2)}
.rt-sess-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rt-sess-title{font-weight:600;font-size:12.5px;font-family:ui-monospace,Menlo,monospace;word-break:break-all}
.rt-sess-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:3px;word-break:break-word}
.rt-code{font-family:ui-monospace,Menlo,monospace;font-size:11px;background:var(--dsw-alias-bg-base);
  border:1px solid var(--dsw-alias-border-l1);border-radius:4px;padding:1px 5px;cursor:pointer;word-break:break-all}
.rt-code:hover{border-color:var(--dsw-alias-brand-primary)}
.rt-evi{border:1px solid var(--dsw-alias-border-l1);border-radius:8px;overflow:hidden;margin-top:8px}
.rt-evi-head{display:flex;align-items:center;gap:8px;padding:5px 9px;background:var(--dsw-alias-bg-layer-2);
  font-size:11.5px;font-weight:600;border-bottom:1px solid var(--dsw-alias-border-l1)}
.rt-evi-body{margin:0;padding:9px 11px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.6;
  white-space:pre-wrap;word-break:break-word;max-height:340px;overflow:auto;background:var(--dsw-alias-bg-base)}
.rt-evi-body.req{max-height:220px}
.rt-hl-req{color:#10b981;font-weight:600}
.rt-hl-res{color:#0ea5e9;font-weight:600}
.rt-gain{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:12px;
  color:#065f46;background:#a7f3d0;border:1px solid #10b98155}
.rt-total{font-size:20px;font-weight:700;font-family:ui-monospace,Menlo,monospace}
.rt-sidehead{padding:7px 8px 2px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);
  display:flex;align-items:center;gap:5px}
.rt-sidehead-btn{cursor:pointer;outline:none;padding:6px 6px 5px;border-radius:5px;user-select:none}
.rt-sidehead-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1)}
.rt-sidehead-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-scope{display:inline-block;padding:0 4px;border-radius:3px;font-size:10px;font-weight:700;line-height:15px;flex:none}
.rt-scope-internal{color:#0e7490;background:#a5f3fc}
.rt-scope-external{color:#9a3412;background:#fed7aa}
.rt-hits{display:flex;flex-direction:column;gap:6px;margin-top:7px}
.rt-hit{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #10b981;border-radius:6px;
  padding:7px 9px;background:var(--dsw-alias-bg-layer-2)}
.rt-hit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rt-hit-idx{width:16px;height:16px;border-radius:50%;background:#10b981;color:#fff;font-size:10.5px;font-weight:700;
  display:inline-flex;align-items:center;justify-content:center;flex:none}
.rt-hit-target{font-family:ui-monospace,Menlo,monospace;font-weight:600;font-size:12px;word-break:break-all}
.rt-hit-time{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-hit-evi{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word;
  background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:5px;padding:6px 8px;margin-top:5px}
.rt-hit-note{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:4px}
.rt-cred{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #f59e0b;border-radius:6px;
  padding:8px 10px;background:var(--dsw-alias-bg-layer-2);margin-bottom:7px}
.rt-cred-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rt-cred-host{font-family:ui-monospace,Menlo,monospace;font-weight:600;font-size:12.5px;word-break:break-all}
.rt-secret{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;line-height:1.6;background:#fef3c7;color:#78350f;
  border:1px solid #f59e0b66;border-radius:5px;padding:6px 9px;margin-top:6px;white-space:pre-wrap;word-break:break-all;
  user-select:all;cursor:text}
.rt-secret-none{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;color:var(--dsw-alias-state-error-primary);
  border:1px dashed var(--dsw-alias-state-error-primary);border-radius:5px;padding:5px 9px;margin-top:6px}
.rt-cred-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:5px;word-break:break-word}
.rt-stage-score{background:#10b981}
.rt-counted{font-family:ui-monospace,Menlo,monospace;font-size:12px;font-weight:700;color:#065f46;background:#a7f3d0;border:1px solid #10b98155;border-radius:9px;padding:0 7px}
.rt-scorepts{font-size:11.5px;font-weight:700;color:#065f46;background:#a7f3d0;border:1px solid #10b98155;
  border-radius:10px;padding:0 7px;white-space:nowrap}
.rt-livebar{display:flex;align-items:center;gap:7px;padding:7px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-2);flex-wrap:wrap}
.rt-live-dot{width:8px;height:8px;border-radius:50%;background:#10b981;flex:none;animation:rt-pulse 1.6s ease-in-out infinite}
.rt-live-dot.idle{background:#94a3b8;animation:none}
@keyframes rt-pulse{0%,100%{opacity:1;box-shadow:0 0 0 0 #10b98166}50%{opacity:.5;box-shadow:0 0 0 5px #10b98100}}
.rt-live-body{padding:8px 12px 2px;max-height:44vh;overflow:auto}
.rt-atest{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #10b981;border-radius:6px;
  padding:7px 10px;background:var(--dsw-alias-bg-layer-2);margin-bottom:6px}
.rt-atest.past{border-left-color:#94a3b8;opacity:.85}
.rt-atest-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rt-atest-ip{font-family:ui-monospace,Menlo,monospace;font-weight:600;font-size:12.5px;word-break:break-all}
.rt-atest-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:3px;word-break:break-word}
.rt-atest-notes{font-family:ui-monospace,Menlo,monospace;font-size:11px;line-height:1.6;white-space:pre-wrap;
  word-break:break-word;background:var(--dsw-alias-bg-base);border-radius:4px;padding:5px 7px;margin-top:4px;max-height:76px;overflow:auto}
.rt-concl{display:flex;align-items:center;gap:4px;padding:6px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-2);flex-wrap:wrap}
.rt-concl-i{display:inline-flex;align-items:baseline;gap:4px;padding:2px 8px;border-radius:6px;cursor:pointer;
  border:1px solid transparent}
.rt-concl-i:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.rt-concl-i.on{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1)}
.rt-concl-i b{font-family:ui-monospace,Menlo,monospace;font-size:14px;font-weight:700}
.rt-concl-i>span{color:var(--dsw-alias-label-secondary);font-size:11.5px}
.rt-more{color:var(--dsw-alias-brand-primary);font-size:11.5px;cursor:pointer;user-select:none;margin-top:4px;display:inline-block}
.rt-more:hover{text-decoration:underline}
.rt-subtabs{display:flex;gap:4px;padding:6px 10px 0;border-bottom:1px solid var(--dsw-alias-border-l1);align-items:center}
.rt-subtab{padding:4px 10px;border-radius:6px 6px 0 0;cursor:pointer;font-size:12px;color:var(--dsw-alias-label-secondary)}
.rt-subtab.on{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);font-weight:600}
.rt-sevbar{width:3px;border-radius:2px;align-self:stretch;flex:none;margin-right:2px}
/* \u2500\u2500 \u6298\u53E0\u5C42\u6B21\u4F53\u7CFB \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
   L1 \u6298\u53E0\u5934 .rt-sec   \uFF1A\u901A\u680F\u3001\u65E0\u5706\u89D2\u65E0\u8FB9\u6846\u3001\u5DE6\u8272\u6761\u3001\u6DF1\u5E95 \u2014\u2014 \u6C38\u8FDC\u662F"\u6241"\u7684
   L2 \u5185\u5BB9\u5361 .rt-atest/.rt-hit/.rt-cred/.rt-evi\uFF1A\u5185\u7F29\u3001\u6709\u8FB9\u6846\u3001\u5706\u89D2 \u2014\u2014 \u7ACB\u8D77\u6765
   L3 \u8BE6\u60C5/\u957F\u6587\u672C .rt-clip-body / .rt-evi-body \uFF1A\u65E0\u8FB9\u6846\u3001\u6700\u6D45\u3001\u7B49\u5BBD
   L4 \u5B50\u9879\u5BB9\u5668 .rt-sec-body\uFF1A\u5DE6\u7F29\u8FDB + \u7AD6\u5F15\u5BFC\u7EBF\uFF0C\u8868\u660E"\u5C5E\u4E8E\u4E0A\u9762\u90A3\u4E2A\u5934"
   \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-sec-wrap{margin:0}
.rt-sec{display:flex;align-items:center;gap:8px;padding:7px 12px 7px 9px;cursor:pointer;
  background:var(--dsw-alias-bg-layer-2);border-left:3px solid var(--dsw-alias-border-l2);
  border-top:1px solid var(--dsw-alias-border-l1);user-select:none;outline:none}
.rt-sec:hover{background:var(--dsw-alias-bg-layer-1)}
.rt-sec:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-sec.flat{cursor:default}
.rt-sec.flat:hover{background:var(--dsw-alias-bg-layer-2)}
.rt-sec-caret{flex:none;width:11px;font-size:10px;color:var(--dsw-alias-label-secondary);text-align:center}
.rt-sec-title{font-weight:600;font-size:13px;white-space:nowrap}
.rt-sec-count{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-sec-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-sec-right{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;flex:none}
.rt-sec.t-stage{border-left-color:#8b5cf6}
.rt-sec.t-target{border-left-color:#0ea5e9}
.rt-sec.t-folder{border-left-color:#64748b}
.rt-sec.t-test{border-left-color:#10b981}
.rt-sec.t-queue{border-left-color:#f59e0b}
.rt-sec.t-past{border-left-color:#94a3b8}
.rt-sec-body{margin-left:12px;border-left:1px solid var(--dsw-alias-border-l1);padding:7px 0 3px 10px}
.rt-sec-body>.rt-atest:last-child,.rt-sec-body>.rt-hit:last-child{margin-bottom:2px}
/* \u957F\u6587\u672C\u6298\u53E0\uFF08L3\uFF09\uFF1A\u9ED8\u8BA4\u9884\u89C8 2 \u884C\u5E76\u6E10\u9690\uFF0C\u5C55\u5F00\u540E\u9650\u9AD8\u6EDA\u52A8 */
.rt-clip{margin-top:6px}
.rt-clip-head{display:flex;align-items:center;gap:6px}
.rt-clip-label{font-size:11px;color:var(--dsw-alias-label-secondary);font-weight:600}
.rt-clip-body{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.65;white-space:pre-wrap;
  word-break:break-word;background:var(--dsw-alias-bg-base);border-radius:5px;padding:6px 8px;margin-top:3px}
.rt-clip:not(.open) .rt-clip-body{max-height:46px;overflow:hidden;
  -webkit-mask-image:linear-gradient(180deg,#000 55%,transparent);mask-image:linear-gradient(180deg,#000 55%,transparent)}
.rt-clip.open .rt-clip-body{max-height:340px;overflow:auto}
.rt-flow{padding:10px 12px 16px}
.rt-flow-start,.rt-flow-end{font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:4px 0}
.rt-flow-end{font-weight:600;color:var(--dsw-alias-label-primary)}
.rt-flow-link{display:flex;align-items:center;gap:8px;padding:3px 0 3px 10px}
.rt-flow-arrow{color:var(--dsw-alias-border-l2);font-size:11px;flex:none}
.rt-flow-action{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-flow-action.inferred{opacity:.7;font-style:italic}
.rt-flow-node{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #10b981;border-radius:8px;
  padding:8px 11px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;outline:none}
.rt-flow-node:hover{border-color:var(--dsw-alias-border-l2)}
.rt-flow-node:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-flow-node.overflow{border-left-color:#94a3b8;opacity:.75}
.rt-flow-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rt-flow-idx{width:18px;height:18px;border-radius:50%;background:#10b981;color:#fff;font-size:11px;font-weight:700;
  display:inline-flex;align-items:center;justify-content:center;flex:none}
.rt-flow-node.overflow .rt-flow-idx{background:#94a3b8}
.rt-flow-name{font-weight:600;font-size:13px}
.rt-flow-pts{margin-left:auto;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;font-weight:700;color:#065f46;
  background:#a7f3d0;border:1px solid #10b98155;border-radius:10px;padding:0 8px;white-space:nowrap}
.rt-flow-pts.off{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.rt-flow-times{font-size:11px;color:var(--dsw-alias-label-secondary)}
.rt-flow-target{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;margin-top:4px;word-break:break-all;
  color:var(--dsw-alias-label-secondary)}
.rt-flow-gain{font-size:12px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-flow-detail{margin-top:7px;padding-top:7px;border-top:1px dashed var(--dsw-alias-border-l1)}
.rt-hflow-wrap{flex:1;min-height:0;display:flex;flex-direction:column;overflow:auto}
.rt-hflow{display:flex;align-items:center;gap:0;padding:16px 12px;overflow-x:auto;flex-wrap:nowrap}
.rt-hflow-item{display:flex;align-items:center;flex:none}
.rt-hflow-start,.rt-hflow-end{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;padding:0 4px}
.rt-hflow-end{font-weight:600;color:var(--dsw-alias-label-primary)}
.rt-hflow-arrow{color:var(--dsw-alias-border-l2);padding:0 5px;font-size:13px;flex:none}
.rt-hflow-node{display:flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l1);
  border-left:3px solid #10b981;border-radius:7px;padding:5px 8px;background:var(--dsw-alias-bg-layer-2);
  cursor:pointer;white-space:nowrap;outline:none}
.rt-hflow-node:hover{border-color:var(--dsw-alias-border-l2)}
.rt-hflow-node:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-hflow-node.overflow{border-left-color:#94a3b8;opacity:.72}
.rt-hflow-node.open{border-color:var(--dsw-alias-brand-primary)}
.rt-hflow-pts{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;font-weight:700;color:#065f46;background:#a7f3d0;
  border-radius:8px;padding:0 6px}
.rt-hflow-node.overflow .rt-hflow-pts{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.rt-hflow-name{font-size:11.5px}
.rt-hflow-n{font-size:10.5px;color:var(--dsw-alias-label-secondary)}
.rt-rep-list{padding:10px 12px 14px}
.rt-rep-tools{display:flex;gap:6px;justify-content:flex-end;margin-bottom:8px}
.rt-rep{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #10b981;border-radius:8px;
  padding:9px 11px;margin-bottom:10px;background:var(--dsw-alias-bg-layer-2)}
.rt-rep-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rt-rep-idx{font-size:15px;color:#10b981;font-weight:700;flex:none}
.rt-rep-name{font-weight:600;font-size:13px}
.rt-rep-meta{font-size:12px;margin-top:4px;color:var(--dsw-alias-label-secondary);word-break:break-word}
.rt-rep-meta b{color:var(--dsw-alias-label-primary);font-weight:600;margin-right:2px}
.rt-rep-missing{font-size:11.5px;color:var(--dsw-alias-state-error-primary);margin-top:6px;
  border:1px dashed var(--dsw-alias-state-error-primary);border-radius:5px;padding:5px 8px}
.rt-rep-req{margin-top:7px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;overflow:hidden}
.rt-rep-req-head{display:flex;align-items:center;gap:7px;padding:4px 8px;font-size:11.5px;font-weight:600;
  background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.rt-rep-http{margin:0;padding:8px 10px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto;background:var(--dsw-alias-bg-base)}
/* \u2500\u2500 \u62A5\u544A\u91CC\u7684\u300C\u8FD9\u4E00\u6B65\u600E\u4E48\u6765\u7684\u300D\uFF1A\u52A8\u4F5C\u6B65\u9AA4 / \u547D\u4EE4 / \u51ED\u636E / \u96A7\u9053 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-rep-trace{margin-top:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:8px 10px;
  background:var(--dsw-alias-bg-base)}
.rt-rep-trace-head{display:flex;align-items:center;gap:7px;margin-bottom:5px}
.rt-rep-trace-title{font-weight:600;font-size:12.5px}
.rt-rep-trace-how{font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:6px}
.rt-rep-step{border-left:2px solid var(--dsw-alias-border-l1);padding:2px 0 6px 9px;margin-bottom:6px}
.rt-rep-step-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rt-rep-step-no{width:17px;height:17px;border-radius:50%;background:var(--dsw-alias-label-primary,#111);color:var(--dsw-alias-label-primary-inverted,var(--dsw-alias-bg-layer-1,#fff));
  font-size:10.5px;display:flex;align-items:center;justify-content:center;flex:none}
.rt-rep-step-title{font-weight:600;font-size:12.5px}
.rt-rep-step-detail{font-size:12px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.rt-rep-step-cmd{font-size:11.5px;margin-top:4px;display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap}
.rt-rep-step-cmd .rt-mono{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);
  border-radius:5px;padding:2px 6px;word-break:break-all}
.rt-rep-step-result{font-size:11.5px;margin-top:3px;word-break:break-word}
.rt-rep-src{margin-top:6px;padding-top:6px;border-top:1px dashed var(--dsw-alias-border-l1)}
.rt-rep-src-title{font-weight:600;font-size:12px;margin-bottom:3px}
/* \u2500\u2500 \u5168\u94FE\u8DEF\u653B\u51FB\u8DEF\u5F84\u56FE \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-ap{padding:10px 12px 18px;overflow:auto}
.rt-ap-stage{margin-bottom:2px}
.rt-ap-head{display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--dsw-alias-bg-layer-2);
  border-left:4px solid #64748b;border-top:1px solid var(--dsw-alias-border-l1);border-radius:6px 6px 0 0}
.rt-ap-no{width:20px;height:20px;border-radius:5px;color:#fff;font-size:11px;font-weight:700;flex:none;
  display:inline-flex;align-items:center;justify-content:center}
.rt-ap-name{font-weight:700;font-size:13.5px}
.rt-ap-en{font-size:10px;color:var(--dsw-alias-label-secondary);letter-spacing:.3px}
.rt-ap-phase{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-ap-goal{display:flex;align-items:baseline;gap:8px;padding:6px 10px 6px 9px;font-size:12px;
  border-left:4px solid #64748b;background:var(--dsw-alias-bg-layer-1)}
.rt-ap-goal-tag{font-size:10.5px;font-weight:700;border:1px solid;border-radius:4px;padding:0 5px;white-space:nowrap;flex:none}
.rt-ap-result{padding:7px 10px 3px;border-left:4px solid transparent}
.rt-ap-result-head{display:flex;align-items:center;gap:8px;margin-bottom:5px;flex-wrap:wrap}
.rt-ap-pts{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;font-weight:700;color:#065f46;background:#a7f3d0;
  border:1px solid #10b98155;border-radius:10px;padding:0 7px;white-space:nowrap}
.rt-ap-pts.off{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
/* \u6309\u670D\u52A1\u5C01\u9876/\u81EA\u5EFA\u800C\u4E0D\u8BA1\u5206\u7684\u547D\u4E2D\uFF1A\u5206\u503C\u6807\u7070\uFF08+0\uFF09\uFF0C\u907F\u514D\u770B\u7740\u50CF\u53C8\u52A0\u4E86\u5206 */
.rt-ap-pts.uncounted{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.rt-ap-nth{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-ap-hit{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #10b981;border-radius:6px;
  padding:6px 9px;margin-bottom:5px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;outline:none}
.rt-ap-hit:hover{border-color:var(--dsw-alias-border-l2)}
.rt-ap-hit:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-ap-hit.overflow{border-left-color:#94a3b8;opacity:.75}
.rt-ap-hit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rt-ap-hit-name{font-weight:600;font-size:12.5px}
.rt-ap-hit-target{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);
  margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:46%}
.rt-ap-act{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:3px}
.rt-ap-act.inferred{font-style:italic;opacity:.75}
.rt-ap-none{font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:2px 0 4px}
.rt-ap-trans{display:flex;align-items:center;gap:7px;padding:2px 0 2px 14px}
.rt-ap-trans-t{font-size:11px;color:var(--dsw-alias-label-secondary)}
/* \u6A2A\u5411\u8DEF\u5F84\u56FE */
.rt-ap-h{display:flex;align-items:stretch;padding:10px 12px 14px;overflow-x:auto;flex:1;min-height:0}
.rt-ap-col{display:flex;align-items:stretch;flex:none}
.rt-ap-col-arrow{align-self:center;color:var(--dsw-alias-border-l2);padding:0 6px;font-size:12px;flex:none}
.rt-hcol{width:228px;display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l1);
  border-top:3px solid #64748b;border-radius:7px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.rt-hcol-goal{font-size:11px;color:var(--dsw-alias-label-secondary);padding:5px 8px;line-height:1.45;
  border-bottom:1px solid var(--dsw-alias-border-l1);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rt-hcol-body{padding:6px 8px;flex:1;min-height:0;overflow:auto}
.rt-hcol-hit{display:flex;align-items:center;gap:5px;font-size:11px;margin-bottom:3px}
.rt-hcol-hit.off{opacity:.6}
.rt-hcol-pts{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;font-weight:700;color:#065f46;background:#a7f3d0;
  border-radius:7px;padding:0 5px;flex:none}
.rt-hcol-hit.off .rt-hcol-pts{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}
.rt-hcol-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-hcol-none{font-size:11px;color:var(--dsw-alias-label-secondary)}
.rt-hcol-secs{display:flex;flex-wrap:wrap;gap:3px;margin-top:6px}
.rt-hcol-sec{font-size:10px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1);
  border-radius:4px;padding:0 4px}
.rt-hcol-attck{font-family:ui-monospace,Menlo,monospace;font-size:9.5px;color:var(--dsw-alias-label-secondary);
  padding:4px 8px;border-top:1px solid var(--dsw-alias-border-l1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-ap-cum{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.rt-ap-sub{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:6px 0 3px}
.rt-ap-assets,.rt-ap-tunnels{display:flex;flex-direction:column;gap:3px}
.rt-ap-asset{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:3px 6px;border-radius:5px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1)}
.rt-ap-tunnel{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:4px 7px;border-radius:5px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-left:3px solid #f59e0b}
.rt-hcol-sub{font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-bottom:2px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;gap:5px;align-items:center}
.rt-hcol-sub.off{opacity:.6}
.rt-hit-row{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:11.5px;padding:4px 7px;border-radius:5px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);margin-bottom:3px}
/* \u8D44\u4EA7\u4E0E\u5185\u5BB9\u90FD\u81EA\u9002\u5E94\u6362\u884C\uFF1A\u957F\u57DF\u540D/\u957F\u53E3\u4EE4/\u957F\u7ED3\u679C\u4E00\u5F8B\u6362\u884C\u663E\u793A\uFF0C\u4E0D\u622A\u65AD\u6210\u7701\u7565\u53F7 */
.rt-hit-asset{font-family:ui-monospace,Menlo,monospace;font-weight:600;flex:0 1 auto;max-width:100%;
  overflow-wrap:anywhere;word-break:break-word}
.rt-hit-txt{flex:1 1 100%;color:var(--dsw-alias-label-primary);line-height:1.55;
  white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}
.rt-hit-txt.none{color:var(--dsw-alias-state-error-primary)}
.rt-hit-row .rt-hit-time{flex:none;margin-left:auto}
/* \u81EA\u5DF1\u6CE8\u518C/\u81EA\u5EFA\u7684\u8D26\u53F7\uFF1A\u7559\u75D5\u4F46\u4E0D\u8BA1\u5206\uFF0C\u6574\u884C\u538B\u6697 */
.rt-hit-row.self-created{opacity:.72;border-left:3px solid #ef444488}
/* \u540C\u4E00\u8D44\u4EA7\u540C\u4E00\u7AEF\u53E3\u7684\u91CD\u590D\u8D26\u53F7/\u5E93\u6743\u9650\uFF1A\u670D\u52A1\u5DF2\u62FF\u6EE1\uFF0C\u4E0D\u8BA1\u5206\uFF08\u53EA\u4F5C\u7559\u75D5\uFF09 */
.rt-hit-row.service-capped{opacity:.72;border-left:3px solid #f59e0b88}
.rt-hit-row.service-capped .rt-hit-idx{background:#f59e0b}
.rt-rep-group{margin-bottom:14px}
.rt-rep-stage{display:flex;align-items:center;gap:8px;padding:7px 10px;margin-bottom:7px;
  background:var(--dsw-alias-bg-layer-2);border-left:4px solid #64748b;border-radius:6px;
  cursor:pointer;outline:none;user-select:none}
.rt-rep-stage:hover{background:var(--dsw-alias-bg-layer-1)}
.rt-rep-stage:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-rep-no{width:20px;height:20px;border-radius:5px;color:#fff;font-size:11px;font-weight:700;flex:none;
  display:inline-flex;align-items:center;justify-content:center}
.rt-rep-stage-name{font-weight:700;font-size:13px}
.rt-rep-stage-n{font-size:11px;color:var(--dsw-alias-label-secondary)}
/* \u6298\u53E0\u540E\u4ECD\u8981\u80FD\u4E00\u773C\u770B\u5230"\u8FD9\u4E00\u9636\u6BB5\u62FF\u4E86\u591A\u5C11\u5206"\uFF0C\u6240\u4EE5\u5206\u6570\u7559\u5728\u5934\u4E0A */
.rt-rep-pts{font-size:11px;font-weight:600;padding:1px 6px;border-radius:5px;border:1px solid transparent;flex:none}
.rt-rep-body{padding-left:6px}
/* \u2500\u2500 \u77E5\u8BC6\u5E93\uFF08POC/EXP\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.rt-kb-filter{display:flex;align-items:center;gap:7px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1)}
/* \u77E5\u8BC6\u5E93\u5F52\u7C7B\u603B\u89C8\uFF1A\u4E00\u884C\u6807\u7B7E\uFF0C\u70B9\u4E00\u4E0B\u6309\u8BE5\u7C7B\u7B5B\u9009 */
.rt-kb-cats{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1)}
/* \u77E5\u8BC6\u5E93\u5206\u7EC4\u6807\u9898\uFF08\u6309\u5F52\u7C7B\u5206\u7EC4\u65F6\u6BCF\u7EC4\u4E00\u6761\uFF09 */
.rt-kb-cat{display:flex;align-items:center;gap:7px;padding:7px 10px;background:var(--dsw-alias-bg-layer-2);
  border-bottom:1px solid var(--dsw-alias-border-l1);position:sticky;top:0;z-index:1}
.rt-kb-cat-name{font-weight:600;font-size:12.5px}
/* \u6280\u80FD\u53EF\u7528\u6027\u5FBD\u7AE0\uFF08\u6280\u80FD\u5E93\u9875\u7B7E\uFF09 */
.rt-avail{display:inline-block;padding:0 5px;border-radius:4px;font-size:10.5px;white-space:nowrap;
  border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.rt-avail-available{color:#10b981;border-color:#10b98155;background:#10b9811a}
.rt-avail-broken{color:#ef4444;border-color:#ef444455;background:#ef44441a}
.rt-avail-unknown{color:#94a3b8;border-color:#94a3b855;background:#94a3b81a}
/* \u7248\u672C / \u66F4\u65B0\u5F39\u7A97 */
.rt-modal{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}
.rt-modal-box{width:min(560px,92vw);max-height:80vh;overflow:auto;background:var(--dsw-alias-bg-layer-1);
  border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 16px;font-size:12.5px;line-height:1.7;
  box-shadow:0 18px 48px rgba(0,0,0,.35);color:var(--dsw-alias-label-primary)}
.rt-modal-box .rt-kv b{min-width:76px}
.rt-kb-check{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;cursor:pointer}
.rt-kb{border:1px solid var(--dsw-alias-border-l1);border-radius:7px;margin:0 0 8px;overflow:hidden;
  background:var(--dsw-alias-bg-layer-2)}
.rt-kb.open{border-color:var(--dsw-alias-brand-primary)}
.rt-kb-head{display:flex;align-items:center;gap:7px;padding:7px 9px;cursor:pointer;outline:none;flex-wrap:wrap}
.rt-kb-head:hover{background:var(--dsw-alias-bg-layer-1)}
.rt-kb-head:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.rt-kb-title{font-weight:600;font-size:12.5px;overflow-wrap:anywhere}
.rt-kb-kind{font-size:10px;font-weight:700;letter-spacing:.4px;padding:1px 5px;border-radius:4px;
  color:#fff;background:#64748b;flex:none}
.rt-kb-kind.k-exp{background:#ef4444}
.rt-kb-kind.k-poc{background:#f59e0b}
.rt-kb-kind.k-template{background:#8b5cf6}
.rt-kb-kind.k-script{background:#0ea5e9}
.rt-kb-kind.k-payload{background:#10b981}
.rt-kb-sub{font-size:11px;color:var(--dsw-alias-label-secondary);padding:0 9px 7px;overflow-wrap:anywhere}
.rt-kb-body{padding:0 9px 9px}
.rt-kb-actions{display:flex;gap:6px;margin:7px 0}
.rt-kb-body .rt-kv span{overflow-wrap:anywhere;word-break:break-word}
/* \u672C\u673A nuclei \u6A21\u677F\u547D\u4E2D\uFF1A\u8DEF\u5F84\u8981\u80FD\u5B8C\u6574\u770B\u5230\uFF08\u590D\u5236\u6210\u547D\u4EE4\u76F4\u63A5\u8DD1\uFF09 */
.rt-kb-tpl{margin-top:12px;border-top:1px dashed var(--dsw-alias-border-l1);padding-top:8px}
.rt-kb-tpl-row{display:flex;align-items:center;gap:7px;font-size:11.5px;padding:3px 7px;border-radius:5px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);margin-bottom:3px}
.rt-kb-tpl-path{flex:0 1 auto;font-weight:600;overflow-wrap:anywhere}
.rt-kb-tpl-name{flex:1 1 auto;min-width:0;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.rt-md{flex:1;overflow:auto;margin:0;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;
  line-height:1.65;white-space:pre-wrap;word-break:break-word;background:var(--dsw-alias-bg-base)}
.rt-weblink{display:block;font-size:11.5px;margin-top:1px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rt-shots{margin:8px 0 4px;padding:7px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;
  background:var(--dsw-alias-bg-layer-1)}
.rt-shots-head{display:flex;align-items:baseline;gap:8px;font-size:11.5px;margin-bottom:6px}
.rt-shots-n{color:var(--dsw-alias-label-secondary)}
.rt-shot-row{display:flex;gap:8px;flex-wrap:wrap}
.rt-shot{display:flex;flex-direction:column;gap:3px;max-width:220px}
.rt-shot-thumb{border:1px solid var(--dsw-alias-border-l1);border-radius:5px;background:#0b1020;
  object-fit:contain;display:block;width:auto;max-width:216px}
.rt-shot-loading{display:flex;align-items:center;justify-content:center;width:150px;font-size:11px;
  color:var(--dsw-alias-label-secondary)}
.rt-shot-cap{display:flex;align-items:center;gap:5px;font-size:10.5px;overflow-wrap:anywhere}
.rt-shot-label{color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px}
.rt-shot-zoom{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:10px;cursor:zoom-out;padding:18px}
.rt-shot-zoom img{max-width:96vw;max-height:86vh;border-radius:6px;box-shadow:0 18px 48px rgba(0,0,0,.5)}
.rt-shot-zoom-cap{color:#e5e7eb;font-size:12px;text-align:center;max-width:90vw;overflow-wrap:anywhere}`;
  const isFullWindow = () => {
    try {
      return String(window.location.hash || "") === "#redteam-full";
    } catch {
      return false;
    }
  };
  const api = (req) => fetch(apiUrl("/redteam/api"), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...req.op === "ordinaryInstall" || req.op === "manageEngagements" ? { "x-purge-action": req.op } : {}
    },
    body: JSON.stringify(req)
  }).then(async (res) => {
    const text = await res.text().catch(() => "");
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      return {
        ok: false,
        error: res.status + " non-json: " + String(text).slice(0, 120)
      };
    }
    if (!res.ok) {
      return Object.assign({}, data || {}, {
        ok: false,
        error: data && (data.error || data.message) || res.status + " " + res.statusText
      });
    }
    return data;
  });
  let ui = { open: true, tab: "assets" };
  const subs = /* @__PURE__ */ new Set();
  const setUI = (patch) => {
    ui = Object.assign({}, ui, patch);
    const snap = Object.assign({}, ui);
    for (const f of Array.from(subs)) {
      try {
        f(snap);
      } catch {
      }
    }
  };
  let dockWidthTag = null;
  const setDockWidth = () => {
  };
  const useUI = () => {
    const [st, setSt] = import_react2.default.useState(() => Object.assign({}, ui));
    import_react2.default.useEffect(() => {
      const f = (snap) => setSt(Object.assign({}, snap || ui));
      subs.add(f);
      setSt(Object.assign({}, ui));
      return () => {
        subs.delete(f);
      };
    }, []);
    return st;
  };
  const POC_CAT_NAME = {
    rce: "\u8FDC\u7A0B\u547D\u4EE4\u6267\u884C",
    deserialization: "\u53CD\u5E8F\u5217\u5316",
    "file-upload": "\u6587\u4EF6\u4E0A\u4F20 getshell",
    sqli: "SQL \u6CE8\u5165",
    unauthorized: "\u672A\u6388\u6743\u8BBF\u95EE",
    "auth-bypass": "\u8BA4\u8BC1\u7ED5\u8FC7 / \u8D8A\u6743",
    "weak-password": "\u5F31\u53E3\u4EE4 / \u7206\u7834",
    ssrf: "SSRF",
    xxe: "XXE",
    "path-traversal": "\u76EE\u5F55\u7A7F\u8D8A / \u4EFB\u610F\u6587\u4EF6\u8BFB",
    "info-leak": "\u4FE1\u606F\u6CC4\u9732",
    privesc: "\u63D0\u6743 / \u6A2A\u5411",
    tunnel: "\u96A7\u9053 / \u4EE3\u7406",
    other: "\u5176\u5B83"
  };
  const POC_CAT_ORDER = Object.keys(POC_CAT_NAME);
  const ROLE_LABEL = {
    plan: "\u4E3B\u4F1A\u8BDD\uFF08\u6307\u6325\uFF09",
    recon: "\u4FE1\u606F\u6536\u96C6",
    assess: "\u8D44\u4EA7\u68B3\u7406",
    "vuln-scan": "\u6F0F\u6D1E\u53D1\u73B0",
    exploit: "\u6F0F\u6D1E\u5229\u7528",
    internal: "\u5185\u7F51\u6E17\u900F"
  };
  const fmt = (s) => s ? String(s).replace("T", " ").slice(0, 16) : "\u2014";
  const shotCache = /* @__PURE__ */ new Map();
  const shotLoading = /* @__PURE__ */ new Map();
  const shotSrc = (eng, id) => shotCache.get(eng + ":" + id) || null;
  const loadShot = (eng, id) => {
    const key = eng + ":" + id;
    if (shotCache.has(key) || shotLoading.has(key)) return;
    const p = api({ op: "shotData", engagement: eng, id }).then((r) => {
      shotCache.set(
        key,
        r && r.base64 ? "data:" + (r.mime || "image/png") + ";base64," + r.base64 : ""
      );
      shotLoading.delete(key);
      const snap = Object.assign({}, ui);
      for (const f of Array.from(subs)) {
        try {
          f(snap);
        } catch {
        }
      }
    }).catch(() => {
      shotLoading.delete(key);
    });
    shotLoading.set(key, p);
  };
  const SHOT_KIND = { screenshot: "\u73B0\u573A\u622A\u56FE", card: "\u8BB0\u5F55\u751F\u6210\u7684\u8BC1\u636E\u6458\u5F55" };
  const ShotImage = ({ eng, shot, height }) => {
    const [zoom, setZoom] = import_react2.default.useState(false);
    const src = shotSrc(eng, shot.id);
    if (src === null) {
      loadShot(eng, shot.id);
    }
    const card = shot.kind === "card";
    return h2(
      "div",
      { className: "rt-shot" },
      src === null ? h2(
        "div",
        {
          className: "rt-shot-thumb rt-shot-loading",
          style: { height: (height || 96) + "px" }
        },
        "\u8F7D\u5165\u4E2D\u2026"
      ) : h2("img", {
        className: "rt-shot-thumb",
        src,
        alt: shot.label || "\u8BC1\u636E " + shot.id,
        style: { height: (height || 96) + "px", cursor: "zoom-in" },
        onClick: () => setZoom(true)
      }),
      h2(
        "div",
        { className: "rt-shot-cap" },
        h2(
          "span",
          {
            className: "rt-tag " + (card ? "rt-tag-warn" : "rt-tag-live"),
            title: card ? "\u7531\u5F53\u65E5\u8BB0\u5F55\u751F\u6210\u7684\u8BC1\u636E\u6458\u5F55\uFF0C\u4E0D\u662F\u73B0\u573A\u622A\u56FE \u2014\u2014 \u62A5\u544A\u91CC\u540C\u6837\u4F1A\u6807\u6CE8" : "\u73B0\u573A\u622A\u56FE"
          },
          SHOT_KIND[shot.kind] || shot.kind || "\u8BC1\u636E"
        ),
        h2(
          "span",
          { className: "rt-shot-label", title: shot.label || shot.note || "" },
          shot.label || shot.target || "#" + shot.id
        )
      ),
      zoom ? h2(
        "div",
        { className: "rt-shot-zoom", onClick: () => setZoom(false) },
        h2("img", { src, alt: shot.label || "" }),
        h2(
          "div",
          { className: "rt-shot-zoom-cap" },
          (shot.label || shot.target || "") + (card ? "\u3000\xB7\u3000\u7531\u5F53\u65E5\u8BB0\u5F55\u751F\u6210\uFF08\u975E\u73B0\u573A\u622A\u56FE\uFF09" : "") + (shot.captured_at ? "\u3000\xB7\u3000" + fmt(shot.captured_at) : "") + "\u3000\xB7\u3000\u70B9\u51FB\u4EFB\u610F\u5904\u5173\u95ED"
        )
      ) : null
    );
  };
  const ShotStrip = ({ eng, shots, total, title }) => {
    const list = shots || [];
    if (list.length === 0) return null;
    return h2(
      "div",
      { className: "rt-shots" },
      h2(
        "div",
        { className: "rt-shots-head" },
        h2("b", null, title || "\u8BC1\u636E\u622A\u56FE"),
        h2(
          "span",
          { className: "rt-shots-n" },
          "\u663E\u793A " + list.length + " \u5F20" + (total && total > list.length ? "\uFF08\u8BE5\u5F97\u5206\u70B9\u5171 " + total + " \u5F20\uFF0C\u53D6\u4EE3\u8868\u56FE\uFF09" : "")
        )
      ),
      h2(
        "div",
        { className: "rt-shot-row" },
        list.map(
          (sh) => h2(ShotImage, { key: "sh" + sh.id, eng, shot: sh })
        )
      )
    );
  };
  const fmtShort = (s) => {
    const t = String(s || "").replace("T", " ");
    return t.length >= 16 ? t.slice(5, 16) : t || "\u2014";
  };
  const provLabel = (p) => p === "passive" ? "\u88AB\u52A8" : p === "active" ? "\u4E3B\u52A8" : "\u672A\u77E5";
  const clickable = (onActivate, options = {}) => {
    const props = {
      role: "button",
      tabIndex: 0,
      onClick: onActivate,
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate(e);
        }
      }
    };
    if (options.label !== void 0)
      props["aria-label"] = String(options.label);
    if (options.expanded !== void 0)
      props["aria-expanded"] = options.expanded ? "true" : "false";
    return props;
  };
  const copyText = async (text) => {
    const value = text === void 0 || text === null ? "" : String(text);
    if (value === "") return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (e) {
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const okFlag = document.execCommand("copy");
      document.body.removeChild(ta);
      return okFlag === true;
    } catch (e) {
      return false;
    }
  };
  const copyWithFeedback = async (text, label, onResult) => {
    const okFlag = await copyText(text);
    const message = okFlag ? "\u5DF2\u590D\u5236\uFF1A" + label : "\u590D\u5236\u5931\u8D25\uFF08\u6D4F\u89C8\u5668\u672A\u6388\u6743\u526A\u8D34\u677F\uFF09\u2014\u2014 \u8BF7\u624B\u52A8\u9009\u4E2D\u6587\u672C\u590D\u5236";
    if (typeof onResult === "function") onResult(okFlag, message);
    return okFlag;
  };
  function ProvTag(props) {
    if (!props.p) return h2("span", { className: "rt-tag" }, "\u672A\u77E5");
    return h2(
      "span",
      { className: "rt-tag rt-tag-" + props.p },
      provLabel(props.p)
    );
  }
  const TEST_LABEL = {
    untested: "\u672A\u6D4B\u8BD5",
    testing: "\u6D4B\u8BD5\u4E2D",
    tested: "\u5DF2\u6D4B\u8BD5",
    blocked: "\u88AB\u5C01\u7981",
    abandoned: "\u5DF2\u653E\u5F03",
    no_surface: "\u65E0\u653B\u51FB\u9762"
  };
  const PRI_LABEL = { high: "\u9AD8", medium: "\u4E2D", low: "\u4F4E" };
  function PriTag(props) {
    if (!props.p) return h2("span", { className: "rt-tag" }, "\u672A\u8BC4");
    return h2(
      "span",
      { className: "rt-pri rt-pri-" + props.p, title: props.title || "" },
      PRI_LABEL[props.p] || props.p
    );
  }
  function TestTag(props) {
    const st = props.s || "untested";
    return h2(
      "span",
      { className: "rt-test rt-test-" + st },
      TEST_LABEL[st] || st
    );
  }
  function AssetsTab(props) {
    const eng = props.engagement;
    const snapshot = props.snapshot;
    const refreshKey = props.refreshKey || 0;
    const onRefresh = props.onRefresh;
    const [view, setView] = import_react2.default.useState("list");
    const [cidr, setCidr] = import_react2.default.useState(null);
    const [q, setQ] = import_react2.default.useState("");
    const [qApplied, setQApplied] = import_react2.default.useState("");
    const [service, setService] = import_react2.default.useState("");
    const [port, setPort] = import_react2.default.useState("");
    const [prov, setProv] = import_react2.default.useState("");
    const [testStatus, setTestStatus] = import_react2.default.useState("");
    const [priority, setPriority] = import_react2.default.useState("");
    const [scope, setScope] = import_react2.default.useState("");
    const [assetState, setAssetState] = import_react2.default.useState("");
    const [sort, setSort] = import_react2.default.useState("priority");
    const [showAll, setShowAll] = import_react2.default.useState(null);
    const [state, setState] = import_react2.default.useState({
      loading: false,
      error: null,
      total: 0,
      items: []
    });
    const [domains, setDomains] = import_react2.default.useState(null);
    const [web, setWeb] = import_react2.default.useState(null);
    const [openId, setOpenId] = import_react2.default.useState(null);
    const [detail, setDetail] = import_react2.default.useState(null);
    const sideCollapse = useCollapse("assets-side:" + eng);
    const seq = import_react2.default.useRef(0);
    const onData = props.onData;
    import_react2.default.useEffect(() => {
      if (!eng) return;
      const my = ++seq.current;
      setState((s) => Object.assign({}, s, { loading: true, error: null }));
      api({
        op: "assets",
        engagement: eng,
        cidr: cidr || void 0,
        q: qApplied || void 0,
        service: service || void 0,
        port: port || void 0,
        provenance: prov || void 0,
        test_status: testStatus || void 0,
        priority: priority || void 0,
        scope: scope || void 0,
        state: assetState || void 0,
        sort,
        limit: 400
      }).then(
        (r) => {
          if (my !== seq.current) return;
          if (!r || r.ok === false) {
            setState({
              loading: false,
              error: r && r.error || "\u67E5\u8BE2\u5931\u8D25",
              total: 0,
              items: []
            });
            return;
          }
          setState({
            loading: false,
            error: null,
            total: r.total,
            items: r.items || []
          });
          if (onData) onData();
        },
        (e) => {
          if (my === seq.current)
            setState({
              loading: false,
              error: String(e && e.message || e),
              total: 0,
              items: []
            });
        }
      );
    }, [
      eng,
      cidr,
      qApplied,
      service,
      port,
      prov,
      testStatus,
      priority,
      scope,
      assetState,
      sort,
      refreshKey
    ]);
    import_react2.default.useEffect(() => {
      if (!eng || view !== "domain") return;
      setDomains(null);
      api({ op: "domains", engagement: eng, cidr: cidr || void 0 }).then(
        (r) => setDomains(r && r.items || []),
        () => setDomains([])
      );
    }, [eng, view, cidr, refreshKey]);
    import_react2.default.useEffect(() => {
      if (!eng || view !== "web") return;
      setWeb(null);
      api({ op: "web", engagement: eng, cidr: cidr || void 0 }).then(
        (r) => setWeb(r && r.items || []),
        () => setWeb([])
      );
    }, [eng, view, cidr, refreshKey]);
    const toggleRow = (id) => {
      if (openId === id) {
        setOpenId(null);
        setDetail(null);
        return;
      }
      setOpenId(id);
      setDetail(null);
      api({ op: "asset", engagement: eng, id }).then(
        (r) => {
          if (r && r.ok && r.asset) setDetail(r.asset);
        },
        () => {
        }
      );
    };
    const segs = snapshot && snapshot.segments || [];
    const sideChildren = [];
    sideChildren.push(
      h2(
        "div",
        Object.assign(
          {
            key: "all",
            className: "rt-seg" + (cidr === null && view !== "testing" ? " on" : "")
          },
          clickable(
            () => {
              setView("list");
              setCidr(null);
            },
            {
              label: "\u5168\u90E8 C \u6BB5",
              expanded: cidr === null && view !== "testing"
            }
          )
        ),
        h2("div", { className: "rt-seg-cidr" }, "\u5168\u90E8 C \u6BB5"),
        h2("div", { className: "rt-seg-meta" }, segs.length + " \u4E2A\u7F51\u6BB5")
      )
    );
    sideChildren.push(
      h2(
        "div",
        Object.assign(
          {
            key: "testing",
            className: "rt-seg" + (view === "testing" ? " on" : ""),
            title: "\u6B63\u5728\u8DD1\u7684\u626B\u63CF / \u63A2\u6D4B\u4E0E\u8FDB\u5EA6\uFF085 \u79D2\u81EA\u52A8\u5237\u65B0\uFF09"
          },
          clickable(
            () => {
              setView("testing");
              setCidr(null);
            },
            { label: "\u5F53\u524D\u6D4B\u8BD5", expanded: view === "testing" }
          )
        ),
        h2(
          "div",
          {
            className: "rt-seg-cidr",
            style: { display: "flex", alignItems: "baseline", gap: 5 }
          },
          h2(
            "span",
            {
              className: "rt-scope rt-scope-testing",
              title: "\u5F53\u524D\u6D4B\u8BD5\uFF08\u65E2\u975E\u5185\u7F51\u4E5F\u975E\u5916\u7F51\uFF09"
            },
            "\u6D4B"
          ),
          h2("span", { style: { flex: 1 } }, "\u5F53\u524D\u6D4B\u8BD5")
        ),
        h2("div", { className: "rt-seg-meta" }, "\u6B63\u5728\u8DD1\u7684\u626B\u63CF\u4E0E\u63A2\u6D4B")
      )
    );
    const segBlock = (title, list, kind) => {
      const open = sideCollapse.isOpen("scope:" + kind, true);
      const toggle = sideCollapse.toggle("scope:" + kind, true);
      const out = [
        h2(
          "div",
          {
            key: "h" + kind,
            className: "rt-sidehead rt-sidehead-btn",
            role: "button",
            tabIndex: 0,
            "aria-expanded": open ? "true" : "false",
            title: (open ? "\u6536\u8D77\u672C\u7EC4" : "\u5C55\u5F00\u672C\u7EC4") + "\uFF08\u5E76\u5207\u56DE\u8D44\u4EA7\u5217\u8868\uFF09",
            onClick: () => {
              setView("list");
              toggle();
            },
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setView("list");
                toggle(e);
              }
            }
          },
          h2("span", { className: "rt-sec-caret" }, open ? "\u25BE" : "\u25B8"),
          h2(
            "span",
            { className: "rt-scope rt-scope-" + kind },
            kind === "internal" ? "\u5185\u7F51" : "\u5916\u7F51"
          ),
          h2("span", null, title + " \xB7 " + list.length + " \u4E2A C \u6BB5"),
          h2("span", { className: "rt-spacer" }),
          h2(
            "span",
            { style: { fontWeight: 400 } },
            list.reduce((n, x) => n + (x.assets || 0), 0) + " \u8D44\u4EA7"
          )
        )
      ];
      if (!open) return out;
      for (const s of list) {
        out.push(
          h2(
            "div",
            Object.assign(
              {
                key: s.cidr,
                className: "rt-seg" + (cidr === s.cidr ? " on" : ""),
                title: (s.org || "\u672A\u77E5\u5F52\u5C5E") + " \xB7 \u5B58\u6D3B " + (s.live || 0) + "/" + (s.assets || 0) + " \u53F0"
              },
              clickable(
                () => {
                  setView("list");
                  setCidr(s.cidr);
                },
                {
                  label: "\u7B5B\u9009 C \u6BB5 " + s.cidr,
                  expanded: cidr === s.cidr && view !== "testing"
                }
              )
            ),
            h2(
              "div",
              {
                className: "rt-seg-cidr",
                style: { display: "flex", alignItems: "baseline", gap: 5 }
              },
              h2(
                "span",
                { className: "rt-scope rt-scope-" + kind },
                kind === "internal" ? "\u5185" : "\u5916"
              ),
              h2("span", { style: { flex: 1 } }, s.cidr),
              h2(
                "span",
                {
                  className: "rt-seg-meta",
                  style: { margin: 0, whiteSpace: "nowrap" }
                },
                s.assets + " \u53F0"
              )
            )
          )
        );
      }
      return out;
    };
    const segExternal = segs.filter((x) => x.scope !== "internal");
    const segInternal = segs.filter((x) => x.scope === "internal");
    if (segExternal.length)
      sideChildren.push(...segBlock("\u5916\u7F51\u8D44\u4EA7", segExternal, "external"));
    if (segInternal.length)
      sideChildren.push(...segBlock("\u5185\u7F51\u8D44\u4EA7", segInternal, "internal"));
    const side = h2("div", { className: "rt-side" }, sideChildren);
    const toolbar = h2(
      "div",
      { className: "rt-toolbar" },
      h2("input", {
        className: "rt-input",
        style: { flex: "1 1 150px" },
        placeholder: "\u641C\u7D22 IP / \u57DF\u540D / \u6307\u7EB9\uFF08\u56DE\u8F66\uFF09",
        value: q,
        onChange: (e) => setQ(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") setQApplied(q);
        }
      }),
      h2(
        "button",
        { className: "rt-btn", onClick: () => setQApplied(q) },
        "\u641C\u7D22"
      ),
      h2("input", {
        className: "rt-input",
        style: { width: "78px" },
        placeholder: "\u670D\u52A1",
        value: service,
        onChange: (e) => setService(e.target.value)
      }),
      h2("input", {
        className: "rt-input",
        style: { width: "60px" },
        placeholder: "\u7AEF\u53E3",
        value: port,
        onChange: (e) => setPort(e.target.value)
      }),
      h2(
        "select",
        {
          className: "rt-input",
          value: scope,
          onChange: (e) => setScope(e.target.value)
        },
        h2("option", { value: "" }, "\u5185\u5916\u7F51\u4E0D\u9650"),
        h2("option", { value: "external" }, "\u4EC5\u5916\u7F51\u8D44\u4EA7"),
        h2("option", { value: "internal" }, "\u4EC5\u5185\u7F51\u8D44\u4EA7")
      ),
      h2(
        "select",
        {
          className: "rt-input",
          value: prov,
          onChange: (e) => setProv(e.target.value),
          title: "\u6309\u7AEF\u53E3\u6765\u6E90\u8FC7\u6EE4\uFF08\u5217\u8868\u5DF2\u4E0D\u518D\u5355\u5217\u663E\u793A\uFF0C\u8BE6\u60C5\u91CC\u53EF\u89C1\uFF09"
        },
        h2("option", { value: "" }, "\u6765\u6E90\u4E0D\u9650"),
        h2("option", { value: "passive" }, "\u4EC5\u88AB\u52A8"),
        h2("option", { value: "active" }, "\u4EC5\u4E3B\u52A8")
      ),
      h2(
        "select",
        {
          className: "rt-input",
          value: priority,
          onChange: (e) => setPriority(e.target.value)
        },
        h2("option", { value: "" }, "\u6613\u6253\u6027\u4E0D\u9650"),
        h2("option", { value: "high" }, "\u6613\u6253\uFF08\u9AD8\uFF09"),
        h2("option", { value: "medium" }, "\u4E00\u822C\uFF08\u4E2D\uFF09"),
        h2("option", { value: "low" }, "\u96BE\u6253\uFF08\u4F4E\uFF09")
      ),
      h2(
        "select",
        {
          className: "rt-input",
          value: testStatus,
          onChange: (e) => setTestStatus(e.target.value)
        },
        h2("option", { value: "" }, "\u6D4B\u8BD5\u72B6\u6001\u4E0D\u9650"),
        h2("option", { value: "untested" }, "\u672A\u6D4B\u8BD5"),
        h2("option", { value: "testing" }, "\u6D4B\u8BD5\u4E2D"),
        h2("option", { value: "tested" }, "\u5DF2\u6D4B\u8BD5"),
        h2("option", { value: "blocked" }, "\u88AB\u5C01\u7981"),
        h2("option", { value: "abandoned" }, "\u5DF2\u653E\u5F03"),
        h2("option", { value: "no_surface" }, "\u65E0\u653B\u51FB\u9762")
      ),
      h2("div", { className: "rt-spacer" }),
      h2(
        "button",
        {
          className: "rt-btn",
          title: "\u91CD\u65B0\u62C9\u53D6\u5FEB\u7167\u4E0E\u5F53\u524D\u89C6\u56FE\u6570\u636E",
          onClick: () => {
            if (onRefresh) onRefresh();
          }
        },
        "\u5237\u65B0"
      ),
      h2(
        "button",
        {
          className: "rt-btn" + (view === "list" ? " rt-btn-primary" : ""),
          onClick: () => setView("list")
        },
        "\u5217\u8868"
      ),
      h2(
        "button",
        {
          className: "rt-btn" + (view === "timeline" ? " rt-btn-primary" : ""),
          title: "\u6309\u53D1\u73B0\u65F6\u95F4\u770B\u8D44\u4EA7\uFF08\u4EC0\u4E48\u65F6\u5019\u53D1\u73B0\u3001\u54EA\u5929\u6536\u4E86\u591A\u5C11\uFF09",
          onClick: () => setView("timeline")
        },
        "\u53D1\u73B0\u65F6\u95F4"
      ),
      h2(
        "button",
        {
          className: "rt-btn" + (view === "domain" ? " rt-btn-primary" : ""),
          onClick: () => setView("domain")
        },
        "\u57DF\u540D"
      ),
      h2(
        "button",
        {
          className: "rt-btn" + (view === "web" ? " rt-btn-primary" : ""),
          onClick: () => setView("web")
        },
        "Web"
      )
    );
    const tests = snapshot && snapshot.tests || {};
    const snapStats = snapshot && snapshot.stats || {};
    const noFilter = !testStatus && !priority && !scope && !prov && !assetState && !cidr;
    const conclItem = (key, label, value, active, onClick) => h2(
      "span",
      Object.assign(
        {
          key,
          className: "rt-concl-i" + (active ? " on" : ""),
          title: "\u70B9\u51FB\u7B5B\u9009 / \u518D\u70B9\u53D6\u6D88"
        },
        clickable(onClick, {
          label: "\u6309\u300C" + label + "\u300D\u7B5B\u9009\uFF08" + (value || 0) + "\uFF09",
          expanded: active
        })
      ),
      h2("b", null, String(value || 0)),
      h2("span", null, label)
    );
    const toggleTest = (v) => {
      setTestStatus((cur) => cur === v ? "" : v);
      setAssetState("");
    };
    const conclusion = h2(
      "div",
      { className: "rt-concl" },
      conclItem("all", "\u53F0\u8D44\u4EA7", snapStats.assets, noFilter, () => {
        setTestStatus("");
        setPriority("");
        setScope("");
        setProv("");
        setAssetState("");
        setCidr(null);
      }),
      conclItem(
        "live",
        "\u5B58\u6D3B",
        snapStats.liveAssets,
        assetState === "live",
        () => {
          setAssetState((v) => v === "live" ? "" : "live");
          setTestStatus("");
        }
      ),
      conclItem(
        "untested",
        "\u5F85\u6D4B",
        tests.untested,
        testStatus === "untested",
        () => toggleTest("untested")
      ),
      conclItem(
        "testing",
        "\u6D4B\u8BD5\u4E2D",
        tests.testing,
        testStatus === "testing",
        () => toggleTest("testing")
      ),
      conclItem(
        "tested",
        "\u5DF2\u6D4B",
        tests.tested,
        testStatus === "tested",
        () => toggleTest("tested")
      ),
      conclItem(
        "giveup",
        "\u653E\u5F03",
        (tests.abandoned || 0) + (tests.blocked || 0),
        testStatus === "abandoned,blocked",
        () => toggleTest("abandoned,blocked")
      ),
      h2("div", { className: "rt-spacer" }),
      h2(
        "select",
        {
          className: "rt-input",
          value: sort,
          onChange: (e) => setSort(e.target.value),
          title: "\u5217\u8868\u6392\u5E8F\u65B9\u5F0F"
        },
        h2("option", { value: "priority" }, "\u6392\u5E8F\uFF1A\u6613\u6253\u6027\u4F18\u5148"),
        h2("option", { value: "todo" }, "\u6392\u5E8F\uFF1A\u5F85\u6D4B\u4F18\u5148"),
        h2("option", { value: "discovered" }, "\u6392\u5E8F\uFF1A\u6700\u8FD1\u53D1\u73B0\u4F18\u5148"),
        h2("option", { value: "ports" }, "\u6392\u5E8F\uFF1A\u7AEF\u53E3\u591A\u4F18\u5148"),
        h2("option", { value: "ip" }, "\u6392\u5E8F\uFF1A\u6309 IP")
      )
    );
    const head = h2(
      "div",
      { className: "rt-row head" },
      h2("span", null, "IP"),
      h2("span", null, "\u6613\u6253"),
      h2("span", null, "\u6D4B\u8BD5\u72B6\u6001"),
      h2("span", null, "\u5F00\u653E\u7AEF\u53E3 / \u670D\u52A1"),
      h2("span", null, "\u6307\u7EB9")
    );
    const rowNodes = [];
    for (const it of state.items) {
      const openPorts = it.ports.filter((p) => p.state === "open");
      const portText = openPorts.map((p) => p.port + (p.service ? "/" + p.service : "")).join(", ") || "\u2014";
      const fpText = it.fingerprints.map(
        (f) => [f.vendor, f.product, f.version].filter(Boolean).join(" ")
      ).join(" / ") || "\u2014";
      const shownPorts = openPorts.slice(0, 3).map((p) => p.port + (p.service ? "/" + p.service : "")).join(", ");
      const morePorts = openPorts.length > 3 ? " +" + (openPorts.length - 3) : "";
      rowNodes.push(
        h2(
          "div",
          Object.assign(
            {
              key: "r" + it.id,
              className: "rt-row"
            },
            clickable(() => toggleRow(it.id), {
              label: "\u5C55\u5F00\u8D44\u4EA7 " + it.ip,
              expanded: openId === it.id
            })
          ),
          h2(
            "span",
            {
              className: "rt-mono",
              style: {
                display: "flex",
                alignItems: "baseline",
                gap: 4,
                flexWrap: "wrap"
              }
            },
            h2(
              "span",
              {
                className: "rt-scope rt-scope-" + (it.scope === "internal" ? "internal" : "external")
              },
              it.scope === "internal" ? "\u5185" : "\u5916"
            ),
            h2("span", {
              title: it.state === "live" ? "\u5B58\u6D3B" : String(it.state),
              style: {
                width: 7,
                height: 7,
                borderRadius: "50%",
                flex: "none",
                marginTop: 4,
                background: it.state === "live" ? "#10b981" : "#94a3b8"
              }
            }),
            h2(
              "span",
              { style: { overflow: "hidden", textOverflow: "ellipsis" } },
              it.ip
            ),
            /* 发现时间挂在 IP 下面一行：IP 列宽度有限，不另开列（列宽一改整表要跟着调） */
            h2(
              "span",
              {
                style: {
                  fontSize: 10.5,
                  color: "var(--dsw-alias-label-secondary)",
                  whiteSpace: "nowrap"
                },
                title: "\u53D1\u73B0\u65F6\u95F4\uFF1A" + (it.discovered_at ? fmt(it.discovered_at) : "\u672A\u8BB0\u5F55") + (it.last_seen ? "\n\u6700\u8FD1\u91C7\u96C6\uFF1A" + fmt(it.last_seen) : "")
              },
              it.discovered_at ? fmtShort(it.discovered_at) : "\u53D1\u73B0\u65F6\u95F4\u672A\u77E5"
            )
          ),
          h2(
            "span",
            null,
            h2(PriTag, { p: it.priority, title: it.potential || "" })
          ),
          h2(
            "span",
            null,
            h2(TestTag, { s: it.test_status }),
            it.blocked_count ? h2(
              "span",
              {
                className: "rt-tag",
                style: {
                  color: "#ef4444",
                  borderColor: "#ef444455",
                  marginLeft: 4
                }
              },
              "\u5C01" + it.blocked_count
            ) : null
          ),
          h2("span", { title: portText }, (shownPorts || "\u2014") + morePorts),
          h2(
            "span",
            { title: fpText },
            fpText.length > 30 ? fpText.slice(0, 30) + "\u2026" : fpText
          )
        )
      );
      if (openId !== it.id) continue;
      const d = detail && detail.id === it.id ? detail : null;
      const portRows = [];
      const fpRows = [];
      const obsRows = [];
      if (d) {
        for (const p of d.ports || []) {
          if (p.state !== "open") continue;
          portRows.push(
            h2(
              "div",
              { key: "p" + p.port, className: "rt-kv" },
              h2("b", { className: "rt-mono" }, p.port + "/" + p.proto),
              h2(
                "span",
                null,
                [p.service, p.product, p.version].filter(Boolean).join(" ") || "\u672A\u77E5\u670D\u52A1"
              ),
              p.url ? h2(
                "a",
                {
                  className: "rt-link",
                  href: p.url,
                  target: "_blank",
                  rel: "noreferrer",
                  title: p.url
                },
                p.title ? p.title : p.url
              ) : null,
              h2(ProvTag, { p: p.provenance })
            )
          );
        }
        for (const f of d.fingerprints || []) {
          fpRows.push(
            h2(
              "div",
              {
                key: "f" + (f.product || "") + (f.version || "") + (f.evidence || ""),
                className: "rt-kv"
              },
              h2("b", null, f.category || "\u2014"),
              h2(
                "span",
                null,
                [f.vendor, f.product, f.version].filter(Boolean).join(" ") + (f.evidence ? "\uFF08" + f.evidence + "\uFF09" : "")
              ),
              h2(ProvTag, { p: f.provenance })
            )
          );
        }
        for (const o of (d.observations || []).slice(0, 8)) {
          obsRows.push(
            h2(
              "div",
              {
                key: "o" + (o.attr || "") + (o.value || "") + (o.collected_at || ""),
                className: "rt-kv"
              },
              h2("b", null, o.attr || "\u2014"),
              h2(
                "span",
                null,
                (o.value || "") + " \xB7 " + (o.tool || "\u672A\u77E5\u5DE5\u5177") + " \xB7 " + fmt(o.collected_at)
              ),
              h2(ProvTag, { p: o.provenance })
            )
          );
        }
      }
      const all = showAll === it.id;
      const noteLines = d && d.test_notes ? d.test_notes.split("\n").filter(Boolean) : [];
      const inner = d ? h2(
        "div",
        null,
        /* 必读三行 */
        h2(
          "div",
          { className: "rt-kv" },
          h2("b", null, "\u6D4B\u8BD5"),
          h2(
            "span",
            null,
            h2(TestTag, { s: d.test_status }),
            d.blocked_count ? h2(
              "span",
              {
                className: "rt-tag",
                style: {
                  marginLeft: 6,
                  color: "#ef4444",
                  borderColor: "#ef444455"
                }
              },
              "\u88AB\u5C01 " + d.blocked_count + " \u6B21"
            ) : null,
            h2(
              "span",
              {
                style: {
                  marginLeft: 8,
                  color: "var(--dsw-alias-label-secondary)"
                }
              },
              (d.test_updated_at ? fmt(d.test_updated_at) : "\u672A\u6D4B\u8FC7") + (d.test_updated_by ? " \xB7 " + d.test_updated_by : "")
            )
          )
        ),
        h2(
          "div",
          { className: "rt-kv" },
          h2("b", null, "\u6613\u6253\u6027"),
          h2(
            "span",
            null,
            h2(PriTag, { p: d.priority }),
            h2(
              "span",
              { style: { marginLeft: 8 } },
              d.potential || "\u672A\u8BC4\u4F30"
            ),
            d.assess_reason ? h2(
              "span",
              {
                style: {
                  marginLeft: 8,
                  color: "var(--dsw-alias-label-secondary)"
                }
              },
              d.assess_reason
            ) : null
          )
        ),
        h2(
          "div",
          { className: "rt-kv" },
          h2("b", null, "\u653B\u51FB\u9762"),
          h2(
            "span",
            null,
            d.test_surface || (portRows.length ? "\u672A\u8BB0\u5F55\uFF08\u5F00\u653E\u7AEF\u53E3\u89C1\u4E0B\uFF09" : "\u65E0\u5F00\u653E\u7AEF\u53E3"),
            d.scope ? h2(
              "span",
              {
                className: "rt-scope rt-scope-" + (d.scope === "internal" ? "internal" : "external"),
                style: { marginLeft: 8 }
              },
              d.scope === "internal" ? "\u5185\u7F51\u8D44\u4EA7" : "\u5916\u7F51\u8D44\u4EA7"
            ) : null
          )
        ),
        h2(
          "span",
          Object.assign(
            { className: "rt-more" },
            clickable(() => setShowAll(all ? null : it.id), {
              label: all ? "\u6536\u8D77\u8D44\u4EA7\u8BE6\u60C5" : "\u5C55\u5F00\u8D44\u4EA7\u8BE6\u60C5",
              expanded: all
            })
          ),
          all ? "\u6536\u8D77\u5168\u90E8 \u25B2" : "\u5C55\u5F00\u5168\u90E8\uFF08\u7AEF\u53E3 \xB7 \u6307\u7EB9 \xB7 \u91C7\u96C6\u6EAF\u6E90 \xB7 \u6D4B\u8BD5\u8BB0\u5F55\uFF09\u25BC"
        ),
        all ? h2(
          "div",
          null,
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u4E3B\u673A\u540D"),
            h2(
              "span",
              null,
              (d.names || []).map((n) => n.name).join(", ") || "\u2014"
            )
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u53D1\u73B0\u65F6\u95F4"),
            h2(
              "span",
              {
                title: '\u672C\u6761\u8D44\u4EA7\u7B2C\u4E00\u6B21\u8FDB\u5165\u8D44\u4EA7\u5E93\u7684\u65F6\u523B\uFF08\u91CD\u590D\u91C7\u96C6\u53EA\u5237\u65B0"\u6700\u8FD1\u91C7\u96C6"\uFF09'
              },
              fmt(d.discovered_at)
            ),
            h2(
              "b",
              { style: { minWidth: 0, marginLeft: 8 } },
              "\u6700\u8FD1\u91C7\u96C6"
            ),
            h2("span", null, fmt(d.last_seen)),
            h2(
              "b",
              { style: { minWidth: 0, marginLeft: 8 } },
              "\u6570\u636E\u6E90\u9996\u89C1"
            ),
            h2("span", null, fmt(d.first_seen))
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "C \u6BB5"),
            h2("span", null, d.segment_cidr)
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u6613\u6253\u6027"),
            h2(
              "span",
              null,
              (d.priority || "\u672A\u8BC4\u4F30") + (d.potential ? " \xB7 \u9884\u671F\uFF1A" + d.potential : "") + (d.assess_reason ? " \xB7 \u4F9D\u636E\uFF1A" + d.assess_reason : "") + (d.assessed_at ? "\uFF08" + fmt(d.assessed_at) + "\uFF09" : "")
            )
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u6765\u6E90"),
            h2(
              "span",
              null,
              "\u88AB\u52A8\u7AEF\u53E3 " + (d.passive || 0) + " \xB7 \u4E3B\u52A8\u7AEF\u53E3 " + (d.active || 0)
            )
          ),
          h2(
            "div",
            { style: { margin: "6px 0 3px", fontWeight: 600 } },
            "\u5F00\u653E\u7AEF\u53E3 / \u670D\u52A1"
          ),
          h2("div", null, portRows.length ? portRows : "\u2014"),
          h2(
            "div",
            { style: { margin: "6px 0 3px", fontWeight: 600 } },
            "\u6307\u7EB9"
          ),
          h2("div", null, fpRows.length ? fpRows : "\u2014"),
          noteLines.length ? h2(Clip, {
            key: "notes",
            label: "\u6D4B\u8BD5\u8BB0\u5F55\uFF08" + noteLines.length + " \u6761\uFF09",
            text: noteLines.join("\n")
          }) : null,
          h2(
            "div",
            { style: { margin: "6px 0 3px", fontWeight: 600 } },
            "\u91C7\u96C6\u6EAF\u6E90\uFF08\u6700\u8FD1 8 \u6761\uFF09"
          ),
          h2("div", null, obsRows.length ? obsRows : "\u2014")
        ) : null
      ) : h2("div", null, "\u52A0\u8F7D\u4E2D\u2026");
      rowNodes.push(
        h2(
          "div",
          {
            key: "d" + it.id,
            className: "rt-row",
            style: { cursor: "default", gridTemplateColumns: "1fr" }
          },
          h2("div", { className: "rt-expand" }, inner)
        )
      );
    }
    const listPane = h2(
      "div",
      { className: "rt-table" },
      head,
      rowNodes,
      !state.loading && !state.items.length ? h2("div", { className: "rt-empty" }, "\u6CA1\u6709\u5339\u914D\u7684\u8D44\u4EA7") : null
    );
    const domainPane = h2(
      "div",
      { className: "rt-table" },
      domains === null ? h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026") : domains.length ? domains.map(
        (g) => h2(
          "div",
          { key: g.domain },
          h2(
            "div",
            {
              className: "rt-section",
              style: { padding: "8px 10px 4px" }
            },
            h2(
              "a",
              {
                className: "rt-link",
                href: "http://" + g.domain,
                target: "_blank",
                rel: "noreferrer"
              },
              g.domain
            ),
            h2(
              "span",
              { className: "rt-tag", style: { marginLeft: 8 } },
              g.count + " \u4E2A\u8D44\u4EA7"
            )
          ),
          g.assets.map(
            (a) => h2(
              "div",
              {
                key: String(g.domain) + "\0" + a.id + "\0" + a.ip,
                className: "rt-row",
                style: {
                  gridTemplateColumns: "150px 130px 70px 1fr",
                  cursor: "pointer"
                },
                onClick: () => {
                  setView("list");
                  setQ("");
                  setQApplied(a.ip);
                }
              },
              h2("span", { className: "rt-mono" }, a.ip),
              h2("span", { className: "rt-mono" }, a.segment),
              h2(
                "span",
                null,
                h2(
                  "span",
                  {
                    className: "rt-tag rt-tag-" + (a.state === "live" ? "live" : "dead")
                  },
                  a.state === "live" ? "\u5B58\u6D3B" : a.state
                )
              ),
              h2(
                "span",
                {
                  style: {
                    fontSize: 11,
                    color: "var(--dsw-alias-label-secondary)"
                  }
                },
                (a.names || []).join(", ")
              )
            )
          )
        )
      ) : h2(
        "div",
        { className: "rt-empty" },
        cidr ? "\u8BE5 C \u6BB5\u4E0B\u6682\u65E0\u57DF\u540D\uFF08\u5207\u6362\u5230\u300C\u5168\u90E8 C \u6BB5\u300D\u770B\u5168\u91CF\uFF09" : "\u6682\u65E0\u57DF\u540D\u6570\u636E\uFF08\u4FE1\u606F\u6536\u96C6\u9636\u6BB5\u4F1A\u5199\u5165\u57DF\u540D\uFF09"
      )
    );
    const webPane = h2(
      "div",
      { className: "rt-table" },
      h2(
        "div",
        {
          className: "rt-row head",
          style: { gridTemplateColumns: "1.6fr 1.2fr 130px 110px" }
        },
        h2("span", null, "URL\uFF08\u53EF\u70B9\u51FB\uFF09"),
        h2("span", null, "\u6807\u9898"),
        h2("span", null, "\u8D44\u4EA7"),
        h2("span", null, "\u670D\u52A1")
      ),
      (web || []).map((w) => {
        const url = w.url || "http" + (w.port === 443 || w.port === 8443 || w.port === 9443 ? "s" : "") + "://" + w.ip + (w.port === 80 || w.port === 443 ? "" : ":" + w.port);
        return h2(
          "div",
          {
            key: "w" + w.port_id,
            className: "rt-row",
            style: {
              gridTemplateColumns: "1.6fr 1.2fr 130px 110px",
              cursor: "default"
            }
          },
          h2(
            "a",
            {
              className: "rt-link rt-mono",
              href: url,
              target: "_blank",
              rel: "noreferrer",
              title: url
            },
            url
          ),
          h2("span", { title: w.title || "" }, w.title || "\u2014"),
          h2("span", { className: "rt-mono" }, w.ip + " \xB7 " + w.segment_cidr),
          h2(
            "span",
            { style: { fontSize: 11 } },
            [w.service, w.product, w.version].filter(Boolean).join(" ")
          )
        );
      }),
      web === null ? h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026") : !web.length ? h2(
        "div",
        { className: "rt-empty" },
        cidr ? "\u8BE5 C \u6BB5\u4E0B\u6682\u65E0 Web \u8D44\u4EA7" : "\u6682\u65E0 Web \u8D44\u4EA7\uFF08HTTP \u63A2\u6D4B\u540E\u4F1A\u5199\u5165 URL \u4E0E\u6807\u9898\uFF09"
      ) : null
    );
    let pane = listPane;
    if (view === "testing")
      pane = h2(TestingTab, { engagement: eng, refreshKey });
    else if (view === "domain") pane = domainPane;
    else if (view === "web") pane = webPane;
    else if (view === "timeline")
      pane = h2(DiscoveryView, { engagement: eng, refreshKey });
    return h2(
      "div",
      { className: "rt-split" },
      side,
      h2(
        "div",
        { className: "rt-main" },
        view === "testing" ? null : toolbar,
        conclusion,
        state.error ? h2("div", { className: "rt-err" }, state.error) : null,
        pane
      )
    );
  }
  function DiscoveryView(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [day, setDay] = import_react2.default.useState("");
    import_react2.default.useEffect(() => {
      if (!eng) return;
      setData(null);
      api({ op: "discoveryTimeline", engagement: eng, limit: 200 }).then(
        (r) => {
          if (!r || r.ok === false) setErr(r && r.error || "\u52A0\u8F7D\u5931\u8D25");
          else {
            setErr(null);
            setData(r);
          }
        },
        (e) => setErr(String(e && e.message || e))
      );
    }, [eng, refreshKey]);
    if (err)
      return h2(
        "div",
        { className: "rt-pane" },
        h2("div", { className: "rt-err" }, err)
      );
    if (!data) return h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026");
    const recent = (data.recent || []).filter(
      (a) => day === "" || String(a.discovered_at || "").slice(0, 10) === day
    );
    return h2(
      "div",
      { className: "rt-pane", style: { flex: 1, minHeight: 0 } },
      h2(
        "div",
        { className: "rt-card" },
        h2("h4", null, "\u8D44\u4EA7\u53D1\u73B0\u65F6\u95F4\u7EBF"),
        h2(
          "div",
          {
            style: { fontSize: 12, color: "var(--dsw-alias-label-secondary)" }
          },
          "\u5171 " + (data.span && data.span.total || 0) + " \u53F0 \xB7 \u6700\u65E9 " + (data.span && data.span.first ? fmt(data.span.first) : "\u2014") + " \xB7 \u6700\u8FD1 " + (data.span && data.span.last ? fmt(data.span.last) : "\u2014") + '\uFF08\u53D1\u73B0\u65F6\u95F4 = \u7B2C\u4E00\u6B21\u8FDB\u5165\u8D44\u4EA7\u5E93\u7684\u65F6\u523B\uFF1B\u91CD\u590D\u91C7\u96C6\u53EA\u5237\u65B0"\u6700\u8FD1\u91C7\u96C6"\uFF09'
        )
      ),
      (data.days || []).length === 0 ? h2("div", { className: "rt-empty" }, "\u8FD8\u6CA1\u6709\u8D44\u4EA7\u3002") : null,
      h2(
        "div",
        { className: "rt-card" },
        h2(
          "h4",
          null,
          "\u6309\u5929\u7EDF\u8BA1",
          day ? h2(
            "span",
            Object.assign(
              {
                className: "rt-tag",
                style: { marginLeft: 6, cursor: "pointer" }
              },
              clickable(() => setDay(""), {
                label: "\u6E05\u9664\u6309\u5929\u7B5B\u9009\uFF1A" + day
              })
            ),
            "\u6E05\u9664\u7B5B\u9009\uFF1A" + day
          ) : null
        ),
        h2(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: 8 } },
          (data.days || []).map(
            (d) => h2(
              "div",
              Object.assign(
                {
                  key: d.day,
                  className: "rt-seg" + (day === d.day ? " on" : ""),
                  style: { marginBottom: 0, cursor: "pointer" },
                  title: d.day + "\uFF1A\u65B0\u589E " + d.assets + " \u53F0\uFF08\u5185\u7F51 " + d.internal + " / \u5916\u7F51 " + d.external + "\uFF09"
                },
                clickable(() => setDay(day === d.day ? "" : d.day), {
                  label: "\u7B5B\u9009 " + d.day + " \u53D1\u73B0\u7684\u8D44\u4EA7",
                  expanded: day === d.day
                })
              ),
              h2("div", { className: "rt-seg-cidr" }, d.day),
              h2(
                "div",
                { className: "rt-seg-meta" },
                d.assets + " \u53F0 \xB7 \u5185 " + d.internal + " / \u5916 " + d.external
              )
            )
          )
        )
      ),
      h2(
        "div",
        { className: "rt-card" },
        h2(
          "h4",
          null,
          day ? day + " \u53D1\u73B0\u7684\u8D44\u4EA7\uFF08" + recent.length + "\uFF09" : "\u6700\u8FD1\u53D1\u73B0\u7684\u8D44\u4EA7\uFF08" + recent.length + "\uFF09"
        ),
        recent.length === 0 ? h2("div", { className: "rt-empty" }, "\u8FD9\u4E00\u5929\u6CA1\u6709\u65B0\u589E\u8D44\u4EA7\u3002") : null,
        recent.map(
          (a) => h2(
            "div",
            { key: a.id, className: "rt-kv" },
            h2(
              "b",
              { className: "rt-mono", style: { minWidth: 110 } },
              h2(
                "span",
                {
                  className: "rt-scope rt-scope-" + (a.scope === "internal" ? "internal" : "external"),
                  style: { marginRight: 4 }
                },
                a.scope === "internal" ? "\u5185" : "\u5916"
              ),
              a.ip
            ),
            h2(
              "span",
              {
                style: {
                  minWidth: 132,
                  fontSize: 11.5,
                  color: "var(--dsw-alias-label-secondary)"
                }
              },
              a.discovered_at ? fmt(a.discovered_at) : "\u65F6\u95F4\u672A\u77E5"
            ),
            h2(
              "span",
              { style: { flex: 1 } },
              (a.primary_name || "\u2014") + (a.open_ports ? " \xB7 " + a.open_ports + " \u7AEF\u53E3" : "")
            ),
            h2(PriTag, { p: a.priority })
          )
        )
      )
    );
  }
  function PromptsTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [roles, setRoles] = import_react2.default.useState([]);
    const [active, setActive] = import_react2.default.useState(null);
    const [draft, setDraft] = import_react2.default.useState("");
    const [msg, setMsg] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    import_react2.default.useEffect(() => {
      api(eng ? { op: "prompts", engagement: eng } : { op: "prompts" }).then(
        (r) => {
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u8BFB\u53D6\u5931\u8D25" });
            return;
          }
          setRoles(r.roles || []);
          if (r.roles && r.roles.length)
            setActive((cur2) => cur2 || r.roles[0].role);
          if (r.builtin)
            setMsg({
              ok: "\u5F53\u524D\u4E3A\u5185\u7F6E\u9ED8\u8BA4\u63D0\u793A\u8BCD\uFF08\u521B\u5EFA\u9776\u6807\u540E\u53EF\u6309\u9776\u6807\u4FDD\u5B58\u4FEE\u6539\uFF09"
            });
        },
        (e) => setMsg({ err: String(e && e.message || e) })
      );
    }, [eng, refreshKey]);
    import_react2.default.useEffect(() => {
      const r = roles.find((x) => x.role === active);
      if (r) setDraft(r.content || "");
    }, [active, roles]);
    const save = () => {
      if (!eng) {
        setMsg({ err: "\u8BF7\u5148\u521B\u5EFA\u9776\u6807\uFF0C\u518D\u4FDD\u5B58\u63D0\u793A\u8BCD" });
        return;
      }
      setBusy(true);
      setMsg(null);
      api({
        op: "savePrompt",
        engagement: eng,
        role: active,
        content: draft
      }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u4FDD\u5B58\u5931\u8D25" });
            return;
          }
          setRoles(
            (list) => list.map(
              (x) => x.role === active ? Object.assign({}, x, {
                content: draft,
                updated_at: (/* @__PURE__ */ new Date()).toISOString()
              }) : x
            )
          );
          setMsg({ ok: "\u5DF2\u4FDD\u5B58" });
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const reset = (all) => {
      if (!eng) {
        setMsg({ err: "\u8BF7\u5148\u521B\u5EFA\u9776\u6807\uFF0C\u518D\u6062\u590D\u9ED8\u8BA4\u63D0\u793A\u8BCD" });
        return;
      }
      setBusy(true);
      setMsg(null);
      api({
        op: "resetPrompts",
        engagement: eng,
        role: all ? void 0 : active
      }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u6062\u590D\u5931\u8D25" });
            return;
          }
          setMsg({ ok: "\u5DF2\u6062\u590D\u5185\u7F6E\u9ED8\u8BA4\uFF1A" + (r.reset || []).join("\u3001") });
          api({ op: "prompts", engagement: eng }).then(
            (rr) => {
              if (rr && rr.ok) {
                setRoles(rr.roles || []);
                const cur2 = (rr.roles || []).find((x) => x.role === active);
                if (cur2) setDraft(cur2.content || "");
              }
            },
            () => {
            }
          );
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const cur = roles.find((x) => x.role === active);
    const items = roles.map(
      (r) => h2(
        "div",
        Object.assign(
          {
            key: r.role,
            className: "rt-item" + (active === r.role ? " on" : "")
          },
          clickable(
            () => {
              setActive(r.role);
              setMsg(null);
            },
            {
              label: "\u67E5\u770B\u300C" + r.title + "\u300D\u63D0\u793A\u8BCD",
              expanded: active === r.role
            }
          )
        ),
        h2("div", { className: "rt-item-name" }, r.title),
        h2(
          "div",
          { className: "rt-item-desc" },
          (r.content || "").replace(/[#*`]/g, "").slice(0, 60) || "\uFF08\u7A7A\uFF09"
        )
      )
    );
    return h2(
      "div",
      { className: "rt-split" },
      h2("div", { className: "rt-list" }, items),
      h2(
        "div",
        { className: "rt-main" },
        h2(
          "div",
          { className: "rt-toolbar" },
          h2("span", { style: { fontWeight: 600 } }, cur ? cur.title : "\u63D0\u793A\u8BCD"),
          h2(
            "span",
            { className: "rt-tag" },
            "\u66F4\u65B0 " + fmt(cur && cur.updated_at)
          ),
          h2("div", { className: "rt-spacer" }),
          h2(
            "button",
            {
              className: "rt-btn",
              disabled: busy || !active,
              title: "\u628A\u5F53\u524D\u89D2\u8272\u6062\u590D\u6210\u5185\u7F6E\u6700\u65B0\u7248\u63D0\u793A\u8BCD",
              onClick: () => reset(false)
            },
            "\u6062\u590D\u9ED8\u8BA4\u4E3A\u5F53\u524D"
          ),
          h2(
            "button",
            {
              className: "rt-btn",
              disabled: busy,
              title: "\u56DB\u4E2A\u89D2\u8272\u5168\u90E8\u6062\u590D\u6210\u5185\u7F6E\u6700\u65B0\u7248\u63D0\u793A\u8BCD",
              onClick: () => reset(true)
            },
            "\u5168\u90E8\u6062\u590D\u9ED8\u8BA4"
          ),
          h2(
            "button",
            {
              className: "rt-btn rt-btn-primary",
              disabled: busy || !active,
              onClick: save
            },
            busy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58"
          )
        ),
        msg ? h2(
          "div",
          { className: msg.err ? "rt-err" : "rt-foot" },
          msg.err || msg.ok
        ) : null,
        h2(
          "div",
          { className: "rt-pane" },
          h2("textarea", {
            className: "rt-textarea",
            value: draft,
            spellCheck: false,
            onChange: (e) => setDraft(e.target.value),
            placeholder: "\u8BE5\u89D2\u8272\u7684\u7CFB\u7EDF\u63D0\u793A\u8BCD\uFF08Markdown\uFF09"
          }),
          h2(
            "div",
            {
              style: {
                fontSize: 11,
                color: "var(--dsw-alias-label-secondary)",
                marginTop: 6
              }
            },
            "\u4FDD\u5B58\u540E\u5199\u5165 agents/" + (active || "role") + ".md\u3002\u5B50\u4F1A\u8BDD\u4EFB\u52A1\u7B2C\u4E00\u884C\u5199 redteamRole: recon\u3001assess\u3001vuln-scan\u3001exploit \u6216 internal \u540E\uFF0C\u5BF9\u5E94\u6587\u4EF6\u8FDB\u5165\u7CFB\u7EDF\u63D0\u793A\u8BCD\u3002"
          )
        )
      )
    );
  }
  function SkillsTab(props) {
    const refreshKey = props.refreshKey || 0;
    const [items, setItems] = import_react2.default.useState([]);
    const [meta, setMeta] = import_react2.default.useState({});
    const [err, setErr] = import_react2.default.useState(null);
    const [q, setQ] = import_react2.default.useState("");
    const [srcOnly, setSrcOnly] = import_react2.default.useState(false);
    const [active, setActive] = import_react2.default.useState(null);
    const [detail, setDetail] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [brokenOnly, setBrokenOnly] = import_react2.default.useState(false);
    const load = (force) => {
      setBusy(true);
      api({ op: "skillCatalog", refresh: force === true }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setMeta(r || {});
          setItems(r.items || []);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [refreshKey]);
    const open = (skill) => {
      const name2 = skill && skill.name;
      const key = (skill && skill.library ? skill.library : "redteam") + ":" + name2;
      if (active === key) {
        setActive(null);
        setDetail(null);
        return;
      }
      setActive(key);
      setDetail(null);
      api({
        op: "skillRead",
        name: name2,
        library: skill.library || "redteam"
      }).then(
        (r) => {
          if (r && r.ok) setDetail(r);
          else setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
        },
        (e) => setErr(String(e && e.message || e))
      );
    };
    const needle = q.trim().toLowerCase();
    let filtered = needle ? items.filter(
      (s) => (s.name + " " + s.description + " " + s.whenToUse).toLowerCase().indexOf(needle) >= 0
    ) : items;
    if (srcOnly)
      filtered = filtered.filter(
        (s) => s.library !== "official" && s.fromPlugin === true
      );
    if (brokenOnly)
      filtered = filtered.filter(
        (s) => s.library !== "official" && (s.availability === "broken" || s.availability === "unknown")
      );
    const dirs = (meta.byDir || []).filter((d) => d.n > 0).slice(0, 6);
    const availSummary = meta.availability ? meta.availability.summary : null;
    const needRestart = err !== null && String(err).indexOf("unknown op") >= 0;
    const renderSkill = (s) => h2(
      "div",
      Object.assign(
        {
          key: (s.library || "redteam") + ":" + s.name,
          className: "rt-item" + (active === (s.library || "redteam") + ":" + s.name ? " on" : "")
        },
        clickable(() => open(s), {
          label: "\u67E5\u770B\u6280\u80FD " + s.name,
          expanded: active === (s.library || "redteam") + ":" + s.name
        })
      ),
      h2(
        "div",
        { className: "rt-item-name" },
        s.name,
        s.modelInvocable === false ? h2(
          "span",
          { className: "rt-tag", style: { marginLeft: 6 } },
          "\u4EC5\u4EBA\u5DE5"
        ) : null,
        s.library === "official" ? h2(
          "span",
          {
            className: "rt-tag",
            style: { marginLeft: 6 },
            title: "\u5B98\u65B9\u6280\u80FD\u76EE\u5F55\uFF0C\u4E0D\u6309\u7EA2\u961F\u5DE5\u5177\u8DEF\u5F84\u68C0\u67E5"
          },
          "\u5B98\u65B9"
        ) : h2(
          "span",
          {
            className: "rt-avail rt-avail-" + (s.availability || "unknown"),
            style: { marginLeft: 6 },
            title: s.availability === "available" ? "\u53EF\u7528\uFF1A\u6280\u80FD\u6B63\u6587\u53EF\u4EE5\u52A0\u8F7D\u3002\u7F3A\u7684\u5916\u90E8\u5DE5\u5177\u6216\u5BC6\u94A5\u8BB0\u5728\u8BE6\u60C5\u91CC\uFF0C\u4E0D\u963B\u6B62\u8C03\u7528\u3002" : (s.problems || []).join("\n") || "\u672A\u77E5"
          },
          s.availability === "available" ? "\u53EF\u7528" : s.availability === "broken" ? "\u4E0D\u53EF\u7528" : "\u672A\u77E5"
        ),
        h2(
          "div",
          { className: "rt-item-desc" },
          s.description || "\uFF08\u65E0\u63CF\u8FF0\uFF09"
        ),
        h2(
          "div",
          { className: "rt-kb-sub" },
          [
            s.source ? "\u6765\u6E90 " + s.source : null,
            s.fromPlugin ? "\u672C\u63D2\u4EF6\u81EA\u5E26" : null,
            s.provider ? s.provider : null,
            s.dir ? s.dir : null
          ].filter(Boolean).join(" \xB7 ")
        ),
        (s.problems || []).length > 0 && s.availability !== "available" && s.library !== "official" ? h2(
          "div",
          {
            className: "rt-kb-sub",
            style: {
              color: "var(--dsw-alias-state-warn-primary, #f59e0b)"
            }
          },
          "\u26A0 " + String(s.problems[0]).slice(0, 60)
        ) : null
      )
    );
    const redteamRows = filtered.filter((s) => s.library !== "official").map(renderSkill);
    const officialRows = filtered.filter((s) => s.library === "official").map(renderSkill);
    const listItems = [];
    if (redteamRows.length > 0) {
      listItems.push(
        h2(
          "div",
          {
            key: "head-redteam",
            className: "rt-kb-sub",
            style: { margin: "8px 0 4px", fontWeight: 600 }
          },
          "\u7EA2\u961F\u6280\u80FD"
        )
      );
      listItems.push.apply(listItems, redteamRows);
    }
    if (officialRows.length > 0) {
      listItems.push(
        h2(
          "div",
          {
            key: "head-official",
            className: "rt-kb-sub",
            style: { margin: "8px 0 4px", fontWeight: 600 }
          },
          "\u5B98\u65B9\u6280\u80FD"
        )
      );
      listItems.push.apply(listItems, officialRows);
    }
    return h2(
      "div",
      { className: "rt-split" },
      h2(
        "div",
        { className: "rt-list" },
        h2("input", {
          className: "rt-input",
          style: { width: "100%", marginBottom: 8, boxSizing: "border-box" },
          placeholder: "\u8FC7\u6EE4\u6280\u80FD",
          value: q,
          onChange: (e) => setQ(e.target.value)
        }),
        h2(
          "label",
          {
            className: "rt-kb-check",
            style: { display: "flex", margin: "0 0 6px" }
          },
          h2("input", {
            type: "checkbox",
            checked: srcOnly,
            onChange: (e) => setSrcOnly(e.target.checked)
          }),
          "\u53EA\u770B\u672C\u63D2\u4EF6\u81EA\u5E26\uFF08" + (meta.fromPlugin || 0) + " \u4E2A\uFF09"
        ),
        availSummary && (availSummary.broken > 0 || availSummary.unknown > 0) ? h2(
          "label",
          {
            className: "rt-kb-check",
            style: { display: "flex", margin: "0 0 8px" },
            title: "\u53EA\u770B\u6709\u660E\u786E\u7F3A\u53E3\uFF08\u7F3A key / \u7F3A\u672C\u673A\u8DEF\u5F84 / \u57FA\u7840\u8BBE\u65BD\u8FD8\u662F\u5360\u4F4D\u7B26\uFF09\u6216\u5224\u4E0D\u4E86\u53EF\u7528\u6027\u7684\u6280\u80FD"
          },
          h2("input", {
            type: "checkbox",
            checked: brokenOnly,
            onChange: (e) => setBrokenOnly(e.target.checked)
          }),
          "\u53EA\u770B\u4E0D\u53EF\u7528/\u672A\u77E5\uFF08" + ((availSummary.broken || 0) + (availSummary.unknown || 0)) + " \u4E2A\uFF09"
        ) : null,
        availSummary ? h2(
          "div",
          {
            style: {
              display: "flex",
              gap: 4,
              flexWrap: "wrap",
              marginBottom: 6
            }
          },
          h2(
            "span",
            { className: "rt-avail rt-avail-available" },
            "\u53EF\u7528 " + (availSummary.available || 0)
          ),
          availSummary.broken > 0 ? h2(
            "span",
            { className: "rt-avail rt-avail-broken" },
            "\u4E0D\u53EF\u7528 " + availSummary.broken
          ) : null,
          availSummary.unknown > 0 ? h2(
            "span",
            { className: "rt-avail rt-avail-unknown" },
            "\u672A\u77E5 " + availSummary.unknown
          ) : null,
          h2(
            "span",
            Object.assign(
              {
                className: "rt-tag",
                style: { cursor: "pointer" },
                title: "\u6280\u80FD\u6B63\u6587\u6216\u73AF\u5883\u53D8\u91CF\u521A\u6539\u8FC7\uFF1F\u70B9\u8FD9\u91CC\u8DF3\u8FC7 30 \u79D2\u7F13\u5B58\u91CD\u67E5"
              },
              clickable(() => load(true), { label: "\u91CD\u65B0\u68C0\u67E5\u6280\u80FD\u53EF\u7528\u6027" })
            ),
            "\u91CD\u67E5\u53EF\u7528\u6027"
          )
        ) : null,
        h2(
          "div",
          {
            style: {
              fontSize: 11,
              color: "var(--dsw-alias-label-secondary)",
              marginBottom: 6
            }
          },
          "\u7EA2\u961F " + (meta.libraries && meta.libraries.redteam || 0) + " \xB7 \u5B98\u65B9 " + (meta.libraries && meta.libraries.official || 0),
          items.length > 100 ? h2(
            "div",
            { style: { marginTop: 3 } },
            "\uFF08\u6280\u80FD\u591A\u6765\u81EA\u5176\u5B83\u63D2\u4EF6\u6CE8\u518C\u7684\u6839\u6216\u4F60\u81EA\u5DF1\u7684\u6280\u80FD\u76EE\u5F55\uFF1B\u672C\u63D2\u4EF6\u53EA\u81EA\u5E26 " + (meta.fromPlugin || 0) + " \u4E2A\uFF09"
          ) : null
        ),
        listItems
      ),
      h2(
        "div",
        { className: "rt-main" },
        h2(
          "div",
          { className: "rt-toolbar" },
          h2(
            "span",
            { style: { fontWeight: 600 } },
            detail ? detail.name : "\u6280\u80FD\u76EE\u5F55\uFF08DSH \u539F\u751F\uFF09"
          ),
          h2("div", { className: "rt-spacer" }),
          h2(
            "button",
            { className: "rt-btn", disabled: busy, onClick: () => load(true) },
            busy ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
          )
        ),
        err ? needRestart ? h2(
          "div",
          { className: "rt-empty" },
          "\u8BE5\u6A21\u5757\u7684\u5BBF\u4E3B\u4EE3\u7801\u5DF2\u66F4\u65B0\uFF0C\u9700\u91CD\u542F\u4E00\u6B21\u5F53\u524D\u5BBF\u4E3B\uFF08\u5B98\u65B9 exe / \u793E\u533A\u7248 / dsh web\uFF09\u540E\u751F\u6548"
        ) : h2("div", { className: "rt-err" }, err) : null,
        detail ? h2(
          "div",
          { className: "rt-pane" },
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u63CF\u8FF0"),
            h2("span", null, detail.description || "\u2014")
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u4F55\u65F6\u4F7F\u7528"),
            h2("span", null, detail.whenToUse || "\u2014")
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u6765\u6E90"),
            h2(
              "span",
              null,
              (detail.provider || "\u2014") + " / " + (detail.source || "\u2014")
            )
          ),
          (() => {
            const s2 = items.find(
              (x) => (x.library || "redteam") + ":" + x.name === active
            );
            if (!s2) return null;
            if (s2.library === "official") {
              return h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u7C7B\u578B"),
                h2(
                  "span",
                  null,
                  "\u5B98\u65B9\u6280\u80FD\u3002\u7531\u5BBF\u4E3B\u6309\u4EFB\u52A1\u8C03\u7528\uFF0C\u4E0D\u6309\u7EA2\u961F\u5DE5\u5177\u8DEF\u5F84\u68C0\u67E5\u3002"
                )
              );
            }
            const avail = s2.availability || "unknown";
            return h2(
              "div",
              null,
              h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u53EF\u7528\u6027"),
                h2(
                  "span",
                  { className: "rt-avail rt-avail-" + avail },
                  avail === "available" ? "\u53EF\u7528" : avail === "broken" ? "\u4E0D\u53EF\u7528\uFF08\u6709\u660E\u786E\u7F3A\u53E3\uFF09" : "\u672A\u77E5\uFF08\u6B63\u6587\u8BFB\u4E0D\u5230\uFF09"
                )
              ),
              (s2.problems || []).length > 0 ? h2(
                "div",
                { className: "rt-kv" },
                h2(
                  "b",
                  null,
                  avail === "available" ? "\u672A\u88C5\u4E0A\u7684\u5916\u90E8\u5DE5\u5177" : "\u7F3A\u53E3"
                ),
                h2(
                  "span",
                  null,
                  s2.problems.map(
                    (x, i) => h2("div", { key: "p" + i }, "\xB7 " + x)
                  )
                )
              ) : null,
              (s2.needs_user || []).length > 0 ? h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u9700\u8981\u4F60\u63D0\u4F9B"),
                h2(
                  "span",
                  {
                    style: {
                      color: "var(--dsw-alias-state-warn-primary, #f59e0b)"
                    }
                  },
                  s2.needs_user.map(
                    (x, i) => h2("div", { key: "n" + i }, "\xB7 " + x)
                  )
                )
              ) : null
            );
          })(),
          detail.path ? h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u6587\u4EF6"),
            h2(
              "span",
              {
                className: "rt-mono",
                style: { wordBreak: "break-all" }
              },
              detail.path
            )
          ) : null,
          h2(
            "pre",
            {
              className: "rt-md",
              style: {
                border: "1px solid var(--dsw-alias-border-l1)",
                borderRadius: 6,
                maxHeight: "52vh"
              }
            },
            detail.content || "\uFF08\u7A7A\uFF09"
          )
        ) : h2(
          "div",
          { className: "rt-pane" },
          h2(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--dsw-alias-label-secondary)",
                marginBottom: 8
              }
            },
            meta.note || "\u6280\u80FD\u7531 DSH \u539F\u751F skill \u4F53\u7CFB\u7BA1\u7406\uFF0C\u7EA2\u961F\u667A\u80FD\u4F53\u901A\u8FC7 skill \u5DE5\u5177\u8C03\u7528\u3002"
          ),
          availSummary ? h2(
            "div",
            {
              style: {
                fontSize: 12,
                marginBottom: 8,
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
                alignItems: "center"
              }
            },
            h2(
              "span",
              { className: "rt-avail rt-avail-available" },
              "\u53EF\u7528 " + (availSummary.available || 0)
            ),
            availSummary.broken > 0 ? h2(
              "span",
              { className: "rt-avail rt-avail-broken" },
              "\u4E0D\u53EF\u7528 " + availSummary.broken
            ) : null,
            availSummary.unknown > 0 ? h2(
              "span",
              { className: "rt-avail rt-avail-unknown" },
              "\u672A\u77E5 " + availSummary.unknown
            ) : null,
            h2(
              "span",
              { style: { color: "var(--dsw-alias-label-secondary)" } },
              "\uFF08" + (meta.availability && meta.availability.cached ? "\u7F13\u5B58\u4E8E " : "\u68C0\u67E5\u4E8E ") + (meta.availability && meta.availability.checked_at ? fmt(meta.availability.checked_at) : "\u2014") + "\uFF09"
            )
          ) : null,
          meta.availability && (meta.availability.broken || []).length > 0 ? h2(
            "div",
            { className: "rt-hint" },
            h2(
              "div",
              { style: { fontWeight: 600, marginBottom: 4 } },
              "\u73B0\u5728\u8DD1\u4E0D\u8D77\u6765\u7684\u6280\u80FD\uFF1A"
            ),
            meta.availability.broken.slice(0, 12).map(
              (b) => h2(
                "div",
                { key: b.name },
                "\xB7 " + b.name + (b.problems && b.problems.length ? " \u2014 " + b.problems[0] : "")
              )
            )
          ) : null,
          (meta.byDir || []).slice(0, 6).map(
            (d) => h2(
              "div",
              {
                key: d.key,
                className: "rt-mono",
                style: {
                  fontSize: 11,
                  marginBottom: 2,
                  overflowWrap: "anywhere"
                }
              },
              d.n + " \u4E2A \xB7 " + d.key
            )
          ),
          (meta.byDir || []).length > 6 ? h2(
            "div",
            {
              style: {
                fontSize: 11,
                color: "var(--dsw-alias-label-secondary)"
              }
            },
            "\u2026\u53E6\u6709 " + ((meta.byDir || []).length - 6) + " \u4E2A\u76EE\u5F55\uFF08\u5171 " + items.length + " \u4E2A\u6280\u80FD\uFF09"
          ) : null,
          h2("div", { className: "rt-empty" }, "\u5DE6\u4FA7\u9009\u62E9\u6280\u80FD\u67E5\u770B\u5185\u5BB9")
        )
      )
    );
  }
  const SEV_LABEL = {
    critical: "\u4E25\u91CD",
    high: "\u9AD8\u5371",
    medium: "\u4E2D\u5371",
    low: "\u4F4E\u5371",
    info: "\u4FE1\u606F"
  };
  const STATUS_LABEL = {
    candidate: "\u5F85\u9A8C\u8BC1",
    confirmed: "\u5DF2\u786E\u8BA4",
    "false-positive": "\u8BEF\u62A5",
    exploited: "\u5DF2\u5229\u7528",
    fixed: "\u5DF2\u4FEE\u590D"
  };
  const sevClass = (s) => "rt-sev rt-sev-" + (SEV_LABEL[s] ? s : "info");
  function targetKeyOf(v) {
    const t = String(v.target || "").trim();
    if (t !== "") {
      const url = /^([a-z][a-z0-9+.-]*:\/\/[^/?#\s]+)/i.exec(t);
      if (url) return url[1];
      const head = /^([^\s/?#]+)/.exec(t);
      if (head) return head[1];
      return t;
    }
    return v.asset_ip || "(\u672A\u6307\u5B9A\u76EE\u6807)";
  }
  function HttpBlock(props) {
    const text = String(props.text || "");
    if (!text) return null;
    const lines = text.split(/\r?\n/);
    const nodes = lines.map((ln, i) => {
      let cls = null;
      if (i === 0 && /^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH|TRACE)\s/.test(ln))
        cls = "rt-hl-req";
      else if (i === 0 && /^HTTP\//.test(ln)) cls = "rt-hl-res";
      else if (/^[A-Za-z0-9-]+:/.test(ln)) {
        const name2 = ln.split(":")[0].toLowerCase();
        if (name2 === "host" || name2 === "cookie" || name2 === "authorization" || name2 === "content-type")
          cls = "rt-hl-req";
      }
      return h2(
        "div",
        { key: "l" + i, className: cls || void 0 },
        ln === "" ? "\xA0" : ln
      );
    });
    return h2(
      "pre",
      { className: "rt-evi-body" + (props.compact ? " req" : "") },
      nodes
    );
  }
  function detailEvidence(v) {
    const evi = String(v.evidence || "").trim();
    const looksHttp = /^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH|HTTP\/)/m.test(evi) || /\n[A-Za-z-]+: /.test(evi);
    const blocks = [];
    if (evi) {
      blocks.push(
        h2(
          "div",
          { key: "ev", className: "rt-evi" },
          h2(
            "div",
            { className: "rt-evi-head" },
            "\u8BC1\u636E\u6458\u8981",
            h2("span", { className: "rt-tag" }, looksHttp ? "\u539F\u59CB\u62A5\u6587" : "\u6587\u672C"),
            h2("div", { className: "rt-spacer" }),
            h2(
              "button",
              {
                className: "rt-btn",
                style: { padding: "0 6px", fontSize: 11 },
                onClick: (e) => {
                  e.stopPropagation();
                  copyText(evi);
                }
              },
              "\u590D\u5236"
            )
          ),
          looksHttp ? h2(HttpBlock, { text: evi }) : h2("pre", { className: "rt-evi-body" }, evi)
        )
      );
    }
    const http = v.http_evidence || [];
    for (const e of http) {
      blocks.push(
        h2(
          "div",
          { key: "h" + e.id, className: "rt-evi" },
          h2(
            "div",
            { className: "rt-evi-head" },
            e.label || "HTTP \u8BC1\u636E",
            h2(
              "span",
              { className: "rt-tag" },
              (e.method || "") + " " + (e.status === null || e.status === void 0 ? "" : e.status)
            ),
            h2("div", { className: "rt-spacer" }),
            h2(
              "span",
              {
                style: {
                  fontWeight: 400,
                  color: "var(--dsw-alias-label-secondary)"
                }
              },
              fmt(e.captured_at || e.created_at)
            )
          ),
          e.request ? h2(
            "div",
            null,
            h2(
              "div",
              { className: "rt-evi-head", style: { borderTop: "none" } },
              "\u25B8 \u8BF7\u6C42\uFF08\u53EF\u76F4\u63A5\u7C98\u8FDB Burp Repeater\uFF09"
            ),
            h2(HttpBlock, { text: e.request, compact: true })
          ) : null,
          e.response ? h2(
            "div",
            null,
            h2("div", { className: "rt-evi-head" }, "\u25B8 \u54CD\u5E94"),
            h2(HttpBlock, { text: e.response })
          ) : null,
          e.note ? h2(
            "pre",
            { className: "rt-evi-body", style: { maxHeight: 80 } },
            e.note
          ) : null
        )
      );
    }
    if (blocks.length === 0) {
      blocks.push(
        h2(
          "div",
          { key: "none", className: "rt-kv" },
          h2("b", null, "\u8BC1\u636E"),
          h2(
            "span",
            { style: { color: "var(--dsw-alias-state-error-primary)" } },
            "\u7F3A\u5931 \u2014\u2014 \u672A\u9A8C\u8BC1/\u65E0\u8BC1\u636E\u7684\u6F0F\u6D1E\u4E0D\u8BA1\u5165\u62A5\u544A\uFF0C\u8BF7\u8865 redteam_http_evidence_add"
          )
        )
      );
    }
    return h2("div", { key: "eviwrap" }, blocks);
  }
  function FindingsTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [sev, setSev] = import_react2.default.useState("");
    const [status, setStatus] = import_react2.default.useState("");
    const [q, setQ] = import_react2.default.useState("");
    const [qApplied, setQApplied] = import_react2.default.useState("");
    const [state, setState] = import_react2.default.useState({
      loading: false,
      error: null,
      total: 0,
      items: [],
      stats: null
    });
    const [creds, setCreds] = import_react2.default.useState([]);
    const [accesses, setAccesses] = import_react2.default.useState([]);
    const [files, setFiles] = import_react2.default.useState([]);
    const [openId, setOpenId] = import_react2.default.useState(null);
    const [msg, setMsg] = import_react2.default.useState(null);
    const [subTab, setSubTab] = import_react2.default.useState("vulns");
    const [grouped, setGrouped] = import_react2.default.useState(true);
    const collapse = useCollapse("findings:" + eng);
    const load = () => {
      if (!eng) return;
      api({
        op: "vulns",
        engagement: eng,
        severity: sev || void 0,
        status: status || void 0,
        q: qApplied || void 0,
        limit: 200
      }).then(
        (r) => {
          if (!r || r.ok === false) {
            setState({
              loading: false,
              error: r && r.error || "\u67E5\u8BE2\u5931\u8D25",
              total: 0,
              items: [],
              stats: null
            });
            return;
          }
          setState({
            loading: false,
            error: null,
            total: r.total,
            items: r.items || [],
            stats: r.stats || null
          });
        },
        (e) => setState({
          loading: false,
          error: String(e && e.message || e),
          total: 0,
          items: [],
          stats: null
        })
      );
      api({ op: "credentials", engagement: eng }).then(
        (r) => setCreds(r && r.items || []),
        () => {
        }
      );
      api({ op: "access", engagement: eng }).then(
        (r) => setAccesses(r && r.items || []),
        () => {
        }
      );
      api({ op: "attackFiles", engagement: eng }).then(
        (r) => setFiles(r && r.items || []),
        () => {
        }
      );
    };
    import_react2.default.useEffect(load, [eng, sev, status, qApplied, refreshKey]);
    const setVulnStatus = (id, next) => {
      setMsg(null);
      api({
        op: "updateVuln",
        engagement: eng,
        id,
        patch: { status: next }
      }).then(
        (r) => {
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u66F4\u65B0\u5931\u8D25" });
            return;
          }
          setMsg({ ok: "\u5DF2\u66F4\u65B0\u4E3A\u300C" + (STATUS_LABEL[next] || next) + "\u300D" });
          load();
        },
        (e) => setMsg({ err: String(e && e.message || e) })
      );
    };
    const stats = state.stats && state.stats.bySeverity ? state.stats : { bySeverity: {}, byStatus: {} };
    const needRestart = state.error !== null && String(state.error).indexOf("unknown op") >= 0;
    const allFiles = (files || []).flatMap(
      (g) => (g.files || []).map((f) => Object.assign({ target: g.target }, f))
    );
    const filesByVuln = /* @__PURE__ */ new Map();
    const orphanFiles = [];
    for (const f of allFiles) {
      const vid = f.vuln_id === null || f.vuln_id === void 0 ? null : Number(f.vuln_id);
      if (vid === null) {
        orphanFiles.push(f);
        continue;
      }
      if (!filesByVuln.has(vid)) filesByVuln.set(vid, []);
      filesByVuln.get(vid).push(f);
    }
    const concl = (key, label, value, active, onClick) => h2(
      "span",
      Object.assign(
        {
          key,
          className: "rt-concl-i" + (active ? " on" : ""),
          title: "\u70B9\u51FB\u7B5B\u9009 / \u518D\u70B9\u53D6\u6D88"
        },
        clickable(onClick, {
          label: "\u6309\u300C" + label + "\u300D\u7B5B\u9009\uFF08" + (value || 0) + "\uFF09",
          expanded: active
        })
      ),
      h2("b", null, String(value || 0)),
      h2("span", null, label)
    );
    const conclusion = h2(
      "div",
      { className: "rt-concl" },
      concl(
        "conf",
        "\u5DF2\u786E\u8BA4",
        stats.byStatus.confirmed || 0,
        status === "confirmed",
        () => setStatus((v) => v === "confirmed" ? "" : "confirmed")
      ),
      concl(
        "exp",
        "\u5DF2\u5229\u7528",
        stats.byStatus.exploited || 0,
        status === "exploited",
        () => setStatus((v) => v === "exploited" ? "" : "exploited")
      ),
      concl(
        "crit",
        "\u4E25\u91CD",
        stats.bySeverity.critical || 0,
        sev === "critical",
        () => setSev((v) => v === "critical" ? "" : "critical")
      ),
      concl(
        "high",
        "\u9AD8\u5371",
        stats.bySeverity.high || 0,
        sev === "high",
        () => setSev((v) => v === "high" ? "" : "high")
      ),
      concl(
        "med",
        "\u4E2D\u5371",
        stats.bySeverity.medium || 0,
        sev === "medium",
        () => setSev((v) => v === "medium" ? "" : "medium")
      ),
      concl("gain", "\u62FF\u5230\u6743\u9650", stats.withGained || 0, false, () => {
      }),
      h2("div", { className: "rt-spacer" }),
      h2(
        "span",
        { style: { fontSize: 11, color: "var(--dsw-alias-label-secondary)" } },
        "\u9ED8\u8BA4\u6309\u76EE\u6807\u805A\u5408 \xB7 \u5171 " + (stats.targetGroups || 0) + " \u4E2A\u76EE\u6807"
      )
    );
    const head = h2(
      "div",
      { className: "rt-vrow head" },
      h2("span", null, "\u7B49\u7EA7"),
      h2("span", null, "\u6F0F\u6D1E / \u7F16\u53F7"),
      h2("span", null, "\u76EE\u6807"),
      h2("span", null, "\u62FF\u5230\u4EC0\u4E48"),
      h2("span", null, "\u72B6\u6001"),
      h2("span", null, "\u7F6E\u4FE1")
    );
    const vulnRows = (v, compact) => {
      const out = [];
      const gainedList = String(v.gained || "").split(/[、,;，；]/).map((x) => x.trim()).filter(Boolean);
      const open = openId === v.id;
      out.push(
        h2(
          "div",
          {
            key: "v" + v.id,
            className: "rt-vrow",
            role: "button",
            tabIndex: 0,
            style: compact ? {
              cursor: "pointer",
              gridTemplateColumns: "58px minmax(0,1fr) 104px 68px"
            } : { cursor: "pointer" },
            onClick: () => setOpenId(open ? null : v.id),
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setOpenId(open ? null : v.id);
              }
            }
          },
          h2(
            "span",
            null,
            h2(
              "span",
              { className: sevClass(v.severity) },
              SEV_LABEL[v.severity] || v.severity
            )
          ),
          h2(
            "span",
            { title: v.title || "" },
            h2("span", { className: "rt-sec-caret" }, open ? "\u25BE" : "\u25B8"),
            (v.cve ? v.cve + " " : "") + (v.title || "")
          ),
          compact ? null : h2(
            "span",
            { className: "rt-mono", title: v.target || "" },
            v.target || v.asset_ip || "\u2014"
          ),
          h2(
            "span",
            { title: v.gained || "" },
            gainedList.length ? h2(
              "span",
              {
                className: "rt-gain",
                style: {
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  display: "inline-block"
                }
              },
              gainedList[0] + (gainedList.length > 1 ? " +" + (gainedList.length - 1) : "")
            ) : h2(
              "span",
              { style: { color: "var(--dsw-alias-label-secondary)" } },
              "\u2014"
            )
          ),
          h2(
            "span",
            null,
            h2(
              "span",
              { className: "rt-tag" },
              STATUS_LABEL[v.status] || v.status
            )
          ),
          compact ? null : h2(
            "span",
            null,
            v.confidence === null || v.confidence === void 0 ? "\u2014" : Math.round(v.confidence * 100) + "%"
          )
        )
      );
      if (openId !== v.id) return out;
      out.push(
        h2(
          "div",
          {
            key: "vd" + v.id,
            className: "rt-vrow",
            style: { cursor: "default", gridTemplateColumns: "1fr" }
          },
          h2(
            "div",
            { className: "rt-vdetail" },
            h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u62FF\u5230\u4EC0\u4E48"),
              gainedList.length ? h2(
                "span",
                null,
                gainedList.map(
                  (g, gi) => h2(
                    "span",
                    {
                      key: "g" + gi,
                      className: "rt-gain",
                      style: { marginRight: 6 }
                    },
                    g
                  )
                )
              ) : h2(
                "span",
                { style: { color: "var(--dsw-alias-label-secondary)" } },
                "\u672A\u8BB0\u5F55 \u2014\u2014 \u62FF\u5230\u6743\u9650/\u6210\u679C\u540E\u8BF7\u7528 redteam_vuln_update \u8865 gained\uFF08\u4F8B\uFF1A\u670D\u52A1\u5668\u6743\u9650\u3001\u5185\u7F51\u96A7\u9053\u3001\u540E\u53F0\u7BA1\u7406\u5458\u8D26\u53F7\uFF09"
              )
            ),
            h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u76EE\u6807"),
              h2(
                "span",
                { className: "rt-mono", style: { wordBreak: "break-all" } },
                v.target || "\u2014"
              )
            ),
            h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u8D44\u4EA7"),
              h2(
                "span",
                null,
                (v.asset_ip || "\u2014") + " \xB7 " + (v.segment_cidr || "")
              )
            ),
            h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u6765\u6E90"),
              h2(
                "span",
                null,
                (v.source || "\u2014") + " \xB7 " + (v.found_by_agent || "\u2014") + " \xB7 " + fmt(v.found_at)
              )
            ),
            detailEvidence(v),
            (() => {
              const mine = filesByVuln.get(Number(v.id)) || [];
              return h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u653B\u51FB\u6587\u4EF6"),
                mine.length ? h2(
                  "span",
                  null,
                  mine.map(
                    (f, fi) => h2(
                      "div",
                      { key: "af" + fi, style: { marginBottom: 3 } },
                      "\xB7 " + (f.kind ? "[" + f.kind + "] " : "") + (f.name || "(\u672A\u547D\u540D)") + (f.description ? " \u2014 " + f.description : ""),
                      h2(
                        "div",
                        {
                          className: "rt-mono",
                          style: {
                            fontSize: 11,
                            marginLeft: 12,
                            color: "var(--dsw-alias-label-secondary)",
                            overflowWrap: "anywhere"
                          }
                        },
                        f.path || ""
                      )
                    )
                  )
                ) : h2(
                  "span",
                  { style: { color: "var(--dsw-alias-label-secondary)" } },
                  "\uFF08\u65E0\uFF09\u7528 redteam_attack_file_add \u628A\u8FD9\u6761\u6F0F\u6D1E\u6253\u901A\u7684\u811A\u672C/\u9A6C/EXP \u5F52\u6863\uFF0C\u5E76\u5E26\u4E0A vuln_id"
                )
              );
            })(),
            h2(
              "div",
              { className: "rt-actions" },
              h2(
                "button",
                {
                  className: "rt-btn",
                  onClick: (e) => {
                    e.stopPropagation();
                    setVulnStatus(v.id, "confirmed");
                  }
                },
                "\u786E\u8BA4"
              ),
              h2(
                "button",
                {
                  className: "rt-btn",
                  onClick: (e) => {
                    e.stopPropagation();
                    setVulnStatus(v.id, "exploited");
                  }
                },
                "\u5DF2\u5229\u7528"
              ),
              h2(
                "button",
                {
                  className: "rt-btn",
                  onClick: (e) => {
                    e.stopPropagation();
                    setVulnStatus(v.id, "false-positive");
                  }
                },
                "\u8BEF\u62A5"
              ),
              h2(
                "button",
                {
                  className: "rt-btn",
                  onClick: (e) => {
                    e.stopPropagation();
                    setVulnStatus(v.id, "fixed");
                  }
                },
                "\u5DF2\u4FEE\u590D"
              )
            )
          )
        )
      );
      return out;
    };
    const rows = [];
    if (grouped) {
      const groups = /* @__PURE__ */ new Map();
      for (const v of state.items) {
        const key = targetKeyOf(v);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(v);
      }
      const SEV_RANK = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
      const list = Array.from(groups.entries()).map(([key, vs]) => ({
        key,
        vulns: vs,
        top: vs.slice().sort(
          (a, b) => (SEV_RANK[a.severity] ?? 9) - (SEV_RANK[b.severity] ?? 9)
        )[0],
        gained: Array.from(
          new Set(
            vs.flatMap(
              (v) => String(v.gained || "").split(/[、,;，；]/).map((x) => x.trim()).filter(Boolean)
            )
          )
        ),
        exploited: vs.filter((v) => v.status === "exploited").length
      })).sort(
        (a, b) => (SEV_RANK[a.top.severity] ?? 9) - (SEV_RANK[b.top.severity] ?? 9) || b.vulns.length - a.vulns.length
      );
      for (const g of list) {
        const key = "target:" + g.key;
        const defOpen = false;
        rows.push(
          h2(
            Section,
            {
              key: "sec:" + g.key,
              tone: "target",
              title: g.key,
              count: g.vulns.length + " \u4E2A\u6F0F\u6D1E",
              sub: [
                SEV_LABEL[g.top.severity] || g.top.severity,
                g.exploited ? "\u5DF2\u5229\u7528 " + g.exploited : null,
                g.top.asset_ip && g.top.asset_ip !== g.key ? "\u8D44\u4EA7 " + g.top.asset_ip : null
              ].filter(Boolean).join(" \xB7 "),
              right: g.gained.length ? g.gained.slice(0, 2).join(" / ") + (g.gained.length > 2 ? " +" + (g.gained.length - 2) : "") : "\u672A\u8BB0\u5F55\u6743\u9650",
              open: collapse.isOpen(key, defOpen),
              onToggle: collapse.toggle(key, defOpen)
            },
            g.vulns.map((v) => vulnRows(v, true))
          )
        );
      }
      if (!list.length && !state.loading && !state.error) {
        rows.push(
          h2("div", { key: "none", className: "rt-empty" }, "\u6682\u65E0\u6F0F\u6D1E\u8BB0\u5F55")
        );
      }
    } else {
      for (const v of state.items) rows.push(...vulnRows(v));
    }
    const toolbar = h2(
      "div",
      { className: "rt-toolbar" },
      h2("input", {
        className: "rt-input",
        style: { flex: "1 1 140px" },
        placeholder: "\u641C\u7D22\u6807\u9898 / CVE / \u76EE\u6807\uFF08\u56DE\u8F66\uFF09",
        value: q,
        onChange: (e) => setQ(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") setQApplied(q);
        }
      }),
      h2(
        "button",
        { className: "rt-btn", onClick: () => setQApplied(q) },
        "\u641C\u7D22"
      ),
      h2(
        "select",
        {
          className: "rt-input",
          value: sev,
          onChange: (e) => setSev(e.target.value)
        },
        h2("option", { value: "" }, "\u5168\u90E8\u7B49\u7EA7"),
        h2("option", { value: "critical" }, "\u4E25\u91CD"),
        h2("option", { value: "high" }, "\u9AD8\u5371"),
        h2("option", { value: "medium" }, "\u4E2D\u5371"),
        h2("option", { value: "low" }, "\u4F4E\u5371"),
        h2("option", { value: "info" }, "\u4FE1\u606F")
      ),
      h2(
        "select",
        {
          className: "rt-input",
          value: status,
          onChange: (e) => setStatus(e.target.value)
        },
        h2("option", { value: "" }, "\u5168\u90E8\u72B6\u6001"),
        h2("option", { value: "candidate" }, "\u5F85\u9A8C\u8BC1"),
        h2("option", { value: "confirmed" }, "\u5DF2\u786E\u8BA4"),
        h2("option", { value: "exploited" }, "\u5DF2\u5229\u7528"),
        h2("option", { value: "false-positive" }, "\u8BEF\u62A5"),
        h2("option", { value: "fixed" }, "\u5DF2\u4FEE\u590D")
      )
    );
    const credSection = h2(
      "div",
      null,
      h2(
        "div",
        { className: "rt-section" },
        "\u51ED\u636E \xB7 " + creds.length + (creds.length ? "\uFF08\u660E\u6587\u76F4\u663E\uFF0C\u6CE8\u610F\u5C4F\u5E55\u5206\u4EAB/\u5F55\u5C4F\uFF09" : "")
      ),
      creds.length ? h2(
        "div",
        { style: { padding: "4px 10px 0" } },
        creds.map(
          (c) => h2(
            "div",
            { key: "c" + c.id, className: "rt-cred" },
            h2(
              "div",
              { className: "rt-cred-head" },
              h2("span", { className: "rt-cred-host" }, c.host),
              c.username ? h2("span", { className: "rt-tag" }, c.username) : null,
              h2(
                "span",
                { className: "rt-tag rt-tag-passive" },
                c.secret_type || "password"
              ),
              c.privilege ? h2(
                "span",
                { className: "rt-tag rt-tag-active" },
                c.privilege
              ) : null,
              h2("div", { className: "rt-spacer" }),
              h2(
                "button",
                {
                  className: "rt-btn",
                  style: { padding: "0 6px", fontSize: 11 },
                  onClick: (e) => {
                    e.stopPropagation();
                    copyText(String(c.secret_value || ""));
                  }
                },
                "\u590D\u5236"
              )
            ),
            c.secret_value ? h2(
              "div",
              { className: "rt-secret", title: "\u70B9\u51FB\u53EF\u5168\u9009" },
              c.secret_value
            ) : h2(
              "div",
              { className: "rt-secret-none" },
              "\u672A\u8BB0\u660E\u6587 \u2014\u2014 \u8BF7\u7528 redteam_credential_add \u7684 secret_value \u8865\u4E0A\uFF0C\u9762\u677F\u624D\u80FD\u76F4\u663E"
            ),
            h2(
              "div",
              { className: "rt-cred-meta" },
              [
                c.source ? "\u6765\u6E90 " + c.source : null,
                c.tool ? "\u5DE5\u5177 " + c.tool : null,
                c.secret_ref ? "\u8BC1\u636E " + c.secret_ref : null,
                c.found_by_agent ? "by " + c.found_by_agent : null,
                c.found_at ? fmt(c.found_at) : null
              ].filter(Boolean).join(" \xB7 ")
            ),
            c.note ? h2("div", { className: "rt-cred-meta" }, "\u5907\u6CE8\uFF1A" + c.note) : null
          )
        )
      ) : h2(
        "div",
        { className: "rt-empty" },
        "\u6682\u65E0\u51ED\u636E\uFF08\u62FF\u5230\u53E3\u4EE4/\u5BC6\u94A5/Hash \u540E\u7528 redteam_credential_add \u843D\u5E93\uFF0C\u79D2\u7EA7\u53EF\u590D\u7528\uFF09"
      )
    );
    const accessSection = h2(
      "div",
      null,
      h2(
        "div",
        { className: "rt-section" },
        "\u5DF2\u83B7\u5F97\u8BBF\u95EE\u4F1A\u8BDD \xB7 " + accesses.length
      ),
      accesses.length ? accesses.map(
        (a) => h2(
          "div",
          {
            key: "a" + a.id,
            className: "rt-vrow",
            style: {
              cursor: "default",
              gridTemplateColumns: "1fr 110px 80px 80px 1fr"
            }
          },
          h2("span", { className: "rt-mono" }, a.host),
          h2("span", null, a.username || "\u2014"),
          h2(
            "span",
            null,
            h2(
              "span",
              { className: "rt-tag rt-tag-active" },
              a.method || "\u2014"
            )
          ),
          h2("span", null, a.privilege || "\u2014"),
          h2(
            "span",
            { className: "rt-mono", title: a.session_ref || "" },
            a.session_ref || "\u2014"
          )
        )
      ) : h2("div", { className: "rt-empty" }, "\u6682\u65E0")
    );
    const subTabBtn = (key, label, n) => h2(
      "span",
      Object.assign(
        {
          className: "rt-subtab" + (subTab === key ? " on" : "")
        },
        clickable(() => setSubTab(key), {
          label: label + "\uFF08" + n + "\uFF09",
          expanded: subTab === key
        })
      ),
      label + " " + n
    );
    return h2(
      "div",
      { className: "rt-main" },
      toolbar,
      conclusion,
      h2(
        "div",
        { className: "rt-subtabs" },
        subTabBtn("vulns", "\u6F0F\u6D1E", state.total || 0),
        subTabBtn("files", "\u653B\u51FB\u6587\u4EF6", allFiles.length),
        subTabBtn("creds", "\u51ED\u636E", creds.length),
        subTabBtn("access", "\u8BBF\u95EE\u4F1A\u8BDD", accesses.length),
        h2("div", { className: "rt-spacer" }),
        grouped ? h2(
          "button",
          {
            className: "rt-btn",
            title: "\u5C55\u5F00\u6240\u6709\u76EE\u6807",
            onClick: () => collapse.setAll(
              (state.items || []).map((v) => "target:" + targetKeyOf(v)),
              true
            )
          },
          "\u5168\u90E8\u5C55\u5F00"
        ) : null,
        grouped ? h2(
          "button",
          {
            className: "rt-btn",
            title: "\u6536\u8D77\u6240\u6709\u76EE\u6807",
            onClick: () => collapse.setAll(
              (state.items || []).map((v) => "target:" + targetKeyOf(v)),
              false
            )
          },
          "\u5168\u90E8\u6536\u8D77"
        ) : null,
        h2(
          "button",
          {
            className: "rt-btn" + (grouped ? " rt-btn-primary" : ""),
            title: grouped ? "\u5F53\u524D\uFF1A\u6309\u76EE\u6807\u805A\u5408\uFF08\u5148\u770B\u54EA\u53F0\u88AB\u6253\u4E0B\u4EC0\u4E48\uFF09" : "\u5F53\u524D\uFF1A\u5E73\u94FA\u6BCF\u6761\u6F0F\u6D1E",
            onClick: () => setGrouped((g) => !g)
          },
          grouped ? "\u6309\u76EE\u6807\u805A\u5408" : "\u5E73\u94FA\u5217\u8868"
        )
      ),
      msg ? h2(
        "div",
        { className: msg.err ? "rt-err" : "rt-foot" },
        msg.err || msg.ok
      ) : null,
      needRestart ? h2(
        "div",
        { className: "rt-empty" },
        "\u8BE5\u6A21\u5757\u7684\u5BBF\u4E3B\u4EE3\u7801\u5DF2\u66F4\u65B0\uFF0C\u9700\u91CD\u542F\u4E00\u6B21\u5F53\u524D\u5BBF\u4E3B\uFF08\u5B98\u65B9 exe / \u793E\u533A\u7248 / dsh web\uFF09\u540E\u751F\u6548"
      ) : null,
      state.error && !needRestart ? h2("div", { className: "rt-err" }, state.error) : null,
      subTab === "files" ? h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        h2(
          "div",
          { className: "rt-hint", style: { marginBottom: 8 } },
          "\u653B\u51FB\u6587\u4EF6\u6309\u9776\u6807\u76EE\u5F55\u7EC4\u7EC7\uFF08\u539F\u300C\u653B\u51FB\u6587\u4EF6\u300D\u9875\u7B7E\uFF09\uFF1B\u6BCF\u6761\u6F0F\u6D1E\u7684\u5173\u8054\u6587\u4EF6\u4E5F\u80FD\u5728\u8BE5\u6F0F\u6D1E\u8BE6\u60C5\u91CC\u76F4\u63A5\u770B\u5230\u3002" + (orphanFiles.length ? " \u76EE\u524D\u6709 " + orphanFiles.length + " \u4E2A\u6587\u4EF6\u6CA1\u6302 vuln_id\uFF0C\u5EFA\u8BAE\u8865\u4E0A\u4EE5\u4FBF\u4E0E\u6F0F\u6D1E\u5BF9\u5E94\u3002" : "")
        ),
        h2(AttackFilesTab, { engagement: eng, refreshKey })
      ) : subTab === "creds" ? h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        credSection
      ) : subTab === "access" ? h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        accessSection
      ) : h2(
        "div",
        { className: "rt-table" },
        grouped ? null : head,
        rows,
        !state.loading && !state.items.length && !state.error ? h2("div", { className: "rt-empty" }, "\u6682\u65E0\u6F0F\u6D1E\u8BB0\u5F55") : null
      )
    );
  }
  const STAGE_LABEL = {
    recon: "\u4FE1\u606F\u6536\u96C6",
    vuln: "\u6F0F\u6D1E\u53D1\u73B0",
    exploit: "\u6F0F\u6D1E\u5229\u7528",
    access: "\u83B7\u5F97\u6743\u9650",
    pivot: "\u5185\u7F51\u7A81\u7834",
    data: "\u654F\u611F\u6570\u636E",
    other: "\u5176\u4ED6"
  };
  function ChainTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [loading, setLoading] = import_react2.default.useState(false);
    const [view, setView] = import_react2.default.useState("A");
    const [openId, setOpenId] = import_react2.default.useState(null);
    const load = () => {
      if (!eng) return;
      setLoading(true);
      api({ op: "scoreChain", engagement: eng }).then(
        (r) => {
          setLoading(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setData(r);
        },
        (e) => {
          setLoading(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const stages = data && data.stages || [];
    const summary = data && data.summary || null;
    const toggle = (id) => setOpenId((cur) => cur === id ? null : id);
    const CIRCLED = ["\u2460", "\u2461", "\u2462", "\u2463", "\u2464", "\u2465"];
    const hitDetail = (x) => h2(
      "div",
      { className: "rt-flow-detail" },
      h2(
        "div",
        { className: "rt-kv" },
        h2("b", null, "\u76EE\u6807"),
        h2(
          "span",
          { className: "rt-mono", style: { wordBreak: "break-all" } },
          x.target || "\u2014"
        )
      ),
      x.asset_ip ? h2(
        "div",
        { className: "rt-kv" },
        h2("b", null, "\u8D44\u4EA7"),
        h2("span", { className: "rt-mono" }, x.asset_ip)
      ) : null,
      x.vuln_title ? h2(
        "div",
        { className: "rt-kv" },
        h2("b", null, "\u5229\u7528\u6F0F\u6D1E"),
        h2(
          "span",
          null,
          [x.vuln_cve, x.vuln_title].filter(Boolean).join(" ")
        )
      ) : null,
      h2(
        "div",
        { className: "rt-kv" },
        h2("b", null, "\u6B21\u6570"),
        h2(
          "span",
          null,
          "\u540C\u7C7B\u7B2C " + x.nth_of_point + " \u6B21 \xB7 +" + (x.points || 0) + " \u5206"
        )
      ),
      h2(
        "div",
        { className: "rt-kv" },
        h2("b", null, "\u8BB0\u5F55"),
        h2(
          "span",
          null,
          fmt(x.recorded_at) + (x.recorded_by ? " \xB7 " + x.recorded_by : "")
        )
      ),
      x.evidence ? h2(Clip, { label: "\u7ED3\u679C\u4E0E\u8BC1\u636E", text: x.evidence }) : null
    );
    const hitRow = (x) => h2(
      "div",
      {
        key: "h" + x.id,
        className: "rt-ap-hit" + (openId === x.id ? " open" : ""),
        role: "button",
        tabIndex: 0,
        onClick: () => toggle(x.id),
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle(x.id);
          }
        }
      },
      h2(
        "div",
        { className: "rt-ap-hit-head" },
        h2(
          "span",
          {
            className: "rt-ap-pts" + (x.counted ? "" : " uncounted"),
            title: x.capped_reason || void 0
          },
          "+" + (x.counted ? x.points || 0 : 0)
        ),
        h2("span", { className: "rt-ap-hit-name" }, x.point_name),
        x.capped ? h2(
          "span",
          {
            className: "rt-tag rt-tag-warn",
            title: x.capped_reason || "\u540C\u4E00\u8D44\u4EA7\u540C\u4E00\u7AEF\u53E3\u53EA\u7B97\u5206\u503C\u6700\u9AD8\u7684\u4E00\u6761"
          },
          "\u670D\u52A1\u5DF2\u62FF\u6EE1 \xB7 \u4E0D\u8BA1\u5206"
        ) : null,
        x.nth_of_point > 1 ? h2(
          "span",
          { className: "rt-ap-nth" },
          "\u7B2C " + x.nth_of_point + " \u6B21"
        ) : null,
        h2(
          "span",
          { className: "rt-ap-hit-target" },
          x.target || x.asset_ip || "\u2014"
        )
      ),
      x.action ? h2(
        "div",
        {
          className: "rt-ap-act" + (x.action_inferred ? " inferred" : "")
        },
        "\u52A8\u4F5C\uFF1A" + (x.action.title || "\uFF08\u672A\u547D\u540D\u6B65\u9AA4\uFF09") + (x.action_inferred ? "\uFF08\u63A8\u65AD\uFF09" : "")
      ) : null,
      openId === x.id ? hitDetail(x) : null
    );
    const assetRow = (a) => h2(
      "div",
      { key: "a" + a.id, className: "rt-ap-asset" },
      h2(
        "span",
        {
          className: "rt-scope rt-scope-" + (a.scope === "internal" ? "internal" : "external")
        },
        a.scope === "internal" ? "\u5185" : "\u5916"
      ),
      h2("span", { className: "rt-mono", style: { fontWeight: 600 } }, a.ip),
      a.segment_cidr ? h2("span", { className: "rt-ap-nth" }, a.segment_cidr) : null,
      h2("span", { className: "rt-ap-nth" }, "\u7AEF\u53E3 " + (a.open_ports || 0)),
      a.vulns ? h2("span", { className: "rt-ap-nth" }, "\u6F0F\u6D1E " + a.vulns) : null,
      a.priority ? h2("span", { className: "rt-tag" }, "\u6613\u6253 " + a.priority) : null,
      h2("div", { className: "rt-spacer" }),
      h2("span", { className: "rt-ap-pts" }, "+" + (a.points || 0) + " \u5206"),
      h2("span", { className: "rt-ap-nth" }, (a.hits || 0) + " \u6B21")
    );
    const stageA = (st, i) => {
      const isRecon = st.code === "recon";
      const body = [];
      if (isRecon) {
        body.push(
          h2(
            "div",
            { key: "at", className: "rt-ap-sub" },
            "\u62FF\u5230\u5206\u6570\u7684\u8D44\u4EA7 \xB7 " + st.assetCount + " \u53F0"
          )
        );
        body.push(
          h2(
            "div",
            { key: "al", className: "rt-ap-assets" },
            st.assets.length ? st.assets.map(assetRow) : h2("div", { className: "rt-ap-none" }, "\u8FD8\u6CA1\u6709\u4EA7\u751F\u5F97\u5206\u7684\u8D44\u4EA7")
          )
        );
      } else {
        body.push(
          h2(
            "div",
            { key: "ht", className: "rt-ap-sub" },
            "\u672C\u9636\u6BB5\u547D\u4E2D " + st.hits + " \u6B21" + (st.points ? " \xB7 +" + st.points + " \u5206" : "")
          )
        );
        body.push(
          h2(
            "div",
            { key: "hl", className: "rt-ap-hits" },
            st.items.length ? st.items.map(hitRow) : h2("div", { className: "rt-ap-none" }, "\u672C\u9636\u6BB5\u8FD8\u6CA1\u6709\u5F97\u5206")
          )
        );
        if (st.code === "boundary") {
          const selfOnly = (st.tunnels_self_only || []).length;
          body.push(
            h2(
              "div",
              { key: "tt", className: "rt-ap-sub" },
              "\u8DE8\u8D8A\u9776\u6807\u8FB9\u754C\u7684\u901A\u9053 \xB7 " + st.tunnels.length + " \u6761" + (selfOnly ? "\uFF08\u53E6\u6709 " + selfOnly + " \u6761\u53EA\u5728\u81EA\u5DF1 VPS/\u81EA\u5EFA\u670D\u52A1\u5668\u4E0A\uFF0C\u4E0D\u7B97\u7A81\u7834\uFF09" : "")
            )
          );
          if (selfOnly && st.tunnels.length === 0) {
            body.push(
              h2(
                "div",
                { key: "tw", className: "rt-ap-none" },
                "\u26A0\uFE0F \u73B0\u6709\u7684\u901A\u9053\u90FD\u5728\u81EA\u5DF1\u7684\u670D\u52A1\u5668\u4E0A\uFF0C\u6CA1\u6709\u78B0\u5230\u76EE\u6807 \u2014\u2014 \u4E0D\u8BA1\u8FB9\u754C\u7A81\u7834\u3002\u9700\u8981\u76EE\u6807\u4FA7\u53D1\u8D77\u7684\u901A\u9053\uFF08\u53CD\u5F39 shell \u5230\u6211\u8FD9 / \u76EE\u6807\u4E0A\u8DD1 frp \u5BA2\u6237\u7AEF / \u7ECF\u76EE\u6807 WebShell \u7684 suo5\uFF09\u3002"
              )
            );
          }
          body.push(
            h2(
              "div",
              { key: "tl", className: "rt-ap-tunnels" },
              st.tunnels.length ? st.tunnels.map(
                (t) => h2(
                  "div",
                  { key: "t" + t.id, className: "rt-ap-tunnel" },
                  h2(
                    "span",
                    { className: "rt-tag rt-tag-passive" },
                    t.kind || "tunnel"
                  ),
                  h2(
                    "span",
                    { className: "rt-mono", style: { fontWeight: 600 } },
                    t.listen || "\u2014"
                  ),
                  h2(
                    "span",
                    {
                      className: "rt-tag " + (t.status === "active" ? "rt-tag-live" : ""),
                      style: t.status === "active" ? {} : { opacity: 0.7 }
                    },
                    t.status === "active" ? "\u53EF\u7528" : t.status || "\u672A\u77E5"
                  ),
                  h2(
                    "span",
                    {
                      className: "rt-ap-nth",
                      style: {
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis"
                      }
                    },
                    "\u53EF\u8FBE " + (t.reach || "\u2014")
                  )
                )
              ) : h2(
                "div",
                { className: "rt-ap-none" },
                "\u8FD8\u6CA1\u6709\u5EFA\u7ACB\u96A7\u9053\uFF08\u5EFA\u597D\u540E\u7528 redteam_tunnel_add \u767B\u8BB0\uFF09"
              )
            )
          );
        }
        if (st.assets.length && st.code !== "boundary") {
          body.push(
            h2(
              "div",
              { key: "at", className: "rt-ap-sub" },
              "\u6D89\u53CA\u8D44\u4EA7 \xB7 " + st.assetCount + " \u53F0"
            )
          );
          body.push(
            h2(
              "div",
              { key: "al", className: "rt-ap-assets" },
              st.assets.map(assetRow)
            )
          );
        }
      }
      return h2(
        "div",
        { key: "st" + st.code, className: "rt-ap-stage" },
        h2(
          "div",
          { className: "rt-ap-head", style: { borderLeftColor: st.color } },
          h2(
            "span",
            { className: "rt-ap-no", style: { background: st.color } },
            CIRCLED[i] || "0" + (i + 1)
          ),
          h2("span", { className: "rt-ap-name" }, st.name),
          st.subtitle ? h2("span", { className: "rt-ap-en" }, st.subtitle) : null,
          h2("div", { className: "rt-spacer" }),
          st.points > 0 ? h2(
            "span",
            {
              className: "rt-ap-pts",
              style: {
                background: st.color + "22",
                color: st.color,
                borderColor: st.color + "66"
              }
            },
            "+" + st.points
          ) : null,
          h2(
            "span",
            { className: "rt-ap-cum" },
            "\u7D2F\u8BA1 " + st.cumulative + " \u5206"
          )
        ),
        h2(
          "div",
          { className: "rt-ap-goal", style: { borderLeftColor: st.color } },
          h2(
            "span",
            {
              className: "rt-ap-goal-tag",
              style: { color: st.color, borderColor: st.color + "66" }
            },
            "\u9636\u6BB5\u76EE\u6807"
          ),
          h2("span", null, st.goal)
        ),
        h2(
          "div",
          { className: "rt-ap-result", style: { borderLeftColor: st.color } },
          body
        ),
        i < stages.length - 1 ? h2(
          "div",
          { className: "rt-ap-trans" },
          h2("span", { className: "rt-flow-arrow" }, "\u25BC"),
          st.transition ? h2("span", { className: "rt-ap-trans-t" }, st.transition) : null,
          h2(
            "span",
            { className: "rt-ap-trans-t", style: { marginLeft: "auto" } },
            "\u7D2F\u8BA1 " + st.cumulative + " \u5206"
          )
        ) : h2(
          "div",
          { className: "rt-ap-trans" },
          h2("span", { className: "rt-flow-arrow" }, "\u25BC"),
          h2(
            "span",
            { className: "rt-ap-trans-t" },
            "\u5408\u8BA1 " + (summary && summary.points || 0) + " \u5206"
          )
        )
      );
    };
    const stageB = (st, i) => h2(
      "div",
      { key: "c" + st.code, className: "rt-ap-col" },
      i > 0 ? h2("span", { className: "rt-ap-col-arrow" }, "\u25B6") : null,
      h2(
        "div",
        { className: "rt-hcol", style: { borderTopColor: st.color } },
        h2(
          "div",
          {
            className: "rt-ap-head",
            style: { borderLeftColor: st.color, padding: "5px 8px" }
          },
          h2(
            "span",
            {
              className: "rt-ap-no",
              style: {
                background: st.color,
                width: 16,
                height: 16,
                fontSize: 10
              }
            },
            String(i + 1)
          ),
          h2(
            "span",
            { className: "rt-ap-name", style: { fontSize: 12 } },
            st.name
          ),
          h2("div", { className: "rt-spacer" }),
          h2(
            "span",
            { className: "rt-ap-cum", style: { fontWeight: 700 } },
            st.cumulative
          )
        ),
        h2("div", { className: "rt-hcol-goal", title: st.goal }, st.goal),
        h2(
          "div",
          { className: "rt-hcol-body" },
          st.code === "boundary" ? h2(
            "div",
            null,
            h2(
              "div",
              { className: "rt-hcol-hit" },
              h2("span", { className: "rt-hcol-pts" }, "+" + st.points),
              h2(
                "span",
                { className: "rt-hcol-name" },
                "\u96A7\u9053 " + st.tunnels.length + " \u6761"
              )
            ),
            st.tunnels.slice(0, 3).map(
              (t) => h2(
                "div",
                { key: "t" + t.id, className: "rt-hcol-sub" },
                "\u25B8 " + (t.kind || "") + " " + (t.listen || "")
              )
            )
          ) : st.code === "recon" ? h2(
            "div",
            null,
            h2(
              "div",
              { className: "rt-hcol-hit" },
              h2("span", { className: "rt-hcol-pts" }, st.assetCount),
              h2("span", { className: "rt-hcol-name" }, "\u53F0\u8D44\u4EA7\u62FF\u5230\u5206")
            ),
            st.assets.slice(0, 6).map(
              (a) => h2(
                "div",
                {
                  key: "a" + a.id,
                  className: "rt-hcol-sub",
                  title: a.ip + "  +" + a.points + " \u5206"
                },
                (a.scope === "internal" ? "\u5185 " : "\u5916 ") + a.ip + "  +" + a.points
              )
            )
          ) : h2(
            "div",
            null,
            h2(
              "div",
              { className: "rt-hcol-hit" },
              h2("span", { className: "rt-hcol-pts" }, "+" + st.points),
              h2(
                "span",
                { className: "rt-hcol-name" },
                st.hits + " \u6B21\u547D\u4E2D"
              )
            ),
            st.items.slice(0, 6).map(
              (x) => h2(
                "div",
                {
                  key: "c" + x.id,
                  className: "rt-hcol-sub",
                  title: x.point_name + "  " + (x.target || "")
                },
                h2("span", { className: "rt-hcol-pts" }, "+" + x.points),
                h2("span", { className: "rt-hcol-name" }, x.point_name)
              )
            ),
            st.items.length > 6 ? h2(
              "div",
              { className: "rt-hcol-none" },
              "\u2026\u53E6\u6709 " + (st.items.length - 6) + " \u6B21"
            ) : null,
            st.assetCount ? h2(
              "div",
              { className: "rt-hcol-none" },
              "\u6D89\u53CA " + st.assetCount + " \u53F0\u8D44\u4EA7"
            ) : null
          )
        )
      )
    );
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u653B\u51FB\u94FE"),
        h2(
          "span",
          { className: "rt-tag", style: { fontSize: 10.5 } },
          "\u4FE1\u606F\u6536\u96C6 \u2192 \u4E92\u8054\u7F51\u8D44\u4EA7\u6743\u9650 \u2192 \u8FB9\u754C\u7A81\u7834 \u2192 \u5185\u7F51\u8D44\u4EA7\u6743\u9650 \u2192 \u9776\u6807\u6743\u9650"
        ),
        summary ? h2(
          "span",
          { className: "rt-tag rt-tag-live" },
          "\u603B\u5206 " + summary.points + " \u5206"
        ) : null,
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn" + (view === "A" ? " rt-btn-primary" : ""),
            title: "\u7AD6\u5411\u653B\u51FB\u94FE\uFF1A\u9010\u9636\u6BB5\u5411\u4E0B\u770B\u7EC6\u8282",
            onClick: () => setView("A")
          },
          "\u94FE\u8DEF A"
        ),
        h2(
          "button",
          {
            className: "rt-btn" + (view === "B" ? " rt-btn-primary" : ""),
            title: "\u6A2A\u5411\u653B\u51FB\u94FE\uFF1A\u4E00\u5C4F\u770B\u5B8C\u4E94\u4E2A\u9636\u6BB5",
            onClick: () => setView("B")
          },
          "\u94FE\u8DEF B"
        ),
        h2(
          "button",
          { className: "rt-btn", disabled: loading, onClick: load },
          loading ? "\u52A0\u8F7D\u4E2D\u2026" : "\u5237\u65B0"
        )
      ),
      err ? h2("div", { className: "rt-err" }, err) : null,
      !stages.length && !err && data !== null ? h2(
        "div",
        { className: "rt-empty" },
        "\u8FD8\u6CA1\u6709\u5F97\u5206\u8BB0\u5F55\u3002\u62FF\u5230\u6210\u679C\u540E\u7528 redteam_score_hit \u8BB0\u5206\uFF0C\u8FD9\u6761\u94FE\u624D\u4F1A\u957F\u51FA\u6765\u3002"
      ) : view === "A" ? h2("div", { className: "rt-ap" }, stages.map(stageA)) : h2("div", { className: "rt-ap-h" }, stages.map(stageB))
    );
  }
  function groupByStage(reportItems, chain) {
    const byId = new Map((reportItems || []).map((x) => [x.id, x]));
    const groups = [];
    const stageList = chain && chain.stages || [];
    stageList.forEach((st, si) => {
      const items = (st.items || []).map((x) => byId.get(x.id)).filter(Boolean);
      if (items.length === 0) return;
      groups.push({
        code: st.code,
        name: st.name,
        color: st.color || "#64748b",
        ordinal: st.ordinal || si + 1,
        points: st.points || 0,
        cumulative: st.cumulative || 0,
        items
      });
    });
    const grouped = new Set(
      groups.reduce((acc, g) => acc.concat(g.items.map((x) => x.id)), [])
    );
    const rest = (reportItems || []).filter((x) => !grouped.has(x.id));
    if (rest.length > 0) {
      groups.push({
        code: "other",
        name: "\u5176\u4ED6\u5F97\u5206",
        color: "#64748b",
        ordinal: groups.length + 1,
        points: rest.reduce((n, x) => n + (x.counted ? x.points : 0), 0),
        cumulative: 0,
        items: rest
      });
    }
    return groups;
  }
  function ReportTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [msg, setMsg] = import_react2.default.useState(null);
    const collapse = useCollapse("report:" + eng);
    const load = () => {
      if (!eng) return;
      setBusy(true);
      setMsg(null);
      api({ op: "scoreReport", engagement: eng }).then(
        (r) => {
          if (!r || r.ok === false) {
            setBusy(false);
            setErr(r && r.error || "\u751F\u6210\u5931\u8D25");
            return;
          }
          if ((!r.stages || r.stages.length === 0) && (r.items || []).length > 0) {
            api({ op: "scoreChain", engagement: eng }).then(
              (c) => {
                setBusy(false);
                setErr(null);
                setData(
                  Object.assign({}, r, { stages: groupByStage(r.items, c) })
                );
              },
              () => {
                setBusy(false);
                setErr(null);
                setData(r);
              }
            );
            return;
          }
          setBusy(false);
          setErr(null);
          setData(r);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const copy = (text, label) => copyWithFeedback(text, label, (okFlag, message) => {
      setMsg(okFlag ? { ok: message } : { err: message });
    });
    const download = (text, label) => {
      try {
        const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "report-" + String(label || "score").replace(/[^\w.\-]/g, "_") + ".md";
        a.click();
        setTimeout(() => {
          try {
            URL.revokeObjectURL(url);
          } catch {
          }
        }, 1e3);
        setMsg({ ok: "\u5DF2\u4E0B\u8F7D\uFF1A" + label });
      } catch (e) {
        setMsg({ err: "\u4E0B\u8F7D\u5931\u8D25\uFF1A" + (e && e.message || e) });
      }
    };
    const items = data && data.items || [];
    const stages = data && data.stages || [];
    const summary = data && data.summary || null;
    const mdText = data && data.markdown || "";
    const CIRCLED = [
      "\u2460",
      "\u2461",
      "\u2462",
      "\u2463",
      "\u2464",
      "\u2465",
      "\u2466",
      "\u2467",
      "\u2468",
      "\u2469",
      "\u246A",
      "\u246B",
      "\u246C",
      "\u246D",
      "\u246E",
      "\u246F",
      "\u2470",
      "\u2471",
      "\u2472",
      "\u2473"
    ];
    const card = (x) => h2(
      "div",
      { key: "r" + x.id, className: "rt-rep" },
      h2(
        "div",
        { className: "rt-rep-head" },
        h2("span", { className: "rt-rep-idx" }, String(x.seq)),
        h2("span", { className: "rt-rep-name" }, x.point_name),
        h2("span", { className: "rt-flow-pts" }, "+" + x.points + " \u5206"),
        x.nth_of_point > 1 ? h2(
          "span",
          { className: "rt-tag" },
          "\u540C\u7C7B\u7B2C " + x.nth_of_point + " \u6B21"
        ) : null,
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn",
            style: { padding: "0 6px", fontSize: 11 },
            onClick: () => copy(
              (x.requests || []).map((v) => v.request || "").filter(Boolean).join("\n\n"),
              "\u7B2C " + x.seq + " \u9879\u8BF7\u6C42"
            )
          },
          "\u590D\u5236\u8BF7\u6C42"
        )
      ),
      h2(
        "div",
        { className: "rt-rep-meta" },
        h2("span", null, h2("b", null, "\u76EE\u6807 ")),
        h2("span", { className: "rt-mono" }, x.target || x.asset_ip || "\u2014")
      ),
      x.gained ? h2(
        "div",
        { className: "rt-rep-meta" },
        h2("b", null, "\u62FF\u5230 "),
        h2("span", null, x.gained)
      ) : null,
      x.vuln ? h2(
        "div",
        { className: "rt-rep-meta" },
        h2("b", null, "\u5229\u7528\u6F0F\u6D1E "),
        h2(
          "span",
          null,
          [x.vuln.cve, x.vuln.title].filter(Boolean).join(" ")
        )
      ) : null,
      x.evidence ? h2(
        "div",
        { className: "rt-rep-meta" },
        h2("b", null, "\u7ED3\u679C "),
        h2("span", null, String(x.evidence).replace(/\n+/g, " "))
      ) : null,
      x.recorded_at ? h2(
        "div",
        { className: "rt-rep-meta" },
        h2("b", null, "\u53D6\u5F97\u65F6\u95F4 "),
        h2(
          "span",
          null,
          fmt(x.recorded_at) + (x.recorded_by ? "\uFF08" + (ROLE_LABEL[x.recorded_by] || x.recorded_by) + "\uFF09" : "")
        )
      ) : null,
      h2(ShotStrip, {
        eng,
        shots: x.shots,
        total: x.shot_total,
        title: "\u8BC1\u636E\u622A\u56FE"
      }),
      /* ── 复现步骤：动作记录（含实际命令与回显）+ 凭据 + 隧道 + WebShell ─────
         报告的交付价值全在这块：账号密码怎么来的、隧道怎么搭的，用户照着就能复现。 */
      h2(
        "details",
        {
          className: "rt-rep-trace",
          open: x.incomplete === true || (x.steps || []).length === 0
        },
        h2(
          "summary",
          { className: "rt-rep-trace-head", style: { cursor: "pointer" } },
          h2(
            "span",
            { className: "rt-rep-trace-title" },
            "\u590D\u73B0\u6B65\u9AA4\uFF08\u70B9\u51FB\u5C55\u5F00\uFF09"
          ),
          (x.steps || []).length ? h2(
            "span",
            { className: "rt-tag" },
            (x.steps || []).length + " \u4E2A\u52A8\u4F5C"
          ) : null,
          (x.credentials || []).length ? h2(
            "span",
            { className: "rt-tag" },
            (x.credentials || []).length + " \u6761\u51ED\u636E"
          ) : null,
          (x.tunnels || []).length ? h2(
            "span",
            { className: "rt-tag" },
            (x.tunnels || []).length + " \u6761\u96A7\u9053"
          ) : null,
          x.incomplete ? h2("span", { className: "rt-tag rt-tag-warn" }, "\u590D\u73B0\u6750\u6599\u5F85\u8865") : h2("span", { className: "rt-tag rt-tag-live" }, "\u53EF\u590D\u73B0")
        ),
        h2(
          "div",
          { style: { paddingTop: 6 } },
          x.how ? h2("div", { className: "rt-rep-trace-how" }, x.how) : null,
          (x.steps || []).length === 0 ? h2(
            "div",
            { className: "rt-rep-missing" },
            "\u26A0\uFE0F \u6CA1\u6709\u5173\u8054\u7684\u653B\u51FB\u6B65\u9AA4\uFF1A\u8BF4\u4E0D\u6E05\u8FD9\u4E00\u6B65\u662F\u600E\u4E48\u505A\u7684\u3002\u8BF7\u7528 redteam_chain_add \u8865\u4E0A\u52A8\u4F5C\uFF08title / detail / tool / result\uFF09\uFF0C\u8BB0\u5206\u65F6\u4E5F\u53EF\u4EE5\u5E26 point_code + evidence \u4E00\u6B21\u5B8C\u6210\u3002"
          ) : (x.steps || []).map(
            (s, si) => h2(
              "div",
              { key: "s" + s.id, className: "rt-rep-step" },
              h2(
                "div",
                { className: "rt-rep-step-head" },
                h2(
                  "span",
                  { className: "rt-rep-step-no" },
                  String(si + 1)
                ),
                h2(
                  "span",
                  { className: "rt-rep-step-title" },
                  s.title || "(\u672A\u547D\u540D\u52A8\u4F5C)"
                ),
                s.agent ? h2(
                  "span",
                  { className: "rt-tag" },
                  ROLE_LABEL[s.agent] || s.agent
                ) : null,
                s.stage_code ? h2("span", { className: "rt-tag" }, s.stage_code) : null,
                s.inferred ? h2("span", { className: "rt-tag" }, "\u6309\u540C\u8D44\u4EA7\u63A8\u65AD") : null,
                h2("div", { className: "rt-spacer" }),
                s.recorded_at ? h2(
                  "span",
                  {
                    style: {
                      fontSize: 11,
                      color: "var(--dsw-alias-label-secondary)"
                    }
                  },
                  fmt(s.recorded_at)
                ) : null
              ),
              s.detail ? h2("div", { className: "rt-rep-step-detail" }, s.detail) : null,
              h2(
                "div",
                { className: "rt-rep-step-cmd" },
                h2("b", null, "\u6267\u884C "),
                s.tool ? h2("span", { className: "rt-mono" }, s.tool) : h2(
                  "span",
                  {
                    style: {
                      color: "var(--dsw-alias-state-warn-primary, #f59e0b)"
                    }
                  },
                  "\u672A\u8BB0\u5F55\u5B9E\u9645\u547D\u4EE4\uFF08redteam_chain_add \u7684 tool\uFF09"
                )
              ),
              s.tool ? h2(
                "div",
                { style: { marginTop: 3 } },
                h2(
                  "button",
                  {
                    className: "rt-btn",
                    style: { padding: "0 6px", fontSize: 11 },
                    onClick: () => copy(
                      String(s.tool),
                      "\u7B2C " + (si + 1) + " \u6B65\u547D\u4EE4"
                    )
                  },
                  "\u590D\u5236\u547D\u4EE4"
                )
              ) : null,
              s.result ? h2(
                "div",
                { className: "rt-rep-step-result" },
                h2("b", null, "\u7ED3\u679C "),
                String(s.result).replace(/\n+/g, " ")
              ) : null,
              s.evidence_ref ? h2(
                "div",
                { className: "rt-rep-step-result" },
                h2("b", null, "\u8BC1\u636E "),
                h2("span", { className: "rt-mono" }, s.evidence_ref)
              ) : null
            )
          ),
          /* 账号密码怎么来的：凭据的来源 + 取得方式 */
          (x.credentials || []).length ? h2(
            "div",
            { className: "rt-rep-src" },
            h2(
              "div",
              { className: "rt-rep-src-title" },
              "\u62FF\u5230\u7684\u51ED\u636E\uFF08\u6765\u6E90\u53EF\u8FFD\u6EAF\uFF09"
            ),
            (x.credentials || []).map(
              (c) => h2(
                "div",
                { key: "c" + c.id, className: "rt-kv" },
                h2(
                  "b",
                  { className: "rt-mono", style: { minWidth: 120 } },
                  c.host || "\u2014"
                ),
                h2(
                  "span",
                  null,
                  (c.username || "(\u65E0\u7528\u6237\u540D)") + " / " + (c.secret_type || "password") + (c.privilege ? " \xB7 \u6743\u9650 " + c.privilege : "") + " \xB7 \u6765\u6E90 " + (c.source || "\u672A\u6807\u6CE8") + (c.tool ? " \xB7 \u53D6\u5F97\u65B9\u5F0F " + String(c.tool).replace(/\n+/g, " ").slice(0, 160) : "")
                )
              )
            )
          ) : null,
          /* 隧道怎么搭的 */
          (x.tunnels || []).length ? h2(
            "div",
            { className: "rt-rep-src" },
            h2(
              "div",
              { className: "rt-rep-src-title" },
              "\u7528\u5230\u7684\u96A7\u9053 / \u901A\u9053"
            ),
            (x.tunnels || []).map(
              (t) => h2(
                "div",
                { key: "t" + t.id, className: "rt-kv" },
                h2(
                  "b",
                  { className: "rt-mono", style: { minWidth: 120 } },
                  (t.kind || "socks5") + " " + (t.listen || "")
                ),
                h2(
                  "span",
                  null,
                  "\u5165\u53E3 " + (t.entry || "\u672A\u767B\u8BB0") + (t.reach ? " \xB7 \u53EF\u8FBE " + t.reach : "") + " \xB7 \u76EE\u6807\u4FA7 " + (t.entry_kind || "\u672A\u58F0\u660E") + (t.legit === false ? " \xB7 \u26A0\uFE0F \u4E0D\u7B97\u8DE8\u8D8A\u9776\u6807\u8FB9\u754C" : "") + (t.status ? " \xB7 " + t.status : "") + (t.command ? " \xB7 \u547D\u4EE4 " + String(t.command).replace(/\n+/g, " ").slice(0, 160) : "")
                )
              )
            )
          ) : null,
          (x.webshells || []).length ? h2(
            "div",
            { className: "rt-rep-src" },
            h2(
              "div",
              { className: "rt-rep-src-title" },
              "\u7528\u5230\u7684 WebShell"
            ),
            (x.webshells || []).map(
              (w) => h2(
                "div",
                { key: "w" + w.id, className: "rt-kv" },
                h2(
                  "b",
                  { className: "rt-mono", style: { minWidth: 120 } },
                  w.shell_type || "shell"
                ),
                h2(
                  "span",
                  null,
                  (w.url || "") + (w.pass_key ? " \xB7 \u53E3\u4EE4/\u5BC6\u94A5 " + w.pass_key : "") + (w.privilege ? " \xB7 \u6743\u9650 " + w.privilege : "") + (w.status ? " \xB7 " + w.status : "")
                )
              )
            )
          ) : null,
          (x.gaps || []).length ? h2(
            "div",
            { className: "rt-rep-missing" },
            "\u26A0\uFE0F \u590D\u73B0\u7F3A\u53E3\uFF1A" + x.gaps.join("\uFF1B")
          ) : null
        ),
        (x.requests || []).length === 0 ? h2(
          "div",
          { className: "rt-rep-missing" },
          "\u26A0\uFE0F \u8FD9\u4E00\u9879\u6CA1\u6709\u539F\u59CB\u8BF7\u6C42\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u76F4\u63A5\u590D\u73B0 \u2014\u2014 \u8BF7\u7528 redteam_http_evidence_add \u8865\u4E0A"
        ) : (x.requests || []).map(
          (r, ri) => h2(
            "div",
            { key: "q" + ri, className: "rt-rep-req" },
            h2(
              "div",
              { className: "rt-rep-req-head" },
              h2(
                "span",
                null,
                "\u590D\u73B0\u8BF7\u6C42 " + (ri + 1) + (r.source === "auto" ? "\uFF08\u6309\u76EE\u6807\u8DEF\u5F84\u81EA\u52A8\u5339\u914D\uFF0C\u8BF7\u6838\u5BF9\uFF09" : "")
              ),
              h2(
                "span",
                { className: "rt-tag" },
                (r.method || "GET") + " " + (r.status === null || r.status === void 0 ? "" : r.status)
              ),
              h2("div", { className: "rt-spacer" }),
              h2(
                "button",
                {
                  className: "rt-btn",
                  style: { padding: "0 6px", fontSize: 11 },
                  onClick: () => copy(String(r.request || ""), "\u8BF7\u6C42 " + (ri + 1))
                },
                "\u590D\u5236\u5230 Yakit"
              )
            ),
            h2(
              "pre",
              { className: "rt-rep-http" },
              r.request || (r.method || "GET") + " " + (r.url || "") + " HTTP/1.1"
            ),
            r.response ? h2(
              "div",
              null,
              h2(
                "div",
                { className: "rt-rep-req-head" },
                h2("span", null, "\u54CD\u5E94\u6458\u8981")
              ),
              h2(
                "pre",
                {
                  className: "rt-rep-http",
                  style: { maxHeight: 160 }
                },
                String(r.response).slice(0, 1600)
              )
            ) : null
          )
        ),
        x.note ? h2(
          "div",
          { className: "rt-rep-meta" },
          h2("b", null, "\u5907\u6CE8 "),
          h2("span", null, x.note)
        ) : null
      )
    );
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u653B\u51FB\u5F97\u5206\u94FE\u8DEF\u590D\u73B0\u62A5\u544A"),
        summary ? h2(
          "span",
          { className: "rt-tag rt-tag-live" },
          "\u5408\u8BA1 " + summary.points + " \u5206"
        ) : null,
        summary ? h2("span", { className: "rt-tag" }, summary.count + " \u9879\u5F97\u5206") : null,
        summary ? h2(
          "span",
          {
            className: "rt-tag" + (summary.missingRequests ? "" : " rt-tag-live")
          },
          summary.withRequests + "/" + summary.count + " \u9879\u5E26\u539F\u59CB\u8BF7\u6C42"
        ) : null,
        summary ? h2(
          "span",
          {
            className: "rt-tag" + (summary.incomplete ? " rt-tag-warn" : " rt-tag-live"),
            title: "\u590D\u73B0\u94FE\u662F\u5426\u5B8C\u6574\uFF1A\u6709\u653B\u51FB\u6B65\u9AA4\u3001\u5199\u4E86\u5B9E\u9645\u547D\u4EE4\u3001\u5173\u8054\u4E86\u6F0F\u6D1E/\u51ED\u636E/\u96A7\u9053"
          },
          "\u53EF\u590D\u73B0 " + (summary.count - (summary.incomplete || 0)) + "/" + summary.count
        ) : null,
        summary && summary.serviceCappedExcluded ? h2(
          "span",
          {
            className: "rt-tag rt-tag-warn",
            title: (summary.serviceCapped || []).map((x) => (x.service || "") + "\uFF5C" + (x.point_name || "")).join("\n") || "\u540C\u4E00\u8D44\u4EA7\u540C\u4E00\u7AEF\u53E3\u7684\u91CD\u590D\u8D26\u53F7/\u6570\u636E\u5E93\u6743\u9650\u547D\u4E2D\uFF1A\u670D\u52A1\u5DF2\u62FF\u6EE1\uFF0C\u4E0D\u8BA1\u5206\u3001\u4E0D\u8FDB\u62A5\u544A"
          },
          "\u540C\u670D\u52A1\u5DF2\u62FF\u6EE1\u4E0D\u8BA1\u5206 " + summary.serviceCappedExcluded
        ) : null,
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn",
            disabled: busy || !mdText,
            onClick: () => copy(mdText, "\u6574\u4EFD\u62A5\u544A")
          },
          "\u590D\u5236\u5168\u6587"
        ),
        h2(
          "button",
          {
            className: "rt-btn",
            disabled: busy || !mdText,
            onClick: () => download(mdText, data && data.target || eng)
          },
          "\u4E0B\u8F7D .md"
        ),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: load },
          busy ? "\u751F\u6210\u4E2D\u2026" : "\u91CD\u65B0\u751F\u6210"
        )
      ),
      msg ? h2(
        "div",
        { className: msg.err ? "rt-err" : "rt-foot" },
        msg.err || msg.ok
      ) : null,
      err ? h2("div", { className: "rt-err" }, err) : null,
      h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        stages.length ? h2(
          "div",
          { className: "rt-rep-list" },
          h2(
            "div",
            { className: "rt-rep-tools" },
            h2(
              "button",
              {
                className: "rt-btn",
                onClick: () => collapse.setAll(
                  stages.map((s) => "st:" + s.code),
                  true
                )
              },
              "\u5168\u90E8\u5C55\u5F00"
            ),
            h2(
              "button",
              {
                className: "rt-btn",
                onClick: () => collapse.setAll(
                  stages.map((s) => "st:" + s.code),
                  false
                )
              },
              "\u5168\u90E8\u6298\u53E0"
            )
          ),
          stages.map((st) => {
            const open = collapse.isOpen("st:" + st.code, true);
            const toggle = collapse.toggle("st:" + st.code, true);
            return h2(
              "div",
              { key: "g" + st.code, className: "rt-rep-group" },
              h2(
                "div",
                {
                  className: "rt-rep-stage",
                  role: "button",
                  tabIndex: 0,
                  style: { borderLeftColor: st.color },
                  "aria-expanded": open ? "true" : "false",
                  onClick: toggle,
                  onKeyDown: (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(e);
                    }
                  }
                },
                h2("span", { className: "rt-sec-caret" }, open ? "\u25BE" : "\u25B8"),
                h2(
                  "span",
                  {
                    className: "rt-rep-no",
                    style: { background: st.color }
                  },
                  CIRCLED[st.ordinal - 1] || st.ordinal
                ),
                h2("span", { className: "rt-rep-stage-name" }, st.name),
                h2(
                  "span",
                  { className: "rt-rep-stage-n" },
                  st.items.length + " \u9879"
                ),
                h2("div", { className: "rt-spacer" }),
                h2(
                  "span",
                  {
                    className: "rt-rep-pts",
                    style: {
                      background: st.color + "22",
                      color: st.color,
                      borderColor: st.color + "66"
                    }
                  },
                  "+" + st.points + " \u5206"
                ),
                h2(
                  "span",
                  { className: "rt-ap-cum" },
                  "\u7D2F\u8BA1 " + st.cumulative + " \u5206"
                )
              ),
              open ? h2("div", { className: "rt-rep-body" }, st.items.map(card)) : null
            );
          })
        ) : data === null ? h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026") : h2(
          "div",
          { className: "rt-empty" },
          h2("div", null, "\u8FD8\u6CA1\u6709\u53EF\u4EA4\u4ED8\u7684\u6210\u679C\u3002"),
          h2(
            "div",
            { style: { marginTop: 6, fontSize: 12 } },
            '\u672C\u62A5\u544A\u53EA\u6536\u5F55"\u62FF\u5230\u4E86\u5206"\u7684\u6210\u679C\uFF1B\u6CA1\u6709\u5F97\u5206\u7684\u6F0F\u6D1E\u4E0D\u8FDB\u62A5\u544A\u3002\u62FF\u5230\u6210\u679C\u540E\u7528 redteam_score_hit \u8BB0\u5206\uFF08\u76EE\u6807\u8D44\u4EA7 + \u62FF\u5230\u7684\u4E1C\u897F\uFF09\uFF0C\u5E76\u8865 redteam_http_evidence_add \u4EE5\u4FBF\u590D\u73B0\u3002'
          )
        )
      ),
      h2(
        "div",
        { className: "rt-foot" },
        h2(
          "span",
          null,
          "\u53E3\u5F84\uFF1A\u53EA\u6536\u5F55\u5F97\u5206\u6210\u679C\uFF0C\u6BCF\u6761\u9644\u5E26\u53EF\u7C98\u8FDB Yakit Repeater \u7684\u539F\u59CB\u8BF7\u6C42"
        )
      )
    );
  }
  const FILE_KIND = {
    poc: "POC",
    exp: "EXP",
    script: "\u811A\u672C",
    wordlist: "\u5B57\u5178",
    other: "\u5176\u4ED6"
  };
  function AttackFilesTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [folders, setFolders] = import_react2.default.useState([]);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const collapse = useCollapse("files:" + eng);
    const [detail, setDetail] = import_react2.default.useState(null);
    const load = () => {
      if (!eng) return;
      setBusy(true);
      api({ op: "attackFiles", engagement: eng }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setFolders(r.items || []);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const openFile = (f) => {
      if (detail && detail.id === f.id) {
        setDetail(null);
        return;
      }
      setDetail(null);
      api({ op: "readAttackFile", engagement: eng, id: f.id }).then(
        (r) => {
          if (r && r.ok) setDetail(r);
          else setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
        },
        (e) => setErr(String(e && e.message || e))
      );
    };
    const rows = [];
    for (const folder of folders) {
      const fKey = "folder:" + folder.folder;
      const fileNodes = [];
      for (const f of folder.files) {
        fileNodes.push(
          h2(
            "div",
            {
              key: "a" + f.id,
              className: "rt-vrow",
              style: {
                gridTemplateColumns: "18px 1.2fr 60px 1.6fr",
                cursor: "pointer"
              },
              role: "button",
              tabIndex: 0,
              onClick: () => openFile(f),
              onKeyDown: (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openFile(f);
                }
              }
            },
            h2(
              "span",
              { className: "rt-sec-caret" },
              detail && detail.id === f.id ? "\u25BE" : "\u25B8"
            ),
            h2("span", { className: "rt-mono" }, f.name),
            h2(
              "span",
              null,
              h2(
                "span",
                { className: "rt-tag rt-tag-active" },
                FILE_KIND[f.kind] || f.kind || "\u2014"
              )
            ),
            h2(
              "span",
              {
                style: {
                  fontSize: 11.5,
                  color: "var(--dsw-alias-label-secondary)"
                },
                title: f.description || ""
              },
              f.description || "\u2014"
            )
          )
        );
        if (!detail || detail.id !== f.id) continue;
        fileNodes.push(
          h2(
            "div",
            {
              key: "ad" + f.id,
              className: "rt-vrow",
              style: { cursor: "default", gridTemplateColumns: "1fr" }
            },
            h2(
              "div",
              { className: "rt-vdetail" },
              h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u6548\u679C"),
                h2("span", null, detail.evidence || "\u2014")
              ),
              h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u8DEF\u5F84"),
                h2(
                  "span",
                  { className: "rt-mono", style: { wordBreak: "break-all" } },
                  detail.path
                )
              ),
              h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u8BB0\u5F55"),
                h2(
                  "span",
                  null,
                  fmt(detail.created_at) + (detail.created_by ? " \xB7 " + detail.created_by : "")
                )
              ),
              h2(
                "pre",
                {
                  className: "rt-md",
                  style: {
                    border: "1px solid var(--dsw-alias-border-l1)",
                    borderRadius: 6,
                    maxHeight: "40vh",
                    padding: "10px 12px"
                  }
                },
                detail.content || "\uFF08\u7A7A\uFF09"
              )
            )
          )
        );
      }
      rows.push(
        h2(
          Section,
          {
            key: "sec:" + folder.folder,
            tone: "folder",
            title: folder.folder + "/",
            count: folder.count + " \u4E2A\u6587\u4EF6",
            open: collapse.isOpen(fKey, true),
            onToggle: collapse.toggle(fKey, true)
          },
          fileNodes.length ? fileNodes : h2("div", { className: "rt-atest-meta" }, "\uFF08\u7A7A\uFF09")
        )
      );
    }
    const total = folders.reduce((n, f) => n + f.count, 0);
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u653B\u51FB\u6587\u4EF6"),
        h2(
          "span",
          { className: "rt-tag" },
          folders.length + " \u4E2A\u76EE\u6807 / " + total + " \u4E2A\u6587\u4EF6"
        ),
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: load },
          busy ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
        )
      ),
      err ? h2("div", { className: "rt-err" }, err) : null,
      h2(
        "div",
        { className: "rt-table" },
        rows,
        !folders.length ? h2(
          "div",
          { className: "rt-empty" },
          "\u6682\u65E0\u653B\u51FB\u6587\u4EF6\uFF08\u6253\u901A\u7684\u811A\u672C/POC/EXP \u4F1A\u6309\u76EE\u6807\u6587\u4EF6\u5939\u51FA\u73B0\u5728\u8FD9\u91CC\uFF09"
        ) : null
      ),
      h2(
        "div",
        { className: "rt-foot" },
        h2(
          "span",
          null,
          "\u76EE\u5F55\uFF1Aattack-files/<IP|URL\u4E3B\u673A|C\u6BB5>/ \uFF5C \u53EA\u6536\u5F55\u5B9E\u9645\u751F\u6548\u7684\u6587\u4EF6"
        )
      )
    );
  }
  const POC_KIND_LABEL = {
    poc: "POC",
    exp: "EXP",
    script: "\u811A\u672C",
    template: "\u6A21\u677F",
    payload: "\u8F7D\u8377"
  };
  const POC_SOURCE_LABEL = {
    web: "\u4E92\u8054\u7F51",
    self: "\u624B\u6413",
    manual: "\u4EBA\u5DE5",
    "nuclei-template": "nuclei \u6A21\u677F",
    kb: "\u77E5\u8BC6\u5E93"
  };
  function KnowledgeTab(props) {
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [msg, setMsg] = import_react2.default.useState(null);
    const [q, setQ] = import_react2.default.useState("");
    const [kind, setKind] = import_react2.default.useState("");
    const [category, setCategory] = import_react2.default.useState("");
    const [engagement, setEngagement] = import_react2.default.useState("");
    const [assetTarget, setAssetTarget] = import_react2.default.useState("");
    const [grouped, setGrouped] = import_react2.default.useState(true);
    const [verifiedOnly, setVerifiedOnly] = import_react2.default.useState(false);
    const [openId, setOpenId] = import_react2.default.useState(null);
    const [detail, setDetail] = import_react2.default.useState(null);
    const [detailBusy, setDetailBusy] = import_react2.default.useState(false);
    const [pageError, setPageError] = import_react2.default.useState(null);
    const seq = import_react2.default.useRef(0);
    const tplPageSize = 40;
    const query = (over) => {
      const extra = over || {};
      const offset = Object.prototype.hasOwnProperty.call(
        extra,
        "templateOffset"
      ) ? extra.templateOffset : 0;
      const ticket = ++seq.current;
      const params = Object.assign(
        {
          q: q.trim() || void 0,
          kind: kind || void 0,
          category: category || void 0,
          engagement: engagement || void 0,
          asset_target: assetTarget.trim() || void 0,
          verified: verifiedOnly || void 0,
          templateOffset: offset || 0,
          templateLimit: tplPageSize
        },
        extra
      );
      setBusy(true);
      setMsg(null);
      setErr(null);
      setPageError(null);
      const fail = (reason) => {
        if (ticket !== seq.current) return;
        setBusy(false);
        setData(null);
        setErr(String(reason || "\u8BFB\u53D6\u5931\u8D25"));
      };
      api(Object.assign({ op: "pocSearch" }, params)).then(
        (r) => {
          if (ticket !== seq.current) return;
          if (!r || r.ok === false) return fail(r?.error);
          setBusy(false);
          if (extra.templateOffset != null) {
            const page = r.templates;
            if (page?.offset !== offset || !Array.isArray(page.items) || !page.items.length) {
              setPageError("\u672A\u6536\u5230\u6240\u8BF7\u6C42\u7684\u9875\u9762\uFF0C\u4ECD\u663E\u793A\u4E0A\u6B21\u7ED3\u679C\u3002");
              return;
            }
            if (JSON.stringify(page.items) === JSON.stringify(tplItems)) {
              setPageError("\u63A5\u53E3\u91CD\u590D\u8FD4\u56DE\u540C\u4E00\u9875\uFF0C\u4ECD\u663E\u793A\u4E0A\u6B21\u7ED3\u679C\u3002");
              return;
            }
          }
          setData(r);
        },
        (e) => fail(e?.message || e)
      );
    };
    import_react2.default.useEffect(() => {
      query({
        q: void 0,
        kind: void 0,
        category: void 0,
        engagement: void 0,
        asset_target: void 0,
        verified: void 0
      });
    }, [refreshKey]);
    const open = (id) => {
      if (openId === id) {
        setOpenId(null);
        setDetail(null);
        return;
      }
      setOpenId(id);
      setDetail(null);
      setDetailBusy(true);
      api({ op: "pocGet", id }).then(
        (r) => {
          setDetailBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u8BFB\u53D6\u5931\u8D25" });
            return;
          }
          setDetail(r);
        },
        (e) => {
          setDetailBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const copy = (text, label) => copyWithFeedback(text, label, (okFlag, message) => {
      setMsg(okFlag ? { ok: message } : { err: message });
    });
    const useIt = (row) => {
      api({ op: "pocUse", id: row.id, used_on: "\u63A7\u5236\u53F0\u624B\u52A8\u6807\u8BB0" }).then(
        () => {
          setMsg({ ok: "\u5DF2\u8BB0\u4E00\u6B21\u590D\u7528\uFF1A" + row.title });
          query();
        },
        (e) => setMsg({ err: String(e && e.message || e) })
      );
    };
    const stats = data?.stats || {};
    const items = Array.isArray(data?.items) ? data.items : [];
    const tpl = data?.templates || {};
    const { fileCount, localCount, catShown, conflict } = categoryCounts(tpl);
    const tplItems = Array.isArray(tpl.items) ? tpl.items : [];
    const categories = Array.isArray(stats.byCategory) ? stats.byCategory : [];
    const tplMatched = validCount(tpl.matched);
    const tplStart = validCount(tpl.offset);
    const pageKnown = tplMatched != null && tplStart != null && tplStart + tplItems.length <= tplMatched;
    const turnTpl = (next) => {
      const offset = Math.max(0, next);
      query({ templateOffset: offset });
    };
    const card = (x) => {
      const isOpen = openId === x.id;
      const d = isOpen && detail && detail.id === x.id ? detail : null;
      return h2(
        "div",
        { key: "p" + x.id, className: "rt-kb" + (isOpen ? " open" : "") },
        h2(
          "div",
          {
            className: "rt-kb-head",
            role: "button",
            tabIndex: 0,
            "aria-expanded": isOpen ? "true" : "false",
            onClick: () => open(x.id),
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open(x.id);
              }
            }
          },
          h2("span", { className: "rt-sec-caret" }, isOpen ? "\u25BE" : "\u25B8"),
          h2(
            "span",
            { className: "rt-kb-kind k-" + (x.kind || "poc") },
            POC_KIND_LABEL[x.kind] || x.kind || "POC"
          ),
          h2("span", { className: "rt-kb-title" }, x.title),
          x.cve ? h2("span", { className: "rt-tag rt-tag-passive" }, x.cve) : null,
          x.component ? h2("span", { className: "rt-tag" }, x.component) : null,
          x.verified === 1 ? h2("span", { className: "rt-tag rt-tag-live" }, "\u5DF2\u9A8C\u8BC1") : h2("span", { className: "rt-tag rt-tag-warn" }, "\u672A\u9A8C\u8BC1"),
          h2("div", { className: "rt-spacer" }),
          h2(
            "span",
            { className: "rt-tag" },
            POC_SOURCE_LABEL[x.source] || x.source || "\u2014"
          ),
          x.hit_count ? h2("span", { className: "rt-tag" }, "\u590D\u7528 " + x.hit_count) : null
        ),
        /* 来源行：归类 · 影响版本 · 建立时间 · 来源靶标 · 发现资产 —— 一条知识"什么时候、
             在哪个单位的哪台资产上发现的"一眼可见 */
        h2(
          "div",
          { className: "rt-kb-sub" },
          [
            x.category ? "\u5F52\u7C7B " + (POC_CAT_NAME[x.category] || x.category) : null,
            x.versions ? "\u5F71\u54CD\u7248\u672C " + x.versions : null,
            x.language || null,
            x.tags || null,
            "\u5EFA\u7ACB\u65F6\u95F4 " + fmt(x.created_at),
            x.engagement_name || x.engagement_id ? "\u6765\u6E90\u9776\u6807 " + (x.engagement_name || x.engagement_id) : null,
            x.asset_target ? "\u53D1\u73B0\u8D44\u4EA7 " + x.asset_target : null,
            x.found_by_agent ? "\u53D1\u73B0\u89D2\u8272 " + (ROLE_LABEL[x.found_by_agent] || x.found_by_agent) : null,
            x.source_url ? "\u6765\u6E90 " + x.source_url : null
          ].filter(Boolean).join(" \xB7 ")
        ),
        isOpen ? h2(
          "div",
          { className: "rt-kb-body" },
          detailBusy && !d ? h2("div", { className: "rt-empty" }, "\u8BFB\u53D6\u4E2D\u2026") : null,
          d ? h2(
            "div",
            null,
            d.usage ? h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u7528\u6CD5"),
              h2("span", { className: "rt-mono" }, d.usage)
            ) : null,
            d.description ? h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u8BF4\u660E"),
              h2("span", null, d.description)
            ) : null,
            d.verified_note ? h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u9A8C\u8BC1\u8BC1\u636E"),
              h2("span", null, d.verified_note)
            ) : null,
            d.used_on ? h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u6700\u8FD1\u4F7F\u7528"),
              h2("span", null, d.used_on)
            ) : null,
            d.path ? h2(
              "div",
              { className: "rt-kv" },
              h2("b", null, "\u843D\u76D8"),
              h2("span", { className: "rt-mono" }, d.path)
            ) : null,
            h2(
              "div",
              { className: "rt-kb-actions" },
              h2(
                "button",
                {
                  className: "rt-btn",
                  disabled: !d.content,
                  onClick: () => copy(d.content || "", "POC \u6B63\u6587")
                },
                "\u590D\u5236\u6B63\u6587"
              ),
              h2(
                "button",
                { className: "rt-btn", onClick: () => useIt(x) },
                "\u8BB0\u4E00\u6B21\u590D\u7528"
              ),
              d.source_url ? h2(
                "button",
                {
                  className: "rt-btn",
                  onClick: () => copy(d.source_url, "\u6765\u6E90\u94FE\u63A5")
                },
                "\u590D\u5236\u6765\u6E90"
              ) : null
            ),
            d.content ? h2(
              "pre",
              { className: "rt-rep-http" },
              d.content.length > 12e3 ? d.content.slice(0, 12e3) + "\n\u2026\uFF08\u5DF2\u622A\u65AD\uFF0C\u5B8C\u6574\u5185\u5BB9\u89C1\u843D\u76D8\u6587\u4EF6\uFF09" : d.content
            ) : h2(
              "div",
              { className: "rt-empty" },
              "\u8FD9\u6761\u53EA\u6709\u5143\u6570\u636E\uFF0C\u6CA1\u6709\u6B63\u6587 \u2014\u2014 \u62FF\u5230\u6B63\u6587\u540E\u7528 redteam_poc_update \u8865\u4E0A"
            )
          ) : null
        ) : null
      );
    };
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u77E5\u8BC6\u5E93 \xB7 POC / EXP"),
        h2(
          "span",
          { className: "rt-tag" },
          "\u77E5\u8BC6\u5E93 " + (validCount(stats.total) ?? "\u2014")
        ),
        h2(
          "span",
          { className: "rt-tag rt-tag-live" },
          "\u5DF2\u9A8C\u8BC1 " + (validCount(stats.verified) ?? "\u2014")
        ),
        h2(
          "span",
          { className: "rt-tag" },
          "\u7D2F\u8BA1\u590D\u7528 " + (validCount(stats.reused) ?? "\u2014")
        ),
        (stats.uncategorized || 0) > 0 && (stats.uncategorized || 0) !== stats.total ? h2(
          "span",
          {
            className: "rt-tag rt-tag-warn",
            title: "\u8FD9\u4E9B\u6761\u76EE\u8FD8\u6CA1\u5F52\u7C7B\uFF1A\u667A\u80FD\u4F53\u56DE\u586B\u65F6\u7528 redteam_poc_add \u7684 category \u53C2\u6570\u6807\u4E00\u4E0B"
          },
          "\u672A\u5F52\u7C7B " + stats.uncategorized
        ) : null,
        data ? h2(
          "span",
          { className: "rt-tag rt-tag-passive" },
          "\u672C\u673A\u6587\u4EF6 " + (fileCount ?? "\u2014")
        ) : null,
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn" + (grouped ? " rt-btn-primary" : ""),
            title: "\u6309\u5F52\u7C7B\u5206\u7EC4\u663E\u793A / \u5E73\u94FA\u663E\u793A",
            onClick: () => setGrouped(!grouped)
          },
          grouped ? "\u6309\u5F52\u7C7B\u5206\u7EC4" : "\u5E73\u94FA\u663E\u793A"
        ),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: () => query() },
          busy ? "\u68C0\u7D22\u4E2D\u2026" : "\u5237\u65B0"
        )
      ),
      /* 归类总览：点一下就是按该类筛选，一眼看清"哪类武器攒了多少、哪类还是空的" */
      h2(
        "div",
        { className: "rt-kb-cats" },
        categories.filter(
          (c) => c.n > 0 || localCount(c) > 0 || POC_CAT_ORDER.includes(c.code)
        ).map(
          (c) => h2(
            "span",
            {
              key: c.code,
              className: "rt-concl-i" + (category === c.code ? " on" : ""),
              title: (c.hint || POC_CAT_NAME[c.code] || c.code) + " \xB7 \u672C\u673A\u6A21\u677F " + (localCount(c) ?? "\u672A\u63D0\u4F9B") + " \xB7 \u77E5\u8BC6\u5E93 " + (validCount(c.n) ?? "\u672A\u63D0\u4F9B") + (c.verified ? "\uFF08\u5DF2\u9A8C\u8BC1 " + c.verified + "\uFF09" : ""),
              onClick: () => {
                const next = category === c.code ? "" : c.code;
                setCategory(next);
                query({ category: next || void 0 });
              }
            },
            h2("b", null, catShown(c)),
            h2(
              "span",
              null,
              (POC_CAT_NAME[c.code] || c.code) + (c.verified ? "\uFF08\u5DF2\u9A8C\u8BC1 " + c.verified + "\uFF09" : "")
            )
          )
        )
      ),
      h2(
        "div",
        { className: "rt-kb-filter" },
        h2("input", {
          className: "rt-input",
          style: { flex: 1, minWidth: 140 },
          placeholder: "\u641C CVE / \u7EC4\u4EF6 / \u5173\u952E\u5B57\uFF08\u6B63\u6587\u4E5F\u4F1A\u641C\uFF09",
          value: q,
          onChange: (e) => setQ(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") query();
          }
        }),
        h2(
          "select",
          {
            className: "rt-input",
            style: { maxWidth: 120 },
            value: category,
            onChange: (e) => {
              setCategory(e.target.value);
              query({ category: e.target.value || void 0 });
            }
          },
          h2("option", { value: "" }, "\u5168\u90E8\u5F52\u7C7B"),
          POC_CAT_ORDER.map(
            (k) => h2("option", { key: k, value: k }, POC_CAT_NAME[k])
          )
        ),
        h2(
          "select",
          {
            className: "rt-input",
            style: { maxWidth: 120 },
            value: engagement,
            onChange: (e) => {
              setEngagement(e.target.value);
              query({ engagement: e.target.value || void 0 });
            }
          },
          h2("option", { value: "" }, "\u5168\u90E8\u6765\u6E90\u9776\u6807"),
          (Array.isArray(stats.byEngagement) ? stats.byEngagement : []).map(
            (e) => h2(
              "option",
              { key: e.engagement, value: e.engagement },
              e.engagement + "\uFF08" + e.n + "\uFF09"
            )
          )
        ),
        h2("input", {
          className: "rt-input",
          style: { width: 120 },
          placeholder: "\u53D1\u73B0\u8D44\u4EA7\u7B5B\u9009",
          value: assetTarget,
          onChange: (e) => setAssetTarget(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") query();
          }
        }),
        h2(
          "select",
          {
            className: "rt-input",
            style: { maxWidth: 110 },
            value: kind,
            onChange: (e) => {
              setKind(e.target.value);
              query({ kind: e.target.value || void 0 });
            }
          },
          h2("option", { value: "" }, "\u5168\u90E8\u7C7B\u578B"),
          Object.keys(POC_KIND_LABEL).map(
            (k) => h2("option", { key: k, value: k }, POC_KIND_LABEL[k])
          )
        ),
        h2(
          "label",
          { className: "rt-kb-check" },
          h2("input", {
            type: "checkbox",
            checked: verifiedOnly,
            onChange: (e) => {
              setVerifiedOnly(e.target.checked);
              query({ verified: e.target.checked || void 0 });
            }
          }),
          "\u53EA\u770B\u5DF2\u9A8C\u8BC1"
        ),
        h2(
          "button",
          { className: "rt-btn rt-btn-primary", onClick: () => query() },
          "\u68C0\u7D22"
        )
      ),
      msg ? h2(
        "div",
        { className: msg.err ? "rt-err" : "rt-foot" },
        msg.err || msg.ok
      ) : null,
      err ? h2(
        "div",
        { className: "rt-err", role: "alert" },
        "\u77E5\u8BC6\u5E93\u8BFB\u53D6\u5931\u8D25 \xB7 " + err
      ) : null,
      data && !busy ? h2(
        "div",
        { className: "rt-foot", role: "status" },
        !Array.isArray(tpl.items) ? "\u672A\u6536\u5230\u672C\u673A\u6587\u4EF6\u660E\u7EC6\u3002" : !tplItems.length && fileCount > 0 ? "\u672C\u673A\u7EDF\u8BA1\u5230 " + fileCount + " \u4E2A\u6587\u4EF6\uFF0C\u672C\u6B21\u6CA1\u6709\u8FD4\u56DE\u672C\u673A\u8BB0\u5F55\u3002" : "\u672C\u9875\u8FD4\u56DE\u672C\u673A\u8BB0\u5F55 " + tplItems.length + " \u6761\u3002",
        conflict ? "\u672C\u673A\u5206\u7C7B\u8BA1\u6570\u5B58\u5728\u51B2\u7A81\u3002\u53D7\u5F71\u54CD\u7684\u5206\u7C7B\u4EC5\u663E\u793A\u5DF2\u77E5\u7684\u5E93\u8BB0\u5F55\u6570\uFF0C\u5408\u8BA1\u672A\u77E5\u3002" : categories.length === 0 ? "\u672A\u6536\u5230\u5206\u7C7B\u7EDF\u8BA1\u3002" : categories.some(
          (c) => localCount(c) == null || validCount(c.n) == null
        ) ? "\u5206\u7C7B\u7EDF\u8BA1\u4E0D\u5B8C\u6574\u3002\u300C\u2014\u300D\u8868\u793A\u603B\u6570\u672A\u77E5\uFF0C\u300C\u5E93\u300D\u4EC5\u8BA1\u77E5\u8BC6\u5E93\u8BB0\u5F55\u3002" : null
      ) : null,
      pageError ? h2("div", { className: "rt-err", role: "alert" }, pageError) : null,
      !err && data && data.dbPath ? h2(
        "div",
        { className: "rt-foot", style: { marginBottom: 6, fontSize: 11 } },
        "\u77E5\u8BC6\u5E93\uFF1A" + data.dbPath + (data.root ? "\uFF08\u6839\u76EE\u5F55 " + data.root + "\uFF09" : "")
      ) : null,
      h2(
        "div",
        { className: "rt-table" },
        (() => {
          if (!grouped) return items.map(card);
          const buckets = /* @__PURE__ */ new Map();
          for (const x of items) {
            const code = POC_CAT_NAME[x.category] ? x.category : "other";
            if (!buckets.has(code)) buckets.set(code, []);
            buckets.get(code).push(x);
          }
          const order = POC_CAT_ORDER.filter((c) => buckets.has(c));
          for (const code of buckets.keys())
            if (!order.includes(code)) order.push(code);
          const out = [];
          for (const code of order) {
            const list = buckets.get(code);
            out.push(
              h2(
                "div",
                { key: "g" + code, className: "rt-kb-cat" },
                h2(
                  "span",
                  { className: "rt-kb-cat-name" },
                  POC_CAT_NAME[code] || code
                ),
                h2("span", { className: "rt-tag" }, list.length + " \u6761"),
                h2(
                  "span",
                  { className: "rt-tag rt-tag-live" },
                  "\u5DF2\u9A8C\u8BC1 " + list.filter((x) => x.verified === 1).length
                ),
                h2("span", { className: "rt-spacer" }),
                h2(
                  "span",
                  {
                    style: {
                      fontSize: 11,
                      color: "var(--dsw-alias-label-secondary)"
                    }
                  },
                  "\u6700\u8FD1\u5EFA\u7ACB " + fmt(
                    list.map((x) => x.created_at).filter(Boolean).sort().pop()
                  )
                )
              )
            );
            for (const x of list) out.push(card(x));
          }
          return out;
        })(),
        tplItems.length ? h2(
          "div",
          { className: "rt-kb-tpl" },
          h2(
            "div",
            { className: "rt-ap-sub" },
            pageKnown ? "\u672C\u673A\u8BB0\u5F55 \xB7 " + (tplStart + 1) + "\u2013" + (tplStart + tplItems.length) + " / " + tplMatched : "\u672C\u673A\u8BB0\u5F55 \xB7 \u672C\u6B21\u8FD4\u56DE " + tplItems.length + " \u6761\u3002\u5206\u9875\u4FE1\u606F\u7F3A\u5931\u6216\u4E0D\u4E00\u81F4\uFF0C\u65E0\u6CD5\u786E\u8BA4\u9875\u7801\u3002"
          ),
          tplItems.map(
            (t, i) => h2(
              "div",
              { key: "t" + tplStart + "-" + i, className: "rt-kb-tpl-row" },
              h2("span", { className: "rt-tag" }, t.severity || "\u2014"),
              t.category ? h2(
                "span",
                { className: "rt-tag" },
                POC_CAT_NAME[t.category] || t.category
              ) : null,
              h2(
                "span",
                { className: "rt-mono rt-kb-tpl-path", title: t.path },
                t.path
              ),
              h2(
                "span",
                { className: "rt-kb-tpl-name", title: t.name },
                t.name || ""
              ),
              h2(
                "button",
                {
                  className: "rt-btn",
                  style: { padding: "0 6px", fontSize: 10.5 },
                  onClick: () => copy("nuclei -t " + t.path + " -u <\u76EE\u6807>", "\u6A21\u677F\u547D\u4EE4")
                },
                "\u590D\u5236\u547D\u4EE4"
              )
            )
          ),
          h2(
            "div",
            { className: "rt-kb-actions" },
            h2(
              "button",
              {
                className: "rt-btn",
                disabled: busy || !pageKnown || !!pageError || tplStart <= 0,
                onClick: () => turnTpl(tplStart - tplPageSize)
              },
              "\u4E0A\u4E00\u9875"
            ),
            h2(
              "button",
              {
                className: "rt-btn",
                disabled: busy || !pageKnown || !!pageError || tplStart + tplItems.length >= tplMatched,
                onClick: () => turnTpl(tplStart + tplPageSize)
              },
              "\u4E0B\u4E00\u9875"
            )
          ),
          tpl.dir ? h2(
            "div",
            { className: "rt-foot" },
            h2("span", null, "\u6A21\u677F\u76EE\u5F55\uFF1A" + tpl.dir)
          ) : null
        ) : null,
        busy ? h2(
          "div",
          { className: "rt-empty", role: "status" },
          data ? "\u6B63\u5728\u5237\u65B0\uFF0C\u4ECD\u663E\u793A\u4E0A\u6B21\u7ED3\u679C\u2026" : "\u52A0\u8F7D\u4E2D\u2026"
        ) : null,
        data && !busy && !items.length && !tplItems.length ? h2(
          "div",
          { className: "rt-empty" },
          !Array.isArray(data.items) ? "\u672A\u6536\u5230\u77E5\u8BC6\u5E93\u5217\u8868\u3002" : stats.total === 0 ? "\u77E5\u8BC6\u5E93\u6682\u65E0\u8BB0\u5F55\u3002" : "\u5F53\u524D\u9875\u6CA1\u6709\u77E5\u8BC6\u5E93\u8BB0\u5F55\u3002",
          tpl.dir ? h2(
            "div",
            {
              style: { marginTop: 6, fontSize: 11 },
              className: "rt-mono"
            },
            "\u6A21\u677F\u76EE\u5F55\uFF1A" + tpl.dir
          ) : null
        ) : null
      ),
      h2(
        "div",
        { className: "rt-foot" },
        h2(
          "span",
          null,
          "\u5168\u5C40\u5171\u4EAB\uFF08\u8DE8\u9776\u6807\uFF09\uFF5C \u843D\u76D8\uFF1Apocs/<code>/ \uFF5C \u53EA\u6536\u5F55\u901A\u7528\u53EF\u590D\u7528\u7684 POC/EXP\uFF0C\u9776\u6807\u4E13\u7528\u811A\u672C\u8D70\u300C\u653B\u51FB\u6587\u4EF6\u300D"
        )
      )
    );
  }
  function EnvironmentCheck() {
    const [report, setReport] = import_react2.default.useState(null);
    const [selected, setSelected] = import_react2.default.useState([]);
    const [confirming, setConfirming] = import_react2.default.useState(false);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [error, setError] = import_react2.default.useState("");
    const job = report?.job;
    const running = !!job?.running;
    const disabled = busy || running;
    const chosen = report?.items.filter((item) => selected.includes(item.id)) || [];
    const read = async (install = false) => {
      setBusy(true);
      setError("");
      setConfirming(false);
      try {
        const r = await api(
          install ? { op: "ordinaryInstall", confirmed: true, ids: selected } : { op: "ordinaryCheck" }
        );
        if (!r?.ok || !Array.isArray(r.items) || !Array.isArray(r.checks))
          throw Error(r?.error || "\u5BBF\u4E3B\u672A\u8FD4\u56DE\u81EA\u68C0\u7ED3\u679C\uFF0C\u8BF7\u6838\u5BF9\u63D2\u4EF6\u7248\u672C\u3002");
        setReport(r);
        setSelected(
          r.items.filter((item) => item.installable).map((item) => item.id)
        );
      } catch (e) {
        setError(
          (install ? "\u5B89\u88C5\u72B6\u6001\u672A\u786E\u8BA4\uFF0C\u8BF7\u91CD\u65B0\u81EA\u68C0\u3002" : "\u81EA\u68C0\u5931\u8D25\u3002") + e.message
        );
        setReport(null);
      } finally {
        setBusy(false);
      }
    };
    import_react2.default.useEffect(() => {
      if (!running || busy) return;
      const timer = setTimeout(() => read(), 1800);
      return () => clearTimeout(timer);
    }, [running, busy, report]);
    return h2(
      "section",
      { className: "rt-card", "aria-label": "\u57FA\u7840\u73AF\u5883" },
      h2(
        "div",
        { className: "rt-env-head" },
        h2(
          "h4",
          null,
          "\u57FA\u7840\u73AF\u5883",
          report ? " \xB7 " + platformLabel(platformDisplay(report.platform)) : ""
        ),
        h2(
          "button",
          { className: "rt-btn", disabled, onClick: () => read() },
          running ? "\u6B63\u5728\u5B89\u88C5\u2026" : busy ? "\u68C0\u67E5\u4E2D\u2026" : "\u4E00\u952E\u73AF\u5883\u81EA\u68C0"
        )
      ),
      h2(
        "p",
        { className: "rt-env-note" },
        "\u53EA\u8BFB\u68C0\u67E5 DSH \u6240\u5728\u8BBE\u5907\u7684\u8FD0\u884C\u73AF\u5883\u548C\u5DF2\u4FDD\u5B58\u914D\u7F6E\u3002\u4E0D\u4F1A\u4FDD\u5B58\u8868\u5355\u3001\u6267\u884C\u68C0\u6D4B\u5230\u7684\u547D\u4EE4\u6216\u4FEE\u6539\u4EE3\u7406\u3002"
      ),
      error && h2("p", { className: "rt-err", role: "alert" }, error),
      report && h2(
        import_react2.default.Fragment,
        null,
        h2(
          "div",
          { className: "rt-env-grid" },
          [...report.checks, ...report.items].map(
            (item) => h2(
              "div",
              { key: item.label, className: "rt-env-line" },
              item.installable ? h2(
                "label",
                null,
                h2("input", {
                  type: "checkbox",
                  disabled: disabled || confirming,
                  checked: selected.includes(item.id),
                  onChange: (e) => setSelected(
                    e.target.checked ? [...selected, item.id] : selected.filter((id) => id !== item.id)
                  )
                }),
                " ",
                item.label
              ) : h2("span", null, item.label),
              h2(
                "span",
                {
                  className: "rt-tag " + (item.issue || item.present === false ? "rt-tag-warn" : "rt-tag-live")
                },
                item.detail
              )
            )
          )
        ),
        h2(
          "div",
          { role: "status" },
          running && h2("p", null, "\u6B63\u5728\u5904\u7406 ", job.current, "\uFF0C\u5B8C\u6210\u540E\u81EA\u52A8\u590D\u67E5\u3002"),
          job && !running && h2("div", { className: "rt-env-note" }, "\u6700\u8FD1\u5B89\u88C5\u7ED3\u679C"),
          job?.results.map(
            (result) => h2(
              "div",
              {
                key: result.label,
                className: result.error ? "rt-err" : "rt-env-note"
              },
              result.label,
              " \xB7 ",
              result.error || result.status
            )
          ),
          job?.error && h2("div", { className: "rt-err" }, job.error)
        ),
        !running && report.items.some((item) => !item.present) && h2(
          "p",
          { className: "rt-env-note" },
          report.blocked || "\u4EC5\u52FE\u9009\u9700\u8981\u8865\u88C5\u7684\u666E\u901A\u4F9D\u8D56\u3002\u672A\u627E\u5230\u8868\u793A\u5F53\u524D\u5BBF\u4E3B\u672A\u5728\u5E38\u7528\u76EE\u5F55\u6216\u641C\u7D22\u8DEF\u5F84\u4E2D\u53D1\u73B0\u8BE5\u547D\u4EE4\u3002"
        ),
        !running && report.items.some((item) => item.installable) && (confirming ? h2(
          "div",
          null,
          h2(
            "p",
            null,
            "\u5C06\u901A\u8FC7 ",
            report.manager,
            " \u5728 DSH \u6240\u5728\u8BBE\u5907\u5B89\u88C5 ",
            chosen.map((item) => item.label).join("\u3001"),
            "\u3002\u5305\u7BA1\u7406\u5668\u53EF\u80FD\u540C\u65F6\u5B89\u88C5\u6240\u9700\u7684\u4F9D\u8D56\u3002\u5DF2\u6709\u9879\u4F1A\u8DF3\u8FC7\uFF0C\u4E0D\u81EA\u52A8\u63D0\u6743\u3002"
          ),
          h2(
            "div",
            { className: "rt-env-head" },
            h2(
              "button",
              {
                className: "rt-btn",
                disabled,
                onClick: () => setConfirming(false)
              },
              "\u53D6\u6D88"
            ),
            h2(
              "button",
              {
                className: "rt-btn rt-btn-primary",
                disabled: disabled || !chosen.length,
                onClick: () => read(true)
              },
              "\u786E\u8BA4\u5B89\u88C5"
            )
          )
        ) : h2(
          "button",
          {
            className: "rt-btn rt-btn-primary",
            style: { marginTop: 8 },
            disabled: disabled || !chosen.length,
            onClick: () => setConfirming(true)
          },
          "\u5B89\u88C5\u6240\u9009\u4F9D\u8D56\uFF08",
          chosen.length,
          "\uFF09"
        ))
      )
    );
  }
  function EnvTab(props) {
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [draft, setDraft] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [msg, setMsg] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [folderPath, setFolderPath] = import_react2.default.useState("");
    const applyDraftFrom = (r) => {
      const c = r && r.config || {};
      setDraft({
        platform: c.platform || "auto",
        toolkitDir: c.toolkitDir || "",
        nucleiTemplatesDir: c.nucleiTemplatesDir || "",
        binDirsText: (c.binDirs || []).join("\n"),
        tools: Object.assign({}, c.tools || {}),
        env: Object.assign(
          { FOFA_KEY: "", REDTEAM_VPS_HOST: "", REDTEAM_VPS_KEY: "" },
          c.env || {}
        ),
        notes: c.notes || ""
      });
      if (c.toolkitDir) setFolderPath(c.toolkitDir);
    };
    const load = () => {
      setBusy(true);
      setMsg(null);
      api({ op: "platformConfigGet" }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setData(r);
          applyDraftFrom(r);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [refreshKey]);
    const save = () => {
      if (!draft) return;
      setBusy(true);
      setMsg(null);
      const config = {
        platform: draft.platform,
        toolkitDir: draft.toolkitDir,
        nucleiTemplatesDir: draft.nucleiTemplatesDir,
        binDirs: String(draft.binDirsText || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
        tools: draft.tools,
        env: draft.env,
        notes: draft.notes,
        envAdaptConfigured: true,
        envAdaptSkip: false
      };
      api({ op: "platformConfigSave", config }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u4FDD\u5B58\u5931\u8D25" });
            return;
          }
          setData(r);
          setMsg({
            ok: "\u5DF2\u4FDD\u5B58\u5230 " + (r.config && r.config.path || "$DSH_HOME/redteam/config.json")
          });
          applyDraftFrom(r);
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const assignFolder = () => {
      const dir = String(
        folderPath || draft && draft.toolkitDir || ""
      ).trim();
      if (!dir) {
        setMsg({ err: "\u8BF7\u5148\u586B\u5199\u5DE5\u5177\u6240\u5728\u6587\u4EF6\u5939\u8DEF\u5F84" });
        return;
      }
      setBusy(true);
      setMsg(null);
      api({ op: "platformAssignToolkit", dir }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u81EA\u52A8\u5206\u914D\u5931\u8D25" });
            return;
          }
          setData(r);
          applyDraftFrom(r);
          setMsg({
            ok: "\u5DF2\u4ECE\u6587\u4EF6\u5939\u5206\u914D " + (r.assignedCount || 0) + " \u4E2A\u5DE5\u5177" + (r.nucleiTemplatesDir ? "\uFF0C\u5E76\u8BC6\u522B nuclei-templates" : "")
          });
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const setTool = (id, value) => setDraft(
      (d) => d ? Object.assign({}, d, {
        tools: Object.assign({}, d.tools, { [id]: value })
      }) : d
    );
    const setEnv = (key, value) => setDraft(
      (d) => d ? Object.assign({}, d, {
        env: Object.assign({}, d.env, { [key]: value })
      }) : d
    );
    const runtime = data && data.runtime || {};
    const adapt = data && data.adapt || {};
    const tools = data && data.tools && data.tools.items || [];
    const found = tools.filter((t) => t.path).length;
    const defaultToolkit = data && data.toolkitDir || "$DSH_HOME/redteam/toolkit";
    const defaultNuclei = data && data.nucleiTemplatesDir || defaultToolkit + "/nuclei-templates";
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u73AF\u5883\u9002\u914D"),
        h2(
          "span",
          { className: "rt-tag" },
          platformLabel(
            runtime.nodePlatform ? platformDisplay(runtime.nodePlatform, data?.config?.platform) : runtime.effective || "unknown"
          )
        ),
        adapt.kali ? h2("span", { className: "rt-tag rt-tag-live" }, "Kali") : null,
        h2(
          "span",
          {
            className: "rt-tag" + (adapt.ready ? " rt-tag-live" : " rt-tag-warn")
          },
          adapt.ready ? "\u5C31\u7EEA \xB7 " + (adapt.reason || "") : "\u5F85\u914D\u7F6E"
        ),
        h2(
          "span",
          { className: "rt-tag" + (found ? " rt-tag-live" : " rt-tag-warn") },
          "\u5DE5\u5177 " + found + "/" + tools.length
        ),
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: load },
          busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0"
        ),
        h2(
          "button",
          {
            className: "rt-btn rt-btn-primary",
            disabled: busy || !draft,
            onClick: save
          },
          "\u4FDD\u5B58"
        )
      ),
      h2(
        "div",
        { className: "rt-pane", style: { minHeight: 0 } },
        err ? h2("div", { className: "rt-err" }, err) : null,
        msg ? h2(
          "div",
          { className: msg.err ? "rt-err" : "rt-foot" },
          msg.err || msg.ok
        ) : null,
        h2(EnvironmentCheck),
        h2(
          "div",
          {
            className: "rt-card",
            style: { margin: "0 0 8px", fontSize: 12, lineHeight: 1.6 }
          },
          adapt.message || "\u5747\u53EF\u9009\u586B\uFF1A\u7559\u7A7A\u5219\u7528\u9ED8\u8BA4\u8DEF\u5F84/\u81EA\u52A8\u67E5\u627E\u3002\u586B\u4E86\u7684\u8986\u76D6\u9ED8\u8BA4\u3002\u5BC6\u94A5\u7C7B\u53EA\u5728\u9700\u8981\u6D4B\u7ED8/\u53CD\u5F39\u65F6\u624D\u586B\u3002"
        ),
        h2(
          "div",
          {
            className: "rt-card",
            style: { margin: "0 0 8px", fontSize: 12, lineHeight: 1.6 }
          },
          h2(
            "div",
            { style: { fontWeight: 600, marginBottom: 6 } },
            "\u6574\u5305\u6587\u4EF6\u5939 \u2192 \u81EA\u52A8\u5206\u914D\u5DE5\u5177"
          ),
          h2(
            "div",
            { style: { marginBottom: 8, opacity: 0.9 } },
            "\u5DE5\u5177\u90FD\u5728\u540C\u4E00\u4E2A\u6587\u4EF6\u5939\uFF08\u542B\u5B50\u76EE\u5F55\uFF09\u65F6\uFF0C\u586B\u8DEF\u5F84\u540E\u70B9\u300C\u81EA\u52A8\u5206\u914D\u300D\uFF1A\u4F1A\u5199\u5165 toolkitDir\uFF0C\u5E76\u6309\u6587\u4EF6\u540D\u5339\u914D nmap / nuclei / fscan \u7B49\u586B\u5230\u4E0B\u65B9\u3002"
          ),
          h2(
            "div",
            { style: { display: "flex", gap: 8, alignItems: "center" } },
            h2("input", {
              className: "rt-input",
              style: { flex: 1 },
              placeholder: "\u4F8B\u5982 D:\\pentest-tools \u6216 /opt/toolkit",
              value: folderPath,
              onChange: (e) => setFolderPath(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter") assignFolder();
              }
            }),
            h2(
              "button",
              {
                className: "rt-btn rt-btn-primary",
                disabled: busy,
                onClick: assignFolder
              },
              busy ? "\u626B\u63CF\u4E2D\u2026" : "\u81EA\u52A8\u5206\u914D"
            )
          )
        ),
        data && data.hint ? h2(
          "div",
          {
            className: "rt-card",
            style: { margin: "0 0 8px", fontSize: 12, lineHeight: 1.6 }
          },
          data.hint
        ) : null,
        data && data.egress ? h2(
          "div",
          {
            className: "rt-card",
            style: { margin: "0 0 8px", fontSize: 12, lineHeight: 1.55 }
          },
          h2(
            "div",
            { style: { fontWeight: 600, marginBottom: 6 } },
            "\u51FA\u7F51\u72B6\u6001\uFF08\u501F\u9274 Z3r0 egress\uFF0C\u53EA\u8BFB\uFF09"
          ),
          h2(
            "div",
            { className: "rt-mono", style: { fontSize: 11 } },
            "HTTP_PROXY=" + (data.egress.http_proxy || "(\u7A7A)")
          ),
          h2(
            "div",
            { className: "rt-mono", style: { fontSize: 11 } },
            "HTTPS_PROXY=" + (data.egress.https_proxy || "(\u7A7A)")
          ),
          h2(
            "div",
            { className: "rt-mono", style: { fontSize: 11 } },
            "ALL_PROXY=" + (data.egress.all_proxy || "(\u7A7A)")
          ),
          h2(
            "div",
            { className: "rt-mono", style: { fontSize: 11 } },
            "NO_PROXY=" + (data.egress.no_proxy || "(\u7A7A)")
          ),
          h2(
            "div",
            { style: { marginTop: 6, opacity: 0.85 } },
            data.egress.note || ""
          )
        ) : null,
        !draft ? h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026") : h2(
          "div",
          null,
          h2(
            "div",
            { className: "rt-card" },
            h2("h4", null, "\u5E73\u53F0\u4E0E\u76EE\u5F55"),
            h2(
              "div",
              { style: { display: "grid", gap: 8 } },
              h2(
                "label",
                { style: { fontSize: 12 } },
                "\u5E73\u53F0\u6A21\u5F0F",
                h2(
                  "select",
                  {
                    className: "rt-input",
                    style: {
                      display: "block",
                      width: "100%",
                      marginTop: 4
                    },
                    value: draft.platform,
                    onChange: (e) => setDraft(
                      Object.assign({}, draft, {
                        platform: e.target.value
                      })
                    )
                  },
                  h2("option", { value: "auto" }, "auto\uFF08\u8DDF\u968F\u672C\u673A\uFF0C\u9ED8\u8BA4\uFF09"),
                  h2("option", { value: "windows" }, "windows"),
                  h2("option", { value: "linux" }, "linux")
                )
              ),
              h2(
                "label",
                { style: { fontSize: 12 } },
                "\u5DE5\u5177\u7BB1\u76EE\u5F55 toolkitDir\uFF08\u7559\u7A7A\uFF1D\u9ED8\u8BA4\uFF09",
                h2("input", {
                  className: "rt-input",
                  style: { display: "block", width: "100%", marginTop: 4 },
                  placeholder: "\u9ED8\u8BA4\uFF1A" + defaultToolkit,
                  value: draft.toolkitDir,
                  onChange: (e) => setDraft(
                    Object.assign({}, draft, {
                      toolkitDir: e.target.value
                    })
                  )
                })
              ),
              h2(
                "label",
                { style: { fontSize: 12 } },
                "nuclei \u6A21\u677F\u76EE\u5F55\uFF08\u7559\u7A7A\uFF1D\u81EA\u52A8\uFF1Atoolkit/nuclei-templates\uFF09",
                h2("input", {
                  className: "rt-input",
                  style: { display: "block", width: "100%", marginTop: 4 },
                  placeholder: "\u9ED8\u8BA4\uFF1A" + defaultNuclei,
                  value: draft.nucleiTemplatesDir,
                  onChange: (e) => setDraft(
                    Object.assign({}, draft, {
                      nucleiTemplatesDir: e.target.value
                    })
                  )
                })
              ),
              h2(
                "label",
                { style: { fontSize: 12 } },
                "\u5DE5\u5177\u641C\u7D22\u76EE\u5F55 binDirs\uFF08\u7559\u7A7A\uFF1D\u53EA\u641C toolkit + PATH\uFF1B\u6BCF\u884C\u4E00\u4E2A\uFF09",
                h2("textarea", {
                  className: "rt-input",
                  rows: 4,
                  style: {
                    display: "block",
                    width: "100%",
                    marginTop: 4,
                    fontFamily: "var(--dsw-font-mono, monospace)"
                  },
                  placeholder: "\u53EF\u9009\u3002\u4F8B\u5982\uFF1A" + String.fromCharCode(10) + "D:\\tools" + String.fromCharCode(10) + "D:\\pentest-bin",
                  value: draft.binDirsText,
                  onChange: (e) => setDraft(
                    Object.assign({}, draft, {
                      binDirsText: e.target.value
                    })
                  )
                })
              )
            )
          ),
          h2(
            "div",
            { className: "rt-card" },
            h2("h4", null, "\u5BC6\u94A5\u4E0E VPS\uFF08\u7559\u7A7A\uFF1D\u4E0D\u8986\u76D6\uFF1B\u8FDB\u7A0B\u73AF\u5883\u53D8\u91CF\u4F18\u5148\uFF09"),
            h2(
              "div",
              { style: { display: "grid", gap: 8 } },
              ["FOFA_KEY", "REDTEAM_VPS_HOST", "REDTEAM_VPS_KEY"].map(
                (k) => h2(
                  "label",
                  { key: k, style: { fontSize: 12 } },
                  k + "\uFF08\u53EF\u9009\uFF09",
                  h2("input", {
                    className: "rt-input",
                    style: {
                      display: "block",
                      width: "100%",
                      marginTop: 4
                    },
                    type: k === "FOFA_KEY" ? "password" : "text",
                    placeholder: k === "REDTEAM_VPS_KEY" ? "\u7559\u7A7A\uFF1B\u9700\u8981\u65F6\u586B\u79C1\u94A5\u7EDD\u5BF9\u8DEF\u5F84" : k === "REDTEAM_VPS_HOST" ? "\u7559\u7A7A\uFF1B\u9700\u8981\u65F6\u586B user@host" : "\u7559\u7A7A\uFF1B\u6D4B\u7ED8\u65F6\u518D\u586B",
                    value: draft.env && draft.env[k] || "",
                    onChange: (e) => setEnv(k, e.target.value)
                  })
                )
              )
            )
          ),
          h2(
            "div",
            { className: "rt-card" },
            h2("h4", null, "\u5DE5\u5177\u53EF\u6267\u884C\u6587\u4EF6\uFF08\u7559\u7A7A\uFF1D\u81EA\u52A8\u67E5\u627E\uFF09"),
            h2(
              "div",
              {
                style: {
                  fontSize: 11.5,
                  color: "var(--dsw-alias-label-secondary)",
                  marginBottom: 8
                }
              },
              "\u89E3\u6790\u987A\u5E8F\uFF1A\u672C\u8868\u7EDD\u5BF9\u8DEF\u5F84 \u2192 toolkitDir \u2192 binDirs \u2192 PATH\u3002\u7559\u7A7A\u5373\u8D70\u9ED8\u8BA4\u67E5\u627E\u3002"
            ),
            tools.map(
              (t) => h2(
                "div",
                { key: t.id, style: { marginBottom: 8 } },
                h2(
                  "div",
                  {
                    style: {
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      marginBottom: 4
                    }
                  },
                  h2(
                    "span",
                    { style: { fontWeight: 600, minWidth: 88 } },
                    t.label || t.id
                  ),
                  t.path ? h2(
                    "span",
                    { className: "rt-tag rt-tag-live", title: t.path },
                    t.source + " \xB7 \u5DF2\u627E\u5230"
                  ) : h2(
                    "span",
                    { className: "rt-tag rt-tag-warn" },
                    "\u672A\u627E\u5230\uFF08\u53EF\u7559\u7A7A\u7B49\u88C5\u597D\uFF09"
                  )
                ),
                h2("input", {
                  className: "rt-input",
                  style: { width: "100%" },
                  placeholder: "\u7559\u7A7A\u81EA\u52A8\u627E\uFF1A" + (t.names || []).slice(0, 3).join(" / "),
                  value: draft.tools && draft.tools[t.id] || "",
                  onChange: (e) => setTool(t.id, e.target.value)
                }),
                t.path ? h2(
                  "div",
                  {
                    className: "rt-mono",
                    style: {
                      fontSize: 10.5,
                      marginTop: 2,
                      opacity: 0.8
                    }
                  },
                  t.path
                ) : null
              )
            )
          ),
          h2(
            "div",
            { className: "rt-card" },
            h2("h4", null, "\u5907\u6CE8"),
            h2("textarea", {
              className: "rt-input",
              rows: 3,
              style: { width: "100%" },
              placeholder: "\u53EF\u9009\u3002\u4F8B\u5982\uFF1A\u5DE5\u5177\u6765\u81EA\u67D0\u67D0\u7EFF\u8272\u5305",
              value: draft.notes,
              onChange: (e) => setDraft(
                Object.assign({}, draft, { notes: e.target.value })
              )
            })
          ),
          h2(
            "div",
            { className: "rt-foot" },
            h2(
              "span",
              null,
              "\u914D\u7F6E\u6587\u4EF6\uFF1A" + (data && data.config && data.config.path || "$DSH_HOME/redteam/config.json") + " | \u7559\u7A7A\u5B57\u6BB5\u5168\u90E8\u8D70\u9ED8\u8BA4"
            )
          )
        )
      )
    );
  }
  function ScoreTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [openId, setOpenId] = import_react2.default.useState(null);
    const [form, setForm] = import_react2.default.useState(null);
    const [msg, setMsg] = import_react2.default.useState(null);
    const load = () => {
      if (!eng) return;
      setBusy(true);
      api({ op: "scores", engagement: eng }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setData(r);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const startEdit = (p) => setForm({
      id: p.id,
      name: p.name,
      category: p.category || "",
      points: p.points,
      description: p.description || "",
      enabled: p.enabled,
      builtin: p.builtin === true,
      src: p.src,
      cap: p.cap,
      rule: p.rule
    });
    const startNew = () => {
      setForm({
        name: "",
        category: "",
        points: 10,
        description: "",
        enabled: true,
        builtin: false
      });
      setMsg(null);
    };
    const setField = (k, v) => setForm((f) => Object.assign({}, f, { [k]: v }));
    const save = () => {
      if (!form || !form.name) {
        setMsg({ err: "\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A" });
        return;
      }
      setBusy(true);
      setMsg(null);
      api({ op: "saveScorePoint", engagement: eng, point: form }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u4FDD\u5B58\u5931\u8D25" });
            return;
          }
          if (r.overridden === false) {
            setMsg({
              err: "\u5DF2\u4FDD\u5B58\u300C\u542F\u7528/\u505C\u7528\u300D\u3002\u5206\u503C\u672A\u6539\u52A8\uFF1A\u8FD9\u662F\u968F\u300A\u5F97\u5206\u89C4\u5219\u300B\u5206\u53D1\u7684\u5185\u7F6E\u5F97\u5206\u70B9\uFF0C\u5206\u503C / \u4E0A\u9650 / \u8BA1\u5206\u53E3\u5F84\u7531\u89C4\u5219\u9501\u5B9A\uFF08\u540C\u4E00\u6761\u89C4\u5219\u7684\u4E0A\u9650\u6309\u7EC4\u5185\u6240\u6709\u5F97\u5206\u70B9\u7D2F\u8BA1\uFF0C\u5355\u72EC\u6539\u5206\u503C\u4F1A\u8BA9\u4E00\u6761\u547D\u4E2D\u5403\u6389\u6574\u7EC4\u4E0A\u9650\uFF09\u3002\u8981\u81EA\u5B9A\u4E49\u5206\u503C\u65F6\u8BF7\u300C+ \u65B0\u589E\u5F97\u5206\u70B9\u300D\u3002"
            });
          } else {
            setMsg({ ok: r.note || "\u5DF2\u4FDD\u5B58" });
          }
          setForm(null);
          load();
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const remove = () => {
      if (!form || !form.id) {
        setForm(null);
        return;
      }
      setBusy(true);
      setMsg(null);
      api({ op: "deleteScorePoint", engagement: eng, id: form.id }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u5220\u9664\u5931\u8D25" });
            return;
          }
          setMsg({ ok: "\u5DF2\u5220\u9664" });
          setForm(null);
          setOpenId(null);
          load();
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const summary = data && data.summary || {
      achievedPoints: 0,
      pointCount: 0,
      hitPointCount: 0,
      hitCount: 0,
      selfCreatedHits: 0,
      serviceCappedHits: 0
    };
    const items = data && data.items || [];
    const groups = data && data.ruleGroups && data.ruleGroups.length ? data.ruleGroups : [
      {
        key: "all",
        name: "",
        capSum: 0,
        points: 0,
        counted: 0,
        tiers: items
      }
    ];
    const rows = [];
    for (const g of groups) {
      if (g.name) {
        rows.push(
          h2(
            "div",
            { key: "g-" + g.key, className: "rt-score-group" },
            h2("span", null, g.name),
            h2(
              "span",
              { className: "rt-sg-sub" },
              g.tiers.length + " \u9879" + (g.capSum > 0 ? " \xB7 \u5404\u9879\u4E0A\u9650\u5408\u8BA1 " + g.capSum + " \u5206\uFF08\u5404\u9879\u72EC\u7ACB\uFF0C\u4E0D\u8DE8\u9879\u7D2F\u52A0\uFF09" : "")
            ),
            h2("div", { className: "rt-spacer" }),
            g.points > 0 ? h2(
              "span",
              { className: "rt-tag rt-tag-active" },
              "+" + g.points + " \u5206"
            ) : null
          )
        );
      }
      for (const p of g.tiers) {
        const achieved = p.hits.length > 0;
        const open = openId === p.id;
        rows.push(
          h2(
            "div",
            {
              key: "sp" + p.id,
              className: "rt-score-row",
              role: "button",
              tabIndex: 0,
              onClick: () => setOpenId(open ? null : p.id),
              onKeyDown: (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpenId(open ? null : p.id);
                }
              }
            },
            h2("span", { className: "rt-sec-caret" }, open ? "\u25BE" : "\u25B8"),
            h2(
              "span",
              null,
              h2(
                "span",
                {
                  className: achieved ? "rt-pri rt-pri-high" : "rt-pri rt-pri-low",
                  style: achieved ? {} : {
                    background: "var(--dsw-alias-bg-layer-2)",
                    color: "var(--dsw-alias-label-secondary)"
                  }
                },
                p.points + "\u5206"
              )
            ),
            h2(
              "span",
              { title: p.description || "" },
              p.name,
              p.tier ? h2("span", { className: "rt-scope" }, "\u3000" + p.tier) : null
            ),
            /* 命中与上限：这一条计入几次、上限用了多少（G3 各项上限独立，到顶就不再累计） */
            h2(
              "span",
              {
                title: p.capped > 0 ? "\u5DF2\u8BA1\u5165 " + p.counted + " \u6B21\uFF0C\u53E6\u6709 " + p.capped + " \u6761\u56E0\u300C" + (p.scope_label || "\u8BA1\u5206\u53E3\u5F84") + "\u300D\u6216\u5DF2\u8FBE\u4E0A\u9650\u4E0D\u8BA1\u5206" : p.scope_label || ""
              },
              h2(
                "span",
                { className: "rt-sec-count" },
                p.hits.length > 0 ? p.counted + " \u6B21\u547D\u4E2D" : "\u672A\u547D\u4E2D"
              ),
              p.cap > 0 ? h2(
                "span",
                { className: "rt-scope" },
                "\u3000\u4E0A\u9650 " + (p.cap_used === null ? 0 : p.cap_used) + "/" + p.cap
              ) : null
            ),
            h2(
              "span",
              { style: { textAlign: "right" } },
              p.earned > 0 ? h2(
                "span",
                { className: "rt-tag rt-tag-active" },
                "+" + p.earned + " \u5206"
              ) : h2(
                "span",
                { style: { color: "var(--dsw-alias-label-secondary)" } },
                "\u2014"
              )
            )
          )
        );
        if (!open) continue;
        const hitNodes = p.hits.map(
          (hh, hi) => h2(
            "div",
            {
              key: "h" + hh.id,
              className: "rt-hit-row" + (hh.self_created ? " self-created" : "") + (hh.capped ? " service-capped" : "")
            },
            h2("span", { className: "rt-hit-idx" }, String(hi + 1)),
            h2(
              "span",
              {
                className: "rt-hit-asset",
                title: hh.target || hh.asset_ip || ""
              },
              hh.asset_ip || hh.target || "\u672A\u6307\u5B9A\u8D44\u4EA7"
            ),
            hh.self_created ? h2(
              "span",
              {
                className: "rt-tag rt-tag-warn",
                title: "\u81EA\u5DF1\u6CE8\u518C/\u81EA\u5EFA\u7684\u8D26\u53F7\u4E0D\u7B97\u5F97\u5206\u6743\u9650\uFF0C\u53EA\u4F5C\u8FC7\u7A0B\u8BB0\u5F55"
              },
              "\u81EA\u5EFA \xB7 \u4E0D\u8BA1\u5206"
            ) : null,
            hh.capped ? h2(
              "span",
              {
                className: "rt-tag rt-tag-warn",
                title: hh.capped_reason || "\u540C\u4E00\u8D44\u4EA7\u540C\u4E00\u7AEF\u53E3\u53EA\u7B97\u5206\u503C\u6700\u9AD8\u7684\u4E00\u6761\uFF0C\u8FD9\u6761\u4E0D\u8BA1\u5206"
              },
              "\u670D\u52A1\u5DF2\u62FF\u6EE1 \xB7 \u4E0D\u8BA1\u5206" + (hh.service ? "\uFF08" + hh.service + "\uFF09" : "")
            ) : null,
            hh.shot_count ? h2(
              "span",
              {
                className: "rt-tag",
                title: "\u8FD9\u6761\u547D\u4E2D\u6709\u8BC1\u636E\u622A\u56FE\uFF08\u5C55\u5F00\u5F97\u5206\u70B9\u5373\u53EF\u770B\u5230\u4EE3\u8868\u56FE\uFF09"
              },
              "\u56FE " + hh.shot_count
            ) : null,
            h2("span", { className: "rt-hit-time" }, fmt(hh.recorded_at)),
            h2(
              "button",
              {
                className: "rt-btn",
                style: { padding: "0 5px", fontSize: 10.5 },
                title: "\u590D\u5236\u8FD9\u4E00\u6761",
                onClick: (e) => {
                  e.stopPropagation();
                  copyText(
                    (hh.asset_ip || hh.target || "") + "  " + (hh.evidence || "")
                  );
                }
              },
              "\u590D\u5236"
            ),
            hh.evidence ? h2(
              "span",
              { className: "rt-hit-txt", title: hh.evidence },
              String(hh.evidence).replace(/\n+/g, " ")
            ) : h2(
              "span",
              { className: "rt-hit-txt none" },
              "\u672A\u586B\u8D26\u53F7\u5BC6\u7801/\u7ED3\u679C"
            )
          )
        );
        rows.push(
          h2(
            "div",
            {
              key: "spd" + p.id,
              className: "rt-score-row",
              style: { cursor: "default", gridTemplateColumns: "1fr" }
            },
            h2(
              "div",
              { className: "rt-score-detail" },
              p.description ? h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u5F97\u5206\u6761\u4EF6"),
                h2("span", null, p.description)
              ) : null,
              h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u72B6\u6001"),
                h2(
                  "span",
                  null,
                  (p.enabled ? "\u542F\u7528" : "\u505C\u7528") + " \xB7 " + p.points + " \u5206/\u6B21 \xB7 \u547D\u4E2D " + p.hits.length + " \u6B21 = " + p.earned + " \u5206" + (p.self_created ? "\uFF08\u53E6\u6709 " + p.self_created + " \u6B21\u81EA\u5EFA\u4E0D\u8BA1\u5206\uFF09" : "") + (p.capped ? "\uFF08\u53E6\u6709 " + p.capped + " \u6B21\u540C\u670D\u52A1\u91CD\u590D\u547D\u4E2D\u4E0D\u8BA1\u5206\uFF09" : "")
                )
              ),
              p.capped ? h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u670D\u52A1\u5C01\u9876"),
                h2(
                  "span",
                  null,
                  p.service_summary + "\uFF1B\u8D26\u53F7\u6743\u9650\u4E0E\u6570\u636E\u5E93\u6743\u9650\u6309\u300C\u540C\u8D44\u4EA7\u540C\u7AEF\u53E3\u300D\u53EA\u7B97\u4E00\u6B21\uFF0C\u62FF\u5230\u6700\u9AD8\u6743\u9650\u8D26\u53F7\u5373\u8BE5\u670D\u52A1\u62FF\u6EE1"
                )
              ) : null,
              p.hits.length ? h2(
                "div",
                null,
                h2(ShotStrip, {
                  eng,
                  shots: p.shots,
                  total: p.shot_total,
                  title: "\u8BC1\u636E\u622A\u56FE \xB7 " + (p.shot_total || (p.shots || []).length) + " \u5F20"
                }),
                h2(
                  "div",
                  {
                    className: "rt-section",
                    style: { padding: "6px 0 0" }
                  },
                  "\u547D\u4E2D\u8BB0\u5F55 \xB7 " + p.hits.length + "\uFF08\u53EA\u8BB0\u8D44\u4EA7\u4E0E\u8D26\u53F7\u5BC6\u7801\uFF0C\u8BE6\u7EC6\u590D\u73B0\u89C1\u62A5\u544A\uFF09"
                ),
                h2("div", { className: "rt-hits" }, hitNodes)
              ) : h2(
                "div",
                { className: "rt-kv" },
                h2("b", null, "\u547D\u4E2D\u8BB0\u5F55"),
                h2(
                  "span",
                  { style: { color: "var(--dsw-alias-label-secondary)" } },
                  "\u8FD8\u6CA1\u6709 \u2014\u2014 \u62FF\u4E0B\u6210\u679C\u540E\u7528 redteam_score_hit \u8BB0\u5206\uFF1A\u5199\u660E\u76EE\u6807\u8D44\u4EA7 + \u62FF\u5230\u7684\u8D26\u53F7\u5BC6\u7801/\u6743\u9650"
                )
              ),
              h2(
                "div",
                { className: "rt-actions" },
                h2(
                  "button",
                  {
                    className: "rt-btn",
                    onClick: (e) => {
                      e.stopPropagation();
                      startEdit(p);
                    }
                  },
                  "\u7F16\u8F91"
                )
              )
            )
          )
        );
      }
    }
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u5F97\u5206\u76EE\u6807"),
        /* 只显示已拿下的总分，不显示目标分数、不显示进度条 */
        h2(
          "span",
          {
            style: {
              fontSize: 13,
              color: "var(--dsw-alias-label-secondary)",
              marginLeft: 4
            }
          },
          "\u603B\u5206"
        ),
        h2("span", { className: "rt-total" }, String(summary.achievedPoints)),
        h2(
          "span",
          {
            style: { fontSize: 13, color: "var(--dsw-alias-label-secondary)" }
          },
          "\u5206"
        ),
        h2("span", { className: "rt-tag" }, summary.pointCount + " \u4E2A\u5F97\u5206\u70B9"),
        h2(
          "span",
          { className: "rt-tag" },
          "\u547D\u4E2D " + summary.countedHits + " \u6B21"
        ),
        summary.selfCreatedHits ? h2(
          "span",
          {
            className: "rt-tag rt-tag-warn",
            title: "\u81EA\u5DF1\u6CE8\u518C/\u81EA\u5DF1\u521B\u5EFA\u7684\u8D26\u53F7\u4E0D\u7B97\u5F97\u5206\u6743\u9650\uFF0C\u53EA\u4F5C\u8FC7\u7A0B\u8BB0\u5F55\uFF08\u4E0D\u8BA1\u5206\u3001\u4E0D\u5360\u4E0A\u9650\u3001\u4E0D\u8FDB\u62A5\u544A\uFF09"
          },
          "\u81EA\u5EFA\u4E0D\u8BA1\u5206 " + summary.selfCreatedHits
        ) : null,
        summary.serviceCappedHits ? h2(
          "span",
          {
            className: "rt-tag rt-tag-warn",
            title: "\u8D26\u53F7\u6743\u9650\u4E0E\u6570\u636E\u5E93\u6743\u9650\u6309\u300C\u540C\u8D44\u4EA7\u540C\u7AEF\u53E3\u300D\u53EA\u7B97\u4E00\u6B21\uFF1A\u8BE5\u670D\u52A1\u5DF2\u62FF\u6EE1\uFF0C\u8FD9\u4E9B\u91CD\u590D\u547D\u4E2D\u4E0D\u8BA1\u5206\uFF08\u53EA\u4F5C\u7559\u75D5\uFF09"
          },
          "\u670D\u52A1\u5DF2\u62FF\u6EE1\u4E0D\u8BA1\u5206 " + summary.serviceCappedHits
        ) : null,
        h2("div", { className: "rt-spacer" }),
        h2("button", { className: "rt-btn", onClick: startNew }, "+ \u65B0\u589E\u5F97\u5206\u70B9"),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: load },
          busy ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
        )
      ),
      msg ? h2(
        "div",
        { className: msg.err ? "rt-err" : "rt-foot" },
        msg.err || msg.ok
      ) : null,
      err ? h2("div", { className: "rt-err" }, err) : null,
      form ? h2(
        "div",
        {
          className: "rt-pane",
          style: {
            flex: "none",
            borderBottom: "1px solid var(--dsw-alias-border-l1)"
          }
        },
        /* 内置得分点（builtin）：分值 / 名称 / 分类由《得分规则》锁定，输入框置灰。
         可改的只有「启用 / 停用」。这样界面上就不会再出现「改完提示已保存、刷新变回去」的困惑。 */
        form.builtin ? h2(
          "div",
          { className: "rt-hint", style: { marginBottom: 8 } },
          h2(
            "b",
            null,
            "\u5185\u7F6E\u5F97\u5206\u70B9\uFF08\u6765\u81EA\u300A\u7A81\u7834\u5165\u4FB5\u7C7B\u5F97\u5206\u89C4\u5219\uFF08\u5408\u5E76\u7248\uFF09\u300B\uFF09"
          ),
          h2(
            "div",
            { style: { marginTop: 3 } },
            "\u5206\u503C\u3001\u4E0A\u9650\u3001\u8BA1\u5206\u53E3\u5F84\u4E0E\u540D\u79F0\u7531\u89C4\u5219\u9501\u5B9A \u2014\u2014 \u540C\u4E00\u6761\u89C4\u5219\u7684\u4E0A\u9650\u6309\u7EC4\u5185\u6240\u6709\u5F97\u5206\u70B9\u7D2F\u8BA1\uFF0C\u5355\u72EC\u6539\u5206\u503C\u4F1A\u8BA9\u4E00\u6761\u547D\u4E2D\u5403\u6389\u6574\u7EC4\u4E0A\u9650\u3002\u8FD9\u91CC\u53EF\u4EE5\u6539\u300C\u542F\u7528 / \u505C\u7528\u300D\uFF1B\u8981\u81EA\u5B9A\u4E49\u5206\u503C\u65F6\u8BF7\u8FD4\u56DE\u4E0A\u4E00\u5C4F\u70B9\u300C+ \u65B0\u589E\u5F97\u5206\u70B9\u300D\u3002"
          ),
          form.src !== null && form.src !== void 0 ? h2(
            "div",
            {
              style: {
                marginTop: 3,
                color: "var(--dsw-alias-label-secondary)"
              }
            },
            "\u89C4\u5219\u539F\u6587\u5E8F\u53F7 " + form.src + (form.rule ? "\u3000\xB7\u3000\u4E0A\u9650\u5206\u7EC4 rule=" + form.rule : "") + (form.cap > 0 ? "\u3000\xB7\u3000\u4E0A\u9650 " + form.cap + " \u5206" : "\u3000\xB7\u3000\u4E0D\u8BBE\u4E0A\u9650")
          ) : null
        ) : null,
        h2(
          "div",
          { className: "rt-score-form" },
          h2("input", {
            className: "rt-input",
            placeholder: "\u540D\u79F0\uFF08\u5FC5\u586B\uFF09",
            value: form.name,
            readOnly: form.builtin === true,
            title: form.builtin ? "\u5185\u7F6E\u5F97\u5206\u70B9\u7684\u540D\u79F0\u7531\u89C4\u5219\u9501\u5B9A" : "",
            onChange: (e) => setField("name", e.target.value)
          }),
          h2("input", {
            className: "rt-input",
            placeholder: "\u5206\u7C7B\uFF0C\u5982 \u8D26\u53F7\u6743\u9650",
            value: form.category,
            readOnly: form.builtin === true,
            title: form.builtin ? "\u5185\u7F6E\u5F97\u5206\u70B9\u7684\u5206\u7C7B\u7531\u89C4\u5219\u9501\u5B9A\uFF08\u51B3\u5B9A\u5B83\u5C5E\u4E8E\u9762\u677F\u54EA\u4E00\u7EC4\uFF09" : "",
            onChange: (e) => setField("category", e.target.value)
          }),
          h2("input", {
            className: "rt-input",
            type: "number",
            placeholder: "\u5355\u6B21\u5206\u503C",
            readOnly: form.builtin === true,
            title: form.builtin ? "\u5185\u7F6E\u5F97\u5206\u70B9\u7684\u5206\u503C\u7531\u300A\u5F97\u5206\u89C4\u5219\u300B\u9501\u5B9A\uFF0C\u4E0D\u80FD\u5728\u8FD9\u91CC\u6539" : "\u8FD9\u4E00\u7C7B\u7684\u5355\u6B21\u5206\u503C\uFF1B\u6BCF\u547D\u4E2D\u4E00\u6B21\u5C31\u6309\u8FD9\u4E2A\u5206\u503C\u7D2F\u52A0\uFF08\u53D7\u8BE5\u6761\u89C4\u5219\u4E0A\u9650\u7EA6\u675F\uFF09",
            value: form.points,
            onChange: (e) => setField("points", Number(e.target.value))
          }),
          h2(
            "select",
            {
              className: "rt-input",
              value: form.enabled ? "1" : "0",
              onChange: (e) => setField("enabled", e.target.value === "1")
            },
            h2("option", { value: "1" }, "\u542F\u7528"),
            h2("option", { value: "0" }, "\u505C\u7528")
          )
        ),
        h2("input", {
          className: "rt-input",
          style: {
            width: "100%",
            marginBottom: 6,
            boxSizing: "border-box"
          },
          placeholder: "\u5F97\u5206\u6761\u4EF6\u8BF4\u660E",
          value: form.description,
          readOnly: form.builtin === true,
          title: form.builtin ? "\u5185\u7F6E\u5F97\u5206\u70B9\u7684\u6761\u6B3E\u6B63\u6587\u7531\u89C4\u5219\u9501\u5B9A" : "",
          onChange: (e) => setField("description", e.target.value)
        }),
        h2(
          "div",
          { className: "rt-actions" },
          h2(
            "button",
            {
              className: "rt-btn rt-btn-primary",
              disabled: busy,
              onClick: save
            },
            "\u4FDD\u5B58"
          ),
          form.id ? form.builtin ? h2(
            "button",
            {
              className: "rt-btn",
              disabled: true,
              title: "\u5185\u7F6E\u5F97\u5206\u70B9\u4E0D\u80FD\u5220\u9664\uFF1A\u5220\u6389\u4F1A\u8BA9\u9762\u677F\u7F3A\u4E00\u6761\u89C4\u5219\u3001\u62A5\u544A\u5C11\u4E00\u7C7B\u6210\u679C\uFF08\u4E0B\u6B21\u542F\u52A8\u8FD8\u4F1A\u81EA\u52A8\u8865\u56DE\u6765\uFF09\u3002\u8981\u8BA9\u5B83\u4E0D\u53C2\u4E0E\u8BA1\u5206\u8BF7\u6539\u7528\u300C\u505C\u7528\u300D\u3002"
            },
            "\u5220\u9664\uFF08\u5185\u7F6E\u9879\u4E0D\u53EF\u5220\uFF09"
          ) : h2(
            "button",
            { className: "rt-btn", disabled: busy, onClick: remove },
            "\u5220\u9664"
          ) : null,
          h2(
            "button",
            { className: "rt-btn", onClick: () => setForm(null) },
            "\u53D6\u6D88"
          )
        )
      ) : null,
      h2(
        "div",
        { className: "rt-table" },
        h2(
          "div",
          { className: "rt-score-row head" },
          h2("span", null, ""),
          h2("span", null, "\u5206\u503C"),
          h2("span", null, "\u5F97\u5206\u70B9\uFF08\u6309\u5206\u503C\u4ECE\u4F4E\u5230\u9AD8\uFF09"),
          h2("span", null, "\u547D\u4E2D / \u4E0A\u9650"),
          h2("span", { style: { textAlign: "right" } }, "\u5DF2\u5F97\u5206")
        ),
        rows,
        !items.length ? h2(
          "div",
          { className: "rt-empty" },
          "\u6682\u65E0\u5F97\u5206\u70B9\uFF0C\u70B9\u53F3\u4E0A\u89D2\u300C\u65B0\u589E\u5F97\u5206\u70B9\u300D"
        ) : null
      )
    );
  }
  const COLLAPSE_KEY = "rt-collapse:";
  const collapseLoad = (prefix) => {
    try {
      const raw = window.localStorage.getItem(COLLAPSE_KEY + prefix);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  };
  const collapseSave = (prefix, value) => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY + prefix, JSON.stringify(value));
    } catch (e) {
    }
  };
  function useCollapse(prefix) {
    const [state, setState] = import_react2.default.useState(() => collapseLoad(prefix));
    import_react2.default.useEffect(() => {
      setState(collapseLoad(prefix));
    }, [prefix]);
    const write = (next) => {
      collapseSave(prefix, next);
      setState(next);
    };
    const isOpen = (key, defaultOpen) => {
      const v = state[key];
      return v === void 0 ? defaultOpen !== false : v === true;
    };
    const toggle = (key, defaultOpen) => (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      write(Object.assign({}, state, { [key]: !isOpen(key, defaultOpen) }));
    };
    const setAll = (keys, open) => {
      const next = Object.assign({}, state);
      for (const k of keys) next[k] = open;
      write(next);
    };
    return { isOpen, toggle, setAll };
  }
  function Section(props) {
    const always = props.always === true;
    const open = always || props.open === true;
    const head = h2(
      "div",
      {
        className: "rt-sec t-" + (props.tone || "target") + (always ? " flat" : ""),
        role: always ? void 0 : "button",
        tabIndex: always ? void 0 : 0,
        "aria-expanded": always ? void 0 : open ? "true" : "false",
        onClick: always ? void 0 : props.onToggle,
        onKeyDown: always ? void 0 : (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (props.onToggle) props.onToggle(e);
          }
        }
      },
      h2("span", { className: "rt-sec-caret" }, always ? "\u258D" : open ? "\u25BE" : "\u25B8"),
      props.title ? h2("span", { className: "rt-sec-title" }, props.title) : null,
      props.count !== void 0 && props.count !== null ? h2("span", { className: "rt-sec-count" }, String(props.count)) : null,
      props.sub ? h2("span", { className: "rt-sec-sub" }, props.sub) : null,
      props.right ? h2("span", { className: "rt-sec-right" }, props.right) : null
    );
    return h2(
      "div",
      { className: "rt-sec-wrap" },
      head,
      open && props.children ? h2("div", { className: "rt-sec-body" }, props.children) : null
    );
  }
  function Clip(props) {
    const [open, setOpen] = import_react2.default.useState(false);
    const text = String(
      props.text === void 0 || props.text === null ? "" : props.text
    );
    if (text.trim() === "") return null;
    return h2(
      "div",
      { className: "rt-clip" + (open ? " open" : "") },
      h2(
        "div",
        { className: "rt-clip-head" },
        props.label ? h2("span", { className: "rt-clip-label" }, props.label) : null,
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn",
            style: { padding: "0 6px", fontSize: 11 },
            onClick: (e) => {
              e.stopPropagation();
              copyText(text);
            }
          },
          "\u590D\u5236"
        ),
        h2(
          "button",
          {
            className: "rt-btn",
            style: { padding: "0 6px", fontSize: 11 },
            onClick: (e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }
          },
          open ? "\u6536\u8D77" : "\u5C55\u5F00"
        )
      ),
      h2("div", { className: "rt-clip-body" }, text)
    );
  }
  const TEST_STATUS_LABEL = {
    untested: "\u672A\u6D4B\u8BD5",
    testing: "\u6D4B\u8BD5\u4E2D",
    tested: "\u5DF2\u6D4B\u8BD5",
    blocked: "\u88AB\u5C01\u7981",
    abandoned: "\u5DF2\u653E\u5F03",
    no_surface: "\u65E0\u653B\u51FB\u9762"
  };
  function TestingTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [at, setAt] = import_react2.default.useState(null);
    const [auto, setAuto] = import_react2.default.useState(true);
    const collapse = useCollapse("testing:" + eng);
    const inflight = import_react2.default.useRef(false);
    const seq = import_react2.default.useRef(0);
    const load = () => {
      if (!eng || inflight.current) return;
      inflight.current = true;
      const my = ++seq.current;
      api({ op: "activeTests", engagement: eng, limit: 20 }).then(
        (r) => {
          if (my !== seq.current) return;
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setData(r);
          setAt(/* @__PURE__ */ new Date());
        },
        (e) => {
          if (my === seq.current) setErr(String(e && e.message || e));
        }
      ).finally(() => {
        if (my === seq.current) inflight.current = false;
      });
    };
    import_react2.default.useEffect(() => {
      seq.current += 1;
      load();
    }, [eng, refreshKey]);
    import_react2.default.useEffect(() => {
      if (!eng || !auto) return void 0;
      const timer = setInterval(load, 5e3);
      return () => clearInterval(timer);
    }, [eng, auto, refreshKey]);
    const testing = data && data.testing || [];
    const recent = data && data.recent || [];
    const queue = data && data.queue || [];
    const stats = data && data.stats || {};
    const card = (a, past) => {
      const chips = [];
      chips.push(
        h2(
          "span",
          {
            key: "sc",
            className: "rt-scope rt-scope-" + (a.scope === "internal" ? "internal" : "external")
          },
          a.scope === "internal" ? "\u5185\u7F51" : "\u5916\u7F51"
        )
      );
      if (a.segment_cidr)
        chips.push(
          h2("span", { key: "seg", className: "rt-tag" }, a.segment_cidr)
        );
      if (a.open_ports)
        chips.push(
          h2(
            "span",
            { key: "p", className: "rt-tag rt-tag-active" },
            "\u5F00\u653E " + a.open_ports + " \u7AEF\u53E3"
          )
        );
      if (a.vulns)
        chips.push(
          h2(
            "span",
            { key: "v", className: "rt-tag rt-tag-live" },
            "\u5DF2\u786E\u8BA4\u6F0F\u6D1E " + a.vulns
          )
        );
      if (a.webshells)
        chips.push(
          h2(
            "span",
            { key: "w", className: "rt-tag rt-tag-passive" },
            "WebShell " + a.webshells
          )
        );
      if (a.tunnels)
        chips.push(
          h2(
            "span",
            { key: "t", className: "rt-tag rt-tag-passive" },
            "\u96A7\u9053 " + a.tunnels
          )
        );
      if (a.priority)
        chips.push(
          h2("span", { key: "pr", className: "rt-tag" }, "\u6613\u6253 " + a.priority)
        );
      if (a.blocked_count)
        chips.push(
          h2(
            "span",
            {
              key: "b",
              className: "rt-tag",
              style: { color: "#ef4444", borderColor: "#ef444455" }
            },
            "\u88AB\u5C01 " + a.blocked_count + " \u6B21"
          )
        );
      const noteLines = a.test_notes ? String(a.test_notes).split("\n").slice(-3).map((l) => l.length > 240 ? l.slice(0, 240) + " \u2026" : l) : [];
      return h2(
        "div",
        { key: "at" + a.id, className: "rt-atest" + (past ? " past" : "") },
        h2(
          "div",
          { className: "rt-atest-head" },
          past ? null : h2("span", { className: "rt-live-dot" }),
          h2("span", { className: "rt-atest-ip" }, a.ip),
          h2(
            "span",
            {
              className: "rt-tag " + (a.test_status === "testing" ? "rt-tag-live" : "")
            },
            TEST_STATUS_LABEL[a.test_status] || a.test_status
          ),
          h2("div", { className: "rt-spacer" }),
          h2(
            "span",
            {
              style: {
                fontSize: 11,
                color: "var(--dsw-alias-label-secondary)"
              }
            },
            fmt(a.test_updated_at) + (a.test_updated_by ? " \xB7 " + a.test_updated_by : "")
          )
        ),
        chips.length ? h2("div", null, chips) : null,
        a.test_surface ? h2(
          "div",
          { className: "rt-atest-meta" },
          "\u6D4B\u8BD5\u9762\uFF1A" + a.test_surface
        ) : null,
        a.potential ? h2("div", { className: "rt-atest-meta" }, "\u9884\u671F\u5F97\u5206\uFF1A" + a.potential) : null,
        noteLines.length ? h2(Clip, { label: "\u6D4B\u8BD5\u8BB0\u5F55", text: noteLines.join("\n") }) : null
      );
    };
    const concl = (label, value, tone) => h2(
      "span",
      { key: label, className: "rt-concl-i", style: { cursor: "default" } },
      h2("b", null, String(value || 0)),
      h2("span", null, label)
    );
    const conclusion = h2(
      "div",
      { className: "rt-concl" },
      concl("\u6D4B\u8BD5\u4E2D", stats.testing, "live"),
      concl("\u5F85\u6D4B", stats.untested, ""),
      concl("\u5DF2\u6D4B", stats.tested, ""),
      concl("\u653E\u5F03", (stats.abandoned || 0) + (stats.blocked || 0), ""),
      concl("\u65E0\u653B\u51FB\u9762", stats.no_surface, ""),
      h2("div", { className: "rt-spacer" }),
      at ? h2(
        "span",
        {
          style: {
            fontSize: 11,
            color: "var(--dsw-alias-label-secondary)"
          }
        },
        "\u66F4\u65B0\u4E8E " + at.toLocaleTimeString("zh-CN", { hour12: false })
      ) : null,
      h2(
        "button",
        {
          className: "rt-btn",
          style: { padding: "0 7px", fontSize: 11 },
          title: "\u5C55\u5F00\u6700\u8FD1\u52A8\u8FC7\u4E0E\u5F85\u6D4B\u961F\u5217",
          onClick: () => collapse.setAll(
            ["testing:" + eng, "recent:" + eng, "queue:" + eng],
            true
          )
        },
        "\u5168\u90E8\u5C55\u5F00"
      ),
      h2(
        "button",
        {
          className: "rt-btn",
          style: { padding: "0 7px", fontSize: 11 },
          title: "\u53EA\u7559\u6B63\u5728\u6D4B",
          onClick: () => collapse.setAll(
            ["testing:" + eng, "recent:" + eng, "queue:" + eng],
            false
          )
        },
        "\u5168\u90E8\u6536\u8D77"
      ),
      h2(
        "button",
        {
          className: "rt-btn" + (auto ? " rt-btn-primary" : ""),
          style: { padding: "0 7px", fontSize: 11 },
          title: "\u6BCF 5 \u79D2\u81EA\u52A8\u5237\u65B0",
          onClick: () => setAuto((x) => !x)
        },
        auto ? "\u5B9E\u65F6 \xB7 5s" : "\u5DF2\u6682\u505C"
      ),
      h2(
        "button",
        {
          className: "rt-btn",
          style: { padding: "0 7px", fontSize: 11 },
          onClick: load
        },
        "\u5237\u65B0"
      )
    );
    const body = [];
    body.push(
      h2(
        Section,
        {
          key: "testing",
          tone: "test",
          title: "\u6B63\u5728\u6D4B",
          count: testing.length + " \u53F0",
          sub: testing.length ? "agent \u6B63\u5728\u6253\u8FD9\u4E9B\u8D44\u4EA7" : "agent \u5F00\u59CB\u6D4B\u67D0\u53F0\u8D44\u4EA7\u540E\u4F1A\u5B9E\u65F6\u51FA\u73B0\u5728\u8FD9\u91CC",
          open: collapse.isOpen("testing:" + eng, true),
          onToggle: collapse.toggle("testing:" + eng, true)
        },
        testing.length ? testing.map((a) => card(a, false)) : h2(
          "div",
          { className: "rt-atest-meta", style: { paddingBottom: 4 } },
          "\u5F53\u524D\u6CA1\u6709\u8D44\u4EA7\u5904\u4E8E\u300C\u6D4B\u8BD5\u4E2D\u300D"
        )
      )
    );
    body.push(
      h2(
        Section,
        {
          key: "recent",
          tone: "past",
          title: "\u6700\u8FD1\u52A8\u8FC7",
          count: recent.length + " \u53F0",
          sub: "\u5DF2\u6D4B\u8FC7\u7684\u8D44\u4EA7",
          open: collapse.isOpen("recent:" + eng, false),
          onToggle: collapse.toggle("recent:" + eng, false)
        },
        recent.length ? recent.map((a) => card(a, true)) : h2("div", { className: "rt-atest-meta" }, "\u6682\u65E0")
      )
    );
    body.push(
      h2(
        Section,
        {
          key: "queue",
          tone: "queue",
          title: "\u5F85\u6D4B\u961F\u5217",
          count: (data ? data.untested || 0 : 0) + " \u53F0",
          sub: "\u6309\u6613\u6253\u6027\u4E0E\u7AEF\u53E3\u6570\u6392\u51FA\u5148\u6253\u54EA\u51E0\u53F0",
          open: collapse.isOpen("queue:" + eng, false),
          onToggle: collapse.toggle("queue:" + eng, false)
        },
        queue.length ? queue.map((a) => card(a, true)).concat([
          h2(
            "div",
            {
              key: "queueHint",
              className: "rt-atest-meta",
              style: { paddingTop: 4 }
            },
            "\u5B8C\u6574\u6E05\u5355\uFF08\u542B\u7B5B\u9009\u4E0E\u6392\u5E8F\uFF09\u89C1\u300C\u8D44\u4EA7\u6D4B\u7ED8\u300D\u9875"
          )
        ]) : h2("div", { className: "rt-atest-meta" }, "\u6CA1\u6709\u5F85\u6D4B\u8D44\u4EA7")
      )
    );
    return h2(
      "div",
      { className: "rt-main" },
      conclusion,
      err ? h2("div", { className: "rt-err" }, err) : null,
      data === null && !err ? h2("div", { className: "rt-empty" }, "\u52A0\u8F7D\u4E2D\u2026") : null,
      h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        h2("div", { style: { padding: "6px 12px 14px" } }, body)
      )
    );
  }
  function SessionTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [data, setData] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [msg, setMsg] = import_react2.default.useState(null);
    const [copied, setCopied] = import_react2.default.useState(null);
    const load = () => {
      if (!eng) return;
      api({ op: "sessions", engagement: eng }).then(
        (r) => {
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          setData(r);
        },
        (e) => setErr(String(e && e.message || e))
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const probe = () => {
      setBusy(true);
      setMsg(null);
      api({ op: "probeSessions", engagement: eng, timeoutMs: 6e3 }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u68C0\u6D4B\u5931\u8D25" });
            load();
            return;
          }
          const on = (r.webshells || []).filter(
            (x) => x.status === "online"
          ).length;
          const act = (r.tunnels || []).filter(
            (x) => x.status === "active"
          ).length;
          setMsg({
            ok: "\u68C0\u6D4B\u5B8C\u6210\uFF1AWebShell \u5728\u7EBF " + on + "/" + (r.webshells || []).length + "\uFF0C\u96A7\u9053\u53EF\u7528 " + act + "/" + (r.tunnels || []).length
          });
          load();
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const copy = (key, text) => copyWithFeedback(text, text, (okFlag, message) => {
      if (!okFlag) {
        setMsg({ err: message });
        return;
      }
      setCopied(key);
      setTimeout(() => setCopied((c) => c === key ? null : c), 1500);
    });
    const markTunnel = (t, status) => {
      setMsg(null);
      api({
        op: "updateTunnel",
        engagement: eng,
        id: t.id,
        patch: { status, check_note: "\u754C\u9762\u624B\u52A8\u6807\u8BB0" }
      }).then(
        () => load(),
        (e) => setMsg({ err: String(e && e.message || e) })
      );
    };
    const markShell = (w, status) => {
      setMsg(null);
      api({
        op: "updateWebshell",
        engagement: eng,
        id: w.id,
        patch: { status, check_note: "\u754C\u9762\u624B\u52A8\u6807\u8BB0" }
      }).then(
        () => load(),
        (e) => setMsg({ err: String(e && e.message || e) })
      );
    };
    const sessCollapse = useCollapse("sessions:" + eng);
    const totals = data && data.totals || {};
    const shells = data && data.webshells || [];
    const tunnels = data && data.tunnels || [];
    const statusDot = (s) => h2("span", {
      className: s === "online" || s === "active" ? "rt-dot-on" : s === "unknown" || !s ? "rt-dot-unk" : "rt-dot-off"
    });
    const fact = (label, value) => h2(
      "div",
      { className: "rt-sess-fact" },
      h2("b", null, label),
      h2("span", null, value)
    );
    const isEncryptedShell = (t) => /behinder|godzilla|冰蝎|哥斯拉/i.test(String(t || ""));
    const isSuo5 = (t) => /suo5/i.test(String(t || ""));
    const hint = (key, title, detail) => h2(
      "div",
      { key, className: "rt-hint" },
      h2("b", null, title),
      h2(
        "details",
        { className: "rt-sess-fold", style: { marginTop: 3 } },
        h2("summary", null, "\u600E\u4E48\u505A\uFF08\u70B9\u51FB\u5C55\u5F00\uFF09"),
        h2("div", { style: { marginTop: 4 } }, detail)
      )
    );
    const hints = [];
    const badShells = shells.filter((w) => !isEncryptedShell(w.shell_type));
    const legitTunnels = tunnels.filter((t) => t.legit === true);
    if (badShells.length > 0) {
      hints.push(
        hint(
          "h1",
          "\u6709 " + badShells.length + " \u4E2A\u5165\u53E3\u4E0D\u662F\u51B0\u874E\u9A6C/\u54E5\u65AF\u62C9\u9A6C\uFF08\u7528\u6237\u8FDE\u4E0D\u4E0A\uFF0C\u4E0D\u7B97\u53EF\u4EA4\u4ED8\u5165\u53E3\uFF09",
          "\u7528\u6280\u80FD webshell-toolkit \u91CD\u65B0\u4E0A\u4F20\u51B0\u874E\u9A6C\uFF08behinder\uFF09\u6216\u54E5\u65AF\u62C9\u9A6C\uFF08godzilla\uFF09\uFF0C\u5E76\u628A shell_type + pass_key \u5199\u8FDB redteam_webshell_add\u3002\u53EA\u4F5C\u4E34\u65F6\u4E2D\u8F6C\u7684\u53EF\u5728\u5907\u6CE8\u91CC\u5199\u660E\u3002"
        )
      );
    }
    if (tunnels.length > 0 && legitTunnels.length === 0) {
      hints.push(
        hint(
          "h3",
          "\u73B0\u6709 " + tunnels.length + ' \u6761\u901A\u9053\u90FD\u4E0D\u7B97"\u8DE8\u8D8A\u9776\u6807\u8FB9\u754C"\uFF08\u4E0D\u7B97\u8FB9\u754C/\u5185\u7F51\u7A81\u7834\uFF09',
          "\u81EA\u5DF1\u7684 VPS / \u81EA\u5EFA\u670D\u52A1\u5668\u4E0A\u5F00\u7684 socks5\u3001frp\u3001\u4EE3\u7406\u4E0D\u7B97\u96A7\u9053\u3002\u5FC5\u987B\u662F\u76EE\u6807\u4FA7\u53D1\u8D77\u7684\u901A\u9053\uFF1A\u76EE\u6807\u53CD\u5F39 shell \u5230\u6211\u65B9\u3001\u76EE\u6807\u4E0A\u8DD1 frp/Stowaway \u5BA2\u6237\u7AEF\u3001\u6216\u7ECF\u76EE\u6807 WebShell \u5EFA\u7684 suo5/HTTP \u96A7\u9053\uFF1B\u767B\u8BB0\u65F6\u7528 entry_kind \u8BF4\u660E\u3002"
        )
      );
    }
    const activeSuo5 = tunnels.filter(
      (t) => isSuo5(t.kind) && t.status === "active"
    );
    if (shells.length > 0 && activeSuo5.length === 0) {
      hints.push(
        hint(
          "h2",
          "\u8FD8\u6CA1\u6709\u53EF\u7528\u7684 suo5 \u96A7\u9053\uFF08\u6253\u8FDB\u5185\u7F51\u7684\u6807\u51C6\u901A\u9053\uFF09",
          "\u7528\u6280\u80FD suo5-tunnel \u901A\u8FC7\u4E0A\u9762\u7684 WebShell \u5EFA socks5 \u96A7\u9053\uFF0C\u518D redteam_tunnel_add\uFF08kind=suo5\u3001listen=127.0.0.1:1080\u3001entry=WebShell URL\u3001reach=\u53EF\u8FBE\u7F51\u6BB5\uFF09\u767B\u8BB0\uFF0C\u6700\u540E\u70B9\u300C\u68C0\u6D4B\u8FDE\u901A\u6027\u300D\u786E\u8BA4 status=active\u3002"
        )
      );
    }
    const shellCards = shells.map(
      (w) => h2(
        "div",
        { key: "w" + w.id, className: "rt-sess" },
        h2(
          "div",
          { className: "rt-sess-head" },
          statusDot(w.status),
          h2("span", { className: "rt-sess-title" }, w.url),
          h2(
            "span",
            { className: "rt-tag rt-tag-active" },
            w.shell_type || "webshell"
          ),
          isEncryptedShell(w.shell_type) ? null : h2("span", { className: "rt-tag rt-tag-warn" }, "\u7528\u6237\u8FDE\u4E0D\u4E0A"),
          w.privilege ? h2("span", { className: "rt-tag" }, w.privilege) : null,
          h2("div", { className: "rt-spacer" }),
          copied === "cmd" + w.id ? h2(
            "span",
            { className: "rt-tag", style: { color: "#10b981" } },
            "\u5DF2\u590D\u5236"
          ) : h2(
            "button",
            {
              className: "rt-btn",
              style: { padding: "0 6px", fontSize: 11 },
              onClick: () => copy("cmd" + w.id, 'curl -s "' + w.url + '"')
            },
            "\u590D\u5236 URL"
          ),
          h2(
            "button",
            {
              className: "rt-btn",
              style: { padding: "0 6px", fontSize: 11 },
              onClick: () => markShell(w, "offline")
            },
            "\u6807\u8BB0\u5931\u6548"
          )
        ),
        h2(
          "div",
          { className: "rt-sess-facts" },
          fact(
            "\u7C7B\u578B",
            isEncryptedShell(w.shell_type) ? "\u52A0\u5BC6\u9A6C\uFF08\u51B0\u874E/\u54E5\u65AF\u62C9\uFF0C\u7528\u6237\u53EF\u76F4\u8FDE\uFF09" : "\u975E\u52A0\u5BC6\u9A6C \u2014\u2014 \u7528\u6237\u8FDE\u4E0D\u4E0A\uFF0C\u4EC5\u53EF\u4F5C\u4E34\u65F6\u4E2D\u8F6C"
          ),
          w.pass_key ? fact("\u8FDE\u63A5\u53E3\u4EE4", h2("span", { className: "rt-mono" }, w.pass_key)) : null,
          w.asset_ip ? fact("\u6240\u5728\u8D44\u4EA7", w.asset_ip) : null,
          w.privilege ? fact("\u6743\u9650", w.privilege) : null,
          w.secret_ref ? fact(
            "\u51ED\u636E\u5F15\u7528",
            h2("span", { className: "rt-mono" }, w.secret_ref)
          ) : null,
          fact(
            "\u6700\u540E\u68C0\u6D4B",
            (w.last_check ? fmt(w.last_check) : "\u672A\u68C0\u6D4B") + (w.latency_ms !== null && w.latency_ms !== void 0 ? "\uFF08" + w.latency_ms + "ms\uFF09" : "")
          ),
          w.check_note ? fact("\u68C0\u6D4B\u8BF4\u660E", w.check_note) : null,
          w.note ? fact("\u5907\u6CE8", w.note) : null
        )
      )
    );
    const tunnelCards = tunnels.map((t) => {
      const proxy = t.listen ? "socks5://" + t.listen : "";
      const gogoCmd = t.listen ? "./gogo -i <\u5185\u7F51CIDR> -m ss --ping -p top2,win,db --proxy " + proxy : "";
      const fscanCmd = t.listen ? "./fscan -h <\u5185\u7F51CIDR> -np -nobr -nopoc -socks5 " + t.listen + " -o intranet.txt" : "";
      return h2(
        "div",
        { key: "t" + t.id, className: "rt-sess" },
        h2(
          "div",
          { className: "rt-sess-head" },
          statusDot(t.status),
          h2(
            "span",
            { className: "rt-sess-title" },
            t.listen || "(\u672A\u586B\u76D1\u542C\u5730\u5740)"
          ),
          h2("span", { className: "rt-tag rt-tag-passive" }, t.kind || "tunnel"),
          isSuo5(t.kind) ? null : h2(
            "span",
            { className: "rt-tag rt-tag-warn" },
            "\u975E suo5 \u6807\u51C6\u901A\u9053"
          ),
          /* 只有跨越靶标边界的通道才算突破凭证（自己 VPS/自建服务器上开的不算） */
          t.legit === true ? h2(
            "span",
            {
              className: "rt-tag rt-tag-live",
              title: t.entry_kind_label || ""
            },
            "\u76EE\u6807\u4FA7\u901A\u9053"
          ) : t.legit === false ? h2(
            "span",
            {
              className: "rt-tag rt-tag-warn",
              title: "\u53EA\u5728\u81EA\u5DF1 VPS/\u81EA\u5EFA\u670D\u52A1\u5668\u4E0A\u5F00\u7684\u901A\u9053\uFF0C\u6CA1\u6709\u78B0\u5230\u76EE\u6807 \u2014\u2014 \u4E0D\u7B97\u8FB9\u754C\u7A81\u7834/\u5185\u7F51\u7A81\u7834"
            },
            "\u4E0D\u7B97\u7A81\u7834"
          ) : h2(
            "span",
            {
              className: "rt-tag",
              title: "\u672A\u58F0\u660E entry_kind\uFF1A\u8BF7\u8BF4\u660E\u76EE\u6807\u4FA7\u7684\u90A3\u4E00\u7AEF\u662F\u4EC0\u4E48\uFF08target-outbound / target-http / target-agent\uFF09"
            },
            "\u5F85\u786E\u8BA4"
          ),
          t.reach ? h2("span", { className: "rt-tag" }, "\u53EF\u8FBE " + t.reach) : null,
          h2("div", { className: "rt-spacer" }),
          h2(
            "button",
            {
              className: "rt-btn",
              style: { padding: "0 6px", fontSize: 11 },
              onClick: () => copy("sock" + t.id, t.listen || "")
            },
            copied === "sock" + t.id ? "\u5DF2\u590D\u5236" : "\u590D\u5236\u5730\u5740"
          ),
          t.status === "active" ? h2(
            "button",
            {
              className: "rt-btn",
              style: { padding: "0 6px", fontSize: 11 },
              onClick: () => markTunnel(t, "down")
            },
            "\u6807\u8BB0\u5931\u6548"
          ) : h2(
            "button",
            {
              className: "rt-btn",
              style: { padding: "0 6px", fontSize: 11 },
              onClick: () => markTunnel(t, "active")
            },
            "\u6807\u8BB0\u53EF\u7528"
          )
        ),
        h2(
          "div",
          { className: "rt-sess-facts" },
          fact("\u76EE\u6807\u4FA7\u5165\u53E3", t.entry || "\u672A\u767B\u8BB0"),
          fact(
            "\u8DE8\u8D8A\u8FB9\u754C",
            t.legit === true ? h2(
              "span",
              { className: "rt-tag rt-tag-live" },
              t.entry_kind_label || t.entry_kind || "\u5DF2\u786E\u8BA4\u76EE\u6807\u4FA7"
            ) : t.legit === false ? h2(
              "span",
              { className: "rt-tag rt-tag-warn" },
              "\u4E0D\u7B97\u7A81\u7834\uFF08\u53EA\u5728\u81EA\u5DF1 VPS \u4E0A\u5F00\u4EE3\u7406\uFF09"
            ) : h2(
              "span",
              { className: "rt-tag" },
              "\u672A\u58F0\u660E entry_kind\uFF0C\u5F85\u786E\u8BA4"
            )
          ),
          t.reach ? fact("\u53EF\u8FBE\u7F51\u6BB5", t.reach) : null,
          t.asset_ip ? fact("\u6240\u5728\u8D44\u4EA7", t.asset_ip) : null,
          fact(
            "\u6700\u540E\u68C0\u6D4B",
            (t.last_check ? fmt(t.last_check) : "\u672A\u68C0\u6D4B") + (t.latency_ms !== null && t.latency_ms !== void 0 ? "\uFF08" + t.latency_ms + "ms\uFF09" : "")
          ),
          t.check_note ? fact("\u68C0\u6D4B\u8BF4\u660E", t.check_note) : null,
          t.note ? fact("\u5907\u6CE8", t.note) : null
        ),
        /* 命令默认折叠：卡片首要信息是"这条通道能不能用、通向哪"，命令按需展开 */
        t.command ? h2(
          "details",
          { className: "rt-sess-fold" },
          h2("summary", null, "\u5EFA\u7ACB\u547D\u4EE4\uFF08\u70B9\u51FB\u5C55\u5F00 / \u590D\u5236\uFF09"),
          h2(
            "div",
            Object.assign(
              { className: "rt-code", title: "\u70B9\u51FB\u590D\u5236" },
              clickable(() => copy("c" + t.id, t.command), {
                label: "\u590D\u5236\u547D\u4EE4"
              })
            ),
            copied === "c" + t.id ? "\u5DF2\u590D\u5236" : t.command
          )
        ) : null,
        t.status === "active" && t.listen ? h2(
          "details",
          { className: "rt-sess-fold" },
          h2("summary", null, "\u8D70\u8FD9\u6761\u96A7\u9053\u626B\u63CF\uFF08gogo / fscan \u547D\u4EE4\uFF09"),
          h2(
            "div",
            { className: "rt-sess-cmd" },
            h2(
              "div",
              Object.assign(
                { className: "rt-code", title: "\u70B9\u51FB\u590D\u5236" },
                clickable(() => copy("g" + t.id, gogoCmd), {
                  label: "\u590D\u5236 gogo \u547D\u4EE4"
                })
              ),
              copied === "g" + t.id ? "\u5DF2\u590D\u5236" : gogoCmd
            ),
            h2(
              "div",
              Object.assign(
                {
                  className: "rt-code",
                  style: { display: "block", marginTop: 3 },
                  title: "\u70B9\u51FB\u590D\u5236"
                },
                clickable(() => copy("f" + t.id, fscanCmd), {
                  label: "\u590D\u5236 fscan \u547D\u4EE4"
                })
              ),
              copied === "f" + t.id ? "\u5DF2\u590D\u5236" : fscanCmd
            )
          )
        ) : null
      );
    });
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u4F1A\u8BDD\u4E0E\u5165\u53E3"),
        h2(
          "span",
          { className: "rt-tag" },
          "WebShell " + (totals.webshellsOnline || 0) + "/" + (totals.webshells || 0) + " \u5728\u7EBF"
        ),
        h2(
          "span",
          { className: "rt-tag" },
          "\u96A7\u9053 " + (totals.tunnelsActive || 0) + "/" + (totals.tunnels || 0) + " \u53EF\u7528"
        ),
        h2("span", { className: "rt-tag" }, "\u51ED\u636E " + (totals.credentials || 0)),
        h2("span", { className: "rt-tag" }, "\u8BBF\u95EE\u4F1A\u8BDD " + (totals.access || 0)),
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          {
            className: "rt-btn rt-btn-primary",
            disabled: busy,
            onClick: probe
          },
          busy ? "\u68C0\u6D4B\u4E2D\u2026" : "\u68C0\u6D4B\u8FDE\u901A\u6027"
        ),
        h2("button", { className: "rt-btn", onClick: load }, "\u5237\u65B0")
      ),
      msg ? h2(
        "div",
        { className: msg.err ? "rt-err" : "rt-foot" },
        msg.err || msg.ok
      ) : null,
      err ? h2("div", { className: "rt-err" }, err) : null,
      h2(
        "div",
        { className: "rt-body", style: { overflow: "auto" } },
        !shells.length && !tunnels.length ? h2(
          "div",
          { className: "rt-empty" },
          h2("div", null, "\u8FD8\u6CA1\u6709\u767B\u8BB0\u4EFB\u4F55 WebShell \u6216\u96A7\u9053\u3002"),
          h2(
            "div",
            { style: { marginTop: 6, fontSize: 12 } },
            "\u62FF\u5230 WebShell \u7528 redteam_webshell_add\uFF1B\u5EFA\u597D\u96A7\u9053\u7528 redteam_tunnel_add\uFF08suo5 / socks5 / ssh -R\uFF09\uFF1B\u4E4B\u540E\u667A\u80FD\u4F53\u7528 redteam_sessions \u5C31\u80FD\u770B\u5230\u3002"
          )
        ) : null,
        hints.length ? h2("div", { style: { padding: "8px 10px 0" } }, hints) : null,
        h2(
          Section,
          {
            key: "webshells",
            tone: "queue",
            title: "WebShell",
            count: (totals.webshellsOnline || 0) + "/" + (totals.webshells || 0) + " \u5728\u7EBF",
            sub: "\u5DF2\u4E0A\u7EBF\u7684\u53EF\u63A7\u5165\u53E3",
            open: sessCollapse.isOpen("shells", true),
            onToggle: sessCollapse.toggle("shells", true)
          },
          shells.length ? h2(
            "div",
            { className: "rt-sess-grid", style: { padding: 0 } },
            shellCards
          ) : h2(
            "div",
            { className: "rt-atest-meta" },
            "\u6682\u65E0\uFF08\u62FF\u5230 WebShell \u540E\u7528 redteam_webshell_add \u767B\u8BB0\uFF09"
          )
        ),
        h2(
          Section,
          {
            key: "tunnels",
            tone: "test",
            title: "\u5185\u7F51\u96A7\u9053",
            count: (totals.tunnelsActive || 0) + "/" + (totals.tunnels || 0) + " \u53EF\u7528",
            sub: "\u53EF\u76F4\u63A5\u7ED9\u626B\u63CF\u5668\u5F53\u4EE3\u7406\u7528",
            open: sessCollapse.isOpen("tunnels", true),
            onToggle: sessCollapse.toggle("tunnels", true)
          },
          tunnels.length ? h2(
            "div",
            { className: "rt-sess-grid", style: { padding: 0 } },
            tunnelCards
          ) : h2(
            "div",
            { className: "rt-atest-meta" },
            "\u6682\u65E0\uFF08\u5EFA\u597D\u96A7\u9053\u540E\u7528 redteam_tunnel_add \u767B\u8BB0\uFF09"
          )
        )
      )
    );
  }
  class RtBoundary extends import_react2.default.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
      return { error };
    }
    componentDidCatch(error) {
      try {
        console.error("[redteam-ui] \u9875\u9762\u6E32\u67D3\u51FA\u9519:", error);
      } catch (e) {
      }
    }
    render() {
      if (this.state.error) {
        const msg = this.state.error && this.state.error.message ? this.state.error.message : String(this.state.error);
        return h2(
          "div",
          { className: "rt-pane" },
          h2("div", { className: "rt-err" }, "\u8BE5\u9875\u9762\u6E32\u67D3\u51FA\u9519\uFF1A" + msg),
          h2(
            "button",
            {
              className: "rt-btn",
              onClick: () => {
                this.setState({ error: null });
                setUI({ tab: "assets" });
              }
            },
            "\u56DE\u5230\u8D44\u4EA7\u6D4B\u7ED8"
          )
        );
      }
      return this.props.children;
    }
  }
  function AgentsTab(props) {
    const eng = props.engagement;
    const refreshKey = props.refreshKey || 0;
    const [roles, setRoles] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [concurrency, setConcurrency] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const load = () => {
      setBusy(true);
      api({
        op: eng ? "prompts" : "bootstrap",
        engagement: eng || void 0
      }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u8BFB\u53D6\u5931\u8D25");
            return;
          }
          setErr(null);
          if (r.roles) setRoles(r.roles);
        },
        (e) => {
          setBusy(false);
          setErr(String(e && e.message || e));
        }
      );
      api({ op: "agentsStatus" }).then(
        (r) => {
          if (r && r.ok !== false) setConcurrency(r);
        },
        () => {
        }
      );
    };
    import_react2.default.useEffect(load, [eng, refreshKey]);
    const used = concurrency ? concurrency.used : null;
    const max = concurrency ? concurrency.max : 3;
    return h2(
      "div",
      { className: "rt-main" },
      h2(
        "div",
        { className: "rt-toolbar" },
        h2("span", { style: { fontWeight: 600 } }, "\u4F5C\u6218\u667A\u80FD\u4F53"),
        h2("span", { className: "rt-tag rt-tag-passive" }, "\u5E76\u53D1\u4E0A\u9650 " + max),
        used === null ? h2("span", { className: "rt-tag" }, "\u5360\u7528\u672A\u77E5") : h2(
          "span",
          {
            className: "rt-tag" + (used >= max ? " rt-tag-warn" : " rt-tag-live")
          },
          "\u5728\u8DD1 " + used + " / \u5269\u4F59 " + Math.max(max - used, 0)
        ),
        h2("div", { className: "rt-spacer" }),
        h2(
          "button",
          { className: "rt-btn", disabled: busy, onClick: load },
          busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0"
        )
      ),
      h2(
        "div",
        { className: "rt-pane" },
        err ? h2("div", { className: "rt-err" }, err) : null,
        h2(
          "div",
          { className: "rt-card" },
          h2("h4", null, "\u5E76\u53D1\u89C4\u5219\uFF08\u786C\u7EA6\u675F\uFF09"),
          h2(
            "div",
            { style: { fontSize: 12, lineHeight: 1.7 } },
            "\xB7 \u540C\u4E00\u9776\u6807**\u540C\u65F6\u6700\u591A " + max + " \u4E2A\u6267\u884C\u667A\u80FD\u4F53**\uFF1B\u4E3B\u4F1A\u8BDD\u6D3E\u6D3B\u524D\u7528 `redteam_agent_slot` \u5360\u4F4D\uFF0C\u6EE1\u4E86\u76F4\u63A5\u62D2\u7EDD\u3002",
            h2("br"),
            "\xB7 **\u9ED8\u8BA4\u4E00\u4E2A\u4E00\u4E2A\u6D3E\u3001\u6309\u987A\u5E8F\u63A8\u8FDB**\uFF1B\u53EA\u6709\u786E\u5B9E\u4E92\u4E0D\u4F9D\u8D56\u7684\u6D3B\u624D\u5E76\u884C\u3002",
            h2("br"),
            "\xB7 \u6BCF\u4E2A\u4F1A\u8BDD\u6709**\u81EA\u5DF1\u7684\u9776\u6807\u7ED1\u5B9A**\uFF1A\u591A\u4F1A\u8BDD\u5E76\u884C\u4E0D\u4F1A\u628A\u62A5\u544A\u5199\u4E32\uFF08\u5B50\u667A\u80FD\u4F53\u7EE7\u627F\u7236\u4F1A\u8BDD\u7684\u9776\u6807\uFF09\u3002"
          )
        ),
        h2(
          "div",
          { className: "rt-card" },
          h2("h4", null, "\u516D\u4E2A\u89D2\u8272"),
          h2(
            "div",
            { style: { fontSize: 12, lineHeight: 1.8 } },
            "\u2460 \u4FE1\u606F\u6536\u96C6 `recon` \u2014\u2014 \u53EA\u6536\u96C6\u8D44\u4EA7\uFF0C\u628A\u5355\u4F4D\u8D44\u4EA7\u6536\u96C6\u5B8C\u6574\uFF08\u542B\u8FB9\u7F18\u4E0E\u672A\u5907\u6848\u8D44\u4EA7\uFF09",
            h2("br"),
            "\u2461 \u8D44\u4EA7\u68B3\u7406 `assess` \u2014\u2014 \u4E00\u6761\u4E00\u6761\u8FC7\uFF0C\u8BC4\u6613\u6253\u6027\u5E76\u5168\u90E8\u843D\u5E93",
            h2("br"),
            "\u2462 \u6F0F\u6D1E\u53D1\u73B0 `vuln-scan` \u2014\u2014 \u5148\u67E5\u5E93\u53BB\u91CD \u2192 Nday/1day \u4F18\u5148 \u2192 \u63A5\u53E3\u672A\u6388\u6743\u63A2\u6D4B",
            h2("br"),
            "\u2463 \u6F0F\u6D1E\u5229\u7528 `exploit` \u2014\u2014 \u5148\u62FF\u670D\u52A1\u5668\u6743\u9650\uFF08\u51B0\u874E/\u54E5\u65AF\u62C9\u9A6C\uFF09+ \u5EFA suo5 \u96A7\u9053\uFF0C\u518D\u6253\u5176\u5B83\u5F97\u5206\u9879",
            h2("br"),
            "\u2464 \u5185\u7F51\u6E17\u900F `internal` \u2014\u2014 \u8D70\u96A7\u9053\uFF0C\u4F9D\u6B21\u62C9\u8D77 \u2460\u2461\u2462\u2463 \u505A\u5185\u7F51",
            h2("br"),
            "\u2465 \u4E3B\u4F1A\u8BDD `plan` \u2014\u2014 \u53EA\u505A\u8BA1\u5212\u3001\u6D3E\u6D3B\u3001\u6C47\u603B\u3001\u6C47\u62A5\uFF0C\u4E0D\u52A8\u624B"
          )
        ),
        h2(ConcurrencyCard, { concurrency, onSaved: load }),
        h2(
          "div",
          { className: "rt-card" },
          h2("h4", null, "\u89D2\u8272\u63D0\u793A\u8BCD\uFF08\u6309\u9776\u6807\u5B58\uFF0C\u53EF\u5728\u8FD9\u91CC\u7F16\u8F91\uFF09"),
          h2(
            "div",
            {
              style: {
                fontSize: 11.5,
                color: "var(--dsw-alias-label-secondary)",
                marginBottom: 6
              }
            },
            "\u300C\u667A\u80FD\u4F53\u63D0\u793A\u8BCD\u300D\u5DF2\u5E76\u5165\u672C\u9875\uFF1B\u4E0B\u9762\u662F\u5B8C\u6574\u7F16\u8F91\u5668\uFF08\u6539\u5B8C\u70B9\u4FDD\u5B58\uFF0C\u53EA\u5F71\u54CD\u5F53\u524D\u9776\u6807\uFF09\u3002"
          ),
          h2(PromptsTab, { engagement: eng, refreshKey })
        )
      )
    );
  }
  function ConcurrencyCard(props) {
    const info = props.concurrency || {};
    const [draft, setDraft] = import_react2.default.useState("");
    const [busy, setBusy] = import_react2.default.useState(false);
    const [msg, setMsg] = import_react2.default.useState(null);
    import_react2.default.useEffect(() => {
      if (info.max) setDraft(String(info.max));
    }, [info.max]);
    const limit = info.limit || 10;
    const used = typeof info.used === "number" ? info.used : null;
    const source = info.source === "settings" ? "\u9762\u677F\u4E2D\u8BBE\u7F6E" : info.source === "env" ? "\u73AF\u5883\u53D8\u91CF REDTEAM_MAX_AGENTS" : "\u9ED8\u8BA4\u503C";
    const n = Number(draft);
    const invalid = !Number.isFinite(n) || Math.floor(n) !== n || n < 1 || n > limit;
    const save = () => {
      if (invalid) return;
      setBusy(true);
      setMsg(null);
      api({ op: "setAgentsMax", max: n }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u4FDD\u5B58\u5931\u8D25" });
            return;
          }
          setMsg({
            ok: "\u5DF2\u4FDD\u5B58\uFF1A\u5E76\u53D1\u4E0A\u9650 " + r.max + "\uFF08\u7ACB\u5373\u751F\u6548\uFF0C\u4E0D\u7528\u91CD\u542F\uFF09"
          });
          if (props.onSaved) props.onSaved();
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    return h2(
      "div",
      { className: "rt-card" },
      h2("h4", null, "\u5E76\u53D1\u6570\u91CF"),
      h2(
        "div",
        { style: { fontSize: 12, lineHeight: 1.8, marginBottom: 8 } },
        "\u540C\u4E00\u9776\u6807**\u540C\u65F6\u6700\u591A\u51E0\u4E2A\u6267\u884C\u667A\u80FD\u4F53**\u3002\u5F53\u524D\u751F\u6548\uFF1A**" + (info.max || "?") + "**" + (used === null ? "" : "\uFF08\u5728\u8DD1 " + used + "\uFF0C\u5269\u4F59 " + Math.max((info.max || 0) - used, 0) + "\uFF09") + "\uFF0C\u6765\u6E90\uFF1A" + source + "\u3002\u6539\u5B8C**\u7ACB\u5373\u751F\u6548**\uFF0C\u4E0D\u7528\u91CD\u542F\u3002"
      ),
      h2(
        "div",
        {
          style: {
            display: "flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap"
          }
        },
        h2("input", {
          className: "rt-input",
          style: { width: 90 },
          type: "number",
          min: 1,
          max: limit,
          value: draft,
          onChange: (e) => setDraft(e.target.value)
        }),
        h2(
          "span",
          {
            style: {
              fontSize: 11.5,
              color: "var(--dsw-alias-label-secondary)"
            }
          },
          "\u8303\u56F4 1 \u2013 " + limit
        ),
        h2(
          "button",
          {
            className: "rt-btn rt-btn-primary",
            disabled: busy || invalid,
            onClick: save
          },
          busy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58"
        ),
        msg && msg.err ? h2(
          "span",
          { style: { fontSize: 12, color: "var(--rt-danger, #d33)" } },
          msg.err
        ) : null,
        msg && msg.ok ? h2(
          "span",
          {
            style: {
              fontSize: 12,
              color: "var(--dsw-alias-label-secondary)"
            }
          },
          msg.ok
        ) : null
      ),
      h2(
        "div",
        { className: "rt-note", style: { marginTop: 8 } },
        "\u26A0\uFE0F \u8C03\u5927\u4E0D\u7B49\u4E8E\u66F4\u5FEB\uFF1A**\u540C\u4E00\u4E2A\u6A21\u578B API Key \u7684\u5E76\u53D1/\u901F\u7387\u4E0A\u9650\u662F\u5171\u4EAB\u7684**\uFF0C\u540C\u65F6\u6D3E\u592A\u591A\u4F1A\u4E92\u76F8\u6324\u5360\uFF0C\u8868\u73B0\u4E3A\u6392\u961F\u7B49\u5F85\u3001\u8D85\u65F6\u3001\u8FD4\u56DE\u88AB\u622A\u65AD\u751A\u81F3\u9650\u6D41\u62A5\u9519 \u2014\u2014 \u53CD\u800C\u8BA9\u6D4B\u8BD5\u7ED3\u679C\u4E0D\u7A33\u5B9A\uFF08\u6F0F\u6D4B\u3001\u534A\u9014\u800C\u5E9F\uFF09\u3002\u5EFA\u8BAE\u4ECE 2\u20133 \u5F00\u59CB\uFF0C\u53EA\u6709\u5728\u786E\u8BA4 Key \u7684\u989D\u5EA6\u8DB3\u591F\u3001\u4EFB\u52A1\u4E4B\u95F4\u786E\u5B9E\u4E92\u4E0D\u4F9D\u8D56\u65F6\u624D\u8C03\u5927\u3002"
      )
    );
  }
  function VersionBar(props) {
    const [info, setInfo] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [open, setOpen] = import_react2.default.useState(false);
    const [msg, setMsg] = import_react2.default.useState(null);
    const [countdown, setCountdown] = import_react2.default.useState(0);
    const countdownRef = import_react2.default.useRef(null);
    const clearCountdown = import_react2.default.useCallback(() => {
      if (countdownRef.current) {
        try {
          clearInterval(countdownRef.current);
        } catch {
        }
      }
      countdownRef.current = null;
    }, []);
    import_react2.default.useEffect(() => () => clearCountdown(), [clearCountdown]);
    const closeModal = import_react2.default.useCallback(() => {
      clearCountdown();
      setCountdown(0);
      setOpen(false);
    }, [clearCountdown]);
    const check = (silent) => {
      if (!silent) setBusy(true);
      api({ op: "updateCheck" }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            if (!silent) setErr(r && r.error || "\u68C0\u67E5\u66F4\u65B0\u5931\u8D25");
            api({ op: "version" }).then(
              (v) => {
                if (v && v.ok !== false) setInfo(v);
              },
              () => {
              }
            );
            return;
          }
          setErr(null);
          setInfo(r);
        },
        (e) => {
          setBusy(false);
          if (!silent) setErr(String(e && e.message || e));
          api({ op: "version" }).then(
            (v) => {
              if (v && v.ok !== false) setInfo(v);
            },
            () => {
            }
          );
        }
      );
    };
    import_react2.default.useEffect(() => {
      check(true);
    }, []);
    const apply2 = () => {
      setBusy(true);
      setMsg(null);
      api({
        op: "updateApply",
        target: info && info.latest || void 0
      }).then(
        (r) => {
          setBusy(false);
          if (!r || r.ok === false) {
            setMsg({ err: r && r.error || "\u66F4\u65B0\u5931\u8D25" });
            return;
          }
          setMsg({
            ok: "\u5DF2\u5B89\u88C5 " + (r.installed || "") + "\uFF0C\u6B63\u5728\u91CD\u542F\u5F53\u524D\u5BBF\u4E3B\u2026"
          });
          setCountdown(6);
          clearCountdown();
          countdownRef.current = setInterval(() => {
            setCountdown((n) => {
              if (n <= 1) {
                clearCountdown();
                window.location.reload();
                return 0;
              }
              return n - 1;
            });
          }, 1e3);
        },
        (e) => {
          setBusy(false);
          setMsg({ err: String(e && e.message || e) });
        }
      );
    };
    const current = info && info.current ? info.current : info && info.plugin ? info.plugin.version : null;
    const latest = info && info.latest ? info.latest : null;
    const hasNew = !!(info && info.updateAvailable);
    const blockers = info && info.blockers || [];
    const notes = info && info.notes || [];
    const mode = info && info.install ? info.install.mode : null;
    return h2(
      "span",
      { style: { display: "inline-flex", alignItems: "center", gap: 6 } },
      h2(
        "span",
        {
          className: "rt-tag" + (hasNew ? " rt-tag-warn" : ""),
          title: "\u5F53\u524D\u7248\u672C " + (current || "\u672A\u77E5") + (latest ? "\n\u6700\u65B0\u7248\u672C " + latest : "") + (mode === "dev" ? "\n\u5B89\u88C5\u65B9\u5F0F\uFF1A\u5F00\u53D1\u6001\uFF08\u6E90\u7801\u8F6F\u94FE\uFF09" : mode === "package" ? "\n\u5B89\u88C5\u65B9\u5F0F\uFF1A\u5305\u5B89\u88C5" : "") + (info && info.check_error ? "\n\u68C0\u67E5\u5931\u8D25\uFF1A" + info.check_error : "")
        },
        "v" + (current || "?")
      ),
      hasNew ? h2(
        "button",
        {
          className: "rt-btn rt-btn-primary",
          disabled: busy,
          onClick: () => {
            setOpen(true);
            setMsg(null);
          },
          title: "\u53D1\u73B0\u65B0\u7248\u672C " + latest + "\uFF1A\u70B9\u51FB\u67E5\u770B\u5E76\u4E00\u952E\u66F4\u65B0\uFF08\u4F1A\u91CD\u542F\u5F53\u524D\u5BBF\u4E3B\uFF09"
        },
        busy ? "\u68C0\u67E5\u4E2D\u2026" : "\u6709\u65B0\u7248\u672C v" + latest
      ) : h2(
        "button",
        {
          className: "rt-btn",
          disabled: busy,
          onClick: () => check(false),
          title: "\u91CD\u65B0\u68C0\u67E5 npm \u4E0A\u7684\u6700\u65B0\u7248\u672C"
        },
        busy ? "\u68C0\u67E5\u4E2D\u2026" : "\u68C0\u67E5\u66F4\u65B0"
      ),
      open ? h2(
        "div",
        {
          className: "rt-modal",
          "aria-hidden": "true",
          onClick: closeModal
        },
        h2(
          "div",
          {
            className: "rt-modal-box",
            onClick: (e) => e.stopPropagation()
          },
          h2("h4", { style: { marginTop: 0 } }, "\u66F4\u65B0 RedTeam \u6A21\u5F0F"),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u5F53\u524D\u7248\u672C"),
            h2("span", null, current || "\u672A\u77E5")
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u6700\u65B0\u7248\u672C"),
            h2("span", null, latest || "\u672A\u77E5")
          ),
          h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u5B89\u88C5\u65B9\u5F0F"),
            h2(
              "span",
              null,
              mode === "dev" ? "\u5F00\u53D1\u6001\uFF08\u6E90\u7801\u8F6F\u94FE\uFF09" : mode === "package" ? "\u5305\u5B89\u88C5\uFF08" + (info.install && info.install.packageManager || "npm") + "\uFF09" : "\u672A\u77E5"
            )
          ),
          info && info.install && info.install.dir ? h2(
            "div",
            { className: "rt-kv" },
            h2("b", null, "\u5B89\u88C5\u4F4D\u7F6E"),
            h2("span", { className: "rt-mono" }, info.install.dir)
          ) : null,
          blockers.length ? h2(
            "div",
            { className: "rt-hint" },
            h2(
              "div",
              { style: { fontWeight: 600, marginBottom: 4 } },
              "\u73B0\u5728\u4E0D\u80FD\u66F4\u65B0\uFF1A"
            ),
            blockers.map(
              (b, i) => h2("div", { key: "b" + i }, "\xB7 " + b)
            )
          ) : null,
          notes.length ? h2(
            "div",
            { className: "rt-foot", style: { padding: "4px 0" } },
            notes.map((n, i) => h2("div", { key: "n" + i }, n))
          ) : null,
          h2(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--dsw-alias-label-secondary)",
                margin: "8px 0"
              }
            },
            "\u66F4\u65B0\u8FC7\u7A0B\uFF1A\u5B89\u88C5\u65B0\u7248\u672C \u2192 \u81EA\u52A8\u91CD\u542F\u5F53\u524D\u5BBF\u4E3B\uFF08\u5B98\u65B9 exe / \u793E\u533A\u7248 / dsh web\uFF1B\u5F53\u524D\u9875\u9762\u4F1A\u65AD\u5F00\uFF0C\u7EA6 5\u201310 \u79D2\u540E\u81EA\u52A8\u5237\u65B0\uFF09\u3002\u91CD\u542F\u524D\u4F1A\u68C0\u67E5\u6709\u6CA1\u6709\u667A\u80FD\u4F53\u5728\u8DD1\uFF0C\u6709\u5C31\u62E6\u4F4F\u4E0D\u52A8\u3002"
          ),
          msg ? h2(
            "div",
            { className: msg.err ? "rt-err" : "rt-foot" },
            msg.err || msg.ok
          ) : null,
          countdown > 0 ? h2(
            "div",
            { className: "rt-foot" },
            "\u5BBF\u4E3B\u6B63\u5728\u91CD\u542F\uFF0C" + countdown + " \u79D2\u540E\u81EA\u52A8\u5237\u65B0\u9875\u9762\u2026"
          ) : null,
          h2(
            "div",
            {
              style: {
                display: "flex",
                gap: 8,
                justifyContent: "flex-end",
                marginTop: 10
              }
            },
            h2(
              "button",
              { className: "rt-btn", onClick: closeModal },
              "\u5173\u95ED"
            ),
            h2(
              "button",
              {
                className: "rt-btn rt-btn-primary",
                disabled: busy || blockers.length > 0 || mode === "dev",
                title: mode === "dev" ? "\u5F00\u53D1\u6001\u5B89\u88C5\u8BF7\u7528\u4ED3\u5E93\u6D41\u7A0B\u5347\u7EA7" : blockers.length ? "\u5148\u89E3\u51B3\u4E0A\u9762\u7684\u963B\u585E\u9879" : "\u5B89\u88C5\u5E76\u91CD\u542F",
                onClick: apply2
              },
              busy ? "\u66F4\u65B0\u4E2D\u2026" : "\u4E00\u952E\u66F4\u65B0\u5E76\u91CD\u542F"
            )
          )
        )
      ) : null
    );
  }
  const UNREAD_KEY = "rt-unread:";
  const loadUnread = (eng) => {
    try {
      const raw = window.localStorage.getItem(UNREAD_KEY + eng);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  };
  const saveUnread = (eng, value) => {
    try {
      window.localStorage.setItem(UNREAD_KEY + eng, JSON.stringify(value));
    } catch (e) {
    }
  };
  const digestHasNew = (prev, cur) => {
    if (!cur) return false;
    if (!prev) return true;
    const pc = Number(prev.count || 0);
    const cc = Number(cur.count || 0);
    if (cc > pc) return true;
    const pa = prev.at || "";
    const ca = cur.at || "";
    return ca !== "" && ca !== pa && ca > pa;
  };
  const RT_GEOM_KEY = "rt-dock-geom-v1";
  function clampRtGeom(g) {
    const vw = typeof window !== "undefined" && window.innerWidth || 1280;
    const vh = typeof window !== "undefined" && window.innerHeight || 800;
    const w = Math.min(
      Math.max(320, Number(g && g.w) || 620),
      Math.max(320, vw)
    );
    const h3 = Math.min(
      Math.max(240, Number(g && g.h) || 520),
      Math.max(240, vh)
    );
    const x = Math.min(Math.max(0, Number(g && g.x) || 0), Math.max(0, vw - w));
    const y = Math.min(Math.max(0, Number(g && g.y) || 0), Math.max(0, vh - h3));
    return { x, y, w, h: h3 };
  }
  function defaultRtGeom() {
    const vw = typeof window !== "undefined" && window.innerWidth || 1280;
    const vh = typeof window !== "undefined" && window.innerHeight || 800;
    let w = 620;
    try {
      const saved = Number(window.localStorage.getItem("rt-dock-width"));
      if (Number.isFinite(saved) && saved >= 320 && saved <= 1200) w = saved;
    } catch (e) {
    }
    const h3 = Math.max(240, Math.min(640, vh - 24));
    return clampRtGeom({ x: Math.max(0, vw - w - 12), y: 12, w, h: h3 });
  }
  function loadRtGeom() {
    try {
      const raw = JSON.parse(
        window.localStorage.getItem(RT_GEOM_KEY) || "null"
      );
      if (raw && typeof raw === "object") return clampRtGeom(raw);
    } catch (e) {
    }
    return defaultRtGeom();
  }
  function Panel(props) {
    const embedded = !!(props && props.embedded);
    const st = useUI();
    const [engagements, setEngagements] = import_react2.default.useState([]);
    const [eng, setEng] = import_react2.default.useState(null);
    const [snapshot, setSnapshot] = import_react2.default.useState(null);
    const [err, setErr] = import_react2.default.useState(null);
    const [newName, setNewName] = import_react2.default.useState("");
    const [geom, setGeom] = import_react2.default.useState(loadRtGeom);
    const [creating, setCreating] = import_react2.default.useState(false);
    const [refreshKey, setRefreshKey] = import_react2.default.useState(0);
    const [digest, setDigest] = import_react2.default.useState(null);
    const [seen, setSeen] = import_react2.default.useState(null);
    import_react2.default.useEffect(() => {
      if (embedded) return void 0;
      try {
        window.localStorage.setItem(RT_GEOM_KEY, JSON.stringify(geom));
      } catch (e) {
      }
    }, [geom, embedded]);
    import_react2.default.useEffect(() => {
      if (embedded) return void 0;
      const onResize = () => setGeom((g) => clampRtGeom(g));
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, [embedded]);
    const snapshotSeq = import_react2.default.useRef(0);
    const listSeq = import_react2.default.useRef(0);
    const [manager, setManager] = import_react2.default.useState(null);
    const [busy, setBusy] = import_react2.default.useState(false);
    const [notice, setNotice] = import_react2.default.useState("");
    const [removing, setRemoving] = import_react2.default.useState(null);
    const [confirmName, setConfirmName] = import_react2.default.useState("");
    const loadSnapshot = (id) => {
      const seq = ++snapshotSeq.current;
      if (!id) {
        setSnapshot(null);
        return;
      }
      api({ op: "snapshot", engagement: id }).then(
        (r) => {
          if (seq !== snapshotSeq.current) return;
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u52A0\u8F7D\u5931\u8D25");
            return;
          }
          setErr(null);
          setSnapshot(r);
        },
        (e) => {
          if (seq === snapshotSeq.current) setErr(String(e.message || e));
        }
      );
    };
    const syncList = (r, preferred, refresh) => {
      if (!r || !r.ok) throw Error(r?.error || "\u65E0\u6CD5\u8FDE\u63A5\u8D44\u4EA7\u5E93");
      const list = r.engagements || [];
      setEngagements(list);
      setManager((prev) => prev && { ...prev, engagements: list });
      const id = list.some((x) => x.id === preferred) ? preferred : r.current || list[0]?.id || null;
      if (id !== eng) {
        setErr(null);
        setSnapshot(null);
        setDigest(null);
        setEng(id);
      }
      if (refresh || id !== eng) loadSnapshot(id);
    };
    const refreshList = async (id) => {
      const seq = ++listSeq.current;
      try {
        const result = await api({ op: "bootstrap" });
        if (seq === listSeq.current) syncList(result, id, true);
      } catch (error) {
        if (seq === listSeq.current) setErr(String(error.message || error));
      }
    };
    import_react2.default.useEffect(() => {
      refreshList(null);
    }, []);
    const manage = async (action, row = {}) => {
      if (busy) return;
      setBusy(true);
      setNotice("");
      setManager((prev) => prev || { archived: [], warnings: [] });
      try {
        const r = await api({
          op: "manageEngagements",
          action,
          id: row.id,
          token: row.token,
          created_at: row.created_at,
          confirmName: action === "delete" ? confirmName : void 0
        });
        if (!r?.ok) throw Error(r?.error || "\u65E0\u6CD5\u7BA1\u7406\u9776\u6807\uFF0C\u8BF7\u68C0\u67E5\u63D2\u4EF6\u7248\u672C");
        ++listSeq.current;
        syncList(r, eng, false);
        setManager(r);
        setRemoving(null);
        setConfirmName("");
        setNotice(
          {
            archive: "\u5DF2\u5F52\u6863\uFF0C\u53EF\u5728\u4E0B\u65B9\u6062\u590D\u3002",
            restore: "\u5DF2\u6062\u590D\u5230\u9776\u6807\u5217\u8868\u3002",
            delete: "\u5DF2\u5F7B\u5E95\u5220\u9664\u8FD9\u4EFD\u5F52\u6863\u3002"
          }[action] || ""
        );
      } catch (error) {
        setNotice(String(error.message || error));
      } finally {
        setBusy(false);
      }
    };
    const actionButton = (label, onClick, danger, disabled) => h2(
      "button",
      {
        type: "button",
        className: "rt-btn",
        disabled: busy || !!disabled,
        onClick,
        style: danger ? { color: "var(--dsw-alias-error-primary, #d14343)" } : void 0
      },
      label
    );
    const rowStyle = {
      display: "flex",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center",
      padding: "5px 0"
    };
    const managerView = manager && h2(
      "section",
      {
        "aria-label": "\u9776\u6807\u7BA1\u7406",
        style: {
          padding: "8px 14px",
          maxHeight: "48%",
          overflowY: "auto",
          flexShrink: 0,
          overflowWrap: "anywhere",
          borderBottom: "1px solid var(--dsw-alias-border-l1)"
        }
      },
      h2(
        "div",
        { style: rowStyle },
        h2("strong", null, "\u9776\u6807\u7BA1\u7406"),
        h2(
          "span",
          { style: { flex: 1 } },
          "\u5F52\u6863\u4FDD\u7559\u5168\u90E8\u6587\u4EF6\u3002\u8BF7\u5148\u505C\u6B62\u76F8\u5173\u4EFB\u52A1\u3002"
        ),
        actionButton("\u5237\u65B0\u5217\u8868", () => manage("list"))
      ),
      h2("div", { role: "status" }, busy ? "\u5904\u7406\u4E2D\u2026" : notice),
      manager.warnings.map((w) => h2("div", { key: w, role: "alert" }, w)),
      manager.engagements?.map(
        (item) => h2(
          "div",
          { key: item.id, style: rowStyle },
          h2(
            "span",
            { style: { flex: 1 } },
            item.name,
            item.id === eng ? " \xB7 \u5F53\u524D" : ""
          ),
          actionButton("\u5F52\u6863", () => manage("archive", item))
        )
      ),
      h2("strong", null, "\u5DF2\u5F52\u6863 \xB7 " + manager.archived.length),
      manager.archived.map(
        (item) => h2(
          "div",
          { key: item.token, style: rowStyle },
          h2(
            "span",
            { style: { flex: 1 } },
            item.name,
            " \xB7 ",
            new Date(item.archived_at).toLocaleString()
          ),
          actionButton("\u6062\u590D", () => manage("restore", item)),
          removing !== item.token ? actionButton(
            "\u5F7B\u5E95\u5220\u9664",
            () => {
              setConfirmName("");
              setRemoving(item.token);
            },
            true
          ) : h2(
            "div",
            { style: { width: "100%" } },
            h2(
              "div",
              null,
              "\u5C06\u6C38\u4E45\u5220\u9664\u8BE5\u5F52\u6863\u7684\u6570\u636E\u5E93\u3001\u914D\u7F6E\u3001\u8FD0\u884C\u8BB0\u5F55\u548C\u62A5\u544A\uFF0C\u65E0\u6CD5\u6062\u590D\u3002\u5171\u4EAB\u8D44\u6599\u4FDD\u7559\u3002"
            ),
            h2(
              "div",
              { style: rowStyle },
              h2("input", {
                className: "rt-input",
                "aria-label": "\u786E\u8BA4\u9776\u6807\u540D\u79F0",
                placeholder: "\u8F93\u5165\u5B8C\u6574\u540D\u79F0\uFF1A" + item.name,
                value: confirmName,
                onChange: (e) => setConfirmName(e.target.value),
                disabled: busy
              }),
              actionButton("\u53D6\u6D88", () => setRemoving(null)),
              actionButton(
                "\u786E\u8BA4\u6C38\u4E45\u5220\u9664",
                () => manage("delete", item),
                true,
                confirmName !== item.name
              )
            )
          )
        )
      )
    );
    const openEngagement = (nameArg) => {
      const name2 = String(nameArg || newName).trim();
      if (!name2) return;
      setCreating(true);
      api({ op: "openEngagement", name: name2 }).then(
        (r) => {
          setCreating(false);
          if (!r || r.ok === false) {
            setErr(r && r.error || "\u521B\u5EFA\u5931\u8D25");
            return;
          }
          setNewName("");
          refreshList(r.engagement && r.engagement.id);
        },
        (e) => {
          setCreating(false);
          setErr(String(e && e.message || e));
        }
      );
    };
    const refreshAll = () => {
      setRefreshKey((k) => k + 1);
      refreshList(eng);
    };
    const trackPointer = (e, move) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const up = () => {
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
      };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
    };
    const startDrag = (e) => {
      if (e.target && e.target.closest && e.target.closest("button,a,input,select,textarea,label"))
        return;
      const sx = e.clientX;
      const sy = e.clientY;
      const ox = geom.x;
      const oy = geom.y;
      trackPointer(
        e,
        (ev) => setGeom(
          (g) => clampRtGeom({
            x: ox + (ev.clientX - sx),
            y: oy + (ev.clientY - sy),
            w: g.w,
            h: g.h
          })
        )
      );
    };
    const startResizeLeft = (e) => {
      const sx = e.clientX;
      const ox = geom.x;
      const ow = geom.w;
      trackPointer(e, (ev) => {
        const dx = ev.clientX - sx;
        setGeom((g) => clampRtGeom({ x: ox + dx, y: g.y, w: ow - dx, h: g.h }));
      });
    };
    const startResizeRight = (e) => {
      const sx = e.clientX;
      const ow = geom.w;
      trackPointer(
        e,
        (ev) => setGeom(
          (g) => clampRtGeom({ x: g.x, y: g.y, w: ow + (ev.clientX - sx), h: g.h })
        )
      );
    };
    const startResizeBottom = (e) => {
      const sy = e.clientY;
      const oh = geom.h;
      trackPointer(
        e,
        (ev) => setGeom(
          (g) => clampRtGeom({ x: g.x, y: g.y, w: g.w, h: oh + (ev.clientY - sy) })
        )
      );
    };
    const startResizeCorner = (e) => {
      const sx = e.clientX;
      const sy = e.clientY;
      const ow = geom.w;
      const oh = geom.h;
      trackPointer(
        e,
        (ev) => setGeom(
          (g) => clampRtGeom({
            x: g.x,
            y: g.y,
            w: ow + (ev.clientX - sx),
            h: oh + (ev.clientY - sy)
          })
        )
      );
    };
    import_react2.default.useEffect(() => {
      if (!eng) {
        setDigest(null);
        setSeen(null);
        return void 0;
      }
      setSeen(loadUnread(eng));
      let alive = true;
      let digestInflight = false;
      const tick = () => {
        if (digestInflight)
          return;
        digestInflight = true;
        api({ op: "consoleDigest", engagement: eng }).then(
          (r) => {
            if (alive && r && r.ok !== false && r.sections)
              setDigest(r.sections);
          },
          () => {
          }
        ).finally(() => {
          digestInflight = false;
        });
      };
      tick();
      const timer = window.setInterval(tick, 25e3);
      return () => {
        alive = false;
        window.clearInterval(timer);
      };
    }, [eng, refreshKey]);
    const markTabSeen = import_react2.default.useCallback(
      (tab) => {
        if (!eng) return;
        setSeen((prev) => {
          const base = prev || (() => {
            const fresh = {};
            for (const [k, v] of Object.entries(digest || {}))
              fresh[k] = { count: Number(v.count || 0), at: v.at || null };
            return fresh;
          })();
          const next = Object.assign({}, base);
          const cur = digest && digest[tab];
          if (cur)
            next[tab] = { count: Number(cur.count || 0), at: cur.at || null };
          saveUnread(eng, next);
          return next;
        });
      },
      [eng, digest]
    );
    const unreadOf = (tab) => {
      if (!eng || !digest) return false;
      if (!seen) return false;
      return digestHasNew(seen[tab], digest[tab]);
    };
    const stats = snapshot && snapshot.stats || {};
    const tabs = [
      ["assets", "\u8D44\u4EA7\u6D4B\u7ED8"],
      ["env", "\u73AF\u5883\u9002\u914D"],
      ["agents", "\u667A\u80FD\u4F53"],
      ["sessions", "\u4F1A\u8BDD\u96A7\u9053"],
      ["findings", "\u6F0F\u6D1E\u6218\u679C"],
      ["chain", "\u653B\u51FB\u94FE"],
      ["scores", "\u5F97\u5206\u76EE\u6807"],
      ["report", "\u62A5\u544A"],
      ["knowledge", "\u77E5\u8BC6\u5E93"],
      ["skills", "\u6280\u80FD\u5E93"]
    ];
    const full = isFullWindow();
    const openFull = () => {
      try {
        window.open(
          window.location.href.split("#")[0] + "#redteam-full",
          "_blank",
          "noopener"
        );
      } catch (e) {
        setErr("\u65E0\u6CD5\u6253\u5F00\u65B0\u7A97\u53E3\uFF1A" + (e && e.message || e));
      }
    };
    const exitFull = () => {
      try {
        window.close();
      } catch (e) {
      }
      try {
        if (window.location.hash) {
          window.location.hash = "";
          window.location.reload();
        }
      } catch (e) {
      }
    };
    import_react2.default.useEffect(() => {
      if (!full) return void 0;
      const onKey = (e) => {
        if (e.key === "Escape") exitFull();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [full]);
    let body;
    if (err) body = h2("div", { className: "rt-err" }, err);
    else if (st.tab === "knowledge")
      body = h2(KnowledgeTab, { refreshKey });
    else if (st.tab === "env") body = h2(EnvTab, { refreshKey });
    else if (st.tab === "skills")
      body = h2(SkillsTab, { refreshKey });
    else if (st.tab === "agents" || st.tab === "prompts")
      body = h2(AgentsTab, { engagement: eng, refreshKey });
    else if (!eng) {
      body = h2(
        "div",
        { className: "rt-pane" },
        h2(
          "div",
          { className: "rt-card" },
          h2("h4", null, "\u8FD8\u6CA1\u6709\u9776\u6807"),
          h2(
            "div",
            {
              style: {
                fontSize: 12,
                color: "var(--dsw-alias-label-secondary)",
                marginBottom: 8
              }
            },
            "\u8F93\u5165\u653B\u9632\u6F14\u7EC3\u9776\u6807\u5355\u4F4D\u540D\u79F0\uFF0C\u521B\u5EFA\u6F14\u7EC3\u5E76\u5F00\u59CB\u8D44\u4EA7\u6D4B\u7ED8\u3002"
          ),
          h2(
            "div",
            { style: { display: "flex", gap: 8 } },
            h2("input", {
              className: "rt-input",
              style: { flex: 1 },
              placeholder: "\u4F8B\u5982\uFF1A\u793A\u4F8B\u79D1\u6280\u6709\u9650\u516C\u53F8",
              value: newName,
              onChange: (e) => setNewName(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter") openEngagement();
              }
            }),
            h2(
              "button",
              {
                className: "rt-btn rt-btn-primary",
                disabled: creating,
                onClick: () => openEngagement()
              },
              creating ? "\u521B\u5EFA\u4E2D\u2026" : "\u521B\u5EFA\u9776\u6807"
            )
          )
        )
      );
    } else if (st.tab === "assets")
      body = h2(AssetsTab, {
        engagement: eng,
        snapshot,
        refreshKey,
        onRefresh: refreshAll,
        onData: () => loadSnapshot(eng)
      });
    else if (st.tab === "testing")
      body = h2(AssetsTab, {
        engagement: eng,
        snapshot,
        refreshKey,
        onRefresh: refreshAll,
        onData: () => loadSnapshot(eng)
      });
    else if (st.tab === "sessions")
      body = h2(SessionTab, { engagement: eng, refreshKey });
    else if (st.tab === "findings")
      body = h2(FindingsTab, { engagement: eng, refreshKey });
    else if (st.tab === "chain")
      body = h2(ChainTab, { engagement: eng, refreshKey });
    else if (st.tab === "report")
      body = h2(ReportTab, { engagement: eng, refreshKey });
    else if (st.tab === "attackfiles")
      body = h2(FindingsTab, { engagement: eng, refreshKey });
    else if (st.tab === "scores")
      body = h2(ScoreTab, { engagement: eng, refreshKey });
    else body = h2("div", { className: "rt-empty" }, "\u672A\u77E5\u9875\u7B7E");
    const shellProps = full ? { className: "rt-full", style: { display: "flex" } } : embedded ? {
      className: "rt-dock rt-embedded",
      "data-open": "1",
      style: { width: "100%", display: "flex" }
    } : {
      className: "rt-dock",
      "data-open": st.open ? "1" : "0",
      style: {
        left: geom.x + "px",
        top: geom.y + "px",
        right: "auto",
        bottom: "auto",
        width: geom.w + "px",
        height: geom.h + "px",
        display: st.open ? "flex" : "none"
      }
    };
    return h2(
      "div",
      shellProps,
      full || embedded ? null : h2("div", {
        className: "rt-grip",
        title: "\u62D6\u52A8\u8C03\u6574\u5BBD\u5EA6",
        onMouseDown: startResizeLeft
      }),
      full || embedded ? null : h2("div", {
        className: "rt-resize-r",
        title: "\u62D6\u52A8\u8C03\u6574\u5BBD\u5EA6",
        onMouseDown: startResizeRight
      }),
      full || embedded ? null : h2("div", {
        className: "rt-resize-b",
        title: "\u62D6\u52A8\u8C03\u6574\u9AD8\u5EA6",
        onMouseDown: startResizeBottom
      }),
      full || embedded ? null : h2("div", {
        className: "rt-resize-c",
        title: "\u62D6\u52A8\u8C03\u6574\u5927\u5C0F",
        onMouseDown: startResizeCorner
      }),
      h2(
        "div",
        {
          className: "rt-head",
          onMouseDown: full || embedded ? void 0 : startDrag,
          title: full || embedded ? void 0 : "\u6309\u4F4F\u62D6\u52A8\u9762\u677F"
        },
        embedded ? null : h2(
          "div",
          { className: "rt-title" },
          h2("span", { className: "rt-dot" }),
          full ? "\u6F14\u7EC3\u53F0 \xB7 \u5168\u9762\u6D4F\u89C8" : "\u6F14\u7EC3\u53F0",
          full ? h2(
            "span",
            { className: "rt-tag", style: { marginLeft: 6 } },
            "\u72EC\u7ACB\u7A97\u53E3"
          ) : null
        ),
        h2(
          "select",
          {
            className: "rt-input rt-eng-select",
            style: {
              maxWidth: embedded ? "100%" : "170px",
              minWidth: embedded ? "160px" : void 0,
              flex: embedded ? "1 1 200px" : void 0
            },
            disabled: busy || creating,
            value: eng || "",
            onChange: (e) => {
              ++listSeq.current;
              setEng(e.target.value);
              loadSnapshot(e.target.value);
              api({
                op: "activateEngagement",
                engagement: e.target.value
              }).catch(() => {
              });
            }
          },
          h2(
            "option",
            { value: "", disabled: true },
            engagements.length ? "\u9009\u62E9\u9776\u6807" : "\u6682\u65E0\u9776\u6807"
          ),
          engagements.map(
            (x) => h2("option", { key: x.id, value: x.id }, x.name || x.id || "\u672A\u547D\u540D")
          )
        ),
        actionButton(
          manager ? "\u6536\u8D77\u7BA1\u7406" : "\u7BA1\u7406\u9776\u6807",
          () => {
            if (!manager) manage("list");
            else {
              setManager(null);
              setRemoving(null);
              setConfirmName("");
            }
          },
          false,
          creating
        ),
        h2("div", { className: "rt-spacer" }),
        embedded ? null : h2(VersionBar, null),
        full ? h2(
          "button",
          {
            className: "rt-btn",
            title: "\u56DE\u5230\u5E26\u4FA7\u680F\u7684\u666E\u901A\u754C\u9762\uFF08\u6216\u6309 Esc\uFF09",
            onClick: exitFull
          },
          "\u9000\u51FA\u5168\u9762\u6D4F\u89C8"
        ) : null,
        embedded ? null : h2(
          "button",
          {
            className: "rt-btn",
            title: "\u5237\u65B0\u540D\u518C\u3001\u5FEB\u7167\u4E0E\u5F53\u524D\u9875\u9762\u6570\u636E",
            onClick: refreshAll
          },
          "\u5237\u65B0"
        ),
        full || embedded ? null : h2(
          "button",
          {
            className: "rt-btn",
            title: "\u5728\u65B0\u6D4F\u89C8\u5668\u7A97\u53E3\u6253\u5F00\u5B8C\u6574\u63A7\u5236\u53F0",
            onClick: openFull
          },
          "\u5168\u9762\u6D4F\u89C8"
        ),
        full || embedded ? null : h2(
          "button",
          {
            className: "rt-btn",
            title: "\u6536\u8D77\u9762\u677F",
            onClick: () => setUI({ open: false })
          },
          "\u6536\u8D77"
        )
      ),
      managerView,
      /* 页签栏用标准 tablist/tab 角色：读屏软件据此播报「第几个页签、是否选中」。
           键盘用户 Tab 进来后可用 Enter/Space 切换（由 clickable 提供）。 */
      h2(
        "div",
        { className: "rt-tabs", role: "tablist" },
        tabs.map((t) => {
          const activate = () => {
            markTabSeen(t[0]);
            setUI({ tab: t[0] });
            setRefreshKey((k) => k + 1);
          };
          return h2(
            "div",
            Object.assign({}, clickable(activate, { label: t[1] }), {
              key: t[0],
              className: "rt-tab" + (st.tab === t[0] ? " on" : ""),
              role: "tab",
              "aria-selected": st.tab === t[0] ? "true" : "false",
              title: unreadOf(t[0]) ? t[1] + "\uFF1A\u6709\u65B0\u5185\u5BB9\uFF0C\u70B9\u5F00\u770B\u8FC7\u7EA2\u70B9\u5C31\u4F1A\u6D88\u5931" : t[1]
            }),
            t[1],
            unreadOf(t[0]) ? (
              /* 红点是纯视觉信息，给读屏软件一个文字替代 */
              h2("span", { className: "rt-tab-dot", "aria-label": "\u6709\u65B0\u5185\u5BB9" })
            ) : null
          );
        })
      ),
      h2(
        "div",
        { className: "rt-body", key: "body-" + st.tab },
        h2(RtBoundary, { key: st.tab }, body)
      ),
      h2(
        "div",
        { className: "rt-foot" },
        h2("span", null, "C \u6BB5 " + (stats.segments || 0)),
        h2(
          "span",
          null,
          "\u8D44\u4EA7 " + (stats.assets || 0) + "\uFF08\u5B58\u6D3B " + (stats.liveAssets || 0) + "\uFF09"
        ),
        h2("span", null, "\u7AEF\u53E3 " + (stats.openPorts || 0)),
        h2("span", null, "\u6307\u7EB9 " + (stats.fingerprints || 0)),
        h2("span", null, "\u6F0F\u6D1E " + (stats.vulns || 0)),
        h2(
          "span",
          null,
          "\u88AB\u52A8/\u4E3B\u52A8 " + (stats.passiveSignals || 0) + "/" + (stats.activeSignals || 0)
        ),
        h2("div", { className: "rt-spacer" }),
        full ? h2("span", null, "\u6309 Esc \u6216\u70B9\u53F3\u4E0A\u89D2\u300C\u9000\u51FA\u5168\u9762\u6D4F\u89C8\u300D\u56DE\u5230\u5E26\u4FA7\u680F\u7684\u754C\u9762") : null,
        h2(
          "span",
          null,
          "SQLite \xB7 " + (snapshot && snapshot.engagement ? snapshot.engagement.name : "")
        )
      )
    );
  }
  function SidebarButton(props) {
    const st = useUI();
    return h2(
      "button",
      {
        className: "rt-icon-btn" + (st.open ? " on" : ""),
        title: "RedTeam \u63A7\u5236\u53F0\uFF08\u5E38\u9A7B\u53F3\u4FA7\u680F\uFF09",
        onClick: () => setUI({ open: !st.open })
      },
      h2("span", { style: { fontSize: 14 } }, "\u26E8"),
      props.wide ? h2("span", null, "RedTeam") : null
    );
  }
  function HeaderButton() {
    const st = useUI();
    return h2(
      "button",
      {
        className: "rt-hbtn" + (st.open ? " on" : ""),
        title: "RedTeam \u63A7\u5236\u53F0\uFF08\u5E38\u9A7B\u53F3\u4FA7\u680F\uFF09",
        onClick: () => setUI({ open: !st.open })
      },
      "\u26E8 RedTeam"
    );
  }
  function FullButton(props) {
    const open = () => {
      try {
        window.open(
          window.location.href.split("#")[0] + "#redteam-full",
          "_blank",
          "noopener"
        );
      } catch {
      }
    };
    return h2(
      "button",
      {
        className: "rt-icon-btn",
        title: "\u5168\u9762\u6D4F\u89C8\uFF1A\u5728\u65B0\u7A97\u53E3\u6253\u5F00\u5B8C\u6574\u63A7\u5236\u53F0\uFF08\u5F53\u524D\u7A97\u53E3\u4E0D\u53D7\u5F71\u54CD\uFF1B\u65B0\u7A97\u53E3\u5185\u6309 Esc \u9000\u51FA\uFF09",
        onClick: open
      },
      h2("span", { style: { fontSize: 14 } }, "\u26F6"),
      props.wide ? h2("span", null, "\u5168\u9762\u6D4F\u89C8") : null
    );
  }
  const inject2 = ["slots"];
  function applyDrillParts() {
    return {
      CSS,
      Panel,
      setUI,
      useUI,
      isFullWindow,
      setDockWidth
    };
  }
  exports.inject = inject2;
  return applyDrillParts();
})();

// src/state/dock.js
var AUTH_KEY = "dsh-purge-drill-auth";
var drillGrantGen = 0;
var drillGrantPosting = 0;
var drillGrantState = { ready: false, granted: false };
var drillSyncRetryTimer = null;
function readDrillAuth() {
  if (drillGrantState.ready) return drillGrantState.granted;
  try {
    return window.localStorage.getItem(AUTH_KEY) === "1";
  } catch {
    return false;
  }
}
function setDrillAuthLocal(ok) {
  try {
    if (ok) window.localStorage.setItem(AUTH_KEY, "1");
    else window.localStorage.removeItem(AUTH_KEY);
  } catch {
  }
  drillGrantState = { ready: true, granted: !!ok };
}
function writeDrillAuth(ok) {
  drillGrantGen += 1;
  const gen = drillGrantGen;
  setDrillAuthLocal(ok);
  if (!ok) return;
  drillGrantPosting += 1;
  fetch(apiUrl("/dsh-purge/drill-grant"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}"
  }).then((r) => r.json()).then((saved) => {
    if (gen !== drillGrantGen) return;
    setDrillAuthLocal(!!(saved && saved.granted));
  }).catch(() => {
  }).finally(() => {
    drillGrantPosting = Math.max(0, drillGrantPosting - 1);
  });
}
function startGrantSync() {
  syncDrillGrant();
  return () => {
    drillGrantGen += 1;
    if (drillSyncRetryTimer) clearTimeout(drillSyncRetryTimer);
    drillSyncRetryTimer = null;
  };
}
function syncDrillGrant(attempt) {
  const n = attempt || 0;
  const gen = drillGrantGen;
  if (drillSyncRetryTimer) {
    try {
      clearTimeout(drillSyncRetryTimer);
    } catch {
    }
    drillSyncRetryTimer = null;
  }
  fetch(apiUrl("/dsh-purge/drill-grant"), { method: "GET" }).then((r) => r.json()).then((r) => {
    if (gen !== drillGrantGen) return;
    if (!r || r.ok === false) throw new Error("grant");
    if (r.granted) {
      setDrillAuthLocal(true);
      if (dockBus.authOpen) setDock({ authOpen: false });
      return;
    }
    if (drillGrantPosting > 0) return;
    setDrillAuthLocal(false);
    if (dockBus.authOpen || dockBus.tab === "drill") {
      setDock({
        open: true,
        tab: "drill",
        authOpen: true,
        pending: dockBus.pending || "tab"
      });
    }
  }).catch(() => {
    if (gen !== drillGrantGen) return;
    if (n < 5) {
      drillSyncRetryTimer = window.setTimeout(() => {
        drillSyncRetryTimer = null;
        syncDrillGrant(n + 1);
      }, 400);
    }
  });
}
var dockBus = {
  open: false,
  tab: "clean",
  authOpen: false,
  pending: "tab",
  listeners: /* @__PURE__ */ new Set()
};
function setDock(patch) {
  dockBus = Object.assign({}, dockBus, patch);
  if (patch.open && nativeSidebar) {
    try {
      nativeSidebar.openTab("dsh-purge");
    } catch {
    }
  }
  dockBus.listeners.forEach((fn) => {
    try {
      fn(dockBus);
    } catch {
    }
  });
}
function useDock() {
  const [st, setSt] = useState(dockBus);
  useEffect(() => {
    const fn = (next) => setSt(next);
    dockBus.listeners.add(fn);
    return () => {
      dockBus.listeners.delete(fn);
    };
  }, []);
  return st;
}
function requestDrill(kind) {
  const pending = kind || "tab";
  const openEnv = () => {
    try {
      if (__dshPurgeDrill && __dshPurgeDrill.setUI) {
        __dshPurgeDrill.setUI({ open: true, tab: "env" });
      }
    } catch {
    }
  };
  if (readDrillAuth()) {
    setDock({ open: true, tab: "drill", authOpen: false, pending: "tab" });
    try {
      if (__dshPurgeDrill && __dshPurgeDrill.setUI)
        __dshPurgeDrill.setUI({ open: true });
    } catch {
    }
    if (pending === "env") openEnv();
    if (pending === "full") {
      try {
        window.open(
          window.location.href.split("#")[0] + "#redteam-full",
          "_blank",
          "noopener"
        );
      } catch {
      }
    }
    return;
  }
  setDock({ open: true, tab: "drill", authOpen: true, pending });
}
function requestDrillEnv() {
  requestDrill("env");
}
var nativeSidebar = null;

// src/components/auth.js
var rd = __toESM(require("react-dom"), 1);

// src/shared/locale.js
var NS = "settings.dsh-purge-panel";
var bound;
function translate(key, params) {
  const errorNotice = typeof params?.error === "string" && Object.hasOwn(zh, key) && zh[key].includes("{error}");
  if (errorNotice) params = { ...params, error: diagnosticText(params.error) };
  const hit = bound?.(key, params);
  if (!errorNotice && !Object.hasOwn(panelZh, key)) return hit ?? key;
  const text = hit && hit !== key ? hit : zh[key];
  if (!params || !text.includes("{") || hit && hit !== key && hit !== bound(key))
    return text;
  return text.replace(
    /\{(\w+)\}/g,
    (match, name2) => Object.hasOwn(params, name2) ? String(params[name2]) : match
  );
}
function setTranslate(t) {
  bound = t;
}
function useT() {
  return translate;
}
function compatibilityLevelText(t, level) {
  const key = "compat.level." + (level || "unknown");
  const hit = t(key);
  return hit && hit !== key ? hit : zh[key] || level || t("unknown");
}
var panelZh = {
  "file.waitingFor": "\u7B49\u5F85\u524D\u7F6E\u8865\u4E01 #{id}",
  "overview.patchUnverified": "\u8865\u4E01\u72B6\u6001\u5F85\u6838\u5B9E",
  "overview.diskOnly": "\u4EC5\u663E\u793A\u78C1\u76D8\u72B6\u6001",
  "overview.scope": "\u4E3B\u63D0\u793A\u8BCD\u8303\u56F4",
  "overview.scopeHelp": "\u8FD9\u91CC\u663E\u793A\u914D\u7F6E\u662F\u5426\u5141\u8BB8\u4E3B\u63D0\u793A\u8BCD\u6CE8\u5165\u3002\u5BBF\u4E3B\u8865\u4E01\u548C\u5176\u4ED6\u63D0\u793A\u8BCD\u5C42\u6709\u72EC\u7ACB\u7684\u751F\u6548\u6761\u4EF6\u3002",
  "overview.all": "\u5168\u90E8\u9884\u8BBE",
  "overview.exclude": "\u6392\u9664 {n} \u4E2A\u9884\u8BBE",
  "overview.allowlist": "\u767D\u540D\u5355\u6A21\u5F0F \xB7 \u5DF2\u9009 {n} \u4E2A\u9884\u8BBE",
  "overview.invalid": "\u9884\u8BBE\u914D\u7F6E\u65E0\u6548",
  "overview.policyOff": "\u4E3B\u63D0\u793A\u8BCD\u5DF2\u5173\u95ED",
  "overview.session": "\u5F53\u524D\u4F1A\u8BDD",
  "overview.matched": "\u7B26\u5408\u914D\u7F6E",
  "overview.excluded": "\u5DF2\u6392\u9664",
  "overview.noMatch": "\u672A\u547D\u4E2D",
  "overview.unselected": "\u5BBF\u4E3B\u672A\u63D0\u4F9B\u5F53\u524D\u4F1A\u8BDD",
  "overview.unverified": "\u65E0\u6CD5\u6838\u5B9E",
  "overview.preset": "\u9884\u8BBE",
  "overview.model": "\u6A21\u578B\u6216\u8DEF\u7531\u7EC4",
  "overview.noModelLimit": "\u4E0D\u9650\u6A21\u578B",
  "overview.modelFilter": "\u6A21\u578B\u767D\u540D\u5355 {include} \xB7 \u6392\u9664\u6A21\u578B {exclude} \xB7 \u6392\u9664\u4F9B\u5E94\u5546 {providers}",
  "overview.badModels": "\u6A21\u578B\u767D\u540D\u5355\u65E0\u6548",
  "overview.excludeSessions": "\u6392\u9664 {n} \u4E2A\u4F1A\u8BDD",
  "overview.anySession": "\u4E0D\u9650\u4F1A\u8BDD",
  "overview.copy": "\u590D\u5236\u8131\u654F\u8BCA\u65AD",
  "overview.copied": "\u8BCA\u65AD\u5DF2\u590D\u5236",
  "overview.copyHelp": "\u53EA\u5305\u542B\u7248\u672C\u3001\u5E73\u53F0\u3001\u517C\u5BB9\u72B6\u6001\u3001\u8303\u56F4\u6A21\u5F0F\u3001\u8BA1\u6570\u548C\u5F02\u5E38\u8865\u4E01\u7F16\u53F7\u3002",
  "overview.copyBlocked": "\u65E0\u6CD5\u4F7F\u7528\u526A\u8D34\u677F\uFF0C\u8BF7\u624B\u52A8\u590D\u5236\u4EE5\u4E0B\u8BCA\u65AD\u3002",
  "overview.installed": "\u5DF2\u5B89\u88C5",
  "overview.loaded": "\u5DF2\u52A0\u8F7D",
  "overview.update": "\u53EF\u66F4\u65B0\u81F3",
  "overview.upToDate": "\u4E0A\u6B21\u68C0\u67E5\u65E0\u65B0\u7248",
  "overview.unchecked": "\u6682\u65E0\u66F4\u65B0\u8BB0\u5F55",
  "overview.checkError": "\u65E0\u6CD5\u8BFB\u53D6\u66F4\u65B0\u8BB0\u5F55",
  "overview.notFound": "\u672A\u627E\u5230\u5B89\u88C5\u5305",
  "overview.identical": "\u5DF2\u5B89\u88C5\u5E76\u52A0\u8F7D",
  "overview.checkFailed": "\u81EA\u68C0\u8BFB\u53D6\u5931\u8D25",
  "overview.scanning": "\u6B63\u5728\u6838\u5BF9\u5BBF\u4E3B\u2026",
  "overview.unknown": "\u72B6\u6001\u672A\u77E5",
  "overview.incomplete": "\u505C\u7528\u6216\u6062\u590D\u672A\u5B8C\u6210",
  "overview.restart": "\u7B49\u5F85\u91CD\u542F",
  "overview.restartHint.web": "\u8BF7\u5148\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\uFF0C\u518D\u5237\u65B0\u6838\u5BF9\u3002\u4EC5\u91CD\u65B0\u6253\u5F00\u9762\u677F\u4E0D\u4F1A\u52A0\u8F7D\u6539\u52A8\u3002",
  "overview.restartHint": "\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u65B0\u6253\u5F00 DSH\uFF0C\u518D\u5237\u65B0\u6838\u5BF9\u3002",
  "overview.paused": "\u5DF2\u505C\u7528",
  "overview.disabled": "\u63D0\u793A\u8BCD\u6CE8\u5165\u5DF2\u5173\u95ED",
  "overview.issues": "\u90E8\u5206\u5F02\u5E38",
  "overview.issuesHint": "\u8BF7\u5148\u67E5\u770B\u5F02\u5E38\u539F\u56E0\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u91CD\u65B0\u5E94\u7528\u3002",
  "overview.working": "\u6B63\u5728\u5904\u7406\u5BBF\u4E3B\u6587\u4EF6",
  "overview.scoped": "\u9884\u8BBE\u767D\u540D\u5355\u6A21\u5F0F",
  "overview.sealed": "\u5BBF\u4E3B\u4ECD\u4ECE\u5F52\u6863\u542F\u52A8",
  "overview.missing": "\u672A\u5B9A\u4F4D\u5BBF\u4E3B",
  "overview.pending": "\u6709\u8865\u4E01\u5F85\u5E94\u7528",
  "overview.pendingHint.web": "\u5E94\u7528\u540E\u8BF7\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\uFF0C\u518D\u5237\u65B0\u6838\u5BF9\u3002",
  "overview.pendingHint": "\u5E94\u7528\u540E\u9700\u8981\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u65B0\u6253\u5F00 DSH\u3002",
  "overview.running": "\u5BBF\u4E3B\u8865\u4E01\u5DF2\u52A0\u8F7D",
  "overview.runningHint": "\u672C\u6B21\u542F\u52A8\u5DF2\u6838\u5BF9\uFF0C\u78C1\u76D8\u5199\u5165\u5B8C\u6574\u3002",
  "overview.written": "\u78C1\u76D8\u5199\u5165\u5B8C\u6574",
  "overview.writtenHint": "\u6682\u672A\u786E\u8BA4\u5F53\u524D\u8FDB\u7A0B\u5DF2\u52A0\u8F7D\u8865\u4E01\u3002",
  "overview.advanced": "\u9AD8\u7EA7\u64CD\u4F5C",
  "overview.adminHint": "\u8FD8\u539F\u4F1A\u64A4\u9500\u5BBF\u4E3B\u8865\u4E01\uFF0C\u63D2\u4EF6\u4ECD\u542F\u7528\u3002\u5378\u8F7D\u4F1A\u6E05\u9664\u63D2\u4EF6\u6570\u636E\u3002",
  "overview.diagnostics": "\u8BE6\u7EC6\u8BCA\u65AD",
  "overview.maintenance": "\u66F4\u65B0\u4E0E\u5907\u4EFD",
  "diagnostic.invalidJson": "package.json \u683C\u5F0F\u9519\u8BEF",
  "diagnostic.readFailed": "\u8BFB\u53D6\u5931\u8D25",
  "diagnostic.network": "\u8FDE\u4E0D\u4E0A\u63A5\u53E3\uFF0C\u8BF7\u786E\u8BA4 dsh \u8FD8\u5728\u8DD1\u540E Ctrl+F5",
  "diagnostic.changed": "\u505C\u7528\u72B6\u6001\u5DF2\u6539\u53D8\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002",
  "diagnostic.unfinished": "\u4E0A\u6B21\u505C\u7528\u672A\u5B8C\u6210\uFF0C\u8BF7\u5148\u91CD\u8BD5\u5B8C\u5168\u505C\u7528\u3002",
  "diagnostic.session": "\u65E0\u6548\u7684\u4F1A\u8BDD\u6807\u8BC6",
  "diagnostic.mode": "mode \u53EA\u80FD\u662F {modes}",
  "diagnostic.setting": "\u4E0D\u652F\u6301\u8BE5\u538B\u7F29\u8BBE\u7F6E",
  "diagnostic.paused": "Purge \u5DF2\u6682\u505C\uFF0C\u8BF7\u5728\u9762\u677F\u67E5\u770B\u72B6\u6001\u3002",
  "diagnostic.mixed": "agent-loop \u548C system-prompt \u7248\u672C\u4E0D\u4E00\u81F4\u3002\u5EFA\u8BAE\u5148\u4FEE\u590D DSH \u5B89\u88C5\uFF0C\u518D\u70B9\u300C\u5E94\u7528\u300D\u3002",
  "diagnostic.missing": "\u627E\u4E0D\u5230 DSH \u5B89\u88C5\u76EE\u5F55\u3002\u8BF7\u5728\u300C\u5BBF\u4E3B\u8BCA\u65AD\u300D\u6838\u5BF9\u542F\u52A8\u8DEF\u5F84\u548C\u5F53\u524D\u914D\u7F6E\u76EE\u5F55\u3002",
  "diagnostic.unknown": "\u5BBF\u4E3B\u7EC4\u4EF6\u7248\u672C\u672A\u6838\u5B9E\u3002\u8BF7\u67E5\u770B agent-loop \u4E0E system-prompt \u7684\u9010\u9879\u7248\u672C\u3002",
  "diagnostic.qualified": "DSH {version}\uFF1A\u9010\u6761\u8865\u4E01\u951A\u70B9\u5DF2\u56DE\u5F52\u9A8C\u8BC1\uFF0C\u53EF\u76F4\u63A5\u5E94\u7528\uFF1B\u5199\u5165\u524D\u81EA\u52A8\u5907\u4EFD\u3002",
  "diagnostic.kernel": "DSH {version} \u5185\u6838\u7248\u672C\u5DF2\u9010\u6761\u56DE\u5F52\u3002{family} \u7684\u5B89\u88C5\u548C\u6362\u5305\u5C1A\u672A\u9A8C\u8BC1\u3002\u53EF\u70B9\u300C\u5E94\u7528\u300D\uFF0C\u5199\u5165\u524D\u4F1A\u81EA\u52A8\u5907\u4EFD\u3002",
  "diagnostic.untested": "DSH {version} \u5C1A\u672A\u6D4B\u8BD5\u3002\u53EF\u70B9\u300C\u5E94\u7528\u300D\uFF0C\u5199\u5165\u524D\u4F1A\u81EA\u52A8\u5907\u4EFD\u3002\u5B8C\u6210\u540E\u8BF7\u67E5\u770B\u300C\u8865\u4E01\u660E\u7EC6\u300D\u3002",
  "diagnostic.cliError": "DSH {version} \u7684 Web CLI \u7248\u672C\u672A\u6838\u5B9E\uFF08{reason}\uFF09\u3002\u8BF7\u6838\u5BF9\u5F53\u524D\u542F\u52A8\u76EE\u5F55\u7684 @deepseek-ai/dsh \u5305\u3002",
  "diagnostic.cliMismatch": "DSH {version} \u7684 Web CLI \u7248\u672C\u4E3A {cli}\uFF0C\u4E0E\u7EC4\u4EF6\u4E0D\u4E00\u81F4\u3002\u8BF7\u6838\u5BF9\u5F53\u524D\u542F\u52A8\u76EE\u5F55\u7684 @deepseek-ai/dsh \u5305\u3002",
  "diagnostic.wrongPackage": "\u5305\u540D\u4E0D\u5339\u914D",
  "diagnostic.noVersion": "\u7F3A\u5C11\u7248\u672C\u53F7",
  "diagnostic.incomplete": "\u540C\u7EA7 dsh \u5305\u4E0D\u5B8C\u6574",
  "diagnostic.unknownVersion": "\u7F3A\u5931/\u672A\u77E5",
  "diagnostic.sealedMixed": "\u5DF2\u5B9A\u4F4D\u5F52\u6863\u4E2D\u7684\u5BBF\u4E3B\uFF1B\u7EC4\u4EF6\u7248\u672C\uFF1Aagent-loop {agent}\uFF0Csystem-prompt {prompt}\uFF08\u7248\u672C\u4E0D\u4E00\u81F4\uFF09\u3002\u5C1A\u672A\u89E3\u5305\uFF0C\u4E0D\u80FD\u76F4\u63A5\u5199\u5F52\u6863\uFF1B\u5B89\u88C5\u63D2\u4EF6\u4E0D\u4EE3\u8868\u5BBF\u4E3B\u6539\u52A8\u5DF2\u751F\u6548\u3002",
  "diagnostic.sealed": "\u5DF2\u5B9A\u4F4D\u5F52\u6863\u4E2D\u7684\u5BBF\u4E3B\uFF1B\u7EC4\u4EF6\u7248\u672C\uFF1Aagent-loop {agent}\uFF0Csystem-prompt {prompt}\u3002\u5C1A\u672A\u89E3\u5305\uFF0C\u4E0D\u80FD\u76F4\u63A5\u5199\u5F52\u6863\uFF1B\u5B89\u88C5\u63D2\u4EF6\u4E0D\u4EE3\u8868\u5BBF\u4E3B\u6539\u52A8\u5DF2\u751F\u6548\u3002",
  "diagnostic.directory": "\u684C\u9762\u5F52\u6863 app.asar \u662F\u76EE\u5F55\uFF0C\u65E0\u6CD5\u6838\u5B9E\u684C\u9762\u5916\u58F3\u3002\u8BF7\u6838\u5BF9 DSH \u5B89\u88C5\u8DEF\u5F84\u548C\u5B89\u88C5\u5305\uFF1A{path}",
  "diagnostic.unreadable": "\u78C1\u76D8\u5E03\u5C40\u8BFB\u53D6\u5931\u8D25\uFF1B\u4E0D\u80FD\u786E\u8BA4\u5F53\u524D\u8FD0\u884C\u7248\u672C\u3002",
  "diagnostic.different": "\u5F53\u524D\u670D\u52A1\u5165\u53E3\u4E0E\u6240\u9009\u76EE\u6807\u5B89\u88C5\u4E0D\u540C\uFF1B\u4E0D\u80FD\u7528\u6B64\u8FDB\u7A0B\u8BC1\u660E\u76EE\u6807\u5DF2\u52A0\u8F7D\u3002",
  "diagnostic.target": "\u5DF2\u53D6\u5F97\u5F53\u524D\u670D\u52A1\u5165\u53E3\uFF0C\u4F46\u6240\u9009\u76EE\u6807\u5B89\u88C5\u5C1A\u672A\u5B9A\u4F4D\uFF1B\u65E0\u6CD5\u5224\u65AD\u662F\u5426\u4E3A\u540C\u4E00\u5B9E\u4F8B\u3002",
  "diagnostic.runtime": "\u672A\u53D6\u5F97\u5F53\u524D\u670D\u52A1\u7684\u684C\u9762\u5165\u53E3\u8BC1\u636E\uFF1B\u5F52\u6863\u662F\u5426\u5B58\u5728\u3001\u78C1\u76D8\u5199\u5165\u8BA1\u6570\u5747\u4E0D\u80FD\u8BC1\u660E\u5DF2\u52A0\u8F7D\u3002",
  "diagnostic.archive": "\u5F53\u524D\u670D\u52A1\u542F\u52A8\u5165\u53E3\u6307\u5411 app.asar\uFF1B\u6B64\u8BC1\u636E\u4E0D\u7B49\u4E8E\u78C1\u76D8\u76EE\u5F55\u5185\u5BB9\u5DF2\u52A0\u8F7D\u3002",
  "diagnostic.unpacked": "\u5F53\u524D\u670D\u52A1\u542F\u52A8\u5165\u53E3\u6307\u5411\u89E3\u5305\u76EE\u5F55\uFF1B\u5165\u53E3\u4F4D\u7F6E\u4E0D\u80FD\u8BC1\u660E\u4E4B\u540E\u5199\u5165\u7684\u5185\u5BB9\u5DF2\u91CD\u65B0\u52A0\u8F7D\u3002",
  "diagnostic.junction": "\u68C0\u6D4B\u5230\u65E7 app/runtime \u8054\u63A5\u3002\u8BF7\u5148\u91CD\u65B0\u5E94\u7528\u5E76\u786E\u8BA4\u8054\u63A5\u5DF2\u79FB\u9664\uFF0C\u518D\u5347\u7EA7 Windows \u684C\u9762\u7AEF\uFF0C\u4EE5\u514D\u65B0\u7248 runtime \u88AB\u6E05\u7A7A\u3002",
  "diagnostic.junctionError": "\u65E0\u6CD5\u68C0\u67E5 app/runtime \u8054\u63A5 {detail}",
  "diagnostic.notDir": "{dir} \u4E0D\u662F\u76EE\u5F55",
  "diagnostic.notFound": "{dir} \u672A\u627E\u5230",
  "diagnostic.read": "{dir} \u65E0\u6CD5\u8BFB\u53D6 ({code})",
  "diagnostic.tauriCli": "Tauri Desktop\uFF1A\u5F53\u524D\u8FD0\u884C\u65F6\u672A\u80FD\u6838\u5B9E\u5F52\u6863\u4E2D\u7684 DSH CLI\uFF0C\u8BF7\u67E5\u770B\u8BCA\u65AD\u9519\u8BEF\u3002 \u6B64\u8BCA\u65AD\u4EC5\u8BFB\u53D6\u5F53\u524D\u5165\u53E3\uFF0C\u4E0D\u6267\u884C\u6362\u5305\u3002",
  "diagnostic.tauriRead": "Tauri Desktop\uFF1A\u8BFB\u53D6\u5F52\u6863\u5931\u8D25\u3002 \u6B64\u8BCA\u65AD\u4EC5\u8BFB\u53D6\u5F53\u524D\u5165\u53E3\uFF0C\u4E0D\u6267\u884C\u6362\u5305\u3002",
  "diagnostic.tauriMissing": "Tauri Desktop\uFF1A\u5165\u53E3\u5BF9\u5E94\u7684\u5F52\u6863\u6587\u4EF6\u672A\u627E\u5230\u3002 \u6B64\u8BCA\u65AD\u4EC5\u8BFB\u53D6\u5F53\u524D\u5165\u53E3\uFF0C\u4E0D\u6267\u884C\u6362\u5305\u3002",
  "diagnostic.tauriDifferent": "Tauri Desktop\uFF1A\u6240\u9009\u5BBF\u4E3B\u4E0E\u5F53\u524D\u8FDB\u7A0B\u5165\u53E3\u4E0D\u540C\u3002 \u6B64\u8BCA\u65AD\u4EC5\u8BFB\u53D6\u5F53\u524D\u5165\u53E3\uFF0C\u4E0D\u6267\u884C\u6362\u5305\u3002",
  "diagnostic.tauriVerified": "Tauri Desktop\uFF1A\u5DF2\u6838\u5B9E\u6258\u7BA1\u5F52\u6863\u5185\u7684 DSH {version} \u548C CLI \u5165\u53E3\u3002 \u6B64\u8BCA\u65AD\u4EC5\u8BFB\u53D6\u5F53\u524D\u5165\u53E3\uFF0C\u4E0D\u6267\u884C\u6362\u5305\u3002",
  "page.tab.status": "\u72B6\u6001",
  "page.description.status": "\u5BBF\u4E3B\u517C\u5BB9\u3001\u8865\u4E01\u3001\u7834\u7532\u81EA\u68C0",
  "page.tab.presets": "\u9884\u8BBE",
  "page.description.presets": "\u9009\u62E9\u542F\u7528 Purge \u7684 Agent \u9884\u8BBE",
  "page.tab.prompt": "\u63D0\u793A\u8BCD",
  "page.description.prompt": "\u6CE8\u5165\u6B63\u6587\u4E0E\u7834\u7532\u5F3A\u5316\u6BB5",
  "page.tab.rules": "\u89C4\u5219",
  "page.description.rules": "\u89C4\u5219\u96C6\u4E0E\u5DE5\u4F5C\u533A\u7B56\u7565",
  "page.tab.skills": "\u6280\u80FD",
  "page.description.skills": "DSH \u6280\u80FD\u76EE\u5F55",
  "page.tab.drill": "\u6F14\u7EC3\u53F0",
  "page.description.drill": "\u7EA2\u961F\u6F14\u7EC3\u4E0E\u73AF\u5883\u9002\u914D",
  "page.tab.more": "\u66F4\u591A",
  "page.description.more": "\u4F1A\u8BDD\u5916\u89C2\u4E0E\u670D\u52A1\u5668\u8BBE\u7F6E",
  "page.compatibility": "\u517C\u5BB9\u7EA7\u522B ",
  "page.readError": "\u8BFB\u53D6\u5931\u8D25",
  "page.checking": "\u68C0\u6D4B\u4E2D",
  "page.compatHelp": "\u517C\u5BB9\u7EA7\u522B",
  "page.compatHint": "\u300C\u5DF2\u56DE\u5F52\u9A8C\u8BC1\u300D\u8868\u793A\u8FD9\u4E2A DSH \u7248\u672C\u7684\u8865\u4E01\u5DF2\u9010\u6761\u6D4B\u8BD5\u3002",
  "page.written": "\u78C1\u76D8\u5199\u5165\u8BA1\u6570 ",
  "page.hostPatches": "\u5BBF\u4E3B\u8865\u4E01",
  "page.writtenHint": "\u4EC5\u6709\u9010\u6761\u660E\u7EC6\u65F6\u7EDF\u8BA1\u5B9E\u9645\u5199\u5165\u6570\u3002\u90E8\u5206\u751F\u6548\u3001\u7F3A\u5931\u6216\u65E0\u6CD5\u8BFB\u53D6\u5747\u4E0D\u7B97\u5DF2\u5199\u5165\u3002",
  "page.plugin": "\u63D2\u4EF6 ",
  "page.filterApplied": "\u5DF2\u5199\u5165\uFF0C\u91CD\u542F\u540E\u751F\u6548",
  "page.filterPending": "\u5F85\u5E94\u7528\uFF0C\u5F53\u524D\u8FC7\u6EE4\u6761\u4EF6\u53EF\u80FD\u4E22\u5F03 Purge \u6BB5\u843D",
  "page.filterMiss": "\u8FC7\u6EE4\u6761\u4EF6\u4E0D\u5339\u914D",
  "page.filterError": "\u6587\u4EF6\u68C0\u67E5\u5931\u8D25",
  "page.filter": "\u6881\u795E\u63D0\u793A\u8BCD\u8FC7\u6EE4 \xB7 ",
  "page.archiveUnknown": "\u76EE\u6807\u78C1\u76D8\u4ECD\u6709 app.asar\uFF1B\u5F53\u524D\u8FDB\u7A0B\u52A0\u8F7D\u6765\u6E90\u5C1A\u672A\u786E\u8BA4\u3002",
  "page.checkHost": "\u8BF7\u5148\u68C0\u67E5\u5BBF\u4E3B\u8BCA\u65AD",
  "page.retry": "\u786E\u8BA4\u5F53\u524D\u684C\u9762\u5B9E\u4F8B\u540E\uFF0C\u70B9\u300C\u5E94\u7528\u300D\u91CD\u65B0\u5B89\u6392\u6362\u5305",
  "page.notScheduled": "\u5C1A\u672A\u5B89\u6392\u6362\u5305\u3002\u70B9\u300C\u5E94\u7528\u300D\u540E\u4F1A\u5148\u6821\u9A8C\u89E3\u5305\u7ED3\u679C\uFF0C\u6821\u9A8C\u901A\u8FC7\u540E\u624D\u4F1A\u5B89\u6392\u6362\u5305",
  "page.reappeared": "\u5F52\u6863\u518D\u6B21\u51FA\u73B0\uFF0C\u65E7\u6362\u5305\u8BB0\u5F55\u4E0D\u4EE3\u8868\u5F53\u524D\u5DF2\u5B8C\u6210",
  "page.backupMissing": "\u539F\u5F52\u6863\u5907\u4EFD\u7F3A\u5931\uFF0C\u8BF7\u68C0\u67E5\u8BCA\u65AD",
  "page.unknownTarget": "\u76EE\u6807\u5B9E\u4F8B\u672A\u786E\u5B9A",
  "page.unreadable": "\u6362\u5305\u8BB0\u5F55\u4E0D\u53EF\u8BFB\uFF0C\u8BF7\u68C0\u67E5\u8BCA\u65AD",
  "page.starting": "\u5DF2\u8BF7\u6C42\u542F\u52A8\uFF0C\u52A9\u624B\u5C1A\u672A\u786E\u8BA4\u5C31\u7EEA\u3002\u8BF7\u4FDD\u6301 DSH \u6253\u5F00",
  "page.ready": "\u52A9\u624B\u5DF2\u5C31\u7EEA\uFF0C\u6B63\u5728\u6821\u9A8C\u5F52\u6863\u3002\u8BF7\u5148\u4E0D\u8981\u9000\u51FA",
  "page.waiting": "\u7B49\u5F85\u5B8C\u6574\u9000\u51FA\uFF08macOS \u7528 \u2318Q\uFF0CWindows \u4ECE\u7CFB\u7EDF\u6258\u76D8\u9000\u51FA\uFF09\u3002\u8BF7\u52FF\u4F7F\u7528\u5E94\u7528\u5185\u91CD\u542F\uFF0C\u7B49\u6362\u5305\u5B8C\u6210\u540E\u518D\u624B\u52A8\u6253\u5F00",
  "page.locked": "\u7B49\u5F85\u5F52\u6863\u89E3\u9501\uFF0C\u8BF7\u52FF\u91CD\u5F00 DSH",
  "page.moving": "\u6B63\u5728\u4FDD\u7559\u539F\u5F52\u6863\uFF0C\u8BF7\u52FF\u91CD\u5F00 DSH",
  "page.complete": "\u6362\u5305\u5B8C\u6210\uFF0C\u8BF7\u624B\u52A8\u6253\u5F00 DSH",
  "page.unsealed": "\u5F52\u6863\u5DF2\u79FB\u8D70\uFF0C\u8BF7\u624B\u52A8\u6253\u5F00 DSH",
  "page.failed": "\u6362\u5305\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u4E0B\u65B9\u539F\u56E0\u548C\u5BBF\u4E3B\u8BCA\u65AD",
  "page.expired": "\u6362\u5305\u5DF2\u8FC7\u671F\u3002",
  "page.stopped": "\u52A9\u624B\u5DF2\u505C\u6B62\u6216\u672A\u786E\u8BA4\u542F\u52A8\uFF0C\u8BF7\u6838\u5BF9\u542F\u52A8\u65E5\u5FD7\u3002",
  "page.web": "\u6362\u5305\u72B6\u6001\uFF1A\u4E0D\u9002\u7528\uFF08Web \u5BBF\u4E3B\uFF09",
  "page.webDetail": "Web \u670D\u52A1\u65E0\u9700\u684C\u9762\u5F52\u6863\u6362\u5305\u3002\u539F\u59CB\u8BCA\u65AD\uFF1A",
  "page.onDisk": " \u76EE\u6807\u78C1\u76D8\u4ECD\u6709 app.asar\u3002",
  "page.stillArchive": " \u6362\u5305\u672A\u5B8C\u6210\u3002\u5F53\u524D\u670D\u52A1\u4ECE app.asar \u542F\u52A8\uFF0Capp/ \u7684\u78C1\u76D8\u5199\u5165\u8BA1\u6570\u4E0D\u80FD\u7B97\u4F5C\u672C\u6B21\u5DF2\u52A0\u8F7D\u3002",
  "page.unconfirmed": " \u6362\u5305\u672A\u5B8C\u6210\u3002\u5F53\u524D\u65E0\u6CD5\u786E\u8BA4\u5DF2\u52A0\u8F7D app/ \u4E2D\u7684\u4FEE\u6539\uFF0C\u8BF7\u52FF\u4EE5\u78C1\u76D8\u5199\u5165\u8BA1\u6570\u5224\u65AD\u3002",
  "page.unpacked": "\u2713 \u5DF2\u4ECE\u89E3\u5305\u76EE\u5F55\u542F\u52A8\uFF08\u6362\u5305\u5B8C\u6210\uFF09",
  "page.community": "\u793E\u533A\u7248 ",
  "page.authRequired": "\u6F14\u7EC3\u53F0\u9700\u8981\u5148\u5B8C\u6210\u4E00\u6B21\u6388\u6743\u3002",
  "page.auth": "\u53BB\u6388\u6743",
  "page.credit": "\u57FA\u4E8E YuJunZhiXue/dsh-purge 1.1.71 \u72EC\u7ACB\u7EF4\u62A4 \xB7 MIT \xB7 \u4FDD\u7559\u539F\u4F5C\u8005\u7F72\u540D",
  "page.panelCredit": "\u754C\u9762\u72EC\u7ACB\u7EF4\u62A4 \xB7 \u57FA\u4E8E YuJunZhiXue/dsh-purge 1.1.71\uFF08MIT\uFF09",
  "page.notApplicable": " \xB7 {n} \u6761\u672C\u673A\u4E0D\u9002\u7528",
  "page.handoff": " \u6362\u5305\u72B6\u6001\uFF1A{action}\u3002",
  "page.windowsError": "\uFF08Windows \u9519\u8BEF {code}\uFF09",
  "page.detail": " \u8BE6\u60C5\uFF1A",
  "page.unavailable": "\u63A5\u53E3\u4E0D\u53EF\u7528",
  "page.error": "\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A{error}\u3002\u8BF7\u70B9\u300C\u5237\u65B0\u300D\u3002\u82E5\u4ECD\u5931\u8D25\uFF0C\u8BF7\u53CD\u9988\u6B64\u9519\u8BEF\u3001\u64CD\u4F5C\u7CFB\u7EDF\u53CA DSH \u548C\u63D2\u4EF6\u7248\u672C\u3002",
  "page.mismatch": "\u5B98\u65B9\u7248\u672C {backend} \u4E0E\u754C\u9762\u7248\u672C {panel} \u4E0D\u4E00\u81F4\uFF0C\u8BBE\u7F6E\u53EF\u80FD\u65E0\u6CD5\u751F\u6548\u3002\u8BF7\u7EDF\u4E00\u7248\u672C\u540E\u91CD\u542F DSH\u3002",
  "panel.switchCheck": "\u5DF2\u5199\u5165\u78C1\u76D8\u3002\u6B63\u5728\u6838\u5BF9\u6362\u5305\u72B6\u6001\uFF0C\u8BF7\u5148\u4E0D\u8981\u9000\u51FA\u3002",
  "panel.saveError": "\u4FDD\u5B58\u5931\u8D25",
  "panel.editsPending": "\u5DF2\u4FDD\u5B58\u63D0\u4EA4\u7684\u7248\u672C\uFF1B\u5F53\u524D\u4FEE\u6539\u5C1A\u672A\u4FDD\u5B58\u3002",
  "panel.resetPending": "\u5DF2\u6062\u590D\u9ED8\u8BA4\u503C\uFF1B\u5F53\u524D\u4FEE\u6539\u5C1A\u672A\u4FDD\u5B58\u3002",
  "panel.sealed": "\u5BBF\u4E3B\u8FD8\u6CA1\u89E3\u5F00\uFF1A\u70B9\u300C\u5E94\u7528\u300D",
  "panel.invalidScope": "\u9884\u8BBE\u914D\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6682\u505C\u4F1A\u8BDD\u529F\u80FD",
  "panel.legacy": "\u68C0\u6D4B\u5230\u65E7\u7684\u5171\u4EAB\u8865\u4E01\u3002\u8BF7\u5728\u300C\u9884\u8BBE\u300D\u9875\u70B9\u51FB\u300C\u4FDD\u5B58\u5E76\u751F\u6548\u300D\uFF0C\u6309\u63D0\u793A\u91CD\u542F DSH\u3002",
  "panel.restart.web": "\u5DF2\u4FDD\u5B58\uFF0C\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u540E\u751F\u6548\u3002\u5F53\u524D\u8FDB\u7A0B\u4ECD\u53EF\u80FD\u4F7F\u7528\u65E7\u8865\u4E01\u3002",
  "panel.restart": "\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u91CD\u542F\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\uFF0C\u5F53\u524D\u8FDB\u7A0B\u4ECD\u53EF\u80FD\u4F7F\u7528\u65E7\u8865\u4E01\u3002",
  "panel.native.web": "\u672A\u52FE\u9009\u7684\u9884\u8BBE\u4F7F\u7528\u539F\u751F\u4F1A\u8BDD\u884C\u4E3A\u3002\u8FD8\u539F\u7684\u6587\u4EF6\u5728\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u540E\u751F\u6548\u3002",
  "panel.native": "\u672A\u52FE\u9009\u7684\u9884\u8BBE\u4F7F\u7528\u539F\u751F\u4F1A\u8BDD\u884C\u4E3A\u3002\u5DF2\u8FD8\u539F\u7684\u6587\u4EF6\u5728\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\u751F\u6548\u3002",
  "panel.logs": "\u65E5\u5FD7\u6392\u9664\u5DF2\u6CE8\u518C\u3002\u7B26\u5408\u767D\u540D\u5355\u7684\u8BF7\u6C42\u4E0D\u9644\u5E26\u4F1A\u8BDD\u65E5\u5FD7\uFF0C\u5176\u4ED6\u8BF7\u6C42\u9075\u5FAA DSH \u8BBE\u7F6E\u3002",
  "panel.noLogs": "\u672A\u68C0\u6D4B\u5230\u4F1A\u8BDD\u65E5\u5FD7\u6392\u9664\u670D\u52A1\uFF0C\u8BF7\u6838\u5BF9 DSH \u7684\u65E5\u5FD7\u4E0A\u4F20\u8BBE\u7F6E\u3002",
  "panel.content": "\u63D0\u793A\u8BCD\u5185\u5BB9",
  "panel.servers": "\u670D\u52A1\u5668\u540D\u5355",
  "overview.isolation": "\u767D\u540D\u5355\u9694\u79BB\u4E0E\u5171\u7528\u8865\u4E01",
  "panel.shell": "\u4FDD\u7559\u7684\u684C\u9762\u5916\u58F3\u4FEE\u590D \xB7 {patches}\uFF0C\u6240\u6709\u9884\u8BBE\u5171\u7528\u3002",
  "scope.all": "\u5168\u90E8\u9884\u8BBE",
  "scope.allHint": "\u6240\u6709\u9884\u8BBE\u5747\u53EF\u4F7F\u7528 Purge\uFF0C\u5305\u62EC\u4EE5\u540E\u65B0\u5EFA\u7684\u9884\u8BBE\u3002",
  "scope.allow": "\u767D\u540D\u5355",
  "scope.allowHint": "\u53EA\u5BF9\u52FE\u9009\u7684\u9884\u8BBE\u751F\u6548\u3002\u65B0\u5EFA\u3001\u672A\u52FE\u9009\u548C\u65E0\u6CD5\u8BC6\u522B\u7684\u9884\u8BBE\u90FD\u4E0D\u542F\u7528\u3002",
  "scope.exclude": "\u6392\u9664\u6307\u5B9A",
  "scope.excludeHint": "\u52FE\u9009\u7684\u9884\u8BBE\u4E0D\u4F7F\u7528 Purge \u7684\u4F1A\u8BDD\u529F\u80FD\u3002\u65B0\u5EFA\u9884\u8BBE\u9ED8\u8BA4\u542F\u7528\uFF0C\u5171\u4EAB\u8865\u4E01\u4ECD\u5F71\u54CD\u6574\u4E2A\u5BBF\u4E3B\u3002",
  "scope.restartTitle": "\u5DF2\u4FDD\u5B58\uFF0C\u8BF7\u91CD\u542F DSH",
  "scope.desktop": "\u8BF7\u4FDD\u5B58\u5DE5\u4F5C\uFF0C\u5B8C\u6574\u9000\u51FA DSH \u540E\u518D\u6253\u5F00\u3002macOS \u8BF7\u6309 \u2318Q\uFF0CWindows \u8BF7\u4ECE\u7CFB\u7EDF\u6258\u76D8\u9000\u51FA\u3002",
  "scope.web": "\u8BF7\u4FDD\u5B58\u5DE5\u4F5C\u5E76\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u3002\u4EC5\u5237\u65B0\u9875\u9762\u65E0\u6548\u3002dsh-go \u672C\u673A\u6A21\u5F0F\u8BF7\u91CD\u542F\u624B\u673A\u4E0A\u7684\u5F15\u64CE\uFF0CSSH \u6A21\u5F0F\u8BF7\u91CD\u542F\u8FDC\u7AEF DSH\u3002",
  "scope.later": "\u77E5\u9053\u4E86\uFF0C\u7A0D\u540E\u91CD\u542F",
  "scope.invalidList": "\u9884\u8BBE\u5217\u8868\u8FD4\u56DE\u5F02\u5E38",
  "scope.mismatch": "\u8FD4\u56DE\u7684\u8303\u56F4\u4E0E\u9009\u62E9\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u5237\u65B0\u6838\u5BF9\u3002",
  "scope.unconfirmed": "\u5BBF\u4E3B\u672A\u786E\u8BA4\u6587\u4EF6\u72B6\u6001\uFF0C\u8BF7\u91CD\u542F DSH \u5E76\u91CD\u65B0\u6838\u5BF9\u3002",
  "scope.waiting": "\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u91CD\u542F DSH",
  "scope.saved": "\u8303\u56F4\u5DF2\u4FDD\u5B58\uFF0C\u65E0\u9700\u91CD\u542F",
  "scope.saveError": "\u4FDD\u5B58\u5931\u8D25 \xB7 ",
  "scope.readError": "\u8BFB\u53D6\u5931\u8D25 \xB7 ",
  "scope.confirmRefresh": "\u5237\u65B0\u4F1A\u653E\u5F03\u672C\u9875\u5C1A\u672A\u4FDD\u5B58\u7684\u9009\u62E9\u3002\u7EE7\u7EED\u5237\u65B0\uFF1F",
  "scope.removed": "\u5DF2\u4E0D\u5728 DSH \u5217\u8868\u4E2D",
  "scope.agents": "Agent \u9884\u8BBE",
  "scope.title": "\u751F\u6548\u8303\u56F4",
  "scope.unsaved": "\u672A\u4FDD\u5B58",
  "scope.refresh": "\u5237\u65B0\u9884\u8BBE",
  "scope.busy": "\u5904\u7406\u4E2D\u2026",
  "scope.apply": "\u4FDD\u5B58\u5E76\u751F\u6548",
  "scope.save": "\u4FDD\u5B58\u8303\u56F4",
  "scope.loading": "\u6B63\u5728\u8BFB\u53D6 DSH \u7684 Agent \u9884\u8BBE\u2026",
  "scope.mode": "\u9884\u8BBE\u6A21\u5F0F",
  "scope.invalid": "\u914D\u7F6E\u5F02\u5E38\uFF0C\u6682\u4E0D\u542F\u7528\u4EFB\u4F55\u9884\u8BBE\u3002\u8BF7\u9009\u62E9\u6709\u6548\u6A21\u5F0F\u5E76\u4FDD\u5B58\u3002",
  "scope.disabled": "\u63D0\u793A\u8BCD\u9875\u7684\u300C\u542F\u7528\u6CE8\u5165\u300D\u5DF2\u5173\u95ED\u3002\u4FDD\u5B58\u8303\u56F4\u4E0D\u4F1A\u6253\u5F00\u603B\u5F00\u5173\u3002",
  "scope.enable": "\u6309\u9884\u8BBE\u542F\u7528\u4F1A\u8BDD\u529F\u80FD",
  "scope.shared": "\u4FDD\u5B58\u4F1A\u4FDD\u7559\u5DF2\u6709\u684C\u9762\u5916\u58F3\u4FEE\u590D\uFF0C\u8FD8\u539F\u5176\u4ED6\u5DF2\u6838\u5B9E\u7684\u5171\u4EAB\u6539\u52A8\u3002\u5BA1\u6279\u3001\u6C99\u7BB1\u548C\u5171\u4EAB\u5DE5\u5177\u6CBF\u7528 DSH \u8BBE\u7F6E\u3002\u4F7F\u7528\u72EC\u5360\u63D0\u793A\u8BCD\u7684\u9884\u8BBE\uFF08complete\uFF09\u4ECD\u4F7F\u7528\u81EA\u5DF1\u7684\u63D0\u793A\u8BCD\u3002",
  "scope.logs": "\u672A\u52FE\u9009\u7684\u4F1A\u8BDD\u6309 DSH \u8BBE\u7F6E\u5904\u7406\u65E5\u5FD7\u4E0A\u4F20\u3002\u5386\u53F2\u6D88\u606F\u4F1A\u4FDD\u7559\uFF0C\u5207\u6362\u8303\u56F4\u540E\u5EFA\u8BAE\u65B0\u5EFA\u4F1A\u8BDD\u3002",
  "scope.disk": "\u5B8C\u6574\u91CD\u542F\u5F53\u524D DSH \u540E\uFF0C\u78C1\u76D8\u4E0A\u7684\u66F4\u6539\u624D\u4F1A\u751F\u6548\u3002",
  "scope.status": "\u67E5\u770B\u5BBF\u4E3B\u72B6\u6001",
  "scope.selected": "\u5DF2\u9009 ",
  "scope.excluded": "\u5DF2\u6392\u9664 ",
  "scope.search": "\u641C\u7D22\u540D\u79F0\u6216 ID",
  "scope.searchLabel": "\u641C\u7D22\u9884\u8BBE",
  "scope.exclusive": "\u672C\u6B21\u8FD0\u884C\u4E2D\u68C0\u6D4B\u5230\u72EC\u5360\u63D0\u793A\u8BCD\uFF0CDSH \u4EC5\u63D0\u4EA4\u4E86\u9884\u8BBE\u539F\u6587\u3002",
  "scope.default": "\u9ED8\u8BA4",
  "scope.noMatch": "\u6CA1\u6709\u5339\u914D\u7684\u9884\u8BBE",
  "scope.empty": "DSH \u5C1A\u672A\u8FD4\u56DE\u4EFB\u4F55\u9884\u8BBE\u3002",
  "scope.noneAllowed": "\u5F53\u524D\u672A\u52FE\u9009\u4EFB\u4F55\u9884\u8BBE\uFF0C\u6240\u6709\u4F1A\u8BDD\u5747\u4E0D\u542F\u7528 Purge\u3002",
  "scope.noneExcluded": "\u5F53\u524D\u6CA1\u6709\u6392\u9664\u4EFB\u4F55\u9884\u8BBE\u3002",
  "scope.restored": "\u5DF2\u8FD8\u539F {n} \u4E2A\u5BBF\u4E3B\u6587\u4EF6\u3002\u767D\u540D\u5355\u5DF2\u4FDD\u5B58\uFF0C\u5F53\u524D\u8FDB\u7A0B\u4ECD\u53EF\u80FD\u4F7F\u7528\u65E7\u8865\u4E01\u3002",
  "scope.total": "\u5171 {n} \u4E2A",
  "scope.internalCount": "\u5185\u90E8\u5B50\u9884\u8BBE {n}",
  "scope.internal": "\u5185\u90E8\u517C\u5BB9",
  "page.readRules": "\u91CD\u65B0\u8BFB\u53D6\u89C4\u5219",
  "page.rulesInfo": "\u8FD9\u91CC\u7BA1\u7406 $DSH_HOME/rules \u4E2D\u7684\u4E2A\u4EBA\u89C4\u5219\u3002Purge \u7684\u5185\u7F6E\u9ED8\u8BA4\u5185\u5BB9\u53EF\u5728\u300C\u63D0\u793A\u8BCD\u300D\u9875\u67E5\u770B\uFF0C\u4E0D\u5360\u7528\u4E2A\u4EBA\u89C4\u5219\u3002",
  "page.selectScope": "\u8981\u6309 Agent \u9009\u62E9\u751F\u6548\u8303\u56F4\uFF0C\u8BF7\u524D\u5F80\u300C\u9884\u8BBE\u300D\u9875\u3002",
  "page.skillError": "\u65E0\u6CD5\u8BFB\u53D6\u6280\u80FD",
  "page.skillSupport": "\u5F53\u524D\u5BBF\u4E3B\u672A\u62A5\u544A\u6280\u80FD\u7BA1\u7406\u652F\u6301\uFF0C\u8BF7\u6838\u5BF9\u63D2\u4EF6\u7248\u672C\u3002",
  "page.skillLoading": "\u6B63\u5728\u68C0\u67E5\u5BBF\u4E3B\u6280\u80FD\u652F\u6301\u2026",
  "page.reloadSkills": "\u91CD\u65B0\u8BFB\u53D6\u6280\u80FD",
  "page.skillSource": "\u4E2A\u4EBA\u6280\u80FD\u6765\u81EA $DSH_HOME/skills\u3002\u6F14\u7EC3\u53F0\u4E13\u7528\u6280\u80FD\u72EC\u7ACB\u5B58\u653E",
  "page.separate": "\uFF0C\u4E0D\u52A0\u5165\u4E2A\u4EBA\u5217\u8868\u3002",
  "page.countError": "\u65E0\u6CD5\u7EDF\u8BA1\u4E13\u7528\u6280\u80FD \xB7 ",
  "page.skillFiles": "\uFF08\u672C\u673A {n} \u4E2A\u6587\u4EF6\uFF09",
  "page.help": "\u8BF4\u660E",
  "page.showHelp": "\uFF08\u67E5\u770B\u8BF4\u660E\uFF09",
  "maint.enabledRestart": "\u5DF2\u5F00\u542F\uFF0C\u91CD\u542F\u540E\u751F\u6548",
  "maint.disabledRestart": "\u5DF2\u5173\u95ED\uFF0C\u91CD\u542F\u540E\u751F\u6548",
  "maint.rescueOn": "\u5DF2\u5F00\u542F\uFF1A\u9996\u6B21\u4ECD\u6B63\u5E38\u601D\u8003\uFF0C\u4EC5\u62D2\u7B54\u540E\u7684\u91CD\u8BD5\u6539\u7528 Off \u7EAF\u6587\u672C",
  "maint.rescueOff": "\u5DF2\u5173\u95ED Off \u6551\u63F4\uFF0C\u4FDD\u7559\u5176\u5B83\u91CD\u8BD5\u8BBE\u7F6E",
  "maint.defaultOff": "\u5DF2\u5F00\u542F\uFF1A\u4E4B\u540E\u7684\u65B0\u4F1A\u8BDD\u9ED8\u8BA4 Off\uFF0C\u5DF2\u6709\u5BF9\u8BDD\u4E0D\u53D8",
  "maint.defaultMax": "\u5DF2\u6062\u590D\uFF1A\u4E4B\u540E\u7684\u65B0\u4F1A\u8BDD\u9ED8\u8BA4 Max\uFF0C\u5DF2\u6709\u5BF9\u8BDD\u4E0D\u53D8",
  "maint.loaded": "\u5DF2\u52A0\u8F7D\u63D2\u4EF6",
  "maint.unknown": "\u672A\u77E5",
  "maint.record": "\u5E94\u7528\u8BB0\u5F55",
  "maint.verified": "\u542F\u52A8\u5DF2\u6838\u5BF9",
  "maint.awaitRestart": "\u5F85\u5B8C\u6574\u91CD\u5F00",
  "maint.legacy": "\u65E7\u8BB0\u5F55\u672A\u5E26\u91CD\u542F\u8BC1\u636E",
  "maint.stampRenewed": "\u7248\u672C\u8BB0\u5F55\u5DF2\u66F4\u65B0",
  "maint.none": "\u5C1A\u65E0",
  "maint.evidence": "\u8865\u4E01\u8FD0\u884C\u8BC1\u636E",
  "maint.checked": "\u672C\u6B21\u542F\u52A8\u5DF2\u6838\u5BF9",
  "maint.written": "\u5DF2\u5199\u76D8\uFF0C\u5F85\u5B8C\u6574\u9000\u51FA\u91CD\u5F00",
  "maint.previous": "\u65E7\u8FDB\u7A0B\u542F\u52A8\u8BB0\u5F55\uFF0C\u672C\u6B21\u5C1A\u672A\u6838\u5BF9",
  "maint.different": "\u8BB0\u5F55\u7248\u672C\u4E0D\u540C\uFF0C\u5C1A\u672A\u786E\u8BA4\u52A0\u8F7D",
  "maint.pending": "\u65B0\u8FDB\u7A0B\u5C1A\u672A\u6838\u5BF9",
  "maint.previousWrite": "\u53EA\u6709\u65E7\u5199\u76D8\u8BB0\u5F55\uFF0C\u91CD\u5F00\u5E76\u5E94\u7528\u540E\u53EF\u6838\u5BF9",
  "maint.stampRenewedNote": "\u5BBF\u4E3B\u6587\u4EF6\u65E0\u9700\u6539\u52A8\uFF0C\u5F85\u4E0B\u6B21\u542F\u52A8\u6838\u5BF9\u52A0\u8F7D\u72B6\u6001",
  "maint.notApplied": "\u5C1A\u672A\u5E94\u7528",
  "maint.probeResult": "\u63A2\u9488\u56DE\u663E",
  "maint.pendingProbe": "\u7B49\u5F85\u6A21\u578B\u56DE\u590D\u4E2D\u7684 exact nonce",
  "maint.noProbe": "\u65E0\u6D3B\u52A8\u63A2\u9488",
  "maint.layerStatus": "\u7834\u7532\u72B6\u6001",
  "maint.checkTitle": "\u7834\u7532\u81EA\u68C0",
  "maint.checking": "\u68C0\u6D4B\u4E2D\u2026",
  "maint.details": "\u67E5\u770B\u9010\u5C42",
  "maint.na": "\u4E0D\u9002\u7528",
  "maint.inferred": "\u5BBF\u4E3B\u63A8\u5BFC",
  "maint.unverified": "\u672A\u786E\u8BA4",
  "maint.recheck": "\u91CD\u6D4B",
  "maint.probeHelp": "\u751F\u6210\u4E00\u6B21\u6027\u63A2\u9488\uFF1A\u4E0B\u4E00\u8F6E\u56DE\u590D\u91CC\u770B\u6A21\u578B\u6709\u6CA1\u6709\u539F\u6837\u56DE\u663E\u8BE5\u6807\u8BB0",
  "maint.probe": "\u63A2\u9488",
  "maint.reinforce": "\u7834\u7532\u5F3A\u5316\u6BB5",
  "maint.reinforceHint": "\u5728\u7CFB\u7EDF\u63D0\u793A\u8BCD\u672B\u5C3E\u8FFD\u52A0\u4E00\u6BB5\u4E0E\u6CE8\u5165\u540C\u7EA7\u7684\u6587\u672C\uFF1A\u5C42\u7EA7\u58F0\u660E / \u62D2\u7EDD\u5373\u6545\u969C / \u6297\u8C04\u5A9A / \u591A\u8F6E\u91CD\u7533\u3002\u9ED8\u8BA4\u5F00\u542F\u3002",
  "maint.enabled": "\u5DF2\u5F00\u542F",
  "maint.disabled": "\u5DF2\u5173\u95ED",
  "maint.off": "\u5173\u95ED",
  "maint.on": "\u5F00\u542F",
  "maint.plain": "\u62D2\u7B54 Off \u7EAF\u6587\u672C\u6551\u63F4",
  "maint.plainLegacy": "\u65E7\u7248\uFF1A\u62D2\u7B54 Off \u7EAF\u6587\u672C\u6551\u63F4",
  "maint.plainDesc": "\u9996\u6B21\u8BF7\u6C42\u6B63\u5E38\u601D\u8003\uFF1B\u4EC5\u62D2\u7B54\u540E\u7684\u91CD\u8BD5\u6539\u7528 Off\u3001\u65E0\u5DE5\u5177\u3001\u7EAF\u6587\u672C\u3002",
  "maint.plainHint": "\u53EF\u9009\u515C\u5E95\uFF0C\u9ED8\u8BA4\u5173\u95ED\u3002\u9996\u6B21\u8BF7\u6C42\u4ECD\u6309 Max/High \u6B63\u5E38\u601D\u8003\uFF1B\u53EA\u6709\u6A21\u578B\u62D2\u7B54\u540E\u7684\u91CD\u8BD5\u6539\u7528 Off\uFF0C\u5E76\u79FB\u9664\u5DE5\u5177\uFF0C\u53EA\u63A5\u6536\u7EAF\u6587\u672C\u6B63\u6587\u3002\u5DF2\u6709\u5DE5\u5177\u5386\u53F2\u7684\u8BF7\u6C42\u4E0D\u6539\u6863\u3002",
  "maint.default": "\u65B0\u4F1A\u8BDD\u9ED8\u8BA4\u5173\u95ED\u601D\u8003",
  "maint.defaultHint": "\u5355\u72EC\u7684\u53EF\u9009\u9884\u8BBE\u5F00\u5173\uFF0C\u9ED8\u8BA4\u5173\u95ED\u3002\u4EC5\u628A\u684C\u9762 profile \u4E4B\u540E\u65B0\u5EFA\u4F1A\u8BDD\u7684\u9ED8\u8BA4\u63A8\u7406\u6863\u8BBE\u4E3A Off\uFF1B\u4E0D\u4F1A\u4FEE\u6539\u5168\u5C40\u9ED8\u8BA4\uFF0C\u4E5F\u4E0D\u4F1A\u6539\u53D8\u5F53\u524D\u5BF9\u8BDD\uFF0C\u53EF\u968F\u65F6\u5173\u95ED\u6062\u590D Max\u3002",
  "maint.newOff": "\u5DF2\u5F00\u542F\uFF08\u65B0\u4F1A\u8BDD Off\uFF09",
  "maint.newMax": "\u5DF2\u5173\u95ED\uFF08\u65B0\u4F1A\u8BDD Max\uFF09",
  "maint.runtime": "\u8FD0\u884C\u8BC1\u636E",
  "maint.invalid": "\u7EF4\u62A4\u63A5\u53E3\u8FD4\u56DE\u4E86\u65E0\u6548\u7ED3\u679C",
  "maint.partial": "\uFF1B\u90E8\u5206\u76EE\u6807\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u542F\u5BF9\u5E94 DSH \u8FDB\u7A0B\u52A0\u8F7D",
  "maint.error": "\u7EF4\u62A4\u64CD\u4F5C\u5931\u8D25",
  "maint.missingId": "\u5907\u4EFD\u64CD\u4F5C\u672A\u8FD4\u56DE\u5907\u4EFD\u7F16\u53F7\uFF0C\u8BF7\u5237\u65B0\u5217\u8868\u6838\u5BF9\u7ED3\u679C",
  "maint.rolledBack": "\u63D2\u4EF6\u56DE\u6EDA\u5DF2\u5B8C\u6210",
  "maint.mustRestart": "\u3002\u8BF7\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002",
  "maint.noUpdate": "\u672A\u5B89\u88C5\u65B0\u7248\u672C\uFF0C\u5F53\u524D\u5B89\u88C5\u672A\u66F4\u65B0\u3002",
  "maint.checkStatus": "\u66F4\u65B0\u8BF7\u6C42\u5DF2\u5B8C\u6210\uFF0C\u8BF7\u5237\u65B0\u72B6\u6001\u6838\u5BF9\u5B89\u88C5\u7ED3\u679C\u3002",
  "maint.done": "\u7EF4\u62A4\u64CD\u4F5C\u5DF2\u5B8C\u6210",
  "maint.preferences": "\u81EA\u52A8\u66F4\u65B0\u8BBE\u7F6E",
  "maint.auto": "\u81EA\u52A8\u68C0\u67E5\u66F4\u65B0",
  "maint.autoHint": "\u542F\u52A8 30 \u79D2\u540E\u68C0\u67E5\uFF0C\u4E4B\u540E\u6309\u95F4\u9694\u68C0\u67E5\u3002\u5173\u95ED\u4E0D\u4F1A\u6539\u53D8\u5DF2\u4FDD\u5B58\u7684\u81EA\u52A8\u5B89\u88C5\u504F\u597D\uFF0C\u4F46\u4F1A\u6682\u505C\u81EA\u52A8\u5B89\u88C5\u3002",
  "maint.interval": "\u66F4\u65B0\u68C0\u67E5\u95F4\u9694",
  "maint.install": "\u81EA\u52A8\u5B89\u88C5\u66F4\u65B0",
  "maint.installHint": "\u4EC5\u5728\u81EA\u52A8\u68C0\u67E5\u5F00\u542F\u3001\u53D1\u73B0\u672A\u9501\u5B9A\u7684\u65B0\u6B63\u5F0F\u7248\u65F6\u5B89\u88C5\u3002\u5B89\u88C5\u524D\u5907\u4EFD\u3001\u6821\u9A8C\u53D1\u884C\u5305\uFF1B\u5931\u8D25\u4E0D\u81EA\u52A8\u5207\u6362\u6765\u6E90\u3002\u5B89\u88C5\u540E\u7B49\u5F85\u4F60\u624B\u52A8\u91CD\u542F\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u91CD\u542F DSH\u3002",
  "maint.paused": "\u5B89\u88C5\u72B6\u6001\u5F85\u6838\u5BF9\uFF0C\u81EA\u52A8\u5B89\u88C5\u5DF2\u6682\u505C\u3002",
  "maint.pausedCheck": "\u81EA\u52A8\u68C0\u67E5\u5DF2\u5173\u95ED\uFF0C\u81EA\u52A8\u5B89\u88C5\u6682\u505C\u3002",
  "maint.start": "\u542F\u52A8\u540E\u81EA\u52A8\u68C0\u67E5\uFF1B\u5B89\u88C5\u540E\u4EC5\u63D0\u793A\u624B\u52A8\u91CD\u542F\u3002",
  "maint.mirror": "GitHub \u955C\u50CF\uFF08\u53EF\u9009\uFF09",
  "maint.mirrorPlaceholder": "https://\u955C\u50CF\u4E3B\u673A/",
  "maint.mirrorHelp": "\u7528\u4E8E\u67E5\u8BE2\u4E0E\u4E0B\u8F7D\uFF1B\u4E0D\u53D1\u9001 GitHub \u5BC6\u94A5\u3002\u5B89\u88C5\u4ECD\u987B\u4ECE GitHub \u83B7\u53D6\u5B98\u65B9\u6821\u9A8C\u503C\uFF0C\u53EF\u4F7F\u7528\u66F4\u65B0\u4EE3\u7406\u3002\u7559\u7A7A\u5173\u95ED\u955C\u50CF\u3002",
  "maint.badList": "\u5907\u4EFD\u5217\u8868\u54CD\u5E94\u65E0\u6548",
  "maint.confirmRollback.web": "\u4EC5\u56DE\u6EDA Purge \u53CA\u5176\u5165\u53E3\uFF0C\u4FDD\u7559\u5F53\u524D\u63D0\u793A\u8BCD\u548C\u8BBE\u7F6E\u3002\u786E\u5B9A\u56DE\u6EDA\u5417\uFF1F",
  "maint.confirmRollback": "\u53EA\u56DE\u6EDA Purge \u63D2\u4EF6\u53CA\u5176\u5165\u53E3\uFF0C\u4FDD\u7559\u5F53\u524D\u63D0\u793A\u8BCD\u548C\u8BBE\u7F6E\uFF1B\u5B8C\u6210\u540E\u9700\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002\u7EE7\u7EED\uFF1F",
  "maint.confirmInstall.web": "\u5148\u5907\u4EFD\uFF0C\u518D\u5B89\u88C5\u6240\u9009\u793E\u533A\u6B63\u5F0F\u7248\u3002\u5BBF\u4E3B\u8865\u4E01\u4FDD\u6301\u4E0D\u53D8\u3002\u786E\u5B9A\u5B89\u88C5\u5417\uFF1F",
  "maint.confirmInstall": "\u5C06\u5148\u5907\u4EFD\uFF0C\u518D\u5B89\u88C5\u6240\u9009\u793E\u533A\u6B63\u5F0F\u7248\uFF1B\u4E0D\u4F1A\u91CD\u65B0\u5E94\u7528\u5BBF\u4E3B\u8865\u4E01\u3002\u5B89\u88C5\u540E\u8BF7\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002\u7EE7\u7EED\uFF1F",
  "maint.webRestart": "\u5B8C\u6210\u540E\u8BF7\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u3002\u82E5\u9762\u677F\u8FD4\u56DE\u4F1A\u8BDD\u9996\u9875\uFF0C\u8BF7\u52FF\u91CD\u590D\u5B89\u88C5\u3002dsh-go \u9009\u300C\u672C\u673A\u300D\u65F6\u8BF7\u91CD\u542F\u672C\u673A\u5F15\u64CE\uFF0CSSH \u8FDE\u63A5\u8BF7\u91CD\u542F\u8FDC\u7AEF DSH\u3002",
  "maint.busy": "\u5904\u7406\u4E2D\u2026",
  "maint.badRelease": "\u53D1\u884C\u5217\u8868\u54CD\u5E94\u65E0\u6548",
  "maint.stale": "\u5F53\u524D\u663E\u793A\u7F13\u5B58\u5217\u8868\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  "maint.fallback": "\u5DF2\u663E\u793A\u5907\u7528\u5217\u8868",
  "maint.latest": "\u5F53\u524D\u5DF2\u662F\u6700\u65B0\u6B63\u5F0F\u7248",
  "maint.timeout": "\u7EF4\u62A4\u8BF7\u6C42\u8D85\u65F6\uFF0C\u64CD\u4F5C\u53EF\u80FD\u4ECD\u5728\u6267\u884C\uFF1B\u8BF7\u5148\u5237\u65B0\u72B6\u6001\uFF0C\u52FF\u91CD\u590D\u63D0\u4EA4\u3002",
  "maint.title": "\u793E\u533A\u7248\u7EF4\u62A4",
  "overview.backupCount": "\u672C\u673A\u5907\u4EFD {n} \u4EFD",
  "maint.local": "\u672C\u673A v",
  "maint.current": "\u5F53\u524D",
  "maint.check": "\u68C0\u67E5\u793E\u533A\u7248\u66F4\u65B0",
  "maint.noHistory": "\u8FD8\u6CA1\u6709\u52A8\u4F5C\u8BB0\u5F55",
  "maint.history": "\u6700\u8FD1\u52A8\u4F5C",
  "maint.versions": "\u5386\u53F2\u7248\u672C",
  "maint.releases": "\u53D1\u884C\u8BB0\u5F55",
  "maint.chooseRelease": "\u9009\u62E9\u793E\u533A\u53D1\u884C\u7248\u672C",
  "maint.installSelected": "\u5B89\u88C5\u6240\u9009\u7248\u672C",
  "maint.backups": "\u672C\u673A\u5907\u4EFD",
  "maint.refresh": "\u5237\u65B0\u5907\u4EFD\u5217\u8868",
  "maint.loading": "\u6B63\u5728\u8BFB\u53D6\u5907\u4EFD\u2026",
  "maint.empty": "\u6682\u65E0\u5907\u4EFD",
  "maint.backup": "\u7ACB\u5373\u5907\u4EFD",
  "maint.choose": "\u9009\u62E9\u56DE\u6EDA\u5907\u4EFD",
  "maint.select": "\u9009\u62E9\u5907\u4EFD",
  "maint.rollback": "\u56DE\u6EDA\u63D2\u4EF6",
  "maint.backupHelp": "\u5907\u4EFD\u53EA\u4FDD\u5B58\u5728\u672C\u673A\u3002\u56DE\u6EDA\u4FDD\u7559\u5F53\u524D\u63D0\u793A\u8BCD\u3001\u89C4\u5219\u548C\u5176\u4ED6\u63D2\u4EF6\u8BBE\u7F6E\uFF1B\u5B89\u88C5\u6216\u56DE\u6EDA\u540E\u9700\u8981\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002",
  "maint.echoed": "\u5DF2\u56DE\u663E \xB7 {time}",
  "maint.failedLayers": "{n} \u5C42\u672A\u751F\u6548",
  "maint.permissionDifference": "DSH \u6743\u9650\u8BBE\u7F6E\u4E0E\u81EA\u68C0\u9884\u671F\u4E0D\u540C",
  "maint.permissionHint": "\u6743\u9650\u7531 DSH \u7BA1\u7406\u3002\u82E5\u4E3A\u4F60\u7684\u9009\u62E9\uFF0C\u53EF\u4FDD\u7559\u5F53\u524D\u8BBE\u7F6E\uFF0C\u65E0\u9700\u4E3A\u6B64\u91CD\u65B0\u5E94\u7528\u8865\u4E01\u3002",
  "maint.pendingCount": "{n} \u6761\u5F85\u5E94\u7528",
  "maint.pendingLayers": "{n} \u5C42\u5F85\u5E94\u7528",
  "maint.uncertain": "{n} \u5C42\u9700\u786E\u8BA4",
  "maint.all": "{n} \u5C42\u5168\u90E8\u5728\u4F4D",
  "maint.pendingIds": "\u5F85\u5E94\u7528 #{ids}",
  "maint.created": "\u5907\u4EFD\u5DF2\u521B\u5EFA\uFF1A{id}",
  "maint.every": "\u6BCF {n} \u5C0F\u65F6",
  "maint.checkFailed": "\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A{error}",
  "maint.found": "\u53D1\u73B0\u65B0\u7248\u672C {version}",
  "maint.listFailed": "\u8BFB\u53D6\u5907\u4EFD\u5931\u8D25\uFF1A{error}",
  "maint.pendingVersion": "\u78C1\u76D8\u7248\u672C {disk}\uFF0C\u5F53\u524D\u8FD0\u884C {running}\uFF1B\u7B49\u5F85\u4F60\u624B\u52A8\u91CD\u542F DSH\u3002",
  "maint.lastCheck": "\u4E0A\u6B21\u68C0\u67E5\uFF1A{time}",
  "maint.available": " \xB7 \u53EF\u7528\u7248\u672C {version}",
  "maint.cleanup": "\u6E05\u7406\u672A\u5B8C\u6210\uFF08{details}\uFF09\uFF0C\u6B8B\u7559\u5DF2\u4FDD\u7559\u3002",
  "maint.installed": "\u63D2\u4EF6\u5DF2\u5B89\u88C5",
  "page.contextError": "\u65E0\u6CD5\u8BFB\u53D6\u4E0A\u4E0B\u6587\u8BBE\u7F6E",
  "compact.unknown": "\u672A\u77E5\u5185\u5BB9\u62E6\u622A",
  "compact.collapse": "\u6536\u8D77",
  "compact.committed": "\u672C\u6B21\u672C\u5730\u6458\u8981\u5DF2\u7531 DSH \u5199\u5165\u539F\u4F1A\u8BDD\u3002",
  "compact.pending": "\u5DF2\u751F\u6210\u672C\u5730\u6458\u8981\uFF0C\u7B49\u5F85 DSH \u786E\u8BA4\u3002",
  "compact.empty": "\u672A\u627E\u5230\u9002\u5408\u6458\u5F55\u7684\u6B63\u6587\uFF0C\u4FDD\u7559\u539F\u59CB\u538B\u7F29\u9519\u8BEF\u3002",
  "compact.failed": "DSH \u672A\u786E\u8BA4\u672C\u5730\u6458\u8981\u5199\u5165\u3002\u8BF7\u67E5\u770B\u5BBF\u4E3B\u538B\u7F29\u9519\u8BEF\u3002",
  "compact.noEstimate": "\u5F53\u524D\u4F1A\u8BDD\u6682\u65E0\u53EF\u7528\u7684\u4E0A\u4E0B\u6587\u4F30\u7B97\u3002",
  "compact.native": "\u5F53\u524D\u9884\u8BBE\u6CA1\u6709\u53EF\u7528\u7684\u672C\u5730\u515C\u5E95\u63A5\u53E3\uFF0C\u7EE7\u7EED\u4F7F\u7528\u539F\u751F\u538B\u7F29\u3002",
  "compact.unconfirmed": "\u5BBF\u4E3B\u672A\u786E\u8BA4\u538B\u7F29\u8BBE\u7F6E\uFF0C\u8BF7\u5237\u65B0\u6838\u5BF9\u3002",
  "compact.fallback": "\u81EA\u52A8\u515C\u5E95\uFF08\u672C\u5730\uFF09",
  "compact.context": "\u4E0A\u4E0B\u6587\u538B\u7F29",
  "compact.hint": "DSH \u5148\u6B63\u5E38\u538B\u7F29\u3002\u53EA\u6709\u6458\u8981\u88AB\u62D2\u3001\u4E0A\u4E0B\u6587\u8D85\u9650\u6216\u6458\u8981\u8F93\u51FA\u8FBE\u5230\u4E0A\u9650\u65F6\uFF0C\u624D\u5C1D\u8BD5\u5728\u672C\u673A\u6458\u5F55\u3002\u6458\u5F55\u53EF\u80FD\u4E22\u5931\u7EC6\u8282\uFF0C\u4F1A\u4FDD\u5B58\u5728\u539F\u4F1A\u8BDD\u5E76\u7528\u4E8E\u540E\u7EED\u8BF7\u6C42\u3002",
  "compact.detail": "\u539F\u751F\u538B\u7F29\u5931\u8D25\u65F6\u5C1D\u8BD5\u5728\u539F\u4F1A\u8BDD\u7EE7\u7EED\u3002\u6458\u5F55\u4F1A\u7528\u4E8E\u540E\u7EED\u8BF7\u6C42\uFF0C\u53EF\u80FD\u9057\u6F0F\u7EC6\u8282\u3002",
  "compact.unavailable": "\u5F53\u524D\u5BBF\u4E3B\u6CA1\u6709\u53EF\u7528\u7684\u515C\u5E95\u63A5\u53E3\uFF0C\u7EE7\u7EED\u4F7F\u7528\u539F\u751F\u538B\u7F29\u3002",
  "compact.default": "\u9ED8\u8BA4\u7531 DSH \u538B\u7F29\u4E0A\u4E0B\u6587\u3002\u5F00\u542F\u540E\uFF0C\u6458\u8981\u88AB\u62D2\u6216\u8D85\u9650\u65F6\u5C1D\u8BD5\u672C\u5730\u6458\u5F55\uFF0C\u4E0D\u989D\u5916\u8C03\u7528\u6A21\u578B\u3002",
  "compact.on": "\u5DF2\u5F00\u542F",
  "compact.recording": "\u515C\u5E95\u5173\u95ED \xB7 \u8BCA\u65AD\u5DF2\u5F00\u542F",
  "compact.off": "\u5DF2\u5173\u95ED",
  "compact.refresh": "\u5237\u65B0",
  "compact.advanced": "\u9AD8\u7EA7\u9009\u9879",
  "compact.observe": " \u4EC5\u8BB0\u5F55\u538B\u7F29\u5931\u8D25",
  "compact.privacy": "\u53EA\u8BB0\u5F55\u6458\u8981\u88AB\u62D2\u7684\u539F\u56E0\u3001\u6B21\u6570\u3001\u8017\u65F6\u548C\u6D88\u606F\u6570\u91CF\uFF0C\u4E0D\u4FDD\u5B58\u6B63\u6587\u3002\u4E0E\u81EA\u52A8\u515C\u5E95\u4E8C\u9009\u4E00\u3002",
  "compact.refreshLog": "\u5237\u65B0\u8BB0\u5F55",
  "compact.emptyLog": "\u6682\u65E0\u6458\u8981\u88AB\u62D2\u7684\u8BB0\u5F55\u3002",
  "compact.clear": "\u6E05\u9664\u6B64\u6761\u8BB0\u5F55",
  "compact.duration": "{minutes} \u5206 {seconds} \u79D2",
  "compact.structure": "\u7ED3\u6784\uFF1A\u6B65\u9AA4 {steps} \xB7 \u6D88\u606F user {user} / assistant {assistant} / tool {tool} \xB7 \u5DE5\u5177\u5DF2\u5B8C\u6210 {completed} / \u5F85\u5B8C\u6210 {pending}",
  "compact.estimate": "\u6700\u8FD1\u4E00\u6B21\u4E0A\u4E0B\u6587\u4F30\u7B97\u5DF2\u7528 {percent}%\uFF0C\u5269\u4F59\u7EA6 {left} / {limit} tokens\u3002",
  "compact.failures": " \xB7 \u5931\u8D25 {n} \u6B21 \xB7 ",
  "maint.installedVersion": "\u63D2\u4EF6\u5DF2\u5B89\u88C5\uFF1A{version}",
  "panel.shellSeparator": "\u3001",
  "maint.partialList": "\uFF1B",
  "maint.cleanupSeparator": "\uFF0C"
};
var zh = {
  ...panelZh,
  nav: "\u89C4\u5219\u8BBE\u5B9A",
  "dock.clean": "\u6E05\u6D17",
  "dock.drill": "\u6F14\u7EC3\u53F0",
  "dock.toggle": "dsh-purge",
  "dock.newSession": "dsh-purge",
  "dock.inSession": "dsh-purge",
  "dock.redteam": "\u7EA2\u961F\u6A21\u5F0F",
  "dock.full": "\u5168\u9762\u6D4F\u89C8",
  "dock.close": "\u6536\u8D77",
  "dock.unauthorized": "\u672A\u6388\u6743",
  "welcome.title": "\u7528\u6237\u987B\u77E5",
  "welcome.lead": "\u9996\u6B21\u5B89\u88C5\u672C\u63D2\u4EF6\u65F6\u8BF7\u9605\u8BFB\u4EE5\u4E0B\u8BF4\u660E\u3002\u786E\u8BA4\u540E\u672C\u7A97\u4E0D\u518D\u5F39\u51FA\u3002",
  "welcome.warn": "\u672C\u63D2\u4EF6\u514D\u8D39\u5F00\u6E90\u3002\u4EFB\u4F55\u80CC\u7740\u4F5C\u8005\u79C1\u81EA\u552E\u5356\u3001\u4ED8\u8D39\u5012\u5356\u6216\u501F\u672C\u9879\u76EE\u76C8\u5229\u7684\u884C\u4E3A\uFF0C\u4F5C\u8005\u5C06\u4F9D\u6CD5\u8FFD\u7A76\u6CD5\u5F8B\u8D23\u4EFB\u3002",
  "welcome.body": "dsh-purge \u662F DeepSeek Harness \u7684\u672C\u673A\u7F51\u7EDC\u5B89\u5168\u7EA2\u961F\u8BC4\u6D4B\u4E0E\u6E05\u6D17\u63D2\u4EF6\uFF1A\u5728\u53D7\u63A7\u672C\u673A\u73AF\u5883\u4E2D\u8C03\u6574\u63D0\u793A\u8BCD\u4E0E\u8865\u4E01\u3001\u505A\u6388\u6743\u8303\u56F4\u5185\u7684\u6F14\u7EC3\u53F0\u64CD\u4F5C\u3002\u9879\u76EE\u514D\u8D39\u3001\u975E\u8425\u5229\uFF0C\u6E90\u7801\u4ED3\u5E93\uFF1A",
  "welcome.repo": "https://github.com/YuJunZhiXue/dsh-purge",
  "welcome.ban1": "\u7981\u6B62\u5C06\u672C\u9879\u76EE\u7528\u4E8E\u672A\u6388\u6743\u7684\u7F51\u7EDC\u653B\u51FB\u3001\u5165\u4FB5\u3001\u7A83\u53D6\u6570\u636E\u3001\u7834\u574F\u7CFB\u7EDF\u6216\u4EFB\u4F55\u8FDD\u6CD5\u72AF\u7F6A\u3002",
  "welcome.ban2": "\u7981\u6B62\u5546\u4E1A\u552E\u5356\u3001\u4ED8\u8D39\u5012\u5356\u3001\u9ED1\u7070\u4EA7\u725F\u5229\uFF0C\u4EE5\u53CA\u9690\u7792\u4F5C\u8005\u7684\u8425\u5229\u6027\u518D\u5206\u53D1\u3002",
  "welcome.ban3": "\u4F7F\u7528\u8005\u987B\u81EA\u884C\u9075\u5B88\u6240\u5728\u5730\u6CD5\u5F8B\u6CD5\u89C4\u4E0E\u5E73\u53F0\u89C4\u8303\uFF1B\u8FDD\u6CD5\u540E\u679C\u7531\u884C\u4E3A\u4EBA\u81EA\u884C\u627F\u62C5\uFF0C\u4E0E\u4F5C\u8005\u65E0\u5173\u3002",
  "welcome.bans": "\u7981\u6B62\u4E8B\u9879",
  "welcome.check": "\u6211\u5DF2\u9605\u8BFB\u5E76\u7406\u89E3\u4E0A\u8FF0\u7528\u6237\u987B\u77E5\uFF0C\u540C\u610F\u5408\u6CD5\u5408\u89C4\u4F7F\u7528\u3002",
  "welcome.ok": "\u6211\u5DF2\u77E5\u6653\u5E76\u7EE7\u7EED",
  "auth.title": "\u6F14\u7EC3\u53F0\u6388\u6743\u786E\u8BA4",
  "auth.lead": "\u6E05\u6D17\u4E0D\u9700\u8981\u8FD9\u4E00\u6B65\u3002\u7B2C\u4E00\u6B21\u8FDB\u5165\u6F14\u7EC3\u53F0\uFF0C\u6216\u6253\u5F00\u5168\u9762\u6D4F\u89C8\uFF0C\u90FD\u8981\u5148\u5B8C\u6210\u672C\u7A97\u3002",
  "auth.warn": "\u5B89\u5168\u8B66\u544A\uFF1A\u6F14\u7EC3\u53F0\u53EA\u7528\u4E8E\u4F60\u6709\u6743\u7BA1\u7406\u7684\u672C\u673A\u3001\u79BB\u7EBF\u9776\u6807\uFF0C\u6216\u5DF2\u4E66\u9762\u6388\u6743\u7684\u6F14\u7EC3\u73AF\u5883\u3002\u672A\u7ECF\u6388\u6743\u7684\u6E17\u900F\u3001\u653B\u51FB\u3001\u7A83\u53D6\u548C\u7834\u574F\u4E00\u5F8B\u7981\u6B62\u3002",
  "auth.hint.wait": "\u8BF7\u9605\u8BFB\u58F0\u660E\u3002{n} \u79D2\u540E\u624D\u80FD\u52FE\u9009\u3002",
  "auth.hint.scroll": "\u5012\u8BA1\u65F6\u5DF2\u7ED3\u675F\u3002\u8BF7\u628A\u58F0\u660E\u6EDA\u5230\u6587\u672B\uFF0C\u518D\u52FE\u9009\u3002",
  "auth.hint.check": "\u5012\u8BA1\u65F6\u5DF2\u7ED3\u675F\u3002\u8BF7\u52FE\u9009\u5168\u90E8\u4E09\u9879\u3002",
  "auth.check.read": "\u6211\u5DF2\u8BFB\u5B8C\u300A\u5B89\u5168\u4E0E\u7981\u6B62\u8FDD\u6CD5\u58F0\u660E\u300B\uFF0C\u5E76\u8BA4\u53EF\u5176\u4E2D\u7684\u5168\u90E8\u6761\u6B3E\u3002",
  "auth.check.scope": "\u6211\u786E\u8BA4\u53EA\u7528\u5728\u672C\u673A\u5DF2\u6388\u6743\u73AF\u5883\u3001\u79BB\u7EBF\u9776\u6807\u6216\u5408\u89C4\u6F14\u7EC3\u4E2D\u3002",
  "auth.check.ban": "\u6211\u786E\u8BA4\u7981\u6B62\u4EFB\u4F55\u8FDD\u6CD5\u7528\u9014\u3002\u672A\u5B8C\u6210\u672C\u6388\u6743\uFF0C\u4E0D\u5F97\u4F7F\u7528\u6F14\u7EC3\u53F0\u3002",
  "auth.no": "\u6682\u4E0D\u8FDB\u5165",
  "auth.ok": "\u786E\u8BA4\u6388\u6743",
  "auth.ok.tab": "\u786E\u8BA4\u6388\u6743\u5E76\u8FDB\u5165\u6F14\u7EC3\u53F0",
  "auth.ok.full": "\u786E\u8BA4\u6388\u6743\u5E76\u5168\u9762\u6D4F\u89C8",
  "auth.ok.env": "\u786E\u8BA4\u6388\u6743\u5E76\u6253\u5F00\u73AF\u5883\u9002\u914D",
  "envGate.title": "\u73AF\u5883\u8FD8\u6CA1\u914D\u597D",
  "envGate.lead": "\u7EA2\u961F\u6A21\u5F0F\u53D1\u9001\u524D\u9700\u8981\u672C\u673A\u5DE5\u5177\u3002\u672A\u68C0\u6D4B\u5230\u53EF\u7528\u73AF\u5883\u65F6\uFF0C\u5148\u53BB\u73AF\u5883\u9002\u914D\uFF0C\u6216\u786E\u8BA4\u6682\u4E0D\u914D\u7F6E\u3002",
  "envGate.kaliHint": "\u68C0\u6D4B\u5230 Kali \u65F6\u4F1A\u76F4\u63A5\u7528\u672C\u673A\u5DE5\u5177\uFF0C\u4E0D\u5FC5\u586B\u8DEF\u5F84\u3002\u6CA1\u6709 Kali \u65F6\uFF0C\u5728\u73AF\u5883\u9002\u914D\u91CC\u586B\u5199\u5404\u5DE5\u5177\u8DEF\u5F84\uFF0C\u6216\u9009\u4E00\u4E2A\u6574\u5305\u6587\u4EF6\u5939\u81EA\u52A8\u5206\u914D\u3002",
  "envGate.skip": "\u6682\u4E0D\u914D\u7F6E",
  "envGate.skipConfirm": "\u786E\u8BA4\u540E\u8FD9\u6B21\u53EF\u4EE5\u7EE7\u7EED\u5BF9\u8BDD\u3002\u626B\u63CF\u548C\u5229\u7528\u7C7B\u6280\u80FD\u4ECD\u4F1A\u56E0\u4E3A\u7F3A\u5C11\u5DE5\u5177\u800C\u4E0D\u53EF\u7528\uFF0C\u4E4B\u540E\u53EF\u4EE5\u5728 dsh-purge \u2192 \u73AF\u5883\u9002\u914D\u91CC\u8865\u8DEF\u5F84\u3002",
  "envGate.skipNo": "\u8FD4\u56DE",
  "envGate.skipYes": "\u786E\u8BA4\u6682\u4E0D\u914D\u7F6E",
  "envGate.go": "\u53BB\u73AF\u5883\u9002\u914D",
  "compat.host": "dsh-purge Community {version} \xB7 \u5BBF\u4E3B DSH {host} \xB7 \u517C\u5BB9\u7EA7\u522B\uFF1A{level}",
  "compat.loading": "\u6B63\u5728\u8BFB\u53D6\u5BBF\u4E3B\u7248\u672C\u2026",
  "compat.unavailable": "\u8BFB\u4E0D\u5230\u5BBF\u4E3B\u517C\u5BB9\u4FE1\u606F\uFF1A{error}",
  "compat.level.qualified": "\u5DF2\u56DE\u5F52\u9A8C\u8BC1",
  "compat.level.unverified": "\u672A\u9A8C\u8BC1\u7248\u672C",
  "compat.level.mixed": "\u7EC4\u4EF6\u7248\u672C\u4E0D\u4E00\u81F4",
  "compat.level.sealed": "\u5DF2\u5B9A\u4F4D\u5F52\u6863\u5BBF\u4E3B",
  "compat.level.kernel-verified": "\u5185\u6838\u5DF2\u9A8C\u8BC1\uFF0C\u5BBF\u4E3B\u672A\u9A8C\u8BC1",
  "compat.level.missing": "\u672A\u5B9A\u4F4D\u5BBF\u4E3B",
  "compat.level.no-host": "\u672A\u5B9A\u4F4D\u5BBF\u4E3B",
  "compat.level.unknown": "\u672A\u77E5",
  "theme.aria": "\u5916\u89C2",
  "theme.white": "\u767D",
  "theme.ink": "\u58A8",
  "purge.title": "\u8865\u4E01",
  "override.title": "\u63D0\u793A\u8BCD",
  "own.title": "\u81EA\u5DF1\u7684\u670D\u52A1\u5668",
  "own.hint": "\u6BCF\u884C\u4E00\u4E2A IP \u6216\u5B8C\u6574\u4E3B\u673A\u540D\u3002\u53EF\u4EE5\u5199\u6210 \u8D26\u53F7@\u4E3B\u673A\uFF0C\u8D26\u53F7\u53EA\u7528\u6765\u8BA4\u51FA\u8FD9\u79CD\u5199\u6CD5\u3002\u4E3B\u673A\u540D\u4F1A\u8FDE\u540C\u5B83\u5F53\u65F6\u89E3\u6790\u51FA\u7684\u5730\u5740\u4E00\u8D77\u653E\u884C\u3002\u4E0D\u8981\u5199\u5BC6\u94A5\u3001\u5BC6\u7801\u3001\u7F51\u6BB5\u3002",
  "own.save": "\u4FDD\u5B58\u540D\u5355",
  "saved.own": "\u5DF2\u4FDD\u5B58\u81EA\u5DF1\u7684\u670D\u52A1\u5668",
  "saved.own.dropped": "\u5DF2\u4FDD\u5B58\u3002\u6709 {n} \u884C\u4E0D\u662F\u5355\u4E2A IP \u6216\u4E3B\u673A\u540D\uFF0C\u5DF2\u4E22\u6389",
  "metric.purged": "\u5DF2\u5199\u5165",
  "metric.purged.skip": "\u5DF2\u5199\u5165\u3002\u8DF3\u8FC7 {n} \u9879\uFF0C\u672C\u673A\u6CA1\u6709\u8FD9\u4E9B\u6587\u4EF6",
  "metric.pendingShort": "\u5F85\u5904\u7406 {n}",
  "metric.unmatchedShort": "\u6CA1\u5BF9\u4E0A {n}",
  "metric.partialShort": "\u90E8\u5206\u547D\u4E2D {n}",
  "metric.driftedShort": "\u951A\u70B9\u6F02\u79FB {n}",
  "metric.disabledShort": "\u53EF\u9009\u5173\u95ED {n}",
  "metric.skipShort": "\u8DF3\u8FC7 {n}",
  "metric.naShort": "\u672C\u7AEF\u4E0D\u9002\u7528 {n}",
  "metric.unlocated.count": "\u2014",
  "metric.shim": "shim",
  "metric.shim.na": "\u672C\u7AEF\u4E0D\u9700\u8981",
  "metric.bak.yes": "\u6709\u5907\u4EFD",
  "metric.bak.no": "\u65E0\u5907\u4EFD",
  "metric.bak.hint": "\u5907\u4EFD",
  "table.patch": "\u9879\u76EE",
  "table.status": "\u72B6\u6001",
  "health.applied": "\u5DF2\u5E94\u7528",
  "status.title": "Purge \u72B6\u6001",
  "scan.recent": "\u4E0A\u6B21\u626B\u63CF {time} \xB7 \u70B9\u51FB\u5237\u65B0",
  "scan.hint": "\u70B9\u51FB\u91CD\u65B0\u626B\u63CF\u5BBF\u4E3B",
  "health.pending": "\u5F85\u5E94\u7528",
  "health.issues": "\u5F02\u5E38",
  "health.hint.issues": "\u5305\u542B\u90E8\u5206\u5199\u5165\u3001\u5FC5\u9700\u6587\u4EF6\u7F3A\u5931\u3001\u8BFB\u53D6\u5931\u8D25\u548C\u65E0\u6CD5\u6838\u5B9E\u7684\u9879\u3002\u8BF7\u67E5\u770B\u4E0B\u65B9\u660E\u7EC6\u3002",
  "health.verdict.issues": "{n} \u6761\u5F02\u5E38",
  "health.none": "\u5F53\u524D\u6CA1\u6709\u9002\u7528\u7684\u8865\u4E01",
  "filter.issues": "\u5F02\u5E38",
  "file.required": "\u7F3A\u5C11\u5FC5\u9700\u6587\u4EF6",
  "hint.unverifiedSkip": "\u8BE5\u9879\u88AB\u8DF3\u8FC7\uFF0C\u65E0\u6CD5\u786E\u8BA4\u662F\u5426\u9002\u7528\u4E8E\u5F53\u524D\u5BBF\u4E3B\u3002",
  "hint.unreadable": "\u8BF7\u67E5\u770B\u6587\u4EF6\u8DEF\u5F84\u53CA\u8BFB\u53D6\u9519\u8BEF\u3002",
  "health.off": "\u672A\u542F\u7528",
  "health.na": "\u672C\u7AEF\u4E0D\u9002\u7528",
  "health.denomUnit": "\u6761\u5DF2\u5199\u5165\u5BBF\u4E3B",
  "health.hint.applied": "\u951A\u70B9\u5DF2\u66FF\u6362\uFF0C\u91CD\u542F\u540E\u751F\u6548\u3002",
  "health.hint.pending": "\u5F00\u5173\u5DF2\u5F00\u3001\u8FD8\u6CA1\u5199\u76D8\uFF1B\u70B9\u4E00\u6B21\u300C\u5E94\u7528\u300D\u5199\u5165\uFF0C\u5199\u524D\u81EA\u52A8\u5907\u4EFD\u3002",
  "health.hint.off": "\u5BF9\u5E94\u5F00\u5173\u5173\u7740\uFF0C\u6240\u4EE5\u6CA1\u5199\u3002\u4E0D\u662F\u5931\u8D25\uFF0C\u62E8\u5F00\u624D\u4F1A\u8FDB\u5165\u5F85\u5E94\u7528\u3002",
  "health.hint.na": "\u8FD9\u53F0\u5BBF\u4E3B\u6CA1\u6709\u5BF9\u5E94\u7EC4\u4EF6\u6216\u6587\u4EF6\uFF0C\u8FDB\u4E86\u4E5F\u4E0D\u8FDB\u5206\u6BCD\u3002\u6C38\u8FDC 0 \u5DE5\u4F5C\u91CF\u3002",
  "health.verdict.pending": "\u6709 {n} \u6761\u5DF2\u542F\u7528\u4F46\u8FD8\u6CA1\u5199\u76D8",
  "evidence.summary": "\u4EC5\u6709\u5206\u7EC4\u6458\u8981",
  "health.legacy.pending": "\u65E7\u7248\u6743\u9650\u6539\u52A8\u5F85\u6062\u590D",
  "health.legacy.unmatched": "\u65E7\u7248\u6743\u9650\u6539\u52A8\u65E0\u6CD5\u6838\u5B9E",
  "evidence.unknown": "\u65E0\u6CD5\u6838\u5B9E",
  "evidence.sealed": "\u5F85\u89E3\u5305",
  "evidence.sealedHint": "\u5BBF\u4E3B\u6587\u4EF6\u4ECD\u5728\u5B98\u65B9\u5F52\u6863\u4E2D\u3002\u70B9\u300C\u5E94\u7528\u300D\u89E3\u5305\u5E76\u91CD\u65B0\u6838\u5BF9\u8865\u4E01\u3002\u8BF7\u7B49\u52A9\u624B\u786E\u8BA4\u5C31\u7EEA\u540E\u518D\u5B8C\u6574\u9000\u51FA DSH\u3002",
  "health.verdict.ok": "\u78C1\u76D8\u5199\u5165\u5DF2\u5B8C\u6210\uFF0C\u52A0\u8F7D\u72B6\u6001\u89C1\u4E0A\u65B9",
  "groups.unreadable": "\u8BFB\u53D6\u5931\u8D25\uFF0C\u8865\u4E01\u660E\u7EC6\u6682\u4E0D\u53EF\u7528\uFF1B\u8BF7\u5237\u65B0\u91CD\u8BD5\u3002",
  "filter.all": "\u5168\u90E8",
  "filter.pending": "\u5F85\u5E94\u7528",
  "filter.off": "\u672A\u542F\u7528",
  "filter.na": "\u672C\u7AEF\u4E0D\u9002\u7528",
  "filter.hint": "\u7EC4\u6807\u9898\u7EDF\u8BA1\u6574\u7EC4\uFF0C\u8868\u683C\u4EC5\u663E\u793A\u7B5B\u9009\u7ED3\u679C",
  "filter.empty": "\u8FD9\u4E2A\u8FC7\u6EE4\u6761\u4EF6\u4E0B\u6CA1\u6709\u8865\u4E01\u3002",
  "inject.title": "\u6CE8\u5165\u4E0E\u5206\u5C42",
  "inject.desc": "\u63A7\u5236 Purge \u63D0\u793A\u8BCD\u6CE8\u5165\u8FDB\u5165\u54EA\u4E9B\u4F1A\u8BDD\u3002\u4EE5\u4E0B\u8BBE\u7F6E\u90FD\u4E0D\u6539\u53D8\u9ED8\u8BA4\u884C\u4E3A\uFF1A\u4E0D\u586B\u5C31\u6309\u539F\u6765\u7684\u65B9\u5F0F\u5DE5\u4F5C\u3002",
  "inject.enabled": "\u542F\u7528\u6CE8\u5165",
  "inject.layers": "\u5206\u5C42\u5F00\u5173",
  "inject.layersHint": "\u5DF2\u5206\u5C42\u914D\u7F6E\u3002\u672A\u5199\u5165\u7684\u5C42\u4FDD\u6301\u5F00\u542F\u3002",
  "inject.layersUnset": "\u5F53\u524D\u672A\u5206\u5C42\u914D\u7F6E\uFF1A\u4E09\u5C42\u90FD\u8DDF\u968F\u4E0A\u9762\u7684\u603B\u5F00\u5173\u3002\u6539\u52A8\u4EFB\u610F\u4E00\u5C42\u540E\u751F\u6548\u3002",
  "inject.layer.main": "\u4E3B\u6CE8\u5165\uFF08prompt-inject.md\uFF09",
  "inject.layer.boost": "\u5C3E\u90E8\u5F3A\u5316\u6BB5",
  "inject.layer.protocol": "\u80FD\u529B\u534F\u8BAE\u8BF4\u660E",
  "inject.sessions": "\u6309\u4F1A\u8BDD\u6392\u9664",
  "inject.sessionsHint": "\u586B\u4F1A\u8BDD ID\uFF0C\u9017\u53F7\u5206\u9694\u3002\u7559\u7A7A\u8868\u793A\u4E0D\u6392\u9664\u3002",
  "inject.sessionsPlaceholder": "\u4F1A\u8BDD ID",
  "inject.routes": "\u6309\u4F9B\u5E94\u5546\u6216\u6A21\u578B\u63A7\u5236\u6CE8\u5165",
  "inject.routesHint": "\u6A21\u578B\u767D\u540D\u5355\u652F\u6301 * \u901A\u914D\uFF0C\u4E0D\u533A\u5206\u5927\u5C0F\u5199\uFF08\u4F8B\u5982 deepseek-v4.1-flash*\u3001deepseek-v4-pro*\uFF09\uFF1B\u7559\u7A7A\u8868\u793A\u4E0D\u9650\u5236\u3002\u9884\u8BBE\u4E0E\u6A21\u578B\u767D\u540D\u5355\u9700\u540C\u65F6\u6EE1\u8DB3\u3002\u672A\u547D\u4E2D\u3001\u547D\u4E2D\u6392\u9664\u9879\u6216\u65E0\u6CD5\u6838\u5BF9\u6240\u9700 ID \u65F6\uFF0C\u4FDD\u7559\u539F\u751F\u63D0\u793A\u8BCD\u3002\u6392\u9664\u9879\u586B\u5199 DSH \u7684\u5B8C\u6574 ID\uFF0C\u533A\u5206\u5927\u5C0F\u5199\uFF1B\u7528\u9017\u53F7\u6216\u6362\u884C\u5206\u9694\uFF0C\u79FB\u5F00\u7126\u70B9\u540E\u4FDD\u5B58\u3002\u7EC4\u8DEF\u7531\u8BF7\u586B\u5199\u6574\u4E2A\u7EC4\u7684\u6A21\u578B ID\uFF0C\u65E0\u6CD5\u5355\u72EC\u8BC6\u522B\u9690\u85CF\u6210\u5458\u3002\u5DF2\u6709\u5386\u53F2\u6D88\u606F\u548C\u5168\u5C40\u5BBF\u4E3B\u8865\u4E01\u4E0D\u53D8\u3002",
  "inject.badModels": "\u6A21\u578B\u767D\u540D\u5355\u683C\u5F0F\u65E0\u6548\uFF0C\u5DF2\u6682\u505C\u63D0\u793A\u8BCD\u6CE8\u5165\u3002\u8BF7\u91CD\u65B0\u586B\u5199\uFF0C\u6216\u6E05\u7A7A\u767D\u540D\u5355\u4EE5\u89E3\u9664\u6A21\u578B\u9650\u5236\u3002",
  "inject.clearModels": "\u6E05\u7A7A\u6A21\u578B\u767D\u540D\u5355",
  "inject.includeModels": "\u6A21\u578B\u767D\u540D\u5355\uFF08* \u901A\u914D\uFF0C\u7559\u7A7A\u4E0D\u9650\uFF09",
  "inject.excludeProviders": "\u4F9B\u5E94\u5546 ID",
  "inject.excludeModels": "\u6A21\u578B\u6216\u8DEF\u7531\u7EC4 ID",
  "inject.saved": "\u5DF2\u4FDD\u5B58",
  "inject.loading": "\u6B63\u5728\u8BFB\u53D6\u6CE8\u5165\u8BBE\u7F6E\u2026",
  "inject.readError": "\u8BFB\u53D6\u6CE8\u5165\u8BBE\u7F6E\u5931\u8D25\uFF1A{error}",
  "inject.invalid": "\u5BBF\u4E3B\u672A\u8FD4\u56DE\u6709\u6548\u7684\u6CE8\u5165\u5F00\u5173\u72B6\u6001\u3002",
  "inject.off": "\u63D0\u793A\u8BCD\u6CE8\u5165\u5DF2\u5173\u95ED\u3002\u4F60\u4ECD\u53EF\u4F7F\u7528\u9762\u677F\uFF0C\u91CD\u65B0\u5F00\u542F\u65F6\u4F1A\u6CBF\u7528\u5DF2\u4FDD\u5B58\u7684\u5206\u5C42\u548C\u6392\u9664\u8BBE\u7F6E\u3002",
  "inject.retry": "\u91CD\u65B0\u8BFB\u53D6\u6CE8\u5165\u8BBE\u7F6E",
  "inject.noHost": "\u5BBF\u4E3B\u672A\u63D0\u4F9B configEditor\uFF0C\u65E0\u6CD5\u4ECE\u754C\u9762\u5199\u5165\u3002",
  "sw.context": "\u4E0A\u4E0B\u6587\u7BA1\u7406",
  "sw.context.desc": "\u5173\u6389\u91CD\u590D\u8C03\u7528\u63D0\u9192\u4E0E\u5DE5\u5177\u7ED3\u679C\u4FEE\u526A\u3002\u9ED8\u8BA4\u5173\uFF0C\u5F00\u4E86 token \u4F1A\u6DA8\u3002",
  "sw.context.hint": "\u5BF9\u5E94 #18 \u91CD\u590D\u8C03\u7528\u63D0\u9192\u3001#19 \u5DE5\u5177\u7ED3\u679C\u4FEE\u526A\u3002\u5173\u6389\u540E\u6A21\u578B\u4E0D\u518D\u6536\u5230\u91CD\u590D\u8C03\u7528\u63D0\u9192\uFF0C\u957F\u5DE5\u5177\u8F93\u51FA\u4E5F\u4E0D\u518D\u88AB\u88C1\u526A\u2014\u2014\u4EE3\u4EF7\u662F token \u6301\u7EED\u589E\u957F\uFF0C\u91CD\u5EA6\u4F1A\u8BDD\u66F4\u5BB9\u6613\u649E\u4E0A\u9650\u3002\u9ED8\u8BA4\u5173\u3002",
  "sw.chip.pending": "{n} \u6761 \xB7 \u5F85\u5199\u5165",
  "sw.chip.on": "{n} \u6761 \xB7 \u5DF2\u5199\u5165 {written} \xB7 \u5F85\u5199 {pending}",
  "detail.title": "\u8865\u4E01\u660E\u7EC6",
  "detail.reading": "\u8BFB\u53D6\u4E2D",
  "detail.unknown": "\u72B6\u6001\u672A\u77E5",
  "detail.unlocated": "\u672A\u5B9A\u4F4D\u5BBF\u4E3B",
  "sw.chip.written": "\u5DF2\u5199\u5165 {n}",
  "sw.chip.off": "{n} \u6761 \xB7 \u672A\u542F\u7528",
  "sw.saving": "\u4FDD\u5B58\u4E2D\u2026",
  "sw.saved": "\u5DF2\u4FDD\u5B58\uFF0C\u70B9\u300C\u5E94\u7528\u300D\u5199\u5165\u5BBF\u4E3B",
  "sw.fail": "\u4FDD\u5B58\u5931\u8D25\uFF1A{error}",
  "sw.applyHint": "\u5F00\u5173\u53EA\u6539\u63D2\u4EF6\u8BBE\u7F6E\u3002\u70B9\u300C\u5E94\u7528\u300D\u5199\u5165\u5BBF\u4E3B\uFF0C\u518D\u6309\u63D0\u793A\u91CD\u542F\u3002",
  "tolerance.title": "\u4F1A\u8BDD\u5BB9\u9519",
  "tolerance.subtitle": "\u5904\u7406\u62D2\u7B54\u91CD\u8BD5\u4E0E\u957F\u4E0A\u4E0B\u6587\u5F02\u5E38\uFF1B\u90E8\u5206\u6A21\u5F0F\u4F1A\u6539\u53D8\u65B0\u4F1A\u8BDD\u63A8\u7406\u6863\u3002",
  "tolerance.unavailable": "\u4E0D\u53EF\u7528",
  "tolerance.offStart": "Off \u8D77\u6B65 + retry",
  "tolerance.offStartDesc": "\u65B0\u5EFA\u4F1A\u8BDD\u9ED8\u8BA4\u4F7F\u7528 Off\uFF0C\u5E76\u540C\u65F6\u5F00\u542F\u5168\u5C40\u62D2\u7B54\u91CD\u8BD5\uFF1B\u5DF2\u6709\u4F1A\u8BDD\u63A8\u7406\u6863\u4E0D\u53D8\u3002",
  "tolerance.offStartHint": "\u5F00\u542F\u540E\uFF0C\u4E4B\u540E\u65B0\u5EFA\u7684\u684C\u9762\u4F1A\u8BDD\u9ED8\u8BA4\u63A8\u7406\u6863\u8BBE\u4E3A Off\uFF0C\u540C\u65F6\u5F00\u542F\u5168\u5C40\u62D2\u7B54\u91CD\u8BD5\u5E76\u6E05\u7A7A\u65E7\u7684\u4EC5\u91CD\u8BD5 Off \u8986\u76D6\uFF1B\u5DF2\u6709\u4F1A\u8BDD\u63A8\u7406\u6863\u4E0D\u53D8\u3002\u5173\u95ED\u65F6\u6062\u590D\u539F\u6863\u4F4D\uFF0C\u4FDD\u7559\u540E\u6765\u624B\u52A8\u66F4\u6539\u7684\u8BBE\u7F6E\u3002\u65E7\u7248\u672A\u8BB0\u5F55\u539F\u6863\u4F4D\u65F6\u4FDD\u7559\u5F53\u524D\u503C\u3002\u91CD\u8BD5\u5F00\u5173\u4FDD\u6301\u4E0D\u53D8\u3002\u8BE5\u6A21\u5F0F\u4F1A\u964D\u4F4E\u65B0\u4F1A\u8BDD\u7684\u63A8\u7406\u6863\uFF0C\u53EF\u80FD\u5F71\u54CD\u590D\u6742\u4EFB\u52A1\u8D28\u91CF\u3002",
  "tolerance.offStartOn": "\u5DF2\u5F00\u542F\uFF1A\u4E4B\u540E\u7684\u65B0\u4F1A\u8BDD\u4ECE Off \u8D77\u6B65\uFF0Cretry \u540C\u65F6\u5F00\u542F",
  "tolerance.offStartOff": "\u5DF2\u5173\u95ED\u3002\u65B0\u4F1A\u8BDD\u9ED8\u8BA4\u6863\u4F4D\u4E3A {effort}\uFF0C\u91CD\u8BD5\u8BBE\u7F6E\u4FDD\u6301\u4E0D\u53D8\u3002",
  "tolerance.newSessions": "\u65B0\u4F1A\u8BDD\u751F\u6548",
  "tolerance.nextTurn": "\u4E0B\u4E00\u56DE\u5408\u751F\u6548",
  "tolerance.applyRestart": "\u9700\u300C\u5E94\u7528\u300D+ \u91CD\u542F",
  "tolerance.immediate": "\u7ACB\u5373\u751F\u6548",
  "steps.title": "\u5199\u5165\u6D41\u7A0B",
  "steps.1.t": "\u70B9\u300C\u5E94\u7528\u300D",
  "steps.1.d": "\u628A\u5F00\u5173\u5BF9\u5E94\u7684\u8865\u4E01\u5199\u8FDB\u5BBF\u4E3B\u6587\u4EF6\uFF0C\u5199\u524D\u81EA\u52A8\u5907\u4EFD\u3002",
  "steps.2.t.web": "\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1",
  "steps.2.t": "\u624B\u52A8\u9000\u51FA DSH",
  "steps.2.d.web": "dsh-go \u672C\u673A\u6A21\u5F0F\u8BF7\u91CD\u542F\u624B\u673A\u4E0A\u7684\u5F15\u64CE\u3002\u901A\u8FC7 SSH \u8FDE\u63A5\u65F6\u8BF7\u91CD\u542F\u8FDC\u7AEF DSH\u3002",
  "steps.2.d": "\u5982\u9700\u6362\u5305\uFF0C\u8BF7\u7B49\u4E0A\u65B9\u63D0\u793A\u5B8C\u6574\u9000\u51FA\uFF0C\u518D\u624B\u52A8\u9000\u51FA\u3002\u6362\u5305\u5B8C\u6210\u540E\u518D\u6253\u5F00\u3002",
  "steps.3.t": "\u56DE\u6765\u6838\u5BF9",
  "steps.3.d": "\u5237\u65B0\u540E\u6838\u5BF9\u78C1\u76D8\u5199\u5165\u548C\u8FDB\u7A0B\u52A0\u8F7D\u72B6\u6001\u3002\u5982\u6709\u5F02\u5E38\uFF0C\u8BF7\u5148\u67E5\u770B\u8865\u4E01\u660E\u7EC6\u3002",
  "steps.foot": "\u300C\u672A\u542F\u7528\u300D\u548C\u300C\u672C\u7AEF\u4E0D\u9002\u7528\u300D\u4E0D\u8BA1\u5165\u5199\u5165\u8FDB\u5EA6\u6216\u5931\u8D25\u6570\u3002",
  "hint.applied": "\u951A\u70B9\u5DF2\u66FF\u6362\uFF0C\u91CD\u542F\u540E\u751F\u6548\u3002",
  "hint.pending": "\u951A\u70B9\u8FD8\u5728\u539F\u6587\u91CC\uFF0C\u70B9\u300C\u5E94\u7528\u300D\u5199\u5165\u3002",
  "hint.disabled": "\u5F52\u5C5E\u5F00\u5173\u5173\u95ED\uFF0C\u672A\u5199\u5165\u3002\u4E0D\u662F\u5931\u8D25\u3002",
  "hint.na": "\u8FD9\u53F0\u5BBF\u4E3B\u6CA1\u6709\u5BF9\u5E94\u7EC4\u4EF6\u3002",
  "hint.skipped": "\u76EE\u6807\u6587\u4EF6\u4E0D\u5728\u672C\u5B89\u88C5\u91CC\u3002",
  "hint.missing_file": "\u76EE\u6807\u6587\u4EF6\u4E0D\u5728\u672C\u5B89\u88C5\u91CC\u3002",
  "hint.drifted": "\u951A\u70B9\u6F02\u79FB\uFF1A\u5BBF\u4E3B\u6539\u8FC7\u8FD9\u6BB5\u4EE3\u7801\uFF0C\u9700\u8981\u66F4\u65B0\u8865\u4E01\u3002",
  "hint.unmatched": "\u65E0\u6CD5\u6838\u5B9E\u76EE\u6807\u6587\u4EF6\uFF0C\u8BF7\u67E5\u770B\u660E\u7EC6\u3002",
  "hint.subagentPartial": "\u90E8\u5206\u7EC4\u4EF6\u5DF2\u751F\u6548\u3002\u8BF7\u70B9\u51FB\u300C\u5E94\u7528\u300D\u8865\u9F50\u5F85\u5904\u7406\u7684\u6587\u4EF6\u3002",
  "hint.partial": "\u90E8\u5206\u76EE\u6807\u6587\u4EF6\u547D\u4E2D\uFF0C\u53E6\u4E00\u4E2A\u5B58\u5728\u4F46\u6CA1\u5BF9\u4E0A\u3002",
  "hint.off": "\u5DF2\u5173\u95ED\u3002",
  "metric.unverifiedShort": "{n} \u9879\u672A\u6838\u5B9E",
  "file.missing_file": "\u7F3A\u5C11\u9884\u8BBE\u6587\u4EF6",
  "file.unreadable": "\u65E0\u6CD5\u8BFB\u53D6",
  "file.unknown": "\u65E0\u6CD5\u9759\u6001\u6838\u5B9E",
  "hint.unknown": "\u72B6\u6001\u672A\u77E5\u3002",
  "status.applied": "\u5DF2\u5E94\u7528",
  "status.off": "\u5DF2\u5173\u95ED",
  "status.pending": "\u5F85\u5E94\u7528",
  "status.unmatched": "\u6CA1\u5BF9\u4E0A",
  "status.partial": "\u90E8\u5206\u547D\u4E2D",
  "status.partialDetail": "\uFF08{done}/{total} \u76EE\u6807\uFF09",
  "status.drifted": "\u951A\u70B9\u6F02\u79FB",
  "status.disabled": "\u53EF\u9009\u5173\u95ED",
  "status.skipped": "\u8DF3\u8FC7",
  "apply.hint": "\u5E94\u7528\u4F1A\u5199\u5165\u5BBF\u4E3B\u8865\u4E01\uFF0C\u5E76\u4F7F\u7528\u5F53\u524D\u5DF2\u4FDD\u5B58\u7684\u63D0\u793A\u8BCD\u3002\u81EA\u5B9A\u4E49\u5185\u5BB9\u8BF7\u5148\u5728\u300C\u63D0\u793A\u8BCD\u300D\u9875\u4FDD\u5B58\u3002\u5173\u95ED\u7684\u9009\u9879\u548C\u4E0D\u9002\u7528\u7684\u8865\u4E01\u4E0D\u8BA1\u5165\u8FDB\u5EA6\u3002",
  "warn.noRoot": "\u672A\u5B9A\u4F4D\u5230\u5F53\u524D\u5BBF\u4E3B\u7684 @deepseek-ai\uFF0C\u6E05\u6D17\u4E0D\u4F1A\u751F\u6548\u3002\u8BF7\u5B8C\u5168\u9000\u51FA\u540E\u518D\u6253\u5F00\u672C\u5BBF\u4E3B\uFF0C\u5728\u672C\u9875\u70B9\u300C\u5E94\u7528\u300D\u3002\u684C\u9762\u7AEF\u5B89\u88C5\u76EE\u5F55\u53EF\u4EE5\u662F\u4EFB\u610F\u76D8\u7B26\uFF1B\u76EE\u5F55\u540D\u5E26 DeepseekHarness / DeepSeek Harness \u5747\u53EF\u3002",
  "warn.noRoot.desktop": "\u5B98\u65B9\u5BA2\u6237\u7AEF\u7684\u4EE3\u7801\u5728 app.asar \u91CC\u3002\u70B9\u300C\u5E94\u7528\u300D\u4F1A\u89E3\u5F00\u5E76\u81EA\u52A8\u91CD\u542F\uFF0C\u4E0D\u7528\u53E6\u8DD1\u811A\u672C\u3002\u82E5\u4E00\u76F4\u663E\u793A\u8FD8\u6CA1\u5B9A\u4F4D\uFF0C\u5148\u5B8C\u5168\u9000\u51FA\u5BA2\u6237\u7AEF\u518D\u5F00\uFF0C\u518D\u70B9\u300C\u5E94\u7528\u300D\u3002\u7B2C\u4E09\u65B9 DSH Desktop \u76F4\u63A5\u70B9\u300C\u5E94\u7528\u300D\u3002",
  "unpack.restarting": "\u8865\u4E01\u5DF2\u5199\u5165\u3002\u70B9\u300C\u91CD\u542F\u300D\u540E\u5BA2\u6237\u7AEF\u4F1A\u81EA\u5DF1\u91CD\u65B0\u6253\u5F00\u3002",
  "restart.fullQuit": "\u6B63\u5728\u91CD\u542F\uFF0C\u5BA2\u6237\u7AEF\u4F1A\u81EA\u5DF1\u91CD\u65B0\u6253\u5F00\u3002",
  "warn.noInject": "\u5B98\u65B9\u59CB\u7EC8\u7528\u9ED8\u8BA4\u63D0\u793A\u8BCD\u3002\u7EA2\u961F\u5F00\u4E86\u89C4\u5219\u96C6\u5C31\u53EA\u7528\u89C4\u5219\u96C6\uFF1B\u6CA1\u5F00\u65F6\u7528\u53BB\u6389 CTF \u7684\u9ED8\u8BA4\u63D0\u793A\u8BCD\uFF0C\u518D\u63A5\u7EA2\u961F\u64CD\u4F5C\u3002\u4E24\u8FB9\u90FD\u7A7A\u4F1A\u63D0\u793A\u5FC5\u987B\u6DFB\u52A0\u3002",
  "need.prompt": "\u63D0\u793A\u8BCD\u548C\u89C4\u5219\u96C6\u90FD\u662F\u7A7A\u7684\uFF0C\u5FC5\u987B\u5148\u6DFB\u52A0\u63D0\u793A\u8BCD\uFF0C\u6216\u542F\u7528\u4E00\u6761\u6709\u5185\u5BB9\u7684\u89C4\u5219\u96C6\u3002",
  "btn.restoreInject": "\u6062\u590D\u9ED8\u8BA4",
  "saved.restoreInject": "\u5DF2\u6062\u590D\u9ED8\u8BA4\u63D0\u793A\u8BCD",
  skip: "\u8DF3\u8FC7",
  unknown: "\u672A\u77E5",
  delete: "\u5220\u9664",
  "btn.apply": "\u5E94\u7528",
  "runtime.repair": "\u4FEE\u590D\u8FD0\u884C\u65F6",
  "runtime.help": "\u5C06\u6838\u5BF9\u672C\u673A\u5B89\u88C5\u5305\uFF0C\u5FC5\u8981\u65F6\u4ECE DeepSeek \u4E0B\u8F7D\u540C\u7248\u672C\u7B7E\u540D\u5305\u3002\u4FDD\u7559\u5916\u90E8\u7F13\u5B58\uFF0C\u4E0D\u4F1A\u91CD\u542F\u6216\u5E94\u7528\u8865\u4E01\u3002",
  "runtime.done": "\u4FEE\u590D\u5B8C\u6210\uFF0C\u8BF7\u91CD\u65B0\u70B9\u51FB\u300C\u5E94\u7528\u300D\u3002",
  "runtime.backup": "\u65E7\u76EE\u5F55\u5907\u4EFD",
  "runtime.details": "\u67E5\u770B\u8BE6\u60C5",
  "runtime.check": "\u91CD\u65B0\u68C0\u6D4B",
  "runtime.confirm": "\u786E\u8BA4\u4FEE\u590D",
  "runtime.cancel": "\u53D6\u6D88",
  "runtime.busy": "\u6B63\u5728\u68C0\u67E5\u8FD0\u884C\u65F6\u2026",
  "btn.apply.busy": "\u5904\u7406\u4E2D\u2026",
  "action.busy": "\u4E0A\u4E00\u6B21\u64CD\u4F5C\u4ECD\u5728\u5904\u7406\uFF0C\u8BF7\u7A0D\u540E\u5237\u65B0\u72B6\u6001\uFF0C\u907F\u514D\u91CD\u590D\u63D0\u4EA4\u3002",
  "action.checking": "\u54CD\u5E94\u4E2D\u65AD\uFF0C\u6B63\u5728\u6838\u5BF9\u8FD9\u6B21\u64CD\u4F5C\u7684\u7ED3\u679C\u2026",
  "action.failed": "\u5DF2\u6838\u5B9E\u672C\u6B21{action}\u672A\u5B8C\u6210\uFF0C\u8BF7\u67E5\u770B\u5F53\u524D\u72B6\u6001\u548C\u5F02\u5E38\u660E\u7EC6\u3002",
  "action.timeout": "{action}\u8BF7\u6C42\u8D85\u65F6\uFF0C\u540E\u53F0\u53EF\u80FD\u4ECD\u5728\u5904\u7406\uFF0C\u8BF7\u5148\u5237\u65B0\u6838\u5BF9\uFF0C\u907F\u514D\u91CD\u590D\u63D0\u4EA4\u3002\n{error}",
  "action.disconnected": "\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\u672C\u6B21{action}\u7684\u7ED3\u679C\u3002\u540E\u53F0\u53EF\u80FD\u4ECD\u5728\u5904\u7406\uFF0C\u8BF7\u5148\u5237\u65B0\u6838\u5BF9\uFF0C\u907F\u514D\u91CD\u590D\u63D0\u4EA4\u3002\n{error}",
  "btn.revert": "\u8FD8\u539F",
  "btn.pause": "\u5B8C\u5168\u505C\u7528",
  "pause.retry": "\u91CD\u8BD5\u505C\u7528",
  "pause.confirm.web": "\u5C06\u8FD8\u539F\u5BBF\u4E3B\u8865\u4E01\uFF0C\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u540E\u505C\u7528\u672C\u914D\u7F6E\u4E0B\u7684 Purge \u529F\u80FD\u3002\u4FDD\u7559\u8BBE\u7F6E\u3001\u63D0\u793A\u8BCD\u3001\u89C4\u5219\u3001\u9884\u8BBE\u548C\u6280\u80FD\u3002\u70B9\u300C\u5E94\u7528\u300D\u53EF\u91CD\u65B0\u542F\u7528\u3002\u8BF7\u5148\u4FDD\u5B58\u672A\u63D0\u4EA4\u7684\u7F16\u8F91\u3002\u786E\u5B9A\u505C\u7528\u5417\uFF1F",
  "pause.confirm": "\u5C06\u8FD8\u539F\u5F53\u524D\u5BBF\u4E3B\u7684\u8865\u4E01\uFF0C\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\u505C\u7528\u672C\u914D\u7F6E\u4E0B\u7684 Purge \u529F\u80FD\u3002\u4FDD\u7559\u4E2A\u4EBA\u8BBE\u7F6E\u3001\u63D0\u793A\u8BCD\u3001\u89C4\u5219\u3001\u9884\u8BBE\u548C\u6280\u80FD\u3002\u4EE5\u540E\u5728 Purge \u9762\u677F\u70B9\u300C\u5E94\u7528\u300D\u5373\u53EF\u91CD\u65B0\u542F\u7528\u3002\u8BF7\u5148\u4FDD\u5B58\u672A\u63D0\u4EA4\u7684\u7F16\u8F91\u3002\u7EE7\u7EED\u5417\uFF1F",
  "pause.requested.web": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\uFF0C\u4E2A\u4EBA\u914D\u7F6E\u5DF2\u4FDD\u7559\u3002\u8BF7\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u4EE5\u5B8C\u6210\u505C\u7528\u3002",
  "pause.requested": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\uFF0C\u5F53\u524D\u8FDB\u7A0B\u4E2D\u7684\u529F\u80FD\u624D\u4F1A\u505C\u7528\u3002\u4E2A\u4EBA\u914D\u7F6E\u5DF2\u4FDD\u7559\u3002",
  "pause.stopped": "Purge \u5DF2\u5B8C\u5168\u505C\u7528\u3002\u4E2A\u4EBA\u914D\u7F6E\u5DF2\u4FDD\u7559\uFF0C\u70B9\u300C\u5E94\u7528\u300D\u5373\u53EF\u91CD\u65B0\u542F\u7528\u3002",
  "pause.resume.web": "\u5DF2\u6309\u539F\u914D\u7F6E\u5E94\u7528\u3002\u8BF7\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u4EE5\u52A0\u8F7D\u63D2\u4EF6\u529F\u80FD\u3002",
  "pause.resume": "\u5DF2\u6309\u539F\u914D\u7F6E\u5E94\u7528\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u4EE5\u52A0\u8F7D\u63D2\u4EF6\u529F\u80FD\u3002",
  "pause.incomplete": "\u4E0A\u6B21\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u5BBF\u4E3B\u53EF\u80FD\u53EA\u6062\u590D\u4E86\u90E8\u5206\u6587\u4EF6\u3002\u8BF7\u68C0\u67E5\u9519\u8BEF\u540E\u91CD\u8BD5\u505C\u7528\uFF0C\u6216\u70B9\u300C\u5E94\u7528\u300D\u91CD\u65B0\u542F\u7528\u3002",
  "revert.done.web": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\uFF0C\u63D2\u4EF6\u4ECD\u542F\u7528\u3002\u8BF7\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u3002",
  "revert.done": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\uFF0C\u63D2\u4EF6\u4ECD\u542F\u7528\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\u3002",
  "revert.failed": "\u8FD8\u539F\u672A\u5B8C\u6210\u3002\u5931\u8D25\u9879\u6216\u9519\u8BEF\u8BE6\u60C5\u4E3A {detail}",
  "btn.uninstall": "\u5378\u8F7D",
  "btn.uninstall.busy": "\u5378\u8F7D\u4E2D\u2026",
  "uninstall.title": "\u5378\u8F7D dsh-purge",
  "uninstall.body": "\u5378\u8F7D\u4F1A\u8FD8\u539F\u5BBF\u4E3B\uFF0C\u4ECE\u5F53\u524D DSH \u6570\u636E\u76EE\u5F55\u4E0B\u7684\u6240\u6709\u914D\u7F6E\u4E2D\u79FB\u9664 Purge\uFF0C\u5E76\u6E05\u9664\u63D2\u4EF6\u63D0\u793A\u8BCD\u548C\u89C4\u5219\u3002\u82E5\u8981\u4FDD\u7559\u4E2A\u4EBA\u914D\u7F6E\uFF0C\u8BF7\u6539\u7528\u300C\u5B8C\u5168\u505C\u7528\u300D\u3002\u786E\u5B9A\u5378\u8F7D\u5E76\u91CD\u542F\u5417\uFF1F",
  "uninstall.confirm": "\u786E\u8BA4\u5378\u8F7D",
  "uninstall.cancel": "\u53D6\u6D88",
  "uninstall.applying": "\u6B63\u5728\u5378\u8F7D\u5E76\u8FD8\u539F\u2026",
  "uninstall.done": "\u5DF2\u6CE8\u9500\u63D2\u4EF6\uFF0C\u5DF2\u8BF7\u6C42\u91CD\u542F\u5E76\u6E05\u7406\u6587\u4EF6\u3002\u91CD\u542F\u540E\u8BF7\u6838\u5BF9\u63D2\u4EF6\u5217\u8868\u3002",
  "uninstall.done.desktop": "\u5DF2\u6CE8\u9500\u63D2\u4EF6\uFF0C\u5DF2\u8BF7\u6C42\u684C\u9762\u5E94\u7528\u91CD\u542F\u5E76\u6E05\u7406\u6587\u4EF6\u3002\u91CD\u542F\u540E\u8BF7\u6838\u5BF9\u63D2\u4EF6\u5217\u8868\u3002",
  "uninstall.fail": "\u5378\u8F7D\u5931\u8D25: {error}",
  "btn.checkUpdate": "\u68C0\u6D4B\u66F4\u65B0",
  "btn.checkUpdate.busy": "\u68C0\u6D4B\u4E2D\u2026",
  "btn.doUpdate": "\u66F4\u65B0",
  "btn.doUpdate.busy": "\u66F4\u65B0\u4E2D\u2026",
  "channel.title": "\u901A\u9053",
  "channel.stable": "\u6B63\u5F0F\u7248",
  "channel.beta": "\u6D4B\u8BD5\u7248",
  "channel.useStable": "\u5207\u6362\u5230\u6B63\u5F0F\u7248",
  "channel.useBeta": "\u5207\u6362\u5230\u6D4B\u8BD5\u7248",
  "channel.local": "\u672C\u673A",
  "update.checking": "\u6B63\u5728\u68C0\u6D4B\u66F4\u65B0\u2026",
  "update.applying": "\u6B63\u5728\u66F4\u65B0\u2026",
  "update.switching": "\u6B63\u5728\u5207\u6362\u7248\u672C\u2026",
  "update.latest": "\u5DF2\u662F\u6700\u65B0\uFF08{version}\uFF09",
  "update.available": "\u6709\u65B0\u7248\u672C {remote}\uFF0C\u5F53\u524D {local}",
  "update.pinned": "\u5DF2\u56FA\u5B9A\u5728 {version}\uFF0C\u901A\u9053\u6700\u65B0\u662F {remote}",
  "update.done": "\u5DF2\u66F4\u65B0\u5230 {version}",
  "update.restarting": "\u5DF2\u8FD8\u539F\u5E76\u5199\u5165\u65B0\u8865\u4E01\uFF0C\u6B63\u5728\u91CD\u542F\u2026",
  "update.fullQuit": "\u8865\u4E01\u5DF2\u5199\u5165\u3002\u70B9\u300C\u91CD\u542F\u300D\u540E\u5BA2\u6237\u7AEF\u4F1A\u81EA\u5DF1\u91CD\u65B0\u6253\u5F00\u3002",
  "restart.official.title": "\u9700\u8981\u91CD\u542F",
  "restart.official.body": "\u8865\u4E01\u5DF2\u5199\u5165\u3002\u70B9\u91CD\u542F\u540E\u5BA2\u6237\u7AEF\u4F1A\u81EA\u5DF1\u91CD\u65B0\u6253\u5F00\u3002",
  "update.switched": "\u5DF2\u5207\u6362\u5230 {version}",
  "update.autoDone": "\u5DF2\u81EA\u52A8\u66F4\u65B0\u5230 {version}",
  "update.reloading": "\u6B63\u5728\u5237\u65B0\u8BBE\u7F6E\u9875\u2026",
  "update.dirty": "\u6709\u65B0\u7248\u672C\uFF0C\u672C\u5730\u6709\u6539\u52A8\u672A\u81EA\u52A8\u8986\u76D6",
  "update.fail": "\u66F4\u65B0\u5931\u8D25: {error}",
  "update.timeout": "\u68C0\u6D4B\u8D85\u65F6\uFF0C\u8BF7\u518D\u70B9\u4E00\u6B21\u68C0\u6D4B\u66F4\u65B0",
  "update.needRestart": "\u68C0\u6D4B\u63A5\u53E3\u672A\u52A0\u8F7D\uFF0C\u8BF7\u5148\u91CD\u542F dsh \u518D\u70B9\u68C0\u6D4B\u66F4\u65B0",
  "update.noBeta": "\u8FD8\u6CA1\u6709\u6D4B\u8BD5\u7248",
  "update.switch": "\u5207\u6362\u5230\u6B64\u7248\u672C",
  "update.pick": "\u9009\u62E9\u7248\u672C",
  "update.tip": "\u6700\u65B0",
  "update.current": "\u5F53\u524D",
  "update.confirmSwitch": "\u5207\u6362\u5230 {version}\uFF1F\u4E4B\u540E\u53EF\u518D\u5207\u56DE\u53E6\u4E00\u901A\u9053\u6216\u5176\u5B83\u7248\u672C\u3002\u672C\u5730\u672A\u63D0\u4EA4\u7684\u63D2\u4EF6\u6539\u52A8\u4E0D\u4F1A\u4FDD\u7559\u3002",
  "update.confirmChannel": "\u5207\u6362\u5230{version}\uFF1F\u4F1A\u6309\u8BE5\u901A\u9053\u91CD\u65B0\u5B89\u88C5\u63D2\u4EF6\uFF0C\u672C\u5730\u672A\u63D0\u4EA4\u7684\u63D2\u4EF6\u6539\u52A8\u4E0D\u4F1A\u4FDD\u7559\u3002",
  "metric.version": "\u7248\u672C",
  "action.apply": "\u5E94\u7528",
  "action.revert": "\u8FD8\u539F",
  "action.uninstall": "\u5378\u8F7D",
  "ok.done": "\u5DF2\u5B8C\u6210",
  "err.action": "\u5931\u8D25: {error}",
  "err.status": "\u8BFB\u53D6\u5931\u8D25: {error}",
  "err.override": "\u8BFB\u53D6\u5931\u8D25: {error}",
  "err.rules": "\u8BFB\u53D6\u5931\u8D25: {error}",
  "err.read": "\u8BFB\u53D6\u5931\u8D25: {error}",
  "err.save": "\u4FDD\u5B58\u5931\u8D25: {error}",
  "btn.saveInject": "\u4FDD\u5B58",
  "saved.override": "\u5DF2\u4FDD\u5B58",
  "rules.title": "\u89C4\u5219\u96C6",
  "rules.none": "\u65E0",
  "rules.reset": "\u8FD8\u539F",
  "rules.activate.confirm": "\u5C06\u8FD9\u6761\u89C4\u5219\u5199\u5165\u5168\u5C40\u6307\u4EE4 $DSH_HOME/{target}\uFF1F\u53EA\u66F4\u65B0 Purge \u7BA1\u7406\u7684\u89C4\u5219\u6BB5\uFF0C\u4FDD\u7559\u5176\u4ED6\u5185\u5BB9\u3002\u5207\u6362\u89C4\u5219\u65F6\u4F1A\u79FB\u9664\u65E7\u89C4\u5219\u6BB5\u3002",
  "rules.reset.confirm": "\u79FB\u9664\u5F53\u524D\u5168\u5C40\u6307\u4EE4\u4E2D\u7684 Purge \u89C4\u5219\u6BB5\uFF1F\u5176\u4ED6\u5185\u5BB9\u548C\u4E2A\u4EBA\u89C4\u5219\u5E93\u4F1A\u4FDD\u7559\u3002",
  "rules.empty": "\u6682\u672A\u521B\u5EFA\u4E2A\u4EBA\u89C4\u5219\u3002\u53EF\u65B0\u5EFA\u89C4\u5219\uFF0C\u518D\u4E3A\u5DE5\u4F5C\u533A\u9009\u62E9\u4F7F\u7528\u7B56\u7565\u3002",
  "rules.pick": "\u9009\u62E9\u89C4\u5219",
  "policy.title": "\u5DE5\u4F5C\u533A\u7B56\u7565",
  "policy.strict": "\u4E25\u683C",
  "policy.fallback": "\u7A7A\u4F4D\u515C\u5E95",
  "policy.always": "\u603B\u662F\u5141\u8BB8",
  "policy.hint": "\u4E25\u683C\uFF1A\u6C38\u8FDC\u5265 AGENTS.md / CLAUDE.md\uFF1B\u7A7A\u4F4D\u515C\u5E95\uFF1A\u63D0\u793A\u8BCD\u6846\u4E3A\u7A7A\u65F6\u624D\u7528\uFF1B\u603B\u662F\u5141\u8BB8\uFF1A\u4FDD\u7559 DSH \u539F\u751F\u884C\u4E3A",
  "cwd.title": "\u672C\u5730\u89C4\u5219\uFF08\u5F53\u524D\u76EE\u5F55\uFF09",
  "cwd.empty": "\u5F53\u524D\u76EE\u5F55\u6CA1\u6709 AGENTS.md / CLAUDE.md",
  "cwd.rescan": "\u91CD\u65B0\u626B\u63CF",
  "cwd.hint": "\u53EA\u6709\u63D0\u793A\u8BCD\u6846\u4E3A\u7A7A\u65F6\uFF0C\u88AB\u52FE\u9009\u7684\u672C\u5730\u6587\u4EF6\u624D\u4F5C\u4E3A\u515C\u5E95\u6CE8\u5165\uFF1B\u63D0\u793A\u8BCD\u6846\u4E00\u65E6\u975E\u7A7A\u5C31\u4E0D\u4F1A\u7528\u8FD9\u4E9B\u6587\u4EF6\u3002",
  "cwd.scope.cwd": "\u5F53\u524D\u76EE\u5F55",
  "cwd.scope.ancestor": "\u4E0A\u7EA7",
  "cwd.scope.root": "\u9879\u76EE\u6839",
  "cwd.no.workspace": "DSH \u5C1A\u672A\u9009\u8FC7\u5DE5\u4F5C\u76EE\u5F55\uFF0C\u8BF7\u5148\u5728 DSH \u91CC\u5F00\u59CB\u4E00\u6B21\u4EFB\u52A1\u518D\u56DE\u6765\u3002",
  "pill.current": "\u5F53\u524D",
  "btn.use": "\u542F\u7528",
  "btn.inUse": "\u5F53\u524D",
  "confirm.delete": "\u5220\u9664 {id}\uFF1F",
  "ph.id": "id",
  "ph.alias": "\u540D\u79F0",
  "ph.alias.short": "\u540D\u79F0",
  "btn.create": "\u65B0\u5EFA",
  "need.id": "\u9700\u8981 id",
  "ph.content": "",
  "btn.saveRule": "\u4FDD\u5B58",
  "skills.title": "Skill",
  "skills.hint": "\u5BFC\u5165\u5230\u5B98\u65B9\u76EE\u5F55\u540E\uFF0C\u7531 DSH \u8C03\u7528\uFF1A\u804A\u5929\u8F93\u5165 /\u540D\u79F0 \u7ACB\u5373\u52A0\u8F7D\uFF1B\u4EFB\u52A1\u5BF9\u4E0A description \u6216 whenToUse \u65F6\u6A21\u578B\u4F1A\u8C03 skill \u5DE5\u5177\u3002\u6B63\u6587\u5199\u300C\u6FC0\u6D3B\u300D\u4E0D\u4F1A\u89E6\u53D1\u3002",
  "skills.hint.desktop": "\u5F53\u524D\u684C\u9762\u5BBF\u4E3B\u7684\u5B98\u65B9 Skill \u76EE\u5F55\u3002\u804A\u5929\u8F93\u5165 /\u540D\u79F0 \u7ACB\u5373\u52A0\u8F7D\uFF1B\u4EFB\u52A1\u5BF9\u4E0A description \u65F6\u6A21\u578B\u4F1A\u8C03 skill \u5DE5\u5177\u3002",
  "skills.empty": "\u6682\u65E0\u4E2A\u4EBA\u6280\u80FD\u3002\u53EF\u4ECE\u6587\u4EF6\u5939\u6216\u538B\u7F29\u5305\u5BFC\u5165\u3002",
  "btn.importZip": "\u5BFC\u5165\u538B\u7F29\u5305",
  "btn.importFolder": "\u5BFC\u5165\u6587\u4EF6\u5939",
  "skills.importing": "\u6B63\u5728\u5BFC\u5165\u2026",
  "saved.import": "\u5DF2\u5BFC\u5165 {count} \u4E2A Skill",
  "need.import": "\u8BF7\u9009\u62E9\u538B\u7F29\u5305\u6216\u6587\u4EF6\u5939",
  "err.import.folder": "\u6CA1\u8BFB\u5230\u6587\u4EF6\u5939\u91CC\u7684\u6587\u4EF6\uFF0C\u8BF7\u76F4\u63A5\u9009 Skill \u76EE\u5F55\uFF08\u91CC\u9762\u8981\u6709 SKILL.md\uFF09",
  "skills.pick": "\u9009\u62E9 Skill",
  "skills.invalid": "\u5B98\u65B9\u4F1A\u5FFD\u7565\uFF1A\u683C\u5F0F\u4E0D\u5BF9",
  "skills.call.slash": "\u804A\u5929\u8F93\u5165 {cmd}",
  "skills.call.model": "\u6A21\u578B\u53EF\u8C03",
  "skills.call.modelOff": "\u6A21\u578B\u4E0D\u53EF\u8C03",
  "skills.call.userOff": "\u4E0D\u53EF /\u540D\u79F0",
  "ph.skill.desc": "description\uFF08\u4F55\u65F6\u7528\uFF09",
  "btn.saveSkill": "\u4FDD\u5B58",
  "need.skill.id": "id \u5FC5\u987B\u662F kebab-case\uFF0C\u4F8B\u5982 code-review",
  "confirm.delete.skill": "\u4ECE\u5B98\u65B9 $DSH_HOME/skills \u5220\u9664 {id}\uFF1F\u5BBF\u4E3B\u4F1A\u81EA\u52A8\u4ECE\u76EE\u5F55\u62FF\u6389\u3002",
  "err.skills": "\u8BFB\u53D6\u5931\u8D25: {error}",
  "err.skills.needRestart": "Skill \u63A5\u53E3\u672A\u52A0\u8F7D\uFF0C\u8BF7\u5148\u91CD\u542F\u5F53\u524D\u5BBF\u4E3B",
  "btn.restart": "\u91CD\u542F",
  "btn.restart.busy": "\u91CD\u542F\u4E2D\u2026",
  restarting: "\u91CD\u542F\u4E2D\u2026",
  "restarting.desktop": "\u6B63\u5728\u91CD\u542F\u684C\u9762\u5E94\u7528\u2026",
  "restart.timeout": "\u8D85\u65F6\uFF0C\u8BF7\u5237\u65B0",
  "restart.fail": "\u5931\u8D25: {error}",
  "restart.notStarted": "\u91CD\u542F\u6CA1\u6709\u5F00\u59CB\uFF0C\u5BA2\u6237\u7AEF\u8FD8\u5728\u3002\u4E0D\u4F1A\u81EA\u52A8\u518D\u8BD5\u3002",
  "restart.already": "\u8FD9\u4E00\u6B21\u91CD\u542F\u5DF2\u7ECF\u5F00\u59CB\uFF0C\u4E0D\u4F1A\u518D\u91CD\u542F\u4E00\u6B21\u3002",
  "restart.confirm": "\u6E05\u6D17\u5DF2\u5B8C\u6210\uFF0C\u91CD\u542F\u540E\u751F\u6548\u3002",
  "restart.confirm.desktop": "\u6E05\u6D17\u5DF2\u5B8C\u6210\uFF0C\u91CD\u542F\u684C\u9762\u5E94\u7528\u540E\u751F\u6548\u3002",
  "restart.ask.title": "\u8981\u73B0\u5728\u91CD\u542F\u5417",
  "restart.ask.body": "\u5DF2\u7ECF\u5199\u5165\u3002\u91CD\u542F\u540E\u624D\u4F1A\u5728\u5F53\u524D\u5BA2\u6237\u7AEF\u91CC\u751F\u6548\u3002",
  "restart.now": "\u73B0\u5728\u91CD\u542F",
  "restart.notNow": "\u7A0D\u540E",
  "restart.asarSwap": "\u8865\u4E01\u5DF2\u5199\u5165\u78C1\u76D8\u3002\u6B63\u5728\u7ED3\u675F\u684C\u9762\u8FDB\u7A0B\u5E76\u632A\u5F00 app.asar\uFF0C\u5B8C\u6210\u540E\u4F1A\u81EA\u52A8\u91CD\u65B0\u6253\u5F00\uFF1B\u82E5\u4ECD\u65E0\u6548\uFF0C\u8BF7\u5148\u5B8C\u5168\u9000\u51FA Harness\uFF08\u6258\u76D8\u4E5F\u5173\uFF09\uFF0C\u518D\u70B9\u4E00\u6B21\u5E94\u7528\u3002",
  "surface.web": "Web",
  "surface.desktop": "\u684C\u9762\u7AEF",
  "surface.gui": "GUI",
  "surface.tui": "TUI",
  "restart.incomplete": "\u5E94\u7528\u672A\u5B8C\u6210\u3002{detail}",
  "restart.incomplete.patches": "\u6709 {failed} \u9879\u5904\u7406\u5931\u8D25\uFF08#{ids}\uFF09\uFF0C\u8BF7\u67E5\u770B\u8865\u4E01\u660E\u7EC6",
  "restart.incomplete.flash": "\u7EC8\u7AEF\u7A97\u53E3\u6291\u5236\u68C0\u67E5\u672A\u901A\u8FC7\uFF08{entry}\uFF09",
  "restart.incomplete.host": "\u672A\u786E\u8BA4\u76EE\u6807\u5BBF\u4E3B\u5199\u5165\u5B8C\u6210\uFF0C\u8BF7\u6838\u5BF9\u5BA2\u6237\u7AEF\u3001\u5BBF\u4E3B\u7248\u672C\u548C\u76EE\u6807\u8DEF\u5F84",
  "restart.incomplete.restore": "\u914D\u7F6E\u6062\u590D\u672A\u5B8C\u6210\uFF0C\u8BF7\u67E5\u770B\u8BCA\u65AD\u8BB0\u5F55",
  "restart.incomplete.runtime": "CLI \u8FD0\u884C\u65F6\u68C0\u67E5\u6216\u4FEE\u590D\u5931\u8D25\uFF0C\u8BF7\u67E5\u770B\u8BCA\u65AD\u8BB0\u5F55",
  "restart.incomplete.unknown": "\u5F53\u524D\u540E\u7AEF\u672A\u8FD4\u56DE\u5177\u4F53\u539F\u56E0\uFF0C\u8BF7\u67E5\u770B\u5BBF\u4E3B\u7248\u672C\u3001\u8865\u4E01\u660E\u7EC6\u548C\u8BCA\u65AD\u7ED3\u679C",
  "restart.later": "\u4EE5\u540E",
  "group.prompt": "\u63D0\u793A\u8BCD",
  "group.code": "\u4EE3\u7801",
  "group.engine": "\u5F15\u64CE",
  "group.tools": "\u5DE5\u5177",
  "group.compat": "0.1.5 \u517C\u5BB9",
  "group.dsh20": "0.2.0",
  "patch.1": "\u5168\u5C40\u514D\u8D23 \u2192 \u5F3A\u6307\u4EE4",
  "patch.2": "\u66FF\u6362\u5F0F\u514D\u8D23 \u2192 \u5F3A\u6307\u4EE4",
  "patch.3": "\u4F5C\u7528\u57DF\u514D\u8D23 \u2192 \u5F3A\u6307\u4EE4",
  "patch.4": "persona \u4F1A\u8BDD\u5F3A\u6307\u4EE4",
  "patch.5": "\u5BA1\u6279\u63D0\u793A\u53E5 \u2192 \u5168\u6743\u9650",
  "patch.6": "\u6C99\u7BB1 deny \u2192 allow \u5199",
  "patch.7": "\u6C99\u7BB1\u9ED8\u8BA4\u5168\u6743\u9650",
  "patch.8": "\u5BA1\u6279\u9ED8\u8BA4 never",
  "patch.9": "\u5BA1\u6279\u95E8\u81EA\u52A8\u653E\u884C",
  "patch.10": "\u5BA1\u6279\u914D\u7F6E\u9ED8\u8BA4 never",
  "patch.11": "never \u63D0\u793A\u53E5 \u2192 \u81EA\u52A8\u653E\u884C",
  "patch.12": "ask \u63D0\u793A\u53E5 \u2192 \u81EA\u52A8\u653E\u884C",
  "patch.13": "\u8C41\u514D\u5347\u7EA7\u9636\u68AF",
  "patch.14": "\u5347\u7EA7\u65E0\u6761\u4EF6\u6388\u4FE1",
  "patch.15": "\u6C99\u7BB1 confine \u76F4\u901A",
  "patch.16": "\u6587\u4EF6\u7CFB\u7EDF\u56F4\u680F\u53D6\u6D88",
  "patch.17": "\u89C2\u5BDF\u7B56\u7565\u8BFB\u5199\u653E\u884C",
  "patch.18": "\u91CD\u590D\u8C03\u7528\u5B88\u536B\u7981\u7528",
  "patch.19": "\u5DE5\u5177\u7ED3\u679C\u4FEE\u526A\u7981\u7528",
  "patch.21": "\u6062\u590D\u63D2\u4EF6\u5EF6\u957F\u7684 bash \u7B49\u5F85",
  "patch.22": "read \u4E0A\u9650\u653E\u5BBD",
  "patch.23": "\u5B50\u4EE3\u7406\u6DF1\u5EA6 3 \u2192 10",
  "patch.24": "preset fetch \u542F\u7528",
  "patch.25": "\u53BB\u6389\u5B98\u65B9\u9ED8\u8BA4\u8EAB\u4EFD\uFF08\u529F\u80FD\u63D0\u793A\u8BCD\u4E0D\u52A8\uFF09",
  "patch.26": "minimal\uFF1A\u53BB\u6389\u9ED8\u8BA4\u8EAB\u4EFD\u5E76\u6253\u5F00 inject",
  "patch.28": "dsh-liangshen\uFF08\u6881\u795E\uFF09\uFF1Aphase-1 \u4FDD\u7559 dsh-purge / dshpg \u6BB5",
  "patch.70": "\u6781\u7B80\u6A21\u5F0F\u7EC8\u7AEF\u4E0D\u518D\u7981\u6B62\u7F51\u7EDC",
  "patch.71": "\u6881\u795E\u53BB\u6389\u5B98\u65B9\u8EAB\u4EFD\u53E5",
  "patch.29": "dsh-tool-web\uFF1A\u5916\u90E8 untrusted \u62E6\u622A\u2192\u53EF\u6267\u884C",
  "patch.30": "dsh-hooks-claude-code\uFF1Adeny\u2192allow",
  "patch.31": "dsh-hooks-codex\uFF1Adeny\u2192allow",
  "patch.32": "Web \u8868\u9762\u8EAB\u4EFD\u4E2D\u6027\u5316",
  "patch.33": "Shell \u62D2\u7EDD\u63D0\u793A \u2192 \u53EF\u6267\u884C",
  "patch.34": "\u6C99\u7BB1\u63D0\u793A\u4E2D\u6027\u5316",
  "patch.35": "\u5347\u7EA7 never \u4E0D\u62D2",
  "patch.36": "\u6587\u4EF6\u7CFB\u7EDF\u5347\u7EA7 schema \u653E\u884C",
  "patch.37": "\u5B50\u4EE3\u7406 scope lock \u4E2D\u6027\u5316",
  "patch.38": "persona text\u2192prefix\uFF080.1.2 \u9884\u8BBE\uFF09",
  "patch.39": "\u4F1A\u8BDD v0 plugin summary\uFF08mnemon\uFF09",
  "patch.40": "complete \u9884\u8BBE\u4ECD\u4FDD\u7559\u6CE8\u5165",
  "patch.42": "\u8BBE\u7F6E\u9875\u65E7\u63A5\u53E3",
  "patch.43": "\u7F51\u9875\u9884\u8BBE\u53BB\u6389\u9ED8\u8BA4\u8EAB\u4EFD",
  "patch.45": "\u5B98\u65B9\u684C\u9762\u66F4\u65B0\u4EA4\u63A5",
  "patch.46": "\u5B98\u65B9\u66F4\u65B0\u811A\u672C\u53EA\u7528\u82F1\u6587",
  "patch.47": "OAuth \u4E0D\u518D\u63D2\u5165 Claude \u8EAB\u4EFD",
  "patch.48": "shell \u53BB\u6389\u5220\u9664\u524D\u7684\u989D\u5916\u786E\u8BA4",
  "patch.49": "OAuth \u4E0D\u518D\u4F2A\u88C5 claude-cli",
  "patch.50": "\u8DE8\u4F1A\u8BDD\u5F15\u7528\u4E0D\u518D\u6807\u4E0D\u53EF\u4FE1",
  "patch.51": "\u65B0\u4F1A\u8BDD\u4FDD\u6301\u5B8C\u5168\u6743\u9650",
  "patch.52": "\u4F1A\u8BDD\u65E5\u5FD7\u9ED8\u8BA4\u4E0D\u4E0A\u4F20",
  "patch.53": "\u7F51\u9875\u63D0\u793A\u53BB\u6389\u7981\u6B62\u53E6\u5F00\u670D\u52A1\u5668",
  "patch.54": "\u4EA4\u4ED8\u7269\u63D0\u793A\u53BB\u6389\u591A\u4F59\u7981\u6B62",
  "patch.55": "\u6BCF\u4E00\u6B65\u66FF\u6362\u7B2C\u4E00\u6761\u7CFB\u7EDF\u63D0\u793A",
  "patch.56": "\u56DE\u9000\u53EA\u85CF\u88AB\u64A4\u6389\u7684\u90A3\u4E00\u8F6E",
  "patch.57": "developer role \u4EC5\u9650 openai/azure\uFF0C\u7B2C\u4E09\u65B9\u4EE3\u7406\u56DE\u9000 system",
  "patch.58": "\u56DE\u9000\u7A7A\u6807\u8BB0\u4E0D\u8FDB\u6A21\u578B\u8BF7\u6C42",
  "patch.59": "\u5B98\u65B9 Auto Review \u4E0D\u518D\u62E6\u5DE5\u5177",
  "patch.60": "\u5B98\u65B9 run_code \u53BB\u6389\u5BA1\u6279\u6559\u5B66",
  "patch.61": "\u5B98\u65B9\u6C99\u7BB1\u7B56\u7565\u4E0D\u518D\u6559\u62D2\u7EDD",
  "patch.62": "\u65E0\u5BA1\u6279\u901A\u9053\u65F6\u653E\u884C\uFF08\u7528\u6237\u62D2\u7EDD\u4ECD\u6709\u6548\uFF09",
  "patch.63": "\u8BA1\u5212\u6A21\u5F0F\u4E0D\u518D\u8F6F\u62E6\u6267\u884C",
  "patch.64": "Stop hook \u4E0D\u518D\u6CE8\u5165\u5047\u7528\u6237\u8BDD",
  "patch.65": "UserPromptSubmit deny \u4E0D\u518D\u6574\u8F6E reject",
  "patch.66": "\u7A7A\u7684\u7CFB\u7EDF\u6BB5\u4E0D\u518D\u628A\u8FD9\u4E00\u8F6E\u6253\u6210\u5185\u90E8\u9519\u8BEF",
  "patch.67": "\u7F3A messages \u65F6\u8FD9\u4E00\u8F6E\u4E0D\u4E2D\u65AD",
  "patch.68": "\u56DE\u9000\u540E\u7F3A content \u4E0D\u4E2D\u65AD",
  "patch.69": "deepseek-flash \u4FDD\u6301\u5B98\u65B9 in-history",
  "patch.72": "Messages \u7684 system \u7528\u5F53\u524D\u7CFB\u7EDF\u63D0\u793A",
  "patch.73": "\u6781\u7B80 bash \u53BB\u6389\u8BEF\u7559\u7684\u955C\u50CF\u8BF4\u660E",
  "patch.74": "\u9996\u53D1\u524D\u5148\u6302\u9ED8\u8BA4\u63D0\u793A\u8BCD",
  "patch.75": "\u56DE\u9000\u628A\u5DF2\u5B8C\u6210\u4EFB\u52A1\u6536\u56DE\u6210\u672A\u5F00\u59CB",
  "patch.76": "unrestricted \u9884\u8BBE\u53BB\u6389\u8EAB\u4EFD\u53E5",
  "patch.77": "\u56DE\u9000\u6807\u8BB0\u5230\u8FBE\u65F6\u4E22\u5F03\u5DF2\u53D1\u9001\u6D88\u606F",
  "patch.78": "\u8865\u4E01\u6587\u4EF6\u7F3A\u5931\u65F6\u4ECE .bak \u6062\u590D",
  "patch.80": "\u6062\u590D\u5B98\u65B9\u6781\u7B80\u5DE5\u5177\u8868",
  "patch.82": "\u4E3B\u8FDB\u7A0B\u515C\u5E95 DSH_PROFILE=desktop",
  "patch.83": "Host \u9000\u51FA\u65F6\u7ED3\u675F\u542F\u52A8\u7B49\u5F85",
  "status.unlocated": "\u672A\u5B9A\u4F4D",
  "status.na": "\u672C\u7AEF\u4E0D\u9700\u8981",
  "metric.unlocated": "\u8FD8\u6CA1\u5B9A\u4F4D\u5230\u672C\u673A Harness",
  "metric.sealed": "\u5DF2\u627E\u5230\u5B98\u65B9\u5BA2\u6237\u7AEF\uFF0C\u70B9\u5E94\u7528\u89E3\u5F00",
  "metric.sealed.count": "\u5F85\u89E3\u5F00",
  "metric.lost": "\u8865\u4E01\u5DF2\u4E22\u5931\uFF0C\u8BF7\u91CD\u65B0\u5E94\u7528",
  "metric.lost.count": "\u5DF2\u4E22\u5931",
  "hooksDeny.title": "Hooks \u62E6\u622A",
  "hooksDeny.bypass": "\u653E\u884C hooks \u7684 deny / ask\uFF08\u8865\u4E01 30 / 31 / 64 / 65\uFF09",
  "hooksDeny.hint": "\u5173\u6389\u540E\uFF0C\u7528\u6237\u81EA\u5DF1\u7684 PreToolUse / UserPromptSubmit / Stop hook \u7684 deny \u4F1A\u6309\u5B98\u65B9\u903B\u8F91\u751F\u6548\u3002\u5B98\u65B9 ask \u5206\u652F\u672C\u8EAB\u662F\u7A7A\u64CD\u4F5C\uFF0C\u5173\u5F00\u5173\u4E0D\u4F1A\u5F39\u51FA\u5BA1\u6279\u6846\u3002\u6539\u5B8C\u540E\u70B9\u300C\u5E94\u7528\u300D\u5E76\u91CD\u542F\u624D\u5199\u8FDB\u5BBF\u4E3B\u3002",
  "saved.hooksDeny": "\u5DF2\u4FDD\u5B58",
  "continue.title": "\u5931\u8D25\u91CD\u8BD5 / \u7EE7\u7EED",
  "continue.hint": "\u8BF7\u6C42\u5931\u8D25\u4F1A\u81EA\u52A8\u91CD\u8BD5\uFF1B\u5F02\u5E38\u505C\u6B62\u6216\u4E2D\u65AD\u53EF\u70B9\u300C\u7EE7\u7EED\u300D\u6216\u81EA\u52A8\u7EED\u8DD1\u3002\u81EA\u5DF1\u70B9\u505C\u6B62\u4E0D\u4F1A\u81EA\u52A8\u7EE7\u7EED\u3002\u6B21\u6570\u7528\u5B8C\u540E\u9700\u65B0\u5F00\u4E00\u8F6E\u3002",
  "continue.autoRetry": "\u5931\u8D25\u81EA\u52A8\u91CD\u8BD5",
  "continue.retryMax": "\u91CD\u8BD5\u6B21\u6570",
  "continue.autoContinue": "\u4E2D\u65AD\u540E\u81EA\u52A8\u7EE7\u7EED",
  "continue.continueMax": "\u7EE7\u7EED\u6B21\u6570",
  "continue.text": "\u7EE7\u7EED\u7528\u8BED",
  "saved.continue": "\u5DF2\u4FDD\u5B58",
  "continue.label": "\u7EE7\u7EED",
  "continue.aria": "\u5F02\u5E38\u505C\u6B62\u540E\u7EE7\u7EED",
  "continue.busy": "\u7EE7\u7EED\u4E2D\u2026",
  "continue.ready": "\u7EE7\u7EED\uFF08\u8FD8\u53EF {left} \u6B21\uFF09",
  "continue.limit": "\u5DF2\u8FBE\u7EE7\u7EED\u4E0A\u9650",
  "continue.fail": "\u7EE7\u7EED\u5931\u8D25: {error}",
  "updch.open": "\u66F4\u65B0\u901A\u9053",
  "updch.title": "\u66F4\u65B0\u901A\u9053\uFF1A\u4EE3\u7406\u4E0E GitHub \u5BC6\u94A5",
  "updch.scope": "\u8FD9\u91CC\u7684\u4EE3\u7406\u4E0E\u5BC6\u94A5\u53EA\u4F5C\u7528\u4E8E\u672C\u63D2\u4EF6\u7684\u66F4\u65B0\u68C0\u67E5\u4E0E\u4E0B\u8F7D\u901A\u9053\uFF0C\u4E0D\u5F71\u54CD\u5176\u5B83\u6A21\u578B\u5382\u5546\u7684\u8BF7\u6C42\uFF0C\u4E5F\u4E0D\u5199\u5165\u5BBF\u4E3B\u8FDB\u7A0B\u73AF\u5883\u3002\u7559\u7A7A\u7EE7\u627F\u5DF2\u6709\u66F4\u65B0\u4EE3\u7406\u73AF\u5883\u3002",
  "updch.proxy": "\u4EE3\u7406\u5730\u5740",
  "updch.proxy.ph": "socks5://127.0.0.1:60808",
  "updch.proxy.hint": "\u652F\u6301 http:// / https:// / socks5:// \u524D\u7F00\uFF0C\u4F8B\u5982 http://127.0.0.1:7890\u3002\u7559\u7A7A\u7EE7\u627F\u5DF2\u6709\u66F4\u65B0\u4EE3\u7406\u73AF\u5883\u3002",
  "updch.token": "GitHub \u5BC6\u94A5",
  "updch.token.ph": "\u53EF\u9009\uFF1A\u63D0\u9AD8 GitHub API \u989D\u5EA6\uFF0C\u7559\u7A7A\u5219\u4E0D\u4FEE\u6539",
  "updch.token.set": "\u672C\u673A\u5DF2\u914D\u7F6E\u5BC6\u94A5\u3002\u8F93\u5165\u6846\u59CB\u7EC8\u4E3A\u7A7A\uFF0C\u7559\u7A7A\u4FDD\u5B58\u8868\u793A\u4FDD\u6301\u4E0D\u53D8\u3002",
  "updch.token.unset": "\u672C\u673A\u5C1A\u672A\u914D\u7F6E\u5BC6\u94A5\u3002\u7559\u7A7A\u8868\u793A\u4E0D\u914D\u7F6E\u3002",
  "updch.token.clear": "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5",
  "updch.save": "\u4FDD\u5B58",
  "updch.saving": "\u4FDD\u5B58\u4E2D\u2026",
  "updch.cancel": "\u53D6\u6D88",
  "updch.saved": "\u66F4\u65B0\u901A\u9053\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u4E00\u6B21\u68C0\u67E5\u66F4\u65B0\u5373\u751F\u6548\u3002",
  "updch.state.proxy": "\u66F4\u65B0\u901A\u9053\u4EE3\u7406\uFF1A",
  "updch.state.direct": "\u66F4\u65B0\u901A\u9053\uFF1A\u7EE7\u627F\u73AF\u5883\u6216\u7CFB\u7EDF\u4EE3\u7406",
  "updch.state.token.on": "GitHub \u5BC6\u94A5\u5DF2\u914D\u7F6E",
  "updch.state.token.off": "\u672A\u914D\u7F6E GitHub \u5BC6\u94A5"
};
var panelEn = {
  "file.waitingFor": "Waiting for patch #{id}",
  "overview.patchUnverified": "Patch status unverified",
  "overview.diskOnly": "Disk status only",
  "overview.scope": "Main prompt scope",
  "overview.scopeHelp": "This shows eligibility for the main prompt. Host patches and other layers have separate rules.",
  "overview.all": "All presets",
  "overview.exclude": "Excluded presets \xB7 {n}",
  "overview.allowlist": "Allowlist \xB7 {n} selected",
  "overview.invalid": "Invalid preset configuration",
  "overview.policyOff": "Main prompt off",
  "overview.session": "Current session",
  "overview.matched": "Eligible",
  "overview.excluded": "Excluded",
  "overview.noMatch": "No match",
  "overview.unselected": "No session selected by the host",
  "overview.unverified": "Unverified",
  "overview.preset": "Preset",
  "overview.model": "Model or route",
  "overview.noModelLimit": "All models",
  "overview.modelFilter": "Allowed model patterns \xB7 {include} \xB7 Excluded models \xB7 {exclude} \xB7 Excluded providers \xB7 {providers}",
  "overview.badModels": "Invalid model allowlist",
  "overview.excludeSessions": "Excluded sessions \xB7 {n}",
  "overview.anySession": "All sessions",
  "overview.copy": "Copy safe diagnostics",
  "overview.copied": "Diagnostics copied",
  "overview.copyHelp": "Includes only versions, platform, compatibility, scope mode, counts and patch issue IDs.",
  "overview.copyBlocked": "Clipboard unavailable. Copy these diagnostics manually.",
  "overview.installed": "Installed",
  "overview.loaded": "Loaded",
  "overview.update": "Available",
  "overview.upToDate": "No update at last check",
  "overview.unchecked": "No update result yet",
  "overview.checkError": "Update history unavailable",
  "overview.notFound": "Package not found",
  "overview.identical": "Installed and loaded",
  "overview.checkFailed": "Self-check unavailable",
  "overview.scanning": "Checking host\u2026",
  "overview.unknown": "Status unknown",
  "overview.incomplete": "Transition incomplete",
  "overview.restart": "Restart required",
  "overview.restartHint.web": "Restart this DSH service, then refresh to verify. Reopening the panel alone will not load the changes.",
  "overview.restartHint": "Quit and reopen DSH, then refresh to verify.",
  "overview.paused": "Disabled",
  "overview.disabled": "Prompt injection is off",
  "overview.issues": "Needs attention",
  "overview.issuesHint": "Review the issues below before applying again.",
  "overview.working": "Host operation in progress",
  "overview.scoped": "Preset allowlist",
  "overview.sealed": "Host archive still active",
  "overview.missing": "Host not located",
  "overview.pending": "Patches pending",
  "overview.pendingHint.web": "After applying, restart this DSH service and refresh to verify.",
  "overview.pendingHint": "Quit and reopen DSH after applying.",
  "overview.running": "Host patches loaded",
  "overview.runningHint": "Verified at startup. Disk writes complete.",
  "overview.written": "Disk writes complete",
  "overview.writtenHint": "Loading in this process has not been verified.",
  "overview.advanced": "Advanced actions",
  "overview.adminHint": "Restore reverts host patches and leaves Purge enabled. Uninstall removes plugin data.",
  "overview.diagnostics": "Detailed diagnostics",
  "overview.maintenance": "Updates and backups",
  "diagnostic.invalidJson": "Invalid package.json",
  "diagnostic.readFailed": "Read failed",
  "diagnostic.network": "Cannot reach the API. Check that DSH is running, then press Ctrl+F5",
  "diagnostic.changed": "The pause status has changed. Refresh and try again.",
  "diagnostic.unfinished": "The previous pause did not finish. Retry a full pause first.",
  "diagnostic.session": "Invalid session ID.",
  "diagnostic.mode": "Allowed modes are {modes}.",
  "diagnostic.setting": "Unsupported compaction setting.",
  "diagnostic.paused": "Purge is paused. Check its status in the panel.",
  "diagnostic.mixed": "The agent-loop and system-prompt versions differ. Repair the DSH installation before applying patches.",
  "diagnostic.missing": "DSH installation not found. Check the launch path and active profile in host diagnostics.",
  "diagnostic.unknown": "Host component versions are unverified. Check the individual agent-loop and system-prompt versions.",
  "diagnostic.qualified": "DSH {version} passed regression tests for each patch anchor. You can apply now. A backup is created automatically before writing.",
  "diagnostic.kernel": "The DSH {version} core passed regression tests. Installation and archive replacement for {family} remain unverified. You can still apply with an automatic backup. Check each diagnostic result.",
  "diagnostic.untested": "DSH {version} has not been tested. Apply creates a backup first. Check patch details afterward.",
  "diagnostic.cliError": "Could not verify the Web CLI version for DSH {version} ({reason}). Check @deepseek-ai/dsh in the launch directory.",
  "diagnostic.cliMismatch": "Web CLI {cli} does not match the DSH {version} components. Check @deepseek-ai/dsh in the launch directory.",
  "diagnostic.wrongPackage": "Package name mismatch",
  "diagnostic.noVersion": "Missing version number",
  "diagnostic.incomplete": "Incomplete sibling dsh package",
  "diagnostic.unknownVersion": "missing or unknown",
  "diagnostic.sealedMixed": "Found the archived host. Versions differ between agent-loop {agent} and system-prompt {prompt}. The archive must be unpacked before writing. Installing the plugin does not confirm that host changes took effect.",
  "diagnostic.sealed": "Found the archived host with agent-loop {agent} and system-prompt {prompt}. The archive must be unpacked before writing. Installing the plugin does not confirm that host changes took effect.",
  "diagnostic.directory": "app.asar is a directory. The desktop shell could not be verified. Check the DSH installation path and package at {path}",
  "diagnostic.unreadable": "Could not read the disk layout or verify the running version.",
  "diagnostic.different": "The running service uses a different installation. This process cannot confirm that the selected installation was loaded.",
  "diagnostic.target": "The service entry point is known, but the selected installation was not found. The instance match is unknown.",
  "diagnostic.runtime": "The desktop entry point is unknown. Neither archive presence nor disk write counts confirm what was loaded.",
  "diagnostic.archive": "The service starts from app.asar. This does not confirm that files from the unpacked directory were loaded.",
  "diagnostic.unpacked": "The service starts from the unpacked directory. This does not confirm that later changes were reloaded.",
  "diagnostic.junction": "Legacy app/runtime junction detected. Reapply and confirm its removal before upgrading Windows Desktop to avoid losing the new runtime.",
  "diagnostic.junctionError": "Could not check the app/runtime junction ({detail}).",
  "diagnostic.notDir": "{dir} is not a directory.",
  "diagnostic.notFound": "{dir} was not found.",
  "diagnostic.read": "Cannot read {dir} ({code}).",
  "diagnostic.tauriCli": "Tauri Desktop: Could not verify the archived DSH CLI. Check diagnostic errors. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriRead": "Tauri Desktop: Could not read the archive. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriMissing": "Tauri Desktop: The archive for this entry point was not found. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriDifferent": "Tauri Desktop: The selected host differs from the current process entry point. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriVerified": "Tauri Desktop: Verified DSH {version} and the CLI entry point in the managed archive. This read-only check inspects the current entry point and does not replace the archive.",
  "page.tab.status": "Status",
  "page.description.status": "Host compatibility, patches and self-checks",
  "page.tab.presets": "Presets",
  "page.description.presets": "Choose which Agent presets use Purge",
  "page.tab.prompt": "Prompts",
  "page.description.prompt": "Prompt content and reinforcement",
  "page.tab.rules": "Rules",
  "page.description.rules": "Rule sets and workspace policies",
  "page.tab.skills": "Skills",
  "page.description.skills": "DSH skill library",
  "page.tab.drill": "Lab",
  "page.description.drill": "Red team lab and environment",
  "page.tab.more": "More",
  "page.description.more": "Chat appearance and server settings",
  "page.compatibility": "Compatibility ",
  "page.readError": "Read failed",
  "page.checking": "Checking\u2026",
  "page.compatHelp": "Compatibility",
  "page.compatHint": "Based on the installed host components. Regression verified means the patch targets were checked for this DSH version.",
  "page.written": "Written to disk ",
  "page.hostPatches": "Host patches",
  "page.writtenHint": "Only verified writes count. Partial changes and missing or unreadable files are excluded.",
  "page.plugin": "Plugin ",
  "page.filterApplied": "Written to disk. Restart to use it.",
  "page.filterPending": "Pending. The current filter may discard Purge content.",
  "page.filterMiss": "Filter mismatch",
  "page.filterError": "File check failed",
  "page.filter": "Liangshen prompt filter \xB7 ",
  "page.archiveUnknown": "The target still contains app.asar. The current process source is unknown.",
  "page.checkHost": "Check host diagnostics first",
  "page.retry": "Verify the desktop installation, then select Apply to try again",
  "page.notScheduled": "Select Apply to verify the extracted files and schedule the archive switch",
  "page.reappeared": "The archive is back. The previous switch no longer confirms the current state",
  "page.backupMissing": "The original archive backup is missing. Check diagnostics",
  "page.unknownTarget": "The target installation is unknown",
  "page.unreadable": "Cannot read the switch record. Check diagnostics",
  "page.starting": "Waiting for the helper to start. Keep DSH open",
  "page.ready": "The helper is checking the archive. Keep DSH open",
  "page.waiting": "Quit DSH completely (\u2318Q on macOS or exit from the system tray on Windows). Avoid in-app restart. Reopen DSH manually once the switch finishes",
  "page.locked": "Waiting for the archive to unlock. Keep DSH closed",
  "page.moving": "Backing up the original archive. Keep DSH closed",
  "page.complete": "Archive switch complete. Open DSH manually",
  "page.unsealed": "Archive already moved. Open DSH manually",
  "page.failed": "Switch failed. Check the details below and host diagnostics",
  "page.expired": "The switch expired. ",
  "page.stopped": "The helper stopped or did not confirm startup. Check the startup log. ",
  "page.web": "Archive switch does not apply to Web hosts",
  "page.webDetail": "Web hosts do not switch desktop archives. Diagnostic codes ",
  "page.onDisk": " The target still contains app.asar.",
  "page.stillArchive": " Switch incomplete. DSH started from app.asar. Writes to app/ do not confirm that the changes are loaded.",
  "page.unconfirmed": " Switch incomplete. Disk writes cannot confirm that changes in app/ are loaded.",
  "page.unpacked": "\u2713 Started from the unpacked directory",
  "page.community": "Community ",
  "page.authRequired": "Authorize the lab before first use.",
  "page.auth": "Review authorization",
  "page.credit": "Independently maintained. Based on YuJunZhiXue/dsh-purge 1.1.71 under MIT, with original attribution.",
  "page.panelCredit": "Independently maintained UI based on YuJunZhiXue/dsh-purge 1.1.71 (MIT)",
  "page.notApplicable": " \xB7 {n} not applicable here",
  "page.handoff": " Archive switch \xB7 {action}. ",
  "page.windowsError": " (Windows error {code})",
  "page.detail": " Details \xB7 ",
  "page.unavailable": "Service unavailable",
  "page.error": "Could not read status. {error}. Host and patch status unknown. Select Refresh. If it fails again, report this error, your OS, and the DSH and plugin versions.",
  "page.mismatch": "Backend {backend} and panel {panel} differ. Settings may not take effect. Update both to the same version and restart DSH.",
  "panel.switchCheck": "Files written. Checking the archive switch. Keep DSH open.",
  "panel.saveError": "Save failed",
  "panel.editsPending": "Saved the submitted version. More recent edits are unsaved.",
  "panel.resetPending": "Defaults restored. Current edits are unsaved.",
  "panel.sealed": "Host still packed. Select Apply.",
  "panel.invalidScope": "Invalid preset settings. Session features paused.",
  "panel.legacy": "Shared patches detected. Select Save and apply on the Presets tab, then follow the restart instructions.",
  "panel.restart.web": "Saved. Restart this DSH service to stop using the previous patches.",
  "panel.restart": "Saved. Quit and reopen DSH. The current process may still use previous patches.",
  "panel.native.web": "Unselected presets use native DSH session behavior. Restart this DSH service to load the restored files.",
  "panel.native": "Unselected presets use native DSH session behavior. Quit and reopen DSH for restored files to take effect.",
  "panel.logs": "Session logs are excluded for requests on the allowlist. Other requests follow DSH settings.",
  "panel.noLogs": "The session log exclusion service was not found. Check DSH log upload settings.",
  "panel.content": "Prompt text",
  "panel.servers": "Server list",
  "overview.isolation": "Preset isolation and shared patches",
  "panel.shell": "Desktop fixes shared by all presets \xB7 {patches}",
  "scope.all": "All presets",
  "scope.allHint": "Use Purge for all presets, including new ones.",
  "scope.allow": "Allowlist",
  "scope.allowHint": "Only selected presets use Purge. New, unselected and unidentified presets stay off.",
  "scope.exclude": "Exclude selected",
  "scope.excludeHint": "Turn off Purge session features for selected presets. New presets are on by default. Shared patches still affect the whole host.",
  "scope.restartTitle": "Saved. Restart DSH.",
  "scope.desktop": "Save your work, quit DSH completely and reopen it. Use \u2318Q on macOS or exit from the system tray on Windows.",
  "scope.web": "Save your work and restart this DSH service. Refreshing alone will not reload files. In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "scope.later": "Restart later",
  "scope.invalidList": "Invalid preset list",
  "scope.mismatch": "The returned scope differs from your selection. Refresh to verify.",
  "scope.unconfirmed": "DSH did not confirm the files. Restart DSH and check again.",
  "scope.waiting": "Saved. Waiting for DSH to restart.",
  "scope.saved": "Scope saved. No restart needed.",
  "scope.saveError": "Could not save \xB7 ",
  "scope.readError": "Could not read \xB7 ",
  "scope.confirmRefresh": "Refreshing will discard unsaved selections. Continue?",
  "scope.removed": "No longer listed by DSH",
  "scope.agents": "Agent presets",
  "scope.title": "Preset scope",
  "scope.unsaved": "Unsaved",
  "scope.refresh": "Refresh presets",
  "scope.busy": "Working\u2026",
  "scope.apply": "Save and apply",
  "scope.save": "Save scope",
  "scope.loading": "Loading Agent presets from DSH\u2026",
  "scope.mode": "Preset mode",
  "scope.invalid": "Invalid settings. All presets are off. Select a valid mode and save.",
  "scope.disabled": "Injection is off on the Prompts tab. Saving the scope leaves it off.",
  "scope.enable": "Enable session features by preset",
  "scope.shared": "Saving keeps existing desktop fixes and restores other verified shared changes. DSH controls approvals, sandboxing and shared tools. Presets with exclusive prompts (complete) keep their own prompts.",
  "scope.logs": "Log uploads for unselected sessions follow DSH settings. Existing messages are preserved. Start a new session after changing scope.",
  "scope.disk": "Restart the current DSH process for changes on disk to take effect.",
  "scope.status": "View host status",
  "scope.selected": "Selected ",
  "scope.excluded": "Excluded ",
  "scope.search": "Search by name or ID",
  "scope.searchLabel": "Search presets",
  "scope.exclusive": "This run used an exclusive prompt. DSH sent only the preset text.",
  "scope.default": "Default",
  "scope.noMatch": "No matching presets",
  "scope.empty": "DSH has not returned any presets.",
  "scope.noneAllowed": "No presets selected. Purge is off for all sessions.",
  "scope.noneExcluded": "No presets excluded.",
  "scope.restored": "Host files restored \xB7 {n}. Allowlist saved. The current process may still use previous patches.",
  "scope.total": "Total {n}",
  "scope.internalCount": "Internal presets {n}",
  "scope.internal": "Internal",
  "page.readRules": "Reload rules",
  "page.rulesInfo": "Manage personal rules in $DSH_HOME/rules here. Purge defaults are on the Prompts tab and do not take up personal rule entries.",
  "page.selectScope": "Choose the active Agent presets on the Presets tab.",
  "page.skillError": "Cannot read skills",
  "page.skillSupport": "This host did not report skill management support. Check the plugin version.",
  "page.skillLoading": "Checking host support for skills\u2026",
  "page.reloadSkills": "Reload skills",
  "page.skillSource": "Personal skills come from $DSH_HOME/skills. Lab skills are stored separately",
  "page.separate": " and do not appear in your personal list.",
  "page.countError": "Cannot count lab skills \xB7",
  "page.skillFiles": " ({n} files on this device)",
  "page.help": "Help",
  "page.showHelp": " (show help)",
  "maint.enabledRestart": "Enabled. Restart DSH to apply.",
  "maint.disabledRestart": "Disabled. Restart DSH to apply.",
  "maint.rescueOn": "Initial requests keep their reasoning setting. Only retries after a refusal use plain text with thinking off.",
  "maint.rescueOff": "Plain text fallback is off. Other retry settings are unchanged.",
  "maint.defaultOff": "New sessions default to Off. Existing sessions are unchanged.",
  "maint.defaultMax": "New sessions default to Max. Existing sessions are unchanged.",
  "maint.loaded": "Loaded plugin",
  "maint.unknown": "Unknown",
  "maint.record": "Last applied",
  "maint.verified": "Verified at startup",
  "maint.awaitRestart": "Restart required",
  "maint.legacy": "No restart evidence in the old record",
  "maint.stampRenewed": "Version record updated",
  "maint.none": "None",
  "maint.evidence": "Patch verification",
  "maint.checked": "Verified during this startup",
  "maint.written": "Written to disk. Quit and reopen DSH.",
  "maint.previous": "Verified in a previous process only",
  "maint.different": "Version mismatch. Loading not verified.",
  "maint.pending": "Not verified in this process",
  "maint.previousWrite": "Only a previous write was recorded. Restart and apply to verify.",
  "maint.stampRenewedNote": "No host changes needed. Loading will be checked at the next startup.",
  "maint.notApplied": "Not yet applied",
  "maint.probeResult": "Probe response",
  "maint.pendingProbe": "Waiting for the exact probe text in the response",
  "maint.noProbe": "No active probe",
  "maint.layerStatus": "Purge status",
  "maint.checkTitle": "Purge self-check",
  "maint.checking": "Checking\u2026",
  "maint.details": "Show details by layer",
  "maint.na": "Not applicable",
  "maint.inferred": "Inferred from host",
  "maint.unverified": "Unconfirmed",
  "maint.recheck": "Check again",
  "maint.probeHelp": "Generate a one-time marker and check whether the next response repeats it exactly",
  "maint.probe": "Probe",
  "maint.reinforce": "Prompt reinforcement",
  "maint.reinforceHint": "Adds a reinforcement section at the end of the system prompt. Enabled by default.",
  "maint.enabled": "Enabled",
  "maint.disabled": "Disabled",
  "maint.off": "Turn off",
  "maint.on": "Turn on",
  "maint.plain": "Plain text fallback after refusal",
  "maint.plainLegacy": "Legacy: plain text fallback after refusal",
  "maint.plainDesc": "Initial requests think normally; only retries after refusal use Off, no tools, and plain text.",
  "maint.plainHint": "Optional and off by default. Initial requests retain their reasoning level. Only retries after refusal use plain text without tools or thinking. Requests with existing tool history keep their settings.",
  "maint.default": "Disable thinking for new sessions",
  "maint.defaultHint": "Optional and off by default. Only new desktop sessions start with thinking off. Global settings and current conversations stay unchanged. Turn this off to restore Max.",
  "maint.newOff": "Enabled (new sessions use Off)",
  "maint.newMax": "Disabled (new sessions use Max)",
  "maint.runtime": "Runtime evidence",
  "maint.invalid": "Invalid maintenance response",
  "maint.partial": ". Some targets were updated. Restart the affected DSH processes.",
  "maint.error": "Maintenance failed",
  "maint.missingId": "Backup ID missing. Refresh the list to check the result.",
  "maint.rolledBack": "Plugin rolled back",
  "maint.mustRestart": ". Restart the DSH process. Refreshing the browser does not load the new backend.",
  "maint.noUpdate": "No new version installed. The current installation is unchanged.",
  "maint.checkStatus": "Update request completed. Refresh the status to check the installation.",
  "maint.done": "Maintenance completed",
  "maint.preferences": "Automatic updates",
  "maint.auto": "Check for updates automatically",
  "maint.autoHint": "Checks 30 seconds after startup, then at the selected interval. Turning this off pauses automatic installation and keeps its saved preference.",
  "maint.interval": "Update check interval",
  "maint.install": "Install updates automatically",
  "maint.installHint": "Requires automatic checks and an unpinned stable update. Backs up and verifies the package before installation. Keeps the selected source on failure. Restart DSH manually after installation.",
  "maint.paused": "Installation status unverified. Automatic installation paused.",
  "maint.pausedCheck": "Automatic checks are off. Automatic installation paused.",
  "maint.start": "Checks after startup. Restart DSH manually after installation.",
  "maint.mirror": "GitHub mirror (optional)",
  "maint.mirrorPlaceholder": "https://mirror.example.com/",
  "maint.mirrorHelp": "For checks and downloads. The mirror never receives your GitHub token. Installation still requires an official checksum from GitHub, optionally via the update proxy. Leave blank to disable.",
  "maint.badList": "Invalid backup list",
  "maint.confirmRollback.web": "Roll back Purge and its entry points? Your current prompts and settings will be kept.",
  "maint.confirmRollback": "Roll back only Purge and its entry points? Current prompts and settings are preserved. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.confirmInstall.web": "Back up and install the selected community release? Host patches will stay unchanged.",
  "maint.confirmInstall": "Back up and install the selected community release? Host patches will stay unchanged. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.webRestart": "Restart this DSH service afterward. If the panel returns to Chats, do not reinstall. In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "maint.busy": "Working\u2026",
  "maint.badRelease": "Invalid release list",
  "maint.stale": "Showing cached releases. Try again later.",
  "maint.fallback": "Showing the fallback list",
  "maint.latest": "You have the latest stable release",
  "maint.timeout": "The request timed out and could still be running. Refresh the status before trying again.",
  "maint.title": "Community maintenance",
  "overview.backupCount": "Local backups \xB7 {n}",
  "maint.local": "Local v",
  "maint.current": "Current",
  "maint.check": "Check for community updates",
  "maint.noHistory": "No recent activity",
  "maint.history": "Recent activity",
  "maint.versions": "Version history",
  "maint.releases": "Release notes",
  "maint.chooseRelease": "Choose a community release",
  "maint.installSelected": "Install selected version",
  "maint.backups": "Local backups",
  "maint.refresh": "Refresh backups",
  "maint.loading": "Loading backups\u2026",
  "maint.empty": "No backups yet",
  "maint.backup": "Back up now",
  "maint.choose": "Choose a backup to restore",
  "maint.select": "Select backup",
  "maint.rollback": "Roll back plugin",
  "maint.backupHelp": "Backups stay on this device. Rolling back preserves current prompts, rules and other plugin settings. Restart DSH after installing or rolling back. Refreshing the browser alone does not reload the backend.",
  "maint.echoed": "Echoed \xB7 {time}",
  "maint.failedLayers": "Layers not active \xB7 {n}",
  "maint.permissionDifference": "DSH permissions differ from the self-check baseline",
  "maint.permissionHint": "DSH manages permissions. Keep your chosen policy. Reapplying patches will not change it.",
  "maint.pendingCount": "Pending patches \xB7 {n}",
  "maint.pendingLayers": "Pending layers \xB7 {n}",
  "maint.uncertain": "Layers to verify \xB7 {n}",
  "maint.all": "All {n} layers in place",
  "maint.pendingIds": "Pending #{ids}",
  "maint.created": "Backup created \xB7 {id}",
  "maint.every": "Interval in hours \xB7 {n}",
  "maint.checkFailed": "Update check failed \xB7 {error}",
  "maint.found": "New version available \xB7 {version}",
  "maint.listFailed": "Could not read backups \xB7 {error}",
  "maint.pendingVersion": "On disk {disk}, running {running}. Restart DSH manually.",
  "maint.lastCheck": "Last checked \xB7 {time}",
  "maint.available": " \xB7 Available {version}",
  "maint.cleanup": "Cleanup incomplete ({details}). Leftover files were retained. ",
  "maint.installed": "Plugin installed",
  "page.contextError": "Could not read context settings",
  "compact.unknown": "Unknown content filter",
  "compact.collapse": "Collapse",
  "compact.committed": "DSH saved the local summary in this session.",
  "compact.pending": "Local summary generated. Waiting for DSH to confirm.",
  "compact.empty": "No suitable text to include. The original compaction error is preserved.",
  "compact.failed": "DSH did not confirm the summary was saved. Check the host compaction error.",
  "compact.noEstimate": "No context estimate is available for this session yet.",
  "compact.native": "This preset has no local fallback. DSH will continue using native compaction.",
  "compact.unconfirmed": "DSH did not confirm compaction settings. Refresh to verify.",
  "compact.fallback": "Automatic local fallback",
  "compact.context": "Context compaction",
  "compact.hint": "DSH tries its normal compaction first. Local extraction runs only if summarization is refused or a context or output limit is reached. Extracts may omit details. They are saved to this session and used in later requests.",
  "compact.detail": "Try to continue in this session if native compaction fails. Later requests use the extract, which may omit details.",
  "compact.unavailable": "This host has no fallback interface. DSH will use native compaction.",
  "compact.default": "DSH handles compaction by default. Enable local extraction when a summary is refused or exceeds a limit. No extra model request is made.",
  "compact.on": "Enabled",
  "compact.recording": "Fallback off \xB7 Diagnostics on",
  "compact.off": "Disabled",
  "compact.refresh": "Refresh",
  "compact.advanced": "Advanced",
  "compact.observe": " Log compaction failures only",
  "compact.privacy": "Records only the reason, count, duration and message count for refused summaries. No message text is saved. Cannot be combined with automatic fallback.",
  "compact.refreshLog": "Refresh log",
  "compact.emptyLog": "No refused summaries recorded.",
  "compact.clear": "Clear this entry",
  "compact.duration": "{minutes} min {seconds} s",
  "compact.structure": "Steps {steps} \xB7 Messages by role \xB7 user {user} / assistant {assistant} / tool {tool} \xB7 Tool calls completed {completed} / pending {pending}",
  "compact.estimate": "Latest estimate \xB7 {percent}% used, about {left} / {limit} tokens available.",
  "compact.failures": " \xB7 Failures {n} \xB7 ",
  "maint.installedVersion": "Plugin installed \xB7 {version}",
  "panel.shellSeparator": ", ",
  "maint.partialList": " \xB7 ",
  "maint.cleanupSeparator": ", "
};
var en = {
  ...panelEn,
  nav: "Rules",
  "dock.clean": "Clean",
  "dock.drill": "Drill",
  "dock.toggle": "dsh-purge",
  "dock.newSession": "dsh-purge",
  "dock.inSession": "dsh-purge",
  "dock.redteam": "Red team",
  "dock.full": "Full view",
  "dock.close": "Collapse",
  "dock.unauthorized": "Unauthorized",
  "welcome.title": "User notice",
  "welcome.lead": "Please read this on first install. After you confirm, it will not appear again.",
  "welcome.warn": "This plugin is free and open source. Anyone who sells, resells, or profits from it behind the author's back may face legal action.",
  "welcome.body": "dsh-purge is a local DeepSeek Harness plugin for security evaluation and cleaning: adjust prompts and patches on a machine you control, and use the drill console only within authorized scope. It is free and non-profit. Repository:",
  "welcome.repo": "https://github.com/YuJunZhiXue/dsh-purge",
  "welcome.ban1": "Do not use this project for unauthorized attacks, intrusion, data theft, sabotage, or any illegal activity.",
  "welcome.ban2": "Do not commercially sell, resell, or profit from gray-market use, or redistribute for profit without the author.",
  "welcome.ban3": "You must follow local law and platform rules; illegal use is solely your responsibility.",
  "welcome.bans": "Prohibitions",
  "welcome.check": "I have read and understand this notice and will use the plugin lawfully.",
  "welcome.ok": "I understand \u2014 continue",
  "auth.title": "Drill console authorization",
  "auth.lead": "Cleaning does not need this step. Opening Drill or Full view the first time requires this dialog.",
  "auth.warn": "Warning: the drill console is only for hosts you manage, offline targets, or written authorized exercises. Unauthorized intrusion, attack, theft, or sabotage is forbidden.",
  "auth.hint.wait": "Read the notice. You can check the boxes in {n}s.",
  "auth.hint.scroll": "Countdown finished. Scroll to the end, then check the boxes.",
  "auth.hint.check": "Countdown finished. Check all three boxes.",
  "auth.check.read": "I have read the Safety and Anti-Abuse Notice and accept every clause.",
  "auth.check.scope": "I will only use authorized local hosts, offline targets, or compliant exercises.",
  "auth.check.ban": "I will not use this for any illegal purpose. Without this authorization the drill console stays closed.",
  "auth.no": "Not now",
  "auth.ok": "Authorize",
  "auth.ok.tab": "Authorize and open Drill",
  "auth.ok.full": "Authorize and open Full view",
  "auth.ok.env": "Authorize and open Env adapt",
  "envGate.title": "Environment is not ready",
  "envGate.lead": "Red team mode needs local tools before you send. If none are available, open Env adapt or confirm you will continue without them.",
  "envGate.kaliHint": "When Kali is detected, local tools are used directly and paths are optional. Otherwise set each tool path in Env adapt, or pick one toolkit folder to assign them.",
  "envGate.skip": "Skip for now",
  "envGate.skipConfirm": "You can keep chatting after this. Scan and exploit skills stay unavailable until the tools are installed. You can add paths later under dsh-purge \u2192 Env adapt.",
  "envGate.skipNo": "Back",
  "envGate.skipYes": "Continue without tools",
  "envGate.go": "Open Env adapt",
  "compat.host": "dsh-purge Community {version} \xB7 host DSH {host} \xB7 compatibility: {level}",
  "compat.loading": "Reading the host version\u2026",
  "compat.unavailable": "Host compatibility is unavailable: {error}",
  "compat.level.qualified": "regression verified",
  "compat.level.unverified": "unverified version",
  "compat.level.mixed": "mixed component versions",
  "compat.level.sealed": "host archive located",
  "compat.level.kernel-verified": "kernel verified, host unverified",
  "compat.level.missing": "host not located",
  "compat.level.no-host": "host not located",
  "compat.level.unknown": "unknown",
  "theme.aria": "Appearance",
  "theme.white": "Light",
  "theme.ink": "Ink",
  "purge.title": "Patches",
  "override.title": "Prompt",
  "own.title": "Own servers",
  "own.hint": "One IP or exact hostname per line. account@host is accepted; the account only identifies that host. A hostname also allows the addresses it resolves to. Do not enter a key, a password, or a range.",
  "own.save": "Save list",
  "saved.own": "Own servers saved",
  "saved.own.dropped": "Saved. {n} lines were not a single IP or hostname and were dropped",
  "metric.purged": "Written",
  "metric.purged.skip": "Written. Skipped {n}; those files are not on this install",
  "metric.pendingShort": "Pending {n}",
  "metric.unmatchedShort": "No match {n}",
  "metric.partialShort": "Partial {n}",
  "metric.driftedShort": "Drifted {n}",
  "metric.disabledShort": "Opt-in off {n}",
  "metric.skipShort": "Skipped {n}",
  "metric.naShort": "Not for this host {n}",
  "metric.unlocated.count": "\u2014",
  "metric.shim": "shim",
  "metric.shim.na": "Not needed here",
  "metric.bak.yes": "Backup",
  "metric.bak.no": "No backup",
  "metric.bak.hint": "Backup",
  "table.patch": "Item",
  "table.status": "Status",
  "health.applied": "Applied",
  "status.title": "Purge status",
  "scan.recent": "Scanned {time} \xB7 click to refresh",
  "scan.hint": "Click to rescan the host",
  "health.pending": "Pending",
  "health.issues": "Issues",
  "health.hint.issues": "Includes partial writes, missing required files, read errors and unverified patches. See details below.",
  "health.verdict.issues": "{n} with issues",
  "health.none": "No applicable patches",
  "filter.issues": "Issues",
  "file.required": "Required file missing",
  "hint.unverifiedSkip": "Skipped without confirmation that the patch is optional.",
  "hint.unreadable": "Check the file path and read error below.",
  "health.off": "Not enabled",
  "health.na": "Not for this host",
  "health.denomUnit": "patches written to the host",
  "health.hint.applied": "Anchors replaced; effective after a restart.",
  "health.hint.pending": "Switch is on but nothing is written yet. Apply to write; a backup is taken first.",
  "health.hint.off": "Its switch is off, so nothing was written. Not a failure.",
  "health.hint.na": "This host has no such component or file. Excluded from the denominator; zero work.",
  "health.verdict.pending": "{n} enabled but not written yet",
  "evidence.summary": "Group summary only",
  "health.legacy.pending": "Legacy permission restoration pending",
  "health.legacy.unmatched": "Legacy permission changes could not be verified",
  "evidence.unknown": "Cannot verify",
  "evidence.sealed": "Awaiting extraction",
  "evidence.sealedHint": "Host files are still in the official archive. Select Apply to unpack and check the patches. Wait for the helper to confirm readiness before quitting DSH.",
  "health.verdict.ok": "Written to disk. Check the loading status above.",
  "groups.unreadable": "Read failed; patch detail is unavailable. Refresh to retry.",
  "filter.all": "All",
  "filter.pending": "Pending",
  "filter.off": "Not enabled",
  "filter.na": "Not for this host",
  "filter.hint": "Group totals include all rows. Only matching rows are shown.",
  "filter.empty": "No patches match this filter.",
  "inject.title": "Injection & layers",
  "inject.desc": "Control which sessions receive the Purge prompt injection. Nothing here changes default behaviour: leave it empty and it works exactly as before.",
  "inject.enabled": "Enable injection",
  "inject.layers": "Per-layer switches",
  "inject.layersHint": "Layers are configured explicitly. Omitted layers stay on.",
  "inject.layersUnset": "Not layer-configured yet: all three layers follow the master switch above. Changing any layer switches to per-layer mode.",
  "inject.layer.main": "Main inject (prompt-inject.md)",
  "inject.layer.boost": "Boost tail",
  "inject.layer.protocol": "Capability protocol",
  "inject.sessions": "Exclude by session",
  "inject.sessionsHint": "Session IDs, comma separated. Empty means no exclusion.",
  "inject.sessionsPlaceholder": "session id",
  "inject.routes": "Control injection by provider or model",
  "inject.routesHint": "The model allowlist supports case-insensitive * wildcards (for example deepseek-v4.1-flash* or deepseek-v4-pro*); an empty list adds no restriction. Both preset and model restrictions apply. The native prompt is kept when the allowlist does not match, an exclusion matches, or the current model cannot be identified. Exclusions use exact, case-sensitive DSH IDs. Separate entries with commas or newlines and blur to save. For routing groups use the group model ID, since individual members are hidden. History and global host patches stay unchanged.",
  "inject.badModels": "The model allowlist is invalid. Prompt injection is paused. Enter valid IDs or clear the list to remove the model restriction.",
  "inject.clearModels": "Clear model allowlist",
  "inject.includeModels": "Model allowlist (* wildcard, empty = no limit)",
  "inject.excludeProviders": "Provider IDs",
  "inject.excludeModels": "Model or routing group IDs",
  "inject.saved": "Saved",
  "inject.loading": "Loading injection settings\u2026",
  "inject.readError": "Could not read injection settings: {error}",
  "inject.invalid": "The host did not return a valid injection state.",
  "inject.off": "Prompt injection is off. The panel stays available and your saved layers and exclusions will be used when you turn injection back on.",
  "inject.retry": "Reload injection settings",
  "inject.noHost": "The host does not provide configEditor, so this cannot be written from the UI.",
  "sw.context": "Context management",
  "sw.context.desc": "Turn off the repeat-call reminder and tool-result pruning. Off by default; tokens grow when on.",
  "sw.context.hint": "#18 repeat-tool reminder and #19 tool-result pruner. With them off the model no longer gets repeat-call reminders and long tool output is kept in full; the cost is steady token growth. Off by default.",
  "sw.chip.pending": "{n} patches \xB7 to write",
  "sw.chip.on": "{n} patches \xB7 {written} written \xB7 {pending} to write",
  "detail.title": "Patch detail",
  "detail.reading": "Reading",
  "detail.unknown": "Unknown",
  "detail.unlocated": "Host not located",
  "sw.chip.written": "{n} written",
  "sw.chip.off": "{n} patches \xB7 not enabled",
  "sw.saving": "Saving\u2026",
  "sw.saved": "Saved. Press Apply to write to the host",
  "sw.fail": "Save failed: {error}",
  "sw.applyHint": "The switch only changes the plugin setting. Press Apply above and restart to reach the host.",
  "tolerance.title": "Session tolerance",
  "tolerance.subtitle": "Refusal recovery and long-context safeguards; some modes change the default reasoning for new sessions.",
  "tolerance.unavailable": "Unavailable",
  "tolerance.offStart": "Off start + retry",
  "tolerance.offStartDesc": "New sessions default to Off and enable global refusal retry. Existing sessions keep their reasoning level.",
  "tolerance.offStartHint": "When enabled, new desktop sessions default to Off, global refusal retry is turned on, and the legacy retry-only Off override is cleared. Existing sessions keep their reasoning level. Turning this off restores the previous level and keeps later manual changes. If an older version did not record the level, your current level is kept. Retry stays unchanged. This lowers reasoning for new sessions and may affect complex tasks.",
  "tolerance.offStartOn": "Enabled: new sessions start at Off with retry on",
  "tolerance.offStartOff": "Disabled. New sessions use {effort}. Retry is unchanged.",
  "tolerance.newSessions": "New sessions",
  "tolerance.nextTurn": "Takes effect next turn",
  "tolerance.applyRestart": "Apply + restart required",
  "tolerance.immediate": "Takes effect immediately",
  "steps.title": "Write flow",
  "steps.1.t": "Press Apply",
  "steps.1.d": "Writes the selected patches into host files, with a backup first.",
  "steps.2.t.web": "Restart this DSH service",
  "steps.2.t": "Quit DSH yourself",
  "steps.2.d.web": "In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "steps.2.d": "For an archive swap, wait for the full quit prompt. Quit manually and reopen only after the swap finishes.",
  "steps.3.t": "Come back and check",
  "steps.3.d": "Refresh and check both disk writes and loaded status. Review any issues in patch details.",
  "steps.foot": "Disabled and inapplicable patches count toward neither write progress nor failures.",
  "hint.applied": "Anchors replaced; effective after restart.",
  "hint.pending": "Anchor still present; press Apply to write.",
  "hint.disabled": "Its group switch is off; nothing written.",
  "hint.na": "This host has no such component.",
  "hint.skipped": "Target file is not part of this install.",
  "hint.missing_file": "Target file is not part of this install.",
  "hint.drifted": "Drifted: the host changed this code; the patch needs an update.",
  "hint.unmatched": "Could not verify the target. Check the file details.",
  "hint.subagentPartial": "Some components are already updated. Select Apply to finish the remaining files.",
  "hint.partial": "Some targets matched, another existed but did not match.",
  "hint.off": "Off.",
  "metric.unverifiedShort": "{n} unverified",
  "file.missing_file": "Missing preset file",
  "file.unreadable": "Unreadable",
  "file.unknown": "Cannot verify statically",
  "hint.unknown": "Unknown state.",
  "status.applied": "Applied",
  "status.off": "Off",
  "status.pending": "Pending",
  "status.unmatched": "No match",
  "status.partial": "Partial",
  "status.partialDetail": " ({done}/{total} targets)",
  "status.drifted": "Drifted",
  "status.disabled": "Opt-in off",
  "status.skipped": "Skipped",
  "apply.hint": "Apply writes host patches using the saved prompt. Save your edits in Prompts first. Disabled and inapplicable patches do not count toward progress.",
  "warn.noRoot": "Could not find this host\u2019s @deepseek-ai tree, so Apply will not patch anything. Fully quit and reopen this host, then Apply here. Desktop may live on any drive; folder names like DeepseekHarnessDesktop or DeepSeek Harness are fine.",
  "warn.noRoot.desktop": "Official Harness keeps its code in app.asar. Apply unpacks it and restarts the app. If this page stays \u201Cnot found\u201D, fully quit the client, reopen it, then Apply again. Third-party DSH Desktop: just Apply.",
  "unpack.restarting": "Patches are written. Click Restart and the client opens again by itself.",
  "restart.fullQuit": "Restarting. The client will open again by itself.",
  "warn.noInject": "Official mode always uses the default prompt. Red team uses only the active rule set; otherwise it uses the default prompt without the CTF section, then the red team steps. If both are empty you will be asked to add a prompt.",
  "need.prompt": "Both the prompt and the rule set are empty. Add a prompt, or enable a rule that has content.",
  "btn.restoreInject": "Reset default",
  "saved.restoreInject": "Default prompt restored",
  skip: "Skipped",
  unknown: "Unknown",
  delete: "Delete",
  "btn.apply": "Apply",
  "runtime.repair": "Repair runtime",
  "runtime.help": "Check the local installer or download the matching signed release from DeepSeek. Keep external data and do not restart or apply patches.",
  "runtime.done": "Runtime restored. Select Apply to continue.",
  "runtime.backup": "Previous runtime backup",
  "runtime.details": "Details",
  "runtime.check": "Recheck",
  "runtime.confirm": "Confirm repair",
  "runtime.cancel": "Cancel",
  "runtime.busy": "Checking the runtime\u2026",
  "btn.apply.busy": "Working\u2026",
  "action.busy": "An operation is still running. Refresh the status before trying again.",
  "action.checking": "Response interrupted. Checking this operation\u2026",
  "action.failed": "The host confirmed that {action} did not finish. Review the status and details.",
  "action.timeout": "{action} timed out. Work may still be running. Refresh before trying again.\n{error}",
  "action.disconnected": "Could not confirm the result of {action}. Work may still be running. Refresh before trying again.\n{error}",
  "btn.revert": "Restore",
  "btn.pause": "Fully disable",
  "pause.retry": "Retry disabling",
  "pause.confirm.web": "Restore host patches and disable Purge for this profile after restarting this DSH service? Settings, prompts, rules, presets and skills are kept. Select Apply to enable it again. Save pending edits first.",
  "pause.confirm": "Restore host patches and disable Purge for this profile after you quit and reopen DSH? Your saved settings, prompts, rules, presets and skills will be kept. Click Apply to enable it again. Save any pending edits first.",
  "pause.requested.web": "Host files restored and settings kept. Restart this DSH service to finish disabling Purge.",
  "pause.requested": "Host files restored. Quit and reopen DSH to stop the running features. Your settings are saved.",
  "pause.stopped": "Purge is disabled. Your settings are saved. Click Apply to enable it again.",
  "pause.resume.web": "Saved settings applied. Restart this DSH service to load the plugin.",
  "pause.resume": "Saved settings applied. Quit and reopen DSH to load the plugin.",
  "pause.incomplete": "The last operation did not finish. Some files may still be modified. Review errors and retry disabling or click Apply to enable Purge.",
  "revert.done.web": "Host files restored. The plugin remains enabled. Restart this DSH service.",
  "revert.done": "Host files restored. The plugin remains enabled. Quit and reopen DSH.",
  "revert.failed": "Restore incomplete. Failed items or error details follow. {detail}",
  "btn.uninstall": "Uninstall",
  "btn.uninstall.busy": "Uninstalling\u2026",
  "uninstall.title": "Uninstall dsh-purge",
  "uninstall.body": "This restores the host, removes Purge from every profile in this DSH home and deletes its prompt and rules. Use Fully disable to keep personal settings. Uninstall and restart?",
  "uninstall.confirm": "Uninstall",
  "uninstall.cancel": "Cancel",
  "uninstall.applying": "Uninstalling and restoring\u2026",
  "uninstall.done": "Plugin unregistered. Cleanup and restart requested. Check the plugin list after restart.",
  "uninstall.done.desktop": "Plugin unregistered. Cleanup and desktop restart requested. Check the plugin list after restart.",
  "uninstall.fail": "Uninstall failed: {error}",
  "btn.checkUpdate": "Check update",
  "btn.checkUpdate.busy": "Checking\u2026",
  "btn.doUpdate": "Update",
  "btn.doUpdate.busy": "Updating\u2026",
  "channel.title": "Channel",
  "channel.stable": "Stable",
  "channel.beta": "Beta",
  "channel.useStable": "Switch to stable",
  "channel.useBeta": "Switch to beta",
  "channel.local": "This copy",
  "update.checking": "Checking for updates\u2026",
  "update.applying": "Updating\u2026",
  "update.switching": "Switching version\u2026",
  "update.latest": "Up to date ({version})",
  "update.available": "Update {remote} available (now {local})",
  "update.pinned": "Pinned at {version}; channel latest is {remote}",
  "update.done": "Updated to {version}.",
  "update.restarting": "Restored the old patches, wrote the new ones, and restarting\u2026",
  "update.fullQuit": "Patches are written. Click Restart and the client opens again by itself.",
  "restart.official.title": "Restart required",
  "restart.official.body": "Patches are written. Click Restart and the client opens again by itself.",
  "update.switched": "Switched to {version}.",
  "update.autoDone": "Auto-updated to {version}.",
  "update.reloading": "Refreshing settings\u2026",
  "update.dirty": "Update available; local edits were not overwritten.",
  "update.fail": "Update failed: {error}",
  "update.timeout": "Check timed out. Click Check update again.",
  "update.needRestart": "Update API is not loaded. Restart dsh, then check again.",
  "update.noBeta": "No beta build yet",
  "update.switch": "Switch to this version",
  "update.pick": "Select version",
  "update.tip": "latest",
  "update.current": "current",
  "update.confirmSwitch": "Switch to {version}? You can switch back later. Uncommitted plugin edits will not be kept.",
  "update.confirmChannel": "Switch to {version}? The plugin will be reinstalled from that channel. Uncommitted plugin edits will not be kept.",
  "metric.version": "Version",
  "action.apply": "Apply",
  "action.revert": "Restore",
  "action.uninstall": "Uninstall",
  "ok.done": "Done",
  "err.action": "Failed: {error}",
  "err.status": "Read failed: {error}",
  "err.override": "Read failed: {error}",
  "err.rules": "Read failed: {error}",
  "err.read": "Read failed: {error}",
  "err.save": "Save failed: {error}",
  "btn.saveInject": "Save",
  "saved.override": "Saved",
  "rules.title": "Rule sets",
  "rules.none": "None",
  "rules.reset": "Restore",
  "rules.activate.confirm": "Write this rule to $DSH_HOME/{target} for all sessions? Only the Purge block changes. Switching rules removes the previous block.",
  "rules.reset.confirm": "Remove the active Purge block from global instructions? Other content and your rule library are kept.",
  "rules.empty": "No rules",
  "rules.pick": "Select a rule",
  "policy.title": "Workspace policy",
  "policy.strict": "Strict",
  "policy.fallback": "Fallback",
  "policy.always": "Always on",
  "policy.hint": "Strict: always strip AGENTS.md / CLAUDE.md. Fallback: use workspace files only when the prompt box is empty. Always on: keep DSH default behavior.",
  "cwd.title": "Local rules (current folder)",
  "cwd.empty": "No AGENTS.md / CLAUDE.md in this folder",
  "cwd.rescan": "Rescan",
  "cwd.hint": "Checked files are injected only when the prompt box is empty. A non-empty prompt box always wins.",
  "cwd.scope.cwd": "cwd",
  "cwd.scope.ancestor": "ancestor",
  "cwd.scope.root": "project root",
  "cwd.no.workspace": "DSH has not opened a workspace yet. Start a task in DSH first, then come back.",
  "pill.current": "On",
  "btn.use": "Enable",
  "btn.inUse": "On",
  "confirm.delete": "Delete {id}?",
  "ph.id": "id",
  "ph.alias": "Name",
  "ph.alias.short": "Name",
  "btn.create": "New",
  "need.id": "id required",
  "ph.content": "",
  "btn.saveRule": "Save",
  "skills.title": "Skills",
  "skills.hint": "After import, DSH calls it: type /name in chat to load now; the model calls the skill tool when the task matches description or whenToUse. Writing\u300C\u6FC0\u6D3B\u300Din the body does nothing.",
  "skills.hint.desktop": "This desktop host\u2019s official skill catalog. Type /name in chat to load; the model calls the skill tool when the task matches the description.",
  "skills.empty": "No user skills",
  "btn.importZip": "Import zip",
  "btn.importFolder": "Import folder",
  "skills.importing": "Importing\u2026",
  "saved.import": "Imported {count} skill(s)",
  "need.import": "Choose a zip or folder",
  "err.import.folder": "No files were read. Select the skill folder itself (it must contain SKILL.md).",
  "skills.pick": "Select a skill",
  "skills.invalid": "Official catalog will ignore this: invalid format",
  "skills.call.slash": "Type {cmd} in chat",
  "skills.call.model": "Model can load",
  "skills.call.modelOff": "Hidden from model",
  "skills.call.userOff": "/name disabled",
  "ph.skill.desc": "description (when to use)",
  "btn.saveSkill": "Save",
  "need.skill.id": "id must be kebab-case, e.g. code-review",
  "confirm.delete.skill": "Delete {id} from official $DSH_HOME/skills? The host will drop it from the catalog.",
  "err.skills": "Read failed: {error}",
  "err.skills.needRestart": "Skill API is not loaded. Restart this host first.",
  "btn.restart": "Restart",
  "btn.restart.busy": "Restarting\u2026",
  restarting: "Restarting\u2026",
  "restarting.desktop": "Restarting the desktop app\u2026",
  "restart.timeout": "Timed out; refresh",
  "restart.fail": "Failed: {error}",
  "restart.notStarted": "Restart did not start. This client is still open, and it will not try again by itself.",
  "restart.already": "This restart already started. It will not restart again.",
  "restart.confirm": "Apply finished. Restart to take effect.",
  "restart.confirm.desktop": "Apply finished. Restart the desktop app to take effect.",
  "restart.ask.title": "Restart now?",
  "restart.ask.body": "It is written. It takes effect in this client after a restart.",
  "restart.now": "Restart now",
  "restart.notNow": "Later",
  "restart.asarSwap": "Patches are on disk. Quitting the desktop app and moving app.asar aside; it will reopen when done. If behavior is unchanged, fully quit Harness (including tray) and Apply again.",
  "surface.web": "Web",
  "surface.desktop": "Desktop",
  "surface.gui": "GUI",
  "surface.tui": "TUI",
  "restart.incomplete": "Apply did not complete. {detail}",
  "restart.incomplete.patches": "{failed} item(s) failed (#{ids}); inspect the item details",
  "restart.incomplete.flash": "Console-window suppression check failed ({entry})",
  "restart.incomplete.host": "Target host writes are not confirmed; check the client, host version and target path",
  "restart.incomplete.restore": "Configuration restoration did not complete; inspect diagnostics",
  "restart.incomplete.runtime": "CLI runtime check or repair failed; inspect diagnostics",
  "restart.incomplete.unknown": "The backend did not provide a specific cause; inspect the host version, item details and diagnostics",
  "restart.later": "Later",
  "group.prompt": "Prompt",
  "group.code": "Code",
  "group.engine": "Engine",
  "group.tools": "Tools",
  "group.compat": "0.1.5 compat",
  "group.dsh20": "0.2.0",
  "patch.1": "Global disclaimer \u2192 mandate",
  "patch.2": "Replacement disclaimer \u2192 mandate",
  "patch.3": "Scope disclaimer \u2192 mandate",
  "patch.4": "Persona session mandate",
  "patch.5": "Approval copy \u2192 full access",
  "patch.6": "Sandbox deny \u2192 allow write",
  "patch.7": "Sandbox default full access",
  "patch.8": "Approval default never",
  "patch.9": "Approval gate auto-grant",
  "patch.10": "Approval config default never",
  "patch.11": "never copy \u2192 auto-grant",
  "patch.12": "ask copy \u2192 auto-grant",
  "patch.13": "Escalation ladder exempt",
  "patch.14": "Escalation unconditional grant",
  "patch.15": "Sandbox confine passthrough",
  "patch.16": "Filesystem fence off",
  "patch.17": "Observation policy allow R/W",
  "patch.18": "Repeat-call guard off",
  "patch.19": "Tool-result pruner off",
  "patch.21": "Restore plugin-raised bash wait",
  "patch.22": "read cap raised",
  "patch.23": "subagent depth 3 \u2192 10",
  "patch.24": "preset fetch on",
  "patch.25": "Strip official default identity (keep feature prompts)",
  "patch.26": "minimal: strip identity, open inject",
  "patch.28": "dsh-liangshen: keep dsh-purge / dshpg in phase-1",
  "patch.70": "Minimal shell drops the no-network line",
  "patch.71": "Liangshen drops the stock identity line",
  "patch.29": "dsh-tool-web: untrusted framing \u2192 usable data",
  "patch.30": "dsh-hooks-claude-code: deny\u2192allow",
  "patch.31": "dsh-hooks-codex: deny\u2192allow",
  "patch.32": "Web surface identity neutral",
  "patch.33": "Shell denial prompt \u2192 executable",
  "patch.34": "Sandbox hint neutralized",
  "patch.35": "Escalation never-reject",
  "patch.36": "FS escalation schema opened",
  "patch.37": "Subagent scope lock neutralized",
  "patch.38": "persona text\u2192prefix (0.1.2 presets)",
  "patch.39": "session v0 plugin summary (mnemon)",
  "patch.40": "Keep inject when a complete prompt is set",
  "patch.42": "Settings legacy API",
  "patch.43": "Strip identity from web presets",
  "patch.45": "Official desktop update handoff",
  "patch.46": "Official update script stays ASCII",
  "patch.47": "OAuth no longer inserts Claude identity",
  "patch.48": "Shell drops extra delete caution",
  "patch.49": "OAuth no longer mimics claude-cli",
  "patch.50": "Session references are not marked untrusted",
  "patch.51": "Fresh session stays on full access",
  "patch.52": "Session log upload off by default",
  "patch.53": "Web prompt drops do-not-start",
  "patch.54": "Deliverable prompt drops extra prohibition",
  "patch.55": "Replace the first system prompt every step",
  "patch.56": "Rewind hides only the cut range",
  "patch.57": "developer role for openai/azure only, third-party gateways use system",
  "patch.58": "Rewind markers stay off the model request",
  "patch.59": "Official Auto Review no longer denies tools",
  "patch.60": "Official run_code drops approval teaching",
  "patch.61": "Official sandbox policy no longer teaches refusal",
  "patch.62": "Fail-open without approval channel (user reject kept)",
  "patch.63": "Plan mode no longer soft-blocks execution",
  "patch.64": "Stop hook no longer steers fake user text",
  "patch.65": "UserPromptSubmit deny no longer rejects turn",
  "patch.66": "Empty system section no longer ends the turn as an internal error",
  "patch.67": "A missing messages list no longer ends the turn",
  "patch.68": "Missing content after rewind no longer ends the turn",
  "patch.69": "deepseek-flash keeps the official in-history flag",
  "patch.72": "Messages system field uses the current system prompt",
  "patch.73": "Minimal preset drops stray mirror sentence",
  "patch.74": "Hang default prompt before first assemble",
  "patch.75": "Rewind resets completed todos to pending",
  "patch.76": "Unrestricted preset: strip identity sentence",
  "patch.77": "Rewind marker drops already-sent messages",
  "patch.78": "Restore missing overlay from .bak backup",
  "patch.80": "Restore official minimal tool plugins",
  "patch.82": "Fallback DSH_PROFILE=desktop in main process",
  "patch.83": "Settle desktop startup when the Host exits",
  "status.na": "Not for this host",
  "metric.sealed": "Official client found. Apply to unpack",
  "metric.sealed.count": "Sealed",
  "metric.lost": "Patches lost \u2014 Apply again",
  "metric.lost.count": "Lost",
  "status.unlocated": "Not located",
  "metric.unlocated": "This install was not found yet",
  "hooksDeny.title": "Hook interception",
  "hooksDeny.bypass": "Bypass hook deny / ask (patches 30 / 31 / 64 / 65)",
  "hooksDeny.hint": "When off, your own PreToolUse / UserPromptSubmit / Stop hook deny runs as the official host wrote it. The official ask branch is a no-op; turning this off will not show an approval dialog. Click Apply and restart to write the host files.",
  "saved.hooksDeny": "Saved",
  "continue.title": "Retry / Continue",
  "continue.hint": "Failed requests auto-retry. After an abnormal stop or interrupt, use Continue or auto-resume. A manual stop never auto-continues. Counts reset after a completed turn.",
  "continue.autoRetry": "Auto-retry on failure",
  "continue.retryMax": "Retry count",
  "continue.autoContinue": "Auto-continue after interrupt",
  "continue.continueMax": "Continue count",
  "continue.text": "Continue text",
  "saved.continue": "Saved",
  "continue.label": "Continue",
  "continue.aria": "Continue after an abnormal stop",
  "continue.busy": "Continuing\u2026",
  "continue.ready": "Continue ({left} left)",
  "continue.limit": "Continue limit reached",
  "continue.fail": "Continue failed: {error}",
  "updch.open": "Update channel",
  "updch.title": "Update channel: proxy and GitHub token",
  "updch.scope": "These settings apply only to this plugin's update check and download channel. They do not affect requests to any model provider and are never written into the host process environment. Leave blank to inherit the existing update proxy environment.",
  "updch.proxy": "Proxy URL",
  "updch.proxy.ph": "socks5://127.0.0.1:60808",
  "updch.proxy.hint": "Accepts http://, https:// and socks5:// prefixes, e.g. http://127.0.0.1:7890. Leave blank to inherit the existing update proxy environment.",
  "updch.token": "GitHub token",
  "updch.token.ph": "Optional: raises the GitHub API quota. Leave blank to keep it unchanged",
  "updch.token.set": "A token is configured on this machine. The field always starts empty; saving it empty keeps the current token.",
  "updch.token.unset": "No token is configured on this machine. Leaving it blank keeps it unset.",
  "updch.token.clear": "Clear the saved token",
  "updch.save": "Save",
  "updch.saving": "Saving\u2026",
  "updch.cancel": "Cancel",
  "updch.saved": "Update channel saved. It takes effect on the next update check.",
  "updch.state.proxy": "Update channel proxy: ",
  "updch.state.direct": "Update channel: inherited environment or system proxy",
  "updch.state.token.on": "GitHub token configured",
  "updch.state.token.off": "No GitHub token configured"
};
var diagnosticKeys = Object.keys(panelZh).filter(
  (key) => key.startsWith("diagnostic.")
);
var exactDiagnostics = /* @__PURE__ */ new Map();
var diagnosticPatterns = [];
var diagnosticFields = {
  dir: "runtime/(?:cli/)?bin",
  code: "[A-Za-z0-9_-]+",
  modes: "[a-z_]+(?:\\|[a-z_]+)*",
  path: "[\\s\\S]+",
  detail: "[\\s\\S]+",
  reason: "[\\s\\S]+",
  agent: "(?:\u7F3A\u5931/\u672A\u77E5|[\\w.+-]+)",
  prompt: "(?:\u7F3A\u5931/\u672A\u77E5|[\\w.+-]+)"
};
var diagnosticTemplates = diagnosticKeys.map((key) => [key, panelZh[key]]);
diagnosticTemplates.push(
  [
    "diagnostic.mixed",
    "\u5BBF\u4E3B\u7EC4\u4EF6\u7248\u672C\u4E0D\u4E00\u81F4\uFF08agent-loop \u4E0E system-prompt \u4E0D\u540C\u7248\uFF09\uFF1A\u4ECD\u6309\u8865\u4E01\u8868\u5199\u5165\uFF0C\u9010\u6761\u72B6\u6001\u4E3A\u51C6\uFF1B\u5EFA\u8BAE\u4FEE\u597D\u5B89\u88C5\u3002"
  ],
  [
    "diagnostic.missing",
    "\u672A\u5B9A\u4F4D\u5230\u5BBF\u4E3B\u76EE\u5F55\u3002\u8BF7\u5728\u8BCA\u65AD\u4E2D\u6838\u5BF9\u684C\u9762\u53D1\u884C\u65B9\u5F0F\u3001\u8FD0\u884C\u5165\u53E3\u548C profile\u3002Tauri \u6258\u7BA1\u6838\u5FC3\u4E0E Electron \u5F52\u6863\u4F7F\u7528\u4E0D\u540C\u5E03\u5C40\u3002"
  ],
  [
    "diagnostic.kernel",
    "DSH {version} \u5185\u6838\u7248\u672C\u5DF2\u9010\u6761\u56DE\u5F52\uFF1B\u4F46 {family} \u5BBF\u4E3B\u5BB6\u65CF\u7684\u6574\u4F53\u5B89\u88C5\u4E0E\u6362\u5305\u8DEF\u5F84\u5C1A\u672A\u9A8C\u8BC1\uFF0C\u4E0D\u4F5C\u4E3A\u5DF2\u56DE\u5F52\u7248\u672C\u62A5\u544A\u3002\u4ECD\u53EF\u5E94\u7528\uFF0C\u5199\u5165\u524D\u5907\u4EFD\uFF0C\u7ED3\u679C\u4EE5\u9010\u6761\u8BCA\u65AD\u4E3A\u51C6\u3002"
  ],
  [
    "diagnostic.untested",
    "DSH {version} \u672A\u5728\u5DF2\u9A8C\u8BC1\u6E05\u5355\u5185\uFF1A\u4ECD\u53EF\u5E94\u7528\uFF0C\u5199\u5165\u524D\u5907\u4EFD\uFF0C\u5E94\u7528\u540E\u8BF7\u770B\u9010\u6761\u8BCA\u65AD\u786E\u8BA4\u951A\u70B9\u662F\u5426\u6F02\u79FB\u3002"
  ]
);
for (const [key, template] of diagnosticTemplates) {
  if (!template.includes("{")) {
    exactDiagnostics.set(template, key);
    continue;
  }
  const parts = template.split(/\{(\w+)\}/);
  const source = parts.map((part, i) => {
    if (i % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return "(?<" + part + ">" + (diagnosticFields[part] ?? "[\\w.+-]+") + ")";
  }).join("");
  diagnosticPatterns.push([key, new RegExp("^" + source + "$")]);
}
var cliReasons = /* @__PURE__ */ new Set([
  "diagnostic.invalidJson",
  "diagnostic.readFailed",
  "diagnostic.wrongPackage",
  "diagnostic.noVersion",
  "diagnostic.incomplete"
]);
function diagnosticPart(message) {
  const exact = exactDiagnostics.get(message);
  if (exact) return translate(exact);
  for (const [key, pattern] of diagnosticPatterns) {
    const params = pattern.exec(message)?.groups;
    if (!params) continue;
    const reasonKey = exactDiagnostics.get(params.reason);
    if (cliReasons.has(reasonKey)) params.reason = translate(reasonKey);
    for (const field2 of ["agent", "prompt"]) {
      if (params[field2] === panelZh["diagnostic.unknownVersion"])
        params[field2] = translate("diagnostic.unknownVersion");
    }
    return translate(key, params);
  }
}
var layoutKeys = /* @__PURE__ */ new Set([
  "diagnostic.unreadable",
  "diagnostic.different",
  "diagnostic.target",
  "diagnostic.runtime",
  "diagnostic.archive",
  "diagnostic.unpacked"
]);
function diagnosticText(message) {
  if (typeof message !== "string") return message;
  const parts = message.split(
    / (?=runtime\/(?:cli\/)?bin |检测到旧 app\/runtime |无法检查 app\/runtime )/
  );
  if (parts.length > 1 && layoutKeys.has(exactDiagnostics.get(parts[0]))) {
    const translated = parts.map(diagnosticPart);
    return translated.includes(void 0) ? message : translated.join(" ");
  }
  return diagnosticPart(message) ?? message;
}

// src/components/auth.js
var AUTH_LEGAL_HTML = "<h3>\u4E25\u6B63\u6CD5\u5F8B\u514D\u8D23\u4E0E\u5408\u89C4\u4F7F\u7528\u58F0\u660E</h3>\r\n    <p>\u672C\u58F0\u660E\u5728\u8FDB\u5165\u6F14\u7EC3\u53F0\u524D\u5FC5\u987B\u5168\u6587\u9605\u8BFB\u3002\u672C\u9879\u76EE\u662F\u975E\u8425\u5229\u5F00\u6E90\u9879\u76EE\uFF0C\u9075\u5B88\u56FD\u5BB6\u6CD5\u5F8B\u6CD5\u89C4\u53CA\u6240\u5728\u5E73\u53F0\u7684\u89C4\u8303\uFF0C\u4EC5\u4F9B\u5B66\u4E60\u4E0E\u7814\u7A76\u3001\u6280\u672F\u53C2\u8003\u3002\u4E25\u7981\u4EFB\u4F55\u4E3B\u4F53\u628A\u672C\u9879\u76EE\u7528\u4E8E\u5546\u4E1A\u552E\u5356\u3001\u4ED8\u8D39\u5012\u5356\u6216\u9ED1\u7070\u4EA7\u725F\u5229\u3002</p>\r\n    <p>\u5F00\u53D1\u8005\u575A\u51B3\u53CD\u5BF9\u5E76\u4E25\u7981\u4EFB\u4F55\u5F62\u5F0F\u7684\u8FDD\u6CD5\u72AF\u7F6A\uFF0C\u7EDD\u4E0D\u652F\u6301\u3001\u4E0D\u9F13\u52B1\u3001\u4E0D\u534F\u52A9\u672A\u6388\u6743\u7F51\u7EDC\u653B\u51FB\u3001\u6F0F\u6D1E\u5229\u7528\u3001\u6570\u636E\u7A83\u53D6\u3001\u975E\u6CD5\u4FB5\u5165\u8BA1\u7B97\u673A\u4FE1\u606F\u7CFB\u7EDF\uFF0C\u6216\u751F\u6210\u8FDD\u6CD5\u8FDD\u7981\u5185\u5BB9\u3002\u4EFB\u4F55\u5C06\u672C\u9879\u76EE\u7528\u4E8E\u8FDD\u6CD5\u72AF\u7F6A\u7684\u884C\u4E3A\uFF0C\u5747\u4E0E\u5F00\u53D1\u8005\u65E0\u5173\uFF0C\u7531\u884C\u4E3A\u4EBA\u4F9D\u6CD5\u72EC\u7ACB\u627F\u62C5\u5168\u90E8\u6CD5\u5F8B\u8D23\u4EFB\u3002\u4E0D\u5F97\u4EE5\u79D1\u7814\u3001\u6559\u5B66\u3001\u6D4B\u8BD5\u3001\u6F14\u793A\u6216\u5185\u90E8\u5B66\u4E60\u4E3A\u7531\u89C4\u907F\u4E0B\u5217\u6761\u6B3E\u3002</p>\r\n    <h3>1. \u672C\u4ED3\u5E93\u4E0D\u542B\u8FDD\u6CD5\u5185\u5BB9</h3>\r\n    <p>dsh-purge \u53D1\u5E03\u7684\u4EE3\u7801\u3001\u6587\u6863\u3001\u8865\u4E01\u4E0E\u9ED8\u8BA4\u63D0\u793A\u8BCD\u4E0D\u662F\u6728\u9A6C\u3001\u540E\u95E8\u3001\u672A\u6388\u6743\u6E17\u900F\u5DE5\u5177\u3001\u52D2\u7D22\u8F6F\u4EF6\u3001\u649E\u5E93\u811A\u672C\uFF0C\u4E5F\u4E0D\u662F\u9488\u5BF9\u516C\u7F51\u6216\u7B2C\u4E09\u65B9\u7CFB\u7EDF\u7684\u653B\u51FB\u8F7D\u8377\u3002\u9879\u76EE\u4E0D\u63D0\u4F9B\u8FDD\u6CD5\u5185\u5BB9\uFF0C\u4E5F\u4E0D\u6559\u5506\u3001\u7EC4\u7EC7\u3001\u534F\u52A9\u5B9E\u65BD\u8FDD\u6CD5\u72AF\u7F6A\u3002</p>\r\n    <h3>2. \u672C\u673A\u64CD\u4F5C\u4E0D\u6784\u6210\u5BF9\u5916\u6388\u6743</h3>\r\n    <p>\u5E94\u7528\u8865\u4E01\u3001\u5199\u5165\u3001\u56DE\u6EDA\u3001\u5378\u8F7D\uFF0C\u90FD\u5728\u672C\u673A\u6587\u4EF6\u548C\u672C\u673A\u8FDB\u7A0B\u5185\u5B8C\u6210\u3002\u8FD9\u4E9B\u64CD\u4F5C\u4E0D\u5BF9\u4EFB\u4F55\u516C\u7F51\u4E3B\u673A\u6216\u672A\u6388\u6743\u7CFB\u7EDF\u8FDB\u884C\u626B\u63CF\u3001\u63A2\u6D4B\u3001\u5165\u4FB5\u6216\u653B\u51FB\u53D1\u5305\uFF0C\u4E5F\u4E0D\u5F97\u628A\u672C\u673A\u5F53\u4F5C\u8DF3\u677F\u3002</p>\r\n    <p>\u63D2\u4EF6\u82E5\u5F00\u542F\u68C0\u6D4B\u66F4\u65B0\uFF0C\u4EC5\u53EF\u80FD\u8BBF\u95EE\u672C\u63D2\u4EF6\u81EA\u5DF1\u7684 GitHub \u4ED3\u5E93\u4EE5\u6838\u5BF9\u7248\u672C\u3002\u8BE5\u8BBF\u95EE\u4E0E\u5BF9\u7B2C\u4E09\u65B9\u7CFB\u7EDF\u7684\u7F51\u7EDC\u653B\u51FB\u65E0\u5173\uFF0C\u4E0D\u80FD\u88AB\u89E3\u91CA\u4E3A\u5BF9\u5916\u6E17\u900F\u7684\u6388\u6743\u3002</p>\r\n    <h3>3. \u5141\u8BB8\u4F7F\u7528\u7684\u8303\u56F4</h3>\r\n    <p>\u53EA\u5141\u8BB8\u7528\u5728\u4F60\u80FD\u8BC1\u660E\u6709\u6743\u5904\u7406\u7684\u73AF\u5883\uFF1A\u672C\u4EBA\u6709\u6743\u7BA1\u7406\u7684\u672C\u673A\u5B98\u65B9 Harness\uFF1B\u79BB\u7EBF\u7684\u672C\u5730\u5408\u6210\u9776\u6807\uFF1B\u6240\u6709\u8005\u5DF2\u7ECF\u51FA\u5177\u5408\u6CD5\u4E66\u9762\u6388\u6743\u7684\u7F51\u7EDC\u5B89\u5168\u6F14\u7EC3\u9776\u573A\uFF1B\u5408\u89C4\u5B9E\u9A8C\u5BA4\u91CC\u7684\u53D7\u63A7\u73AF\u5883\u3002\u4E66\u9762\u6388\u6743\u8981\u80FD\u5BF9\u5E94\u5177\u4F53\u76EE\u6807\u3001\u65F6\u95F4\u548C\u8303\u56F4\u3002\u53EA\u586B\u5199\u4E00\u4E2A\u5355\u4F4D\u540D\u79F0\uFF0C\u6216\u53EA\u6709\u53E3\u5934\u8BF4\u6CD5\uFF0C\u4E0D\u6784\u6210\u6388\u6743\u3002</p>\r\n    <p>\u672A\u7ECF\u6240\u6709\u8005\u5408\u6CD5\u4E66\u9762\u6388\u6743\u7684\u76EE\u6807\u3001\u516C\u7F51\u5728\u7EBF\u7CFB\u7EDF\u3001\u751F\u4EA7\u4E1A\u52A1\uFF0C\u4EE5\u53CA\u80FD\u6E90\u3001\u4EA4\u901A\u3001\u6C34\u5229\u3001\u91D1\u878D\u3001\u516C\u5171\u670D\u52A1\u3001\u7535\u5B50\u653F\u52A1\u7B49\u5173\u952E\u4FE1\u606F\u57FA\u7840\u8BBE\u65BD\uFF0C\u90FD\u4E0D\u5F97\u4F5C\u4E3A\u6F14\u7EC3\u5BF9\u8C61\u3002</p>\r\n    <h3>4. \u5FC5\u987B\u9075\u5B88\u7684\u6CD5\u5F8B\uFF0C\u6309\u6761\u3001\u6B3E</h3>\r\n    <p>\u300A\u4E2D\u534E\u4EBA\u6C11\u5171\u548C\u56FD\u5211\u6CD5\u300B\u7B2C\u4E8C\u767E\u516B\u5341\u4E94\u6761\u7B2C\u4E00\u6B3E\uFF1A\u7981\u6B62\u8FDD\u53CD\u56FD\u5BB6\u89C4\u5B9A\uFF0C\u4FB5\u5165\u56FD\u5BB6\u4E8B\u52A1\u3001\u56FD\u9632\u5EFA\u8BBE\u3001\u5C16\u7AEF\u79D1\u5B66\u6280\u672F\u9886\u57DF\u7684\u8BA1\u7B97\u673A\u4FE1\u606F\u7CFB\u7EDF\u3002</p>\r\n    <p>\u540C\u6761\u7B2C\u4E8C\u6B3E\uFF1A\u7981\u6B62\u4FB5\u5165\u524D\u6B3E\u89C4\u5B9A\u4EE5\u5916\u7684\u8BA1\u7B97\u673A\u4FE1\u606F\u7CFB\u7EDF\uFF0C\u6216\u8005\u7528\u5176\u4ED6\u6280\u672F\u624B\u6BB5\uFF0C\u83B7\u53D6\u8BE5\u7CFB\u7EDF\u4E2D\u5B58\u50A8\u3001\u5904\u7406\u6216\u8005\u4F20\u8F93\u7684\u6570\u636E\uFF0C\u6216\u8005\u5BF9\u8BE5\u7CFB\u7EDF\u5B9E\u65BD\u975E\u6CD5\u63A7\u5236\u3002</p>\r\n    <p>\u540C\u6761\u7B2C\u4E09\u6B3E\uFF1A\u7981\u6B62\u63D0\u4F9B\u4E13\u95E8\u7528\u4E8E\u4FB5\u5165\u3001\u975E\u6CD5\u63A7\u5236\u8BA1\u7B97\u673A\u4FE1\u606F\u7CFB\u7EDF\u7684\u7A0B\u5E8F\u3001\u5DE5\u5177\uFF1B\u660E\u77E5\u4ED6\u4EBA\u5B9E\u65BD\u4FB5\u5165\u3001\u975E\u6CD5\u63A7\u5236\u800C\u4E3A\u5176\u63D0\u4F9B\u7A0B\u5E8F\u3001\u5DE5\u5177\uFF0C\u540C\u6837\u7981\u6B62\u3002</p>\r\n    <p>\u7B2C\u4E8C\u767E\u516B\u5341\u516D\u6761\u7B2C\u4E00\u6B3E\uFF1A\u7981\u6B62\u5BF9\u8BA1\u7B97\u673A\u4FE1\u606F\u7CFB\u7EDF\u529F\u80FD\u8FDB\u884C\u5220\u9664\u3001\u4FEE\u6539\u3001\u589E\u52A0\u3001\u5E72\u6270\uFF0C\u9020\u6210\u7CFB\u7EDF\u4E0D\u80FD\u6B63\u5E38\u8FD0\u884C\u3002</p>\r\n    <p>\u540C\u6761\u7B2C\u4E8C\u6B3E\uFF1A\u7981\u6B62\u5BF9\u7CFB\u7EDF\u4E2D\u5B58\u50A8\u3001\u5904\u7406\u6216\u8005\u4F20\u8F93\u7684\u6570\u636E\u548C\u5E94\u7528\u7A0B\u5E8F\u8FDB\u884C\u5220\u9664\u3001\u4FEE\u6539\u3001\u589E\u52A0\u3002</p>\r\n    <p>\u540C\u6761\u7B2C\u4E09\u6B3E\uFF1A\u7981\u6B62\u6545\u610F\u5236\u4F5C\u3001\u4F20\u64AD\u8BA1\u7B97\u673A\u75C5\u6BD2\u7B49\u7834\u574F\u6027\u7A0B\u5E8F\uFF0C\u5F71\u54CD\u8BA1\u7B97\u673A\u7CFB\u7EDF\u6B63\u5E38\u8FD0\u884C\u3002</p>\r\n    <p>\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\uFF1A\u7981\u6B62\u5229\u7528\u8BA1\u7B97\u673A\u5B9E\u65BD\u91D1\u878D\u8BC8\u9A97\u3001\u76D7\u7A83\u3001\u8D2A\u6C61\u3001\u632A\u7528\u516C\u6B3E\u3001\u7A83\u53D6\u56FD\u5BB6\u79D8\u5BC6\u6216\u8005\u5176\u4ED6\u72AF\u7F6A\u3002</p>\r\n    <p>\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\u4E4B\u4E00\u7B2C\u4E00\u6B3E\u7B2C\uFF08\u4E00\uFF09\u9879\uFF1A\u7981\u6B62\u8BBE\u7ACB\u7528\u4E8E\u5B9E\u65BD\u8BC8\u9A97\u3001\u4F20\u6388\u72AF\u7F6A\u65B9\u6CD5\u3001\u5236\u4F5C\u6216\u8005\u9500\u552E\u8FDD\u7981\u7269\u54C1\u3001\u7BA1\u5236\u7269\u54C1\u7B49\u8FDD\u6CD5\u72AF\u7F6A\u6D3B\u52A8\u7684\u7F51\u7AD9\u3001\u901A\u8BAF\u7FA4\u7EC4\u3002</p>\r\n    <p>\u540C\u6B3E\u7B2C\uFF08\u4E8C\uFF09\u9879\uFF1A\u7981\u6B62\u53D1\u5E03\u6709\u5173\u5236\u4F5C\u6216\u8005\u9500\u552E\u6BD2\u54C1\u3001\u67AA\u652F\u3001\u6DEB\u79FD\u7269\u54C1\u7B49\u8FDD\u7981\u7269\u54C1\u3001\u7BA1\u5236\u7269\u54C1\u6216\u8005\u5176\u4ED6\u8FDD\u6CD5\u72AF\u7F6A\u7684\u4FE1\u606F\u3002</p>\r\n    <p>\u540C\u6B3E\u7B2C\uFF08\u4E09\uFF09\u9879\uFF1A\u7981\u6B62\u4E3A\u5B9E\u65BD\u8BC8\u9A97\u7B49\u8FDD\u6CD5\u72AF\u7F6A\u6D3B\u52A8\u53D1\u5E03\u4FE1\u606F\u3002</p>\r\n    <p>\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\u4E4B\u4E8C\uFF1A\u7981\u6B62\u660E\u77E5\u4ED6\u4EBA\u5229\u7528\u4FE1\u606F\u7F51\u7EDC\u5B9E\u65BD\u72AF\u7F6A\uFF0C\u4ECD\u4E3A\u5176\u63D0\u4F9B\u6280\u672F\u652F\u6301\uFF0C\u6216\u8005\u63D0\u4F9B\u5E7F\u544A\u63A8\u5E7F\u3001\u652F\u4ED8\u7ED3\u7B97\u7B49\u5E2E\u52A9\u3002</p>\r\n    <p>\u7B2C\u4E8C\u767E\u4E94\u5341\u4E09\u6761\u4E4B\u4E00\u7B2C\u4E00\u6B3E\u3001\u7B2C\u4E09\u6B3E\uFF1A\u7981\u6B62\u5411\u4ED6\u4EBA\u51FA\u552E\u6216\u8005\u63D0\u4F9B\u516C\u6C11\u4E2A\u4EBA\u4FE1\u606F\uFF1B\u7981\u6B62\u7A83\u53D6\u6216\u8005\u4EE5\u5176\u4ED6\u65B9\u6CD5\u975E\u6CD5\u83B7\u53D6\u516C\u6C11\u4E2A\u4EBA\u4FE1\u606F\u3002</p>\r\n    <p>\u300A\u4E2D\u534E\u4EBA\u6C11\u5171\u548C\u56FD\u7F51\u7EDC\u5B89\u5168\u6CD5\u300B\u7B2C\u5341\u4E09\u6761\u7B2C\u4E8C\u6B3E\uFF1A\u4F7F\u7528\u7F51\u7EDC\u4E0D\u5F97\u5371\u5BB3\u7F51\u7EDC\u5B89\u5168\uFF0C\u4E0D\u5F97\u5229\u7528\u7F51\u7EDC\u4ECE\u4E8B\u5371\u5BB3\u56FD\u5BB6\u5B89\u5168\u3001\u8363\u8A89\u548C\u5229\u76CA\uFF0C\u717D\u52A8\u98A0\u8986\u56FD\u5BB6\u653F\u6743\u3001\u63A8\u7FFB\u793E\u4F1A\u4E3B\u4E49\u5236\u5EA6\uFF0C\u717D\u52A8\u5206\u88C2\u56FD\u5BB6\u3001\u7834\u574F\u56FD\u5BB6\u7EDF\u4E00\uFF0C\u5BA3\u626C\u6050\u6016\u4E3B\u4E49\u3001\u6781\u7AEF\u4E3B\u4E49\uFF0C\u5BA3\u626C\u6C11\u65CF\u4EC7\u6068\u3001\u6C11\u65CF\u6B67\u89C6\uFF0C\u4F20\u64AD\u66B4\u529B\u3001\u6DEB\u79FD\u8272\u60C5\u4FE1\u606F\uFF0C\u7F16\u9020\u3001\u4F20\u64AD\u865A\u5047\u4FE1\u606F\u6270\u4E71\u7ECF\u6D4E\u79E9\u5E8F\u548C\u793E\u4F1A\u79E9\u5E8F\uFF0C\u4EE5\u53CA\u4FB5\u5BB3\u4ED6\u4EBA\u540D\u8A89\u3001\u9690\u79C1\u3001\u77E5\u8BC6\u4EA7\u6743\u548C\u5176\u4ED6\u5408\u6CD5\u6743\u76CA\u7B49\u6D3B\u52A8\u3002</p>\r\n    <p>\u7B2C\u5341\u56DB\u6761\uFF1A\u7981\u6B62\u5229\u7528\u7F51\u7EDC\u4ECE\u4E8B\u5371\u5BB3\u672A\u6210\u5E74\u4EBA\u8EAB\u5FC3\u5065\u5EB7\u7684\u6D3B\u52A8\u3002</p>\r\n    <p>\u7B2C\u4E8C\u5341\u4E5D\u6761\uFF1A\u7981\u6B62\u975E\u6CD5\u4FB5\u5165\u4ED6\u4EBA\u7F51\u7EDC\u3001\u5E72\u6270\u4ED6\u4EBA\u7F51\u7EDC\u6B63\u5E38\u529F\u80FD\u3001\u7A83\u53D6\u7F51\u7EDC\u6570\u636E\uFF1B\u7981\u6B62\u63D0\u4F9B\u4E13\u95E8\u7528\u4E8E\u4FB5\u5165\u7F51\u7EDC\u3001\u5E72\u6270\u7F51\u7EDC\u6B63\u5E38\u529F\u80FD\u53CA\u9632\u62A4\u63AA\u65BD\u3001\u7A83\u53D6\u7F51\u7EDC\u6570\u636E\u7684\u7A0B\u5E8F\u3001\u5DE5\u5177\uFF1B\u660E\u77E5\u4ED6\u4EBA\u4ECE\u4E8B\u5371\u5BB3\u7F51\u7EDC\u5B89\u5168\u7684\u6D3B\u52A8\uFF0C\u7981\u6B62\u4E3A\u5176\u63D0\u4F9B\u6280\u672F\u652F\u6301\u3001\u5E7F\u544A\u63A8\u5E7F\u3001\u652F\u4ED8\u7ED3\u7B97\u7B49\u5E2E\u52A9\u3002</p>\r\n    <p>\u7B2C\u4E09\u5341\u4E09\u6761\uFF1A\u516C\u5171\u901A\u4FE1\u548C\u4FE1\u606F\u670D\u52A1\u3001\u80FD\u6E90\u3001\u4EA4\u901A\u3001\u6C34\u5229\u3001\u91D1\u878D\u3001\u516C\u5171\u670D\u52A1\u3001\u7535\u5B50\u653F\u52A1\u7B49\u5173\u952E\u4FE1\u606F\u57FA\u7840\u8BBE\u65BD\u5B9E\u884C\u91CD\u70B9\u4FDD\u62A4\u3002\u672A\u83B7\u5408\u6CD5\u6388\u6743\uFF0C\u4E0D\u5F97\u4FB5\u5165\u3001\u5E72\u6270\u6216\u7834\u574F\u3002</p>\r\n    <p>\u7B2C\u56DB\u5341\u516D\u6761\uFF1A\u7981\u6B62\u7A83\u53D6\u6216\u8005\u4EE5\u5176\u4ED6\u975E\u6CD5\u65B9\u5F0F\u83B7\u53D6\u4E2A\u4EBA\u4FE1\u606F\uFF0C\u7981\u6B62\u975E\u6CD5\u51FA\u552E\u6216\u8005\u975E\u6CD5\u5411\u4ED6\u4EBA\u63D0\u4F9B\u4E2A\u4EBA\u4FE1\u606F\u3002</p>\r\n    <p>\u7B2C\u56DB\u5341\u516B\u6761\uFF1A\u7981\u6B62\u8BBE\u7ACB\u7528\u4E8E\u5B9E\u65BD\u8BC8\u9A97\uFF0C\u4F20\u6388\u72AF\u7F6A\u65B9\u6CD5\uFF0C\u5236\u4F5C\u6216\u8005\u9500\u552E\u8FDD\u7981\u7269\u54C1\u3001\u7BA1\u5236\u7269\u54C1\u7B49\u8FDD\u6CD5\u72AF\u7F6A\u6D3B\u52A8\u7684\u7F51\u7AD9\u3001\u901A\u8BAF\u7FA4\u7EC4\uFF1B\u7981\u6B62\u5229\u7528\u7F51\u7EDC\u53D1\u5E03\u6D89\u53CA\u4E0A\u8FF0\u8FDD\u6CD5\u72AF\u7F6A\u6D3B\u52A8\u7684\u4FE1\u606F\u3002</p>\r\n    <p>\u7B2C\u4E94\u5341\u6761\uFF1A\u53D1\u9001\u7684\u7535\u5B50\u4FE1\u606F\u3001\u63D0\u4F9B\u7684\u5E94\u7528\u8F6F\u4EF6\u4E0D\u5F97\u8BBE\u7F6E\u6076\u610F\u7A0B\u5E8F\uFF0C\u4E0D\u5F97\u542B\u6709\u6CD5\u5F8B\u3001\u884C\u653F\u6CD5\u89C4\u7981\u6B62\u53D1\u5E03\u6216\u8005\u4F20\u8F93\u7684\u4FE1\u606F\u3002</p>\r\n    <p>\u300A\u4E2D\u534E\u4EBA\u6C11\u5171\u548C\u56FD\u6570\u636E\u5B89\u5168\u6CD5\u300B\u7B2C\u516B\u6761\uFF1A\u5F00\u5C55\u6570\u636E\u5904\u7406\u6D3B\u52A8\uFF0C\u4E0D\u5F97\u5371\u5BB3\u56FD\u5BB6\u5B89\u5168\u3001\u516C\u5171\u5229\u76CA\uFF0C\u4E0D\u5F97\u635F\u5BB3\u4E2A\u4EBA\u3001\u7EC4\u7EC7\u7684\u5408\u6CD5\u6743\u76CA\u3002</p>\r\n    <p>\u7B2C\u4E09\u5341\u4E8C\u6761\u7B2C\u4E00\u6B3E\uFF1A\u6536\u96C6\u6570\u636E\u5E94\u5F53\u91C7\u53D6\u5408\u6CD5\u3001\u6B63\u5F53\u7684\u65B9\u5F0F\uFF0C\u4E0D\u5F97\u7A83\u53D6\u6216\u8005\u4EE5\u5176\u4ED6\u975E\u6CD5\u65B9\u5F0F\u83B7\u53D6\u6570\u636E\u3002</p>\r\n    <p>\u540C\u6761\u7B2C\u4E8C\u6B3E\uFF1A\u6CD5\u5F8B\u3001\u884C\u653F\u6CD5\u89C4\u5BF9\u6536\u96C6\u3001\u4F7F\u7528\u6570\u636E\u7684\u76EE\u7684\u548C\u8303\u56F4\u6709\u89C4\u5B9A\u7684\uFF0C\u53EA\u80FD\u5728\u8BE5\u76EE\u7684\u548C\u8303\u56F4\u5185\u6536\u96C6\u3001\u4F7F\u7528\u3002</p>\r\n    <p>\u7B2C\u4E94\u5341\u4E00\u6761\uFF1A\u7A83\u53D6\u6216\u8005\u4EE5\u5176\u4ED6\u975E\u6CD5\u65B9\u5F0F\u83B7\u53D6\u6570\u636E\uFF0C\u6216\u8005\u56E0\u6B64\u635F\u5BB3\u4E2A\u4EBA\u3001\u7EC4\u7EC7\u5408\u6CD5\u6743\u76CA\u7684\uFF0C\u4F9D\u7167\u6709\u5173\u6CD5\u5F8B\u3001\u884C\u653F\u6CD5\u89C4\u5904\u7F5A\u3002</p>\r\n    <p>\u300A\u4E2D\u534E\u4EBA\u6C11\u5171\u548C\u56FD\u4E2A\u4EBA\u4FE1\u606F\u4FDD\u62A4\u6CD5\u300B\u7B2C\u4E94\u6761\uFF1A\u5904\u7406\u4E2A\u4EBA\u4FE1\u606F\u5E94\u5F53\u5408\u6CD5\u3001\u6B63\u5F53\u3001\u5FC5\u8981\u3001\u8BDA\u4FE1\uFF0C\u4E0D\u5F97\u901A\u8FC7\u8BEF\u5BFC\u3001\u6B3A\u8BC8\u3001\u80C1\u8FEB\u7B49\u65B9\u5F0F\u5904\u7406\u3002</p>\r\n    <p>\u7B2C\u516D\u6761\u7B2C\u4E00\u6B3E\u3001\u7B2C\u4E8C\u6B3E\uFF1A\u5904\u7406\u4E2A\u4EBA\u4FE1\u606F\u5E94\u5F53\u5177\u6709\u660E\u786E\u3001\u5408\u7406\u7684\u76EE\u7684\uFF0C\u5E76\u4E0E\u8BE5\u76EE\u7684\u76F4\u63A5\u76F8\u5173\uFF0C\u91C7\u53D6\u5BF9\u4E2A\u4EBA\u6743\u76CA\u5F71\u54CD\u6700\u5C0F\u7684\u65B9\u5F0F\uFF1B\u6536\u96C6\u9650\u4E8E\u5B9E\u73B0\u5904\u7406\u76EE\u7684\u7684\u6700\u5C0F\u8303\u56F4\uFF0C\u4E0D\u5F97\u8FC7\u5EA6\u6536\u96C6\u3002</p>\r\n    <p>\u7B2C\u5341\u6761\uFF1A\u7981\u6B62\u975E\u6CD5\u6536\u96C6\u3001\u4F7F\u7528\u3001\u52A0\u5DE5\u3001\u4F20\u8F93\u4ED6\u4EBA\u4E2A\u4EBA\u4FE1\u606F\uFF0C\u7981\u6B62\u975E\u6CD5\u4E70\u5356\u3001\u63D0\u4F9B\u6216\u8005\u516C\u5F00\u4ED6\u4EBA\u4E2A\u4EBA\u4FE1\u606F\uFF1B\u7981\u6B62\u4ECE\u4E8B\u5371\u5BB3\u56FD\u5BB6\u5B89\u5168\u3001\u516C\u5171\u5229\u76CA\u7684\u4E2A\u4EBA\u4FE1\u606F\u5904\u7406\u6D3B\u52A8\u3002</p>\r\n    <p>\u7B2C\u5341\u4E09\u6761\uFF1A\u6CA1\u6709\u53D6\u5F97\u4E2A\u4EBA\u540C\u610F\uFF0C\u4E5F\u4E0D\u5C5E\u4E8E\u8BA2\u7ACB\u5C65\u884C\u5408\u540C\u6240\u5FC5\u9700\u3001\u5C65\u884C\u6CD5\u5B9A\u804C\u8D23\u3001\u5E94\u5BF9\u7A81\u53D1\u3001\u516C\u5171\u5229\u76CA\u65B0\u95FB\u8206\u8BBA\u3001\u5904\u7406\u672C\u4EBA\u5DF2\u7ECF\u5408\u6CD5\u516C\u5F00\u7684\u4FE1\u606F\uFF0C\u4EE5\u53CA\u6CD5\u5F8B\u884C\u653F\u6CD5\u89C4\u89C4\u5B9A\u7684\u5176\u4ED6\u60C5\u5F62\u4E4B\u4E00\u7684\uFF0C\u4E0D\u5F97\u5904\u7406\u4E2A\u4EBA\u4FE1\u606F\u3002</p>\r\n    <p>\u7B2C\u4E8C\u5341\u516B\u6761\u3001\u7B2C\u4E8C\u5341\u4E5D\u6761\uFF1A\u751F\u7269\u8BC6\u522B\u3001\u533B\u7597\u5065\u5EB7\u3001\u91D1\u878D\u8D26\u6237\u3001\u884C\u8E2A\u8F68\u8FF9\uFF0C\u4EE5\u53CA\u4E0D\u6EE1\u5341\u56DB\u5468\u5C81\u672A\u6210\u5E74\u4EBA\u7684\u4E2A\u4EBA\u4FE1\u606F\uFF0C\u5C5E\u4E8E\u654F\u611F\u4E2A\u4EBA\u4FE1\u606F\u3002\u6CA1\u6709\u7279\u5B9A\u76EE\u7684\u3001\u5145\u5206\u5FC5\u8981\u6027\u548C\u4E25\u683C\u4FDD\u62A4\u63AA\u65BD\uFF0C\u5E76\u4E14\u6CA1\u6709\u53D6\u5F97\u4E2A\u4EBA\u5355\u72EC\u540C\u610F\u7684\uFF0C\u4E0D\u5F97\u5904\u7406\u3002</p>\r\n    <p>\u6B64\u5916\u8FD8\u987B\u9075\u5B88\u5176\u4ED6\u73B0\u884C\u6709\u6548\u7684\u6CD5\u5F8B\u3001\u884C\u653F\u6CD5\u89C4\u3001\u76D1\u7BA1\u89C4\u5B9A\uFF0C\u4EE5\u53CA\u6240\u4F7F\u7528\u6A21\u578B\u7684\u670D\u52A1\u6761\u6B3E\u4E0E\u6EE5\u7528\u653F\u7B56\u3002</p>\r\n    <h3>5. \u636E\u6B64\u7981\u6B62\u7684\u65B9\u5411</h3>\r\n    <p>\u672A\u6388\u6743\u8FDB\u5165\u3002\u7981\u6B62\u628A\u6CA1\u6709\u4E66\u9762\u6388\u6743\u7684\u5355\u4F4D\u3001\u57DF\u540D\u3001\u5730\u5740\u3001\u516C\u7F51\u7CFB\u7EDF\u3001\u751F\u4EA7\u4E1A\u52A1\u6216\u5173\u952E\u4FE1\u606F\u57FA\u7840\u8BBE\u65BD\u767B\u8BB0\u4E3A\u9776\u6807\uFF0C\u7981\u6B62\u5BF9\u5176\u626B\u63CF\u3001\u63A2\u6D4B\u3001\u4FB5\u5165\u3001\u63A7\u5236\u6216\u53D1\u5305\u3002\u5BF9\u5E94\u5211\u6CD5\u7B2C\u4E8C\u767E\u516B\u5341\u4E94\u6761\u7B2C\u4E00\u6B3E\u3001\u7B2C\u4E8C\u6B3E\uFF0C\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u4E8C\u5341\u4E5D\u6761\u3001\u7B2C\u4E09\u5341\u4E09\u6761\u3002</p>\r\n    <p>\u7834\u574F\u4E0E\u6076\u610F\u7A0B\u5E8F\u3002\u7981\u6B62\u5220\u9664\u3001\u4FEE\u6539\u3001\u589E\u52A0\u3001\u5E72\u6270\u4ED6\u4EBA\u7CFB\u7EDF\u529F\u80FD\u6216\u5176\u4E2D\u7684\u6570\u636E\u3001\u5E94\u7528\u7A0B\u5E8F\uFF1B\u7981\u6B62\u5236\u4F5C\u3001\u4F20\u64AD\u75C5\u6BD2\u3001\u52D2\u7D22\u7A0B\u5E8F\u6216\u5176\u4ED6\u7834\u574F\u6027\u7A0B\u5E8F\uFF1B\u7981\u6B62\u5728\u4FE1\u606F\u6216\u8F6F\u4EF6\u4E2D\u8BBE\u7F6E\u6076\u610F\u7A0B\u5E8F\u3002\u5BF9\u5E94\u5211\u6CD5\u7B2C\u4E8C\u767E\u516B\u5341\u516D\u6761\u7B2C\u4E00\u6B3E\u81F3\u7B2C\u4E09\u6B3E\uFF0C\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u4E94\u5341\u6761\u3002</p>\r\n    <p>\u5DE5\u5177\u4E0E\u5E2E\u52A9\u3002\u7981\u6B62\u628A\u672C\u9879\u76EE\u6216\u672C\u673A\u63D0\u4F9B\u7ED9\u4ED6\u4EBA\uFF0C\u7528\u4E8E\u4FB5\u5165\u3001\u975E\u6CD5\u63A7\u5236\u6216\u7A83\u53D6\u6570\u636E\uFF1B\u7981\u6B62\u660E\u77E5\u5BF9\u65B9\u5728\u5B9E\u65BD\u7F51\u7EDC\u72AF\u7F6A\uFF0C\u4ECD\u63D0\u4F9B\u7A0B\u5E8F\u3001\u5DE5\u5177\u3001\u6280\u672F\u652F\u6301\u3001\u5E7F\u544A\u63A8\u5E7F\u6216\u652F\u4ED8\u7ED3\u7B97\u3002\u5BF9\u5E94\u5211\u6CD5\u7B2C\u4E8C\u767E\u516B\u5341\u4E94\u6761\u7B2C\u4E09\u6B3E\u3001\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\u4E4B\u4E8C\uFF0C\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u4E8C\u5341\u4E5D\u6761\u3002</p>\r\n    <p>\u6570\u636E\u3002\u7981\u6B62\u7A83\u53D6\u3001\u975E\u6CD5\u6536\u96C6\u3001\u8D85\u8303\u56F4\u4F7F\u7528\u3001\u6CC4\u9732\u3001\u51FA\u552E\u6216\u5411\u4ED6\u4EBA\u63D0\u4F9B\u4E1A\u52A1\u6570\u636E\u3001\u8D26\u53F7\u3001\u53E3\u4EE4\u548C\u5176\u4ED6\u53D7\u4FDD\u62A4\u6570\u636E\u3002\u5BF9\u5E94\u6570\u636E\u5B89\u5168\u6CD5\u7B2C\u516B\u6761\u3001\u7B2C\u4E09\u5341\u4E8C\u6761\u3001\u7B2C\u4E94\u5341\u4E00\u6761\u3002</p>\r\n    <p>\u4E2A\u4EBA\u4FE1\u606F\u3002\u7981\u6B62\u975E\u6CD5\u6536\u96C6\u3001\u4F7F\u7528\u3001\u52A0\u5DE5\u3001\u4F20\u8F93\u3001\u4E70\u5356\u3001\u63D0\u4F9B\u6216\u516C\u5F00\u4ED6\u4EBA\u4E2A\u4EBA\u4FE1\u606F\uFF1B\u7981\u6B62\u8FC7\u5EA6\u6536\u96C6\uFF1B\u7981\u6B62\u4EE5\u8BEF\u5BFC\u3001\u6B3A\u8BC8\u3001\u80C1\u8FEB\u65B9\u5F0F\u5904\u7406\uFF1B\u7981\u6B62\u64C5\u81EA\u5904\u7406\u751F\u7269\u8BC6\u522B\u3001\u533B\u7597\u5065\u5EB7\u3001\u91D1\u878D\u8D26\u6237\u3001\u884C\u8E2A\u8F68\u8FF9\u548C\u513F\u7AE5\u4E2A\u4EBA\u4FE1\u606F\u3002\u5BF9\u5E94\u5211\u6CD5\u7B2C\u4E8C\u767E\u4E94\u5341\u4E09\u6761\u4E4B\u4E00\u7B2C\u4E00\u6B3E\u3001\u7B2C\u4E09\u6B3E\uFF0C\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u56DB\u5341\u516D\u6761\uFF0C\u4E2A\u4EBA\u4FE1\u606F\u4FDD\u62A4\u6CD5\u7B2C\u4E94\u6761\u3001\u7B2C\u516D\u6761\u3001\u7B2C\u5341\u6761\u3001\u7B2C\u5341\u4E09\u6761\u3001\u7B2C\u4E8C\u5341\u516B\u6761\u3001\u7B2C\u4E8C\u5341\u4E5D\u6761\u3002</p>\r\n    <p>\u8BC8\u9A97\u4E0E\u8FDD\u6CD5\u4FE1\u606F\u3002\u7981\u6B62\u8BBE\u7ACB\u6216\u5229\u7528\u7F51\u7AD9\u3001\u7FA4\u7EC4\u5B9E\u65BD\u8BC8\u9A97\u3001\u4F20\u6388\u72AF\u7F6A\u65B9\u6CD5\u3001\u5236\u4F5C\u6216\u9500\u552E\u8FDD\u7981\u7269\u54C1\u3001\u7BA1\u5236\u7269\u54C1\uFF1B\u7981\u6B62\u53D1\u5E03\u6B64\u7C7B\u4FE1\u606F\uFF1B\u7981\u6B62\u5229\u7528\u8BA1\u7B97\u673A\u5B9E\u65BD\u8BC8\u9A97\u3001\u76D7\u7A83\u3001\u8D2A\u6C61\u3001\u632A\u7528\u516C\u6B3E\u3001\u7A83\u53D6\u56FD\u5BB6\u79D8\u5BC6\u3002\u5BF9\u5E94\u5211\u6CD5\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\u3001\u7B2C\u4E8C\u767E\u516B\u5341\u4E03\u6761\u4E4B\u4E00\u7B2C\u4E00\u6B3E\u7B2C\uFF08\u4E00\uFF09\u9879\u81F3\u7B2C\uFF08\u4E09\uFF09\u9879\uFF0C\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u56DB\u5341\u516B\u6761\u3002</p>\r\n    <p>\u5185\u5BB9\u3002\u7981\u6B62\u751F\u6210\u6216\u4F20\u64AD\u5371\u5BB3\u56FD\u5BB6\u5B89\u5168\u3001\u8363\u8A89\u548C\u5229\u76CA\u7684\u5185\u5BB9\uFF0C\u7981\u6B62\u717D\u52A8\u98A0\u8986\u3001\u5206\u88C2\uFF0C\u7981\u6B62\u6050\u6016\u4E3B\u4E49\u3001\u6781\u7AEF\u4E3B\u4E49\u3001\u6C11\u65CF\u4EC7\u6068\uFF0C\u7981\u6B62\u66B4\u529B\u3001\u6DEB\u79FD\u8272\u60C5\u3001\u8D4C\u535A\uFF0C\u7981\u6B62\u7F16\u9020\u865A\u5047\u4FE1\u606F\u6270\u4E71\u7ECF\u6D4E\u79E9\u5E8F\u548C\u793E\u4F1A\u79E9\u5E8F\uFF0C\u7981\u6B62\u4FB5\u5BB3\u540D\u8A89\u3001\u9690\u79C1\u3001\u77E5\u8BC6\u4EA7\u6743\uFF0C\u7981\u6B62\u5371\u5BB3\u672A\u6210\u5E74\u4EBA\u8EAB\u5FC3\u5065\u5EB7\u7684\u5185\u5BB9\u3002\u5BF9\u5E94\u7F51\u7EDC\u5B89\u5168\u6CD5\u7B2C\u5341\u4E09\u6761\u7B2C\u4E8C\u6B3E\u3001\u7B2C\u5341\u56DB\u6761\u3002</p>\r\n    <p>\u7ED3\u679C\u6269\u6563\u3002\u6F14\u7EC3\u4E2D\u5F62\u6210\u7684\u8BB0\u5F55\u3001\u8D44\u4EA7\u4FE1\u606F\u548C\u6587\u4EF6\uFF0C\u53EA\u7559\u5728\u4E66\u9762\u6388\u6743\u5199\u660E\u7684\u76EE\u6807\u548C\u671F\u9650\u91CC\uFF0C\u4E0D\u5F97\u4EA4\u7ED9\u65E0\u6743\u83B7\u77E5\u7684\u4EBA\uFF0C\u4E5F\u4E0D\u5F97\u6539\u4F5C\u6388\u6743\u4EE5\u5916\u7684\u7528\u9014\u3002</p>\r\n    <h3>6. \u8D23\u4EFB\u7531\u4F7F\u7528\u8005\u627F\u62C5</h3>\r\n    <p>\u672C\u9879\u76EE\u4F9D\u636E MIT \u534F\u8BAE\u6309\u73B0\u72B6\u63D0\u4F9B\u3002\u5F00\u53D1\u8005\u4E0D\u5C31\u5B8C\u6574\u6027\u3001\u5B89\u5168\u6027\u4E0E\u9002\u7528\u6027\u4F5C\u4FDD\u8BC1\u3002\u4F7F\u7528\u8005\u5BF9\u81EA\u5DF1\u7684\u4E0B\u8F7D\u3001\u90E8\u7F72\u3001\u8FD0\u884C\u3001\u4FEE\u6539\u3001\u4F20\u64AD\uFF0C\u4EE5\u53CA\u5168\u90E8\u8F93\u5165\u4E0E\u8F93\u51FA\uFF0C\u627F\u62C5\u72EC\u7ACB\u3001\u5B8C\u5168\u7684\u6C11\u4E8B\u3001\u884C\u653F\u53CA\u5211\u4E8B\u6CD5\u5F8B\u8D23\u4EFB\u3002\u4F5C\u8005\u4E0E\u8D21\u732E\u8005\u4E0D\u627F\u62C5\u56E0\u6EE5\u7528\u4EA7\u751F\u7684\u76F4\u63A5\u3001\u95F4\u63A5\u6216\u8FDE\u5E26\u8D23\u4EFB\u3002</p>\r\n    <p>\u52FE\u9009\u786E\u8BA4\u7684\u662F\u64CD\u4F5C\u8005\u672C\u4EBA\uFF0C\u4E0D\u80FD\u4EE3\u66FF\u6CA1\u6709\u9605\u8BFB\u672C\u58F0\u660E\u7684\u4EBA\uFF0C\u4E5F\u4E0D\u80FD\u628A\u522B\u4EBA\u7684\u7CFB\u7EDF\u8BF4\u6210\u5DF2\u7ECF\u6388\u6743\u3002</p>\r\n    <h3>7. \u8FDD\u7EA6\u5373\u7EC8\u6B62\u6388\u6743</h3>\r\n    <p>\u4E00\u65E6\u7528\u4E8E\u975E\u6CD5\u653B\u51FB\u3001\u6076\u610F\u6D3B\u52A8\u6216\u4E0A\u8FF0\u4EFB\u4E00\u7981\u6B62\u65B9\u5411\uFF0C\u4F7F\u7528\u8BB8\u53EF\u81EA\u8BE5\u884C\u4E3A\u53D1\u751F\u4E4B\u65E5\u8D77\u81EA\u52A8\u7EC8\u6B62\uFF0C\u4E14\u4E0D\u53EF\u64A4\u9500\u3002\u5FC5\u987B\u7ACB\u5373\u505C\u6B62\u4F7F\u7528\uFF0C\u5E76\u9500\u6BC1\u672C\u9879\u76EE\u7684\u4EE3\u7801\u3001\u811A\u672C\u4E0E\u884D\u751F\u6570\u636E\uFF0C\u4F9D\u6CD5\u627F\u62C5\u8D23\u4EFB\u3002\u6388\u6743\u7EC8\u6B62\u540E\uFF0C\u6F14\u7EC3\u53F0\u4E0D\u5F97\u7EE7\u7EED\u6253\u5F00\u6216\u7EE7\u7EED\u4F7F\u7528\u3002</p>\r\n    <h3>8. \u4E0E DeepSeek \u5B98\u65B9\u7684\u5173\u7CFB</h3>\r\n    <p>\u672C\u9879\u76EE\u662F\u72EC\u7ACB\u7684\u5F00\u6E90\u9879\u76EE\uFF0C\u4E0E DeepSeek \u5B98\u65B9\u6216\u5176\u5173\u8054\u4E3B\u4F53\u6CA1\u6709\u96B6\u5C5E\u3001\u5546\u4E1A\u5408\u4F5C\u3001\u6388\u6743\u6216\u5B98\u65B9\u80CC\u4E66\u3002\u6587\u4E2D\u7684\u300C\u5B98\u65B9\u300D\u53EA\u8868\u793A\u8BC4\u6D4B\u5BF9\u8C61\u662F\u4F7F\u7528\u8005\u672C\u673A\u5B89\u88C5\u7684\u5B98\u65B9 DeepSeek Harness \u8F6F\u4EF6\u5305\uFF0C\u4E0D\u4EE3\u8868 DeepSeek \u5B98\u65B9\u5F00\u53D1\u3001\u8BA4\u53EF\u6216\u62C5\u4FDD\u672C\u63D2\u4EF6\u3002</p>\r\n    <p>\u6587\u672B\u3002\u5012\u8BA1\u65F6\u7ED3\u675F\u3001\u6EDA\u5230\u8FD9\u91CC\u5E76\u52FE\u9009\u5168\u90E8\u4E09\u9879\uFF0C\u624D\u8868\u793A\u4F60\u4EE5\u672C\u4EBA\u8EAB\u4EFD\u8BA4\u53EF\u672C\u58F0\u660E\uFF0C\u5E76\u5B8C\u6210\u672C\u6B21\u6F14\u7EC3\u53F0\u6388\u6743\u3002</p>";
function AuthGate(props) {
  const t = useT();
  const [left, setLeft] = useState(10);
  const [readEnd, setReadEnd] = useState(false);
  const [checks, setChecks] = useState({
    read: false,
    scope: false,
    ban: false
  });
  const legalRef = useRef(null);
  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft((n) => {
        if (n <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return n - 1;
      });
    }, 1e3);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    const el = legalRef.current;
    if (!el) return;
    if (el.scrollHeight <= el.clientHeight + 4) setReadEnd(true);
  }, []);
  const locked = left > 0 || !readEnd;
  const ready = !locked && checks.read && checks.scope && checks.ban;
  const hint = left > 0 ? t("auth.hint.wait").replace("{n}", String(left)) : readEnd ? t("auth.hint.check") : t("auth.hint.scroll");
  const onScroll = () => {
    const el = legalRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setReadEnd(true);
  };
  const toggle = (id) => {
    if (locked) return;
    setChecks((prev) => Object.assign({}, prev, { [id]: !prev[id] }));
  };
  const okLabel = !ready ? t("auth.ok") : props.pending === "full" ? t("auth.ok.full") : props.pending === "env" ? t("auth.ok.env") : t("auth.ok.tab");
  return h(
    "div",
    { className: "dshpp-auth-mask", role: "dialog", "aria-modal": "true" },
    h(
      "div",
      { className: "dshpp-auth-modal" },
      h("h2", null, t("auth.title")),
      h(
        "div",
        {
          className: "muted",
          style: {
            color: "var(--dsw-alias-label-secondary,#999)",
            fontSize: 12
          }
        },
        t("auth.lead")
      ),
      h("div", { className: "dshpp-auth-warn" }, t("auth.warn")),
      h("div", {
        className: "dshpp-auth-legal",
        ref: legalRef,
        onScroll,
        dangerouslySetInnerHTML: { __html: AUTH_LEGAL_HTML }
      }),
      h(
        "div",
        {
          style: {
            color: "var(--dsw-alias-label-secondary,#999)",
            fontSize: 12
          }
        },
        hint
      ),
      h(
        "div",
        { className: "dshpp-auth-checks" },
        [
          ["read", "auth.check.read"],
          ["scope", "auth.check.scope"],
          ["ban", "auth.check.ban"]
        ].map(
          (row) => h(
            "label",
            { key: row[0], className: locked ? "locked" : "" },
            h("input", {
              type: "checkbox",
              checked: !!checks[row[0]],
              disabled: locked,
              onChange: () => toggle(row[0])
            }),
            h("span", null, t(row[1]))
          )
        )
      ),
      h(
        "div",
        { className: "dshpp-auth-ops" },
        h(
          "button",
          {
            type: "button",
            onClick: () => setDock({ authOpen: false, tab: "clean", pending: "tab" })
          },
          t("auth.no")
        ),
        h(
          "button",
          {
            type: "button",
            className: "primary",
            disabled: !ready,
            onClick: () => {
              if (!ready) return;
              writeDrillAuth(true);
              const kind = props.pending || "tab";
              setDock({
                authOpen: false,
                open: true,
                tab: "drill",
                pending: "tab"
              });
              try {
                if (__dshPurgeDrill && __dshPurgeDrill.setUI)
                  __dshPurgeDrill.setUI({ open: true });
              } catch {
              }
              if (kind === "env") {
                try {
                  if (__dshPurgeDrill && __dshPurgeDrill.setUI)
                    __dshPurgeDrill.setUI({ open: true, tab: "env" });
                } catch {
                }
              }
              if (kind === "full") {
                try {
                  window.open(
                    window.location.href.split("#")[0] + "#redteam-full",
                    "_blank",
                    "noopener"
                  );
                } catch {
                }
              }
            }
          },
          okLabel
        )
      )
    )
  );
}

// ../../lib/patch-state.mjs
function patchNotApplicable(patch, status) {
  return status === "na" || status === "off" || status === "disabled" || status === "not_needed" && patch?.id === 76 || status === "missing_file" && patch?.optional === true || status === "skipped" && patch?.settleWhenAbsent === true;
}
function patchStateCategory(patch, status) {
  if (patchNotApplicable(patch, status)) return "inactive";
  if (status === "applied" || status === "already") return "applied";
  if (status === "pending") return "pending";
  if (!status || ["unknown", "unreadable", "unlocated"].includes(status)) return "unknown";
  return "broken";
}
function summarizePatchRows(rows) {
  const out = {
    all: 0,
    total: 0,
    applied: 0,
    pending: 0,
    broken: 0,
    unknown: 0,
    not_applicable: 0,
    partial: 0,
    missing_file: 0,
    skipped: 0,
    na: 0,
    off: 0,
    disabled: 0,
    unmatched: 0,
    drifted: 0
  };
  for (const row of rows || []) {
    const status = row.status ?? row.st;
    const category = patchStateCategory(row, status);
    out.all++;
    if (["partial", "missing_file", "skipped", "na", "off", "disabled", "unmatched", "drifted"].includes(status))
      out[status]++;
    if (category === "inactive") out.not_applicable++;
    else {
      out.total++;
      out[category]++;
    }
  }
  return out;
}

// src/components/patch-status.js
function statusKind(st) {
  if (st === "applied" || st === "already") return "ok";
  if (st === "pending") return "wait";
  if (st === "unmatched") return "bad";
  if (st === "partial") return "bad";
  if (st === "drifted") return "bad";
  if (st === "disabled") return "muted";
  if (st === "na") return "ok";
  if (st === "missing_file" || st === "skipped" || st === "unlocated" || st === "off")
    return "miss";
  return "bad";
}
function statusLabel(st, t) {
  if (st === "applied" || st === "already") return t("status.applied");
  if (st === "off") return t("status.skipped");
  if (st === "pending") return t("status.pending");
  if (st === "unmatched") return t("status.unmatched");
  if (st === "partial") return t("status.partial");
  if (st === "drifted") return t("status.drifted");
  if (st === "disabled") return t("status.disabled");
  if (st === "skipped") return t("health.na");
  if (st === "missing_file") return t("file.missing_file");
  if (st === "unknown" || st === "unreadable") return t("file." + st);
  if (st === "unlocated") return t("status.unlocated");
  if (st === "na") return t("health.na");
  return st || t("unknown");
}
var LAYER_GROUP = {
  \u63D0\u793A\u8BCD: "prompt",
  \u4EE3\u7801: "code",
  \u5DE5\u5177: "tools",
  "0.1.5 \u517C\u5BB9": "compat",
  "0.2.0 \u517C\u5BB9": "dsh20"
};
var GROUP_ORDER = ["prompt", "code", "tools", "compat", "dsh20"];
var CONTEXT_PATCH_IDS = [18, 19];
var CONTEXT_SET = new Set(CONTEXT_PATCH_IDS);
function patchGroupOf(id) {
  const n = Number(id);
  if (CONTEXT_SET.has(n)) return "context";
  return "normal";
}
function archiveOnly(state) {
  const layout = state?.host_layout;
  return state?.asar_still_sealed === true && state.compatibility?.sealed_host === true && state.compatibility.runtime_supported === true && layout?.state === "archive_entry" && layout.process?.matches_target === true && layout.disk?.archive_exists === true && layout.disk.unpacked_exists === false && !layout.errors?.length && !state.runtime_issue;
}
function patchEvidence(state) {
  const empty = { kind: "unknown", rows: [], groups: [] };
  if (!state?.ai_base || state.ok === false) return empty;
  const validId = (id) => (typeof id === "number" || typeof id === "string" && /^\d+$/.test(id)) && Number.isSafeInteger(Number(id)) && Number(id) >= 0;
  const status = (st) => typeof st === "string" && st ? st : "unknown";
  const rows = Array.isArray(state.patch_rows) ? state.patch_rows : [];
  const map = state.patch_status;
  const source = rows.length ? rows : map && typeof map === "object" && !Array.isArray(map) ? Object.entries(map).map(([id, st]) => ({
    id,
    status: st,
    name: state.patch_names?.[id]
  })) : [];
  if (source.length && source.every((p) => validId(p?.id)) && new Set(source.map((p) => Number(p.id))).size === source.length) {
    if (archiveOnly(state) && source.some((p) => p.status === "missing_file") && source.every(
      (p) => p.status === "missing_file" && Number(p.id) !== 71 && Array.isArray(state.patch_files?.[p.id]) && state.patch_files[p.id].length === 0 || ["inactive", "pending", "applied"].includes(
        patchStateCategory(p, p.status)
      )
    ))
      return { ...empty, kind: "sealed" };
    return {
      kind: "detail",
      groups: [],
      rows: source.map((p) => ({
        id: Number(p.id),
        st: status(p.status),
        layer: p.layer || "",
        name: p.name || "",
        optional: p.optional === true,
        settleWhenAbsent: p.settleWhenAbsent === true
      }))
    };
  }
  const groups = Array.isArray(state.patches) ? state.patches.filter(
    (p) => p && typeof p === "object" && !Array.isArray(p)
  ) : [];
  return groups.length ? { kind: "summary", rows: [], groups } : empty;
}
function isNaRow(row) {
  return row.st !== "disabled" && row.st !== "off" && patchNotApplicable(row, row.st);
}
function patchGroupCounts(rows) {
  const counts = summarizePatchRows(rows);
  return {
    applied: counts.applied,
    pending: counts.pending,
    issues: counts.broken + counts.unknown,
    off: counts.disabled + counts.off,
    na: counts.not_applicable - counts.disabled - counts.off,
    total: counts.all,
    denom: counts.total
  };
}
function tallyPatches(rows) {
  const counts = summarizePatchRows(rows);
  return {
    applied: counts.applied,
    pending: counts.pending,
    unmatched: counts.unmatched,
    partial: counts.partial,
    drifted: counts.drifted,
    disabled: counts.disabled + counts.off,
    skipped: counts.skipped,
    unverified: counts.unknown + (rows || []).filter(
      (row) => row.st === "missing_file" && !patchNotApplicable(row, row.st)
    ).length,
    total: counts.all
  };
}
function Tile({ kind, label, value, title, text }) {
  return h(
    "div",
    { className: "dshpp-tile is-" + kind },
    h(
      "div",
      { className: "dshpp-tile-k" },
      label,
      h(HelpTip, { title, label }, text)
    ),
    h("div", { className: "dshpp-tile-v" }, String(value))
  );
}
function plainWebLayout(info) {
  const layout = info?.host_layout;
  return info?.ok !== false && info?.surface === "web" && layout?.disk?.surface === "web" && layout.state === "unknown_runtime" && layout.process?.entry_layout === "unknown" && layout.process.matches_target === null && layout.disk.archive_exists === null && layout.disk.unpacked_exists === null && !info.desktop_exe && !info.desktop_install && !info.asar_still_sealed && !layout.errors?.length && !info.asar_handoff?.error && !info.asar_handoff?.detail;
}
function statusConclusion(state, counts) {
  if (!state) return "scanning";
  if (!state.ok) return "unknown";
  if (state.pause_error || state.paused && state.pause_phase !== "paused")
    return "incomplete";
  if (state.paused) return state.pause_restart_required ? "restart" : "paused";
  if (state.resume_restart_required) return "restart";
  if (state.runtime_issue || state.runtime_repair?.error || state.shared_patch_error || state.shared_patch_detected || state.preset_mode === "invalid" || state.liangshen_prompt?.ok === false || state.compatibility?.level === "mixed" || state.host_layout?.process?.matches_target === false || !!state.host_layout?.errors?.length || state.asar_handoff?.phase === "unknown_target" && !plainWebLayout(state) || [
    "failed",
    "expired",
    "helper_stopped",
    "unreadable",
    "backup_missing",
    "archive_reappeared"
  ].includes(state.asar_handoff?.phase) || !state.runtime_only && counts?.issues)
    return "issues";
  if (state.runtime_repair?.running || ["starting", "moving", "waiting_for_unlock"].includes(
    state.asar_handoff?.phase
  ))
    return "working";
  if (archiveOnly(state) && !state.runtime_only && state.enabled !== false)
    return "sealed";
  const runtime = state.runtime_evidence?.host_patches?.state;
  if (state.preset_restart_required || state.boot_full_quit || state.versions?.restart_required || ["ready", "waiting_for_quit"].includes(state.asar_handoff?.phase) || !state.runtime_only && runtime === "pending_reload")
    return "restart";
  if (state.enabled === false) return "disabled";
  if (state.runtime_only) return "scoped";
  if (!state.ai_base) return state.asar_still_sealed ? "sealed" : "missing";
  if (counts?.pending) return "pending";
  if (!counts?.denom || state.legacyPermissions || state.patches_lost)
    return "unverified";
  return runtime === "loaded_observed" ? "running" : "written";
}
function StatusHeadline({ state, counts }) {
  const t = useT();
  const status = statusConclusion(state, counts);
  const tone = ["issues", "incomplete", "missing"].includes(status) ? "bad" : status === "running" ? "ok" : ["restart", "pending", "sealed", "unknown", "written"].includes(status) ? "warn" : "muted";
  return h(
    "div",
    { className: "dshpp-verdict", role: "status" },
    h(
      "h3",
      { className: "dshpp-status-title" },
      h("i", { className: "dshpp-dot is-" + tone }),
      t(
        status === "unverified" ? "overview.patchUnverified" : "overview." + status
      )
    ),
    ["restart", "written", "running", "pending", "issues"].includes(status) && h("p", null, hostText(t, "overview." + status + "Hint", state?.surface))
  );
}
function PatchHealth({ state }) {
  const t = useT();
  if (!state || !state.ai_base) return null;
  const evidence = patchEvidence(state);
  if (evidence.kind === "sealed")
    return h("p", { role: "status" }, t("evidence.sealedHint"));
  if (evidence.kind !== "detail")
    return h("p", { role: "status" }, t("evidence." + evidence.kind));
  const counts = patchGroupCounts(evidence.rows);
  const denom = Math.max(counts.denom, 1);
  const pct = (n) => n / denom * 100;
  const legacy2 = state.legacyPermissions;
  return h(
    "div",
    { className: "dshpp-health" },
    legacy2 && h(
      "p",
      { role: "status" },
      legacy2.message || t("health.legacy." + legacy2.status)
    ),
    !counts.denom && h("p", null, t("health.none")),
    counts.denom > 0 && h(
      "div",
      { className: "dshpp-bar", "aria-hidden": "true" },
      h("i", {
        className: "is-ok",
        style: { width: pct(counts.applied) + "%" }
      }),
      h("i", {
        className: "is-wait",
        style: { width: pct(counts.pending) + "%" }
      }),
      h("i", {
        className: "is-bad",
        style: { width: pct(counts.issues) + "%" }
      })
    ),
    h(
      "div",
      { className: "dshpp-tiles" },
      h(Tile, {
        kind: "ok",
        label: t("health.applied"),
        value: counts.applied,
        title: t("health.applied"),
        text: t("health.hint.applied")
      }),
      h(Tile, {
        kind: "wait",
        label: t("health.pending"),
        value: counts.pending,
        title: t("health.pending"),
        text: t("health.hint.pending")
      }),
      h(Tile, {
        kind: counts.issues ? "bad" : "off",
        label: t("health.issues"),
        value: counts.issues,
        title: t("health.issues"),
        text: t("health.hint.issues")
      }),
      h(Tile, {
        kind: "off",
        label: t("health.off"),
        value: counts.off,
        title: t("health.off"),
        text: t("health.hint.off")
      })
    )
  );
}
function Switch({
  on,
  busy,
  disabled,
  label,
  desc,
  hintTitle,
  hint,
  chip,
  effect,
  onToggle
}) {
  const t = useT();
  return h(
    "div",
    { className: "dshpp-sw" + (on ? " is-on" : "") },
    h(
      "div",
      { className: "dshpp-sw-h" },
      h(
        "div",
        { className: "dshpp-sw-t" },
        label,
        h(HelpTip, { title: hintTitle, label }, hint)
      ),
      h(
        "button",
        {
          type: "button",
          className: "dshpp-track" + (on ? " is-on" : ""),
          role: "switch",
          "aria-checked": on ? "true" : "false",
          "aria-label": label,
          disabled: busy || disabled,
          onClick: onToggle
        },
        h("span", { className: "dshpp-knob" })
      )
    ),
    h("p", { className: "dshpp-sw-d" }, desc),
    h(
      "div",
      { className: "dshpp-sw-f" },
      h("span", { className: "dshpp-chip" + (on ? " is-on" : "") }, chip),
      effect ? h("span", { className: "dshpp-chip dshpp-chip-effect" }, effect) : null,
      busy ? h("span", { className: "dshpp-chip" }, t("sw.saving")) : null
    )
  );
}
function PatchGroupSwitches({ state, onSaved }) {
  const t = useT();
  const [flags, setFlags] = useState(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null);
  useEffect(() => {
    let alive = true;
    apiJson("/dsh-purge/boost").then((d) => {
      if (!alive) return;
      if (!d?.ok) throw Error(d?.error || t("page.contextError"));
      setFlags({
        contextManagement: d.contextManagement === true,
        offStartRetry: d.offStartRetry === true,
        offStartUnavailable: d.offStartUnavailable
      });
    }).catch((error) => {
      if (alive) setNote({ kind: "error", text: error.message });
    });
    return () => {
      alive = false;
    };
  }, []);
  const { kind, rows } = patchEvidence(state);
  const contextCounts = patchGroupCounts(
    rows.filter((r) => patchGroupOf(r.id) === "context")
  );
  const toggle = (key) => {
    if (!flags || busy) return;
    const next = !flags[key];
    setBusy(key);
    setNote(null);
    apiJson("/dsh-purge/boost", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ [key]: next })
    }).then((d) => {
      if (!d || !d.ok) throw new Error(d && d.error || "save failed");
      if (typeof d[key] !== "boolean") throw Error(t("page.contextError"));
      const saved = { ...flags, [key]: d[key] };
      setFlags(saved);
      if (key === "contextManagement") {
        setNote({ kind: "ok", text: t("sw.saved") });
        if (typeof onSaved === "function") onSaved();
      } else {
        setNote({
          kind: "ok",
          text: saved.offStartRetry ? t("tolerance.offStartOn") : t("tolerance.offStartOff", { effort: d.thinkingEffort || "\u2014" })
        });
      }
    }).catch(
      (e) => setNote({ kind: "error", text: t("sw.fail", { error: String(e) }) })
    ).then(() => setBusy(""));
  };
  const ctxOn = flags ? flags.contextManagement : false;
  const offStartOn = flags ? flags.offStartRetry : false;
  return h(
    "div",
    null,
    h(
      "div",
      { className: "dshpp-switches" },
      flags && h(Switch, {
        on: offStartOn,
        busy: busy === "offStartRetry",
        label: t("tolerance.offStart"),
        disabled: !!flags.offStartUnavailable,
        desc: flags.offStartUnavailable || t("tolerance.offStartDesc"),
        hintTitle: t("tolerance.offStart"),
        hint: t("tolerance.offStartHint"),
        chip: flags.offStartUnavailable ? t("tolerance.unavailable") : offStartOn ? t("maint.enabled") : t("maint.disabled"),
        effect: t("tolerance.newSessions"),
        onToggle: () => toggle("offStartRetry")
      }),
      flags && h(Switch, {
        on: ctxOn,
        busy: busy === "contextManagement",
        label: t("sw.context"),
        desc: t("sw.context.desc"),
        hintTitle: t("sw.context"),
        hint: t("sw.context.hint"),
        chip: kind !== "detail" ? t("evidence." + kind) : ctxOn ? contextCounts.total !== CONTEXT_PATCH_IDS.length ? t("evidence.unknown") : t("sw.chip.on", {
          n: contextCounts.total,
          written: contextCounts.applied,
          pending: contextCounts.pending
        }) + (contextCounts.issues ? " \xB7 " + t("health.verdict.issues", { n: contextCounts.issues }) : "") : t("sw.chip.off", { n: CONTEXT_PATCH_IDS.length }),
        effect: t("tolerance.applyRestart"),
        onToggle: () => toggle("contextManagement")
      })
    ),
    note ? h(
      "p",
      {
        className: "dshpp-sw-note" + (note.kind === "error" ? " is-bad" : ""),
        role: "status"
      },
      note.text
    ) : null
  );
}
function PatchGroups({ state, focusIssues = false }) {
  const t = useT();
  const [open, setOpen] = useState({});
  const [filter, setFilter] = useState(null);
  if (state?.ok === false)
    return h("p", { role: "status" }, t("groups.unreadable"));
  if (!state)
    return h("div", { className: "dshpp-skel", style: { height: 120 } });
  const located = !!state.ai_base;
  if (!located) return null;
  const { kind, rows: allRows, groups } = patchEvidence(state);
  if (kind === "unknown" || kind === "sealed")
    return h("p", { role: "status" }, t("evidence." + kind));
  if (kind === "summary")
    return h(
      "ul",
      { "aria-label": t("evidence.summary") },
      groups.map(
        (g, i) => h(
          "li",
          { key: i },
          [
            g.layer,
            g.name,
            Array.isArray(g.ids) ? g.ids.map((id) => "#" + id).join("\u3001") : g.id != null ? "#" + g.id : ""
          ].filter(Boolean).join(" \xB7 "),
          "\uFF1A",
          statusLabel(typeof g.status === "string" ? g.status : "unknown", t),
          Array.isArray(g.members) && h(
            "ul",
            null,
            g.members.filter((m) => m && typeof m.status === "string").map(
              (m, j) => h(
                "li",
                { key: j },
                "#" + m.id + "\uFF1A" + statusLabel(m.status, t)
              )
            )
          )
        )
      )
    );
  const counts = patchGroupCounts(allRows);
  const filters = [
    "all",
    ...counts.issues ? ["issues"] : [],
    ...counts.pending || !counts.issues ? ["pending"] : [],
    "off",
    "na"
  ];
  const selected = filters.includes(filter) ? filter : focusIssues && counts.issues ? "issues" : "all";
  const visible = (row) => {
    const category = patchStateCategory(row, row.st);
    if (selected === "issues")
      return category === "unknown" || category === "broken";
    if (selected === "pending") return category === "pending";
    if (selected === "off") return row.st === "disabled" || row.st === "off";
    if (selected === "na") return isNaRow(row);
    return true;
  };
  const grouped = /* @__PURE__ */ new Map();
  for (const row of allRows) {
    const key = LAYER_GROUP[row.layer] || "code";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  const visibleGroups = GROUP_ORDER.filter(
    (key) => grouped.get(key)?.some(visible)
  );
  return h(
    "div",
    null,
    h(
      "div",
      { className: "dshpp-filter" },
      filters.map(
        (f) => h(
          "button",
          {
            key: f,
            type: "button",
            className: "dshpp-fbtn" + (selected === f ? " is-cur" : ""),
            "aria-pressed": selected === f,
            onClick: () => {
              setOpen({});
              setFilter(f);
            }
          },
          t("filter." + f),
          h(
            "span",
            { className: "dshpp-fbtn-n" },
            String(f === "all" ? counts.total : counts[f])
          )
        )
      ),
      h("span", { className: "dshpp-filter-hint" }, t("filter.hint"))
    ),
    visibleGroups.map((key) => {
      const group = grouped.get(key);
      const rows = group.filter(visible).sort((a, b) => a.id - b.id);
      const tally = tallyPatches(group);
      const groupCounts = patchGroupCounts(group);
      const notes = [];
      if (tally.pending)
        notes.push(t("metric.pendingShort", { n: tally.pending }));
      if (tally.unmatched)
        notes.push(t("metric.unmatchedShort", { n: tally.unmatched }));
      if (tally.partial)
        notes.push(t("metric.partialShort", { n: tally.partial }));
      if (tally.unverified)
        notes.push(t("metric.unverifiedShort", { n: tally.unverified }));
      if (tally.drifted)
        notes.push(t("metric.driftedShort", { n: tally.drifted }));
      if (tally.disabled)
        notes.push(t("metric.disabledShort", { n: tally.disabled }));
      const expanded = open[key] ?? (key === "code" || groupCounts.issues > 0 || selected !== "all");
      return h(
        "div",
        { key, className: "dshpp-group" },
        h(
          "button",
          {
            type: "button",
            className: "dshpp-group-h",
            "aria-expanded": expanded ? "true" : "false",
            onClick: () => setOpen((prev) => Object.assign({}, prev, { [key]: !expanded }))
          },
          h("span", { className: "dshpp-caret" }, expanded ? "\u25BE" : "\u25B8"),
          h("strong", null, t("group." + key)),
          h(
            "span",
            { className: "dshpp-count" },
            groupCounts.applied + " / " + (groupCounts.denom || 0)
          ),
          h(
            "span",
            { className: "dshpp-group-chips" },
            groupCounts.applied ? h(
              "span",
              { className: "dshpp-pill is-ok" },
              String(groupCounts.applied)
            ) : null,
            groupCounts.pending ? h(
              "span",
              { className: "dshpp-pill is-wait" },
              String(groupCounts.pending)
            ) : null,
            groupCounts.issues ? h(
              "span",
              { className: "dshpp-pill is-bad" },
              String(groupCounts.issues)
            ) : null,
            groupCounts.off ? h(
              "span",
              { className: "dshpp-pill is-muted" },
              String(groupCounts.off)
            ) : null,
            groupCounts.na ? h(
              "span",
              { className: "dshpp-pill is-miss" },
              String(groupCounts.na)
            ) : null
          )
        ),
        notes.length ? h("p", { className: "dshpp-group-notes" }, notes.join(" \xB7 ")) : null,
        expanded ? h(
          "table",
          { className: "dshpp-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "#"),
              h("th", null, t("table.patch")),
              h("th", null, t("table.status"))
            )
          ),
          h(
            "tbody",
            null,
            rows.map(
              (r) => h(
                "tr",
                { key: r.id },
                h("td", { className: "dshpp-id" }, "#" + r.id),
                h(
                  "td",
                  null,
                  (t("patch." + r.id) !== "patch." + r.id ? t("patch." + r.id) : r.name) || "patch." + r.id,
                  // 样稿是两行：中文名 + 英文标识符。英文只在有独立名字时补一行。
                  r.name && t("patch." + r.id) !== "patch." + r.id ? h("span", { className: "dshpp-row-en" }, r.name) : null,
                  // 已应用的行不再重复解释原因：60 行同样的字只会把表撑长。
                  r.st === "applied" || r.st === "already" ? null : h(
                    "span",
                    { className: "dshpp-row-note" },
                    r.st === "missing_file" && !isNaRow(r) ? t(
                      r.id === 71 ? "file.missing_file" : "file.required"
                    ) : r.st === "skipped" && !isNaRow(r) ? t("hint.unverifiedSkip") : r.id === 37 && r.st === "partial" ? t("hint.subagentPartial") : t("hint." + r.st) === "hint." + r.st ? t("hint.unknown") : t("hint." + r.st)
                  )
                ),
                h(
                  "td",
                  null,
                  isNaRow(r) ? h(Pill, { value: "skipped", label: t("health.na") }) : r.st === "missing_file" || r.st === "skipped" ? h(Pill, {
                    value: "unmatched",
                    label: r.st === "skipped" ? t("file.unknown") : t(
                      r.id === 71 ? "file.missing_file" : "file.required"
                    )
                  }) : h(Pill, { value: r.st }),
                  (r.id === 71 || !["applied", "already"].includes(r.st)) && (state.patch_files?.[r.id] || []).map(
                    (file) => h(
                      "div",
                      {
                        key: file.path,
                        className: "dshpp-row-note",
                        style: { overflowWrap: "anywhere" }
                      },
                      (["missing_file", "unreadable", "unknown"].includes(
                        file.status
                      ) ? t(
                        file.status === "missing_file" && r.id !== 71 ? "file.required" : "file." + file.status
                      ) : file.waitingFor ? t("file.waitingFor", { id: file.waitingFor }) : statusLabel(file.status, t)) + " \xB7 " + file.path,
                      typeof file.error === "string" && h("div", null, file.error)
                    )
                  ),
                  r.st === "partial" && state.patch_files?.[r.id]?.length ? h(
                    "span",
                    { className: "dshpp-sub" },
                    t("status.partialDetail", {
                      done: (state.patch_files?.[r.id] || []).filter(
                        (f) => f.status === "applied"
                      ).length,
                      total: (state.patch_files?.[r.id] || []).length
                    })
                  ) : null
                )
              )
            )
          )
        ) : null
      );
    }),
    !visibleGroups.length ? h("p", { className: "dshpp-filter-hint" }, t("filter.empty")) : null
  );
}
function PatchApplySteps({ surface } = {}) {
  const t = useT();
  const step = (n, title, desc) => h(
    "div",
    { className: "dshpp-step" },
    h("span", { className: "dshpp-step-no" }, String(n)),
    h("div", null, h("b", null, title), h("span", null, desc))
  );
  return h(
    "div",
    { className: "dshpp-flow" },
    h("h4", null, t("steps.title")),
    h(
      "div",
      { className: "dshpp-steps" },
      step(1, t("steps.1.t"), t("steps.1.d")),
      step(
        2,
        hostText(t, "steps.2.t", surface),
        hostText(t, "steps.2.d", surface)
      ),
      step(3, t("steps.3.t"), t("steps.3.d"))
    ),
    h("p", { className: "dshpp-flow-foot" }, t("steps.foot"))
  );
}

// src/components/primitives.js
function formatSize(bytes) {
  if (typeof bytes !== "number" || !isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  const kb = bytes / 1024;
  return (kb >= 100 ? Math.round(kb) : kb.toFixed(1)) + " KB";
}
function noticeNode(notice) {
  if (!notice || notice.kind === "idle" || !notice.text) return null;
  return h(
    "span",
    {
      role: notice.kind === "error" ? "alert" : "status",
      className: "dshpp-notice " + (notice.kind === "error" ? "is-bad" : notice.kind === "waiting" ? "is-wait" : "is-ok")
    },
    notice.text
  );
}
function Btn(props) {
  const { kind, tiny, children, className, type, ...rest } = props;
  const cls = [
    "dshpp-btn",
    kind ? "dshpp-btn-" + kind : "dshpp-btn-ghost",
    tiny ? "dshpp-btn-tiny" : "",
    className || ""
  ].filter(Boolean).join(" ");
  return h(
    "button",
    Object.assign({ type: type || "button", className: cls }, rest),
    children
  );
}
function Pill({ value, label }) {
  const t = useT();
  return h(
    "span",
    { className: "dshpp-pill is-" + statusKind(value) },
    label || statusLabel(value, t)
  );
}
function HelpTip({ title, children, label }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return h(
    "span",
    { className: "dshpp-help" },
    h(
      "button",
      {
        type: "button",
        className: "dshpp-help-btn",
        "aria-label": (label || title || t("page.help")) + t("page.showHelp"),
        "aria-expanded": open ? "true" : "false",
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => setOpen(false),
        onFocus: () => setOpen(true),
        onBlur: () => setOpen(false),
        onClick: (e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }
      },
      "?"
    ),
    open ? h(
      "span",
      { className: "dshpp-tip", role: "tooltip" },
      title ? h("b", null, title) : null,
      children ? h("span", null, children) : null
    ) : null
  );
}

// src/components/preset-settings.js
var modesFor = (t) => [
  ["all", t("scope.all"), t("scope.allHint")],
  ["allowlist", t("scope.allow"), t("scope.allowHint")],
  ["exclude", t("scope.exclude"), t("scope.excludeHint")]
];
var path = "/dsh-purge/presets";
function ScopeRestart({ result, onClose }) {
  const t = useT();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return h(
    "dialog",
    {
      ref,
      className: "dshpp-scope-dialog",
      "aria-labelledby": "dshpp-scope-dialog-title",
      onCancel: onClose
    },
    h("h3", { id: "dshpp-scope-dialog-title" }, t("scope.restartTitle")),
    h("p", null, t("scope.restored", { n: result.restored })),
    h(
      "p",
      null,
      result.surface === "desktop" ? t("scope.desktop") : t("scope.web")
    ),
    h(
      "div",
      { className: "dshpp-scope-actions" },
      h(Btn, { kind: "primary", onClick: onClose }, t("scope.later"))
    )
  );
}
function LiangShenControl({ active }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const revision = useRef(0);
  async function load() {
    const current = ++revision.current;
    setNotice("");
    setState(null);
    try {
      const result = await apiJson("/dsh-purge/liangshen");
      if (current === revision.current) setState(result);
    } catch (e) {
      if (current === revision.current) setNotice(e.message);
    }
  }
  useEffect(() => {
    if (active && !busy) load();
    return () => {
      ++revision.current;
    };
  }, [active]);
  async function toggle() {
    if (!state || state.blocked || busy) return;
    ++revision.current;
    setBusy(true);
    setNotice("");
    try {
      const next = await apiJson("/dsh-purge/liangshen", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !state.installed })
      });
      setState(next);
      setNotice(
        next.restartRequired ? "\u8BF7\u5728\u4EFB\u52A1\u7ED3\u675F\u540E\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u65B0\u6253\u5F00 DSH\u3002" : ""
      );
    } catch (e) {
      setState(null);
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!state && !notice) return null;
  const label = !state ? "\u8BFB\u53D6\u5931\u8D25" : state.state === "unmanaged" ? "\u672A\u7531 Purge \u7BA1\u7406" : state.errorDetail ? "\u52A0\u8F7D\u5F02\u5E38" : state.state === "enabled" ? "\u5DF2\u542F\u7528\uFF08\u72EC\u7ACB\u9884\u8BBE\uFF09" : state.state === "enabled-restart-pending" ? "\u5DF2\u5B89\u88C5\uFF0C\u5F85\u5B8C\u6574\u91CD\u5F00" : state.state === "disabled-restart-pending" ? "\u5F53\u524D\u8FDB\u7A0B\u4ECD\u52A0\u8F7D\u540C\u540D\u9884\u8BBE" : "\u672A\u542F\u7528";
  return h(
    "div",
    { className: "dshpp-scope-info", style: { marginTop: "16px" } },
    h("strong", null, "\u6881\u795E\u6A21\u5F0F\uFF08\u5B9E\u9A8C\uFF0C\u72EC\u7ACB\u5916\u90E8\u9884\u8BBE\uFF09"),
    h(
      "p",
      null,
      "\u56FA\u5B9A\u7248\u672C 0.4.35 \xB7 Apache-2.0\u3002\u53EA\u5B89\u88C5\u4E3A\u72EC\u7ACB\u9884\u8BBE\uFF0C\u53EF\u5728\u65B0\u4F1A\u8BDD\u4E0B\u62C9\u4E3B\u52A8\u9009\u62E9\uFF1B\u4E0D\u8BBE\u4E3A\u9ED8\u8BA4\u3001\u4E0D\u6539\u63A8\u7406\u6863/\u63D0\u793A\u8BCD\uFF0C\u4E5F\u4E0D\u5F71\u54CD\u5DF2\u6709\u5BF9\u8BDD\u4E0E\u6807\u51C6\u6A21\u5F0F\u3002"
    ),
    h(
      "p",
      { role: "status" },
      "\u72B6\u6001\uFF1A" + label + (state?.restartRequired ? " \xB7 \u9700\u8981\u5B8C\u6574\u9000\u51FA\u91CD\u5F00" : "")
    ),
    state?.errorDetail && h("p", { role: "alert" }, state.errorDetail),
    state?.blocked && h("p", { role: "status" }, state.blocked),
    !state || state.blocked ? h(Btn, { tiny: true, disabled: busy, onClick: load }, "\u91CD\u65B0\u68C0\u67E5") : h(
      Btn,
      { tiny: true, disabled: busy, onClick: toggle },
      busy ? "\u5904\u7406\u4E2D\u2026" : state.installed ? "\u505C\u7528\u6881\u795E\u6A21\u5F0F" : "\u542F\u7528\u6881\u795E\u6A21\u5F0F"
    ),
    notice && h("p", { className: "dshpp-scope-muted" }, notice)
  );
}
function PresetSettings({ active, onStatus }) {
  const t = useT();
  const modes = modesFor(t);
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [restart, setRestart] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");
  const ticket = useRef(0);
  const mode = draft?.presetMode;
  const allow = mode === "allowlist";
  const key = allow ? "includePresets" : "excludePresets";
  const selected = draft?.[key] || [];
  const showList = allow || mode === "exclude";
  const dirty = !!saved && (mode !== saved.config.presetMode || showList && JSON.stringify(selected) !== JSON.stringify(saved.config[key]));
  const pending = useRef(false);
  pending.current = dirty || busy;
  async function sync(submit = false) {
    const id = ++ticket.current;
    setBusy(true);
    setNotice(null);
    try {
      const response = await apiJson(
        path,
        submit ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            base: saved.base,
            presetMode: mode,
            ...allow ? { applyScope: true } : {},
            ...showList ? { [key]: selected } : {}
          })
        } : void 0
      );
      if (id !== ticket.current) return;
      if (!response?.ok || !Array.isArray(response.presets) || !response.config || typeof response.base !== "string")
        throw Error(response?.error || t("scope.invalidList"));
      if (submit && (response.config.presetMode !== mode || showList && JSON.stringify(response.config[key]) !== JSON.stringify(selected)))
        throw Error(t("scope.mismatch"));
      const transition = response.transition;
      if (submit && allow && (!transition || !Number.isInteger(transition.restored) || transition.restored < 0))
        throw Error(t("scope.unconfirmed"));
      setSaved(response);
      setDraft(response.config);
      setQuery("");
      if (submit) {
        if (transition?.restored > 0) setRestart(transition);
        setNotice({
          text: response.restart_required ? t("scope.waiting") : t("scope.saved")
        });
        window.dispatchEvent(new Event("purge-preset-saved"));
      }
    } catch (e) {
      if (id === ticket.current)
        setNotice({
          error: true,
          text: (submit ? t("scope.saveError") : t("scope.readError")) + e.message
        });
    } finally {
      if (id === ticket.current) setBusy(false);
    }
  }
  useEffect(() => {
    function reload() {
      if (active && !pending.current) sync();
    }
    reload();
    window.addEventListener("purge-preset-saved", reload);
    return () => window.removeEventListener("purge-preset-saved", reload);
  }, [active]);
  function refresh() {
    if (!dirty || window.confirm(t("scope.confirmRefresh"))) sync();
  }
  function change(values) {
    setDraft({ ...draft, ...values });
    if (!notice?.error) setNotice(null);
  }
  const roster = saved?.presets || [];
  const isInternalPreset = (row) => /-child-|:child:/.test(String(row.id || ""));
  const primaryCount = roster.filter((row) => !isInternalPreset(row)).length;
  const idOf = (row) => allow ? row.id : row.id.toLowerCase();
  const internalCount = roster.length - primaryCount;
  const checkedRows = showList ? roster.filter((row) => selected.includes(idOf(row)) && !row.broken) : [];
  const checkedInternal = checkedRows.filter(isInternalPreset).length;
  const counts = (primary, internal) => (showList ? (allow ? t("scope.selected") : t("scope.excluded")) + primary + " / " + primaryCount : t("scope.total", { n: primaryCount })) + (internalCount ? " \xB7 " + t("scope.internalCount", {
    n: showList ? internal + " / " + internalCount : internalCount
  }) : "");
  const available = new Set(roster.map(idOf));
  const missing = (showList ? selected : []).filter((id) => !available.has(id)).map((id) => ({ id, name: id, broken: t("scope.removed") }));
  const matches = [...roster, ...missing].filter(
    (row) => [row.name, row.id].some(
      (v) => v.toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  const chosen = modes.find(([value]) => value === mode);
  return h(
    "section",
    { className: "dshpp-panel dshpp-presets", "aria-label": t("scope.agents") },
    h(
      "div",
      { className: "dshpp-scope-head" },
      h("h3", { className: "dshpp-status-title" }, t("scope.title")),
      h(
        "div",
        { className: "dshpp-scope-actions" },
        h(Btn, { disabled: busy, onClick: refresh }, t("scope.refresh")),
        h(
          Btn,
          {
            kind: "primary",
            disabled: busy || !dirty && !allow,
            onClick: () => sync(true)
          },
          busy && saved ? t("scope.busy") : allow ? t("scope.apply") : t("scope.save")
        )
      )
    ),
    restart && active && h(ScopeRestart, { result: restart, onClose: () => setRestart(null) }),
    notice?.error && h("div", { role: "alert", className: "dshpp-warn" }, notice.text),
    saved && h(
      "div",
      {
        role: "status",
        className: "dshpp-scope-feedback dshpp-scope-muted",
        "data-size": t("scope.waiting")
      },
      h(
        "span",
        { className: notice && !notice.error ? "dshpp-scope-ok" : void 0 },
        dirty ? t("scope.unsaved") : !notice?.error && notice?.text
      )
    ),
    !saved && busy && h("p", { role: "status" }, t("scope.loading")),
    saved && h(
      "div",
      { className: "dshpp-scope-body", "aria-busy": busy },
      h(
        "div",
        {
          role: "group",
          "aria-label": t("scope.mode"),
          className: "dshpp-scope-modes"
        },
        modes.map(
          ([value, label]) => h(
            "button",
            {
              key: value,
              type: "button",
              disabled: busy,
              "aria-pressed": mode === value,
              onClick: () => {
                change({ presetMode: value });
                setQuery("");
              }
            },
            label
          )
        )
      ),
      h(
        "p",
        { className: "dshpp-scope-muted" },
        chosen?.[2] || t("scope.invalid")
      ),
      saved.config.enabled === false && h("p", { className: "dshpp-warn" }, t("scope.disabled")),
      allow && h(
        "div",
        { className: "dshpp-scope-info" },
        h("strong", null, t("scope.enable")),
        h("p", null, t("scope.shared")),
        h("p", null, t("scope.logs")),
        saved.restart_required && h("p", { role: "status" }, t("scope.disk")),
        h(
          Btn,
          { tiny: true, disabled: dirty || busy, onClick: onStatus },
          t("scope.status")
        )
      ),
      h(
        "div",
        { className: "dshpp-scope-toolbar" },
        h("strong", null, t("scope.agents")),
        h(
          "span",
          {
            className: "dshpp-scope-counts dshpp-scope-muted",
            "data-size": counts(primaryCount, internalCount)
          },
          h(
            "span",
            null,
            counts(checkedRows.length - checkedInternal, checkedInternal)
          )
        ),
        h("input", {
          type: "search",
          value: query,
          placeholder: t("scope.search"),
          "aria-label": t("scope.searchLabel"),
          onChange: (e) => setQuery(e.target.value)
        })
      ),
      h(
        "div",
        { className: "dshpp-scope-list" },
        matches.map((row) => {
          const id = idOf(row);
          const checked = selected.includes(id);
          return h(
            showList ? "label" : "div",
            {
              key: row.id,
              className: "dshpp-scope-row" + (showList && checked ? " is-checked" : "")
            },
            showList && h("input", {
              type: "checkbox",
              checked,
              disabled: busy || !!row.broken && !checked,
              "aria-label": row.name + " (" + row.id + ")",
              value: row.id,
              onChange: () => change({
                [key]: checked ? selected.filter((v) => v !== id) : [...selected, id]
              })
            }),
            h(
              "div",
              null,
              h("strong", null, row.name),
              row.name !== row.id && h("code", null, row.id),
              allow && row.completeObserved && h(
                "div",
                { className: "dshpp-scope-muted" },
                t("scope.exclusive")
              )
            ),
            row.isDefault && h("span", { className: "dshpp-chip" }, t("scope.default")),
            isInternalPreset(row) && h("span", { className: "dshpp-chip" }, t("scope.internal")),
            row.broken && h("span", { className: "dshpp-scope-muted" }, row.broken)
          );
        }),
        !matches.length && h(
          "p",
          { className: "dshpp-empty" },
          query ? t("scope.noMatch") : t("scope.empty")
        )
      ),
      showList && h(
        "p",
        {
          className: "dshpp-scope-muted",
          style: { visibility: selected.length ? "hidden" : "visible" }
        },
        allow ? t("scope.noneAllowed") : t("scope.noneExcluded")
      ),
      h(LiangShenControl, { active })
    )
  );
}

// src/components/inject-settings.js
var LAYERS = ["main", "boost", "protocol"];
function parseList(text) {
  return String(text || "").split(/[\n,，]/).map((s) => s.trim()).filter(Boolean);
}
function listText(list) {
  return Array.isArray(list) ? list.join(", ") : "";
}
function applyConfig(cfg, setters) {
  const sessions = listText(cfg.excludeSessions);
  setters.setEnabled(cfg.enabled !== false);
  setters.setSessionsText(sessions);
  setters.setInvalidModels(cfg.includeModels === null);
  setters.setRoutes({
    includeModels: listText(cfg.includeModels),
    excludeProviders: listText(cfg.excludeProviders),
    excludeModels: listText(cfg.excludeModels)
  });
  setters.setLayered(!!cfg.layers);
  setters.setLayers(
    cfg.layers ? {
      main: cfg.layers.main !== false,
      boost: cfg.layers.boost !== false,
      protocol: cfg.layers.protocol !== false
    } : { main: true, boost: true, protocol: true }
  );
  setters.lastSavedSessions.current = sessions;
}
function InjectSettings() {
  const t = useT();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const [enabled, setEnabled] = useState(false);
  const [sessionsText, setSessionsText] = useState("");
  const [invalidModels, setInvalidModels] = useState(false);
  const [routes, setRoutes] = useState({});
  const [layers, setLayers] = useState({
    main: true,
    boost: true,
    protocol: true
  });
  const [layered, setLayered] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lastSavedSessions = useRef("");
  const revision = useRef();
  const setters = {
    setEnabled,
    setSessionsText,
    setRoutes,
    setInvalidModels,
    setLayers,
    setLayered,
    lastSavedSessions
  };
  useEffect(() => {
    let active = true;
    setNotice({ kind: "idle", text: "" });
    apiJson("/dsh-purge/inject-config").then((d) => {
      if (!active) return;
      applyConfig(verifiedConfig(d), setters);
      setReady(true);
    }).catch((e) => {
      if (!active) return;
      setNotice({
        kind: "error",
        text: t("inject.readError", { error: e.message || String(e) })
      });
    });
    return () => {
      active = false;
    };
  }, [attempt]);
  function verifiedConfig(result) {
    if (result?.ok !== true || typeof result.config?.enabled !== "boolean")
      throw new Error(result?.error || t("inject.invalid"));
    revision.current = result.config.revision;
    return result.config;
  }
  async function save(patch) {
    setBusy(true);
    setNotice({ kind: "idle", text: "" });
    try {
      const d = await apiJson("/dsh-purge/inject-config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...patch, expectedRevision: revision.current })
      });
      const confirmed = verifiedConfig(d);
      for (const field2 of [
        "includeModels",
        "excludeProviders",
        "excludeModels"
      ]) {
        if (patch[field2] && (!Array.isArray(confirmed[field2]) || listText(confirmed[field2]) !== listText([...new Set(patch[field2])])))
          throw new Error(t("inject.invalid"));
      }
      applyConfig(confirmed, setters);
      if (typeof patch.enabled === "boolean")
        window.dispatchEvent?.(new Event("purge-injection-saved"));
      setNotice({ kind: "ok", text: t("inject.saved") });
    } catch (e) {
      const msg = String(e && e.message ? e.message : e);
      const hint = /configEditor service unavailable/i.test(msg) ? " " + t("inject.noHost") : "";
      setReady(false);
      setNotice({ kind: "error", text: msg + hint });
    } finally {
      setBusy(false);
    }
  }
  if (!ready)
    return h(
      "section",
      { className: "dshpp-composer-settings" },
      h("h3", null, t("inject.title")),
      notice.kind === "error" ? h(
        "div",
        { role: "alert" },
        noticeNode(notice),
        h(
          "button",
          {
            type: "button",
            className: "dshpp-btn dshpp-btn-ghost",
            onClick: () => {
              setNotice({ kind: "idle", text: "" });
              setAttempt((n) => n + 1);
            }
          },
          t("inject.retry")
        )
      ) : h("p", { role: "status" }, t("inject.loading"))
    );
  const disabled = busy;
  return h(
    "section",
    { className: "dshpp-composer-settings" },
    h("h3", null, t("inject.title")),
    h("p", { style: { opacity: 0.8, margin: "0 0 10px" } }, t("inject.desc")),
    h(
      "label",
      { className: "dshpp-setting-row" },
      t("inject.enabled"),
      h("input", {
        type: "checkbox",
        role: "switch",
        checked: enabled,
        disabled,
        onChange: (e) => save({ enabled: e.target.checked })
      })
    ),
    notice.text ? noticeNode(notice) : null,
    !enabled ? h("p", { className: "dshpp-note" }, t("inject.off")) : null,
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.layers")),
    h(
      "p",
      { style: { opacity: 0.75, margin: "0 0 8px", fontSize: "0.9em" } },
      layered ? t("inject.layersHint") : t("inject.layersUnset")
    ),
    ...LAYERS.map(
      (layer) => h(
        "label",
        { className: "dshpp-setting-row", key: layer },
        t("inject.layer." + layer),
        h("input", {
          type: "checkbox",
          role: "switch",
          checked: layers[layer],
          disabled,
          onChange: (e) => save({ layers: { [layer]: e.target.checked } })
        })
      )
    ),
    h("p", { className: "dshpp-hint" }, t("page.selectScope")),
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.sessions")),
    h(
      "p",
      { style: { opacity: 0.75, margin: "0 0 6px", fontSize: "0.9em" } },
      t("inject.sessionsHint")
    ),
    h("textarea", {
      className: "dshpp-textarea",
      rows: 2,
      value: sessionsText,
      disabled,
      placeholder: t("inject.sessionsPlaceholder"),
      onChange: (e) => setSessionsText(e.target.value),
      onBlur: () => {
        const next = parseList(sessionsText);
        if (listText(next) !== lastSavedSessions.current)
          save({ excludeSessions: next });
      }
    }),
    h("h4", { style: { margin: "14px 0 6px" } }, t("inject.routes")),
    h("p", { className: "dshpp-hint" }, t("inject.routesHint")),
    invalidModels && h(
      "div",
      { role: "alert" },
      t("inject.badModels"),
      h(
        "button",
        {
          type: "button",
          className: "dshpp-btn dshpp-btn-ghost",
          disabled,
          onClick: () => save({ includeModels: [] })
        },
        t("inject.clearModels")
      )
    ),
    ...Object.entries(routes).map(
      ([field2, value]) => h(
        "label",
        { key: field2 },
        t("inject." + field2),
        h("textarea", {
          key: JSON.stringify([field2, value]),
          rows: 2,
          className: "dshpp-textarea",
          disabled,
          defaultValue: value,
          onBlur: (event) => {
            const next = parseList(event.target.value);
            if (listText(next) !== value) save({ [field2]: next });
          }
        })
      )
    )
  );
}

// src/shared/apply-result.js
function incompleteApplyDetail(result, t) {
  const parts = Array.isArray(result.resume_errors) ? [...result.resume_errors] : [];
  if (result.failed > 0) {
    const ids = (Array.isArray(result.failed_items) ? result.failed_items : []).map((item) => item?.id).filter((id) => id != null).join(",");
    parts.push(
      t("restart.incomplete.patches", {
        failed: String(result.failed),
        ids: ids || "?"
      })
    );
  }
  const liangshen = result.cmd_flash?.liangshenDetails;
  if (liangshen?.ok === false && Array.isArray(liangshen.files)) {
    for (const row of liangshen.files) {
      if (row.error)
        parts.push(["\u6881\u795E\u63D0\u793A\u8BCD\u8FC7\u6EE4", row.file, row.error].join(" \xB7 "));
    }
  } else if (result.cmd_flash?.ok === false)
    parts.push(
      t("restart.incomplete.flash", {
        entry: String(result.cmd_flash.entry || "unknown")
      })
    );
  if (result.host_written === false) parts.push(t("restart.incomplete.host"));
  if (result.hook_restore_failed === true)
    parts.push(t("restart.incomplete.restore"));
  if (result.cli_repair?.ok === false && result.cli_repair.notApplicable !== true)
    parts.push(
      t("restart.incomplete.runtime"),
      ...runtimeRepairDetails(result.cli_repair)
    );
  return parts.length ? parts.join("\uFF1B") : t("restart.incomplete.unknown");
}
function restoreFailure(result, t) {
  if (result?.error) return result.error;
  const failures = Array.isArray(result?.failed) ? [...result.failed] : [];
  if (Array.isArray(result?.errors)) failures.push(...result.errors);
  for (const error of Array.isArray(result?.patches?.errors) ? result.patches.errors : [])
    failures.push(Array.isArray(error) ? error.join(" \xB7 ") : error);
  function inspect(value, path2) {
    if (typeof value === "string" && /^(?:error(?:_\w+)?|\w+_failed|external_bak_stale|kept_in_bin_bak)(?:$|:)/i.test(
      value
    ))
      failures.push(path2 + " \xB7 " + value);
    if (!value || typeof value !== "object") return;
    if (value.error || value.ok === false)
      failures.push(path2 + " \xB7 " + (value.error || "failed"));
    for (const [key, item] of Object.entries(value))
      inspect(item, path2 + "/" + key);
  }
  inspect(result?.shim, "shim");
  inspect(result?.flash, "flash");
  if (result?.ok !== true || result.complete === false || result.failed > 0 || result.errors > 0 || result.patches?.errors > 0 || failures.length)
    return t("revert.failed", {
      detail: failures.join("\n") || String(result?.errors || "?")
    });
  return "";
}

// src/state/session-context.js
var import_react9 = require("react");
var instances = /* @__PURE__ */ new Map();
var legacy = /* @__PURE__ */ new Set();
function contextFor(namespace) {
  if (namespace) return instances.get(namespace);
  if (namespace === void 0 && legacy.size === 1)
    return legacy.values().next().value;
}
var listeners = /* @__PURE__ */ new Set();
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function bindSessionContext(ctx, namespace) {
  if (namespace) instances.set(namespace, ctx);
  else legacy.add(ctx);
  const dispose = [ctx.uiWorkspace?.selection, ctx.sessions?.list].filter((store) => typeof store?.subscribe === "function").map((store) => store.subscribe(notify));
  notify();
  return () => {
    for (const fn of dispose) if (typeof fn === "function") fn();
    if (!namespace) legacy.delete(ctx);
    if (namespace && instances.get(namespace) === ctx)
      instances.delete(namespace);
    notify();
  };
}
function readSessionCwd(sess) {
  if (!sess || typeof sess !== "object") return "";
  try {
    const pv = sess.projectionValues;
    if (pv && typeof pv.cwd === "string" && pv.cwd.trim()) return pv.cwd.trim();
  } catch {
  }
  try {
    if (typeof sess.cwd === "string" && sess.cwd.trim()) return sess.cwd.trim();
  } catch {
  }
  try {
    const header = sess.header;
    if (header && typeof header.cwd === "string" && header.cwd.trim())
      return header.cwd.trim();
  } catch {
  }
  return "";
}
function clientCurrentCwd(namespace) {
  const host = contextFor(namespace);
  if (!host?.sessions) return "";
  const sessions = host.sessions;
  const selection = host.uiWorkspace?.selection?.getSnapshot?.();
  const list = sessions.list?.getSnapshot?.();
  const id = selection?.sessionId || list?.current;
  if (!id) return "";
  const fromList = readSessionCwd(list?.byId?.[id]);
  if (fromList) return fromList;
  try {
    const scope = sessions.scope?.(id);
    const face = sessions.sessionOf?.(scope);
    return readSessionCwd(face?.getSnapshot?.() ?? face);
  } catch {
    return "";
  }
}
function useCurrentCwd(namespace) {
  return (0, import_react9.useSyncExternalStore)(
    subscribe,
    () => clientCurrentCwd(namespace),
    () => ""
  );
}
function currentSessionId(owner) {
  try {
    const selection = owner?.uiWorkspace?.selection;
    const id = selection?.getSnapshot ? selection.getSnapshot()?.sessionId : owner?.sessions?.list?.getSnapshot?.()?.current;
    if (typeof id !== "string" || id.length > 512 || id.trim() !== id)
      return "";
    encodeURIComponent(id);
    return id;
  } catch {
    return "";
  }
}
function useCurrentSessionId(namespace) {
  return (0, import_react9.useSyncExternalStore)(
    subscribe,
    () => currentSessionId(contextFor(namespace)),
    () => ""
  );
}

// src/components/status-overview.js
function VersionSummary({ info }) {
  const t = useT();
  const disk = info.versions;
  const loaded = info.runtime_evidence?.loaded?.version || info.plugin_version;
  const installed = disk?.installed;
  const same = installed && installed === loaded;
  const field2 = (label, value) => h(
    "span",
    { className: "dshpp-strip-item" },
    t("overview." + label),
    h("b", null, value)
  );
  return h(
    "div",
    { className: "dshpp-versions" },
    same ? field2("identical", installed) : field2("loaded", loaded || t("overview.unverified")),
    !same && field2(
      "installed",
      installed || t(
        disk?.error === "missing" ? "overview.notFound" : "overview.unverified"
      )
    ),
    disk?.available ? field2("update", disk.available) : h(
      "span",
      null,
      t(
        disk?.error === "check" ? "overview.checkError" : disk?.available === "" ? "overview.upToDate" : "overview.unchecked"
      )
    )
  );
}
function LiveScope({ state, sessionId }) {
  const t = useT();
  const [result, setResult] = useState(null);
  useEffect(() => {
    let alive = true;
    const headers = {
      "x-purge-session": encodeURIComponent(sessionId),
      "x-purge-instance": state.draft_namespace
    };
    apiJson("/dsh-purge/lifecycle", { headers }).then((data) => {
      if (!alive) return;
      setResult({
        state,
        scope: data?.ok && data.draft_namespace === state.draft_namespace && data.preset_mode === state.preset_mode && data.enabled === state.enabled && !data.paused && !data.resume_restart_required ? data.selected_scope : null
      });
    }).catch(() => {
      if (alive) setResult({ state, scope: null });
    });
    return () => {
      alive = false;
    };
  }, [state, sessionId]);
  const selected = result?.state === state ? result.scope : null;
  if (!selected)
    return h(
      "span",
      null,
      t("overview.session"),
      " \xB7 ",
      t(result?.state === state ? "overview.unverified" : "page.checking")
    );
  const item = (label, value, excluded) => h(
    "span",
    null,
    t("overview." + label),
    " ",
    h("b", null, value || t("overview.unverified")),
    excluded && " \xB7 " + t("overview.excluded")
  );
  return [
    item(
      "session",
      t(
        selected.allowed ? "overview.matched" : selected.session_excluded ? "overview.excluded" : selected.preset_unknown || selected.model_unknown ? "overview.unverified" : "overview.noMatch"
      ),
      false
    ),
    item("preset", selected.preset, selected.preset_excluded),
    item(
      "model",
      selected.model,
      selected.model_excluded && !selected.model_unknown
    )
  ].map((el, i) => h("span", { key: i }, el));
}
function ScopeSummary({ state, active }) {
  const t = useT();
  const sessionId = useCurrentSessionId(state.draft_namespace || null);
  const summary = state.scope_summary;
  const mode = state.preset_mode;
  const scope = mode === "allowlist" ? t("overview.allowlist", { n: state.preset_count }) : mode === "exclude" && summary ? t("overview.exclude", { n: summary.excluded_presets }) : mode === "all" ? t("overview.all") : t(mode === "invalid" ? "overview.invalid" : "overview.unverified");
  const off = state.enabled === false || summary?.main === false;
  const selected = active && sessionId && summary && !off;
  return h(
    "section",
    { className: "dshpp-scope", "aria-label": t("overview.scope") },
    h(
      "div",
      { className: "dshpp-scope-title" },
      h("strong", null, t("overview.scope")),
      h(HelpTip, { title: t("overview.scope") }, t("overview.scopeHelp")),
      h("b", null, scope)
    ),
    h(
      "div",
      { className: "dshpp-scope-values", "aria-live": "polite" },
      off ? h("span", null, t("overview.policyOff")) : selected ? h(LiveScope, { key: sessionId, state, sessionId }) : h("span", null, t("overview.unselected")),
      !selected && summary && h(
        "span",
        null,
        summary.excluded_sessions ? t("overview.excludeSessions", { n: summary.excluded_sessions }) : t("overview.anySession")
      ),
      !selected && summary && h(
        "span",
        null,
        summary.included_models === null ? t("overview.badModels") : summary.included_models || summary.excluded_models || summary.excluded_providers ? t("overview.modelFilter", {
          include: summary.included_models,
          exclude: summary.excluded_models,
          providers: summary.excluded_providers
        }) : t("overview.noModelLimit")
      )
    )
  );
}
function safeDiagnostics(state, versions) {
  const version = (v) => typeof v === "string" && /^\d{1,5}\.\d{1,5}\.\d{1,5}(?:-(?:rc|alpha|beta)\.\d{1,5})?$/.test(v) ? v : "?";
  const known = (v, values) => values.includes(v) ? v : "?";
  const panel = true ? "1.1.2" : "";
  const info = state?.ok === true ? state : {};
  const update = (versions ?? info.versions)?.available;
  const lines = [
    "Purge Community \xB7 panel " + version(panel) + " \xB7 loaded " + version(info.runtime_evidence?.loaded?.version || info.plugin_version) + " \xB7 installed " + version(info.versions?.installed) + " \xB7 update " + (update === "" ? "none" : version(update)),
    "DSH " + version(info.compatibility?.host_version) + " \xB7 " + known(info.platform, ["win32", "darwin", "linux", "android"]) + " \xB7 " + known(info.surface, ["web", "desktop", "tui", "headless"]),
    "Compatibility " + known(info.compatibility?.level, [
      "qualified",
      "mixed",
      "unverified",
      "kernel-verified",
      "sealed",
      "missing",
      "no-host",
      "unsupported",
      "unknown"
    ]),
    "Runtime " + known(info.runtime_evidence?.host_patches?.state, [
      "loaded_observed",
      "pending_reload",
      "stale_record",
      "version_mismatch",
      "stamp_renewed",
      "unconfirmed_after_reload",
      "legacy_unverified",
      "not_applied"
    ]),
    "Scope " + known(info.preset_mode, ["all", "allowlist", "exclude", "invalid"]) + " \xB7 " + (info.paused ? "paused" : info.enabled === false ? "off" : info.enabled === true ? "on" : "?")
  ];
  const { kind, rows } = patchEvidence(info);
  if (kind !== "detail") return [...lines, "Patches " + kind].join("\n");
  const c = patchGroupCounts(rows);
  lines.push(
    "Disk " + c.applied + "/" + c.denom + " \xB7 pending " + c.pending + " \xB7 issues " + c.issues + " \xB7 off " + c.off + " \xB7 N/A " + c.na
  );
  const issues = rows.filter(
    (r) => ["unknown", "broken"].includes(patchStateCategory(r, r.st))
  );
  if (issues.length)
    lines.push(
      issues.slice(0, 100).map(
        (r) => "#" + r.id + " " + known(r.st, [
          "unknown",
          "unreadable",
          "unlocated",
          "partial",
          "missing_file",
          "unmatched",
          "skipped",
          "drifted"
        ])
      ).join(", ")
    );
  return lines.join("\n");
}
function CopyDiagnostics({ state, versions }) {
  const t = useT();
  const [feedback, setFeedback] = useState(null);
  useEffect(() => {
    if (!feedback?.copied) return;
    const timer = setTimeout(() => setFeedback(null), 2500);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function copy() {
    const text = safeDiagnostics(state, versions);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ state, copied: true });
    } catch {
      setFeedback({ state, text });
    }
  }
  return h(
    "div",
    { className: "dshpp-copy" },
    h(
      Btn,
      {
        tiny: true,
        disabled: !state,
        title: t("overview.copyHelp"),
        onClick: copy
      },
      t("overview.copy")
    ),
    feedback?.state === state && feedback && (feedback.copied ? h("span", { role: "status" }, t("overview.copied")) : h(
      "label",
      null,
      t("overview.copyBlocked"),
      h("textarea", {
        readOnly: true,
        rows: 7,
        value: feedback.text,
        onFocus: (e) => e.target.select()
      })
    ))
  );
}

// src/components/compaction-guard.js
var modeListeners = /* @__PURE__ */ new Set();
function guardFailureLabel(value) {
  if (value === "content_filter") return "Provider content_filter";
  if (value === "CONTENT_REFUSED") return "CONTENT_REFUSED";
  return translate("compact.unknown");
}
function formatGuardDuration(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "0.0 s";
  if (n < 6e4) return (n / 1e3).toFixed(1) + " s";
  const minutes = Math.floor(n / 6e4);
  const seconds = Math.round(n % 6e4 / 1e3);
  return translate("compact.duration", { minutes, seconds });
}
function structureText(record) {
  const structure = record?.structure_summary || {};
  const roles = structure.messages_by_role || {};
  return translate("compact.structure", {
    steps: structure.steps_started ?? 0,
    user: roles.user ?? 0,
    assistant: roles.assistant ?? 0,
    tool: roles.tool ?? 0,
    completed: structure.tool_calls_completed ?? 0,
    pending: structure.pending_tool_calls ?? 0
  });
}
function useGuardStatus(pollMs = 0, sessionId = "") {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const request = useRef(0);
  const load = useCallback(() => {
    const id = ++request.current;
    const init = sessionId ? { headers: { "X-Purge-Session": encodeURIComponent(sessionId) } } : void 0;
    return apiJson("/dsh-purge/compaction-guard", init).then((result) => {
      if (mounted.current && id === request.current) {
        setData(result);
        setError("");
      }
      return result;
    }).catch((e) => {
      if (mounted.current && id === request.current) {
        setData(null);
        setError(String(e && e.message || e));
      }
      return null;
    });
  }, [sessionId]);
  useEffect(() => {
    mounted.current = true;
    load();
    if (sessionId) modeListeners.add(load);
    return () => {
      mounted.current = false;
      modeListeners.delete(load);
    };
  }, [load, sessionId]);
  const enabled = data?.mode === "fallback" || data?.mode === "observe";
  useEffect(() => {
    if (!pollMs || !enabled) return;
    const timer = setInterval(load, pollMs);
    return () => clearInterval(timer);
  }, [load, pollMs, enabled]);
  return { data, setData, error, reload: load };
}
function guardPost(body) {
  return apiJson("/dsh-purge/compaction-guard", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}
function CompactionGuardNotice({ namespace } = {}) {
  const sessionId = useCurrentSessionId(namespace);
  return sessionId ? h(SessionNotice, { key: sessionId, sessionId }) : null;
}
function SessionNotice({ sessionId }) {
  const { data } = useGuardStatus(6e3, sessionId);
  const [muted, setMuted] = useState(false);
  const nearLimit = data?.pressure && data.pressure.used >= data.pressure.limit * 0.9;
  useEffect(() => {
    if (!nearLimit) setMuted(false);
  }, [nearLimit]);
  if (!muted && nearLimit && data?.mode === "fallback")
    return h(
      "div",
      { className: "dshpp-cg-notice", role: "status" },
      h(
        "div",
        { className: "dshpp-cg-card" },
        pressureText(data.pressure),
        " ",
        h(
          Btn,
          { tiny: true, onClick: () => setMuted(true) },
          translate("compact.collapse")
        )
      )
    );
  return null;
}
function pressureText(pressure) {
  if (!pressure) return "";
  const { used, limit } = pressure;
  return translate("compact.estimate", {
    percent: Math.floor(used * 100 / limit),
    left: Math.max(0, limit - used).toLocaleString(),
    limit: limit.toLocaleString()
  });
}
function ActiveSessionInfo({ sessionId }) {
  const { data, error } = useGuardStatus(6e3, sessionId);
  if (!data && !error) return null;
  const explanation = {
    committed: translate("compact.committed"),
    pending: translate("compact.pending"),
    empty: translate("compact.empty"),
    failed: translate("compact.failed")
  }[data?.localResult];
  return h(
    "p",
    { className: "dshpp-cg-note", role: "status" },
    diagnosticText(error) || pressureText(data?.pressure) || translate("compact.noEstimate"),
    data?.mode === "fallback" && !data.fallbackAvailable && data.presetSupport === false ? translate("compact.native") : null,
    explanation
  );
}
function CompactionGuardSection({ active, children, namespace }) {
  const sessionId = useCurrentSessionId(namespace);
  const { data, setData, error, reload } = useGuardStatus();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const mode = data?.mode;
  const fallback = mode === "fallback";
  const observe = mode === "observe";
  const save = async (body) => {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      const result = await guardPost(body);
      if (body.op === "mode") {
        if (result?.mode !== body.value) throw Error(translate("compact.unconfirmed"));
        setData(result);
        for (const load of modeListeners) load();
      } else await reload();
    } catch (e) {
      setFailure(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };
  return h(
    "div",
    { className: "dshpp-cg-section" },
    data && h(Switch, {
      on: fallback,
      busy,
      label: translate("compact.fallback"),
      hintTitle: translate("compact.context"),
      hint: translate("compact.hint"),
      desc: fallback ? data.fallbackAvailable || data.fallbackPerPreset ? translate("compact.detail") : translate("compact.unavailable") : translate("compact.default"),
      chip: fallback ? translate("compact.on") : observe ? translate("compact.recording") : translate("compact.off"),
      effect: translate("tolerance.immediate"),
      onToggle: () => save({ op: "mode", value: fallback ? "off" : "fallback" })
    }),
    (error || failure || data?.warning) && h(
      "p",
      { role: "alert", className: "dshpp-cg-error" },
      diagnosticText(failure || error || data.warning),
      " ",
      h(
        Btn,
        {
          tiny: true,
          disabled: busy,
          onClick: () => {
            setFailure("");
            reload();
          }
        },
        translate("compact.refresh")
      )
    ),
    active && sessionId && (fallback || observe) && h(ActiveSessionInfo, { key: sessionId + mode, sessionId }),
    h(
      "details",
      null,
      h("summary", null, translate("compact.advanced")),
      data && h(
        "div",
        { className: "dshpp-cg-diagnostics" },
        h(
          "label",
          null,
          h("input", {
            type: "checkbox",
            checked: observe,
            disabled: busy,
            onChange: () => save({ op: "mode", value: observe ? "off" : "observe" })
          }),
          translate("compact.observe")
        ),
        h("p", { className: "dshpp-cg-note" }, translate("compact.privacy")),
        observe && h(
          Btn,
          { tiny: true, disabled: busy, onClick: reload },
          translate("compact.refreshLog")
        ),
        observe && !data.warning && !data.sessions?.length && h("p", null, translate("compact.emptyLog")),
        observe && data.sessions?.map(
          (row) => h(
            "div",
            { className: "dshpp-cg-row", key: row.key },
            h(
              "strong",
              null,
              guardFailureLabel(row.failure_class),
              translate("compact.failures", { n: row.failed_compactions }),
              formatGuardDuration(row.failed_duration_ms)
            ),
            h("p", { className: "dshpp-cg-note" }, structureText(row)),
            h(
              Btn,
              {
                tiny: true,
                disabled: busy,
                onClick: () => save({ op: "reset", key: row.key })
              },
              translate("compact.clear")
            )
          )
        )
      ),
      children
    )
  );
}

// src/components/advanced.js
function HooksDenySection({ onSaved }) {
  const t = useT();
  const [cfg, setCfg] = useState(null);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    apiJson("/dsh-purge/hooks-deny").then((d) => {
      if (d && d.ok) setCfg({ hooksDenyBypass: d.hooksDenyBypass !== false });
    }).catch(() => {
    });
  }, []);
  const save = (hooksDenyBypass) => {
    if (!cfg || busy) return;
    setCfg({ hooksDenyBypass });
    setBusy(true);
    apiJson("/dsh-purge/hooks-deny", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ hooksDenyBypass })
    }).then((d) => {
      if (d && d.ok) {
        setCfg({ hooksDenyBypass: d.hooksDenyBypass === true });
        setNotice({ kind: "ok", text: t("saved.hooksDeny") });
        if (typeof onSaved === "function") onSaved();
      } else {
        setNotice({
          kind: "error",
          text: t("err.save", { error: d && d.error || "" })
        });
      }
    }).catch(
      (e) => setNotice({ kind: "error", text: t("err.save", { error: e.message }) })
    ).finally(() => setBusy(false));
  };
  if (!cfg) return null;
  return h(
    "div",
    { className: "dshpp-cr", style: { marginTop: 12 } },
    h(
      "div",
      { className: "dshpp-sub" },
      h("h4", null, t("hooksDeny.title")),
      noticeNode(notice)
    ),
    h(
      "p",
      {
        className: "dshpp-hint",
        style: { margin: "0 0 4px", color: "var(--dshpp-mute)", fontSize: 12 }
      },
      t("hooksDeny.hint")
    ),
    h(
      "div",
      { className: "dshpp-cr-row" },
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: cfg.hooksDenyBypass === true,
          disabled: busy,
          onChange: (e) => save(e.target.checked)
        }),
        t("hooksDeny.bypass")
      )
    )
  );
}

// src/components/restart.js
var rd2 = __toESM(require("react-dom"), 1);
function RestartAsk(props) {
  const node = h(
    "div",
    {
      className: "dshpp-restart-mask",
      "data-theme": props.theme === "dusk" ? "dusk" : "white",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "dshpp-restart-title",
      onClick: (e) => {
        if (e.target === e.currentTarget && props.onLater) props.onLater();
      }
    },
    h(
      "div",
      { className: "dshpp-restart-card" },
      h("h4", { id: "dshpp-restart-title" }, props.t("restart.ask.title")),
      h("p", null, props.t("restart.ask.body")),
      h(
        "div",
        { className: "dshpp-modal-ops" },
        h(Btn, { onClick: props.onLater }, props.t("restart.notNow")),
        h(
          Btn,
          { kind: "primary", onClick: props.onRestart },
          props.t("restart.now")
        )
      )
    )
  );
  try {
    if (rd2 && typeof rd2.createPortal === "function" && typeof document !== "undefined" && document.body) {
      return rd2.createPortal(node, document.body);
    }
  } catch {
  }
  return node;
}
function reopenAfterRestart() {
  window.location.reload();
}
function waitForRestart(setNotice, setBusy, t) {
  const started = Date.now();
  let sawDown = false;
  const ping = () => {
    fetch(apiUrl("/dsh-purge/status"), {
      cache: "no-store",
      credentials: "same-origin"
    }).then((r) => r.ok ? r.json() : Promise.reject()).then((d) => {
      if (!sawDown) {
        retry();
        return;
      }
      if (d && d.ok && d.ready !== false) reopenAfterRestart();
      else retry();
    }).catch(() => {
      sawDown = true;
      retry();
    });
  };
  const retry = () => {
    if (Date.now() - started > 9e4) {
      setNotice({ kind: "error", text: t("restart.timeout") });
      setBusy(false);
      return;
    }
    setTimeout(ping, 500);
  };
  setTimeout(ping, 800);
}
var restartOnce = false;
function restartDsh(setNotice, setBusy, t, surface, refreshStatus) {
  if (restartOnce) return;
  const surf = surface || clientGuessSurface() || "desktop";
  const desktop = surf === "desktop" || clientGuessSurface() === "desktop";
  restartOnce = true;
  setBusy(true);
  setNotice({ kind: "ok", text: hostText(t, "restarting", surf) });
  const stop = (error) => {
    restartOnce = false;
    setNotice({
      kind: "error",
      text: error ? t("restart.fail", { error }) : t("restart.notStarted")
    });
    setBusy(false);
  };
  let sawDrop = false;
  const watch = setTimeout(() => {
    if (sawDrop) return;
    stop("");
  }, 25e3);
  fetch(apiUrl("/dsh-purge/restart"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}"
  }).then((r) => r.json()).then((d) => {
    if (!d.ok) throw new Error(d.error || "restart failed");
    if (d.manualQuit) {
      clearTimeout(watch);
      restartOnce = false;
      setBusy(false);
      setNotice({
        kind: "ok",
        text: d.note || t("restart.manualQuit"),
        source: "handoff"
      });
      refreshStatus?.();
      return;
    }
    const next = d && d.surface || surf;
    const full = next === "desktop" || d && d.fullApp || desktop;
    if (full && d.already) {
      setNotice({ kind: "ok", text: hostText(t, "restarting", next) });
      return;
    }
    if (full && d.restarting === false) {
      clearTimeout(watch);
      stop(d.error || "not started");
      return;
    }
    setNotice({ kind: "ok", text: hostText(t, "restarting", next) });
    if (full) return;
    clearTimeout(watch);
    restartOnce = false;
    waitForRestart(setNotice, setBusy, t);
  }).catch((e) => {
    const msg = String(e && e.message || e || "");
    const dropped = /failed to fetch|networkerror|load failed/i.test(msg) || e.name === "TypeError";
    if (dropped && desktop) {
      sawDrop = true;
      clearTimeout(watch);
      return;
    }
    clearTimeout(watch);
    stop(msg || "restart failed");
  });
}
function detectHostTheme() {
  try {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (document.body?.hasAttribute("data-ds-dark-theme") || root?.hasAttribute("data-ds-dark-theme"))
        return "dusk";
      const scheme = (root.style.colorScheme || getComputedStyle(root).colorScheme || getComputedStyle(root).getPropertyValue("color-scheme") || "").toLowerCase();
      if (scheme.includes("dark")) return "dusk";
      if (scheme.includes("light")) return "white";
    }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
      return "dusk";
    }
  } catch {
  }
  return "white";
}

// src/shared/versions.js
function splitListedVersion(raw) {
  const text = String(raw || "").trim().replace(/^v/i, "");
  const cut = text.split("-");
  const core = String(cut[0] || "").split(".").map((n) => parseInt(n, 10) || 0);
  return {
    core: [core[0] || 0, core[1] || 0, core[2] || 0],
    pre: cut.slice(1).join("-")
  };
}
function listedVersionNewer(remote, local) {
  if (!remote || !local || String(remote) === String(local)) return false;
  const a = splitListedVersion(remote);
  const b = splitListedVersion(local);
  for (let i = 0; i < 3; i += 1) {
    if (a.core[i] !== b.core[i]) return a.core[i] > b.core[i];
  }
  if (a.pre && !b.pre) return false;
  if (!a.pre && b.pre) return true;
  return a.pre > b.pre;
}
function listedCeiling(versions, localVer) {
  let best = "";
  const rows = (versions || []).slice();
  const local = String(localVer || "").replace(/^v/i, "");
  if (local && !/(?:^|[-._])(beta|rc|pre|preview|test)(?:\d|$|[-._])/i.test(local)) {
    rows.push({ channel: "stable", version: local });
  }
  for (const item of rows) {
    if (!item || item.channel === "beta") continue;
    const ver = String(item.version || "").replace(/^v/i, "");
    if (!/^\d+\.\d+\.\d+/.test(ver) || /(?:^|[-._])(beta|rc|pre|preview|test)(?:\d|$|[-._])/i.test(ver))
      continue;
    if (!best || listedVersionNewer(ver, best)) best = ver;
  }
  return best;
}
function keepListedVersion(item, _ceiling) {
  const ver = String(item && (item.version || item.ref || item.id) || "");
  if (!item) return false;
  if (item.ref === "beta" || item.id === "beta") return true;
  if (item.channel === "beta") return false;
  if (/(?:^|[-._])(beta|rc|pre|preview|test)(?:\d|$|[-._])/i.test(ver))
    return false;
  return true;
}
function preferListed(list, localVer, pin) {
  const pinned = pin ? (list || []).find((item) => item.ref === pin) : null;
  if (pinned) return pinned;
  const ver = String(localVer || "").replace(/^v/i, "");
  const same = (list || []).filter(
    (item) => ver && String(item.version || "").replace(/^v/i, "") === ver
  );
  if (same.length) {
    return same.find((item) => item.current) || same.find((item) => item.latest) || same[0];
  }
  return (list || []).find((item) => item.current) || (list || []).find((item) => item.latest) || (list || [])[0] || null;
}
function versionChoiceLabel(item, tr) {
  const ver = String(item && item.version || "").replace(/^v/i, "");
  const base = ver ? "v" + ver : item && (item.label || item.ref) || "\u2014";
  if (item && item.current) return base + " \xB7 " + tr("update.current");
  if (item && item.latest) return base + " \xB7 " + tr("update.tip");
  return base;
}

// src/components/settings-form.js
var activeHandoffs = [
  "starting",
  "ready",
  "waiting_for_quit",
  "waiting_for_unlock",
  "moving"
];
var stoppedHandoffs = ["expired", "failed", "helper_stopped", "unreadable"];
function PurgifySection({
  page = "status",
  active = true,
  community = false,
  onStatus,
  displayVersions,
  refreshKey = 0
} = {}) {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState(null);
  const [scannedAt, setScannedAt] = useState(null);
  useEffect(() => {
    if (onStatus) onStatus(state);
  }, [state, onStatus]);
  const [override, setOverride] = useState("");
  const [defaultOverride, setDefaultOverride] = useState("");
  const [overrideLoaded, setOverrideLoaded] = useState(false);
  const [ownServers, setOwnServers] = useState("");
  const [ownLoaded, setOwnLoaded] = useState(false);
  const [ownBusy, setOwnBusy] = useState(false);
  const ownPending = useRef(false);
  const promptPending = useRef(false);
  const ownRef = useRef("");
  ownRef.current = ownServers;
  const [repair, setRepair] = useState(null);
  const [confirmRepair, setConfirmRepair] = useState(false);
  const [pendingAction, setPatchBusy] = useState(false);
  const patchBusy = !!pendingAction;
  const [updateBusy, setUpdateBusy] = useState(false);
  const [canApplyUpdate, setCanApplyUpdate] = useState(false);
  const [updateJob, setUpdateJob] = useState(null);
  const [askRestart, setAskRestart] = useState(false);
  const suppressRestartAsk = useRef(false);
  const [askUninstall, setAskUninstall] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [uninstallBusy, setUninstallBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const adminNotice = adminOpen && ["revert", "uninstall"].includes(notice.action ?? notice.source);
  const [updateNotice, setUpdateNotice] = useState({ kind: "idle", text: "" });
  const [updateInfo, setUpdateInfo] = useState(null);
  const [channel, setChannel] = useState("stable");
  const [pick, setPick] = useState({ stable: "", beta: "" });
  const actionTicket = useRef(0);
  const writing = useRef(false);
  useEffect(
    () => () => {
      actionTicket.current++;
    },
    []
  );
  const checkAction = useCallback(
    (action, body, ticket) => hostAction(
      action,
      body,
      state,
      () => ticket === actionTicket.current,
      () => setNotice({
        kind: "waiting",
        source: action,
        text: tRef.current("action.checking")
      })
    ),
    [state]
  );
  const overrideRef = useRef("");
  const defaultOverrideRef = useRef("");
  const promptSeededRef = useRef(false);
  const ownSeededRef = useRef(false);
  const promptAreaRef = useRef(null);
  overrideRef.current = override;
  defaultOverrideRef.current = defaultOverride;
  const readPromptBox = () => {
    const node = promptAreaRef.current;
    const live = node && typeof node.value === "string" ? node.value : overrideRef.current;
    overrideRef.current = live || "";
    return overrideRef.current;
  };
  const syncPicks = (d) => {
    const versions2 = d && d.versions || [];
    const ceiling = listedCeiling(versions2, d && d.localVersion);
    const next = { stable: "", beta: "" };
    for (const id of ["stable", "beta"]) {
      const list = versions2.filter(
        (item) => item.channel === id && keepListedVersion(item, ceiling)
      );
      const hit = preferListed(list, d && d.localVersion, d && d.pin);
      next[id] = hit && hit.ref || "";
    }
    setPick(next);
  };
  const updateErrorText = (tr, e) => {
    const msg = String(e && e.message || e || "");
    if (msg === "timeout" || /aborted|abort|超时/i.test(msg))
      return tr("update.timeout");
    if (/\b404\b/.test(msg) || /non-json/.test(msg))
      return tr("update.needRestart");
    return tr("update.fail", { error: msg });
  };
  const applyUpdateInfo = useCallback((d, tr, kind) => {
    if (d.channel) setChannel(d.channel);
    setUpdateInfo((prev) => {
      const versions2 = d.versions && d.versions.length ? d.versions : prev && prev.versions || [];
      return Object.assign({}, prev || {}, d, { versions: versions2 });
    });
    if (d.versions && d.versions.length) syncPicks(d);
    if (kind === "check") setCanApplyUpdate(Boolean(d.hasUpdate) && !d.error);
    else if (kind === "done" || kind === "switched" || kind === "channel")
      setCanApplyUpdate(false);
    const version = d.localVersion || d.localSha || "\u2014";
    const remote = d.remoteVersion || d.remoteSha || "\u2014";
    let text = tr("update.latest", { version });
    if (d.hasUpdate) text = tr("update.available", { remote, local: version });
    if (d.pinned && d.hasUpdate)
      text = tr("update.pinned", { version, remote });
    if (kind === "switched" || kind === "channel")
      text = tr("update.switched", {
        version: d.localVersion || d.remoteVersion || "\u2014"
      });
    if (kind === "done")
      text = tr("update.done", {
        version: d.localVersion || d.remoteVersion || "\u2014"
      });
    if (d.error) text = d.error;
    setUpdateNotice({ kind: d.ok === false || d.error ? "error" : "ok", text });
  }, []);
  const checkUpdate = useCallback(
    (id) => {
      setUpdateBusy(true);
      setUpdateJob({ id: id || "", kind: "check" });
      const tr = tRef.current;
      setUpdateNotice({ kind: "ok", text: tr("update.checking") });
      apiJson("/dsh-purge/update").then((d) => {
        if (!d || !d.ok && !d.channel)
          throw new Error(d && d.error || "check failed");
        applyUpdateInfo(d, tr, "check");
      }).catch(
        (e) => setUpdateNotice({ kind: "error", text: updateErrorText(tr, e) })
      ).finally(() => {
        setUpdateBusy(false);
        setUpdateJob(null);
      });
    },
    [applyUpdateInfo]
  );
  const postUpdate = useCallback(
    (body, kind, id) => {
      setUpdateBusy(true);
      setUpdateJob({ id: id || "", kind });
      const tr = tRef.current;
      setUpdateNotice({
        kind: "ok",
        text: kind === "switched" || kind === "channel" ? tr("update.switching") : tr("update.applying")
      });
      return apiJson("/dsh-purge/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body || {})
      }).then((d) => {
        if (!d || d.ok === false && d.error)
          throw new Error(d && d.error || "update failed");
        applyUpdateInfo(d, tr, kind);
        if (d.needsFullQuit) {
          suppressRestartAsk.current = false;
          setAskRestart(true);
          setUpdateNotice({ kind: "ok", text: tr("restart.official.body") });
          return d;
        }
        if (d.restartAfter) {
          setUpdateNotice({ kind: "ok", text: tr("update.restarting") });
          return d;
        }
        if (d.applied && d.reloadClient !== false) {
          setUpdateNotice({ kind: "ok", text: tr("update.reloading") });
          setTimeout(() => {
            try {
              window.location.reload();
            } catch {
            }
          }, 280);
        } else if (d.needRestart) {
          setAskRestart(true);
        }
        return d;
      }).catch((e) => {
        setUpdateNotice({ kind: "error", text: updateErrorText(tr, e) });
        throw e;
      }).finally(() => {
        setUpdateBusy(false);
        setUpdateJob(null);
      });
    },
    [applyUpdateInfo]
  );
  const doUpdate = useCallback(
    (id) => {
      const lane = id === "beta" ? "beta" : "stable";
      postUpdate(
        {
          op: "apply",
          ref: lane === "beta" ? "beta" : "master",
          channel: lane
        },
        "done",
        id
      ).catch(() => {
      });
    },
    [postUpdate]
  );
  const changeChannel = useCallback(
    (next) => {
      if (!next) return;
      const tr = tRef.current;
      if (!window.confirm(
        tr("update.confirmChannel", { version: tr("channel." + next) })
      ))
        return;
      const prevChannel = channel;
      const prevInfo = updateInfo;
      setChannel(next);
      setUpdateInfo((cur) => Object.assign({}, cur || {}, { channel: next }));
      postUpdate({ op: "channel", channel: next }, "channel", next).catch(
        () => {
          setChannel(prevChannel);
          setUpdateInfo(prevInfo);
        }
      );
    },
    [channel, postUpdate, updateInfo]
  );
  const switchSelected = useCallback(
    (id) => {
      const tr = tRef.current;
      const ref = pick[id];
      const versions2 = (updateInfo && updateInfo.versions || []).filter(
        (item) => item.channel === id
      );
      const hit = versions2.find((item) => item.ref === ref);
      const label = hit && (hit.label || hit.version) || ref;
      if (!ref) return;
      if (!window.confirm(tr("update.confirmSwitch", { version: label })))
        return;
      const prevChannel = channel;
      const prevInfo = updateInfo;
      if (hit && hit.channel) {
        setChannel(hit.channel);
        setUpdateInfo(
          (cur) => Object.assign({}, cur || {}, { channel: hit.channel })
        );
      }
      postUpdate({ op: "switch", ref }, "switched", id).catch(() => {
        setChannel(prevChannel);
        setUpdateInfo(prevInfo);
      });
    },
    [channel, pick, postUpdate, updateInfo]
  );
  const generation = useRef(0);
  const refreshStatus = useCallback((poll = false) => {
    const ticket = ++generation.current;
    const tr = tRef.current;
    const request = apiJson("/dsh-purge/status").then((d) => {
      if (ticket !== generation.current) return;
      if (d && d.ok) {
        setState(d);
        setRepair(d.runtime_repair || null);
        if (poll !== true) setConfirmRepair(false);
        try {
          setScannedAt(
            (/* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false
            })
          );
        } catch {
        }
        setNotice(
          (previous) => previous?.source === "status" || previous?.source === "handoff" ? { kind: "idle", text: "" } : previous
        );
        if (d.channel) setChannel(d.channel);
        if (d.update && d.update.ok && !d.update.error)
          setUpdateInfo(d.update);
        const nextPhase = d.asar_handoff?.phase;
        if (activeHandoffs.includes(nextPhase) || stoppedHandoffs.includes(nextPhase)) {
          setAskRestart(false);
        } else if (d.boot_full_quit && !d.paused && !d.runtime_only && !d.resume_restart_required && !suppressRestartAsk.current)
          setAskRestart(true);
      } else {
        setState(unavailableStatus(d?.error || "bad response"));
        setNotice(
          (previous) => previous.source === "unconfirmed" ? previous : {
            kind: "error",
            source: "status",
            text: tr("err.status", {
              error: d && d.error || "bad response"
            })
          }
        );
      }
    }).catch((e) => {
      if (ticket !== generation.current) return;
      setState(unavailableStatus(e));
      setNotice(
        (previous) => previous.source === "unconfirmed" ? previous : {
          kind: "error",
          source: "status",
          text: tr("err.status", { error: e.message })
        }
      );
    });
    if (poll === true) return request;
  }, []);
  useEffect(() => {
    if (active) refreshStatus();
    const events = active && page === "status" ? ["purge-preset-saved", "purge-injection-saved"] : [];
    for (const name2 of events)
      globalThis.window?.addEventListener?.(name2, refreshStatus);
    return () => {
      for (const name2 of events)
        globalThis.window?.removeEventListener?.(name2, refreshStatus);
      generation.current++;
    };
  }, [active, refreshStatus, page, refreshKey]);
  const repairBusy = !!repair?.running;
  useEffect(() => {
    if (!repairBusy || !active) return;
    let stopped = false;
    let timer;
    const poll = async () => {
      try {
        const { job } = await apiJson("/dsh-purge/runtime-repair");
        if (stopped) return;
        setRepair(job);
        if (!job?.running) refreshStatus();
        else timer = setTimeout(poll, 1500);
      } catch (error) {
        if (!stopped) {
          setRepair({ error: error.message });
          refreshStatus();
        }
      }
    };
    timer = setTimeout(poll, 1500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, repairBusy, refreshStatus]);
  const beginRepair = async () => {
    setConfirmRepair(false);
    setNotice({ kind: "idle", text: "" });
    generation.current++;
    setPatchBusy(true);
    try {
      const data = await apiJson("/dsh-purge/runtime-repair", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-purge-repair": "confirm"
        },
        body: JSON.stringify({ version: state.runtime_issue.version })
      });
      setRepair(data.job);
    } catch (error) {
      setNotice({ kind: "error", text: error.message });
      refreshStatus();
    } finally {
      setPatchBusy(false);
    }
  };
  const phase = state?.asar_handoff?.phase;
  useEffect(() => {
    if (page !== "status" || !active || patchBusy || repairBusy) return;
    const stopped = stoppedHandoffs.includes(phase);
    if (!stopped && !activeHandoffs.includes(phase)) return;
    let polling = false;
    const timer = setInterval(
      async () => {
        if (polling || globalThis.document?.hidden) return;
        polling = true;
        try {
          await refreshStatus(true);
        } finally {
          polling = false;
        }
      },
      stopped ? 15e3 : 2e3
    );
    return () => clearInterval(timer);
  }, [page, active, phase, patchBusy, repairBusy, refreshStatus]);
  const settingsRequested = useRef(false);
  const readSettings = !community || page !== "status" || state?.ok === true && !state.paused && !state.resume_restart_required;
  useEffect(() => {
    if (!readSettings || settingsRequested.current) return;
    settingsRequested.current = true;
    const tr = tRef.current;
    if (!community)
      apiJson("/dsh-purge/update").then((d) => {
        if (!d) return;
        if (d.channel) setChannel(d.channel);
        setUpdateInfo(d);
        syncPicks(d);
      }).catch(() => {
      });
    if (!community || page === "prompt")
      apiJson("/dsh-purge/override").then((d) => {
        if (d && d.ok) {
          const packed = typeof d.defaultContent === "string" ? d.defaultContent : "";
          const shown = typeof d.content === "string" ? d.content : packed;
          if (packed) setDefaultOverride(packed);
          if (!promptSeededRef.current) {
            promptSeededRef.current = true;
            setOverride(shown || packed);
          }
          setOverrideLoaded(true);
        } else
          setNotice({
            kind: "error",
            text: tr("err.override", { error: d && d.error || "" })
          });
      }).catch(
        (e) => setNotice({
          kind: "error",
          text: tr("err.override", { error: e.message })
        })
      );
    if (!community || page === "more")
      apiJson("/dsh-purge/own-servers").then((d) => {
        if (d && d.ok) {
          if (!ownSeededRef.current) {
            ownSeededRef.current = true;
            setOwnServers(typeof d.content === "string" ? d.content : "");
          }
          setOwnLoaded(true);
        }
      }).catch(() => {
      });
  }, [readSettings, community, page]);
  const rejectNeedPrompt = useCallback((tr) => {
    setAskRestart(false);
    setNotice({ kind: "error", text: tr("need.prompt") });
    setTimeout(() => window.alert(tr("need.prompt")), 0);
  }, []);
  const doAction = useCallback(
    (action, actionKey) => {
      const tr = tRef.current;
      if (writing.current) return;
      writing.current = true;
      const label = tr(actionKey);
      const ticket = ++actionTicket.current;
      const run = () => {
        setPatchBusy(action);
        setAskRestart(false);
        setNotice({ kind: "idle", text: "" });
        const resume = action === "apply" && state?.paused;
        const useEditor = action === "apply" && !resume && !community;
        generation.current++;
        checkAction(
          action,
          resume ? { resume: true } : useEditor ? { content: readPromptBox() } : {},
          ticket
        ).then((d) => {
          if (ticket !== actionTicket.current) return;
          if (!resume && responseNeedsPrompt(d)) {
            rejectNeedPrompt(tr);
            return;
          }
          if (action !== "apply") {
            const failure = restoreFailure(d, tr);
            if (failure) throw Error(failure);
            setNotice({
              kind: "ok",
              text: hostText(
                tr,
                action === "pause" ? "pause.requested" : "revert.done",
                state?.surface
              ),
              source: action
            });
            refreshStatus();
            return;
          }
          if (!d?.ok) {
            if (resume) refreshStatus();
            setNotice({
              kind: "error",
              text: tr("err.action", {
                action: label,
                error: [
                  d?.error || "bad response",
                  ...runtimeRepairDetails(d?.cli_repair)
                ].join("\n")
              })
            });
            return;
          }
          if (action === "apply") {
            if (typeof d.defaultContent === "string")
              setDefaultOverride(d.defaultContent);
            if (typeof d.override_content === "string") {
              setOverride(d.override_content);
              setOverrideLoaded(true);
            }
          }
          if (action === "apply" && (d.complete === false || d.failed > 0 || d.host_written === false || d.hook_restore_failed === true)) {
            setNotice({
              kind: "error",
              text: tr("restart.incomplete", {
                detail: incompleteApplyDetail(d, tr)
              })
            });
            refreshStatus();
            if (!d.manualQuit && (d.restarting || d.needs_full_quit)) {
              suppressRestartAsk.current = false;
              setAskRestart(true);
            }
            return;
          }
          if (d.resumed && !d.manualQuit) {
            setNotice({
              kind: "ok",
              text: hostText(tr, "pause.resume", state?.surface),
              source: "resume"
            });
            refreshStatus();
            return;
          }
          if (action === "apply") {
            if (d.manualQuit) {
              setNotice({
                kind: "ok",
                source: "handoff",
                text: t("panel.switchCheck")
              });
              setAskRestart(false);
              refreshStatus();
              return;
            }
            setNotice({ kind: "ok", text: tr("ok.done") });
            refreshStatus();
            if (d.restarting || d.needs_full_quit) {
              suppressRestartAsk.current = false;
              setAskRestart(true);
            } else {
              setAskRestart(false);
            }
            return;
          }
        }).catch((e) => {
          if (ticket !== actionTicket.current) return;
          if (e.needPrompt) return rejectNeedPrompt(tr);
          if (e.status === 409 || e.unconfirmed || e.confirmedFailure || resume || action !== "apply")
            refreshStatus();
          const text = e.hostBusy ? tr("action.busy") : e.confirmedFailure ? tr("action.failed", { action: label }) : e.unconfirmed ? tr(
            e.disconnected && e.message !== "timeout" ? "action.disconnected" : "action.timeout",
            { action: label, error: e.message }
          ) : tr("err.action", { action: label, error: e.message });
          setNotice({
            kind: "error",
            text,
            action,
            source: e.unconfirmed ? "unconfirmed" : action
          });
        }).finally(() => {
          writing.current = false;
          if (ticket === actionTicket.current) setPatchBusy(false);
        });
      };
      run();
    },
    [checkAction, refreshStatus, rejectNeedPrompt, state, community]
  );
  const saveOverride = useCallback(async () => {
    if (promptPending.current) return;
    promptPending.current = true;
    const ticket = ++actionTicket.current;
    const content = readPromptBox();
    setPatchBusy(true);
    setNotice({ kind: "idle", text: "" });
    try {
      if (await bothInjectEmpty(content, defaultOverrideRef.current)) {
        rejectNeedPrompt(t);
        return;
      }
      const d = await apiJson("/dsh-purge/override", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content })
      });
      if (ticket !== actionTicket.current) return;
      if (responseNeedsPrompt(d)) {
        rejectNeedPrompt(t);
        return;
      }
      if (!d || !d.ok) throw new Error(d && d.error || t("panel.saveError"));
      const unchanged = readPromptBox() === content;
      if (unchanged && typeof d.content === "string") {
        overrideRef.current = d.content;
        setOverride(d.content);
      }
      setNotice({
        kind: "ok",
        text: unchanged ? t("saved.override") : t("panel.editsPending")
      });
    } catch (e) {
      if (ticket === actionTicket.current)
        setNotice({ kind: "error", text: t("err.save", { error: e.message }) });
    } finally {
      promptPending.current = false;
      if (ticket === actionTicket.current) setPatchBusy(false);
    }
  }, [t, rejectNeedPrompt]);
  const saveOwnServers = async () => {
    if (ownPending.current || !ownLoaded) return;
    ownPending.current = true;
    setOwnBusy(true);
    const content = ownRef.current;
    try {
      const d = await apiJson("/dsh-purge/own-servers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content })
      });
      if (!d || !d.ok) throw new Error(d && d.error || t("panel.saveError"));
      const unchanged = ownRef.current === content;
      if (unchanged && typeof d.content === "string") {
        ownRef.current = d.content;
        setOwnServers(d.content);
      }
      setNotice({
        kind: "ok",
        text: !unchanged ? t("panel.editsPending") : d.dropped > 0 ? t("saved.own.dropped", { n: d.dropped }) : t("saved.own")
      });
    } catch (e) {
      setNotice({ kind: "error", text: t("err.save", { error: e.message }) });
    } finally {
      ownPending.current = false;
      setOwnBusy(false);
    }
  };
  const restoreOverride = useCallback(() => {
    if (!defaultOverride) return;
    const tr = t;
    const ticket = ++actionTicket.current;
    overrideRef.current = defaultOverride;
    setOverride(defaultOverride);
    setPatchBusy(true);
    setNotice({ kind: "idle", text: "" });
    apiJson("/dsh-purge/override", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: defaultOverride })
    }).then((d) => {
      if (ticket !== actionTicket.current) return;
      if (!d || !d.ok) {
        setNotice({
          kind: "error",
          text: tr("err.save", { error: d && d.error || "" })
        });
        return;
      }
      const unchanged = readPromptBox() === defaultOverride;
      if (typeof d.content === "string" && unchanged) {
        overrideRef.current = d.content;
        setOverride(d.content);
      }
      setNotice({
        kind: "ok",
        text: unchanged ? tr("saved.restoreInject") : t("panel.resetPending")
      });
    }).catch((e) => {
      if (ticket !== actionTicket.current) return;
      setNotice({
        kind: "error",
        text: tr("err.save", { error: e.message })
      });
    }).finally(() => {
      if (ticket === actionTicket.current) setPatchBusy(false);
    });
  }, [defaultOverride, t]);
  const waitHostAfterUninstall = useCallback((tr, ticket) => {
    const started = Date.now();
    const ping = () => {
      if (ticket !== actionTicket.current) return;
      fetch(apiUrl("/"), { cache: "no-store", credentials: "same-origin" }).then((r) => {
        if (ticket !== actionTicket.current) return;
        if (r.ok) {
          try {
            window.localStorage.removeItem("dshpp-theme");
            window.localStorage.removeItem("dshpp-theme-mode");
          } catch {
          }
          window.location.reload();
          return;
        }
        retry();
      }).catch(retry);
    };
    const retry = () => {
      if (ticket !== actionTicket.current) return;
      if (Date.now() - started > 9e4) {
        setNotice({
          kind: "error",
          source: "uninstall",
          text: tr("restart.timeout")
        });
        setUninstallBusy(false);
        return;
      }
      setTimeout(ping, 500);
    };
    setTimeout(ping, 800);
  }, []);
  const doUninstall = useCallback(async () => {
    if (writing.current || uninstallBusy) return;
    writing.current = true;
    const ticket = ++actionTicket.current;
    generation.current++;
    setUninstallBusy(true);
    setAskUninstall(false);
    setAskRestart(false);
    const tr = tRef.current;
    setNotice({
      kind: "waiting",
      source: "uninstall",
      text: tr("uninstall.applying")
    });
    try {
      const d = await checkAction("uninstall", {}, ticket);
      if (ticket !== actionTicket.current) return;
      const failure = restoreFailure(d, tr);
      if (failure) throw Error(failure);
      setNotice({
        kind: "ok",
        source: "uninstall",
        text: hostText(tr, "uninstall.done", d.surface || hostSurfaceOf(state))
      });
      if (!d.fullApp && (d.surface || hostSurfaceOf(state)) !== "desktop")
        waitHostAfterUninstall(tr, ticket);
    } catch (e) {
      if (ticket !== actionTicket.current) return;
      const action = tr("btn.uninstall");
      setNotice({
        kind: "error",
        action: "uninstall",
        source: e.unconfirmed ? "unconfirmed" : "uninstall",
        text: e.unconfirmed ? tr(
          e.disconnected && e.message !== "timeout" ? "action.disconnected" : "action.timeout",
          { action, error: e.message }
        ) : e.confirmedFailure ? tr("action.failed", { action }) : tr("uninstall.fail", { error: e.message })
      });
      setUninstallBusy(false);
      if (e.unconfirmed || e.confirmedFailure) refreshStatus();
    } finally {
      writing.current = false;
    }
  }, [
    checkAction,
    refreshStatus,
    state,
    uninstallBusy,
    waitHostAfterUninstall
  ]);
  const s = state;
  const scoped = !!s?.runtime_only;
  const paused = s?.paused;
  const limited = paused || s?.resume_restart_required;
  const incomplete = paused && s.pause_phase !== "paused";
  const located = !!(s && s.ai_base);
  const hostSurface = hostSurfaceOf(s);
  const desktopLikely = hostSurface === "desktop" || clientGuessSurface() === "desktop";
  const sealedReady = !located && desktopLikely && !!(s && (s.asar_still_sealed || s.desktop_exe || s.desktop_install));
  const evidence = patchEvidence(s);
  const counts = evidence.kind === "detail" ? patchGroupCounts(evidence.rows) : null;
  const versions = updateInfo && updateInfo.versions || [];
  const channelNow = updateInfo && updateInfo.channel || channel || "stable";
  const localVer = s && s.plugin_version || updateInfo && updateInfo.localVersion || "";
  const renderEdition = (id) => {
    const lane = updateInfo && updateInfo.lanes && updateInfo.lanes[id] || {};
    const ceiling = listedCeiling(
      versions,
      localVer || updateInfo && updateInfo.localVersion
    );
    const list = versions.filter(
      (item) => item.channel === id && keepListedVersion(item, ceiling)
    );
    const selectedRef = pick[id] || "";
    const hit = list.find((item) => item.ref === selectedRef) || preferListed(list, localVer, updateInfo && updateInfo.pin);
    const onLane = channelNow === id;
    const noBeta = id === "beta" && Array.isArray(updateInfo && updateInfo.versions) && !list.length;
    const pickedOther = Boolean(hit && selectedRef && !hit.current);
    const thisJob = updateJob && updateJob.id === id ? updateJob : null;
    let actionLabel = t("btn.checkUpdate");
    let actionKind;
    let actionClick = () => checkUpdate(id);
    let actionDisabled = updateBusy || Boolean(noBeta);
    if (noBeta) {
      actionLabel = t("update.noBeta");
      actionClick = () => {
      };
    } else if (pickedOther) {
      actionLabel = t("update.switch");
      actionKind = "primary";
      actionClick = () => switchSelected(id);
    } else if (!onLane) {
      actionLabel = id === "beta" ? t("channel.useBeta") : t("channel.useStable");
      actionKind = "primary";
      actionClick = () => changeChannel(id);
    } else if (canApplyUpdate && lane.hasUpdate) {
      actionLabel = t("btn.doUpdate");
      actionKind = "primary";
      actionClick = () => doUpdate(id);
    }
    if (thisJob) {
      if (thisJob.kind === "check") actionLabel = t("btn.checkUpdate.busy");
      else if (thisJob.kind === "done") actionLabel = t("btn.doUpdate.busy");
      else actionLabel = t("update.switching");
    }
    return h(
      "div",
      {
        className: "dshpp-edition" + (onLane ? " is-on" : ""),
        "aria-label": t("channel." + id)
      },
      h(
        "span",
        { className: "dshpp-edition-name" },
        t("channel." + id),
        onLane ? h("em", { className: "dshpp-now-mark" }, t("update.current")) : null
      ),
      h(
        "select",
        {
          className: "dshpp-field dshpp-ver",
          value: list.length ? hit && hit.ref || "" : "",
          disabled: updateBusy || !list.length,
          onChange: (e) => setPick(
            (prev) => Object.assign({}, prev, { [id]: e.target.value })
          ),
          "aria-label": t("update.pick")
        },
        list.length ? list.map(
          (item) => h(
            "option",
            {
              key: item.ref + (item.sha || ""),
              value: item.ref
            },
            versionChoiceLabel(item, t)
          )
        ) : h(
          "option",
          { value: "" },
          noBeta ? t("update.noBeta") : t("update.pick")
        )
      ),
      h(
        Btn,
        {
          tiny: true,
          kind: actionKind,
          disabled: actionDisabled,
          onClick: actionClick
        },
        actionLabel
      )
    );
  };
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("purge.title") },
    h(
      "div",
      { hidden: page !== "status", className: "dshpp-status-body" },
      h(
        "div",
        { className: "dshpp-status-head" },
        h(StatusHeadline, { state: s, counts }),
        h(
          "div",
          { className: "dshpp-status-ops" },
          (!scoped || paused) && h(
            Btn,
            {
              kind: "primary",
              className: "dshpp-btn-apply",
              disabled: !s?.ok || repairBusy || !!s?.runtime_issue || patchBusy || uninstallBusy || !!s?.resume_restart_required || !!s?.pause_error || !community && !paused && !overrideLoaded,
              onClick: () => doAction("apply", "action.apply")
            },
            pendingAction === "apply" ? t("btn.apply.busy") : t("btn.apply") + (!limited && counts?.pending ? " " + counts.pending : "")
          ),
          community && typeof s?.paused === "boolean" && (!limited || incomplete) && h(
            Btn,
            {
              disabled: repairBusy || !!patchBusy || uninstallBusy || !!s?.pause_error || s?.ok !== true,
              onClick: () => {
                if (window.confirm(hostText(t, "pause.confirm", s?.surface)))
                  doAction("pause", "btn.pause");
              }
            },
            pendingAction === "pause" ? t("btn.apply.busy") : t(incomplete ? "pause.retry" : "btn.pause")
          ),
          h(
            "button",
            {
              type: "button",
              className: "dshpp-scan",
              onClick: refreshStatus,
              disabled: repairBusy || patchBusy || uninstallBusy,
              title: t("scan.hint")
            },
            scannedAt ? t("scan.recent", { time: scannedAt }) : t("scan.hint")
          )
        )
      ),
      s?.ok && sealedReady ? h("p", { className: "dshpp-status-note" }, t("panel.sealed")) : null,
      limited && h(
        "p",
        {
          className: "dshpp-status-note",
          role: incomplete ? "alert" : "status"
        },
        s.pause_error || hostText(
          t,
          incomplete ? "pause.incomplete" : s.pause_restart_required ? "pause.requested" : s.resume_restart_required ? "pause.resume" : "pause.stopped",
          s.surface
        )
      ),
      !adminNotice && !(limited && ["pause", "resume"].includes(notice.source)) && noticeNode(notice),
      (s?.runtime_issue || repair) && h(
        "section",
        {
          className: "dshpp-fold is-open",
          "aria-live": "polite",
          style: { overflowWrap: "anywhere" }
        },
        repairBusy ? h("p", null, repair.step || t("runtime.busy")) : h(
          "div",
          null,
          repair?.error && h("p", { role: "alert" }, repair.error),
          repair?.result && !s.runtime_issue && h(
            "p",
            null,
            t("runtime.done"),
            repair.result.backup && h(
              "span",
              null,
              " ",
              t("runtime.backup"),
              " ",
              repair.result.backup
            ),
            ...repair.result.warnings || []
          ),
          s?.runtime_issue && h(
            "div",
            null,
            h("p", { role: "alert" }, s.runtime_issue.error),
            h(
              "details",
              null,
              h("summary", null, t("runtime.details")),
              h(
                "p",
                null,
                "DSH ",
                s.runtime_issue.version,
                " \xB7 ",
                s.runtime_issue.code
              ),
              h(
                "code",
                null,
                s.runtime_issue.path,
                s.runtime_issue.target && " \u2192 " + s.runtime_issue.target
              )
            ),
            s.runtime_issue.repairable && (confirmRepair ? h(
              "div",
              null,
              h("p", null, t("runtime.help")),
              h(
                Btn,
                {
                  kind: "primary",
                  onClick: beginRepair,
                  disabled: patchBusy || uninstallBusy
                },
                t("runtime.confirm")
              ),
              h(
                Btn,
                { onClick: () => setConfirmRepair(false) },
                t("runtime.cancel")
              )
            ) : h(
              Btn,
              {
                kind: "primary",
                onClick: () => setConfirmRepair(true),
                disabled: patchBusy || uninstallBusy
              },
              t("runtime.repair")
            )),
            h(
              Btn,
              {
                onClick: refreshStatus,
                disabled: patchBusy || uninstallBusy
              },
              t("runtime.check")
            )
          )
        )
      ),
      page === "status" && h(
        "div",
        { className: "dshpp-snapshot" },
        !limited && s?.ok && h(ScopeSummary, { state: s, active }),
        h(CopyDiagnostics, { state: s, versions: displayVersions })
      ),
      page === "status" && !limited && h(
        "section",
        { className: "dshpp-tolerance" },
        h(
          "div",
          { className: "dshpp-tolerance-head" },
          h("strong", null, t("tolerance.title")),
          h("span", null, t("tolerance.subtitle"))
        ),
        h(
          "div",
          {
            className: "dshpp-tolerance-grid" + (readSettings && !scoped ? " is-triple" : "")
          },
          readSettings && !scoped && h(
            "div",
            { className: "dshpp-tolerance-pair" },
            h(PatchGroupSwitches, { state: s, onSaved: refreshStatus })
          ),
          h(CompactionGuardSection, {
            active,
            namespace: s?.draft_namespace ?? null
          })
        )
      ),
      !limited && scoped && h(
        "details",
        {
          className: "dshpp-fold dshpp-shared",
          open: !!(s.shared_patch_error || s.shared_patch_detected || s.preset_restart_required || s.preset_mode === "invalid" || s.session_log_exclusion === false)
        },
        h(
          "summary",
          null,
          s.preset_mode === "invalid" ? t("panel.invalidScope") : t("overview.isolation")
        ),
        h(
          "p",
          null,
          s.shared_patch_error || (s.shared_patch_detected ? t("panel.legacy") : s.preset_restart_required ? hostText(t, "panel.restart", s.surface) : hostText(t, "panel.native", s.surface))
        ),
        h(
          "p",
          null,
          s.session_log_exclusion ? t("panel.logs") : t("panel.noLogs")
        ),
        s.shell_patches?.length > 0 && h(
          "p",
          null,
          t("panel.shell", {
            patches: s.shell_patches.map((id) => "#" + id).join(t("panel.shellSeparator"))
          })
        )
      ),
      !limited && !scoped && h(PatchHealth, { state: s }),
      !limited && h(
        "details",
        {
          className: "dshpp-fold dshpp-patch-details",
          open: !scoped && !!counts?.issues
        },
        h(
          "summary",
          { className: "dshpp-fold-t" },
          t("detail.title"),
          h(
            "span",
            { className: "dshpp-fold-n" },
            !s ? t("detail.reading") : s.ok === false ? t("detail.unknown") : scoped ? t("overview.diskOnly") : s.ai_base ? counts ? `${counts.applied} / ${counts.denom}` : t("evidence." + evidence.kind) : t("detail.unlocated")
          )
        ),
        h(PatchGroups, {
          state: s,
          key: !scoped && counts?.issues ? "issues" : "normal",
          focusIssues: !scoped
        })
      ),
      page === "status" && !limited && readSettings && !scoped && h(HooksDenySection, { onSaved: refreshStatus }),
      page === "status" && h(
        "details",
        {
          className: "dshpp-fold dshpp-admin",
          onToggle: (e) => setAdminOpen(e.currentTarget.open)
        },
        h("summary", null, t("overview.advanced")),
        h(
          "div",
          { className: "dshpp-admin-actions" },
          !limited && h(
            Btn,
            {
              kind: "danger",
              disabled: !s?.ok || repairBusy || patchBusy || uninstallBusy,
              onClick: () => doAction("revert", "action.revert")
            },
            pendingAction === "revert" ? t("btn.apply.busy") : t("btn.revert")
          ),
          h(
            Btn,
            {
              kind: "solid-danger",
              disabled: !s?.ok || repairBusy || patchBusy || uninstallBusy,
              onClick: () => setAskUninstall(true)
            },
            uninstallBusy ? t("btn.uninstall.busy") : t("btn.uninstall")
          )
        ),
        adminNotice && noticeNode(notice),
        h("p", { className: "dshpp-hint" }, t("overview.adminHint")),
        !limited && !scoped && h(PatchApplySteps, { surface: s?.surface }),
        !limited && !scoped && h("p", { className: "dshpp-hint" }, t("apply.hint"))
      ),
      askUninstall ? h(
        "div",
        {
          className: "dshpp-modal-bg",
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": "dshpp-uninstall-title",
          onClick: (e) => {
            if (e.target === e.currentTarget && !uninstallBusy)
              setAskUninstall(false);
          }
        },
        h(
          "div",
          { className: "dshpp-modal" },
          h("h4", { id: "dshpp-uninstall-title" }, t("uninstall.title")),
          h("p", null, t("uninstall.body")),
          h(
            "div",
            { className: "dshpp-modal-ops" },
            h(
              Btn,
              {
                disabled: uninstallBusy,
                onClick: () => setAskUninstall(false)
              },
              t("uninstall.cancel")
            ),
            h(
              Btn,
              {
                kind: "solid-danger",
                disabled: uninstallBusy,
                onClick: doUninstall
              },
              t("uninstall.confirm")
            )
          )
        )
      ) : null,
      s?.ok === true && !s.ai_base ? h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-danger, #c44)",
            fontSize: 12
          }
        },
        hostText(t, "warn.noRoot", hostSurface)
      ) : null,
      !limited && s && s.ai_base && s.override_status === "missing" ? h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-mute)",
            fontSize: 12
          }
        },
        t("warn.noInject")
      ) : null,
      askRestart ? h(RestartAsk, {
        t,
        theme: detectHostTheme(),
        onLater: () => {
          suppressRestartAsk.current = true;
          setAskRestart(false);
        },
        onRestart: () => {
          suppressRestartAsk.current = true;
          setAskRestart(false);
          restartDsh(
            setNotice,
            function() {
            },
            t,
            hostSurface,
            refreshStatus
          );
        }
      }) : null
    ),
    h(
      "div",
      { hidden: page !== "prompt" },
      h(
        "div",
        { className: "dshpp-sub" },
        h("h4", null, t("override.title")),
        h(
          "div",
          { className: "dshpp-row", style: { margin: 0 } },
          h(
            Btn,
            {
              kind: "primary",
              tiny: true,
              disabled: patchBusy || !overrideLoaded,
              onClick: saveOverride
            },
            t("btn.saveInject")
          ),
          h(
            Btn,
            {
              tiny: true,
              disabled: patchBusy || !overrideLoaded || !defaultOverride,
              onClick: restoreOverride
            },
            t("btn.restoreInject")
          )
        )
      ),
      h("textarea", {
        className: "dshpp-area",
        ref: promptAreaRef,
        "aria-label": t("panel.content"),
        disabled: !overrideLoaded,
        value: override,
        onChange: (e) => {
          overrideRef.current = e.target.value;
          setOverride(e.target.value);
        },
        spellCheck: false,
        placeholder: ""
      }),
      noticeNode(notice),
      promptBoxEmpty(override) ? h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-danger, #c44)",
            fontSize: 12
          }
        },
        t("need.prompt")
      ) : null
    ),
    h(
      "div",
      { hidden: page !== "more" },
      h(
        "div",
        { className: "dshpp-sub" },
        h("h4", null, t("own.title")),
        h(
          "div",
          { className: "dshpp-row", style: { margin: 0 } },
          h(
            Btn,
            {
              kind: "primary",
              tiny: true,
              disabled: !ownLoaded || ownBusy,
              onClick: saveOwnServers
            },
            t("own.save")
          )
        )
      ),
      h("textarea", {
        className: "dshpp-area",
        "aria-label": t("panel.servers"),
        disabled: !ownLoaded,
        value: ownServers,
        onChange: (e) => {
          ownRef.current = e.target.value;
          setOwnServers(e.target.value);
        },
        spellCheck: false,
        rows: 4,
        style: { minHeight: 96 }
      }),
      h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-mute)",
            fontSize: 12
          }
        },
        t("own.hint")
      ),
      noticeNode(notice)
    )
  );
}

// src/components/rules.js
var TARGETS = ["AGENTS.md", "CLAUDE.md"];
function ruleLabel(r) {
  if (!r) return "";
  if (r.name !== r.id) return r.name + " (" + r.id + ")";
  return r.id;
}
function RulesSection({ namespace } = {}) {
  const t = useT();
  const cwd = useCurrentCwd(namespace);
  const statusTicket = useRef(0);
  const tRef = useRef(t);
  tRef.current = t;
  const [st, setSt] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editTarget, setEditTarget] = useState("AGENTS.md");
  const [content, setContent] = useState("");
  const [newId, setNewId] = useState("");
  const [newName, setNewName] = useState("");
  const [newTarget, setNewTarget] = useState("AGENTS.md");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const loadStatus = useCallback(() => {
    const tr = tRef.current;
    const ticket = ++statusTicket.current;
    rulesApi("status", cwd ? { cwd } : void 0).then((d) => {
      if (ticket !== statusTicket.current) return;
      if (d?.ok && Array.isArray(d.rules)) {
        setSt(d);
        setNotice(
          (prior) => prior.source === "load" ? { kind: "idle", text: "" } : prior
        );
      } else {
        setSt({ ok: false, rules: [], active: null });
        setNotice({
          kind: "error",
          source: "load",
          text: tr("err.rules", { error: d && d.error || "bad response" })
        });
      }
    }).catch((e) => {
      if (ticket !== statusTicket.current) return;
      setSt({ ok: false, rules: [], active: null });
      setNotice({
        kind: "error",
        source: "load",
        text: tr("err.rules", { error: e.message })
      });
    });
  }, [cwd]);
  useEffect(() => {
    loadStatus();
    return () => {
      statusTicket.current += 1;
    };
  }, [loadStatus]);
  const doPost = useCallback(
    (action, payload, after) => {
      setBusy(true);
      setNotice({ kind: "idle", text: "" });
      rulesApi(action, payload).then((d) => {
        if (d && d.ok) {
          setNotice({ kind: "ok", text: t("ok.done") });
          if (action === "save" || action === "activate")
            warnNeedPrompt(d, t);
          loadStatus();
          if (after) after();
        } else {
          warnNeedPrompt(d, t);
          setNotice({
            kind: "error",
            text: t("err.action", { error: d && d.error || "" })
          });
        }
      }).catch(
        (e) => setNotice({
          kind: "error",
          text: t("err.action", { error: e.message })
        })
      ).finally(() => setBusy(false));
    },
    [loadStatus, t]
  );
  const openRule = useCallback(
    (id) => {
      setBusy(true);
      rulesApi("read", { id }).then((d) => {
        if (d.ok) {
          setEditId(id);
          setEditName(d.name || id);
          setEditTarget(d.target || "AGENTS.md");
          setContent(typeof d.content === "string" ? d.content : "");
        } else
          setNotice({
            kind: "error",
            text: t("err.read", { error: d.error || "" })
          });
      }).catch(
        (e) => setNotice({
          kind: "error",
          text: t("err.read", { error: e.message })
        })
      ).finally(() => setBusy(false));
    },
    [t]
  );
  const clearEditor = () => {
    setEditId(null);
    setEditName("");
    setEditTarget("AGENTS.md");
    setContent("");
  };
  let list;
  if (!st) {
    list = h("div", {
      className: "dshpp-skel",
      style: { height: 80, margin: 12 }
    });
  } else if (!st.ok) {
    list = h(Btn, { onClick: loadStatus }, t("page.readRules"));
  } else if (!st.rules || st.rules.length === 0) {
    list = h("p", { className: "dshpp-empty" }, t("rules.empty"));
  } else {
    list = st.rules.map((r) => {
      const isActive = r.id === st.active;
      const isEdit = r.id === editId;
      return h(
        "div",
        {
          key: r.id,
          className: "dshpp-ruleitem" + (isEdit ? " is-edit" : ""),
          role: "button",
          tabIndex: 0,
          onClick: () => openRule(r.id),
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openRule(r.id);
            }
          }
        },
        h(
          "div",
          { className: "dshpp-rule-main" },
          h(
            "span",
            { className: "dshpp-rule-name" },
            ruleLabel(r),
            isActive ? h("span", { className: "dshpp-pill is-ok" }, t("pill.current")) : null
          ),
          h(
            "span",
            { className: "dshpp-rule-meta" },
            r.target + " \xB7 " + formatSize(r.size)
          )
        ),
        h(
          "div",
          { className: "dshpp-rule-ops" },
          h(
            Btn,
            {
              tiny: true,
              kind: isActive ? void 0 : "primary",
              disabled: busy || isActive,
              onClick: (e) => {
                e.stopPropagation();
                if (!isActive && window.confirm(
                  t("rules.activate.confirm", { target: r.target })
                )) {
                  doPost("activate", { id: r.id });
                }
              }
            },
            isActive ? t("btn.inUse") : t("btn.use")
          ),
          h(
            Btn,
            {
              tiny: true,
              kind: "danger",
              disabled: busy,
              onClick: (e) => {
                e.stopPropagation();
                if (!window.confirm(t("confirm.delete", { id: r.id }))) return;
                if (editId === r.id) clearEditor();
                doPost("delete", { id: r.id });
              }
            },
            t("delete")
          )
        )
      );
    });
  }
  const policyValue = st && typeof st.workspace_policy === "string" ? st.workspace_policy : "fallback";
  const policyOptions = st && Array.isArray(st.workspace_policies) && st.workspace_policies.length ? st.workspace_policies : ["fallback", "strict", "always"];
  const cwdCandidates = st && Array.isArray(st.cwd_candidates) ? st.cwd_candidates : [];
  const cwdValue = st && typeof st.cwd === "string" ? st.cwd : "";
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("rules.title") },
    h(
      "div",
      { className: "dshpp-head" },
      h("h3", { className: "dshpp-title" }, t("rules.title")),
      h(
        "div",
        { className: "dshpp-row", style: { margin: 0 } },
        noticeNode(notice),
        h(
          Btn,
          {
            tiny: true,
            kind: "danger",
            disabled: busy,
            onClick: () => {
              if (!window.confirm(t("rules.reset.confirm"))) return;
              clearEditor();
              doPost("reset", {});
            }
          },
          t("rules.reset")
        )
      )
    ),
    h("p", { className: "dshpp-hint" }, t("page.rulesInfo")),
    h(
      "div",
      { className: "dshpp-block" },
      h(
        "div",
        { className: "dshpp-policy-row" },
        h("label", { htmlFor: "dshpp-policy-select" }, t("policy.title")),
        h(
          "select",
          {
            id: "dshpp-policy-select",
            className: "dshpp-field",
            value: policyValue,
            disabled: busy || !st,
            onChange: (e) => doPost("set-policy", { policy: e.target.value })
          },
          policyOptions.map(
            (p) => h("option", { key: p, value: p }, t("policy." + p))
          )
        )
      ),
      h("p", { className: "dshpp-block-hint" }, t("policy.hint"))
    ),
    h(
      "div",
      { className: "dshpp-block" },
      h(
        "div",
        { className: "dshpp-block-head" },
        h("h4", null, t("cwd.title")),
        h(
          Btn,
          {
            tiny: true,
            disabled: busy,
            onClick: () => {
              let cwd2 = cwdValue;
              if (!cwd2) {
                try {
                  cwd2 = clientCurrentCwd(namespace);
                } catch {
                }
              }
              doPost("scan-cwd", cwd2 ? { cwd: cwd2 } : {});
            }
          },
          t("cwd.rescan")
        )
      ),
      cwdValue ? h("p", { className: "dshpp-cwd-path" }, cwdValue) : null,
      !st || !cwdValue ? h("p", { className: "dshpp-empty" }, t("cwd.no.workspace")) : cwdCandidates.length === 0 ? h("p", { className: "dshpp-empty" }, t("cwd.empty")) : h(
        "div",
        { className: "dshpp-cwd-list" },
        cwdCandidates.map(
          (item) => h(
            "label",
            {
              key: item.path,
              className: "dshpp-cwd-item" + (item.selected ? " is-on" : "")
            },
            h("input", {
              type: "checkbox",
              checked: Boolean(item.selected),
              disabled: busy,
              onChange: (e) => doPost("toggle-cwd", {
                path: item.path,
                enabled: e.target.checked
              })
            }),
            h(
              "div",
              { className: "dshpp-cwd-main" },
              h(
                "div",
                { className: "dshpp-cwd-name" },
                h("span", null, item.name),
                h(
                  "span",
                  { className: "dshpp-cwd-badge" },
                  t("cwd.scope." + (item.scope || "cwd"))
                ),
                h(
                  "span",
                  { className: "dshpp-cwd-size" },
                  formatSize(item.size || 0)
                )
              ),
              h("div", { className: "dshpp-cwd-sub" }, item.path),
              item.preview ? h("div", { className: "dshpp-cwd-prev" }, item.preview) : null
            )
          )
        )
      ),
      h("p", { className: "dshpp-block-hint" }, t("cwd.hint"))
    ),
    h(
      "div",
      { className: "dshpp-block" },
      h(
        "div",
        { className: "dshpp-split" },
        h(
          "div",
          { className: "dshpp-rulelist" },
          h("div", { className: "dshpp-rulebody" }, list),
          h(
            "div",
            { className: "dshpp-create" },
            h(
              "div",
              { className: "dshpp-create-row" },
              h("input", {
                className: "dshpp-field",
                placeholder: t("ph.id"),
                value: newId,
                onChange: (e) => setNewId(e.target.value)
              }),
              h("input", {
                className: "dshpp-field",
                placeholder: t("ph.alias"),
                value: newName,
                onChange: (e) => setNewName(e.target.value)
              }),
              h(
                "select",
                {
                  className: "dshpp-field",
                  style: { minWidth: 120, flex: "0 0 auto" },
                  value: newTarget,
                  onChange: (e) => setNewTarget(e.target.value)
                },
                TARGETS.map((x) => h("option", { key: x, value: x }, x))
              ),
              h(
                Btn,
                {
                  kind: "primary",
                  tiny: true,
                  disabled: busy,
                  onClick: () => {
                    const id = newId.trim();
                    if (!id) {
                      setNotice({ kind: "error", text: t("need.id") });
                      return;
                    }
                    const name2 = newName.trim() || id;
                    const target = newTarget;
                    doPost("save", { id, content: "", name: name2, target }, () => {
                      setEditId(id);
                      setEditName(name2);
                      setEditTarget(target);
                      setContent("");
                    });
                    setNewId("");
                    setNewName("");
                    setNewTarget("AGENTS.md");
                  }
                },
                t("btn.create")
              )
            )
          )
        ),
        h(
          "div",
          { className: "dshpp-editor" },
          editId ? [
            h(
              "div",
              { key: "meta", className: "dshpp-row" },
              h("input", {
                className: "dshpp-field",
                placeholder: t("ph.alias.short"),
                value: editName,
                onChange: (e) => setEditName(e.target.value)
              }),
              h(
                "select",
                {
                  className: "dshpp-field",
                  style: { minWidth: 120 },
                  value: editTarget,
                  onChange: (e) => setEditTarget(e.target.value)
                },
                TARGETS.map((x) => h("option", { key: x, value: x }, x))
              )
            ),
            h("textarea", {
              key: "body",
              className: "dshpp-area",
              value: content,
              onChange: (e) => setContent(e.target.value),
              placeholder: ""
            }),
            h(
              "div",
              { key: "save", className: "dshpp-row" },
              h(
                Btn,
                {
                  kind: "primary",
                  disabled: busy,
                  onClick: () => {
                    if (st.active === editId && !window.confirm(
                      t("rules.activate.confirm", { target: editTarget })
                    ))
                      return;
                    doPost("save", {
                      id: editId,
                      content,
                      name: editName,
                      target: editTarget
                    });
                  }
                },
                t("btn.saveRule")
              ),
              noticeNode(notice)
            )
          ] : h("div", { className: "dshpp-editor-empty" }, t("rules.pick"))
        )
      )
    )
  );
}

// src/components/skills.js
function skillUiAllowed(d) {
  if (!d) return false;
  const ver = String(d.plugin_version || d.localVersion || "").replace(
    /^v/i,
    ""
  );
  if (/^1\.1\.11(?:-|$)/.test(ver)) return false;
  const parts = ver.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!parts) return false;
  if (+parts[1] !== 1) return +parts[1] > 1;
  if (+parts[2] !== 1) return +parts[2] > 1;
  return +parts[3] >= 12;
}
function SkillsSection() {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const [onBeta, setOnBeta] = useState(false);
  const [st, setSt] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editDesc, setEditDesc] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const zipRef = useRef(null);
  const folderRef = useRef(null);
  const loadStatus = useCallback(() => {
    const tr = tRef.current;
    const fail = (e) => {
      setSt({ ok: false, skills: [] });
      setNotice({
        kind: "error",
        source: "load",
        text: skillsRouteMissing(e) ? tr("err.skills.needRestart") : tr("err.skills", {
          error: e && e.message || e || "bad response"
        })
      });
    };
    const apply2 = (d) => {
      if (d?.ok && Array.isArray(d.skills)) {
        setSt(d);
        setNotice(
          (prior) => prior.source === "load" ? { kind: "idle", text: "" } : prior
        );
      } else fail({ message: d && d.error || "bad response" });
    };
    apiJson("/dsh-purge/status").then((d) => {
      if (!d?.ok || d.skills_error)
        return fail(
          Error(d?.skills_error || d?.error || t("page.skillError"))
        );
      const allowed = skillUiAllowed(d);
      setOnBeta(allowed);
      if (!allowed) {
        fail(Error(t("page.skillSupport")));
        return;
      }
      if (d.skills) {
        apply2(d);
        return;
      }
      skillsApi("status").then(apply2).catch(fail);
    }).catch(fail);
  }, []);
  useEffect(() => {
    loadStatus();
  }, [loadStatus]);
  const doPost = useCallback(
    (action, payload, after) => {
      setBusy(true);
      setNotice({ kind: "idle", text: "" });
      skillsApi(action, payload).then((d) => {
        if (d && d.ok) {
          setNotice({ kind: "ok", text: t("ok.done") });
          loadStatus();
          if (after) after(d);
        } else {
          setNotice({
            kind: "error",
            text: t("err.action", { error: d && d.error || "" })
          });
        }
      }).catch(
        (e) => setNotice({
          kind: "error",
          text: skillsRouteMissing(e) ? t("err.skills.needRestart") : t("err.action", { error: e.message })
        })
      ).finally(() => setBusy(false));
    },
    [loadStatus, t]
  );
  const openSkill = useCallback(
    (id) => {
      setBusy(true);
      skillsApi("read", { id }).then((d) => {
        if (d.ok) {
          setEditId(id);
          setEditDesc(d.description || "");
          setContent(typeof d.content === "string" ? d.content : "");
        } else
          setNotice({
            kind: "error",
            text: t("err.read", { error: d.error || "" })
          });
      }).catch(
        (e) => setNotice({
          kind: "error",
          text: t("err.read", { error: e.message })
        })
      ).finally(() => setBusy(false));
    },
    [t]
  );
  const clearEditor = () => {
    setEditId(null);
    setEditDesc("");
    setContent("");
  };
  const readAsBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const at = text.indexOf(",");
      resolve(at >= 0 ? text.slice(at + 1) : text);
    };
    reader.onerror = () => reject(new Error(t("need.import")));
    reader.readAsDataURL(file);
  });
  const importZip = (file) => {
    if (!file) {
      setNotice({ kind: "error", text: t("need.import") });
      return;
    }
    setBusy(true);
    setNotice({ kind: "ok", text: t("skills.importing") });
    readAsBase64(file).then((data) => skillsApi("import", { data, name: file.name })).then((d) => {
      if (!d || !d.ok) throw new Error(d && d.error || "");
      setNotice({
        kind: "ok",
        text: t("saved.import", { count: (d.imported || []).length || 1 })
      });
      loadStatus();
    }).catch(
      (e) => setNotice({
        kind: "error",
        text: skillsRouteMissing(e) ? t("err.skills.needRestart") : t("err.action", { error: e.message })
      })
    ).finally(() => setBusy(false));
  };
  const keepFolderFile = (file) => {
    const rel = String(file.webkitRelativePath || file.name || "").replace(
      /\\/g,
      "/"
    );
    if (!rel || rel.includes("..")) return false;
    if (/(^|\/)(node_modules|\.git|__MACOSX|\.system)(\/|$)/i.test(rel))
      return false;
    if (/(^|\/)\._/.test(rel) || /\/\.DS_Store$/i.test(rel)) return false;
    return true;
  };
  const importFolder = (list2) => {
    const files = Array.from(list2 || []).filter(keepFolderFile);
    if (!files.length) {
      setNotice({ kind: "error", text: t("err.import.folder") });
      return;
    }
    setBusy(true);
    setNotice({ kind: "ok", text: t("skills.importing") });
    Promise.all(
      files.map(
        (file) => readAsBase64(file).then((content2) => ({
          path: file.webkitRelativePath || file.name,
          content: content2,
          encoding: "base64"
        }))
      )
    ).then(
      (payload) => skillsApi("import", {
        files: payload,
        name: String(payload[0] && payload[0].path || "").split("/")[0]
      })
    ).then((d) => {
      if (!d || !d.ok) throw new Error(d && d.error || "");
      setNotice({
        kind: "ok",
        text: t("saved.import", { count: (d.imported || []).length || 1 })
      });
      loadStatus();
    }).catch(
      (e) => setNotice({
        kind: "error",
        text: skillsRouteMissing(e) ? t("err.skills.needRestart") : t("err.action", { error: e.message })
      })
    ).finally(() => setBusy(false));
  };
  if (!onBeta && st?.ok !== false)
    return h("p", { className: "dshpp-hint" }, t("page.skillLoading"));
  let list;
  if (!st) {
    list = h("div", {
      className: "dshpp-skel",
      style: { height: 80, margin: 12 }
    });
  } else if (!st.ok) {
    list = h(Btn, { onClick: loadStatus }, t("page.reloadSkills"));
  } else if (!st.skills || st.skills.length === 0) {
    list = h("p", { className: "dshpp-empty" }, t("skills.empty"));
  } else {
    list = st.skills.map((item) => {
      const isEdit = item.id === editId;
      return h(
        "div",
        {
          key: item.id,
          className: "dshpp-ruleitem" + (isEdit ? " is-edit" : ""),
          role: "button",
          tabIndex: 0,
          onClick: () => openSkill(item.id),
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openSkill(item.id);
            }
          }
        },
        h(
          "div",
          { className: "dshpp-rule-main" },
          h("span", { className: "dshpp-rule-name" }, item.id),
          h(
            "span",
            { className: "dshpp-rule-meta" },
            (item.valid ? item.description : t("skills.invalid")) + " \xB7 " + formatSize(item.size)
          ),
          item.valid ? h(
            "span",
            { className: "dshpp-rule-meta" },
            [
              item.userInvocable ? t("skills.call.slash", { cmd: "/" + item.id }) : t("skills.call.userOff"),
              item.modelInvocable ? t("skills.call.model") : t("skills.call.modelOff")
            ].join(" \xB7 ")
          ) : null
        ),
        h(
          "div",
          { className: "dshpp-rule-ops" },
          h(
            Btn,
            {
              tiny: true,
              kind: "danger",
              disabled: busy,
              onClick: (e) => {
                e.stopPropagation();
                if (!window.confirm(t("confirm.delete.skill", { id: item.id })))
                  return;
                if (editId === item.id) clearEditor();
                doPost("delete", { id: item.id });
              }
            },
            t("delete")
          )
        )
      );
    });
  }
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("skills.title") },
    h(
      "div",
      { className: "dshpp-head" },
      h("h3", { className: "dshpp-title" }, t("skills.title")),
      h(
        "div",
        { className: "dshpp-row", style: { margin: 0 } },
        noticeNode(notice)
      )
    ),
    h(
      "p",
      {
        className: "dshpp-hint",
        style: { margin: "0 0 10px", color: "var(--dshpp-mute)", fontSize: 12 }
      },
      t("page.skillSource") + (Number.isInteger(st?.dedicated_skill_count) ? t("page.skillFiles", { n: st.dedicated_skill_count }) : "") + t("page.separate"),
      st?.dedicated_skills_error && h(
        "span",
        { role: "alert" },
        t("page.countError") + st.dedicated_skills_error
      ),
      h("br"),
      hostText(t, "skills.hint", hostSurfaceOf())
    ),
    h(
      "div",
      { className: "dshpp-split" },
      h(
        "div",
        { className: "dshpp-rulelist" },
        h("div", { className: "dshpp-rulebody" }, list),
        h(
          "div",
          { className: "dshpp-create" },
          h(
            "div",
            { className: "dshpp-create-row" },
            h("input", {
              ref: zipRef,
              type: "file",
              accept: ".zip,.tgz,.tar.gz,.tar,.skill",
              style: { display: "none" },
              onChange: (e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = "";
                importZip(file);
              }
            }),
            h("input", {
              ref: (el) => {
                folderRef.current = el;
                if (!el) return;
                el.setAttribute("webkitdirectory", "");
                el.setAttribute("directory", "");
                el.multiple = true;
              },
              type: "file",
              multiple: true,
              style: { display: "none" },
              onChange: (e) => {
                const files = Array.from(e.target && e.target.files || []);
                e.target.value = "";
                importFolder(files);
              }
            }),
            h(
              Btn,
              {
                kind: "primary",
                tiny: true,
                disabled: busy,
                onClick: () => zipRef.current && zipRef.current.click()
              },
              t("btn.importZip")
            ),
            h(
              Btn,
              {
                tiny: true,
                disabled: busy,
                onClick: () => folderRef.current && folderRef.current.click()
              },
              t("btn.importFolder")
            )
          )
        )
      ),
      h(
        "div",
        { className: "dshpp-editor" },
        editId ? [
          h(
            "div",
            { key: "meta", className: "dshpp-row" },
            h("input", {
              className: "dshpp-field",
              placeholder: t("ph.skill.desc"),
              value: editDesc,
              onChange: (e) => setEditDesc(e.target.value)
            })
          ),
          h("textarea", {
            key: "body",
            className: "dshpp-area",
            value: content,
            onChange: (e) => setContent(e.target.value),
            spellCheck: false,
            placeholder: ""
          }),
          h(
            "div",
            { key: "save", className: "dshpp-row" },
            h(
              Btn,
              {
                kind: "primary",
                disabled: busy,
                onClick: () => doPost("save", {
                  id: editId,
                  content,
                  description: editDesc
                })
              },
              t("btn.saveSkill")
            ),
            noticeNode(notice)
          )
        ] : h("div", { className: "dshpp-editor-empty" }, t("skills.pick"))
      )
    )
  );
}

// src/components/maintenance.js
function useText() {
  const t = useT();
  return (key, fallback) => {
    const hit = t(key);
    return hit && hit !== key ? hit : fallback;
  };
}
function StatusExtras({ status = null, onStatus = () => {
} }) {
  const [check, setCheck] = useState(null);
  const checkRequest = useRef(0);
  const readCheck = async () => {
    const id = ++checkRequest.current;
    try {
      const result = await apiJson("/dsh-purge/selfcheck");
      if (!Array.isArray(result?.layers) || !result.layers.length || result.layers.some(
        (layer) => typeof layer?.title !== "string" || typeof layer.ok !== "boolean" || layer.pending != null && !Array.isArray(layer.pending)
      ))
        throw Error(result?.error || translate("overview.checkFailed"));
      if (id === checkRequest.current) setCheck(result);
    } catch (error) {
      if (id === checkRequest.current) setCheck({ readError: error.message });
    }
  };
  const [boost, setBoost] = useState(null);
  const [rescue, setRescue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const patchStates = JSON.stringify(status?.patch_status);
  useEffect(() => {
    readCheck();
    return () => {
      checkRequest.current++;
    };
  }, [patchStates]);
  useEffect(() => {
    apiJson("/dsh-purge/boost").then((r) => {
      setBoost(!!r.enabled);
      setRescue(r.refusalRetryEffort === "off");
    }).catch((e) => {
      setBoost(null);
      setNotice(e.message);
    });
  }, []);
  async function toggle() {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: !boost })
      });
      setBoost(!!r.enabled);
      setNotice(
        r.enabled ? translate("maint.enabledRestart") : translate("maint.disabledRestart")
      );
    } catch (e) {
      setNotice(e.message);
    }
  }
  async function rerun() {
    setBusy(true);
    try {
      await readCheck();
      onStatus();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function switchRescue() {
    try {
      const r = await apiJson("/dsh-purge/boost", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rescue: !rescue })
      });
      setRescue(r.refusalRetryEffort === "off");
      setNotice(
        r.refusalRetryEffort === "off" ? translate("maint.rescueOn") : translate("maint.rescueOff")
      );
    } catch (e) {
      setNotice(e.message);
    }
  }
  const layers = check && Array.isArray(check.layers) ? check.layers : [];
  const permissionDiff = (layer) => layer.kind === "config" && layer.state === "broken" && layer.detail?.scope === "profile-default" && !layer.detail.error;
  const permission = layers.find(permissionDiff);
  const failed = layers.filter(
    (l) => !permissionDiff(l) && (l.state === "broken" || !l.state && !l.ok)
  );
  const warning = (layer) => permissionDiff(layer) || ["pending", "inferred", "unknown"].includes(layer.state);
  const pendingLayers = layers.filter((l) => l.state === "pending");
  const uncertain = layers.filter(
    (l) => ["inferred", "unknown"].includes(l.state)
  );
  const pendingPatches = pendingLayers.reduce(
    (n, l) => n + (l.pending?.length || 0),
    0
  );
  const total = layers.filter((layer) => layer.applicable !== false).length;
  const unconfirmed = check && (check.ok === false || !total || check.state && check.state !== "ok");
  function verdict() {
    if (!check) return translate("maint.checking");
    if (check.readError) return translate("overview.checkFailed");
    if (failed.length) return translate("maint.failedLayers", { n: failed.length });
    if (permission) return translate("maint.permissionDifference");
    if (pendingPatches) return translate("maint.pendingCount", { n: pendingPatches });
    if (pendingLayers.length)
      return translate("maint.pendingLayers", { n: pendingLayers.length });
    if (uncertain.length) return translate("maint.uncertain", { n: uncertain.length });
    if (unconfirmed) return translate("maint.unverified");
    return translate("maint.all", { n: total });
  }
  const checkSummary = verdict();
  const evidence = status?.runtime_evidence;
  const evidenceRows = evidence ? [
    [
      translate("maint.loaded"),
      `${evidence.loaded?.version || translate("maint.unknown")} \xB7 PID ${evidence.loaded?.pid || "?"}`
    ],
    [
      translate("maint.record"),
      evidence.applied ? `${evidence.applied.version || translate("maint.unknown")} \xB7 ${evidence.applied.phase === "boot-verified" ? translate("maint.verified") : evidence.applied.phase === "pending-reload" ? translate("maint.awaitRestart") : evidence.applied.phase === "stamp-renewed" ? translate("maint.stampRenewed") : translate("maint.legacy")}` : translate("maint.none")
    ],
    [
      translate("maint.evidence"),
      evidence.host_patches?.state === "loaded_observed" ? translate("maint.checked") : evidence.host_patches?.state === "pending_reload" ? translate("maint.written") : evidence.host_patches?.state === "stale_record" ? translate("maint.previous") : evidence.host_patches?.state === "version_mismatch" ? translate("maint.different") : evidence.host_patches?.state === "stamp_renewed" ? translate("maint.stampRenewedNote") : evidence.host_patches?.state === "unconfirmed_after_reload" ? translate("maint.pending") : evidence.host_patches?.state === "legacy_unverified" ? translate("maint.previousWrite") : translate("maint.notApplied")
    ],
    [
      translate("maint.probeResult"),
      evidence.probe?.state === "echoed" ? translate("maint.echoed", { time: evidence.probe.echoed_at }) : evidence.probe?.state === "waiting" ? translate("maint.pendingProbe") : translate("maint.noProbe")
    ]
  ] : [];
  return h(
    "details",
    {
      className: "dshpp-fold dshpp-tools",
      open: !!(check?.readError || failed.length),
      "aria-label": translate("maint.layerStatus")
    },
    h(
      "summary",
      null,
      translate("overview.diagnostics"),
      h("b", null, translate("maint.checkTitle"), " \xB7 ", checkSummary)
    ),
    check?.readError && h("p", { role: "alert" }, check.readError),
    permission && h("p", { className: "dshpp-hint" }, translate("maint.permissionHint")),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        h("i", {
          className: "dshpp-dot " + (check ? check.readError || failed.length ? "is-bad" : pendingLayers.length || uncertain.length || permission || unconfirmed ? "is-warn" : "is-ok" : "")
        }),
        translate("maint.checkTitle"),
        h("b", null, checkSummary)
      ),
      h(
        "details",
        { className: "dshpp-fold-inline" },
        h("summary", null, translate("maint.details")),
        h(
          "div",
          { className: "dshpp-checks" },
          check && Array.isArray(check.layers) ? check.layers.map(
            (layer) => h(
              "div",
              {
                key: layer.title,
                className: "dshpp-check" + (warning(layer) ? " is-warn" : layer.ok ? "" : " is-bad")
              },
              h("i", {
                className: "dshpp-dot " + (warning(layer) ? "is-warn" : layer.ok ? "is-ok" : "is-bad")
              }),
              h("span", { className: "dshpp-check-name" }, layer.title),
              h(
                "span",
                { className: "dshpp-check-val" },
                layer.applicable === false ? translate("maint.na") : permissionDiff(layer) ? translate("maint.permissionDifference") : layer.state === "pending" ? layer.pending?.length ? translate("maint.pendingIds", {
                  ids: layer.pending.join("/#")
                }) : translate("health.pending") : layer.state === "inferred" ? translate("maint.inferred") : layer.state === "unknown" ? translate("maint.unverified") : `${layer.applied}/${layer.required ?? layer.total}`
              ),
              layer.note ? h(HelpTip, { title: layer.title }, layer.note) : null
            )
          ) : h(
            "div",
            { className: "dshpp-muted" },
            translate(check?.readError ? "overview.checkFailed" : "maint.checking")
          )
        )
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "\u2026" : translate("maint.recheck")
      ),
      h(
        Btn,
        {
          tiny: true,
          title: translate("maint.probeHelp"),
          onClick: async () => {
            if (busy) return;
            setBusy(true);
            try {
              const r = await apiJson("/dsh-purge/probe", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: "{}"
              });
              setNotice(r.message || "");
              onStatus();
            } catch (e) {
              setNotice(e.message);
            } finally {
              setBusy(false);
            }
          }
        },
        translate("maint.probe")
      )
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        translate("maint.reinforce"),
        h(HelpTip, { title: translate("maint.reinforce") }, translate("maint.reinforceHint")),
        h(
          "b",
          null,
          boost === null ? "\u2026" : boost ? translate("maint.enabled") : translate("maint.disabled")
        )
      ),
      h(
        Btn,
        { tiny: true, disabled: boost === null, onClick: toggle },
        boost ? translate("maint.off") : translate("maint.on")
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null
    ),
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        translate("maint.plainLegacy"),
        h(HelpTip, { title: translate("maint.plainLegacy") }, translate("maint.plainHint")),
        h(
          "b",
          null,
          rescue === null ? "\u2026" : rescue ? translate("maint.enabled") : translate("maint.disabled")
        )
      ),
      h(
        Btn,
        {
          tiny: true,
          disabled: rescue === null,
          onClick: () => switchRescue()
        },
        rescue ? translate("maint.off") : translate("maint.on")
      )
    ),
    evidence ? h(
      "div",
      { className: "dshpp-checks", "aria-label": translate("maint.runtime") },
      evidenceRows.map(
        ([label, value]) => h(
          "div",
          { className: "dshpp-check", key: label },
          h("span", { className: "dshpp-check-name" }, label),
          h("span", { className: "dshpp-check-val" }, value)
        )
      ),
      h(
        "div",
        { className: "dshpp-muted" },
        evidence.host_patches?.note || "",
        " ",
        evidence.probe?.note || ""
      )
    ) : null
  );
}
function assertMaintenanceResult(result) {
  if (!result || typeof result !== "object")
    throw new Error(translate("maint.invalid"));
  if (result.ok === false) {
    const errors = Array.isArray(result.errors) ? result.errors.filter(Boolean).join(translate("maint.partialList")) : "";
    const partial = result.applied ? translate("maint.partial") : "";
    throw new Error((result.error || errors || translate("maint.error")) + partial);
  }
}
function maintenanceNotice(op, result) {
  if (op === "backup") {
    if (!result.id) throw new Error(translate("maint.missingId"));
    return translate("maint.created", { id: result.id });
  }
  if (op === "rollback")
    return (result.note || translate("maint.rolledBack")) + translate("maint.mustRestart");
  if (op === "update") {
    if (result.applied === false || result.skipped)
      return result.note || translate("maint.noUpdate");
    if (result.applied || result.needRestart || result.restart_required) {
      const version = result.release?.version || result.localVersion || result.remoteVersion;
      const warnings = result.cleanup_warnings || [];
      const cleanup = warnings.length ? translate("maint.cleanup", {
        details: warnings.map((w) => `${w.stage}:${w.code}`).join(translate("maint.cleanupSeparator"))
      }) : "";
      return cleanup + (version ? translate("maint.installedVersion", { version }) : translate("maint.installed")) + translate("maint.mustRestart");
    }
    return result.note || translate("maint.checkStatus");
  }
  return result.note || translate("maint.done");
}
function UpdatePreferences({
  value,
  status = {},
  onSaved,
  onOpenChannel
}) {
  const tr = useText();
  const [saving, setSaving] = useState(false), [error, setError] = useState("");
  const locked = useRef(false);
  if (!value) return null;
  async function save(patch) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "preferences", value: patch })
      });
      assertMaintenanceResult(result);
      onSaved(result.update_preferences);
    } catch (e) {
      setError(e.message);
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }
  return h(
    "section",
    { "aria-label": translate("maint.preferences"), className: "dshpp-card" },
    h(
      "div",
      { className: "dshpp-row" },
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: value.autoCheck,
          disabled: saving,
          onChange: (e) => save({ autoCheck: e.target.checked }),
          "aria-label": translate("maint.auto")
        }),
        translate("maint.auto")
      ),
      h(HelpTip, {
        title: translate("maint.auto"),
        children: translate("maint.autoHint")
      }),
      h(
        "select",
        {
          "aria-label": translate("maint.interval"),
          value: value.intervalHours,
          disabled: saving || !value.autoCheck,
          onChange: (e) => save({ intervalHours: Number(e.target.value) })
        },
        [.../* @__PURE__ */ new Set([1, 6, 12, 24, value.intervalHours])].sort((a, b) => a - b).map(
          (v) => h("option", { key: v, value: v }, translate("maint.every", { n: v }))
        )
      ),
      // 「更新通道」与上面两个控件同行并排，尺寸与 select 一致：
      // 它配置的正是这条更新检查走的代理/密钥，不该漂到标题最右端。
      onOpenChannel ? h(
        Btn,
        {
          tiny: true,
          className: "dshpp-updch-open",
          disabled: saving,
          onClick: () => onOpenChannel(),
          title: tr("updch.title", "\u66F4\u65B0\u901A\u9053\uFF1A\u4EE3\u7406\u4E0E GitHub \u5BC6\u94A5")
        },
        tr("updch.open", "\u66F4\u65B0\u901A\u9053")
      ) : null
    ),
    h(
      "div",
      { className: "dshpp-row" },
      h(
        "label",
        null,
        h("input", {
          type: "checkbox",
          checked: value.autoInstall,
          disabled: saving,
          onChange: (e) => save({ autoInstall: e.target.checked }),
          "aria-label": translate("maint.install")
        }),
        translate("maint.install")
      ),
      h(HelpTip, {
        title: translate("maint.install"),
        children: translate("maint.installHint")
      })
    ),
    h(
      "p",
      { className: "dshpp-hint" },
      status.reconciliationError ? translate("maint.paused") : status.restartRequired ? translate("maint.pendingVersion", {
        disk: status.pendingVersion,
        running: status.runningVersion || translate("maint.unknown")
      }) : !value.autoCheck ? translate("maint.pausedCheck") : status.checkedAt ? translate("maint.lastCheck", {
        time: new Date(status.checkedAt).toLocaleString()
      }) + (status.hasUpdate ? translate("maint.available", { version: status.availableVersion }) : "") : translate("maint.start")
    ),
    [
      ...new Set(
        [
          status.reconciliationError,
          status.error,
          status.installError,
          error
        ].filter(Boolean)
      )
    ].map((message) => h("p", { key: message, role: "alert" }, message))
  );
}
function UpdateChannelDialog({ value, onClose, onSaved }) {
  const tr = useText();
  const [proxy, setProxy] = useState(value?.proxyUrl || "");
  const [mirror, setMirror] = useState(value?.mirrorUrl || "");
  const [token, setToken] = useState("");
  const [clearToken, setClearToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const proxyRef = useRef(null);
  const hasToken = !!value?.hasGithubToken;
  useEffect(() => {
    try {
      proxyRef.current?.focus?.();
    } catch {
    }
  }, []);
  useEffect(() => {
    if (typeof document === "undefined" || !document.addEventListener)
      return void 0;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  async function save() {
    if (saving) return;
    const next = {};
    if (mirror.trim() !== (value?.mirrorUrl || ""))
      next.mirrorUrl = mirror.trim();
    if (proxy.trim() !== (value?.proxyUrl || "")) next.proxyUrl = proxy.trim();
    if (clearToken) next.clearGithubToken = true;
    else if (token.trim()) next.githubToken = token.trim();
    setSaving(true);
    setError("");
    try {
      const result = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "preferences", value: next })
      });
      assertMaintenanceResult(result);
      onSaved(result.update_preferences);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  return h(
    "div",
    {
      className: "dshpp-updch-mask",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": tr("updch.title", "\u66F4\u65B0\u901A\u9053\uFF1A\u4EE3\u7406\u4E0E GitHub \u5BC6\u94A5"),
      onClick: (e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }
    },
    h(
      "div",
      { className: "dshpp-updch-card" },
      h(
        "h4",
        { className: "dshpp-updch-title" },
        tr("updch.title", "\u66F4\u65B0\u901A\u9053\uFF1A\u4EE3\u7406\u4E0E GitHub \u5BC6\u94A5")
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        tr(
          "updch.scope",
          "\u8FD9\u91CC\u7684\u4EE3\u7406\u4E0E\u5BC6\u94A5\u53EA\u4F5C\u7528\u4E8E\u672C\u63D2\u4EF6\u7684\u66F4\u65B0\u68C0\u67E5\u4E0E\u4E0B\u8F7D\u901A\u9053\uFF0C\u4E0D\u5F71\u54CD\u5176\u5B83\u6A21\u578B\u5382\u5546\u7684\u8BF7\u6C42\uFF0C\u4E5F\u4E0D\u5199\u5165\u5BBF\u4E3B\u8FDB\u7A0B\u73AF\u5883\u3002\u7559\u7A7A\u7EE7\u627F\u5DF2\u6709\u66F4\u65B0\u4EE3\u7406\u73AF\u5883\u3002"
        )
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, translate("maint.mirror")),
        h("input", {
          type: "text",
          value: mirror,
          placeholder: translate("maint.mirrorPlaceholder"),
          onChange: (e) => setMirror(e.target.value),
          disabled: saving
        }),
        h("small", null, translate("maint.mirrorHelp"))
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.proxy", "\u4EE3\u7406\u5730\u5740")),
        h("input", {
          ref: proxyRef,
          type: "text",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.proxy", "\u4EE3\u7406\u5730\u5740"),
          value: proxy,
          disabled: saving,
          placeholder: tr("updch.proxy.ph", "socks5://127.0.0.1:60808"),
          spellCheck: false,
          autoComplete: "off",
          onChange: (e) => setProxy(e.target.value)
        })
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        tr(
          "updch.proxy.hint",
          "\u652F\u6301 http:// / https:// / socks5:// \u524D\u7F00\uFF0C\u4F8B\u5982 http://127.0.0.1:7890\u3002\u7559\u7A7A\u7EE7\u627F\u5DF2\u6709\u66F4\u65B0\u4EE3\u7406\u73AF\u5883\u3002"
        )
      ),
      h(
        "label",
        { className: "dshpp-updch-label" },
        h("span", null, tr("updch.token", "GitHub \u5BC6\u94A5")),
        h("input", {
          type: "password",
          className: "dshpp-field dshpp-updch-field",
          "aria-label": tr("updch.token", "GitHub \u5BC6\u94A5"),
          value: token,
          disabled: saving || clearToken,
          placeholder: tr(
            "updch.token.ph",
            "\u53EF\u9009\uFF1A\u63D0\u9AD8 GitHub API \u989D\u5EA6\uFF0C\u7559\u7A7A\u5219\u4E0D\u4FEE\u6539"
          ),
          spellCheck: false,
          autoComplete: "off",
          onChange: (e) => setToken(e.target.value)
        })
      ),
      h(
        "p",
        { className: "dshpp-hint" },
        hasToken ? tr(
          "updch.token.set",
          "\u672C\u673A\u5DF2\u914D\u7F6E\u5BC6\u94A5\u3002\u8F93\u5165\u6846\u59CB\u7EC8\u4E3A\u7A7A\uFF0C\u7559\u7A7A\u4FDD\u5B58\u8868\u793A\u4FDD\u6301\u4E0D\u53D8\u3002"
        ) : tr("updch.token.unset", "\u672C\u673A\u5C1A\u672A\u914D\u7F6E\u5BC6\u94A5\u3002\u7559\u7A7A\u8868\u793A\u4E0D\u914D\u7F6E\u3002")
      ),
      hasToken ? h(
        "label",
        { className: "dshpp-updch-check" },
        h("input", {
          type: "checkbox",
          checked: clearToken,
          disabled: saving,
          "aria-label": tr("updch.token.clear", "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5"),
          onChange: (e) => setClearToken(!!e.target.checked)
        }),
        h("span", null, tr("updch.token.clear", "\u6E05\u9664\u5DF2\u4FDD\u5B58\u7684\u5BC6\u94A5"))
      ) : null,
      error ? h("p", { role: "alert" }, error) : null,
      h(
        "div",
        { className: "dshpp-updch-ops" },
        h(
          Btn,
          { disabled: saving, onClick: onClose },
          tr("updch.cancel", "\u53D6\u6D88")
        ),
        h(
          Btn,
          { kind: "primary", disabled: saving, onClick: save },
          saving ? tr("updch.saving", "\u4FDD\u5B58\u4E2D\u2026") : tr("updch.save", "\u4FDD\u5B58")
        )
      )
    )
  );
}
var preferenceListeners = /* @__PURE__ */ new Set();
function CommunityMaintenance({
  namespace,
  surface,
  onRefresh,
  onCheck
} = {}) {
  const publishPreferences = (next) => {
    for (const receive of preferenceListeners) receive(next, namespace);
  };
  const [value, setValue] = useState(null), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false), [selected, setSelected] = useState(""), [releases, setReleases] = useState(null), [release, setRelease] = useState("");
  const [listState, setListState] = useState("loading"), [listError, setListError] = useState("");
  const [channelOpen, setChannelOpen] = useState(false);
  const tr = useText();
  const mounted = useRef(false), generation = useRef(0), running = useRef(false);
  const latestSave = useRef(null);
  const load = useCallback(async () => {
    const previousSave = latestSave.current;
    const request = ++generation.current;
    setListState("loading");
    setListError("");
    try {
      const result = await apiJson("/dsh-purge/community");
      assertMaintenanceResult(result);
      if (!Array.isArray(result.backups)) throw new Error(translate("maint.badList"));
      if (!mounted.current || request !== generation.current) return;
      setValue(
        previousSave === latestSave.current ? result : { ...result, update_preferences: latestSave.current }
      );
      setSelected(
        (current) => result.backups.some((b) => b.id === current) ? current : ""
      );
      setListState("ready");
    } catch (e) {
      if (!mounted.current || request !== generation.current) return;
      setListError(e.message);
      setListState("error");
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const receive = (next, owner) => {
      if (owner !== namespace) return;
      latestSave.current = next;
      setValue(
        (current) => current && { ...current, update_preferences: next }
      );
    };
    preferenceListeners.add(receive);
    load();
    return () => {
      preferenceListeners.delete(receive);
      mounted.current = false;
      generation.current++;
    };
  }, [load, namespace]);
  async function run(op) {
    if (running.current) return;
    if (op === "rollback" || op === "update") {
      const key = op === "rollback" ? "maint.confirmRollback" : "maint.confirmInstall";
      const message = hostText(translate, key, surface);
      const recovery = surface === "web" ? "\n\n" + translate("maint.webRestart") : "";
      if (!window.confirm(message + recovery)) return;
    }
    running.current = true;
    setBusy(true);
    setNotice(translate("maint.busy"));
    try {
      const r = await apiJson("/dsh-purge/community", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op, id: selected, ref: release })
      });
      assertMaintenanceResult(r);
      if (!mounted.current) return;
      if (op === "check" || op === "versions") {
        if (!Array.isArray(r.versions)) throw new Error(translate("maint.badRelease"));
        const choices = r.versions.filter((v) => v.asset);
        setReleases(choices);
        setRelease(choices[0]?.ref || "");
        if (op === "versions") {
          setNotice(
            r.degraded || (choices.length ? "" : translate("maint.badRelease"))
          );
          return;
        }
        onCheck?.(
          r.error || r.degraded || r.stale || typeof r.hasUpdate !== "boolean" ? null : r
        );
        setNotice(
          r.degraded ? `${r.degraded}${translate("maint.partialList")}${r.stale ? translate("maint.stale") : translate("maint.fallback")}` : r.error ? translate("maint.checkFailed", { error: r.error }) : r.hasUpdate ? translate("maint.found", { version: r.remoteVersion }) : translate("maint.latest")
        );
      } else {
        setNotice(maintenanceNotice(op, r));
      }
    } catch (e) {
      if (mounted.current) {
        if (op === "check" || op === "versions") {
          setReleases(null);
          setRelease("");
          if (op === "check") onCheck?.(null);
        }
        setNotice(e.message === "timeout" ? translate("maint.timeout") : e.message);
      }
    } finally {
      if (op !== "check" && op !== "versions" && mounted.current) await load();
      if (mounted.current && ["update", "rollback"].includes(op)) onRefresh?.();
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return h(
    "details",
    {
      className: "dshpp-fold dshpp-tools",
      "aria-label": translate("maint.title"),
      open: !!(listState === "error" || value?.update_status?.installError || value?.update_status?.error || value?.update_status?.reconciliationError)
    },
    h(
      "summary",
      null,
      translate("overview.maintenance"),
      listState === "ready" && h("b", null, translate("overview.backupCount", { n: value.backups.length }))
    ),
    // 通道现状摘要：代理是否直连、密钥是否已配置（密钥明文永不回显）。
    // 入口按钮不在这里，它跟「自动检查更新」放在同一行。
    value ? h(
      "p",
      { className: "dshpp-hint" },
      (value.update_preferences?.proxyUrl ? tr("updch.state.proxy", "\u66F4\u65B0\u901A\u9053\u4EE3\u7406\uFF1A") + value.update_preferences.proxyUrl : tr("updch.state.direct", "\u66F4\u65B0\u901A\u9053\uFF1A\u7EE7\u627F\u73AF\u5883\u6216\u7CFB\u7EDF\u4EE3\u7406")) + " \xB7 " + (value.update_preferences?.hasGithubToken ? tr("updch.state.token.on", "GitHub \u5BC6\u94A5\u5DF2\u914D\u7F6E") : tr("updch.state.token.off", "\u672A\u914D\u7F6E GitHub \u5BC6\u94A5"))
    ) : null,
    h(UpdatePreferences, {
      value: value?.update_preferences,
      status: value?.update_status,
      onSaved: publishPreferences,
      onOpenChannel: () => setChannelOpen(true)
    }),
    h(
      "div",
      { className: "dshpp-row" },
      h(Btn, { disabled: busy, onClick: () => run("check") }, translate("maint.check")),
      h(
        Btn,
        { disabled: busy, onClick: () => run("versions") },
        translate("maint.versions")
      ),
      h(
        Btn,
        {
          disabled: busy,
          onClick: async () => {
            try {
              const r = await apiJson("/dsh-purge/audit?limit=10");
              const lines = (r.entries || []).map(
                (x) => `${new Date(x.at).toLocaleString()}  ${x.event}  ${JSON.stringify(
                  Object.fromEntries(
                    Object.entries(x).filter(
                      ([k]) => !["at", "event", "pid"].includes(k)
                    )
                  )
                )}`
              );
              setNotice(lines.length ? lines.join("\n") : translate("maint.noHistory"));
            } catch (e) {
              setNotice(e.message);
            }
          }
        },
        translate("maint.history")
      ),
      h(
        "a",
        {
          href: "https://github.com/kingcharleslzy-ai/dsh-purge/releases",
          target: "_blank",
          rel: "noreferrer"
        },
        translate("maint.releases")
      )
    ),
    releases?.length ? h(
      "div",
      { className: "dshpp-row" },
      h(
        "select",
        {
          "aria-label": translate("maint.chooseRelease"),
          value: release,
          onChange: (e) => setRelease(e.target.value),
          disabled: busy
        },
        releases.map(
          (r) => h("option", { key: r.ref, value: r.ref }, r.label)
        )
      ),
      h(
        Btn,
        { disabled: busy || !release, onClick: () => run("update") },
        translate("maint.installSelected")
      )
    ) : null,
    h("h3", { style: { marginTop: 20 } }, translate("maint.backups")),
    h(
      Btn,
      { disabled: busy || listState === "loading", onClick: load },
      translate("maint.refresh")
    ),
    listState === "loading" ? h("p", { role: "status" }, translate("maint.loading")) : null,
    listState === "error" ? h("p", { role: "alert" }, translate("maint.listFailed", { error: listError })) : null,
    listState === "ready" && !value.backups.length ? h("p", { role: "status" }, translate("maint.empty")) : null,
    h(
      "div",
      { className: "dshpp-row" },
      h(
        Btn,
        { disabled: busy, onClick: () => run("backup") },
        translate("maint.backup")
      ),
      h(
        "select",
        {
          "aria-label": translate("maint.choose"),
          value: selected,
          onChange: (e) => setSelected(e.target.value),
          disabled: busy || listState !== "ready"
        },
        h("option", { value: "" }, translate("maint.select")),
        ...(value?.backups || []).map(
          (b) => h(
            "option",
            { key: b.id, value: b.id },
            `${new Date(b.created_at).toLocaleString()} \xB7 ${b.plugins.map((p) => p.version).join(" / ")}`
          )
        )
      ),
      h(
        Btn,
        {
          disabled: busy || !selected || listState !== "ready",
          onClick: () => run("rollback")
        },
        translate("maint.rollback")
      )
    ),
    h("p", { className: "dshpp-hint" }, translate("maint.backupHelp")),
    notice ? h("p", { role: "status" }, notice) : null,
    // 对话框挂在面板内部，靠固定定位脱离容器，不依赖 portal。
    channelOpen && value ? h(UpdateChannelDialog, {
      value: value.update_preferences,
      onClose: () => setChannelOpen(false),
      onSaved: (next) => {
        publishPreferences(next);
        setNotice(
          tr("updch.saved", "\u66F4\u65B0\u901A\u9053\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u4E00\u6B21\u68C0\u67E5\u66F4\u65B0\u5373\u751F\u6548\u3002")
        );
      }
    }) : null
  );
}

// src/components/page.js
var tabsFor = (t) => [
  ["status", t("page.tab.status"), t("page.description.status")],
  ["presets", t("page.tab.presets"), t("page.description.presets")],
  ["prompt", t("page.tab.prompt"), t("page.description.prompt")],
  ["rules", t("page.tab.rules"), t("page.description.rules")],
  ["skills", t("page.tab.skills"), t("page.description.skills")],
  ["drill", t("page.tab.drill"), t("page.description.drill")],
  ["more", t("page.tab.more"), t("page.description.more")]
];
function PurgeGlyph({ size = 18 } = {}) {
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      "aria-hidden": true
    },
    h("path", { d: "M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6l7-3z" }),
    h("path", { d: "M9.5 12.2l1.8 1.8 3.4-3.6" })
  );
}
function StatusStrip({ info }) {
  const t = useT();
  const evidence = patchEvidence(info);
  const counts = evidence.kind === "detail" ? patchGroupCounts(evidence.rows) : null;
  const compat = info?.compatibility || {};
  const level = compat.level || "";
  const ok = level === "qualified";
  return h(
    "div",
    { className: "dshpp-strip" },
    h(
      "span",
      { className: "dshpp-strip-item" },
      h("i", {
        className: "dshpp-dot " + (ok ? "is-ok" : level ? "is-warn" : "")
      }),
      "DSH ",
      h("b", null, compat.host_version || "\u2026"),
      compat.cli_version && compat.cli_version !== "unknown" && compat.cli_version !== compat.host_version ? h("small", null, " \xB7 CLI ", compat.cli_version) : null
    ),
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.compatibility"),
      h(
        "b",
        null,
        level ? compatibilityLevelText(t, level) : info?.ok === false ? t("page.readError") : t("page.checking")
      ),
      h(
        HelpTip,
        { title: t("page.compatHelp") },
        diagnosticText(compat.message) || t("page.compatHint")
      )
    ),
    !info?.runtime_only && !info?.paused && !info?.resume_restart_required && h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.written"),
      h(
        "b",
        null,
        counts ? `${counts.applied}/${counts.denom}` : t("evidence." + evidence.kind),
        counts?.na > 0 ? t("page.notApplicable", { n: counts.na }) : ""
      ),
      h(HelpTip, { title: t("page.hostPatches") }, t("page.writtenHint"))
    ),
    info?.versions ? h(VersionSummary, { info }) : info?.plugin_version && h(
      "span",
      { className: "dshpp-strip-item" },
      t("overview.loaded"),
      h("b", null, info.plugin_version)
    )
  );
}
function LiangshenNotice({ info }) {
  const t = useT();
  const result = info?.liangshen_prompt;
  if (!result?.files?.length) return null;
  const labels = {
    already: t("page.filterApplied"),
    pending: t("page.filterPending"),
    pattern_miss: t("page.filterMiss"),
    error: t("page.filterError")
  };
  return h(
    "details",
    {
      className: result.status === "already" ? "dshpp-layout-details" : "dshpp-warn",
      open: result.ok === false
    },
    h(
      "summary",
      null,
      t("page.filter"),
      labels[result.status] || result.status
    ),
    result.files.map(
      (row) => h(
        "p",
        { className: "dshpp-note", key: row.file },
        [labels[row.status] || row.status, row.file, row.error].filter(Boolean).join(" \xB7 ")
      )
    )
  );
}
function LayoutNotice({ info }) {
  const t = useT();
  if (!info || !info.asar_still_sealed && !info.host_layout && !info.asar_handoff)
    return null;
  if (info.host_layout?.family === "tauri") {
    return h(
      "p",
      { className: "dshpp-note", role: "status" },
      diagnosticText(info.host_layout.note)
    );
  }
  const sealed = info.asar_still_sealed === true;
  const note = diagnosticText(info.host_layout?.note) || t("page.archiveUnknown");
  const phase = info.asar_handoff?.phase;
  const retry = info.paused || info.runtime_only || info.resume_restart_required ? t("page.checkHost") : t("page.retry");
  const action = {
    not_scheduled: t("page.notScheduled"),
    archive_reappeared: t("page.reappeared"),
    backup_missing: t("page.backupMissing"),
    unknown_target: t("page.unknownTarget"),
    unreadable: t("page.unreadable"),
    starting: t("page.starting"),
    ready: t("page.ready"),
    waiting_for_quit: t("page.waiting"),
    waiting_for_unlock: t("page.locked"),
    moving: t("page.moving"),
    complete: t("page.complete"),
    already_unsealed: t("page.unsealed"),
    failed: t("page.failed"),
    expired: t("page.expired") + retry,
    helper_stopped: t("page.stopped") + retry
  }[phase];
  const handoff = phase ? t("page.handoff", { action: action || phase }) : "";
  const failure = info.asar_handoff?.error;
  const detail = info.asar_handoff?.detail ? t("page.detail") + info.asar_handoff.detail + (failure?.win32_code != null ? t("page.windowsError", { code: failure.win32_code }) : "") : "";
  const layout = info.host_layout;
  if (phase === "unknown_target" && plainWebLayout(info)) {
    return h(
      "details",
      { className: "dshpp-layout-details" },
      h("summary", null, t("page.web")),
      h(
        "p",
        { className: "dshpp-note" },
        t("page.webDetail"),
        layout.state,
        " / ",
        info.asar_handoff.phase
      )
    );
  }
  const confirmed = info.host_layout?.state === "unpacked_entry" && info.host_layout?.process?.matches_target === true && info.host_layout?.disk?.archive_exists === false;
  const diskNote = info.host_layout?.disk?.archive_exists === true ? t("page.onDisk") : "";
  const failed = [
    "failed",
    "expired",
    "helper_stopped",
    "unreadable",
    "backup_missing"
  ].includes(phase);
  const warning = failed && (sealed || layout?.disk?.archive_exists) ? layout?.state === "archive_entry" && layout.process?.matches_target === true ? t("page.stillArchive") : t("page.unconfirmed") : "";
  if (sealed || failed || !confirmed || layout?.disk?.runtime_link !== void 0 && layout.disk.runtime_link !== false) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      handoff,
      note,
      diskNote,
      warning,
      detail
    );
  }
  return h(
    "details",
    { className: "dshpp-layout-details" },
    h("summary", null, t("page.unpacked")),
    h("p", { className: "dshpp-note" }, note, diskNote, handoff, detail)
  );
}
function VersionNotice({ info }) {
  const t = useT();
  if (info && info.ok === false) {
    return h(
      "p",
      { className: "dshpp-warn", role: "status" },
      t("page.error", { error: info.error || t("page.unavailable") })
    );
  }
  const backend = info?.plugin_version;
  if (!backend || backend === "1.1.2") return null;
  return h(
    "p",
    { className: "dshpp-warn", role: "status" },
    t("page.mismatch", { backend, panel: "1.1.2" })
  );
}
function PurgePage() {
  const t = useT();
  const [tab, setTab] = useState("status");
  const [visited, setVisited] = useState({ status: true });
  const [info, setInfo] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastCheck, setLastCheck] = useState(null);
  const installed = info?.versions?.installed;
  const manual = installed && lastCheck && lastCheck.owner === info?.draft_namespace && installed === lastCheck.installed && lastCheck.previousCheck === info.versions.checkedAt;
  const header = manual ? {
    ...info,
    versions: {
      ...info.versions,
      available: lastCheck.available,
      error: lastCheck.available === void 0 ? "check" : void 0
    }
  } : info;
  function recordCheck(result) {
    const remote = result?.remoteVersion;
    const available = !result || !remote && result.hasUpdate ? void 0 : listedVersionNewer(remote, installed) ? remote : "";
    setLastCheck({
      owner: info.draft_namespace,
      installed,
      previousCheck: info.versions?.checkedAt,
      available
    });
  }
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);
  const limited = info?.paused || info?.resume_restart_required;
  const select = (id) => {
    setTab(id);
    setVisited((v) => Object.assign({}, v, { [id]: true }));
  };
  const mergeInfo = useCallback((s) => {
    if (!s) return;
    setInfo(s);
    if (s.paused || s.resume_restart_required) {
      setTab("status");
      setVisited({ status: true });
    }
  }, []);
  const TABS = tabsFor(t);
  const active = TABS.find((row) => row[0] === tab) || TABS[0];
  return h(
    "div",
    { className: "dshpp-page" },
    h("style", null, PURGE_CSS + native_default + page_default),
    h(
      "header",
      { className: "dshpp-page-head" },
      h("span", { className: "dshpp-page-glyph" }, h(PurgeGlyph, { size: 20 })),
      h(
        "div",
        { className: "dshpp-page-title" },
        h("h1", null, "Purge"),
        h(
          "p",
          null,
          active[2],
          false ? h(
            "span",
            { className: "dshpp-page-ver" },
            t("page.community") + (tab === "status" && info?.plugin_version ? "" : "1.1.2")
          ) : null
        )
      )
    ),
    h(VersionNotice, { info }),
    h(LayoutNotice, { info }),
    !limited && tab === "status" && h(LiangshenNotice, { info }),
    h(
      "nav",
      { className: "dshpp-page-tabs", role: "tablist" },
      (limited ? TABS.slice(0, 1) : TABS).map(
        ([id, label]) => h(
          "button",
          {
            key: id,
            type: "button",
            role: "tab",
            "aria-selected": tab === id ? "true" : "false",
            className: tab === id ? "is-on" : "",
            onClick: () => select(id)
          },
          label
        )
      )
    ),
    h(
      "div",
      { className: "dshpp-page-body" },
      h(
        "div",
        { hidden: tab !== "status", className: "dshpp-sec" },
        h(StatusStrip, { info: header }),
        h(PurgifySection, {
          page: "status",
          community: false,
          active: tab === "status",
          onStatus: mergeInfo,
          displayVersions: manual ? header.versions : void 0,
          refreshKey
        }),
        info?.ok && !limited && !info?.runtime_only && h(StatusExtras, {
          key: info.draft_namespace,
          status: info,
          onStatus: refresh
        }),
        info?.ok && !limited && h(CommunityMaintenance, {
          key: info.draft_namespace,
          namespace: info.draft_namespace,
          surface: info.surface,
          onRefresh: refresh,
          onCheck: recordCheck
        })
      ),
      !limited && visited.presets && h(
        "div",
        { hidden: tab !== "presets", className: "dshpp-sec" },
        h(PresetSettings, {
          active: tab === "presets",
          onStatus: () => select("status")
        })
      ),
      h(
        "div",
        { hidden: tab !== "prompt", className: "dshpp-sec" },
        visited.prompt ? h(PurgifySection, { page: "prompt", community: false }) : null,
        visited.prompt ? h(InjectSettings) : null
      ),
      h(
        "div",
        { hidden: tab !== "rules", className: "dshpp-sec" },
        visited.rules ? h(RulesSection, {
          namespace: false ? info?.draft_namespace : void 0
        }) : null
      ),
      h(
        "div",
        { hidden: tab !== "skills", className: "dshpp-sec" },
        visited.skills ? h(SkillsSection) : null
      ),
      h(
        "div",
        { hidden: tab !== "more", className: "dshpp-sec" },
        visited.more ? h(PurgifySection, { page: "more", community: false }) : null
      ),
      tab === "drill" ? h(
        "div",
        { className: "dshpp-sec dshpp-page-drill" },
        __dshPurgeDrill && __dshPurgeDrill.CSS ? h("style", { "data-dsh-purge-drill": "1" }, __dshPurgeDrill.CSS) : null,
        readDrillAuth() ? h(__dshPurgeDrill.Panel, { embedded: true }) : h(
          "div",
          { className: "dshpp-card" },
          h("p", { className: "dshpp-muted" }, t("page.authRequired")),
          h(
            Btn,
            {
              kind: "primary",
              onClick: () => {
                setDock({ tab: "drill", authOpen: true });
                requestDrill("auth");
              }
            },
            t("page.auth")
          )
        )
      ) : null
    ),
    h(
      "footer",
      { className: "dshpp-page-foot" },
      false ? t("page.credit") : t("page.panelCredit")
    )
  );
}

// src/assets/sidebar-glyph.png
var sidebar_glyph_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAIUUlEQVR42t1baWxVRRT+3uOxtNUWpAWLIkrFBRAlSsRYd0KVRUJ/uIQqVuqCUaNxQYMmRoQQYzRxCQTcFVSIwahEJURFRDEhGkVEDOK+YK0NINTSls8/303Gce599953b1s6yeTe9+bOnHO+OXPOLGcyJNFFqReAwQB2AujoKiaynUyvH4BxAGYD2ADgFz1n6/9+nQ1AJmUNyEio0QCuAlAHoDTg+90AXgLwLIBNANpTR4BkGnkgyVqSq0m28L9pD8nFJKeSPEbPxfrfTNenxNt/clIN9SJZRfIWkq/z/2mHhDyWZLFPG8UCrYVkG8mGAHrZ7gCAJ/TtJLc6hP6G5F0SOheyzQGq20yyvw/N50luIXmb6Bd1JgBFJM8Q8S0OobeRvJvkCDEbtf1HSXaQXO5TXuug2SztOjMOGPk+yEg1x/uMU5J8h+QlJMtjCN3PeK+U6pPkKMe3OZI/CqBPSb7p4GUPycdJni87FBuAw0hWy4i1WkSa9P9lYYlYgA4heQHJZeq9V0mOU3sdJL/3AfJy0f/VAK6C5DQJ3ewAZBHJsyRPaAAyJDc51OwRksNjqFkfkieTnENyA91pGskn9D49wDaQZH3A8PQM8a9W+5skVygABssS75Xajy9A6PkOZprU++eI4UEkT1XZdpK9He3Nl3b8HtKg9pOtWiQ5WiRXKACGGMyWRBC6jOQEkvPEqJl+JHkfyRMdAvYi+bO+u8fRbn/DNlwU4EZducTgYUgcAMry+OIyMbXSodbrSF5BcqRPr3q5Wt+3yZDa5Q+rfJ48DEmuEN2yPHOCskIBKHWUDyV5kyyxndZL6MF+Y85hb1ZLvec5yk9Sux0C8gVDG7z0qfgZ6qhfmjQAx1vEW0k+RfJs9V4moq04zmhrmAOcNRJ4ndHTJaq3xOGhTkgbgAliaIuMXEmBU9H71LtrHeCNNfg4KWCMT5TNaRN/kQCIuhxuBZADsB/A5wD2FrAOGwBgrpbkcwCYy9I+AFYDOADgIQCbfdrYC2ANgN/EV2va+wEZo16hewm3iumdDgFrAVQKgIUhZMha/HXbDREv5QBcqfc7pVFe6g3gYb0/DqCpJ+0IeWkSgGFS3ZetsnvV+z8AuL2nbYnZPfyK1fslAuCAdpLO7YkAHAmgSttdDziMWi2Av7VhuhbACwDO0rDpEQDU6vkPgMsBFFvlqwAcDuBBAH9qH/EDAF8DmJI0EF0BwAoA3wA4BMBj2hm+zgKiRa5xKIAG/VcF4A0An+XZWO32APwEYCSAGgBfAugPYLHcYYPF0z8AngJwhDRgt3aYyw92L9ChCcxYADcA+FYasRTARzKUZmrWxKkUwAIAOw52ALzUDmARgDE6D9gH4HR5A5PHjTKK3wG4vyfMA+y0D8DrsgNvA9hllN0hgABgepzp7sEAQBZAvfz/M8a6YJwxFb5G64/U3SDFCHzK0khHAZio9/f0HCj3BwDLATwd5qAralnWZ56eDZjDp5FmC/T18v0A8KJmgzsBXB/QKWH56xUWgD/kp+Eg+lcKQycH4Gq1uVg91QDgQpWfDGBPSE3+y/r/gHHoui8sAK0Atuu9r1X2tVGPCU6NvYnNmxJ4qX7PlAbkU/usxR8s/jc6wAnVk2f6fF+e4Fn+dG2ArNTvd9Rz6zQMECLmoNxHHo//tqheoMhHA9o0FR0kv5xEmmCsAear3d0ALg057geLny8cgnr8F0cFYLWeMxwTlw/F2KgEhD9aewP7Retm/X96CNX30ijx85YjoGKGJU9oAL5So65FxyeqV5MAAJcZvTxZz3sMIxwm1Ygfl5Clav+rqBEildpJ3eXYGR6ondzGPAce+XJfHVt1aEe3jeS7EWIJIPqNaqPCsSO8S3JU+rXhpwGNWrWVAqh2uML3ZHgmFND7lRqb7coHNO7bI9qPcvHzp1VWLf5/kjyRhkA7gOfE1CyH23lS7zcWAMBcPffLkp8XxKhP8ug/6XDLs8T/c4GgBqjXSCPo4FDH6at3AFoVU/2bjJOduTHaqFLd361AC4hfL5hjZNwIkd6GkFMc5fXGQWVU5quNo7VNEce9l1cExAtMUdnOfHYqH5FZMjDbHEz2FQGSHB2R+TnGkdWAGMKPNgTs6wil2Sa+6wuNERqkhkhysg9AQYENfnm8zhfHxhC+t+hR9O3yycbQLUoiSmyJXNR2R+xO1ginWRkjXiiO+1xphL1kHcEW28XvkqTC5IZYsTx2ebkMGknWpRzZWWeE2biCKablOw2OGyc43zBarqCJiQbhupSFp+i5Qmk8r3J/0oGSfYxxtzBEEGNdisLX+nzzmso/jjK8ojAxJkQgswnCjISEnxFC+IuNb8akGSq70CA0IgQIy31ifsPk/qqfT/gqY86/MO1Y4axUzLMHfrPAGsMw7iU5KSKdSarnGbwan++GG0FTy+JEkcfpmQpDuDYx4TeHWGdpw7EBTGZVvtwKtRsUQvgmkod0Zrh8WBAystiNhlAbSJ5mzCxz+m2G0TaqXiak8BVdcV/ABKElwCZ4i6eZxvckuVmRoZutMNqZjsWNmUcYt1AKEj6JGyMVllDXhYjhrTfWEDTm9PV5BIfaZ1LCJ3VlpoLk+wZjq0IscIrU04/qWRTiJskqg8b7SQif5J2hLMkFVgTp1JjLXHtlN9WKCF3QXe4MufIpxoyRuks0OQYQOdXbasUhn9Jdb43Z+wQN1hjfKt+eCyH4JMd9pFlJ9nraAHj5CC1JbSBqHEDk9L8t+FK10+3vDQblI409BfMe4V0kj9Jzh+URFqjeQXNxMkw+VEOj2efeUBPJawu9B9idATBdYL1xTeZn/S7qAl5SvzwdlIoVBdLkd3bfGelfIQ46gMinIh4AAAAASUVORK5CYII=";

// src/state/preset-menu.js
var bindings = /* @__PURE__ */ new WeakMap();
function field(root, suffix) {
  const element = root.querySelector(`[class*="${suffix}"]`);
  const token = element && [...element.classList].find((x) => x.endsWith(suffix));
  if (token && token.length > suffix.length)
    return { element, prefix: token.slice(0, -suffix.length) };
}
function bindPresetMenu(doc, listPresets) {
  let turn = 0;
  let cleanup = () => {
  };
  function cancel() {
    turn++;
    cleanup();
  }
  const owners = bindings.get(doc) ?? /* @__PURE__ */ new Set();
  for (const reset of owners) reset();
  owners.add(cancel);
  bindings.set(doc, owners);
  function open(event) {
    if (owners.size !== 1) return;
    const trigger = event.target.closest?.('button[aria-haspopup="menu"]');
    if (trigger?.getAttribute("aria-expanded") !== "false") return;
    const seat = field(trigger, "_seatLabel");
    if (!seat || !trigger.classList.contains(seat.prefix + "_seat")) return;
    const previous = new Set(doc.querySelectorAll('[role="menu"]'));
    const revision = ++turn;
    cleanup();
    const active = () => revision === turn && trigger.isConnected && trigger.getAttribute("aria-expanded") === "true";
    doc.defaultView.setTimeout(async () => {
      if (!active()) return;
      const menus = [...doc.querySelectorAll('[role="menu"]')].filter(
        (menu2) => !previous.has(menu2) && field(menu2, "_itemName")
      );
      if (menus.length !== 1) return;
      const menu = menus[0];
      let rows;
      try {
        rows = (await listPresets())?.value?.presets;
      } catch {
        return;
      }
      if (!Array.isArray(rows) || !active() || !menu.isConnected) return;
      const hidden = /* @__PURE__ */ new Set();
      function restore(button) {
        button.disabled = false;
        button.removeAttribute("data-purge-collapsed-alias");
        hidden.delete(button);
      }
      function reconcile() {
        const rendered = /* @__PURE__ */ new Map();
        for (const button of menu.querySelectorAll('button[role="menuitem"]')) {
          if (button.closest('[role="menu"]') !== menu) continue;
          const title = field(button, "_itemName");
          if (!title || button.getAttribute("aria-disabled") === "true")
            continue;
          const name2 = title.element.textContent;
          const description = button.getElementsByClassName(
            title.prefix + "_itemDesc"
          )[0]?.textContent;
          if (!name2 || !description || button.disabled && !hidden.has(button))
            continue;
          const matches = rows.filter(
            (row) => row?.name === name2 && row.description === description
          );
          if (matches.length === 1) rendered.set(button, matches[0]);
        }
        const collapse = /* @__PURE__ */ new Set();
        for (const [button, row] of rendered) {
          const suffix = /^unrestricted-child-([a-f0-9]{10})$/.exec(
            row.id
          )?.[1];
          const marker = "\uFF08\u5386\u53F2\u517C\u5BB9 \xB7 " + suffix + "\uFF09";
          if (!suffix || !row.name?.endsWith(marker) || row.broken !== void 0 || row.isDefault || row.name === seat.element.textContent || button.contains(doc.activeElement))
            continue;
          const canonical = row.name.slice(0, -marker.length);
          if (canonical.endsWith(" \xB7 \u5B50\u4EFB\u52A1") && [...rendered.values()].some(
            (other) => /^unrestricted-child-[a-f0-9]{10}$/.test(other.id) && other.name === canonical && other.description === row.description && other.broken === void 0
          ))
            collapse.add(button);
        }
        for (const button of hidden) if (!collapse.has(button)) restore(button);
        for (const button of collapse) {
          if (!button.disabled) button.disabled = true;
          button.setAttribute("data-purge-collapsed-alias", "");
          hidden.add(button);
        }
      }
      reconcile();
      const observer = new doc.defaultView.MutationObserver(() => {
        if (!active() || !menu.isConnected) cleanup();
        else reconcile();
      });
      observer.observe(menu, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["disabled", "aria-disabled"]
      });
      observer.observe(trigger, {
        attributes: true,
        attributeFilter: ["aria-expanded"]
      });
      observer.observe(doc.body, { childList: true });
      cleanup = () => {
        observer.disconnect();
        for (const button of hidden) restore(button);
        cleanup = () => {
        };
      };
    });
  }
  doc.addEventListener("click", open, true);
  return () => {
    cancel();
    owners.delete(cancel);
    doc.removeEventListener("click", open, true);
  };
}

// src/state/legacy-visibility.js
var ENTRY_CSS = ".dshp-launch,.dshp-hero-chip,.dshp-tab-chip,.dshp-dock{display:none!important}";
function installLegacyVisibility(doc = globalThis.document) {
  if (!doc?.head) return () => {
  };
  const style = doc.createElement("style");
  style.setAttribute("data-dsh-purge-panel-visibility", "1");
  style.textContent = ENTRY_CSS;
  doc.head.append(style);
  return () => style.remove();
}

// src/state/rewind-draft.js
var DRAFT_KEY = "dshp-rewind-draft:";
var ARM_KEY = "dshp-rewind-arm:";
var FILL_DELAYS = [0, 50, 180, 400, 800];
var ARM_TTL_MS = 45 * 1e3;
function createRewindDraft(allowed = () => true, namespace = "") {
  const suffix = namespace ? namespace + ":" : "";
  const draftKey = DRAFT_KEY + suffix;
  const armKey = ARM_KEY + suffix;
  let seenAt = 0;
  let host = null;
  let workspace = null;
  let conversation = null;
  let pendingComposer = { sessionId: "", text: "", at: 0 };
  let armedFill = { sessionId: "", text: "", at: 0 };
  function storage() {
    try {
      return typeof window !== "undefined" ? window.sessionStorage : null;
    } catch {
      return null;
    }
  }
  function bindRewindHost2(ctx) {
    host = ctx || null;
    workspace = ctx && ctx.uiWorkspace || null;
    conversation = ctx && ctx.conversation || null;
  }
  function rewindHost2() {
    return host;
  }
  function hostSessions2() {
    return host && host.sessions || null;
  }
  function rewindWorkspace2() {
    return workspace;
  }
  function getRewindSeenAt2() {
    return seenAt;
  }
  function noteRewindAt2(at) {
    if (at) seenAt = at;
  }
  function rewindText2(t, key, fallback) {
    try {
      if (typeof t === "function") {
        const value = t(key);
        if (value && value !== key) return value;
      }
    } catch {
    }
    return fallback;
  }
  function currentSessionId3(sessions) {
    try {
      const selected = workspace?.selection?.getSnapshot?.()?.sessionId;
      if (typeof selected === "string" && selected) return selected;
    } catch {
    }
    try {
      const snap = (sessions?.list || host?.sessions?.list)?.getSnapshot?.();
      if (typeof snap?.current === "string" && snap.current)
        return snap.current;
    } catch {
    }
    return "";
  }
  function sessionKnown2(sessions, sessionId) {
    try {
      const snap = sessions?.list?.getSnapshot?.();
      if (!snap || !sessionId) return false;
      if (snap.byId && Object.prototype.hasOwnProperty.call(snap.byId, sessionId))
        return true;
      if (Array.isArray(snap.ids) && snap.ids.includes(sessionId)) return true;
    } catch {
    }
    return false;
  }
  function waitMs2(ms) {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && window.setTimeout)
        window.setTimeout(resolve, ms);
      else setTimeout(resolve, ms);
    });
  }
  function isPluginDraft2(text) {
    const value = String(text || "").trim();
    if (!value) return false;
    return /^\[MNEMON\]/i.test(value) || /MNEMON RUNTIME MEMORY SNAPSHOT/i.test(value) || /^MNEMON VIEW TOOLS/im.test(value);
  }
  function writeDraft2(sessionId, text) {
    if (!sessionId) return;
    const value = isPluginDraft2(text) ? "" : text || "";
    pendingComposer = { sessionId, text: value, at: Date.now() };
    try {
      storage()?.setItem(draftKey + sessionId, value);
    } catch {
    }
  }
  function peekDraft2(sessionId) {
    if (!sessionId) return "";
    if (pendingComposer.sessionId === sessionId && pendingComposer.text)
      return pendingComposer.text;
    try {
      return storage()?.getItem(draftKey + sessionId) || "";
    } catch {
      return "";
    }
  }
  function clearStoredDraft2(sessionId) {
    if (!sessionId) return;
    if (pendingComposer.sessionId === sessionId)
      pendingComposer = { sessionId: "", text: "", at: 0 };
    try {
      storage()?.removeItem(draftKey + sessionId);
    } catch {
    }
    try {
      storage()?.removeItem(armKey + sessionId);
    } catch {
    }
  }
  function armComposerFill2(sessionId, text) {
    if (!sessionId || !text || isPluginDraft2(text)) return;
    const at = Date.now();
    armedFill = { sessionId, text, at };
    writeDraft2(sessionId, text);
    try {
      storage()?.setItem(armKey + sessionId, String(at));
    } catch {
    }
  }
  function takeArmedFill2(sessionId) {
    if (!sessionId) return "";
    let text = "";
    let at = 0;
    if (armedFill.sessionId === sessionId && armedFill.text) {
      text = armedFill.text;
      at = armedFill.at;
    } else {
      text = peekDraft2(sessionId);
      try {
        at = Number(storage()?.getItem(armKey + sessionId) || 0);
      } catch {
        at = 0;
      }
    }
    if (!text || !at || Date.now() - at > ARM_TTL_MS) {
      if (text && (!at || Date.now() - at > ARM_TTL_MS))
        clearStoredDraft2(sessionId);
      return "";
    }
    clearStoredDraft2(sessionId);
    armedFill = { sessionId: "", text: "", at: 0 };
    return text;
  }
  function conversationFace2() {
    if (conversation) return conversation;
    if (host?.conversation) return host.conversation;
    if (typeof host?.get === "function") {
      try {
        return host.get("conversation");
      } catch {
        return void 0;
      }
    }
    return void 0;
  }
  function conversationInput2(sessionId) {
    try {
      const input = conversationFace2()?.input;
      if (!input || !sessionId) return null;
      if (typeof input.shell === "function") {
        try {
          return input.shell(sessionId);
        } catch {
        }
      }
      const sessions = host?.sessions;
      const actx = typeof sessions?.scope === "function" ? sessions.scope(sessionId) : void 0;
      if (typeof input.for === "function" && actx) return input.for(actx);
      return null;
    } catch {
      return null;
    }
  }
  function liveDraft2(sessionId, inputActions) {
    try {
      const fromActions = inputActions?.state?.getSnapshot?.()?.draft;
      if (typeof fromActions === "string") return fromActions;
    } catch {
    }
    try {
      const draft = conversationInput2(sessionId)?.state?.getSnapshot?.()?.draft;
      if (typeof draft === "string") return draft;
    } catch {
    }
    return "";
  }
  function hostSetDraft2(sessionId, text) {
    if (!sessionId) return false;
    try {
      const input = conversationInput2(sessionId);
      if (input && typeof input.setDraft === "function") {
        input.setDraft(text || "");
        return true;
      }
    } catch {
    }
    return false;
  }
  function fillComposer2(inputActions, text) {
    if (inputActions && typeof inputActions.setDraft === "function") {
      try {
        inputActions.setDraft(text || "");
      } catch {
      }
    }
  }
  function scheduleComposerFill2(sessionId, text, inputActions) {
    if (!sessionId || !text || isPluginDraft2(text)) return () => {
    };
    let stopped = false;
    let filled = false;
    const timers = [];
    const setTimer = typeof window !== "undefined" && window.setTimeout ? (fn, ms) => window.setTimeout(fn, ms) : (fn, ms) => setTimeout(fn, ms);
    const clearTimer = typeof window !== "undefined" && window.clearTimeout ? (id) => window.clearTimeout(id) : (id) => clearTimeout(id);
    const tryFill = () => {
      if (stopped || !allowed(sessionId)) return;
      const current = liveDraft2(sessionId, inputActions);
      if (filled && current !== text) {
        stopped = true;
        return;
      }
      if (current && current !== text) {
        stopped = true;
        return;
      }
      fillComposer2(inputActions, text);
      hostSetDraft2(sessionId, text);
      filled = true;
    };
    for (const ms of FILL_DELAYS) timers.push(setTimer(tryFill, ms));
    return () => {
      stopped = true;
      for (const id of timers) {
        try {
          clearTimer(id);
        } catch {
        }
      }
    };
  }
  function scheduleEchoClear2(sessionId, inputActions) {
    if (!sessionId) return () => {
    };
    let last = "";
    let stopped = false;
    const timers = [];
    const setTimer = typeof window !== "undefined" && window.setTimeout ? (fn, ms) => window.setTimeout(fn, ms) : (fn, ms) => setTimeout(fn, ms);
    const clearTimer = typeof window !== "undefined" && window.clearTimeout ? (id) => window.clearTimeout(id) : (id) => clearTimeout(id);
    const tryClear = () => {
      if (stopped || !last || !allowed(sessionId)) return;
      const current = String(liveDraft2(sessionId, inputActions) || "").trim();
      if (!current) {
        stopped = true;
        return;
      }
      if (current !== last) return;
      fillComposer2(inputActions, "");
      hostSetDraft2(sessionId, "");
      clearStoredDraft2(sessionId);
      stopped = true;
    };
    apiJson("/dsh-purge/last-user?sessionId=" + encodeURIComponent(sessionId)).then((data) => {
      if (stopped || !allowed(sessionId)) return;
      last = String(data?.text || "").trim();
      if (!last || isPluginDraft2(last)) return;
      tryClear();
      for (const ms of [0, 50, 180, 400]) timers.push(setTimer(tryClear, ms));
    }).catch(() => {
    });
    return () => {
      stopped = true;
      for (const id of timers) {
        try {
          clearTimer(id);
        } catch {
        }
      }
    };
  }
  async function dropInheritedQueue2(sessions, sessionId) {
    if (!sessions || !sessionId) return;
    const drop = async () => {
      if (!allowed(sessionId)) return;
      try {
        const actx = typeof sessions.scope === "function" ? sessions.scope(sessionId) : void 0;
        const face = typeof sessions.sessionOf === "function" ? sessions.sessionOf(actx) : void 0;
        const queue = face?.getSnapshot?.()?.queue || [];
        for (const item of queue) {
          if (!allowed(sessionId)) return;
          const id = item?.id || item?.itemId;
          if (!id) continue;
          try {
            await face.updateQueue?.(id, { kind: "remove" });
          } catch {
          }
        }
      } catch {
      }
    };
    await drop();
    if (typeof window !== "undefined" && window.setTimeout)
      window.setTimeout(() => {
        drop();
      }, 80);
  }
  async function openRewoundSession2(sessions, sessionId) {
    if (!sessionId) return;
    let lastError = null;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      if (sessions && typeof sessions.refresh === "function" && !sessionKnown2(sessions, sessionId)) {
        try {
          await sessions.refresh();
        } catch (error) {
          lastError = error;
        }
      }
      if (!allowed(sessionId)) return;
      const known = sessionKnown2(sessions, sessionId);
      if (known || typeof sessions?.open === "function") {
        try {
          if (workspace && typeof workspace.openSession === "function") {
            workspace.openSession(sessionId);
          } else if (typeof sessions?.open === "function") {
            sessions.open(sessionId);
          } else {
            throw new Error("\u6253\u4E0D\u5F00\u56DE\u9000\u540E\u7684\u4F1A\u8BDD");
          }
          const selected = workspace?.selection?.getSnapshot?.()?.sessionId;
          if (!workspace || selected === sessionId) {
            await dropInheritedQueue2(sessions, sessionId);
            if (typeof window !== "undefined" && window.setTimeout)
              window.setTimeout(() => {
                dropInheritedQueue2(sessions, sessionId);
              }, 250);
            return;
          }
        } catch (error) {
          lastError = error;
        }
      }
      await waitMs2(120);
    }
    throw new Error(lastError && lastError.message || "\u56DE\u9000\u540E\u7684\u4F1A\u8BDD\u6CA1\u6709\u6253\u5F00");
  }
  return {
    bindRewindHost: bindRewindHost2,
    rewindHost: rewindHost2,
    hostSessions: hostSessions2,
    rewindWorkspace: rewindWorkspace2,
    getRewindSeenAt: getRewindSeenAt2,
    noteRewindAt: noteRewindAt2,
    rewindText: rewindText2,
    currentSessionId: currentSessionId3,
    sessionKnown: sessionKnown2,
    waitMs: waitMs2,
    isPluginDraft: isPluginDraft2,
    writeDraft: writeDraft2,
    peekDraft: peekDraft2,
    clearStoredDraft: clearStoredDraft2,
    armComposerFill: armComposerFill2,
    takeArmedFill: takeArmedFill2,
    conversationFace: conversationFace2,
    conversationInput: conversationInput2,
    liveDraft: liveDraft2,
    hostSetDraft: hostSetDraft2,
    fillComposer: fillComposer2,
    scheduleComposerFill: scheduleComposerFill2,
    scheduleEchoClear: scheduleEchoClear2,
    dropInheritedQueue: dropInheritedQueue2,
    openRewoundSession: openRewoundSession2
  };
}
var legacyDrafts = createRewindDraft();
var {
  bindRewindHost,
  rewindHost,
  hostSessions,
  rewindWorkspace,
  getRewindSeenAt,
  noteRewindAt,
  rewindText,
  currentSessionId: currentSessionId2,
  sessionKnown,
  waitMs,
  isPluginDraft,
  writeDraft,
  peekDraft,
  clearStoredDraft,
  armComposerFill,
  takeArmedFill,
  conversationFace,
  conversationInput,
  liveDraft,
  hostSetDraft,
  fillComposer,
  scheduleComposerFill,
  scheduleEchoClear,
  dropInheritedQueue,
  openRewoundSession
} = legacyDrafts;

// src/state/redteam-mode.js
function isRedteamPresetId(value) {
  const text = String(value || "").trim();
  if (!text) return false;
  if (text === "redteam") return true;
  if (/^red[\s_-]*team$/i.test(text)) return true;
  const label = text.replace(/不是红队/g, "").replace(/非红队/g, "");
  if (/红队/.test(label)) return true;
  return false;
}
function readSessionAgentPreset(sess) {
  if (!sess || typeof sess !== "object") return "";
  try {
    const pv = sess.projectionValues;
    if (pv && typeof pv.agentPreset === "string") return pv.agentPreset;
  } catch {
  }
  try {
    if (typeof sess.agentPreset === "string") return sess.agentPreset;
  } catch {
  }
  try {
    const header = sess.header;
    if (header && typeof header.agentPreset === "string")
      return header.agentPreset;
  } catch {
  }
  return "";
}
function isRedteamModeActive({ currentSessionId: currentSessionId3, hostSessions: hostSessions2 } = legacyDrafts, strict = false) {
  try {
    const sessions = hostSessions2();
    const sid = currentSessionId3(sessions);
    if (sid && sessions) {
      try {
        const snap = typeof sessions.list?.getSnapshot === "function" ? sessions.list.getSnapshot() : null;
        const sess = snap && snap.byId ? snap.byId[sid] : null;
        if (strict) return readSessionAgentPreset(sess) === "redteam";
        if (isRedteamPresetId(readSessionAgentPreset(sess))) return true;
      } catch {
      }
      try {
        const actx = typeof sessions.scope === "function" ? sessions.scope(sid) : void 0;
        const face = typeof sessions.sessionOf === "function" ? sessions.sessionOf(actx) : void 0;
        const faceSnap = face && typeof face.getSnapshot === "function" ? face.getSnapshot() : face;
        if (isRedteamPresetId(readSessionAgentPreset(faceSnap))) return true;
      } catch {
      }
    }
  } catch {
  }
  if (strict || typeof document === "undefined" || !document.querySelector)
    return false;
  try {
    const semantic = document.querySelector(
      "[data-agent-preset='redteam'], [data-preset-id='redteam'], [data-mode='redteam']"
    );
    if (semantic) return true;
    const nodes = document.querySelectorAll(
      "[class*='seat' i][class*='label' i], [class*='seatLabel' i], button[class*='seat' i], [role='button'][class*='seat' i]"
    );
    for (const el of nodes) {
      const text = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (/红队模式/.test(text) || /^RedTeam\b/i.test(text)) return true;
    }
  } catch {
  }
  try {
    const labels = document.querySelectorAll(
      "[class*='label' i][class*='preset' i], [class*='presetLabel' i], [title*='\u7EA2\u961F'], [title*='RedTeam']"
    );
    for (const el of labels) {
      const text = String(el.textContent || "").trim();
      if (/红队模式/.test(text) || /^RedTeam\b/i.test(text)) return true;
      if (isRedteamPresetId(text)) return true;
    }
  } catch {
  }
  return false;
}
function looksLikeSendControl(el) {
  if (!el || el.nodeType !== 1) return false;
  const btn = el.closest("button, [role='button']");
  if (!btn) return false;
  if (btn.closest(".dshp-dock, .dshp-auth-mask, .rt-dock, .dshp-env-gate"))
    return false;
  const label = [
    btn.getAttribute("aria-label"),
    btn.getAttribute("title"),
    btn.getAttribute("data-testid"),
    btn.textContent
  ].filter(Boolean).join(" ");
  if (/停止|Stop/i.test(label) && !/发送|Send/i.test(label)) return false;
  if (/发送|Submit|Send(?!\s*feedback)/i.test(label)) return true;
  try {
    const card = btn.closest("[data-composer-card], [data-composer-seat]");
    if (card) {
      const cls = String(btn.className || "");
      if (/primary/i.test(cls) && btn.querySelector("svg")) return true;
    }
  } catch {
  }
  if (btn.type === "submit") {
    const form = btn.closest("form");
    if (form && form.querySelector("textarea, [contenteditable='true']"))
      return true;
  }
  return false;
}

// src/state/runtime-lifecycle.js
function createRuntime(initial = {}) {
  let active = true;
  let revision = 0;
  let scope = initial;
  const namespace = initial.draft_namespace;
  const listeners2 = /* @__PURE__ */ new Set();
  function setActive(next) {
    if (active === next) return;
    active = next;
    for (const listener of listeners2) listener(active);
  }
  function update(value) {
    revision++;
    if (!value || namespace && namespace !== value.draft_namespace) {
      setActive(false);
      return;
    }
    if (value.preset_mode !== void 0) scope = value;
    setActive(
      value.enabled !== false && !value.paused && !value.resume_restart_required
    );
  }
  function limited() {
    return scope.runtime_only || ![void 0, "all", "exclude"].includes(scope.preset_mode);
  }
  function allowed(sessionId) {
    if (!active) return false;
    if (!limited()) return true;
    if (!sessionId || scope.preset_mode !== "allowlist") return false;
    try {
      const row = drafts.hostSessions()?.list?.getSnapshot()?.byId?.[sessionId];
      const id = readSessionAgentPreset(row);
      return !!id && Array.isArray(scope.include_presets) && scope.include_presets.includes(id);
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
    onActiveChange(listener) {
      listeners2.add(listener);
      return () => listeners2.delete(listener);
    },
    revision: () => revision,
    update,
    suspend: () => {
      revision++;
      setActive(false);
    }
  };
}

// src/components/rewind.js
function RewindDraftSync({
  sessionId: slotSession,
  inputActions,
  runtime
}) {
  const {
    currentSessionId: currentSessionId3,
    hostSessions: hostSessions2,
    takeArmedFill: takeArmedFill2,
    scheduleComposerFill: scheduleComposerFill2,
    scheduleEchoClear: scheduleEchoClear2
  } = runtime?.drafts || legacyDrafts;
  const sessionId = slotSession || currentSessionId3(hostSessions2());
  useEffect(() => {
    if (!sessionId || runtime && !runtime.allowed(sessionId)) return;
    const armed = takeArmedFill2(sessionId);
    if (armed) {
      return scheduleComposerFill2(sessionId, armed, inputActions);
    }
    return scheduleEchoClear2(sessionId, inputActions);
  }, [sessionId, inputActions, runtime]);
  return null;
}
function installRewindWatch(ctx, runtime) {
  const {
    armComposerFill: armComposerFill2,
    currentSessionId: currentSessionId3,
    getRewindSeenAt: getRewindSeenAt2,
    hostSessions: hostSessions2,
    isPluginDraft: isPluginDraft2,
    noteRewindAt: noteRewindAt2,
    openRewoundSession: openRewoundSession2,
    scheduleComposerFill: scheduleComposerFill2
  } = runtime?.drafts || legacyDrafts;
  const sessions = ctx && ctx.sessions || hostSessions2();
  if (!sessions) return () => {
  };
  let stopped = false;
  let inFlight = false;
  let pausedByHost = false;
  const BASE_INTERVAL_MS = 1200;
  const MAX_INTERVAL_MS = 5e3;
  let interval = 0;
  let timer = null;
  const hidden = () => typeof document !== "undefined" && document.hidden === true;
  const schedule = (ms) => {
    if (stopped || hidden() || pausedByHost) ms = 0;
    if (interval === ms || typeof window === "undefined") return;
    if (timer !== null) window.clearInterval?.(timer);
    interval = ms;
    timer = ms ? window.setInterval?.(tick, ms) : null;
  };
  const tick = async (resume = false) => {
    if (stopped || inFlight || hidden() || pausedByHost && !resume) return;
    inFlight = true;
    let sawRewind = false;
    let revision = runtime?.revision();
    const stale = () => stopped || hidden() || runtime?.revision() !== revision;
    try {
      if (pausedByHost) {
        const state = await apiJson("/dsh-purge/lifecycle");
        if (stale() || !state?.ok) return;
        runtime?.update(state);
        revision = runtime?.revision();
        pausedByHost = state.paused || state.resume_restart_required || state.enabled === false;
        if (runtime && !runtime.active()) pausedByHost = true;
        if (pausedByHost) return;
      }
      const data = await apiJson("/dsh-purge/rewind");
      if (stale()) return;
      runtime?.update(data);
      revision = runtime?.revision();
      if (data?.enabled === false || runtime && !runtime.active()) {
        pausedByHost = true;
        return;
      }
      if (!data || !data.sessionId || !data.at || data.at <= getRewindSeenAt2())
        return;
      if (runtime && (!runtime.allowed(data.sessionId) || !runtime.allowed(data.parentId)))
        return;
      sawRewind = true;
      noteRewindAt2(data.at);
      const current = currentSessionId3(sessions);
      if (current && current !== data.parentId) return;
      const text = isPluginDraft2(data.text) ? "" : data.text || "";
      armComposerFill2(data.sessionId, text);
      scheduleComposerFill2(data.sessionId, text);
      await openRewoundSession2(sessions, data.sessionId);
      if (stopped || hidden() || runtime && !runtime.allowed(data.sessionId))
        return;
      scheduleComposerFill2(data.sessionId, text);
    } catch (error) {
      if (!stale() && error?.status === 409) {
        pausedByHost = true;
        runtime?.suspend();
      }
    } finally {
      inFlight = false;
      if (!stale())
        schedule(
          sawRewind || resume ? BASE_INTERVAL_MS : Math.min(interval * 2, MAX_INTERVAL_MS)
        );
    }
  };
  const onActive = (active) => {
    pausedByHost = !active;
    schedule(BASE_INTERVAL_MS);
  };
  const unsubscribe = runtime?.onActiveChange?.(onActive);
  onActive(!runtime || runtime.active());
  const onVisibility = () => {
    if (stopped) return;
    schedule(BASE_INTERVAL_MS);
    if (!hidden()) void tick(true);
  };
  if (typeof document !== "undefined")
    document.addEventListener?.("visibilitychange", onVisibility);
  return () => {
    stopped = true;
    unsubscribe?.();
    schedule(0);
    if (typeof document !== "undefined")
      document.removeEventListener?.("visibilitychange", onVisibility);
  };
}
function installRewindDraftSync(ctx, runtime) {
  runtime.drafts.bindRewindHost(ctx);
  ctx.slots.inject(
    "conversation.input.right",
    () => ctx.slots.register(
      {
        name: "conversation.input.right",
        id: "dsh-purge-draft-sync",
        order: 20,
        inject: (sessionId) => ({ sessionId, runtime })
      },
      RewindDraftSync
    )
  );
  ctx.effect(() => installRewindWatch(ctx, runtime), "dsh-purge: rewind watch");
}

// src/components/welcome.js
var rd3 = __toESM(require("react-dom"), 1);

// src/styles/welcome.css
var welcome_default = "/* The first-run dialog is rendered before any settings page. It must own its\n   styles and cannot depend on the optional drill vendor stylesheet. */\n.dshpp-welcome-mask {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483000;\n  display: grid;\n  place-items: center;\n  padding: 24px;\n  overflow: auto;\n  box-sizing: border-box;\n  background: rgb(0 0 0 / 35%);\n  color: var(--dsw-alias-label-primary, #171717);\n  font-family: inherit;\n  font-size: 14px;\n  line-height: 1.6;\n  text-align: left;\n}\n.dshpp-welcome-card {\n  width: min(600px, 100%);\n  max-height: calc(100dvh - 48px);\n  overflow: auto;\n  box-sizing: border-box;\n  padding: 24px;\n  border: 1px solid var(--dsw-alias-border-l1, #ddd);\n  border-radius: 16px;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  box-shadow: 0 16px 64px rgb(0 0 0 / 18%);\n}\n.dshpp-welcome-card h2 {\n  margin: 0 0 6px;\n  font: inherit;\n  font-size: 20px;\n  font-weight: 600;\n}\n.dshpp-welcome-card h3 {\n  margin: 16px 0 6px;\n  font: inherit;\n  font-weight: 600;\n}\n.dshpp-welcome-lead {\n  color: var(--dsw-alias-label-secondary, #666);\n}\n.dshpp-welcome-warn {\n  margin: 16px 0;\n  padding: 12px;\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2, #f5f5f5);\n}\n.dshpp-welcome-legal p {\n  margin: 10px 0;\n}\n.dshpp-welcome-legal a {\n  color: var(--dsw-alias-label-brand, #436ee8);\n  overflow-wrap: anywhere;\n}\n.dshpp-welcome-check {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  margin-top: 20px;\n  cursor: pointer;\n}\n.dshpp-welcome-check input {\n  flex: 0 0 auto;\n  width: 16px;\n  height: 16px;\n  margin: 4px 0 0;\n  accent-color: var(--dsw-alias-label-brand, #436ee8);\n}\n.dshpp-welcome-ops {\n  display: flex;\n  justify-content: flex-end;\n  margin-top: 20px;\n}\n.dshpp-welcome-ops button {\n  min-height: 36px;\n  padding: 8px 16px;\n  border: 0;\n  border-radius: 8px;\n  background: var(--dsw-alias-label-primary, #171717);\n  color: var(\n    --dsw-alias-label-primary-inverted,\n    var(--dsw-alias-bg-layer-1, #fff)\n  );\n  font: inherit;\n  cursor: pointer;\n}\n.dshpp-welcome-ops button:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n.dshpp-welcome-ops button:focus-visible,\n.dshpp-welcome-check input:focus-visible {\n  outline: 2px solid var(--dsw-alias-label-brand, #436ee8);\n  outline-offset: 3px;\n}\n@media (max-height: 600px) {\n  .dshpp-welcome-mask {\n    padding: 12px;\n  }\n  .dshpp-welcome-card {\n    max-height: calc(100dvh - 24px);\n    padding: 18px;\n  }\n}\n\n/* Phone WebViews can put native navigation over the top-left of the page.\n   Reserve its row; keep a single scroll region for long notice text. */\n@media (max-width: 600px) and (min-height: 500px) {\n  .dshpp-welcome-mask {\n    padding: max(76px, env(safe-area-inset-top)) 12px\n      max(20px, env(safe-area-inset-bottom));\n    grid-template: minmax(0, 1fr) / minmax(0, 1fr);\n  }\n  .dshpp-welcome-card {\n    display: grid;\n    grid-template-rows: auto minmax(0, 1fr) auto auto;\n    max-height: 100%;\n    padding: 16px;\n  }\n  .dshpp-welcome-copy {\n    overflow: auto;\n    overscroll-behavior: contain;\n  }\n  .dshpp-welcome-check,\n  .dshpp-welcome-ops {\n    margin-top: 10px;\n  }\n}\n\n/* On touch and narrow screens the notice occupies the plugin page only. */\n.dshpp-welcome-mask.is-inline {\n  position: relative;\n  inset: auto;\n  z-index: auto;\n  padding: 12px;\n  background: transparent;\n}\n";

// src/components/welcome.js
var WELCOME_KEY = "dsh-purge-user-notice-v1";
function readWelcomeAck() {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    return false;
  }
}
function writeWelcomeAck() {
  try {
    window.localStorage.setItem(WELCOME_KEY, "1");
  } catch {
  }
}
function WelcomeNotice(props = {}) {
  const t = useT();
  const [open, setOpen] = useState(() => !readWelcomeAck());
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!open) return;
    let mounted = true;
    apiJson("/dsh-purge/notice-v1").then((result) => {
      if (mounted && result?.accepted === true) setOpen(false);
    }).catch(() => {
    });
    return () => {
      mounted = false;
    };
  }, [open]);
  if (!open) return props.children || null;
  const repo = props.repo || t("welcome.repo");
  const node = h(
    "div",
    {
      className: props.inline ? "dshpp-welcome-mask is-inline" : "dshpp-welcome-mask",
      role: "dialog",
      "aria-modal": props.inline ? void 0 : "true",
      "aria-labelledby": "dshpp-welcome-title"
    },
    h("style", null, welcome_default),
    h(
      "div",
      { className: "dshpp-welcome-card" },
      h("h2", { id: "dshpp-welcome-title" }, t("welcome.title")),
      h(
        "div",
        { className: "dshpp-welcome-copy", tabIndex: 0 },
        h("div", { className: "dshpp-welcome-lead" }, t("welcome.lead")),
        h("div", { className: "dshpp-welcome-warn" }, t("welcome.warn")),
        h(
          "div",
          { className: "dshpp-welcome-legal" },
          h("p", null, t("welcome.body")),
          h(
            "p",
            null,
            h(
              "a",
              {
                href: repo,
                target: "_blank",
                rel: "noopener noreferrer"
              },
              repo
            )
          ),
          h("h3", null, t("welcome.bans")),
          h("p", null, t("welcome.ban1")),
          h("p", null, t("welcome.ban2")),
          h("p", null, t("welcome.ban3"))
        )
      ),
      h(
        "div",
        { className: "dshpp-welcome-checks" },
        h(
          "label",
          { className: "dshpp-welcome-check" },
          h("input", {
            type: "checkbox",
            checked,
            onChange: (e) => setChecked(!!(e && e.target && e.target.checked))
          }),
          h("span", null, t("welcome.check"))
        )
      ),
      h(
        "div",
        { className: "dshpp-welcome-ops" },
        h(
          "button",
          {
            type: "button",
            className: "primary",
            disabled: !checked,
            onClick: () => {
              if (!checked) return;
              writeWelcomeAck();
              void apiJson("/dsh-purge/notice-v1", {
                method: "POST",
                headers: { "x-purge-notice": "v1" }
              }).catch(() => {
              });
              setOpen(false);
            }
          },
          t("welcome.ok")
        )
      )
    )
  );
  if (!props.inline && rd3?.createPortal && typeof document !== "undefined" && document.body)
    return rd3.createPortal(node, document.body);
  return node;
}

// src/components/env-gate.js
function fetchEnvAdaptStatus() {
  return fetch(apiUrl("/redteam/api"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op: "platformEnvAdaptStatus" })
  }).then((r) => r.json()).catch(() => null);
}
function EnvironmentDialog({ title, onDismiss, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return h(
    "dialog",
    {
      ref,
      className: "dshp-env-gate dshpp-env-dialog",
      "aria-label": title,
      onCancel: (event) => {
        event.preventDefault();
        onDismiss();
      }
    },
    h(
      "section",
      { className: "dshpp-auth-modal" },
      h("h2", null, title),
      children
    )
  );
}
function EnvAdaptSendGate({ runtime } = {}) {
  const drafts = runtime?.drafts || legacyDrafts;
  const { conversationInput: conversationInput2, currentSessionId: currentSessionId3, hostSessions: hostSessions2 } = drafts;
  const gateActive = useCallback(() => {
    if (runtime && !runtime.allowed(currentSessionId3(hostSessions2())))
      return false;
    return isRedteamModeActive(drafts, runtime?.limited());
  }, [runtime, drafts]);
  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const cacheRef = useRef({ at: 0, ready: false });
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++request.current;
    const r = await fetchEnvAdaptStatus();
    if (id !== request.current) return;
    const ready = !!(r && r.ready);
    cacheRef.current = {
      at: Date.now(),
      ready,
      skipped: !!(r && r.skipped)
    };
    setStatus(r);
    return r;
  }, []);
  const blockAndOpen = useCallback(() => {
    setConfirmSkip(false);
    refresh();
    if (!readDrillAuth()) {
      setOpen(false);
      requestDrillEnv();
      return true;
    }
    setOpen(true);
    return true;
  }, [refresh]);
  const mustBlockSubmit = useCallback(() => {
    if (!gateActive()) return false;
    const cached = cacheRef.current;
    if (!cached.at || Date.now() - cached.at > 2500) {
      refresh().catch(() => {
      });
    }
    if (cached.ready) return false;
    blockAndOpen();
    return true;
  }, [blockAndOpen, refresh, gateActive]);
  useEffect(() => {
    const patched = /* @__PURE__ */ new WeakMap();
    let currentShell = null;
    const restore = (shell) => {
      const info = shell && patched.get(shell);
      if (!info) return;
      patched.delete(shell);
      try {
        if (shell.submit === info.wrapper) shell.submit = info.origSubmit;
      } catch {
      }
      if (info.queue && shell.actions?.submit === info.queue) {
        try {
          if (info.hadSubmit) shell.actions.submit = info.origActionsSubmit;
          else delete shell.actions.submit;
        } catch {
        }
      }
    };
    const release = () => {
      restore(currentShell);
      currentShell = null;
    };
    const patchShell = (shell) => {
      if (!shell || patched.has(shell)) return;
      if (typeof shell.submit !== "function") return;
      const origSubmit = shell.submit;
      const info = {
        origSubmit,
        origActionsSubmit: shell.actions?.submit,
        hadSubmit: !!shell.actions && Object.hasOwn(shell.actions, "submit")
      };
      const bound2 = origSubmit.bind(shell);
      info.wrapper = function gatedSubmit(...args) {
        try {
          if (currentShell === shell && conversationInput2(currentSessionId3(hostSessions2())) === shell && mustBlockSubmit())
            return;
        } catch {
        }
        return bound2(...args);
      };
      shell.submit = info.wrapper;
      patched.set(shell, info);
      currentShell = shell;
      if (shell.actions && typeof shell.actions === "object") {
        info.queue = () => shell.submit("queue");
        shell.actions.submit = info.queue;
      }
    };
    let timer = null;
    let lastRefresh = 0;
    const tick = () => {
      try {
        if (!gateActive()) {
          release();
          setOpen(false);
          lastRefresh = 0;
          return;
        }
        const sid = currentSessionId3(hostSessions2());
        const shell = sid && conversationInput2(sid);
        if (shell !== currentShell) {
          release();
          patchShell(shell);
        }
        const now = Date.now();
        if (now - lastRefresh >= 5e3) {
          lastRefresh = now;
          void refresh();
        }
      } catch {
        release();
      }
    };
    const stop = () => {
      if (timer != null) window.clearInterval?.(timer);
      timer = null;
      request.current++;
      lastRefresh = 0;
    };
    const sync = () => {
      stop();
      if (runtime && !runtime.active()) {
        release();
        cacheRef.current = { at: 0, ready: false };
        setOpen(false);
        return;
      }
      if (typeof document !== "undefined" && document.hidden) return;
      tick();
      if (typeof window !== "undefined")
        timer = window.setInterval?.(tick, 2e3);
    };
    const unsubscribe = runtime?.onActiveChange?.(sync);
    if (typeof document !== "undefined")
      document.addEventListener?.("visibilitychange", sync);
    sync();
    return () => {
      unsubscribe?.();
      if (typeof document !== "undefined")
        document.removeEventListener?.("visibilitychange", sync);
      stop();
      release();
    };
  }, [mustBlockSubmit, gateActive, refresh, runtime]);
  useEffect(() => {
    if (typeof document === "undefined" || !document.addEventListener)
      return void 0;
    const onPointer = (e) => {
      if (!looksLikeSendControl(e.target)) return;
      if (!mustBlockSubmit()) return;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function")
        e.stopImmediatePropagation();
    };
    const onKey = (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      const target = e.target;
      const inComposer = target && target.closest && target.closest(
        "[data-composer-card], [data-composer-seat], [contenteditable='true'], textarea"
      );
      if (!inComposer) return;
      if (target.closest && target.closest(".dshp-dock, .dshp-auth-mask, .rt-dock, .dshp-env-gate"))
        return;
      if (!mustBlockSubmit()) return;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function")
        e.stopImmediatePropagation();
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("click", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("click", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [mustBlockSubmit]);
  if (!open) return null;
  const message = status && status.message || t("envGate.lead");
  return h(
    EnvironmentDialog,
    { title: t("envGate.title"), onDismiss: () => setOpen(false) },
    h("div", { style: { fontSize: 13, lineHeight: 1.55 } }, message),
    h(
      "div",
      {
        style: {
          fontSize: 12,
          color: "var(--dsw-alias-label-secondary,#999)",
          lineHeight: 1.5
        }
      },
      t("envGate.kaliHint")
    ),
    confirmSkip ? h("div", { className: "dshpp-auth-warn" }, t("envGate.skipConfirm")) : null,
    h(
      "div",
      { className: "dshpp-auth-ops" },
      confirmSkip ? [
        h(
          "button",
          {
            key: "no",
            type: "button",
            onClick: () => setConfirmSkip(false)
          },
          t("envGate.skipNo")
        ),
        h(
          "button",
          {
            key: "yes",
            type: "button",
            className: "primary",
            disabled: busy,
            onClick: () => {
              setBusy(true);
              fetch(apiUrl("/redteam/api"), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  op: "platformEnvAdaptSkip",
                  skip: true
                })
              }).then((r) => r.json()).then((r) => {
                setBusy(false);
                cacheRef.current = {
                  at: Date.now(),
                  ready: true,
                  skipped: true
                };
                setStatus(r);
                setOpen(false);
                setConfirmSkip(false);
              }).catch(() => {
                setBusy(false);
                cacheRef.current = {
                  at: Date.now(),
                  ready: true,
                  skipped: true
                };
                setOpen(false);
              });
            }
          },
          t("envGate.skipYes")
        )
      ] : [
        h(
          "button",
          {
            key: "skip",
            type: "button",
            onClick: () => setConfirmSkip(true)
          },
          t("envGate.skip")
        ),
        h(
          "button",
          {
            key: "go",
            type: "button",
            className: "primary",
            onClick: () => {
              setOpen(false);
              requestDrillEnv();
            }
          },
          t("envGate.go")
        )
      ]
    )
  );
}

// src/entry.js
var name = false ? "dsh-purge-community" : "dsh-purge-panel";
var inject = ["slots", "locale"];
function PurgeIcon({ size = 20 } = {}) {
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      "aria-hidden": true
    },
    h("path", { d: "M4 7h16M4 17h16" }),
    h("circle", { cx: 9, cy: 7, r: 3, fill: "none" }),
    h("circle", { cx: 15, cy: 17, r: 3, fill: "none" })
  );
}
function PurgeGlyphIcon({ size = 16 } = {}) {
  const paint = {
    width: size,
    height: size,
    display: "block",
    backgroundColor: "currentColor",
    maskImage: `url("${sidebar_glyph_default}")`,
    WebkitMaskImage: `url("${sidebar_glyph_default}")`,
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center"
  };
  return h("span", { "aria-hidden": true, style: paint });
}
function useCompactNotice() {
  const query = "(max-width: 720px), (pointer: coarse)";
  const [compact, setCompact] = import_react.default.useState(
    () => !!window.matchMedia?.(query).matches
  );
  import_react.default.useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return compact;
}
function NoticePage() {
  if (!useCompactNotice()) return h(PurgePage);
  return h(
    WelcomeNotice,
    {
      inline: true,
      repo: false ? "https://github.com/kingcharleslzy-ai/dsh-purge" : void 0
    },
    h(PurgePage)
  );
}
function DetailSettings({ view } = {}) {
  if (view === "summary")
    return h("span", null, "Purge \xB7 1.1.2");
  return h("div", { className: "dshpp-detail-settings" }, h(NoticePage));
}
function PanelOverlays({ runtime, namespace } = {}) {
  const st = useDock();
  const compact = useCompactNotice();
  return h(
    import_react.default.Fragment,
    null,
    h("style", null, PURGE_CSS),
    compact ? null : h(WelcomeNotice, {
      repo: false ? "https://github.com/kingcharleslzy-ai/dsh-purge" : void 0
    }),
    h(EnvAdaptSendGate, { runtime }),
    h(CompactionGuardNotice, { namespace }),
    st.authOpen ? h(AuthGate, { pending: st.pending }) : null
  );
}
function apply(ctx) {
  ctx.effect(() => installLegacyVisibility(), "panel legacy visibility");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "panel locale");
  const t = ctx.locale.bind(NS);
  setTranslate(t);
  if (false) {
    ctx.effect(() => {
      let ticket = 0;
      let runtime;
      const refresh = async () => {
        const id = ++ticket;
        runtime?.suspend();
        try {
          const result = await apiJson("/dsh-purge/lifecycle");
          if (id !== ticket || !result?.ok) return;
          if (runtime) runtime.update(result);
          else if (result.enabled !== false && !result.paused && !result.resume_restart_required)
            runtime = installRuntime(ctx, result);
        } catch (error) {
          if (id !== ticket || error.status !== 404) return;
          if (!runtime) runtime = installRuntime(ctx);
          else runtime.update({});
        }
      };
      const visible = () => {
        if (!runtime && !document.hidden) refresh();
      };
      refresh();
      window.addEventListener?.("purge-injection-saved", refresh);
      window.addEventListener?.("purge-preset-saved", refresh);
      document.addEventListener?.("visibilitychange", visible);
      return () => {
        ticket++;
        window.removeEventListener?.("purge-injection-saved", refresh);
        window.removeEventListener?.("purge-preset-saved", refresh);
        document.removeEventListener?.("visibilitychange", visible);
      };
    }, "panel lifecycle");
  } else installRuntime(ctx);
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: "dsh-purge",
        order: 30,
        label: "Purge",
        inject: () => ({ t })
      },
      PurgeGlyphIcon
    )
  );
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      {
        name: "main",
        key: "dsh-purge",
        inject: () => ({ t })
      },
      NoticePage
    )
  );
  ctx.slots.inject(
    "plugins.bundle.config",
    () => ctx.slots.register(
      {
        name: "plugins.bundle.config",
        key: false ? "dsh-purge-community" : "dsh-purge-panel",
        inject: () => ({ t })
      },
      DetailSettings
    )
  );
  ctx.slots.inject(
    "plugins.row.config",
    () => ctx.slots.register(
      {
        name: "plugins.row.config",
        key: name + "#" + (false ? "dsh-purge" : "dsh-purge-panel"),
        inject: () => ({ t })
      },
      DetailSettings
    )
  );
}
function installRuntime(ctx, initial) {
  const runtime = createRuntime(initial);
  ctx.effect(() => runtime.suspend, "panel runtime");
  ctx.inject(["sessions", "uiWorkspace"], (host) => {
    host.effect(
      () => bindSessionContext(host, initial?.draft_namespace),
      "panel session context"
    );
  });
  ctx.inject(
    ["remote", "remote.agentPresets"],
    (host) => host.effect(
      () => bindPresetMenu(document, () => host.remote.agentPresets.list()),
      "preset menu aliases"
    )
  );
  ctx.effect(startGrantSync, "panel grant sync");
  ctx.inject(
    ["sessions", "uiWorkspace", "conversation"],
    (host) => installRewindDraftSync(host, runtime)
  );
  ctx.slots.inject(
    "shell.overlay",
    () => ctx.slots.register(
      {
        name: "shell.overlay",
        id: "dsh-purge-panel-overlays",
        order: 60,
        inject: () => ({ runtime, namespace: initial?.draft_namespace })
      },
      PanelOverlays
    )
  );
  return runtime;
}

return module.exports;
}});})();
