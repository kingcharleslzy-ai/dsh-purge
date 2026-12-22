// Generated from src/ by npm run build. Do not edit.
// Derived UI: YuJunZhiXue/dsh-purge (MIT), see LICENSE.
(()=>{const __PURGE_MODULE_URL__ = typeof document !== 'undefined' ? document.currentScript?.src : undefined;
window.__ModuleLoader__.load({id:"dsh-purge-community",factory:(require)=>{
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
      const host3 = String(location.hostname || "");
      if (host3 && host3 !== "127.0.0.1" && host3 !== "localhost" && /dsh desktop/i.test(String(location.href || "")))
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
  if (surface && surface !== "web") {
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
  const path = String(p || "");
  const method = String(init && init.method || "GET").toUpperCase();
  if (path.indexOf("/dsh-purge/uninstall") !== -1) return 9e4;
  if (path.indexOf("/dsh-purge/status") !== -1) return 6e4;
  if (path.indexOf("/dsh-purge/apply") !== -1) return 24e4;
  if (path.indexOf("/dsh-purge/revert") !== -1 || path.indexOf("/dsh-purge/pause") !== -1)
    return 12e4;
  if (path.indexOf("/dsh-purge/restart") !== -1) return 6e4;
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
  if (pendingStatus) return pendingStatus;
  const request = requestJson(p, init);
  pendingStatus = request;
  const clear = () => {
    if (pendingStatus === request) pendingStatus = null;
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
async function requestJson(p, init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), apiTimeoutMs(p, init));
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
          needPrompt: responseNeedsPrompt(data),
          hostBusy: data?.code === "host_busy"
        }
      );
    }
    return data;
  } catch (e) {
    if (isAbortError(e)) throw new Error("timeout");
    const msg = String(e && e.message || e || "");
    if (!e?.status && /failed to fetch|networkerror|load failed/i.test(msg)) {
      throw new Error("\u8FDE\u4E0D\u4E0A\u63A5\u53E3\uFF0C\u8BF7\u786E\u8BA4 dsh \u8FD8\u5728\u8DD1\u540E Ctrl+F5");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
function responseNeedsPrompt(d) {
  return Boolean(d && (d.needPrompt || d.injectSource === "none"));
}

// src/shared/react.js
var import_react = __toESM(require("react"), 1);
var h = import_react.default.createElement;
var { useState, useEffect, useCallback, useRef, Component } = import_react.default;

// src/styles/base.css
var base_default = '.dshpp-root {\r\n  --dshpp-display:\r\n    "Songti SC", "Noto Serif SC", "Iowan Old Style", Palatino,\r\n    "Palatino Linotype", Georgia, serif;\r\n  --dshpp-sans:\r\n    "Yu Gothic UI", "Hiragino Sans GB", "Source Han Sans SC", system-ui,\r\n    sans-serif;\r\n  --dshpp-mono: "Cascadia Mono", "Sarasa Mono SC", ui-monospace, monospace;\r\n  --dshpp-ease: cubic-bezier(0.16, 1, 0.3, 1);\r\n  max-width: 920px;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 18px;\r\n  padding: 16px;\r\n  border-radius: 12px;\r\n  background: var(--dshpp-bg);\r\n  color: var(--dshpp-ink);\r\n  font-family: var(--dshpp-sans);\r\n}\r\n.dshpp-root {\r\n  --dshpp-bg: transparent;\r\n  --dshpp-paper: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-bg-layer-1, #f6f4ef) 74%,\r\n    transparent\r\n  );\r\n  --dshpp-ink: var(--dsw-alias-label-primary, #1a1916);\r\n  --dshpp-mute: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-label-primary, #1a1916) 74%,\r\n    var(--dsw-alias-label-secondary, #5c564c)\r\n  );\r\n  --dshpp-line: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-border-l1, #c8c2b6) 78%,\r\n    transparent\r\n  );\r\n  --dshpp-fill: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6d8f78) 14%,\r\n    transparent\r\n  );\r\n  --dshpp-accent: var(--dsw-alias-brand-primary, #3f6b52);\r\n  --dshpp-accent-soft: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6d8f78) 18%,\r\n    transparent\r\n  );\r\n  --dshpp-ok: #1f7a45;\r\n  --dshpp-warn: #8a5a12;\r\n  --dshpp-bad: #9a3434;\r\n}\r\n.dshpp-root[data-theme="white"] {\r\n  color-scheme: light;\r\n}\r\n.dshpp-root[data-theme="dusk"] {\r\n  color-scheme: dark;\r\n  --dshpp-ok: #8fd0a8;\r\n  --dshpp-warn: #e4c48a;\r\n  --dshpp-bad: #f0b4b4;\r\n}\r\n.dshpp-toolbar {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: flex-end;\r\n  gap: 8px;\r\n}\r\n.dshpp-switch {\r\n  display: inline-flex;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 999px;\r\n  overflow: hidden;\r\n  background: var(--dshpp-paper);\r\n}\r\n.dshpp-switch button {\r\n  appearance: none;\r\n  border: 0;\r\n  background: transparent;\r\n  color: var(--dshpp-mute);\r\n  font: 12px/1 var(--dshpp-sans);\r\n  padding: 6px 14px;\r\n  cursor: pointer;\r\n}\r\n.dshpp-switch button.is-on {\r\n  background: var(--dshpp-accent-soft);\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-switch button:focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: -2px;\r\n}\r\n.dshpp-panel {\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-paper);\r\n  border-radius: 10px;\r\n  padding: 18px 18px 16px;\r\n}\r\n.dshpp-kicker {\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  letter-spacing: 0.14em;\r\n  text-transform: uppercase;\r\n  color: var(--dshpp-mute);\r\n  margin: 0 0 4px;\r\n}\r\n.dshpp-title {\r\n  font-family: var(--dshpp-display);\r\n  font-size: 20px;\r\n  font-weight: 500;\r\n  letter-spacing: 0.02em;\r\n  line-height: 1.3;\r\n  margin: 0;\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-head {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 12px;\r\n  margin-bottom: 14px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-sub {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 8px;\r\n  margin: 20px 0 10px;\r\n}\r\n.dshpp-sub h4 {\r\n  margin: 0;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 15px;\r\n  font-weight: 500;\r\n}\r\n.dshpp-metrics {\r\n  display: grid;\r\n  grid-template-columns: repeat(3, minmax(0, 1fr));\r\n  gap: 8px;\r\n  margin-bottom: 14px;\r\n}\r\n.dshpp-metric {\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-bg);\r\n  padding: 12px;\r\n  min-height: 68px;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 4px;\r\n  border-radius: 8px;\r\n}\r\n.dshpp-metric b {\r\n  font-family: var(--dshpp-display);\r\n  font-size: 18px;\r\n  font-weight: 500;\r\n  line-height: 1.2;\r\n}\r\n.dshpp-metric span {\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-bar {\r\n  height: 3px;\r\n  border-radius: 99px;\r\n  background: var(--dshpp-line);\r\n  overflow: hidden;\r\n  margin: 8px 0 14px;\r\n}\r\n.dshpp-bar > i {\r\n  display: block;\r\n  height: 100%;\r\n  background: var(--dshpp-accent);\r\n  width: 0;\r\n  transition: width 0.4s var(--dshpp-ease);\r\n}\r\n.dshpp-group {\r\n  border: 1px solid var(--dshpp-line);\r\n  margin: 0 0 8px;\r\n  background: var(--dshpp-bg);\r\n  border-radius: 8px;\r\n  overflow: hidden;\r\n}\r\n.dshpp-group-h {\r\n  width: 100%;\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n  padding: 9px 12px;\r\n  border: 0;\r\n  background: transparent;\r\n  color: inherit;\r\n  cursor: pointer;\r\n  font: inherit;\r\n  text-align: left;\r\n}\r\n.dshpp-group-h:hover {\r\n  background: var(--dshpp-fill);\r\n}\r\n.dshpp-group-h:focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: -2px;\r\n}\r\n.dshpp-group-h strong {\r\n  font-family: var(--dshpp-display);\r\n  font-size: 14px;\r\n  font-weight: 500;\r\n}\r\n.dshpp-group-h em {\r\n  font-style: normal;\r\n  font-size: 12px;\r\n  color: var(--dshpp-mute);\r\n  flex: 1;\r\n}\r\n.dshpp-count {\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 12px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-table {\r\n  width: 100%;\r\n  border-collapse: collapse;\r\n  font-size: 12.5px;\r\n}\r\n.dshpp-table th {\r\n  text-align: left;\r\n  font-weight: 500;\r\n  font-size: 11px;\r\n  letter-spacing: 0.06em;\r\n  color: var(--dshpp-mute);\r\n  padding: 7px 12px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-table td {\r\n  padding: 8px 12px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  vertical-align: middle;\r\n}\r\n.dshpp-table tr:last-child td {\r\n  border-bottom: 0;\r\n}\r\n.dshpp-table tr.is-on td {\r\n  background: var(--dshpp-accent-soft);\r\n}\r\n.dshpp-id {\r\n  font-family: var(--dshpp-mono);\r\n  opacity: 0.75;\r\n  width: 42px;\r\n}\r\n.dshpp-actions {\r\n  text-align: right;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-row {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-row + .dshpp-row {\r\n  margin-top: 10px;\r\n}\r\n.dshpp-pill {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  padding: 2px 8px;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 99px;\r\n  line-height: 1.6;\r\n  background: var(--dshpp-bg);\r\n}\r\n.dshpp-pill::before {\r\n  content: "";\r\n  width: 6px;\r\n  height: 6px;\r\n  border-radius: 50%;\r\n  background: currentColor;\r\n}\r\n.dshpp-pill.is-ok {\r\n  color: var(--dshpp-ok);\r\n  border-color: color-mix(in srgb, var(--dshpp-ok) 30%, var(--dshpp-line));\r\n}\r\n.dshpp-pill.is-wait {\r\n  color: var(--dshpp-warn);\r\n  border-color: color-mix(in srgb, var(--dshpp-warn) 30%, var(--dshpp-line));\r\n}\r\n.dshpp-pill.is-miss {\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-pill.is-bad {\r\n  color: var(--dshpp-bad);\r\n}\r\n.dshpp-btn {\r\n  appearance: none;\r\n  font-family: var(--dshpp-sans);\r\n  font-size: 13px;\r\n  font-weight: 500;\r\n  min-height: 34px;\r\n  padding: 0 14px;\r\n  border-radius: 8px;\r\n  border: 1px solid transparent;\r\n  cursor: pointer;\r\n  transition:\r\n    background 0.15s var(--dshpp-ease),\r\n    opacity 0.15s var(--dshpp-ease);\r\n}\r\n.dshpp-btn:disabled {\r\n  opacity: 0.45;\r\n  cursor: not-allowed;\r\n}\r\n.dshpp-btn:focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: 2px;\r\n}\r\n.dshpp-btn-primary {\r\n  background: var(--dshpp-accent-soft);\r\n  color: var(--dshpp-ink);\r\n  border-color: color-mix(in srgb, var(--dshpp-accent) 35%, var(--dshpp-line));\r\n}\r\n.dshpp-btn-primary:hover:not(:disabled) {\r\n  background: color-mix(in srgb, var(--dshpp-accent) 22%, var(--dshpp-bg));\r\n}\r\n.dshpp-btn-ghost {\r\n  background: transparent;\r\n  color: var(--dshpp-ink);\r\n  border-color: var(--dshpp-line);\r\n}\r\n.dshpp-btn-danger {\r\n  background: transparent;\r\n  color: var(--dshpp-bad);\r\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, var(--dshpp-line));\r\n}\r\n.dshpp-btn-solid-danger {\r\n  background: color-mix(in srgb, var(--dshpp-bad) 16%, var(--dshpp-bg));\r\n  color: var(--dshpp-bad);\r\n  border-color: color-mix(in srgb, var(--dshpp-bad) 30%, var(--dshpp-line));\r\n}\r\n.dshpp-btn-tiny {\r\n  min-height: 28px;\r\n  padding: 0 10px;\r\n  font-size: 12px;\r\n}\r\n.dshpp-field,\r\n.dshpp-area {\r\n  width: 100%;\r\n  box-sizing: border-box;\r\n  font: 13px/1.55 var(--dshpp-mono);\r\n  padding: 8px 10px;\r\n  background: var(--dshpp-bg);\r\n  color: var(--dshpp-ink);\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n}\r\n.dshpp-field {\r\n  width: auto;\r\n  min-width: 140px;\r\n}\r\n.dshpp-cr-row {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n  margin: 8px 0 0;\r\n  font-size: 13px;\r\n}\r\n.dshpp-cr-row label {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-cr-num {\r\n  width: 64px;\r\n  min-width: 64px;\r\n  height: 28px;\r\n  padding: 0 8px;\r\n}\r\n.dshpp-cr-text {\r\n  width: 120px;\r\n  min-width: 88px;\r\n  height: 28px;\r\n  padding: 0 8px;\r\n}\r\n.dshpp-ver {\r\n  width: 100%;\r\n  min-width: 0;\r\n  max-width: none;\r\n  height: 32px;\r\n  padding: 0 10px;\r\n  font-size: 12px;\r\n}\r\n.dshpp-rel {\r\n  margin: 0 0 14px;\r\n}\r\n.dshpp-now {\r\n  display: flex;\r\n  align-items: baseline;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n  margin: 0 0 4px;\r\n}\r\n.dshpp-now-label {\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  letter-spacing: 0.12em;\r\n  text-transform: uppercase;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-now-ver {\r\n  font-family: var(--dshpp-display);\r\n  font-size: 20px;\r\n  font-weight: 500;\r\n  letter-spacing: 0.01em;\r\n}\r\n.dshpp-now-mark {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  margin-left: 6px;\r\n  padding: 1px 7px;\r\n  border-radius: 99px;\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  font-style: normal;\r\n  font-weight: 500;\r\n  line-height: 1.5;\r\n  color: var(--dshpp-ok);\r\n  border: 1px solid color-mix(in srgb, var(--dshpp-ok) 38%, var(--dshpp-line));\r\n  background: color-mix(in srgb, var(--dshpp-ok) 14%, var(--dshpp-bg));\r\n}\r\n.dshpp-editions {\r\n  display: flex;\r\n  flex-direction: column;\r\n  margin: 10px 0 0;\r\n  border-top: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-edition {\r\n  display: grid;\r\n  grid-template-columns: auto minmax(0, 1fr) auto;\r\n  align-items: center;\r\n  gap: 10px;\r\n  padding: 10px 0;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-edition-name {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 0;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 15px;\r\n  font-weight: 500;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-edition.is-on .dshpp-edition-name {\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-edition:not(.is-on) .dshpp-edition-name {\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-edition .dshpp-btn {\r\n  min-width: 118px;\r\n}\r\n.dshpp-rel .dshpp-notice {\r\n  display: block;\r\n  margin-top: 8px;\r\n  min-height: 16px;\r\n}\r\n@media (max-width: 560px) {\r\n  .dshpp-edition {\r\n    grid-template-columns: 1fr auto;\r\n    grid-template-areas: "name btn" "sel sel";\r\n  }\r\n  .dshpp-edition-name {\r\n    grid-area: name;\r\n  }\r\n  .dshpp-edition .dshpp-ver {\r\n    grid-area: sel;\r\n  }\r\n  .dshpp-edition .dshpp-btn {\r\n    grid-area: btn;\r\n  }\r\n}\r\n.dshpp-area {\r\n  min-height: 220px;\r\n  resize: vertical;\r\n}\r\n.dshpp-field:focus,\r\n.dshpp-area:focus {\r\n  outline: none;\r\n  border-color: var(--dshpp-accent);\r\n  box-shadow: 0 0 0 3px var(--dshpp-accent-soft);\r\n}\r\n.dshpp-field:disabled,\r\n.dshpp-area:disabled {\r\n  opacity: 0.5;\r\n}\r\n.dshpp-ask {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n  margin-top: 10px;\r\n  padding: 10px 12px;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n  background: var(--dshpp-bg);\r\n  font-size: 13px;\r\n}\r\n.dshpp-modal-bg {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 80;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 20px;\r\n  background: color-mix(in srgb, var(--dshpp-ink) 28%, transparent);\r\n}\r\n.dshpp-modal {\r\n  width: min(420px, 100%);\r\n  background: var(--dshpp-paper);\r\n  color: var(--dshpp-ink);\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  padding: 20px 20px 16px;\r\n  box-shadow: 0 16px 40px color-mix(in srgb, var(--dshpp-ink) 18%, transparent);\r\n}\r\n.dshpp-modal h4 {\r\n  margin: 0 0 8px;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 18px;\r\n  font-weight: 500;\r\n}\r\n.dshpp-modal p {\r\n  margin: 0 0 16px;\r\n  font-size: 13.5px;\r\n  line-height: 1.55;\r\n}\r\n.dshpp-modal-ops {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  gap: 8px;\r\n}\r\n.dshpp-restart-mask {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 12000;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 24px;\r\n  background: rgba(0, 0, 0, 0.62);\r\n  font-family:\r\n    "Yu Gothic UI", "Hiragino Sans GB", "Source Han Sans SC",\r\n    "Microsoft YaHei UI", system-ui, sans-serif;\r\n}\r\n.dshpp-restart-card {\r\n  width: min(420px, 100%);\r\n  box-sizing: border-box;\r\n  padding: 22px 22px 18px;\r\n  border-radius: 14px;\r\n  background: var(--dsw-alias-bg-layer-1, #fffcf7);\r\n  color: var(--dsw-alias-label-primary, #16140f);\r\n  border: 1px solid var(--dsw-alias-border-l1, #c9c3b6);\r\n  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);\r\n}\r\n.dshpp-restart-card h4 {\r\n  margin: 0 0 10px;\r\n  font-family: inherit;\r\n  font-size: 20px;\r\n  font-weight: 650;\r\n  line-height: 1.35;\r\n  color: inherit;\r\n}\r\n.dshpp-restart-card p {\r\n  margin: 0 0 18px;\r\n  font-size: 16px;\r\n  font-weight: 500;\r\n  line-height: 1.65;\r\n  color: inherit;\r\n}\r\n.dshpp-restart-card .dshpp-modal-ops {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  gap: 10px;\r\n}\r\n.dshpp-restart-card .dshpp-btn {\r\n  min-height: 38px;\r\n  padding: 0 16px;\r\n  font-size: 15px;\r\n  font-weight: 650;\r\n  color: var(--dsw-alias-label-primary, #16140f);\r\n  background: var(--dsw-alias-bg-layer-2, #fff);\r\n  border: 1px solid var(--dsw-alias-border-l1, #c9c3b6);\r\n}\r\n.dshpp-restart-card .dshpp-btn-primary,\r\n.dshpp-restart-card .dshpp-btn-primary:hover:not(:disabled) {\r\n  color: #fff;\r\n  background: #2f6b4f;\r\n  border-color: #2f6b4f;\r\n}\r\nbody[data-ds-dark-theme] .dshpp-restart-card,\r\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card {\r\n  background: #1c1e24;\r\n  color: #f4f1ea;\r\n  border-color: #5a5e68;\r\n}\r\nbody[data-ds-dark-theme] .dshpp-restart-card .dshpp-btn,\r\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card .dshpp-btn {\r\n  color: #f4f1ea;\r\n  background: #2a2d34;\r\n  border-color: #5a5e68;\r\n}\r\nbody[data-ds-dark-theme] .dshpp-restart-card .dshpp-btn-primary,\r\nbody[data-ds-dark-theme]\r\n  .dshpp-restart-card\r\n  .dshpp-btn-primary:hover:not(:disabled),\r\n.dshpp-restart-mask[data-theme="dusk"] .dshpp-restart-card .dshpp-btn-primary,\r\n.dshpp-restart-mask[data-theme="dusk"]\r\n  .dshpp-restart-card\r\n  .dshpp-btn-primary:hover:not(:disabled) {\r\n  color: #fff;\r\n  background: #3d8f68;\r\n  border-color: #3d8f68;\r\n}\r\n.dshpp-notice {\r\n  font-size: 12.5px;\r\n  line-height: 1.4;\r\n}\r\n.dshpp-notice.is-ok {\r\n  color: var(--dshpp-ok);\r\n}\r\n.dshpp-notice.is-bad {\r\n  color: var(--dshpp-bad);\r\n  white-space: pre-wrap;\r\n  overflow-wrap: anywhere;\r\n}\r\n.dshpp-skel {\r\n  height: 12px;\r\n  border-radius: 6px;\r\n  background: linear-gradient(\r\n    90deg,\r\n    var(--dshpp-fill),\r\n    var(--dshpp-line),\r\n    var(--dshpp-fill)\r\n  );\r\n  background-size: 200% 100%;\r\n  animation: dshpp-pulse 1.2s ease-in-out infinite;\r\n}\r\n.dshpp-active {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n  padding: 10px 12px;\r\n  margin-bottom: 12px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-bg);\r\n  border-radius: 8px;\r\n}\r\n.dshpp-active b {\r\n  font-family: var(--dshpp-display);\r\n  font-weight: 500;\r\n}\r\n.dshpp-empty {\r\n  padding: 28px 12px;\r\n  font-size: 13px;\r\n  color: var(--dshpp-mute);\r\n  text-align: center;\r\n}\r\n.dshpp-split {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 12px;\r\n}\r\n.dshpp-rulelist {\r\n  display: flex;\r\n  flex-direction: column;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n  background: var(--dshpp-bg);\r\n  overflow: hidden;\r\n}\r\n.dshpp-rulebody {\r\n  max-height: 240px;\r\n  overflow: auto;\r\n}\r\n.dshpp-ruleitem {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 12px;\r\n  width: 100%;\r\n  padding: 10px 12px;\r\n  border: 0;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  background: transparent;\r\n  color: inherit;\r\n  font: inherit;\r\n  text-align: left;\r\n  cursor: pointer;\r\n}\r\n.dshpp-ruleitem:hover {\r\n  background: var(--dshpp-fill);\r\n}\r\n.dshpp-ruleitem.is-edit {\r\n  background: var(--dshpp-accent-soft);\r\n}\r\n.dshpp-rule-main {\r\n  flex: 1;\r\n  min-width: 0;\r\n}\r\n.dshpp-rule-name {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 14px;\r\n  line-height: 1.35;\r\n}\r\n.dshpp-rule-meta {\r\n  display: block;\r\n  margin-top: 3px;\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-rule-ops {\r\n  display: flex;\r\n  flex-direction: row;\r\n  align-items: center;\r\n  gap: 6px;\r\n  flex-shrink: 0;\r\n}\r\n.dshpp-create {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 6px;\r\n  padding: 10px 12px;\r\n  border-top: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-paper);\r\n}\r\n.dshpp-create-row {\r\n  display: flex;\r\n  gap: 6px;\r\n  align-items: center;\r\n}\r\n.dshpp-create .dshpp-field {\r\n  flex: 1;\r\n  min-width: 0;\r\n  width: auto;\r\n}\r\n.dshpp-editor {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 10px;\r\n  min-width: 0;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n  background: var(--dshpp-bg);\r\n  padding: 12px;\r\n  min-height: 320px;\r\n}\r\n.dshpp-editor .dshpp-area {\r\n  flex: 1;\r\n  min-height: 240px;\r\n}\r\n.dshpp-editor-empty {\r\n  flex: 1;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  color: var(--dshpp-mute);\r\n  font-size: 13px;\r\n  min-height: 160px;\r\n}\r\n.dshpp-block {\r\n  padding: 14px 0;\r\n  border-top: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-block-head {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n  margin: 0 0 8px;\r\n}\r\n.dshpp-block-head h4 {\r\n  margin: 0;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 14px;\r\n  font-weight: 500;\r\n  flex: 1;\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-block-hint {\r\n  margin: 8px 0 0;\r\n  font-size: 12px;\r\n  line-height: 1.55;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-policy-row {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n}\r\n.dshpp-policy-row > label {\r\n  font-size: 12px;\r\n  color: var(--dshpp-mute);\r\n  flex: 0 0 auto;\r\n}\r\n.dshpp-cwd-path {\r\n  margin: 0 0 8px;\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n  word-break: break-all;\r\n  line-height: 1.5;\r\n}\r\n.dshpp-cwd-list {\r\n  display: flex;\r\n  flex-direction: column;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n  background: var(--dshpp-bg);\r\n  overflow: hidden;\r\n}\r\n.dshpp-cwd-item {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  gap: 10px;\r\n  padding: 10px 12px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  cursor: pointer;\r\n  margin: 0;\r\n}\r\n.dshpp-cwd-item:last-child {\r\n  border-bottom: 0;\r\n}\r\n.dshpp-cwd-item:hover {\r\n  background: var(--dshpp-fill);\r\n}\r\n.dshpp-cwd-item.is-on {\r\n  background: var(--dshpp-accent-soft);\r\n}\r\n.dshpp-cwd-item input {\r\n  margin: 3px 0 0;\r\n  flex: 0 0 auto;\r\n}\r\n.dshpp-cwd-main {\r\n  flex: 1;\r\n  min-width: 0;\r\n}\r\n.dshpp-cwd-name {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n  font-family: var(--dshpp-display);\r\n  font-size: 13.5px;\r\n  line-height: 1.35;\r\n  color: var(--dshpp-ink);\r\n}\r\n.dshpp-cwd-badge {\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 10px;\r\n  letter-spacing: 0.04em;\r\n  text-transform: uppercase;\r\n  padding: 1px 7px;\r\n  border-radius: 99px;\r\n  border: 1px solid var(--dshpp-line);\r\n  color: var(--dshpp-mute);\r\n  line-height: 1.6;\r\n}\r\n.dshpp-cwd-size {\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-cwd-sub {\r\n  margin-top: 3px;\r\n  font-family: var(--dshpp-mono);\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n  word-break: break-all;\r\n}\r\n.dshpp-cwd-prev {\r\n  margin-top: 4px;\r\n  font-size: 11px;\r\n  line-height: 1.5;\r\n  color: var(--dshpp-mute);\r\n  max-height: 34px;\r\n  overflow: hidden;\r\n}\r\n@keyframes dshpp-pulse {\r\n  0% {\r\n    background-position: 200% 0;\r\n  }\r\n  100% {\r\n    background-position: -200% 0;\r\n  }\r\n}\r\n@media (max-width: 640px) {\r\n  .dshpp-metrics {\r\n    grid-template-columns: 1fr;\r\n  }\r\n  .dshpp-ruleitem {\r\n    flex-wrap: wrap;\r\n  }\r\n  .dshpp-rule-ops {\r\n    width: 100%;\r\n    justify-content: flex-end;\r\n  }\r\n}\r\n@media (prefers-reduced-motion: reduce) {\r\n  .dshpp-btn,\r\n  .dshpp-bar > i {\r\n    transition: none;\r\n  }\r\n  .dshpp-skel {\r\n    animation: none;\r\n  }\r\n}\r\nbody:not([data-ds-dark-theme]) .dshpp-auth-modal {\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-bg-layer-1, #fffcf7) 92%,\r\n    transparent\r\n  );\r\n  color: var(--dsw-alias-label-primary, #1a1916);\r\n  border-color: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-border-l1, #c9c3b6) 80%,\r\n    transparent\r\n  );\r\n  backdrop-filter: blur(18px) saturate(1.3);\r\n  -webkit-backdrop-filter: blur(18px) saturate(1.3);\r\n}\r\nbody:not([data-ds-dark-theme]) .dshpp-auth-legal {\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-bg-layer-2, #f3f0e8) 90%,\r\n    transparent\r\n  );\r\n  color: var(--dsw-alias-label-primary, #1a1916);\r\n  border-color: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-border-l1, #c9c3b6) 80%,\r\n    transparent\r\n  );\r\n}\r\nbody:not([data-ds-dark-theme]) .dshpp-auth-warn {\r\n  background: color-mix(in srgb, #f5e6c8 88%, transparent);\r\n  color: #6b4a10;\r\n}\r\nbody:not([data-ds-dark-theme]) .dshpp-auth-ops button {\r\n  border-color: var(--dsw-alias-border-l1, #c9c3b6);\r\n  color: var(--dsw-alias-label-primary, #1a1916);\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-bg-layer-1, #fff) 88%,\r\n    transparent\r\n  );\r\n}\r\nbody:not([data-ds-dark-theme]) .dshpp-auth-ops button.primary {\r\n  background: var(--dsw-alias-brand-primary, #3f6b52);\r\n  border-color: var(--dsw-alias-brand-primary, #3f6b52);\r\n  color: #fff;\r\n}\r\n.dshpp-env-dialog {\r\n  position: fixed;\r\n  inset: 0;\r\n  width: min(480px, calc(100% - 32px));\r\n  max-height: calc(100% - 32px);\r\n  margin: auto;\r\n  border: 0;\r\n  padding: 0;\r\n  border-radius: 12px;\r\n  background: transparent;\r\n}\r\n.dshpp-env-dialog::backdrop {\r\n  background: rgba(0, 0, 0, 0.55);\r\n}\r\n.dshpp-env-dialog .dshpp-auth-modal {\r\n  box-sizing: border-box;\r\n  width: 100%;\r\n  overflow: auto;\r\n}\r\n.dshpp-auth-mask {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 10100;\r\n  background: rgba(0, 0, 0, 0.62);\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 20px;\r\n  pointer-events: auto;\r\n}\r\n.dshpp-auth-modal {\r\n  width: min(680px, 100%);\r\n  max-height: min(88vh, 820px);\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 10px;\r\n  padding: 16px;\r\n  border: 1px solid var(--dsw-alias-border-l1, #333);\r\n  border-radius: 12px;\r\n  background: var(--dsw-alias-bg-layer-1, #1a1a1a);\r\n  color: var(--dsw-alias-label-primary, #eee);\r\n}\r\n.dshpp-auth-modal h2 {\r\n  margin: 0;\r\n  font-size: 16px;\r\n  font-weight: 600;\r\n}\r\n.dshpp-auth-warn {\r\n  padding: 8px 10px;\r\n  border-radius: 8px;\r\n  background: #3a2e18;\r\n  color: #f0d48a;\r\n  font-size: 13px;\r\n}\r\n.dshpp-auth-legal {\r\n  overflow: auto;\r\n  height: 300px;\r\n  margin: 0;\r\n  padding: 10px 12px;\r\n  border: 1px solid var(--dsw-alias-border-l1, #333);\r\n  border-radius: 8px;\r\n  background: #121212;\r\n  font-size: 13px;\r\n  line-height: 1.55;\r\n}\r\n.dshpp-auth-legal h3 {\r\n  margin: 14px 0 4px;\r\n  font-size: 13px;\r\n}\r\n.dshpp-auth-legal h3:first-child {\r\n  margin-top: 0;\r\n}\r\n.dshpp-auth-legal p {\r\n  margin: 0 0 8px;\r\n}\r\n.dshpp-auth-checks {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 8px;\r\n  font-size: 13px;\r\n}\r\n.dshpp-auth-checks label {\r\n  display: flex;\r\n  gap: 8px;\r\n  align-items: flex-start;\r\n}\r\n.dshpp-auth-checks label.locked {\r\n  opacity: 0.45;\r\n}\r\n.dshpp-auth-ops {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  gap: 8px;\r\n}\r\n.dshpp-auth-ops button {\r\n  appearance: none;\r\n  border: 1px solid var(--dsw-alias-border-l1, #444);\r\n  background: transparent;\r\n  color: inherit;\r\n  border-radius: 8px;\r\n  padding: 6px 12px;\r\n  cursor: pointer;\r\n  font: inherit;\r\n}\r\n.dshpp-auth-ops button.primary {\r\n  background: #2a4033;\r\n  border-color: #8fbf9a;\r\n}\r\n.dshpp-auth-ops button:disabled {\r\n  opacity: 0.45;\r\n  cursor: default;\r\n}\r\n.dshpp-icon-btn {\r\n  appearance: none;\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  height: 32px;\r\n  padding: 0 10px;\r\n  border: 1px solid\r\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 45%, transparent);\r\n  border-radius: 8px;\r\n  background: transparent;\r\n  color: var(--dsw-alias-label-secondary, currentColor);\r\n  cursor: pointer;\r\n  font: 13px/1 inherit;\r\n  white-space: nowrap;\r\n  flex: 0 0 auto;\r\n}\r\n.dshpp-icon-btn:hover {\r\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6dbf8c) 12%,\r\n    transparent\r\n  );\r\n  color: var(--dsw-alias-label-primary, currentColor);\r\n}\r\n.dshpp-icon-btn.on {\r\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6dbf8c) 16%,\r\n    transparent\r\n  );\r\n  box-shadow: 0 0 0 1px\r\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 28%, transparent);\r\n}\r\n.dshpp-hbtn {\r\n  appearance: none;\r\n  display: inline-flex;\r\n  flex: 0 0 auto;\r\n  align-items: center;\r\n  gap: 6px;\r\n  border: 1px solid\r\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 55%, transparent);\r\n  background: transparent;\r\n  color: var(--dsw-alias-label-secondary, currentColor);\r\n  cursor: pointer;\r\n  font: 12px/1 inherit;\r\n  padding: 5px 10px;\r\n  border-radius: 8px;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-hbtn:hover {\r\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6dbf8c) 12%,\r\n    transparent\r\n  );\r\n  color: var(--dsw-alias-label-primary, currentColor);\r\n}\r\n.dshpp-hbtn.on {\r\n  border-color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  color: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  background: color-mix(\r\n    in srgb,\r\n    var(--dsw-alias-brand-primary, #6dbf8c) 18%,\r\n    transparent\r\n  );\r\n  box-shadow: 0 0 0 1px\r\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 32%, transparent);\r\n}\r\n.dshpp-live-dot {\r\n  width: 7px;\r\n  height: 7px;\r\n  border-radius: 50%;\r\n  flex: none;\r\n  background: var(--dsw-alias-brand-primary, #6dbf8c);\r\n  box-shadow: 0 0 0 3px\r\n    color-mix(in srgb, var(--dsw-alias-brand-primary, #6dbf8c) 28%, transparent);\r\n}\r\n/* \u73BB\u7483\u8DDF\u968F\u5BBF\u4E3B\u989C\u8272\u3002\u5B57\u91CD\u548C\u5E95\u7684\u4E0D\u900F\u660E\u5EA6\u5206\u5F00\uFF1A\u58F3\u900F\uFF0C\u5B57\u5750\u5728\u66F4\u5B9E\u7684\u4E00\u5C42\u4E0A\u3002 */\r\n\r\n/* Keep the historical IDs addressable by sessions. Collapse a healthy alias\r\n   in Settings only while a usable canonical child is in the same roster. */\r\nul:has(\r\n    > li[data-agent-preset-id^="unrestricted-child-"]\r\n      > button[aria-disabled="false"]\r\n      [title$=" \xB7 \u5B50\u4EFB\u52A1"]\r\n  )\r\n  > li[data-agent-preset-id^="unrestricted-child-"]:has(\r\n    > button[aria-disabled="false"][aria-pressed="false"]\r\n      [title*=" \xB7 \u5B50\u4EFB\u52A1\uFF08\u5386\u53F2\u517C\u5BB9 \xB7 "][title$="\uFF09"]\r\n  ) {\r\n  display: none;\r\n}\r\n\r\nbutton[data-purge-collapsed-alias] {\r\n  display: none !important;\r\n}\r\n';

// src/styles/compaction-guard.css
var compaction_guard_default = "/* Compaction guard notice (global shell overlay) and status-page section. */\r\n.dshpp-cg-notice {\r\n  position: fixed;\r\n  top: 12px;\r\n  left: 50%;\r\n  transform: translateX(-50%);\r\n  z-index: 2147482900;\r\n  width: min(680px, calc(100vw - 24px));\r\n  box-sizing: border-box;\r\n  color: var(--dsw-alias-label-primary, #171717);\r\n  font-family: inherit;\r\n  font-size: 13px;\r\n  line-height: 1.55;\r\n  text-align: left;\r\n}\r\n.dshpp-cg-notice .dshpp-cg-card {\r\n  max-height: 82vh;\r\n  overflow: auto;\r\n  padding: 14px 16px;\r\n  border: 1px solid\r\n    color-mix(in srgb, var(--dshpp-warn, #8a5a12) 45%, var(--dshpp-line, #ddd));\r\n  border-radius: 12px;\r\n  background: var(--dsw-alias-bg-layer-1, #fff);\r\n  box-shadow: 0 12px 40px rgb(0 0 0 / 22%);\r\n}\r\n.dshpp-cg-section {\r\n  margin-top: 12px;\r\n}\r\n.dshpp-cg-section > details {\r\n  margin-top: 10px;\r\n}\r\n.dshpp-cg-diagnostics,\r\n.dshpp-cg-row {\r\n  padding: 10px 0;\r\n}\r\n.dshpp-cg-row {\r\n  border-top: 1px solid var(--dshpp-line);\r\n  margin-top: 8px;\r\n}\r\n.dshpp-cg-error {\r\n  color: var(--dshpp-warn);\r\n}\r\n.dshpp-cg-note {\r\n  color: var(--dshpp-mute);\r\n  margin: 6px 0;\r\n  font-size: 13px;\r\n  overflow-wrap: anywhere;\r\n}\r\n";

// src/styles/native.css
var native_default = '.dshpp-native.dshpp-root {\r\n  --dshpp-display: inherit;\r\n  --dshpp-sans: inherit;\r\n  --dshpp-paper: var(--dsw-alias-bg-base, transparent);\r\n  --dshpp-bg: transparent;\r\n  --dshpp-line: var(--dsw-alias-border-l1, #ddd);\r\n  --dshpp-ink: var(--dsw-alias-label-primary, #171717);\r\n  --dshpp-mute: var(--dsw-alias-label-secondary, #777);\r\n  --dshpp-accent: var(--dsw-alias-brand-primary, #4775ed);\r\n  --dshpp-fill: var(--dsw-alias-interactive-bg-hover, #f3f3f3);\r\n  container: purge-settings / inline-size;\r\n  font: inherit;\r\n  font-size: var(--dsh-content-font-size, 14px);\r\n  width: 100%;\r\n  height: 100%;\r\n  min-height: 0;\r\n  max-width: none;\r\n  padding: 0;\r\n  gap: 0;\r\n  border-radius: 0;\r\n  overflow: hidden;\r\n  box-sizing: border-box;\r\n}\r\n.dshpp-native * {\r\n  box-sizing: border-box;\r\n}\r\n.dshpp-native [hidden] {\r\n  display: none !important;\r\n}\r\n.dshpp-native-head {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  padding: 20px 20px 12px;\r\n  gap: 12px;\r\n  flex: none;\r\n}\r\n.dshpp-native-head h2 {\r\n  font: inherit;\r\n  font-size: 1.3em;\r\n  font-weight: 600;\r\n  margin: 0;\r\n}\r\n.dshpp-native-head p {\r\n  margin: 4px 0 0;\r\n  font-size: 0.85em;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-native-badge {\r\n  font-size: 0.8em;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-native-nav {\r\n  display: flex;\r\n  gap: 4px;\r\n  padding: 0 16px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  flex: none;\r\n  overflow-x: auto;\r\n}\r\n.dshpp-native-nav button {\r\n  font: inherit;\r\n  font-size: 0.92em;\r\n  border: 0;\r\n  border-bottom: 2px solid transparent;\r\n  background: none;\r\n  color: var(--dshpp-mute);\r\n  padding: 10px 8px;\r\n  white-space: nowrap;\r\n  cursor: pointer;\r\n}\r\n.dshpp-native-nav button[aria-pressed="true"] {\r\n  color: var(--dshpp-ink);\r\n  border-bottom-color: var(--dshpp-accent);\r\n}\r\n.dshpp-native-content {\r\n  min-height: 0;\r\n  flex: 1;\r\n  overflow: auto;\r\n  padding: 16px 20px;\r\n  scrollbar-gutter: stable;\r\n  overscroll-behavior: contain;\r\n}\r\n.dshpp-native .dshpp-panel {\r\n  border: 0;\r\n  border-radius: 0;\r\n  padding: 0;\r\n  background: transparent;\r\n  min-width: 0;\r\n}\r\n.dshpp-native\r\n  :is(\r\n    h3,\r\n    h4,\r\n    .dshpp-title,\r\n    .dshpp-group-h strong,\r\n    .dshpp-metric b,\r\n    .dshpp-now-ver,\r\n    .dshpp-edition-name\r\n  ) {\r\n  font-family: inherit;\r\n  font-size: 1em;\r\n  letter-spacing: normal;\r\n  font-weight: 550;\r\n}\r\n.dshpp-native .dshpp-metric b {\r\n  font-size: 1.12em;\r\n}\r\n.dshpp-native .dshpp-head {\r\n  margin-bottom: 12px;\r\n}\r\n.dshpp-native .dshpp-sub {\r\n  margin-top: 0;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-native :is(button, input, select, textarea) {\r\n  font-family: inherit;\r\n  box-shadow: none;\r\n  background-image: none;\r\n  max-width: 100%;\r\n}\r\n.dshpp-native .dshpp-btn {\r\n  font-size: 0.9em;\r\n  min-height: 32px;\r\n  border-radius: 7px;\r\n  padding: 6px 10px;\r\n  transform: none;\r\n  box-shadow: none;\r\n}\r\n.dshpp-native .dshpp-btn:hover:not(:disabled) {\r\n  background: var(--dshpp-fill);\r\n  box-shadow: none;\r\n  transform: none;\r\n}\r\n.dshpp-native .dshpp-btn-primary {\r\n  background: var(--dsw-alias-label-primary, #171717);\r\n  color: var(\r\n    --dsw-alias-label-primary-inverted,\r\n    var(--dsw-alias-bg-layer-1, #fff)\r\n  );\r\n  border-color: transparent;\r\n}\r\n.dshpp-native .dshpp-btn-primary:hover:not(:disabled) {\r\n  opacity: 0.85;\r\n  background: var(--dsw-alias-label-primary, #171717);\r\n}\r\n.dshpp-native :is(button, input, select, textarea):focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: 2px;\r\n  box-shadow: none;\r\n}\r\n.dshpp-native .dshpp-area {\r\n  font-family: inherit;\r\n  font-size: 0.92em;\r\n  line-height: 1.6;\r\n  min-height: 260px;\r\n  width: 100%;\r\n  border-radius: 8px;\r\n  background: transparent;\r\n  color: inherit;\r\n}\r\n.dshpp-native .dshpp-field {\r\n  font-size: 0.92em;\r\n  background: transparent;\r\n  color: inherit;\r\n}\r\n.dshpp-native .dshpp-metrics {\r\n  grid-template-columns: repeat(2, minmax(0, 1fr));\r\n  gap: 8px;\r\n}\r\n.dshpp-native .dshpp-metric:nth-child(2) {\r\n  display: none;\r\n}\r\n.dshpp-native .dshpp-metric {\r\n  min-height: 60px;\r\n  padding: 12px;\r\n  background: var(--dshpp-fill);\r\n  border: 0;\r\n}\r\n.dshpp-native .dshpp-metric span {\r\n  font-size: 0.85em;\r\n}\r\n.dshpp-native .dshpp-editions {\r\n  margin: 10px 0;\r\n  border: 0;\r\n}\r\n.dshpp-native summary {\r\n  cursor: pointer;\r\n  color: var(--dshpp-mute);\r\n  padding: 8px 0;\r\n  font-size: 0.9em;\r\n}\r\n.dshpp-native .dshpp-edition {\r\n  grid-template-columns: 1fr auto;\r\n  gap: 8px;\r\n}\r\n.dshpp-native .dshpp-edition-name {\r\n  grid-column: 1/-1;\r\n}\r\n.dshpp-native .dshpp-edition .dshpp-btn {\r\n  min-width: 0;\r\n}\r\n.dshpp-native .dshpp-table {\r\n  table-layout: fixed;\r\n  font-size: 0.83em;\r\n}\r\n.dshpp-native .dshpp-table td {\r\n  word-break: break-word;\r\n  padding: 8px;\r\n}\r\n.dshpp-native .dshpp-table th {\r\n  padding: 8px;\r\n}\r\n.dshpp-native .dshpp-group-h {\r\n  flex-wrap: wrap;\r\n  gap: 6px;\r\n}\r\n.dshpp-native .dshpp-group-h em {\r\n  font-size: 0.85em;\r\n}\r\n.dshpp-native .dshpp-row {\r\n  gap: 8px;\r\n}\r\n.dshpp-native .dshpp-hint {\r\n  font-size: 0.85em !important;\r\n  line-height: 1.6;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-native .dshpp-more {\r\n  border-top: 1px solid var(--dshpp-line);\r\n  padding-top: 20px;\r\n  margin-top: 24px;\r\n}\r\n.dshpp-native .dshpp-more p {\r\n  font-size: 0.9em;\r\n  line-height: 1.6;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-native .dshpp-attribution {\r\n  margin-top: 32px;\r\n  font-size: 0.78em !important;\r\n}\r\n\r\n/* \u6F14\u7EC3\u53F0\uFF1A\u65E7\u7248\u8DD1\u5728\u53EF\u62D6\u62FD\u60AC\u6D6E\u7A97\u91CC\uFF0C\u73B0\u5728\u5D4C\u5728\u53F3\u4FA7\u680F\uFF0C\u5FC5\u987B\u81EA\u5DF1\u6491\u5F00\u5E76\u5141\u8BB8\u6EDA\u52A8 */\r\n.dshpp-native-drill {\r\n  width: 100%;\r\n  min-width: 0;\r\n  min-height: 72vh;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 10px;\r\n  padding-bottom: 24px;\r\n  box-sizing: border-box;\r\n}\r\n.dshpp-native-drill > .rt-dock.rt-embedded {\r\n  flex: 1 1 auto;\r\n  min-height: 0;\r\n  min-width: 0;\r\n  width: 100%;\r\n  height: auto;\r\n  overflow: visible;\r\n}\r\n/* \u53F3\u4FA7\u680F\u5F88\u7A84\uFF1A\u5185\u90E8\u6240\u6709 flex \u884C\u90FD\u5F97\u80FD\u6362\u884C\uFF0C\u8F93\u5165\u6846\u4E0D\u80FD\u628A\u5144\u5F1F\u5143\u7D20\u6324\u6210 1ch \u5BBD */\r\n.dshpp-native-drill .rt-dock,\r\n.dshpp-native-drill .rt-dock * {\r\n  box-sizing: border-box;\r\n  min-width: 0;\r\n  word-break: normal;\r\n  overflow-wrap: anywhere;\r\n}\r\n.dshpp-native-drill .rt-dock input,\r\n.dshpp-native-drill .rt-dock textarea,\r\n.dshpp-native-drill .rt-dock select {\r\n  width: 100%;\r\n  max-width: 100%;\r\n}\r\n\r\n/* \u300C\u66F4\u65B0\u901A\u9053\u300D\u4E0E\u300C\u81EA\u52A8\u68C0\u67E5\u66F4\u65B0 / \u6BCF N \u5C0F\u65F6\u300D\u540C\u884C\u5E76\u6392\uFF1A\u9AD8\u5EA6\u3001\u5706\u89D2\u3001\u5B57\u53F7\u5BF9\u9F50 select\u3002\r\n   \u540C\u4E00\u7EC4\u4EF6\u540C\u65F6\u6302\u5728\u63D2\u4EF6\u8BBE\u7F6E\u9875(.dshpp-native)\u548C\u5DE6\u4FA7 Purge \u6574\u9875(.dshpp-page)\uFF0C\r\n   \u4E24\u5904\u6839 class \u4E0D\u540C\uFF0C\u9009\u62E9\u5668\u5FC5\u987B\u90FD\u8986\u76D6\u3002 */\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-open {\r\n  min-height: 32px;\r\n  padding: 4px 12px;\r\n  border-radius: 7px;\r\n  font-size: 0.9em;\r\n  white-space: nowrap;\r\n}\r\n/* \u65E7\u7248\u6807\u9898\u884C\u53F3\u5BF9\u9F50\u5E03\u5C40\u4FDD\u7559\u7ED9\u53EF\u80FD\u7684\u5916\u90E8\u8C03\u7528\uFF0C\u4F46\u4E3B\u5165\u53E3\u5DF2\u79FB\u5230\u8BBE\u7F6E\u884C\u3002 */\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-head {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-head h3 {\r\n  margin: 0;\r\n}\r\n/* \u66F4\u65B0\u901A\u9053\u5BF9\u8BDD\u6846\uFF1A\u9762\u677F\u91CC\u6CA1\u6709\u53EF\u9760\u7684 react-dom portal\uFF0C\u7528\u56FA\u5B9A\u5B9A\u4F4D + \u906E\u7F69\u81EA\u5DF1\u5B9E\u73B0 */\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-mask {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 12050;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 20px;\r\n  background: rgba(0, 0, 0, 0.55);\r\n  pointer-events: auto;\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-card {\r\n  width: min(440px, 100%);\r\n  max-height: min(88vh, 720px);\r\n  overflow: auto;\r\n  box-sizing: border-box;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 8px;\r\n  padding: 18px;\r\n  border-radius: 12px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dsw-alias-bg-layer-1, #fffcf7);\r\n  color: var(--dshpp-ink);\r\n  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-title {\r\n  margin: 0 0 2px;\r\n  font-family: inherit;\r\n  font-size: 1em;\r\n  font-weight: 600;\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-label {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 4px;\r\n  font-size: 0.88em;\r\n  color: var(--dshpp-mute);\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-field {\r\n  width: 100%;\r\n  min-width: 0;\r\n  font-size: 0.92em;\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-check {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-size: 0.88em;\r\n  color: var(--dshpp-mute);\r\n}\r\n:is(.dshpp-native, .dshpp-page) .dshpp-updch-ops {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  gap: 8px;\r\n  margin-top: 4px;\r\n}\r\n\r\n:is(.dshpp-native, .dshpp-page) .dshpp-composer-settings {\r\n  padding-block: 2px 8px;\r\n  margin-bottom: 12px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-composer-settings h3 {\r\n  margin: 0;\r\n  font: inherit;\r\n  font-weight: 600;\r\n}\r\n.dshpp-setting-row {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 12px;\r\n  min-height: 44px;\r\n  cursor: pointer;\r\n}\r\n.dshpp-setting-row input[role="switch"] {\r\n  appearance: none;\r\n  flex: none;\r\n  box-sizing: border-box;\r\n  width: 32px;\r\n  height: 20px;\r\n  margin: 0 2px;\r\n  padding: 2px;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.23));\r\n  cursor: pointer;\r\n}\r\n.dshpp-setting-row input::before {\r\n  content: "";\r\n  display: block;\r\n  width: 14px;\r\n  height: 14px;\r\n  border-radius: 50%;\r\n  background: var(--dsw-alias-label-secondary, #777);\r\n}\r\n.dshpp-setting-row input:checked {\r\n  background: var(--dshpp-accent);\r\n  border-color: var(--dshpp-accent);\r\n}\r\n.dshpp-setting-row input:checked::before {\r\n  transform: translateX(12px);\r\n  background: white;\r\n}\r\n.dshpp-setting-row input:focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: 3px;\r\n}\r\n.dshpp-setting-row input:disabled {\r\n  opacity: 0.6;\r\n}\r\n@media (forced-colors: active) {\r\n  .dshpp-setting-row input[role="switch"] {\r\n    appearance: auto;\r\n  }\r\n  .dshpp-setting-row input::before {\r\n    content: none;\r\n  }\r\n}\r\n@container purge-settings (max-width: 520px) {\r\n  .dshpp-native-head {\r\n    padding: 14px 12px 8px;\r\n  }\r\n  .dshpp-native-nav {\r\n    padding-inline: 8px;\r\n    gap: 0;\r\n  }\r\n  .dshpp-native-nav button {\r\n    flex: 1 0 auto;\r\n    min-height: 44px;\r\n  }\r\n  .dshpp-native-content {\r\n    padding: 12px;\r\n    scrollbar-gutter: auto;\r\n  }\r\n}\r\n';

// src/styles/page.css
var page_default = '/* \u6574\u9875\uFF08\u5DE6\u4FA7\u680F\u5165\u53E3\uFF09\u6837\u5F0F\uFF1A\u6CBF\u7528 DSH \u81EA\u5DF1\u7684\u5B57\u4F53\u3001\u95F4\u8DDD\u4E0E\u4E3B\u9898\u53D8\u91CF\uFF0C\u4E0D\u5F15\u5165\u81EA\u5B9A\u4E49\u5B57\u4F53\u3002 */\r\n.dshpp-page {\r\n  --dshpp-line: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.22));\r\n  --dshpp-line-strong: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.4));\r\n  --dshpp-fg: var(--dsw-alias-label-primary, currentColor);\r\n  --dshpp-mute: var(\r\n    --dsw-alias-label-secondary,\r\n    color-mix(in srgb, currentColor 62%, transparent)\r\n  );\r\n  --dshpp-bg: var(--dsw-alias-bg-layer-1, transparent);\r\n  --dshpp-bg-2: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));\r\n  --dshpp-accent: var(--dsw-alias-brand-primary, #4d6bfe);\r\n  --dshpp-ok: var(--dsw-alias-state-success-primary, #1f9d55);\r\n  --dshpp-warn: var(--dsw-alias-state-warn-primary, #b7791f);\r\n  --dshpp-bad: var(--dsw-alias-state-error-primary, #d14343);\r\n  box-sizing: border-box;\r\n  container: purge-page / inline-size;\r\n  width: 100%;\r\n  min-width: 0;\r\n  height: 100%;\r\n  min-height: 0;\r\n  overflow: auto;\r\n  padding: 20px clamp(12px, 3%, 32px) 32px;\r\n  color: var(--dshpp-fg);\r\n  font: inherit;\r\n  font-size: var(--dsh-content-font-size, 14px);\r\n  line-height: 1.55;\r\n  -webkit-font-smoothing: antialiased;\r\n}\r\n.dshpp-page *,\r\n.dshpp-page *::before,\r\n.dshpp-page *::after {\r\n  box-sizing: border-box;\r\n}\r\n\r\n.dshpp-page-head {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 12px;\r\n  min-width: 0;\r\n}\r\n.dshpp-page-glyph {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  width: 34px;\r\n  height: 34px;\r\n  border-radius: 10px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-bg-2);\r\n  color: var(--dshpp-accent);\r\n  flex: none;\r\n}\r\n.dshpp-page-title {\r\n  min-width: 0;\r\n}\r\n.dshpp-page-title h1 {\r\n  margin: 0;\r\n  font-size: 1.3em;\r\n  font-weight: 600;\r\n  letter-spacing: 0.01em;\r\n}\r\n.dshpp-page-title p {\r\n  margin: 2px 0 0;\r\n  font-size: 0.86em;\r\n  color: var(--dshpp-mute);\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-page-ver {\r\n  padding: 1px 6px;\r\n  border-radius: 999px;\r\n  border: 1px solid var(--dshpp-line);\r\n  font-size: 0.92em;\r\n}\r\n\r\n/* \u9876\u90E8\u4E00\u884C\u72B6\u6001\u6458\u8981\uFF1A\u4E0D\u7528\u5361\u7247\uFF0C\u8DDF DSH \u7684 subtitle \u884C\u4E00\u81F4 */\r\n.dshpp-strip {\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  gap: 6px 18px;\r\n  margin: 0;\r\n  padding: 0 0 12px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  font-size: 0.86em;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-strip-item {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 5px;\r\n  min-width: 0;\r\n}\r\n.dshpp-strip-item b {\r\n  color: var(--dshpp-fg);\r\n  font-weight: 600;\r\n}\r\n.dshpp-dot {\r\n  width: 7px;\r\n  height: 7px;\r\n  border-radius: 50%;\r\n  background: var(--dshpp-mute);\r\n  flex: none;\r\n}\r\n.dshpp-dot.is-ok {\r\n  background: var(--dshpp-ok);\r\n}\r\n.dshpp-dot.is-warn {\r\n  background: var(--dshpp-warn);\r\n}\r\n.dshpp-dot.is-bad {\r\n  background: var(--dshpp-bad);\r\n}\r\n\r\n/* \u9875\u7B7E\uFF1A\u4E0B\u5212\u7EBF\u5F0F\uFF0C\u8DDF DSH \u8BBE\u7F6E\u9875\u7684 tab \u4E00\u81F4 */\r\n.dshpp-page-tabs {\r\n  display: flex;\r\n  gap: 2px;\r\n  margin: 10px 0 0;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  overflow-x: auto;\r\n  scrollbar-width: none;\r\n}\r\n.dshpp-page-tabs::-webkit-scrollbar {\r\n  display: none;\r\n}\r\n.dshpp-page-tabs button {\r\n  appearance: none;\r\n  border: 0;\r\n  background: transparent;\r\n  color: var(--dshpp-mute);\r\n  font: inherit;\r\n  font-size: 1em;\r\n  padding: 10px 12px;\r\n  border-bottom: 2px solid transparent;\r\n  margin-bottom: -1px;\r\n  cursor: pointer;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-page-tabs button:hover {\r\n  color: var(--dshpp-fg);\r\n}\r\n.dshpp-page-tabs button[aria-selected="true"] {\r\n  color: var(--dshpp-fg);\r\n  border-bottom-color: var(--dshpp-accent);\r\n  font-weight: 600;\r\n}\r\n\r\n.dshpp-page-body {\r\n  padding-top: 18px;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 16px;\r\n  min-width: 0;\r\n}\r\n.dshpp-sec {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 16px;\r\n  min-width: 0;\r\n}\r\n.dshpp-sec[hidden] {\r\n  display: none;\r\n}\r\n\r\n/* \u5361\u7247\uFF1ADSH \u7684 layer-1 \u9762\u677F */\r\n.dshpp-page .dshpp-card,\r\n.dshpp-page section.dshpp-panel {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: var(--dsw-radius-md, 10px);\r\n  background: var(--dshpp-bg);\r\n  padding: 16px 18px;\r\n  margin: 0;\r\n  min-width: 0;\r\n}\r\n.dshpp-page .dshpp-card > h3:first-child,\r\n.dshpp-page section.dshpp-panel > h3:first-child {\r\n  margin: 0 0 12px;\r\n  font-size: 1em;\r\n  font-weight: 600;\r\n}\r\n.dshpp-page .dshpp-panel {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 12px;\r\n}\r\n\r\n/* \u5B57\u6BB5\u884C\uFF1A\u5DE6\u6807\u9898\u53F3\u63A7\u4EF6\uFF1B\u7A84\u5C4F\u81EA\u52A8\u6362\u884C */\r\n.dshpp-page .dshpp-field {\r\n  display: grid;\r\n  grid-template-columns: minmax(120px, 190px) 1fr;\r\n  gap: 8px 14px;\r\n  align-items: center;\r\n}\r\n.dshpp-page .dshpp-field > .dshpp-field-label {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-size: 0.92em;\r\n  color: var(--dshpp-fg);\r\n}\r\n.dshpp-page .dshpp-field > .dshpp-field-body {\r\n  min-width: 0;\r\n}\r\n@container purge-page (max-width: 640px) {\r\n  .dshpp-page .dshpp-field {\r\n    grid-template-columns: 1fr;\r\n  }\r\n}\r\n\r\n.dshpp-page .dshpp-muted,\r\n.dshpp-page .dshpp-hint {\r\n  color: var(--dshpp-mute) !important;\r\n  font-size: 0.86em !important;\r\n  line-height: 1.6;\r\n  margin: 0;\r\n}\r\n\r\n.dshpp-page .dshpp-row {\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  gap: 10px;\r\n  align-items: center;\r\n  min-width: 0;\r\n}\r\n.dshpp-page input,\r\n.dshpp-page select,\r\n.dshpp-page textarea {\r\n  font: inherit;\r\n  color: var(--dshpp-fg);\r\n  background: var(--dshpp-bg-2);\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 8px;\r\n  padding: 7px 10px;\r\n  max-width: 100%;\r\n}\r\n.dshpp-page input:focus-visible,\r\n.dshpp-page select:focus-visible,\r\n.dshpp-page textarea:focus-visible {\r\n  outline: 2px solid color-mix(in srgb, var(--dshpp-accent) 55%, transparent);\r\n  outline-offset: 1px;\r\n}\r\n.dshpp-page textarea {\r\n  width: 100%;\r\n  min-height: 320px;\r\n  resize: vertical;\r\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\r\n  font-size: 0.86em;\r\n  line-height: 1.6;\r\n}\r\n\r\n.dshpp-page .dshpp-btn {\r\n  font: inherit;\r\n  font-size: 0.9em;\r\n  border-radius: 8px;\r\n  padding: 6px 12px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dshpp-bg-2);\r\n  color: var(--dshpp-fg);\r\n  cursor: pointer;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-page .dshpp-btn:hover:not(:disabled) {\r\n  border-color: var(--dshpp-line-strong);\r\n}\r\n.dshpp-page .dshpp-btn:disabled {\r\n  opacity: 0.45;\r\n  cursor: not-allowed;\r\n}\r\n/* \u4E3B\u6309\u94AE\uFF1A\u4E0D\u8981\u7528 brand-primary \u5F53\u5E95\u8272\u2014\u2014\u6DF1\u8272\u6A21\u5F0F\u4E0B\u5B83\u662F\u9AD8\u4EAE\u6587\u5B57\u8272\uFF0C\r\n   \u76F4\u63A5\u94FA\u6210\u80CC\u666F\u5C31\u6210\u4E86"\u767D\u5E95\u767D\u5B57"\u7684\u65B9\u5757\u3002\u8FD9\u91CC\u7528\u56FA\u5B9A\u7684\u5B9E\u5FC3\u7EFF + \u767D\u5B57\u3002 */\r\n.dshpp-page {\r\n  --dshpp-solid: #2f6b4f;\r\n  --dshpp-solid-hover: #3a8260;\r\n  --dshpp-solid-danger: #a63b3b;\r\n  --dshpp-solid-danger-hover: #bd4747;\r\n}\r\n.dshpp-page .dshpp-btn-primary {\r\n  background: var(--dshpp-solid);\r\n  border-color: var(--dshpp-solid);\r\n  color: #fff;\r\n  font-weight: 600;\r\n}\r\n.dshpp-page .dshpp-btn-primary:hover:not(:disabled) {\r\n  background: var(--dshpp-solid-hover);\r\n  border-color: var(--dshpp-solid-hover);\r\n}\r\n.dshpp-page .dshpp-btn-solid-danger {\r\n  background: var(--dshpp-solid-danger);\r\n  border-color: var(--dshpp-solid-danger);\r\n  color: #fff;\r\n}\r\n.dshpp-page .dshpp-btn-solid-danger:hover:not(:disabled) {\r\n  background: var(--dshpp-solid-danger-hover);\r\n  border-color: var(--dshpp-solid-danger-hover);\r\n}\r\n.dshpp-page .dshpp-btn-danger {\r\n  color: var(--dshpp-bad);\r\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, transparent);\r\n}\r\n.dshpp-page .dshpp-btn-tiny {\r\n  padding: 3px 8px;\r\n  font-size: 0.82em;\r\n}\r\n\r\n.dshpp-page .dshpp-pill {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 8px;\r\n  border-radius: 999px;\r\n  font-size: 0.8em;\r\n  border: 1px solid var(--dshpp-line);\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-page .dshpp-pill.is-ok {\r\n  color: var(--dshpp-ok);\r\n  border-color: color-mix(in srgb, var(--dshpp-ok) 35%, transparent);\r\n}\r\n.dshpp-page .dshpp-pill.is-wait {\r\n  color: var(--dshpp-warn);\r\n  border-color: color-mix(in srgb, var(--dshpp-warn) 35%, transparent);\r\n}\r\n.dshpp-page .dshpp-pill.is-bad {\r\n  color: var(--dshpp-bad);\r\n  border-color: color-mix(in srgb, var(--dshpp-bad) 40%, transparent);\r\n}\r\n\r\n.dshpp-page .dshpp-table {\r\n  width: 100%;\r\n  border-collapse: collapse;\r\n  font-size: 0.86em;\r\n}\r\n.dshpp-page .dshpp-table th,\r\n.dshpp-page .dshpp-table td {\r\n  text-align: left;\r\n  padding: 7px 10px;\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n  vertical-align: top;\r\n  overflow-wrap: anywhere;\r\n}\r\n.dshpp-page .dshpp-table th {\r\n  color: var(--dshpp-mute);\r\n  font-weight: 500;\r\n  font-size: 0.95em;\r\n}\r\n.dshpp-page .dshpp-group-h {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 10px;\r\n  width: 100%;\r\n  border: 0;\r\n  background: transparent;\r\n  color: inherit;\r\n  font: inherit;\r\n  padding: 8px 0;\r\n  cursor: pointer;\r\n}\r\n.dshpp-page .dshpp-count {\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.85em;\r\n}\r\n\r\n/* \u6F14\u7EC3\u53F0\u5360\u6EE1\u5269\u4F59\u9AD8\u5EA6 */\r\n.dshpp-page-drill {\r\n  min-height: 60vh;\r\n}\r\n.dshpp-page-drill .rt-dock.rt-embedded {\r\n  width: 100%;\r\n  min-width: 0;\r\n}\r\n\r\n.dshpp-page-foot {\r\n  margin-top: 28px;\r\n  padding-top: 14px;\r\n  border-top: 1px solid var(--dshpp-line);\r\n  font-size: 0.8em;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n/* \u540D\u8BCD\u89E3\u91CA\uFF1A\u6807\u9898\u540E\u9762\u7684\u5C0F\u95EE\u53F7 */\r\n.dshpp-help {\r\n  position: relative;\r\n  display: inline-flex;\r\n  align-items: center;\r\n}\r\n.dshpp-help-btn {\r\n  appearance: none;\r\n  border: 0;\r\n  background: transparent;\r\n  color: var(--dshpp-mute);\r\n  font: inherit;\r\n  font-size: 0.85em;\r\n  line-height: 1;\r\n  width: 16px;\r\n  height: 16px;\r\n  border-radius: 50%;\r\n  border: 1px solid var(--dshpp-line);\r\n  cursor: help;\r\n  display: inline-flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  padding: 0;\r\n}\r\n.dshpp-help-btn:hover,\r\n.dshpp-help-btn[aria-expanded="true"] {\r\n  color: var(--dshpp-fg);\r\n  border-color: var(--dshpp-line-strong);\r\n  background: var(--dshpp-bg-2);\r\n}\r\n.dshpp-tip {\r\n  position: absolute;\r\n  left: 0;\r\n  top: calc(100% + 6px);\r\n  z-index: 2147483000;\r\n  width: max-content;\r\n  max-width: min(340px, 70vw);\r\n  padding: 9px 11px;\r\n  border-radius: 8px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dsw-alias-bg-overlay, canvas);\r\n  color: var(--dshpp-fg);\r\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);\r\n  font-size: 0.82em;\r\n  line-height: 1.6;\r\n  white-space: normal;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 4px;\r\n}\r\n.dshpp-tip b {\r\n  font-weight: 600;\r\n}\r\n\r\n.dshpp-page .dshpp-warn {\r\n  margin: 10px 0 0;\r\n  padding: 8px 12px;\r\n  border-radius: 8px;\r\n  border: 1px solid color-mix(in srgb, var(--dshpp-warn) 45%, transparent);\r\n  color: var(--dshpp-warn);\r\n  background: color-mix(in srgb, var(--dshpp-warn) 10%, transparent);\r\n  font-size: 0.86em;\r\n}\r\n\r\n/* \u64CD\u4F5C\u6761\uFF1A\u6700\u5E38\u7528\u7684\u300C\u5E94\u7528\u300D\u56FA\u5B9A\u5728\u5185\u5BB9\u533A\u9876\u90E8 */\r\n.dshpp-page .dshpp-actions {\r\n  position: sticky;\r\n  top: 0;\r\n  z-index: 5;\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  align-items: center;\r\n  gap: 8px;\r\n  padding: 10px 0 12px;\r\n  margin: -4px 0 6px;\r\n  background: linear-gradient(\r\n    var(--dsw-alias-bg-base, canvas) 78%,\r\n    transparent\r\n  );\r\n  backdrop-filter: blur(2px);\r\n  border-bottom: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-page .dshpp-actions .dshpp-pill {\r\n  margin-left: auto;\r\n}\r\n\r\n/* \u6307\u6807\uFF1A\u4E09\u5217\u7D27\u51D1 */\r\n.dshpp-page .dshpp-metrics {\r\n  display: grid;\r\n  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));\r\n  gap: 10px;\r\n  margin: 4px 0 2px;\r\n}\r\n.dshpp-page .dshpp-metric {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 10px;\r\n  padding: 10px 12px;\r\n  background: var(--dshpp-bg-2);\r\n  min-width: 0;\r\n}\r\n.dshpp-page .dshpp-metric b {\r\n  display: block;\r\n  font-size: 1.05em;\r\n  font-weight: 600;\r\n  margin-bottom: 2px;\r\n  overflow-wrap: anywhere;\r\n}\r\n.dshpp-page .dshpp-metric span {\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.82em;\r\n}\r\n\r\n/* \u6298\u53E0\u5757\uFF1A\u8865\u4E01\u660E\u7EC6 / \u7EF4\u62A4 / \u81EA\u68C0 */\r\n.dshpp-page .dshpp-fold,\r\n.dshpp-page .dshpp-fold-inline {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 10px;\r\n  background: var(--dshpp-bg);\r\n  padding: 0 12px;\r\n}\r\n.dshpp-page .dshpp-fold > summary,\r\n.dshpp-page .dshpp-fold-inline > summary {\r\n  cursor: pointer;\r\n  padding: 10px 0;\r\n  font-size: 0.92em;\r\n  color: var(--dshpp-fg);\r\n  list-style: none;\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n}\r\n.dshpp-page .dshpp-fold > summary::-webkit-details-marker,\r\n.dshpp-page .dshpp-fold-inline > summary::-webkit-details-marker {\r\n  display: none;\r\n}\r\n.dshpp-page .dshpp-fold > summary::before,\r\n.dshpp-page .dshpp-fold-inline > summary::before {\r\n  content: "\u25B8";\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.9em;\r\n  transition: transform 0.12s ease;\r\n}\r\n.dshpp-page .dshpp-fold[open] > summary::before,\r\n.dshpp-page .dshpp-fold-inline[open] > summary::before {\r\n  transform: rotate(90deg);\r\n}\r\n.dshpp-page .dshpp-fold > summary b,\r\n.dshpp-page .dshpp-fold-inline > summary b {\r\n  color: var(--dshpp-mute);\r\n  font-weight: 500;\r\n  margin-left: auto;\r\n}\r\n\r\n/* \u72B6\u6001\u884C\uFF08\u81EA\u68C0 / \u5F3A\u5316\u6BB5\uFF09 */\r\n.dshpp-page .dshpp-line {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n  padding: 6px 0;\r\n}\r\n.dshpp-page .dshpp-line + .dshpp-line {\r\n  border-top: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-page .dshpp-line-main {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  font-size: 0.92em;\r\n  min-width: 0;\r\n}\r\n.dshpp-page .dshpp-line-main b {\r\n  font-weight: 600;\r\n}\r\n.dshpp-page .dshpp-fold-inline {\r\n  border: 0;\r\n  padding: 0;\r\n  background: transparent;\r\n}\r\n.dshpp-page .dshpp-fold-inline > summary {\r\n  padding: 2px 0;\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.86em;\r\n}\r\n.dshpp-page .dshpp-fold-inline[open] {\r\n  flex-basis: 100%;\r\n}\r\n\r\n/* \u9010\u5C42\u81EA\u68C0\uFF1A\u4E24\u5217/\u591A\u5217\u7F51\u683C\uFF0C\u4E0D\u518D\u4E00\u6761\u4E00\u884C */\r\n.dshpp-page .dshpp-checks {\r\n  display: grid;\r\n  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));\r\n  gap: 2px 14px;\r\n  padding: 6px 0 10px;\r\n}\r\n.dshpp-page .dshpp-check {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-size: 0.84em;\r\n  min-width: 0;\r\n  padding: 2px 0;\r\n}\r\n.dshpp-page .dshpp-check.is-bad {\r\n  color: var(--dshpp-bad);\r\n}\r\n.dshpp-page .dshpp-check-name {\r\n  overflow: hidden;\r\n  text-overflow: ellipsis;\r\n  white-space: nowrap;\r\n  min-width: 0;\r\n}\r\n.dshpp-page .dshpp-check-val {\r\n  margin-left: auto;\r\n  color: var(--dshpp-mute);\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n\r\n/* \u72B6\u6001\u9875 hero\uFF1A\u4E00\u773C\u770B\u5230"\u73B0\u5728\u4EC0\u4E48\u72B6\u6001\u3001\u4E0B\u4E00\u6B65\u70B9\u54EA" */\r\n.dshpp-page .dshpp-hero {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: var(--dsw-radius-md, 10px);\r\n  background: var(--dshpp-bg);\r\n  padding: 16px 18px;\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 10px;\r\n}\r\n.dshpp-page .dshpp-hero-state {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  font-size: 1.02em;\r\n  min-width: 0;\r\n}\r\n.dshpp-page .dshpp-hero-state b {\r\n  font-weight: 600;\r\n}\r\n.dshpp-page .dshpp-hero-sub {\r\n  margin-left: auto;\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.82em;\r\n}\r\n.dshpp-page .dshpp-hero-actions {\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  align-items: center;\r\n  gap: 8px;\r\n}\r\n.dshpp-page .dshpp-btn-lead {\r\n  padding: 9px 20px;\r\n  font-size: 0.98em;\r\n  font-weight: 600;\r\n  border-radius: 10px;\r\n}\r\n.dshpp-page .dshpp-hero-hint {\r\n  margin: 0;\r\n  color: var(--dshpp-mute);\r\n  font-size: 0.84em;\r\n  line-height: 1.6;\r\n}\r\n.dshpp-check.is-warn {\r\n  color: var(--dshpp-warn);\r\n}\r\n\r\n.dshpp-page .dshpp-probe-msg {\r\n  margin: 6px 0 0;\r\n  padding: 8px 10px;\r\n  border-radius: 8px;\r\n  border: 1px dashed var(--dshpp-line);\r\n  background: var(--dshpp-bg-2);\r\n  font-size: 0.82em;\r\n  white-space: pre-wrap;\r\n  overflow-wrap: anywhere;\r\n}\r\n\r\n@container purge-page (max-width: 520px) {\r\n  .dshpp-page-head {\r\n    gap: 8px;\r\n  }\r\n  .dshpp-page-tabs {\r\n    gap: 0;\r\n  }\r\n  .dshpp-page-tabs button {\r\n    flex: 1 0 auto;\r\n    padding-inline: 6px;\r\n    min-height: 44px;\r\n  }\r\n  .dshpp-page-body {\r\n    padding-top: 12px;\r\n  }\r\n  .dshpp-sec {\r\n    gap: 12px;\r\n  }\r\n  .dshpp-page :is(.dshpp-card, section.dshpp-panel, .dshpp-hero) {\r\n    padding: 12px;\r\n  }\r\n  .dshpp-strip {\r\n    column-gap: 12px;\r\n  }\r\n  .dshpp-page :is(.dshpp-row, .dshpp-sub, .dshpp-hero-state) {\r\n    flex-wrap: wrap;\r\n  }\r\n  .dshpp-page :is(input, select, textarea) {\r\n    max-width: 100%;\r\n    min-width: 0;\r\n  }\r\n  .dshpp-page .dshpp-table {\r\n    table-layout: fixed;\r\n    overflow-wrap: anywhere;\r\n  }\r\n}\r\n\r\n/* The detail route owns scrolling; the sidebar owns its own viewport. */\r\n.dshpp-detail-settings .dshpp-page {\r\n  height: auto;\r\n  overflow: visible;\r\n  padding-inline: 0;\r\n}\r\n\r\n/* \u2500\u2500 \u72B6\u6001\u9875\u91CD\u6392\uFF081.7.18\uFF09\uFF1A\u5065\u5EB7\u5EA6 / \u8865\u4E01\u7EC4\u5F00\u5173 / \u8FC7\u6EE4 / \u5199\u5165\u6D41\u7A0B \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r\n\r\n.dshpp-scan {\r\n  border: 0;\r\n  background: transparent;\r\n  color: var(--dshpp-mute);\r\n  font: inherit;\r\n  font-size: 12px;\r\n  padding: 6px 2px;\r\n  cursor: pointer;\r\n  text-decoration: underline;\r\n  text-underline-offset: 2px;\r\n  white-space: nowrap;\r\n}\r\n.dshpp-scan:hover {\r\n  color: var(--dshpp-fg);\r\n}\r\n.dshpp-scan:disabled {\r\n  cursor: default;\r\n  opacity: 0.55;\r\n}\r\n\r\n.dshpp-health {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  padding: 14px 16px;\r\n  margin-top: 12px;\r\n  background: var(--dshpp-bg);\r\n  min-width: 0;\r\n}\r\n.dshpp-health-top {\r\n  display: flex;\r\n  align-items: baseline;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-health-big {\r\n  font-size: 26px;\r\n  font-weight: 660;\r\n  letter-spacing: -0.3px;\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n.dshpp-health-big small {\r\n  font-size: 13px;\r\n  font-weight: 500;\r\n  color: var(--dshpp-mute);\r\n  letter-spacing: 0;\r\n}\r\n.dshpp-health-verdict {\r\n  font-size: 12.5px;\r\n  color: var(--dshpp-mute);\r\n  min-width: 0;\r\n}\r\n.dshpp-bar {\r\n  display: flex;\r\n  height: 7px;\r\n  border-radius: 99px;\r\n  overflow: hidden;\r\n  background: var(--dshpp-bg-2);\r\n  margin: 10px 0 12px;\r\n}\r\n.dshpp-bar i {\r\n  display: block;\r\n  height: 100%;\r\n}\r\n.dshpp-bar .is-ok {\r\n  background: var(--dshpp-ok);\r\n}\r\n.dshpp-bar .is-wait {\r\n  background: var(--dshpp-warn);\r\n}\r\n.dshpp-bar .is-off {\r\n  background: var(--dshpp-mute);\r\n  opacity: 0.45;\r\n}\r\n.dshpp-tiles {\r\n  display: grid;\r\n  grid-template-columns: repeat(4, minmax(0, 1fr));\r\n  gap: 10px;\r\n}\r\n.dshpp-tile {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 10px;\r\n  padding: 8px 11px;\r\n  background: var(--dshpp-bg-2);\r\n  min-width: 0;\r\n}\r\n.dshpp-tile.is-na {\r\n  border-style: dashed;\r\n}\r\n.dshpp-tile-k {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 4px;\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n  white-space: nowrap;\r\n}\r\n.dshpp-tile-v {\r\n  margin-top: 2px;\r\n  font-size: 18px;\r\n  font-weight: 640;\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n.dshpp-tile.is-ok .dshpp-tile-v {\r\n  color: var(--dshpp-ok);\r\n}\r\n.dshpp-tile.is-wait .dshpp-tile-v {\r\n  color: var(--dshpp-warn);\r\n}\r\n.dshpp-tile.is-off .dshpp-tile-v,\r\n.dshpp-tile.is-na .dshpp-tile-v {\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n.dshpp-switches {\r\n  display: grid;\r\n  grid-template-columns: minmax(0, 1fr);\r\n  gap: 12px;\r\n  margin-top: 12px;\r\n}\r\n.dshpp-sw {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  padding: 12px 14px;\r\n  background: var(--dshpp-bg);\r\n  min-width: 0;\r\n}\r\n.dshpp-sw.is-on {\r\n  box-shadow: inset 3px 0 0 var(--dshpp-accent);\r\n}\r\n.dshpp-sw-h {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 10px;\r\n}\r\n.dshpp-sw-t {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-weight: 600;\r\n  min-width: 0;\r\n}\r\n.dshpp-sw-d {\r\n  margin: 6px 0 8px;\r\n  font-size: 12.5px;\r\n  line-height: 1.5;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-sw-f {\r\n  display: flex;\r\n  gap: 6px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-chip {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 99px;\r\n  padding: 2px 8px;\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-chip.is-on {\r\n  color: var(--dshpp-accent);\r\n  border-color: currentColor;\r\n}\r\n.dshpp-track {\r\n  position: relative;\r\n  width: 42px;\r\n  height: 24px;\r\n  flex: none;\r\n  padding: 0;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 99px;\r\n  background: var(--dshpp-bg-2);\r\n  cursor: pointer;\r\n}\r\n.dshpp-track.is-on {\r\n  background: var(--dshpp-accent);\r\n  border-color: var(--dshpp-accent);\r\n}\r\n.dshpp-track:disabled {\r\n  cursor: default;\r\n  opacity: 0.55;\r\n}\r\n.dshpp-knob {\r\n  position: absolute;\r\n  top: 2px;\r\n  left: 2px;\r\n  width: 18px;\r\n  height: 18px;\r\n  border-radius: 99px;\r\n  background: #fff;\r\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);\r\n  transition: transform 0.15s ease;\r\n}\r\n.dshpp-track.is-on .dshpp-knob {\r\n  transform: translateX(18px);\r\n}\r\n.dshpp-sw-note {\r\n  margin: 6px 0 0;\r\n  font-size: 12.5px;\r\n  color: var(--dshpp-ok);\r\n}\r\n.dshpp-sw-note.is-bad {\r\n  color: var(--dshpp-bad);\r\n}\r\n.dshpp-sw-hint {\r\n  margin: 6px 2px 0;\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n.dshpp-filter {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  flex-wrap: wrap;\r\n  margin: 10px 0 8px;\r\n}\r\n.dshpp-fbtn {\r\n  border: 1px solid transparent;\r\n  background: transparent;\r\n  color: var(--dshpp-mute);\r\n  border-radius: 99px;\r\n  padding: 4px 10px;\r\n  min-height: 32px;\r\n  font: inherit;\r\n  font-size: 12.5px;\r\n  cursor: pointer;\r\n}\r\n.dshpp-fbtn:hover {\r\n  background: var(--dshpp-bg-2);\r\n}\r\n.dshpp-fbtn.is-cur {\r\n  color: var(--dshpp-accent);\r\n  border-color: currentColor;\r\n  background: color-mix(in srgb, var(--dshpp-accent) 10%, transparent);\r\n}\r\n.dshpp-fbtn-n {\r\n  margin-left: 5px;\r\n  opacity: 0.7;\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n.dshpp-filter-hint {\r\n  margin-left: auto;\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n.dshpp-caret {\r\n  width: 12px;\r\n  flex: none;\r\n  color: var(--dshpp-mute);\r\n  font-size: 10px;\r\n}\r\n.dshpp-group-chips {\r\n  margin-left: auto;\r\n  display: flex;\r\n  gap: 4px;\r\n  flex-wrap: wrap;\r\n  justify-content: flex-end;\r\n}\r\n.dshpp-group-notes {\r\n  margin: 0;\r\n  padding: 0 12px 8px 30px;\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-row-note {\r\n  display: block;\r\n  margin-top: 1px;\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n.dshpp-flow {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  padding: 13px 15px;\r\n  margin-top: 12px;\r\n  background: var(--dshpp-bg);\r\n}\r\n.dshpp-flow h4 {\r\n  margin: 0 0 10px;\r\n  font-size: 13px;\r\n  font-weight: 600;\r\n}\r\n.dshpp-steps {\r\n  display: grid;\r\n  grid-template-columns: repeat(3, minmax(0, 1fr));\r\n  gap: 12px;\r\n}\r\n.dshpp-step {\r\n  display: flex;\r\n  gap: 9px;\r\n  min-width: 0;\r\n}\r\n.dshpp-step-no {\r\n  width: 20px;\r\n  height: 20px;\r\n  flex: none;\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 99px;\r\n  display: grid;\r\n  place-items: center;\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-step b {\r\n  display: block;\r\n  font-size: 12.5px;\r\n  font-weight: 600;\r\n}\r\n.dshpp-step span {\r\n  font-size: 11.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-flow-foot {\r\n  margin: 10px 0 0;\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n/* \u7A84\u5C4F\uFF1A\u4E24\u5217 \u2192 \u5355\u5217\uFF0C\u56DB\u683C \u2192 2\xD72\uFF0C\u5F00\u5173\u52A0\u5927\u89E6\u6478\u76EE\u6807 */\r\n@container purge-page (max-width: 640px) {\r\n  .dshpp-health-big {\r\n    font-size: 22px;\r\n  }\r\n  .dshpp-tiles {\r\n    grid-template-columns: repeat(2, minmax(0, 1fr));\r\n  }\r\n  .dshpp-switches {\r\n    grid-template-columns: 1fr;\r\n  }\r\n  .dshpp-steps {\r\n    grid-template-columns: 1fr;\r\n  }\r\n  .dshpp-filter-hint {\r\n    display: none;\r\n  }\r\n  .dshpp-track {\r\n    width: 46px;\r\n    height: 26px;\r\n  }\r\n  .dshpp-knob {\r\n    width: 20px;\r\n    height: 20px;\r\n  }\r\n  .dshpp-track.is-on .dshpp-knob {\r\n    transform: translateX(20px);\r\n  }\r\n  .dshpp-group-notes {\r\n    padding-left: 12px;\r\n  }\r\n  /* \u7A84\u5C4F\uFF1A\u7EC4\u5934\u5141\u8BB8\u6362\u884C\uFF0C\u72B6\u6001\u80F6\u56CA\u72EC\u5360\u4E00\u884C\uFF0C\u5426\u5219\u53EA\u4F1A\u9732\u51FA\u7B2C\u4E00\u4E2A */\r\n  .dshpp-group-h {\r\n    flex-wrap: wrap;\r\n    row-gap: 4px;\r\n  }\r\n  .dshpp-group-chips {\r\n    flex: 1 0 100%;\r\n    margin-left: 0;\r\n    justify-content: flex-start;\r\n  }\r\n  .dshpp-group-h {\r\n    justify-content: flex-start;\r\n    column-gap: 8px;\r\n  }\r\n  .dshpp-group-h .dshpp-count {\r\n    margin-left: auto;\r\n  }\r\n  /* \u4E09\u5217\u8868\u683C\u5728 360px \u4F1A\u9876\u7834\u5BB9\u5668\uFF1A\u56FA\u5B9A\u5217\u5BBD + \u5141\u8BB8\u72B6\u6001\u8BCD\u6362\u884C */\r\n  .dshpp-page .dshpp-table {\r\n    width: 100%;\r\n    table-layout: fixed;\r\n  }\r\n  .dshpp-page .dshpp-table :is(th, td):first-child {\r\n    width: 44px;\r\n  }\r\n  .dshpp-page .dshpp-table :is(th, td):last-child {\r\n    width: 88px;\r\n  }\r\n  .dshpp-page .dshpp-table .dshpp-pill {\r\n    white-space: normal;\r\n    text-align: center;\r\n  }\r\n  .dshpp-sw-d,\r\n  .dshpp-sw-hint,\r\n  .dshpp-group-notes {\r\n    overflow-wrap: anywhere;\r\n  }\r\n}\r\n\r\n@container purge-page (max-width: 400px) {\r\n  .dshpp-tile-k {\r\n    white-space: normal;\r\n  }\r\n  .dshpp-fbtn {\r\n    padding: 4px 8px;\r\n    font-size: 12px;\r\n  }\r\n  .dshpp-sw {\r\n    padding: 11px 12px;\r\n  }\r\n  .dshpp-health {\r\n    padding: 12px;\r\n  }\r\n}\r\n\r\n/* \u8865\u4E01\u660E\u7EC6\u6539\u6210\u5E38\u663E\u533A\u5757\uFF08\u4E0D\u518D\u662F\u6298\u53E0\u58F3\uFF09 */\r\n.dshpp-patch-details {\r\n  display: block;\r\n}\r\n.dshpp-fold-t {\r\n  display: flex;\r\n  align-items: baseline;\r\n  gap: 8px;\r\n  margin: 18px 0 6px;\r\n  font-size: 13px;\r\n  font-weight: 600;\r\n}\r\n.dshpp-fold-n {\r\n  color: var(--dshpp-mute);\r\n  font-weight: 500;\r\n  font-size: 12px;\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n\r\n/* \u2500\u2500 \u89C6\u89C9\u5BF9\u9F50\u6837\u7A3F\uFF081.7.18\uFF09\uFF1A\u6570\u5B57\u3001\u95F4\u8DDD\u3001\u5706\u89D2\u3001\u989C\u8272\u7EDF\u4E00\u5230\u540C\u4E00\u5957\u523B\u5EA6 \u2500\u2500\u2500\u2500\u2500\u2500\r\n   DSH \u81EA\u8EAB\u7684 brand \u8272\u662F\u5355\u8272\u9ED1\u767D\uFF0C\u6837\u7A3F\u7528\u7684\u662F\u54C1\u724C\u84DD/\u7EFF\uFF1B\u8FD9\u91CC\u53EA\u5728\u672C\u9875\u8303\u56F4\u5185\r\n   \u8986\u76D6\uFF0C\u907F\u514D\u5F71\u54CD\u9762\u677F\u5176\u5B83\u533A\u5757\u3002 */\r\n.dshpp-page {\r\n  --pg-accent: #2563eb;\r\n  --pg-ok: #15803d;\r\n  --pg-warn: #b45309;\r\n}\r\n\r\n/* \u6807\u9898\u884C\uFF1A\u9875\u9762\u540D + \u64CD\u4F5C\u7EC4 + \u626B\u63CF\u65F6\u95F4 */\r\n.dshpp-status-head {\r\n  display: flex;\r\n  align-items: flex-end;\r\n  justify-content: space-between;\r\n  gap: 14px;\r\n  flex-wrap: wrap;\r\n  margin: 2px 0 16px;\r\n}\r\n.dshpp-status-title {\r\n  margin: 0;\r\n  font-size: 19px;\r\n  font-weight: 650;\r\n  letter-spacing: -0.2px;\r\n}\r\n.dshpp-status-ops {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 8px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-status-note {\r\n  margin: -8px 0 12px;\r\n  font-size: 12.5px;\r\n  color: var(--dshpp-mute);\r\n}\r\n\r\n/* \u6309\u94AE\uFF1A\u6837\u7A3F\u7684 9px \u5706\u89D2 / 13px \u5B57 / \u4E3B\u6309\u94AE\u53CD\u8272 */\r\n.dshpp-page .dshpp-btn {\r\n  font-size: 13px;\r\n  padding: 7px 13px;\r\n  border-radius: 9px;\r\n  line-height: 1.2;\r\n}\r\n/* --dshpp-fg is a near-white label color in dark themes: using it as a button\r\n   background produces white-on-white. Use the same fixed solid green as the\r\n   primary button so text stays visible in both light and dark themes. */\r\n.dshpp-page .dshpp-btn.dshpp-btn-apply {\r\n  background: var(--dshpp-solid);\r\n  border-color: var(--dshpp-solid);\r\n  color: #fff;\r\n  font-weight: 600;\r\n}\r\n.dshpp-page .dshpp-btn.dshpp-btn-apply:not(:disabled):hover {\r\n  background: var(--dshpp-solid-hover);\r\n  border-color: var(--dshpp-solid-hover);\r\n}\r\n\r\n/* \u5065\u5EB7\u5EA6\uFF1A\u4E3B\u6570\u5B57\u4E0E\u56DB\u683C */\r\n.dshpp-health {\r\n  padding: 18px 20px;\r\n  border-radius: 12px;\r\n}\r\n.dshpp-health-big {\r\n  font-size: 30px;\r\n  font-weight: 680;\r\n}\r\n.dshpp-health-big small {\r\n  font-size: 15px;\r\n}\r\n.dshpp-tile {\r\n  padding: 10px 12px;\r\n}\r\n.dshpp-tile-k {\r\n  font-size: 11.5px;\r\n}\r\n.dshpp-tile-v {\r\n  font-size: 19px;\r\n  font-weight: 640;\r\n}\r\n\r\n/* \u5F00\u5173\uFF1A\u54C1\u724C\u84DD\u800C\u4E0D\u662F\u5355\u8272\u9ED1 */\r\n.dshpp-sw {\r\n  padding: 15px 17px;\r\n  border-radius: 12px;\r\n}\r\n.dshpp-sw-t {\r\n  font-size: 14px;\r\n}\r\n.dshpp-sw-d {\r\n  font-size: 12.5px;\r\n}\r\n.dshpp-chip {\r\n  font-size: 11.5px;\r\n  padding: 2px 8px;\r\n}\r\n.dshpp-track.is-on {\r\n  background: var(--pg-accent);\r\n  border-color: var(--pg-accent);\r\n}\r\n\r\n/* \u8FC7\u6EE4\u6761\uFF1A\u9009\u4E2D\u6001\u7528\u6837\u7A3F\u7684\u84DD\u8272\u63CF\u8FB9 + \u6D45\u5E95 */\r\n.dshpp-fbtn {\r\n  font-size: 12.5px;\r\n}\r\n.dshpp-fbtn.is-cur {\r\n  color: var(--pg-accent);\r\n  border-color: var(--pg-accent);\r\n  background: color-mix(in srgb, var(--pg-accent) 10%, transparent);\r\n}\r\n\r\n/* \u660E\u7EC6\u8868\uFF1A13px \u6B63\u6587\u300111.5px \u72B6\u6001\u80F6\u56CA */\r\n.dshpp-page .dshpp-table {\r\n  font-size: 13px;\r\n}\r\n.dshpp-page .dshpp-table th {\r\n  font-size: 11.5px;\r\n  letter-spacing: 0.03em;\r\n  padding: 7px 15px;\r\n}\r\n.dshpp-page .dshpp-table td {\r\n  padding: 7px 15px;\r\n}\r\n.dshpp-page .dshpp-pill {\r\n  font-size: 11.5px;\r\n  padding: 2px 8px;\r\n}\r\n.dshpp-caret {\r\n  font-size: 10px;\r\n}\r\n.dshpp-group-notes {\r\n  font-size: 11.5px;\r\n}\r\n\r\n/* \u5199\u5165\u6D41\u7A0B */\r\n.dshpp-flow {\r\n  padding: 16px 18px;\r\n  border-radius: 12px;\r\n}\r\n.dshpp-flow h4 {\r\n  font-size: 13.5px;\r\n}\r\n.dshpp-step b {\r\n  font-size: 13px;\r\n}\r\n.dshpp-step span {\r\n  font-size: 12.5px;\r\n}\r\n\r\n/* \u7EF4\u62A4\u533A\u5934\u90E8\u7684\u7248\u672C\u53F7 */\r\n.dshpp-maint-head {\r\n  display: flex;\r\n  align-items: baseline;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n}\r\n.dshpp-maint-head h3 {\r\n  margin: 0;\r\n}\r\n.dshpp-maint-ver {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  font-size: 12px;\r\n  color: var(--dshpp-mute);\r\n}\r\n.dshpp-maint-ver b {\r\n  font-weight: 600;\r\n  color: var(--pg-ok);\r\n  border: 1px solid color-mix(in srgb, var(--pg-ok) 40%, transparent);\r\n  border-radius: 99px;\r\n  padding: 0 6px;\r\n  font-size: 11px;\r\n}\r\n\r\n/* \u660E\u7EC6\u8868\u7B2C\u4E8C\u884C\uFF1A\u82F1\u6587\u6807\u8BC6\u7B26\uFF08\u5BF9\u9F50\u6837\u7A3F\u7684\u4E24\u884C\u7ED3\u6784\uFF09 */\r\n.dshpp-row-en {\r\n  display: block;\r\n  margin-top: 1px;\r\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\r\n  font-size: 11px;\r\n  color: var(--dshpp-mute);\r\n  letter-spacing: 0.01em;\r\n}\r\n\r\n.dshpp-scope-head,\r\n.dshpp-scope-toolbar,\r\n.dshpp-scope-actions {\r\n  display: flex;\r\n  gap: 10px;\r\n  flex-wrap: wrap;\r\n  align-items: center;\r\n}\r\n.dshpp-scope-head {\r\n  justify-content: space-between;\r\n  margin-bottom: 18px;\r\n}\r\n.dshpp-scope-body {\r\n  min-width: 0;\r\n}\r\n.dshpp-scope-muted {\r\n  color: var(--dshpp-mute);\r\n  font-size: 13px;\r\n}\r\n.dshpp-scope-ok {\r\n  color: var(--dshpp-ok);\r\n  margin: 0 0 10px;\r\n}\r\n.dshpp-scope-info {\r\n  border-radius: 12px;\r\n  padding: 14px 16px;\r\n  border: 1px solid color-mix(in srgb, var(--dshpp-accent) 22%, transparent);\r\n  background: color-mix(in srgb, var(--dshpp-accent) 5%, transparent);\r\n  margin: 12px 0;\r\n}\r\n.dshpp-scope-info p {\r\n  margin: 4px 0;\r\n  font-size: 13px;\r\n  line-height: 1.65;\r\n}\r\n.dshpp-scope-info button {\r\n  margin-top: 6px;\r\n}\r\n.dshpp-scope-modes {\r\n  display: grid;\r\n  grid-template-columns: repeat(3, minmax(0, 1fr));\r\n  gap: 3px;\r\n  background: var(--dshpp-bg-2);\r\n  padding: 4px;\r\n  border-radius: 12px;\r\n  border: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-scope-modes button {\r\n  border: 0;\r\n  border-radius: 8px;\r\n  background: none;\r\n  color: var(--dshpp-mute);\r\n  font: inherit;\r\n  padding: 8px 2px;\r\n  cursor: pointer;\r\n}\r\n.dshpp-scope-modes button:hover,\r\n.dshpp-scope-row:hover {\r\n  background: var(--dshpp-bg-2);\r\n}\r\n.dshpp-scope-modes button[aria-pressed="true"] {\r\n  font-weight: 600;\r\n  color: var(--dshpp-accent);\r\n  background: color-mix(in srgb, var(--dshpp-accent) 10%, transparent);\r\n}\r\n.dshpp-scope-toolbar {\r\n  margin: 22px 0 10px;\r\n}\r\n.dshpp-scope-toolbar input {\r\n  margin-left: auto;\r\n  color: inherit;\r\n  font: inherit;\r\n  padding: 7px 12px;\r\n  border-radius: 9px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: transparent;\r\n  min-width: 0;\r\n}\r\n.dshpp-scope-list {\r\n  border: 1px solid var(--dshpp-line);\r\n  border-radius: 12px;\r\n  overflow: hidden;\r\n}\r\n.dshpp-scope-row {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 12px;\r\n  padding: 13px 16px;\r\n  overflow-wrap: anywhere;\r\n}\r\nlabel.dshpp-scope-row {\r\n  cursor: pointer;\r\n}\r\n.dshpp-scope-row + .dshpp-scope-row {\r\n  border-top: 1px solid var(--dshpp-line);\r\n}\r\n.dshpp-scope-row input {\r\n  flex: none;\r\n  width: 17px;\r\n  height: 17px;\r\n  margin: 0;\r\n  accent-color: var(--dshpp-accent);\r\n}\r\n.dshpp-scope-row code {\r\n  display: block;\r\n  font-size: 12px;\r\n  color: var(--dshpp-mute);\r\n  margin-top: 2px;\r\n}\r\n.dshpp-scope-row .dshpp-chip {\r\n  margin-left: auto;\r\n  flex-shrink: 0;\r\n}\r\n.dshpp-scope-row.is-checked {\r\n  background: color-mix(in srgb, var(--dshpp-accent) 5%, transparent);\r\n}\r\n.dshpp-presets :focus-visible {\r\n  outline: 2px solid var(--dshpp-accent);\r\n  outline-offset: 1px;\r\n}\r\n@container purge-page (max-width: 520px) {\r\n  .dshpp-scope-toolbar input {\r\n    width: 100%;\r\n  }\r\n  .dshpp-scope-row {\r\n    padding: 12px;\r\n  }\r\n  .dshpp-scope-head {\r\n    gap: 14px;\r\n  }\r\n  .dshpp-scope-modes button {\r\n    font-size: 13px;\r\n  }\r\n}\r\n\r\n.dshpp-scope-dialog {\r\n  width: min(420px, calc(100vw - 32px));\r\n  max-height: calc(100dvh - 48px);\r\n  overflow: auto;\r\n  border-radius: 18px;\r\n  border: 1px solid var(--dshpp-line);\r\n  background: var(--dsw-alias-bg-layer-1, Canvas);\r\n  color: var(--dsw-alias-label-primary, CanvasText);\r\n  box-shadow: 0 16px 68px #0003;\r\n  padding: 24px;\r\n  margin: auto;\r\n  text-align: left;\r\n  font: inherit;\r\n}\r\n.dshpp-scope-dialog::backdrop {\r\n  background: rgb(0 0 0 / 36%);\r\n}\r\n.dshpp-scope-dialog h3 {\r\n  font-size: 18px;\r\n  margin: 0 0 12px;\r\n}\r\n.dshpp-scope-dialog p {\r\n  font-size: 14px;\r\n  line-height: 1.65;\r\n  margin: 8px 0;\r\n}\r\n.dshpp-scope-dialog .dshpp-scope-actions {\r\n  justify-content: flex-end;\r\n  margin-top: 20px;\r\n}\r\n';

// src/styles/index.js
var PURGE_CSS = base_default + "\n" + compaction_guard_default;

// src/shared/locale.js
var NS = "settings.dsh-purge-panel";
var bound;
function translate(key, params) {
  const hit = bound?.(key, params);
  if (!Object.hasOwn(panelZh, key)) return hit ?? key;
  const text = hit && hit !== key ? hit : panelZh[key];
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
  "page.compatHint": "\u8BFB\u53D6\u5BBF\u4E3B\u7EC4\u4EF6\u7248\u672C\u540E\u7ED9\u51FA\u7ED3\u8BBA\u3002qualified \u8868\u793A\u8BE5 DSH \u7248\u672C\u7684\u8865\u4E01\u951A\u70B9\u5DF2\u9010\u6761\u56DE\u5F52\u3002",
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
  "layout.ok": "\u8FD0\u884C\u72B6\u6001\u6B63\u5E38\uFF1A\u5DF2\u4ECE\u89E3\u5305\u76EE\u5F55\u542F\u52A8\u3002",
  "layout.running": "\u6B63\u5728\u6362\u5305\uFF1A\u8BF7\u5B8C\u6574\u9000\u51FA DSH \u540E\u518D\u91CD\u65B0\u6253\u5F00\u3002",
  "layout.failed": "\u6362\u5305\u672A\u5B8C\u6210\uFF1A\u8BF7\u91CD\u65B0\u70B9\u300C\u5E94\u7528\u300D\u540E\u518D\u9000\u51FA DSH\u3002",
  "layout.archive": "\u9700\u8981\u6362\u5305\uFF1A\u5F53\u524D\u4ECD\u4ECE app.asar \u542F\u52A8\u3002",
  "layout.unknown": "\u8FD0\u884C\u72B6\u6001\u672A\u786E\u8BA4\uFF1A\u8BF7\u91CD\u542F DSH \u540E\u518D\u68C0\u67E5\u3002",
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
  "page.error": "\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A{error}\u3002\u5F53\u524D\u5BBF\u4E3B\u4E0E\u8865\u4E01\u72B6\u6001\u672A\u77E5\uFF0C\u8BF7\u70B9\u300C\u5237\u65B0\u300D\u91CD\u8BD5\uFF1B\u6301\u7EED\u5931\u8D25\u65F6\u8BF7\u63D0\u4F9B\u64CD\u4F5C\u7CFB\u7EDF\u3001DSH/\u63D2\u4EF6\u7248\u672C\u548C\u6B64\u9519\u8BEF\u3002",
  "page.mismatch": "\u5B98\u65B9\u7248\u672C {backend}\uFF1B\u754C\u9762 {panel}\u3002\u4E24\u8005\u4E0D\u4E00\u81F4\u65F6\u8BBE\u7F6E\u53EF\u80FD\u4E0D\u751F\u6548\uFF0C\u8BF7\u66F4\u65B0\u5230\u540C\u4E00\u7248\u672C\u540E\u91CD\u542F DSH\u3002",
  "panel.switchCheck": "\u5DF2\u5199\u5165\u78C1\u76D8\u3002\u6B63\u5728\u6838\u5BF9\u6362\u5305\u72B6\u6001\uFF0C\u8BF7\u5148\u4E0D\u8981\u9000\u51FA\u3002",
  "panel.saveError": "\u4FDD\u5B58\u5931\u8D25",
  "panel.editsPending": "\u5DF2\u4FDD\u5B58\u63D0\u4EA4\u7684\u7248\u672C\uFF1B\u5F53\u524D\u4FEE\u6539\u5C1A\u672A\u4FDD\u5B58\u3002",
  "panel.resetPending": "\u5DF2\u6062\u590D\u9ED8\u8BA4\u503C\uFF1B\u5F53\u524D\u4FEE\u6539\u5C1A\u672A\u4FDD\u5B58\u3002",
  "panel.sealed": "\u5BBF\u4E3B\u8FD8\u6CA1\u89E3\u5F00\uFF1A\u70B9\u300C\u5E94\u7528\u300D",
  "panel.invalidScope": "\u9884\u8BBE\u914D\u7F6E\u65E0\u6548\uFF0C\u5DF2\u6682\u505C\u4F1A\u8BDD\u529F\u80FD",
  "panel.legacy": "\u68C0\u6D4B\u5230\u65E7\u7684\u5171\u4EAB\u8865\u4E01\u3002\u8BF7\u5728\u300C\u9884\u8BBE\u300D\u9875\u70B9\u51FB\u300C\u4FDD\u5B58\u5E76\u751F\u6548\u300D\uFF0C\u6309\u63D0\u793A\u91CD\u542F DSH\u3002",
  "panel.restart": "\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u91CD\u542F\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\uFF0C\u5F53\u524D\u8FDB\u7A0B\u4ECD\u53EF\u80FD\u4F7F\u7528\u65E7\u8865\u4E01\u3002",
  "panel.native": "\u672A\u52FE\u9009\u7684\u9884\u8BBE\u4F7F\u7528\u539F\u751F\u4F1A\u8BDD\u884C\u4E3A\u3002\u5DF2\u8FD8\u539F\u7684\u6587\u4EF6\u5728\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\u751F\u6548\u3002",
  "panel.logs": "\u65E5\u5FD7\u6392\u9664\u5DF2\u6CE8\u518C\u3002\u7B26\u5408\u767D\u540D\u5355\u7684\u8BF7\u6C42\u4E0D\u9644\u5E26\u4F1A\u8BDD\u65E5\u5FD7\uFF0C\u5176\u4ED6\u8BF7\u6C42\u9075\u5FAA DSH \u8BBE\u7F6E\u3002",
  "panel.noLogs": "\u672A\u68C0\u6D4B\u5230\u4F1A\u8BDD\u65E5\u5FD7\u6392\u9664\u670D\u52A1\uFF0C\u8BF7\u6838\u5BF9 DSH \u7684\u65E5\u5FD7\u4E0A\u4F20\u8BBE\u7F6E\u3002",
  "panel.content": "\u63D0\u793A\u8BCD\u5185\u5BB9",
  "panel.servers": "\u670D\u52A1\u5668\u540D\u5355",
  "panel.selected": "\u767D\u540D\u5355\u6A21\u5F0F \xB7 \u5DF2\u9009 {n} \u4E2A\u9884\u8BBE",
  "panel.shell": "\u4FDD\u7559\u7684\u684C\u9762\u5916\u58F3\u4FEE\u590D \xB7 {patches}\uFF0C\u6240\u6709\u9884\u8BBE\u5171\u7528\u3002",
  "scope.all": "\u5168\u90E8\u9884\u8BBE",
  "scope.allHint": "\u6240\u6709\u9884\u8BBE\u5747\u53EF\u4F7F\u7528 Purge\uFF0C\u5305\u62EC\u4EE5\u540E\u65B0\u5EFA\u7684\u9884\u8BBE\u3002",
  "scope.allow": "\u767D\u540D\u5355",
  "scope.allowHint": "\u53EA\u5BF9\u52FE\u9009\u7684\u9884\u8BBE\u751F\u6548\u3002\u65B0\u5EFA\u3001\u672A\u52FE\u9009\u548C\u65E0\u6CD5\u8BC6\u522B\u7684\u9884\u8BBE\u90FD\u4E0D\u542F\u7528\u3002",
  "scope.exclude": "\u6392\u9664\u6307\u5B9A",
  "scope.excludeHint": "\u52FE\u9009\u7684\u9884\u8BBE\u4E0D\u4F7F\u7528 Purge \u7684\u4F1A\u8BDD\u529F\u80FD\u3002\u65B0\u5EFA\u9884\u8BBE\u9ED8\u8BA4\u542F\u7528\uFF0C\u5171\u4EAB\u8865\u4E01\u4ECD\u5F71\u54CD\u6574\u4E2A\u5BBF\u4E3B\u3002",
  "scope.restartTitle": "\u5DF2\u4FDD\u5B58\uFF0C\u8BF7\u91CD\u542F DSH",
  "scope.desktop": "\u8BF7\u4FDD\u5B58\u5DE5\u4F5C\uFF0C\u5B8C\u6574\u9000\u51FA DSH \u540E\u518D\u6253\u5F00\u3002macOS \u8BF7\u6309 \u2318Q\uFF0CWindows \u8BF7\u4ECE\u7CFB\u7EDF\u6258\u76D8\u9000\u51FA\u3002",
  "scope.web": "\u8BF7\u4FDD\u5B58\u5DE5\u4F5C\uFF0C\u505C\u6B62\u5E76\u91CD\u542F\u5F53\u524D DSH \u670D\u52A1\u3002\u53EA\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u91CD\u65B0\u52A0\u8F7D\u5BBF\u4E3B\u6587\u4EF6\u3002",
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
  "scope.disk": "\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\uFF0C\u78C1\u76D8\u4E0A\u7684\u66F4\u6539\u624D\u4F1A\u751F\u6548\u3002",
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
  "maint.none": "\u5C1A\u65E0",
  "maint.evidence": "\u8865\u4E01\u8FD0\u884C\u8BC1\u636E",
  "maint.checked": "\u672C\u6B21\u542F\u52A8\u5DF2\u6838\u5BF9",
  "maint.written": "\u5DF2\u5199\u76D8\uFF0C\u5F85\u5B8C\u6574\u9000\u51FA\u91CD\u5F00",
  "maint.previous": "\u65E7\u8FDB\u7A0B\u542F\u52A8\u8BB0\u5F55\uFF0C\u672C\u6B21\u5C1A\u672A\u6838\u5BF9",
  "maint.different": "\u7248\u672C\u4E0D\u4E00\u81F4\uFF0C\u672A\u52A0\u8F7D",
  "maint.pending": "\u65B0\u8FDB\u7A0B\u5C1A\u672A\u6838\u5BF9",
  "maint.previousWrite": "\u53EA\u6709\u65E7\u5199\u76D8\u8BB0\u5F55\uFF0C\u91CD\u5F00\u5E76\u5E94\u7528\u540E\u53EF\u6838\u5BF9",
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
  "maint.confirmRollback": "\u53EA\u56DE\u6EDA Purge \u63D2\u4EF6\u53CA\u5176\u5165\u53E3\uFF0C\u4FDD\u7559\u5F53\u524D\u63D0\u793A\u8BCD\u548C\u8BBE\u7F6E\uFF1B\u5B8C\u6210\u540E\u9700\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002\u7EE7\u7EED\uFF1F",
  "maint.confirmInstall": "\u5C06\u5148\u5907\u4EFD\uFF0C\u518D\u5B89\u88C5\u6240\u9009\u793E\u533A\u6B63\u5F0F\u7248\uFF1B\u4E0D\u4F1A\u91CD\u65B0\u5E94\u7528\u5BBF\u4E3B\u8865\u4E01\u3002\u5B89\u88C5\u540E\u8BF7\u91CD\u542F DSH \u8FDB\u7A0B\uFF1B\u4EC5\u5237\u65B0\u6D4F\u89C8\u5668\u4E0D\u4F1A\u52A0\u8F7D\u65B0\u7248\u540E\u7AEF\u3002\u7EE7\u7EED\uFF1F",
  "maint.busy": "\u5904\u7406\u4E2D\u2026",
  "maint.badRelease": "\u53D1\u884C\u5217\u8868\u54CD\u5E94\u65E0\u6548",
  "maint.stale": "\u5F53\u524D\u663E\u793A\u7F13\u5B58\u5217\u8868\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  "maint.fallback": "\u5DF2\u663E\u793A\u5907\u7528\u5217\u8868",
  "maint.latest": "\u5F53\u524D\u5DF2\u662F\u6700\u65B0\u6B63\u5F0F\u7248",
  "maint.timeout": "\u7EF4\u62A4\u8BF7\u6C42\u8D85\u65F6\uFF0C\u64CD\u4F5C\u53EF\u80FD\u4ECD\u5728\u6267\u884C\uFF1B\u8BF7\u5148\u5237\u65B0\u72B6\u6001\uFF0C\u52FF\u91CD\u590D\u63D0\u4EA4\u3002",
  "maint.title": "\u793E\u533A\u7248\u7EF4\u62A4",
  "maint.heading": "\u7EF4\u62A4\uFF1A\u66F4\u65B0\u4E0E\u672C\u673A\u5907\u4EFD",
  "maint.local": "\u672C\u673A v",
  "maint.current": "\u5F53\u524D",
  "maint.check": "\u68C0\u67E5\u793E\u533A\u7248\u66F4\u65B0",
  "maint.noHistory": "\u8FD8\u6CA1\u6709\u52A8\u4F5C\u8BB0\u5F55",
  "maint.history": "\u6700\u8FD1\u52A8\u4F5C",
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
  "maint.pendingCount": "{n} \u6761\u5F85\u5E94\u7528",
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
  "health.verdict.ok": "\u78C1\u76D8\u5199\u5165\u5DF2\u5B8C\u6210\uFF0C\u52A0\u8F7D\u72B6\u6001\u89C1\u4E0A\u65B9",
  "groups.unreadable": "\u8BFB\u53D6\u5931\u8D25\uFF0C\u8865\u4E01\u660E\u7EC6\u6682\u4E0D\u53EF\u7528\uFF1B\u8BF7\u5237\u65B0\u91CD\u8BD5\u3002",
  "filter.all": "\u5168\u90E8",
  "filter.pending": "\u5F85\u5E94\u7528",
  "filter.off": "\u672A\u542F\u7528",
  "filter.na": "\u672C\u7AEF\u4E0D\u9002\u7528",
  "filter.hint": "\u70B9\u7EC4\u6807\u9898\u5C55\u5F00\u660E\u7EC6\uFF1B\u60AC\u505C\u72B6\u6001\u770B\u539F\u56E0",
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
  "inject.routes": "\u6309\u4F9B\u5E94\u5546\u6216\u6A21\u578B\u505C\u7528\u6CE8\u5165",
  "inject.routesHint": "\u586B\u5199 DSH \u7684\u5B8C\u6574 ID\uFF0C\u533A\u5206\u5927\u5C0F\u5199\uFF0C\u7528\u9017\u53F7\u6216\u6362\u884C\u5206\u9694\u3002\u79FB\u5F00\u7126\u70B9\u540E\u4FDD\u5B58\uFF0C\u7559\u7A7A\u4E0D\u9650\u3002\u4EFB\u4E00\u547D\u4E2D\u6216\u914D\u7F6E\u540E\u65E0\u6CD5\u8BC6\u522B\u5BF9\u5E94 ID \u65F6\uFF0C\u4FDD\u7559\u539F\u751F\u63D0\u793A\u8BCD\u3002\u7EC4\u8DEF\u7531\u8BF7\u586B\u5199\u6574\u4E2A\u7EC4\u7684\u6A21\u578B ID\uFF0C\u65E0\u6CD5\u5355\u72EC\u8BC6\u522B\u9690\u85CF\u6210\u5458\u3002\u5DF2\u6709\u5386\u53F2\u6D88\u606F\u548C\u5168\u5C40\u5BBF\u4E3B\u8865\u4E01\u4E0D\u53D8\u3002",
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
  "sw.applyHint": "\u5F00\u5173\u53EA\u6539\u63D2\u4EF6\u8BBE\u7F6E\uFF1B\u8981\u5199\u8FDB\u5BBF\u4E3B\uFF0C\u8FD8\u5F97\u70B9\u4E0A\u9762\u7684\u300C\u5E94\u7528\u300D\u518D\u9000\u51FA\u91CD\u5F00\u3002",
  "steps.title": "\u5199\u5165\u6D41\u7A0B",
  "steps.1.t": "\u70B9\u300C\u5E94\u7528\u300D",
  "steps.1.d": "\u628A\u5F00\u5173\u5BF9\u5E94\u7684\u8865\u4E01\u5199\u8FDB\u5BBF\u4E3B\u6587\u4EF6\uFF0C\u5199\u524D\u81EA\u52A8\u5907\u4EFD\u3002",
  "steps.2.t": "\u624B\u52A8\u9000\u51FA DSH",
  "steps.2.d": "\u5982\u9700\u6362\u5305\uFF0C\u8BF7\u7B49\u4E0A\u65B9\u63D0\u793A\u5B8C\u6574\u9000\u51FA\uFF0C\u518D\u624B\u52A8\u9000\u51FA\u3002\u6362\u5305\u5B8C\u6210\u540E\u518D\u6253\u5F00\u3002",
  "steps.3.t": "\u56DE\u6765\u6838\u5BF9",
  "steps.3.d": "\u672C\u9875\u6570\u5B57\u5E94\u4E3A\u5168\u7EFF\uFF1B\u53C8\u51FA\u73B0\u5F85\u5E94\u7528\u8BF4\u660E\u5BBF\u4E3B\u5347\u7EA7\u8986\u76D6\u8FC7\uFF0C\u518D\u70B9\u4E00\u6B21\u3002",
  "steps.foot": "\u300C\u672C\u7AEF\u4E0D\u9002\u7528\u300D\u4E0D\u8FDB\u5206\u6BCD\uFF0C\u4E5F\u4E0D\u8BA1\u5165\u4EFB\u4F55\u5931\u8D25\u8BA1\u6570\u3002",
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
  "apply.hint": "\u70B9\u5E94\u7528\u4F1A\u6253\u8865\u4E01\u5E76\u628A\u5F53\u524D\u9ED8\u8BA4\u63D0\u793A\u8BCD\u6302\u4E0A\uFF0C\u6846\u91CC\u4ECD\u662F\u63D2\u4EF6\u65E7\u9ED8\u8BA4\u65F6\u81EA\u52A8\u5237\u5230\u52A0\u5BC6\u69FD\uFF0C\u4E0D\u5FC5\u518D\u70B9\u4FDD\u5B58\u3002\u53EA\u6709\u4F60\u53E6\u5199\u7684\u7A3F\u624D\u4F1A\u6309\u6846\u843D\u76D8\u3002\u5F85\u5E94\u7528=\u539F\u6587\u8FD8\u5728\u3002\u8DF3\u8FC7=\u5F53\u524D\u7248\u672C\u4E0D\u9700\u8981\u6216\u7EC4\u4EF6\u672A\u5B89\u88C5\u3002",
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
  "action.timeout": "{action}\u8BF7\u6C42\u8D85\u65F6\uFF0C\u540E\u53F0\u53EF\u80FD\u4ECD\u5728\u5904\u7406\u3002\u8BF7\u7A0D\u540E\u5237\u65B0\u72B6\u6001\uFF0C\u907F\u514D\u91CD\u590D\u63D0\u4EA4\u3002\n{error}",
  "btn.revert": "\u8FD8\u539F",
  "btn.pause": "\u5B8C\u5168\u505C\u7528",
  "pause.retry": "\u91CD\u8BD5\u505C\u7528",
  "pause.confirm": "\u5C06\u8FD8\u539F\u5F53\u524D\u5BBF\u4E3B\u7684\u8865\u4E01\uFF0C\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u540E\u505C\u7528\u672C\u914D\u7F6E\u4E0B\u7684 Purge \u529F\u80FD\u3002\u4FDD\u7559\u4E2A\u4EBA\u8BBE\u7F6E\u3001\u63D0\u793A\u8BCD\u3001\u89C4\u5219\u3001\u9884\u8BBE\u548C\u6280\u80FD\u3002\u4EE5\u540E\u5728 Purge \u9762\u677F\u70B9\u300C\u5E94\u7528\u300D\u5373\u53EF\u91CD\u65B0\u542F\u7528\u3002\u8BF7\u5148\u4FDD\u5B58\u672A\u63D0\u4EA4\u7684\u7F16\u8F91\u3002\u7EE7\u7EED\u5417\uFF1F",
  "pause.requested": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\uFF0C\u5F53\u524D\u8FDB\u7A0B\u4E2D\u7684\u529F\u80FD\u624D\u4F1A\u505C\u7528\u3002\u4E2A\u4EBA\u914D\u7F6E\u5DF2\u4FDD\u7559\u3002",
  "pause.stopped": "Purge \u5DF2\u5B8C\u5168\u505C\u7528\u3002\u4E2A\u4EBA\u914D\u7F6E\u5DF2\u4FDD\u7559\uFF0C\u70B9\u300C\u5E94\u7528\u300D\u5373\u53EF\u91CD\u65B0\u542F\u7528\u3002",
  "pause.resume": "\u5DF2\u6309\u539F\u914D\u7F6E\u5E94\u7528\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH \u4EE5\u52A0\u8F7D\u63D2\u4EF6\u529F\u80FD\u3002",
  "pause.incomplete": "\u4E0A\u6B21\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u5BBF\u4E3B\u53EF\u80FD\u53EA\u6062\u590D\u4E86\u90E8\u5206\u6587\u4EF6\u3002\u8BF7\u68C0\u67E5\u9519\u8BEF\u540E\u91CD\u8BD5\u505C\u7528\uFF0C\u6216\u70B9\u300C\u5E94\u7528\u300D\u91CD\u65B0\u542F\u7528\u3002",
  "revert.done": "\u5BBF\u4E3B\u6587\u4EF6\u5DF2\u8FD8\u539F\uFF0C\u63D2\u4EF6\u4ECD\u542F\u7528\u3002\u8BF7\u5B8C\u6574\u9000\u51FA\u5E76\u91CD\u5F00 DSH\u3002",
  "revert.failed": "\u8FD8\u539F\u672A\u5B8C\u6210\u3002\u5931\u8D25\u9879\u6216\u9519\u8BEF\u8BE6\u60C5\u4E3A {detail}",
  "btn.uninstall": "\u5378\u8F7D",
  "btn.uninstall.busy": "\u5378\u8F7D\u4E2D\u2026",
  "uninstall.title": "\u5378\u8F7D dsh-purge",
  "uninstall.body": "\u662F\u5426\u5378\u8F7D\uFF1F\u5378\u8F7D\u5C06\u8FD8\u539F\u56DE\u539F\u7248\uFF0C\u5E76\u6E05\u9664\u672C\u63D2\u4EF6\u7684\u5168\u90E8\u6587\u4EF6\u4E0E\u8865\u4E01\u3002",
  "uninstall.confirm": "\u786E\u8BA4\u5378\u8F7D",
  "uninstall.cancel": "\u53D6\u6D88",
  "uninstall.applying": "\u6B63\u5728\u5378\u8F7D\u5E76\u8FD8\u539F\u2026",
  "uninstall.done": "\u5DF2\u5378\u8F7D\u5E76\u8FD8\u539F\uFF0C\u6B63\u5728\u91CD\u542F\u2026",
  "uninstall.done.desktop": "\u5DF2\u5378\u8F7D\u5E76\u8FD8\u539F\uFF0C\u6B63\u5728\u91CD\u542F\u684C\u9762\u5E94\u7528\u2026",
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
  "layout.ok": "Running normally: started from the unpacked directory.",
  "layout.running": "Archive swap in progress: quit DSH completely and reopen it.",
  "layout.failed": "Archive swap did not complete: press Apply again, then quit DSH.",
  "layout.archive": "Archive swap needed: DSH is still running from app.asar.",
  "layout.unknown": "Run state unconfirmed: restart DSH and check again.",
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
  "page.error": "Could not read status. {error}. Host and patch status are unknown. Select Refresh to retry. If this persists, include your OS, DSH and plugin versions and this error in your report.",
  "page.mismatch": "Backend {backend} and panel {panel} differ. Settings may not take effect. Update both to the same version and restart DSH.",
  "panel.switchCheck": "Files written. Checking the archive switch. Keep DSH open.",
  "panel.saveError": "Save failed",
  "panel.editsPending": "Saved the submitted version. More recent edits are unsaved.",
  "panel.resetPending": "Defaults restored. Current edits are unsaved.",
  "panel.sealed": "Host still packed. Select Apply.",
  "panel.invalidScope": "Invalid preset settings. Session features paused.",
  "panel.legacy": "Shared patches detected. Select Save and apply on the Presets tab, then follow the restart instructions.",
  "panel.restart": "Saved. Quit and reopen DSH. The current process may still use previous patches.",
  "panel.native": "Unselected presets use native DSH session behavior. Quit and reopen DSH for restored files to take effect.",
  "panel.logs": "Session logs are excluded for requests on the allowlist. Other requests follow DSH settings.",
  "panel.noLogs": "The session log exclusion service was not found. Check DSH log upload settings.",
  "panel.content": "Prompt text",
  "panel.servers": "Server list",
  "panel.selected": "Allowlist \xB7 Presets selected {n}",
  "panel.shell": "Desktop fixes shared by all presets \xB7 {patches}",
  "scope.all": "All presets",
  "scope.allHint": "Use Purge for all presets, including new ones.",
  "scope.allow": "Allowlist",
  "scope.allowHint": "Only selected presets use Purge. New, unselected and unidentified presets stay off.",
  "scope.exclude": "Exclude selected",
  "scope.excludeHint": "Turn off Purge session features for selected presets. New presets are on by default. Shared patches still affect the whole host.",
  "scope.restartTitle": "Saved. Restart DSH.",
  "scope.desktop": "Save your work, quit DSH completely and reopen it. Use \u2318Q on macOS or exit from the system tray on Windows.",
  "scope.web": "Save your work, then stop and restart this DSH service. Refreshing the browser does not reload host files.",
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
  "scope.disk": "Quit and reopen DSH for changes on disk to take effect.",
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
  "maint.none": "None",
  "maint.evidence": "Patch verification",
  "maint.checked": "Verified during this startup",
  "maint.written": "Written to disk. Quit and reopen DSH.",
  "maint.previous": "Verified in a previous process only",
  "maint.different": "Version mismatch. Not loaded.",
  "maint.pending": "Not verified in this process",
  "maint.previousWrite": "Only a previous write was recorded. Restart and apply to verify.",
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
  "maint.confirmRollback": "Roll back only Purge and its entry points? Current prompts and settings are preserved. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.confirmInstall": "Back up and install the selected community release? Host patches will stay unchanged. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.busy": "Working\u2026",
  "maint.badRelease": "Invalid release list",
  "maint.stale": "Showing cached releases. Try again later.",
  "maint.fallback": "Showing the fallback list",
  "maint.latest": "You have the latest stable release",
  "maint.timeout": "The request timed out and could still be running. Refresh the status before trying again.",
  "maint.title": "Community maintenance",
  "maint.heading": "Updates and local backups",
  "maint.local": "Local v",
  "maint.current": "Current",
  "maint.check": "Check for community updates",
  "maint.noHistory": "No recent activity",
  "maint.history": "Recent activity",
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
  "maint.pendingCount": "Pending patches \xB7 {n}",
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
  "health.verdict.ok": "Written to disk. Check the loading status above.",
  "groups.unreadable": "Read failed; patch detail is unavailable. Refresh to retry.",
  "filter.all": "All",
  "filter.pending": "Pending",
  "filter.off": "Not enabled",
  "filter.na": "Not for this host",
  "filter.hint": "Open a group for rows; hover a status for the reason",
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
  "inject.routes": "Disable injection by provider or model",
  "inject.routesHint": "Enter exact, case-sensitive DSH IDs separated by commas or newlines. Leaving the field saves it. An empty list adds no restriction. A match or an unavailable configured ID keeps the native prompt. For routing groups use the group model ID, since individual members are hidden. History and global host patches stay unchanged.",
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
  "steps.title": "Write flow",
  "steps.1.t": "Press Apply",
  "steps.1.d": "Writes the selected patches into host files, with a backup first.",
  "steps.2.t": "Quit DSH yourself",
  "steps.2.d": "For an archive swap, wait for the full quit prompt. Quit manually and reopen only after the swap finishes.",
  "steps.3.t": "Come back and check",
  "steps.3.d": "Everything should be green. Pending again means a host upgrade overwrote it; apply once more.",
  "steps.foot": '"Not for this host" is excluded from the denominator and from every failure count.',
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
  "apply.hint": "Apply writes patches and hangs the current default prompt. A stale plugin default in the box is refreshed from the sealed slot; a separate save is unnecessary. Only a prompt you wrote yourself is kept from the box. Pending = original text still present. Skipped = not needed for this version or the component is not installed.",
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
  "action.timeout": "{action} timed out. Work may still be running. Refresh the status before trying again.\n{error}",
  "btn.revert": "Restore",
  "btn.pause": "Fully disable",
  "pause.retry": "Retry disabling",
  "pause.confirm": "Restore host patches and disable Purge for this profile after you quit and reopen DSH? Your saved settings, prompts, rules, presets and skills will be kept. Click Apply to enable it again. Save any pending edits first.",
  "pause.requested": "Host files restored. Quit and reopen DSH to stop the running features. Your settings are saved.",
  "pause.stopped": "Purge is disabled. Your settings are saved. Click Apply to enable it again.",
  "pause.resume": "Saved settings applied. Quit and reopen DSH to load the plugin.",
  "pause.incomplete": "The last operation did not finish. Some files may still be modified. Review errors and retry disabling or click Apply to enable Purge.",
  "revert.done": "Host files restored. The plugin remains enabled. Quit and reopen DSH.",
  "revert.failed": "Restore incomplete. Failed items or error details follow. {detail}",
  "btn.uninstall": "Uninstall",
  "btn.uninstall.busy": "Uninstalling\u2026",
  "uninstall.title": "Uninstall dsh-purge",
  "uninstall.body": "Uninstall? This restores the original Harness and removes this plugin completely.",
  "uninstall.confirm": "Uninstall",
  "uninstall.cancel": "Cancel",
  "uninstall.applying": "Uninstalling and restoring\u2026",
  "uninstall.done": "Uninstalled and restored. Restarting\u2026",
  "uninstall.done.desktop": "Uninstalled and restored. Restarting the desktop app\u2026",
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
  if (source.length && source.every((p) => validId(p?.id)) && new Set(source.map((p) => Number(p.id))).size === source.length)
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
    pending: counts.pending + counts.broken + counts.unknown,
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
function PatchHealth({ state }) {
  const t = useT();
  if (!state || !state.ai_base) return null;
  const evidence = patchEvidence(state);
  if (evidence.kind !== "detail")
    return h("p", { role: "status" }, t("evidence." + evidence.kind));
  const counts = patchGroupCounts(evidence.rows);
  const denom = Math.max(counts.denom, 1);
  const pct = (n) => n / denom * 100;
  const legacy = state.legacyPermissions;
  const verdict = legacy ? t("health.legacy." + legacy.status) : counts.pending ? t("health.verdict.pending", { n: counts.pending }) : t("health.verdict.ok");
  return h(
    "div",
    { className: "dshpp-health" },
    legacy && h("p", { role: "status" }, legacy.message),
    h(
      "div",
      { className: "dshpp-health-top" },
      h(
        "b",
        { className: "dshpp-health-big" },
        String(counts.applied),
        h("small", null, " / " + counts.denom + " " + t("health.denomUnit"))
      ),
      h("span", { className: "dshpp-health-verdict" }, verdict)
    ),
    h(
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
        className: "is-off",
        style: { width: pct(counts.off) + "%" }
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
        kind: "off",
        label: t("health.off"),
        value: counts.off,
        title: t("health.off"),
        text: t("health.hint.off")
      }),
      h(Tile, {
        kind: "na",
        label: t("health.na"),
        value: counts.na,
        title: t("health.na"),
        text: t("health.hint.na")
      })
    )
  );
}
function Switch({
  on,
  busy,
  label,
  desc,
  hintTitle,
  hint,
  chip,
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
          disabled: busy,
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
      busy ? h("span", { className: "dshpp-chip" }, t("sw.saving")) : null
    )
  );
}
var FILTERS = ["all", "pending", "off", "na"];
function PatchGroups({ state }) {
  const t = useT();
  const [open, setOpen] = useState({ code: true });
  const [filter, setFilter] = useState("all");
  if (state?.ok === false)
    return h("p", { role: "status" }, t("groups.unreadable"));
  if (!state)
    return h("div", { className: "dshpp-skel", style: { height: 120 } });
  const located = !!state.ai_base;
  if (!located) return null;
  const { kind, rows: allRows, groups } = patchEvidence(state);
  if (kind === "unknown")
    return h("p", { role: "status" }, t("evidence.unknown"));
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
  const filterCount = {
    all: counts.total,
    pending: counts.pending,
    off: counts.off,
    na: counts.na
  };
  const kept = allRows.filter((row) => {
    if (filter === "pending")
      return ["pending", "unknown", "broken"].includes(
        patchStateCategory(row, row.st)
      );
    if (filter === "off") return row.st === "disabled" || row.st === "off";
    if (filter === "na") return isNaRow(row);
    return true;
  });
  const grouped = /* @__PURE__ */ new Map();
  for (const row of kept) {
    const key = LAYER_GROUP[row.layer] || "code";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  return h(
    "div",
    null,
    h(
      "div",
      { className: "dshpp-filter" },
      FILTERS.map(
        (f) => h(
          "button",
          {
            key: f,
            type: "button",
            className: "dshpp-fbtn" + (filter === f ? " is-cur" : ""),
            onClick: () => setFilter(f)
          },
          t("filter." + f),
          h("span", { className: "dshpp-fbtn-n" }, String(filterCount[f]))
        )
      ),
      h("span", { className: "dshpp-filter-hint" }, t("filter.hint"))
    ),
    GROUP_ORDER.filter((key) => grouped.has(key)).map((key) => {
      const rows = grouped.get(key).slice().sort((a, b) => a.id - b.id);
      const tally = tallyPatches(rows);
      const groupCounts = patchGroupCounts(rows);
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
      const expanded = !!open[key];
      return h(
        "div",
        { key, className: "dshpp-group" },
        h(
          "button",
          {
            type: "button",
            className: "dshpp-group-h",
            "aria-expanded": expanded ? "true" : "false",
            onClick: () => setOpen((prev) => Object.assign({}, prev, { [key]: !prev[key] }))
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
                    r.st === "missing_file" && !isNaRow(r) ? t("file.missing_file") : r.id === 37 && r.st === "partial" ? t("hint.subagentPartial") : t("hint." + (r.st || "unknown"))
                  )
                ),
                h(
                  "td",
                  null,
                  r.st === "missing_file" && !isNaRow(r) ? h(Pill, {
                    value: "unmatched",
                    label: t("file.missing_file")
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
                      ) ? t("file." + file.status) : statusLabel(file.status, t)) + " \xB7 " + file.path,
                      typeof file.error === "string" && h("div", null, file.error)
                    )
                  ),
                  r.st === "partial" ? h(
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
    !grouped.size ? h("p", { className: "dshpp-filter-hint" }, t("filter.empty")) : null
  );
}
function PatchApplySteps() {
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
      step(2, t("steps.2.t"), t("steps.2.d")),
      step(3, t("steps.3.t"), t("steps.3.d"))
    ),
    h("p", { className: "dshpp-flow-foot" }, t("steps.foot"))
  );
}

// src/components/primitives.js
function noticeNode(notice) {
  if (!notice || notice.kind === "idle" || !notice.text) return null;
  return h(
    "span",
    {
      className: "dshpp-notice " + (notice.kind === "error" ? "is-bad" : "is-ok")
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
  function inspect(value, path) {
    if (typeof value === "string" && /^(?:error(?:_\w+)?|\w+_failed|external_bak_stale|kept_in_bin_bak)(?:$|:)/i.test(
      value
    ))
      failures.push(path + " \xB7 " + value);
    if (!value || typeof value !== "object") return;
    if (value.error || value.ok === false)
      failures.push(path + " \xB7 " + (value.error || "failed"));
    for (const [key, item] of Object.entries(value))
      inspect(item, path + "/" + key);
  }
  inspect(result?.shim, "shim");
  if (result?.ok !== true || result.complete === false || result.errors > 0 || failures.length)
    return t("revert.failed", {
      detail: failures.join("\n") || String(result?.errors || "?")
    });
  return "";
}

// src/state/session-context.js
var import_react4 = require("react");
var host = null;
var listeners = /* @__PURE__ */ new Set();
function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function bindSessionContext(ctx) {
  host = ctx;
  const dispose = [ctx.uiWorkspace?.selection, ctx.sessions?.list].filter((store) => typeof store?.subscribe === "function").map((store) => store.subscribe(notify));
  notify();
  return () => {
    for (const fn of dispose) if (typeof fn === "function") fn();
    if (host === ctx) {
      host = null;
      notify();
    }
  };
}
function currentSessionId() {
  const selection = host?.uiWorkspace?.selection;
  const id = selection?.getSnapshot ? selection.getSnapshot()?.sessionId : host?.sessions?.list?.getSnapshot?.()?.current;
  return typeof id === "string" ? id : "";
}
function useCurrentSessionId() {
  return (0, import_react4.useSyncExternalStore)(subscribe, currentSessionId, () => "");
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
function CompactionGuardNotice() {
  const sessionId = useCurrentSessionId();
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
    error || pressureText(data?.pressure) || translate("compact.noEstimate"),
    data?.mode === "fallback" && !data.fallbackAvailable && data.presetSupport === false ? translate("compact.native") : null,
    explanation
  );
}
function CompactionGuardSection({ active, children }) {
  const sessionId = useCurrentSessionId();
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
      onToggle: () => save({ op: "mode", value: fallback ? "off" : "fallback" })
    }),
    (error || failure || data?.warning) && h(
      "p",
      { role: "alert", className: "dshpp-cg-error" },
      failure || error || data.warning,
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
var rd = __toESM(require("react-dom"), 1);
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
    if (rd && typeof rd.createPortal === "function" && typeof document !== "undefined" && document.body) {
      return rd.createPortal(node, document.body);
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
  onStatus
} = {}) {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState(null);
  const [scannedAt, setScannedAt] = useState(null);
  useEffect(() => {
    if (onStatus) onStatus(state);
  }, [state, onStatus]);
  const [repair, setRepair] = useState(null);
  const [confirmRepair, setConfirmRepair] = useState(false);
  const [pendingAction, setPatchBusy] = useState(false);
  const patchBusy = !!pendingAction;
  const [askRestart, setAskRestart] = useState(false);
  const suppressRestartAsk = useRef(false);
  const [askUninstall, setAskUninstall] = useState(false);
  const [uninstallBusy, setUninstallBusy] = useState(false);
  const [notice, setNotice] = useState({ kind: "idle", text: "" });
  const actionTicket = useRef(0);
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
        const nextPhase = d.asar_handoff?.phase;
        if (activeHandoffs.includes(nextPhase) || stoppedHandoffs.includes(nextPhase)) {
          setAskRestart(false);
        } else if (d.boot_full_quit && !d.paused && !d.runtime_only && !d.resume_restart_required && !suppressRestartAsk.current)
          setAskRestart(true);
      } else {
        setState(unavailableStatus(d?.error || "bad response"));
        setNotice({
          kind: "error",
          source: "status",
          text: tr("err.status", { error: d && d.error || "bad response" })
        });
      }
    }).catch((e) => {
      if (ticket !== generation.current) return;
      setState(unavailableStatus(e));
      setNotice({
        kind: "error",
        source: "status",
        text: tr("err.status", { error: e.message })
      });
    });
    if (poll === true) return request;
  }, []);
  useEffect(() => {
    if (active) refreshStatus();
    return () => {
      generation.current++;
    };
  }, [active, refreshStatus]);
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
  const rejectNeedPrompt = useCallback((tr) => {
    setAskRestart(false);
    setNotice({ kind: "error", text: tr("need.prompt") });
    setTimeout(() => window.alert(tr("need.prompt")), 0);
  }, []);
  const doAction = useCallback(
    (action, actionKey) => {
      const tr = tRef.current;
      const label = tr(actionKey);
      const ticket = ++actionTicket.current;
      const run = () => {
        setPatchBusy(action);
        setAskRestart(false);
        setNotice({ kind: "idle", text: "" });
        const resume = action === "apply" && state?.paused;
        generation.current++;
        apiJson("/dsh-purge/" + action, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(resume ? { resume: true } : {})
        }).then((d) => {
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
              text: tr(
                action === "pause" ? "pause.requested" : "revert.done"
              ),
              source: action
            });
            refreshStatus();
            return;
          }
          if (!d.ok) {
            if (resume) refreshStatus();
            setNotice({
              kind: "error",
              text: tr("err.action", {
                action: label,
                error: [
                  d.error || "",
                  ...runtimeRepairDetails(d.cli_repair)
                ].join("\n")
              })
            });
            return;
          }
          if (action === "apply" && d.complete === false) {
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
              text: tr("pause.resume"),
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
          if (e.status === 409 || resume || action !== "apply")
            refreshStatus();
          const timedOut = [408, 504].includes(e.status) || /\btime(?:d)?\s*out\b/i.test(e.message);
          const text = e.hostBusy ? tr("action.busy") : timedOut ? tr("action.timeout", { action: label, error: e.message }) : tr("err.action", { action: label, error: e.message });
          setNotice({ kind: "error", text });
        }).finally(() => {
          if (ticket === actionTicket.current) setPatchBusy(false);
        });
      };
      run();
    },
    [refreshStatus, rejectNeedPrompt, state]
  );
  const waitHostAfterUninstall = useCallback((tr) => {
    const started = Date.now();
    const ping = () => {
      fetch(apiUrl("/"), { cache: "no-store", credentials: "same-origin" }).then((r) => {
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
      if (Date.now() - started > 9e4) {
        setNotice({ kind: "error", text: tr("restart.timeout") });
        setUninstallBusy(false);
        return;
      }
      setTimeout(ping, 500);
    };
    setTimeout(ping, 800);
  }, []);
  const doUninstall = useCallback(() => {
    setUninstallBusy(true);
    setAskUninstall(false);
    setAskRestart(false);
    const tr = tRef.current;
    setNotice({ kind: "ok", text: tr("uninstall.applying") });
    apiJson("/dsh-purge/uninstall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}"
    }).then((d) => {
      if (!d || !d.ok) throw new Error(d && d.error || "uninstall failed");
      setNotice({
        kind: "ok",
        text: d && d.note || hostText(tr, "uninstall.done", d.surface || hostSurfaceOf(state))
      });
      if ((d && d.surface) === "desktop" || d && d.fullApp || hostSurfaceOf(state) === "desktop")
        return;
      waitHostAfterUninstall(tr);
    }).catch((e) => {
      const msg = String(e && e.message || e || "");
      if (/failed to fetch|networkerror|load failed/i.test(msg)) {
        setNotice({
          kind: "ok",
          text: hostText(tr, "uninstall.done", hostSurfaceOf(state))
        });
        if (hostSurfaceOf(state) === "desktop" || clientGuessSurface() === "desktop")
          return;
        waitHostAfterUninstall(tr);
        return;
      }
      setNotice({
        kind: "error",
        text: tr("uninstall.fail", { error: msg })
      });
      setUninstallBusy(false);
    });
  }, [state, waitHostAfterUninstall]);
  const s = state;
  const paused = s?.paused;
  const limited = paused || s?.resume_restart_required;
  const incomplete = paused && s.pause_phase !== "paused";
  const located = !!(s && s.ai_base);
  const hostSurface = hostSurfaceOf(s);
  const desktopLikely = hostSurface === "desktop" || clientGuessSurface() === "desktop";
  const sealedReady = !located && desktopLikely && !!(s && (s.asar_still_sealed || s.desktop_exe || s.desktop_install));
  const evidence = patchEvidence(s);
  const counts = evidence.kind === "detail" ? patchGroupCounts(evidence.rows) : null;
  return h(
    "section",
    { className: "dshpp-panel", "aria-label": t("purge.title") },
    h(
      "div",
      { hidden: page !== "status" },
      h(
        "div",
        { className: "dshpp-status-head" },
        h("h3", { className: "dshpp-status-title" }, t("status.title")),
        h(
          "div",
          { className: "dshpp-status-ops" },
          h(
            Btn,
            {
              kind: "primary",
              className: "dshpp-btn-apply",
              disabled: repairBusy || !!s?.runtime_issue || patchBusy || uninstallBusy || !!s?.resume_restart_required || !!s?.pause_error,
              onClick: () => doAction("apply", "action.apply")
            },
            pendingAction === "apply" ? t("btn.apply.busy") : t("btn.apply") + (!limited && counts?.pending ? " " + counts.pending : "")
          ),
          !limited && h(
            Btn,
            {
              kind: "danger",
              disabled: repairBusy || patchBusy || uninstallBusy,
              onClick: () => doAction("revert", "action.revert")
            },
            pendingAction === "revert" ? t("btn.apply.busy") : t("btn.revert")
          ),
          community && typeof s?.paused === "boolean" && (!limited || incomplete) && h(
            Btn,
            {
              disabled: repairBusy || !!patchBusy || uninstallBusy || !!s?.pause_error || s?.ok !== true,
              onClick: () => {
                if (window.confirm(t("pause.confirm")))
                  doAction("pause", "btn.pause");
              }
            },
            pendingAction === "pause" ? t("btn.apply.busy") : t(incomplete ? "pause.retry" : "btn.pause")
          ),
          h(
            Btn,
            {
              kind: "solid-danger",
              disabled: repairBusy || patchBusy || uninstallBusy,
              onClick: () => setAskUninstall(true)
            },
            uninstallBusy ? t("btn.uninstall.busy") : t("btn.uninstall")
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
      !located ? h(
        "p",
        { className: "dshpp-status-note" },
        sealedReady ? t("panel.sealed") : t("metric.unlocated")
      ) : null,
      limited && h(
        "p",
        {
          className: "dshpp-status-note",
          role: incomplete ? "alert" : "status"
        },
        s.pause_error || t(
          incomplete ? "pause.incomplete" : s.pause_restart_required ? "pause.requested" : s.resume_restart_required ? "pause.resume" : "pause.stopped"
        )
      ),
      !(limited && ["pause", "resume"].includes(notice.source)) && noticeNode(notice),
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
      !limited && h(PatchHealth, { state: s }),
      !limited && h(
        "details",
        { className: "dshpp-fold dshpp-patch-details" },
        h(
          "summary",
          { className: "dshpp-fold-t" },
          t("detail.title"),
          h(
            "span",
            { className: "dshpp-fold-n" },
            !s ? t("detail.reading") : s.ok === false ? t("detail.unknown") : s.ai_base ? counts ? `${counts.applied} / ${counts.denom}` : t("evidence." + evidence.kind) : t("detail.unlocated")
          )
        ),
        h(PatchGroups, { state: s })
      ),
      !limited && h(PatchApplySteps, null),
      page === "status" && !limited && h(
        CompactionGuardSection,
        { active },
        h(HooksDenySection, { onSaved: refreshStatus })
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
      !limited && h(
        "p",
        {
          className: "dshpp-hint",
          style: {
            margin: "8px 0 0",
            color: "var(--dshpp-mute)",
            fontSize: 12
          }
        },
        t("apply.hint")
      ),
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
    )
  );
}

// src/components/maintenance.js
function StatusExtras({ status = null, onStatus = () => {
} }) {
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = () => apiJson("/dsh-purge/selfcheck").then(setCheck).catch(() => setCheck(null));
  useEffect(() => {
    load();
  }, []);
  async function rerun() {
    setBusy(true);
    setNotice("");
    try {
      setCheck(await apiJson("/dsh-purge/selfcheck"));
      onStatus(await apiJson("/dsh-purge/status"));
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  const layers = check && Array.isArray(check.layers) ? check.layers : [];
  const failed = layers.filter(
    (l) => l.state === "broken" || !l.state && !l.ok
  );
  const pendingLayers = layers.filter((l) => l.state === "pending");
  const uncertain = layers.filter(
    (l) => ["inferred", "unknown"].includes(l.state)
  );
  const pendingPatches = pendingLayers.reduce(
    (n, l) => n + (l.pending?.length || 0),
    0
  );
  const total = layers.filter((layer) => layer.applicable !== false).length;
  return h(
    "section",
    { className: "dshpp-card", "aria-label": translate("maint.layerStatus") },
    h(
      "div",
      { className: "dshpp-line" },
      h(
        "span",
        { className: "dshpp-line-main" },
        h("i", {
          className: "dshpp-dot " + (check ? failed.length ? "is-bad" : pendingLayers.length || uncertain.length ? "is-warn" : "is-ok" : "")
        }),
        translate("maint.checkTitle"),
        h(
          "b",
          null,
          check ? failed.length ? translate("maint.failedLayers", { n: failed.length }) : pendingLayers.length ? translate("maint.pendingCount", { n: pendingPatches }) : uncertain.length ? translate("maint.uncertain", { n: uncertain.length }) : translate("maint.all", { n: total }) : translate("maint.checking")
        )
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
                className: "dshpp-check" + (["pending", "inferred", "unknown"].includes(layer.state) ? " is-warn" : layer.ok ? "" : " is-bad")
              },
              h("i", {
                className: "dshpp-dot " + (["pending", "inferred", "unknown"].includes(layer.state) ? "is-warn" : layer.ok ? "is-ok" : "is-bad")
              }),
              h("span", { className: "dshpp-check-name" }, layer.title),
              h(
                "span",
                { className: "dshpp-check-val" },
                layer.applicable === false ? translate("maint.na") : layer.state === "pending" ? translate("maint.pendingIds", {
                  ids: (layer.pending || []).join("/#")
                }) : layer.state === "inferred" ? translate("maint.inferred") : layer.state === "unknown" ? translate("maint.unverified") : `${layer.applied}/${layer.required ?? layer.total}`
              ),
              layer.note ? h(HelpTip, { title: layer.title }, layer.note) : null
            )
          ) : h("div", { className: "dshpp-muted" }, translate("maint.checking"))
        )
      ),
      h(
        Btn,
        { tiny: true, disabled: busy, onClick: rerun },
        busy ? "\u2026" : translate("maint.recheck")
      ),
      notice ? h("span", { className: "dshpp-muted" }, notice) : null
    )
  );
}

// src/components/page.js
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
        compat.message || t("page.compatHint")
      )
    ),
    h(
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
    h(
      "span",
      { className: "dshpp-strip-item" },
      t("page.plugin"),
      h("b", null, info?.plugin_version || "1.8.22")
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
function layoutVerdict(info) {
  const layout = info?.host_layout || {};
  const phase = info?.asar_handoff?.phase || "";
  const active = [
    "starting",
    "ready",
    "waiting_for_quit",
    "waiting_for_unlock",
    "moving"
  ].includes(phase);
  const failed = [
    "failed",
    "expired",
    "helper_stopped",
    "unreadable",
    "backup_missing"
  ].includes(phase);
  const archive = info?.asar_still_sealed === true || layout.disk?.archive_exists === true;
  const unpacked = layout.state === "unpacked_entry" && layout.process?.matches_target === true && layout.disk?.archive_exists === false && layout.disk?.runtime_link !== true;
  if (unpacked && !archive && !active && !failed)
    return { kind: "ok", key: "layout.ok" };
  if (active) return { kind: "warn", key: "layout.running" };
  if (failed) return { kind: "warn", key: "layout.failed" };
  if (archive) return { kind: "warn", key: "layout.archive" };
  return { kind: "warn", key: "layout.unknown" };
}
function LayoutNotice({ info }) {
  const t = useT();
  if (!info || info.asar_still_sealed === void 0 && !info.host_layout && !info.asar_handoff)
    return null;
  if (info.host_layout?.family === "tauri") return null;
  const layout = info.host_layout || {};
  if (info.ok !== false && info.surface === "web" && layout.disk?.surface === "web" && !info.asar_still_sealed && !layout.errors?.length)
    return null;
  const verdict = layoutVerdict(info);
  const detail = [
    info.asar_handoff?.detail,
    layout.note,
    info.asar_handoff?.error?.win32_code != null ? t("page.windowsError", { code: info.asar_handoff.error.win32_code }) : ""
  ].filter(Boolean).join(" ");
  return h(
    "p",
    {
      className: verdict.kind === "ok" ? "dshpp-note dshpp-layout-ok" : "dshpp-warn",
      role: "status",
      title: detail || void 0
    },
    t(verdict.key)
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
  if (!backend || backend === "1.8.22") return null;
  return h(
    "p",
    { className: "dshpp-warn", role: "status" },
    t("page.mismatch", { backend, panel: "1.8.22" })
  );
}
function PurgePage() {
  const [info, setInfo] = useState(null);
  const limited = info?.paused || info?.resume_restart_required;
  const mergeInfo = useCallback((s) => {
    if (s) setInfo(s);
  }, []);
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
          true ? h(
            "span",
            { className: "dshpp-page-ver" },
            h("span", null, "\u793E\u533A\u7248 1.8.22")
          ) : null
        )
      )
    ),
    h(VersionNotice, { info }),
    h(LayoutNotice, { info }),
    !limited && h(LiangshenNotice, { info }),
    h(
      "div",
      { className: "dshpp-page-body" },
      h(
        "div",
        { className: "dshpp-sec" },
        !info?.runtime_only && h(StatusStrip, { info }),
        h(PurgifySection, {
          page: "status",
          community: true,
          active: true,
          onStatus: mergeInfo
        }),
        info?.ok && !limited && !info?.runtime_only && h(StatusExtras, { status: info, onStatus: mergeInfo })
      )
    )
  );
}

// src/assets/sidebar-glyph.png
var sidebar_glyph_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAIUUlEQVR42t1baWxVRRT+3uOxtNUWpAWLIkrFBRAlSsRYd0KVRUJ/uIQqVuqCUaNxQYMmRoQQYzRxCQTcFVSIwahEJURFRDEhGkVEDOK+YK0NINTSls8/303Gce599953b1s6yeTe9+bOnHO+OXPOLGcyJNFFqReAwQB2AujoKiaynUyvH4BxAGYD2ADgFz1n6/9+nQ1AJmUNyEio0QCuAlAHoDTg+90AXgLwLIBNANpTR4BkGnkgyVqSq0m28L9pD8nFJKeSPEbPxfrfTNenxNt/clIN9SJZRfIWkq/z/2mHhDyWZLFPG8UCrYVkG8mGAHrZ7gCAJ/TtJLc6hP6G5F0SOheyzQGq20yyvw/N50luIXmb6Bd1JgBFJM8Q8S0OobeRvJvkCDEbtf1HSXaQXO5TXuug2SztOjMOGPk+yEg1x/uMU5J8h+QlJMtjCN3PeK+U6pPkKMe3OZI/CqBPSb7p4GUPycdJni87FBuAw0hWy4i1WkSa9P9lYYlYgA4heQHJZeq9V0mOU3sdJL/3AfJy0f/VAK6C5DQJ3ewAZBHJsyRPaAAyJDc51OwRksNjqFkfkieTnENyA91pGskn9D49wDaQZH3A8PQM8a9W+5skVygABssS75Xajy9A6PkOZprU++eI4UEkT1XZdpK9He3Nl3b8HtKg9pOtWiQ5WiRXKACGGMyWRBC6jOQEkvPEqJl+JHkfyRMdAvYi+bO+u8fRbn/DNlwU4EZducTgYUgcAMry+OIyMbXSodbrSF5BcqRPr3q5Wt+3yZDa5Q+rfJ48DEmuEN2yPHOCskIBKHWUDyV5kyyxndZL6MF+Y85hb1ZLvec5yk9Sux0C8gVDG7z0qfgZ6qhfmjQAx1vEW0k+RfJs9V4moq04zmhrmAOcNRJ4ndHTJaq3xOGhTkgbgAliaIuMXEmBU9H71LtrHeCNNfg4KWCMT5TNaRN/kQCIuhxuBZADsB/A5wD2FrAOGwBgrpbkcwCYy9I+AFYDOADgIQCbfdrYC2ANgN/EV2va+wEZo16hewm3iumdDgFrAVQKgIUhZMha/HXbDREv5QBcqfc7pVFe6g3gYb0/DqCpJ+0IeWkSgGFS3ZetsnvV+z8AuL2nbYnZPfyK1fslAuCAdpLO7YkAHAmgSttdDziMWi2Av7VhuhbACwDO0rDpEQDU6vkPgMsBFFvlqwAcDuBBAH9qH/EDAF8DmJI0EF0BwAoA3wA4BMBj2hm+zgKiRa5xKIAG/VcF4A0An+XZWO32APwEYCSAGgBfAugPYLHcYYPF0z8AngJwhDRgt3aYyw92L9ChCcxYADcA+FYasRTARzKUZmrWxKkUwAIAOw52ALzUDmARgDE6D9gH4HR5A5PHjTKK3wG4vyfMA+y0D8DrsgNvA9hllN0hgABgepzp7sEAQBZAvfz/M8a6YJwxFb5G64/U3SDFCHzK0khHAZio9/f0HCj3BwDLATwd5qAralnWZ56eDZjDp5FmC/T18v0A8KJmgzsBXB/QKWH56xUWgD/kp+Eg+lcKQycH4Gq1uVg91QDgQpWfDGBPSE3+y/r/gHHoui8sAK0Atuu9r1X2tVGPCU6NvYnNmxJ4qX7PlAbkU/usxR8s/jc6wAnVk2f6fF+e4Fn+dG2ArNTvd9Rz6zQMECLmoNxHHo//tqheoMhHA9o0FR0kv5xEmmCsAear3d0ALg057geLny8cgnr8F0cFYLWeMxwTlw/F2KgEhD9aewP7Retm/X96CNX30ijx85YjoGKGJU9oAL5So65FxyeqV5MAAJcZvTxZz3sMIxwm1Ygfl5Clav+rqBEildpJ3eXYGR6ondzGPAce+XJfHVt1aEe3jeS7EWIJIPqNaqPCsSO8S3JU+rXhpwGNWrWVAqh2uML3ZHgmFND7lRqb7coHNO7bI9qPcvHzp1VWLf5/kjyRhkA7gOfE1CyH23lS7zcWAMBcPffLkp8XxKhP8ug/6XDLs8T/c4GgBqjXSCPo4FDH6at3AFoVU/2bjJOduTHaqFLd361AC4hfL5hjZNwIkd6GkFMc5fXGQWVU5quNo7VNEce9l1cExAtMUdnOfHYqH5FZMjDbHEz2FQGSHB2R+TnGkdWAGMKPNgTs6wil2Sa+6wuNERqkhkhysg9AQYENfnm8zhfHxhC+t+hR9O3yycbQLUoiSmyJXNR2R+xO1ginWRkjXiiO+1xphL1kHcEW28XvkqTC5IZYsTx2ebkMGknWpRzZWWeE2biCKablOw2OGyc43zBarqCJiQbhupSFp+i5Qmk8r3J/0oGSfYxxtzBEEGNdisLX+nzzmso/jjK8ojAxJkQgswnCjISEnxFC+IuNb8akGSq70CA0IgQIy31ifsPk/qqfT/gqY86/MO1Y4axUzLMHfrPAGsMw7iU5KSKdSarnGbwan++GG0FTy+JEkcfpmQpDuDYx4TeHWGdpw7EBTGZVvtwKtRsUQvgmkod0Zrh8WBAystiNhlAbSJ5mzCxz+m2G0TaqXiak8BVdcV/ABKElwCZ4i6eZxvckuVmRoZutMNqZjsWNmUcYt1AKEj6JGyMVllDXhYjhrTfWEDTm9PV5BIfaZ1LCJ3VlpoLk+wZjq0IscIrU04/qWRTiJskqg8b7SQif5J2hLMkFVgTp1JjLXHtlN9WKCF3QXe4MufIpxoyRuks0OQYQOdXbasUhn9Jdb43Z+wQN1hjfKt+eCyH4JMd9pFlJ9nraAHj5CC1JbSBqHEDk9L8t+FK10+3vDQblI409BfMe4V0kj9Jzh+URFqjeQXNxMkw+VEOj2efeUBPJawu9B9idATBdYL1xTeZn/S7qAl5SvzwdlIoVBdLkd3bfGelfIQ46gMinIh4AAAAASUVORK5CYII=";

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
var seenAt = 0;
var host2 = null;
var workspace = null;
var conversation = null;
var pendingComposer = { sessionId: "", text: "", at: 0 };
var armedFill = { sessionId: "", text: "", at: 0 };
function storage() {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}
function bindRewindHost(ctx) {
  host2 = ctx || null;
  workspace = ctx && ctx.uiWorkspace || null;
  conversation = ctx && ctx.conversation || null;
}
function hostSessions() {
  return host2 && host2.sessions || null;
}
function getRewindSeenAt() {
  return seenAt;
}
function noteRewindAt(at) {
  if (at) seenAt = at;
}
function currentSessionId2(sessions) {
  try {
    const selected = workspace?.selection?.getSnapshot?.()?.sessionId;
    if (typeof selected === "string" && selected) return selected;
  } catch {
  }
  try {
    const snap = (sessions?.list || host2?.sessions?.list)?.getSnapshot?.();
    if (typeof snap?.current === "string" && snap.current) return snap.current;
  } catch {
  }
  return "";
}
function sessionKnown(sessions, sessionId) {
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
function waitMs(ms) {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.setTimeout)
      window.setTimeout(resolve, ms);
    else setTimeout(resolve, ms);
  });
}
function isPluginDraft(text) {
  const value = String(text || "").trim();
  if (!value) return false;
  return /^\[MNEMON\]/i.test(value) || /MNEMON RUNTIME MEMORY SNAPSHOT/i.test(value) || /^MNEMON VIEW TOOLS/im.test(value);
}
function writeDraft(sessionId, text) {
  if (!sessionId) return;
  const value = isPluginDraft(text) ? "" : text || "";
  pendingComposer = { sessionId, text: value, at: Date.now() };
  try {
    storage()?.setItem(DRAFT_KEY + sessionId, value);
  } catch {
  }
}
function peekDraft(sessionId) {
  if (!sessionId) return "";
  if (pendingComposer.sessionId === sessionId && pendingComposer.text)
    return pendingComposer.text;
  try {
    return storage()?.getItem(DRAFT_KEY + sessionId) || "";
  } catch {
    return "";
  }
}
function clearStoredDraft(sessionId) {
  if (!sessionId) return;
  if (pendingComposer.sessionId === sessionId)
    pendingComposer = { sessionId: "", text: "", at: 0 };
  try {
    storage()?.removeItem(DRAFT_KEY + sessionId);
  } catch {
  }
  try {
    storage()?.removeItem(ARM_KEY + sessionId);
  } catch {
  }
}
function armComposerFill(sessionId, text) {
  if (!sessionId || !text || isPluginDraft(text)) return;
  const at = Date.now();
  armedFill = { sessionId, text, at };
  writeDraft(sessionId, text);
  try {
    storage()?.setItem(ARM_KEY + sessionId, String(at));
  } catch {
  }
}
function takeArmedFill(sessionId) {
  if (!sessionId) return "";
  let text = "";
  let at = 0;
  if (armedFill.sessionId === sessionId && armedFill.text) {
    text = armedFill.text;
    at = armedFill.at;
  } else {
    text = peekDraft(sessionId);
    try {
      at = Number(storage()?.getItem(ARM_KEY + sessionId) || 0);
    } catch {
      at = 0;
    }
  }
  if (!text || !at || Date.now() - at > ARM_TTL_MS) {
    if (text && (!at || Date.now() - at > ARM_TTL_MS))
      clearStoredDraft(sessionId);
    return "";
  }
  clearStoredDraft(sessionId);
  armedFill = { sessionId: "", text: "", at: 0 };
  return text;
}
function conversationFace() {
  if (conversation) return conversation;
  if (host2?.conversation) return host2.conversation;
  if (typeof host2?.get === "function") {
    try {
      return host2.get("conversation");
    } catch {
      return void 0;
    }
  }
  return void 0;
}
function conversationInput(sessionId) {
  try {
    const input = conversationFace()?.input;
    if (!input || !sessionId) return null;
    if (typeof input.shell === "function") {
      try {
        return input.shell(sessionId);
      } catch {
      }
    }
    const sessions = host2?.sessions;
    const actx = typeof sessions?.scope === "function" ? sessions.scope(sessionId) : void 0;
    if (typeof input.for === "function" && actx) return input.for(actx);
    return null;
  } catch {
    return null;
  }
}
function liveDraft(sessionId, inputActions) {
  try {
    const fromActions = inputActions?.state?.getSnapshot?.()?.draft;
    if (typeof fromActions === "string") return fromActions;
  } catch {
  }
  try {
    const draft = conversationInput(sessionId)?.state?.getSnapshot?.()?.draft;
    if (typeof draft === "string") return draft;
  } catch {
  }
  return "";
}
function hostSetDraft(sessionId, text) {
  if (!sessionId) return false;
  try {
    const input = conversationInput(sessionId);
    if (input && typeof input.setDraft === "function") {
      input.setDraft(text || "");
      return true;
    }
  } catch {
  }
  return false;
}
function fillComposer(inputActions, text) {
  if (inputActions && typeof inputActions.setDraft === "function") {
    try {
      inputActions.setDraft(text || "");
    } catch {
    }
  }
}
function scheduleComposerFill(sessionId, text, inputActions) {
  if (!sessionId || !text || isPluginDraft(text)) return () => {
  };
  let stopped = false;
  let filled = false;
  const timers = [];
  const setTimer = typeof window !== "undefined" && window.setTimeout ? (fn, ms) => window.setTimeout(fn, ms) : (fn, ms) => setTimeout(fn, ms);
  const clearTimer = typeof window !== "undefined" && window.clearTimeout ? (id) => window.clearTimeout(id) : (id) => clearTimeout(id);
  const tryFill = () => {
    if (stopped) return;
    const current = liveDraft(sessionId, inputActions);
    if (filled && current !== text) {
      stopped = true;
      return;
    }
    if (current && current !== text) {
      stopped = true;
      return;
    }
    fillComposer(inputActions, text);
    hostSetDraft(sessionId, text);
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
function scheduleEchoClear(sessionId, inputActions) {
  if (!sessionId) return () => {
  };
  let last = "";
  let stopped = false;
  const timers = [];
  const setTimer = typeof window !== "undefined" && window.setTimeout ? (fn, ms) => window.setTimeout(fn, ms) : (fn, ms) => setTimeout(fn, ms);
  const clearTimer = typeof window !== "undefined" && window.clearTimeout ? (id) => window.clearTimeout(id) : (id) => clearTimeout(id);
  const tryClear = () => {
    if (stopped || !last) return;
    const current = String(liveDraft(sessionId, inputActions) || "").trim();
    if (!current) {
      stopped = true;
      return;
    }
    if (current !== last) return;
    fillComposer(inputActions, "");
    hostSetDraft(sessionId, "");
    clearStoredDraft(sessionId);
    stopped = true;
  };
  apiJson("/dsh-purge/last-user?sessionId=" + encodeURIComponent(sessionId)).then((data) => {
    if (stopped) return;
    last = String(data?.text || "").trim();
    if (!last || isPluginDraft(last)) return;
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
async function dropInheritedQueue(sessions, sessionId) {
  if (!sessions || !sessionId) return;
  const drop = async () => {
    try {
      const actx = typeof sessions.scope === "function" ? sessions.scope(sessionId) : void 0;
      const face = typeof sessions.sessionOf === "function" ? sessions.sessionOf(actx) : void 0;
      const queue = face?.getSnapshot?.()?.queue || [];
      for (const item of queue) {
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
async function openRewoundSession(sessions, sessionId) {
  if (!sessionId) return;
  let lastError = null;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    if (sessions && typeof sessions.refresh === "function" && !sessionKnown(sessions, sessionId)) {
      try {
        await sessions.refresh();
      } catch (error) {
        lastError = error;
      }
    }
    const known = sessionKnown(sessions, sessionId);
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
          await dropInheritedQueue(sessions, sessionId);
          if (typeof window !== "undefined" && window.setTimeout)
            window.setTimeout(() => {
              dropInheritedQueue(sessions, sessionId);
            }, 250);
          return;
        }
      } catch (error) {
        lastError = error;
      }
    }
    await waitMs(120);
  }
  throw new Error(lastError && lastError.message || "\u56DE\u9000\u540E\u7684\u4F1A\u8BDD\u6CA1\u6709\u6253\u5F00");
}

// src/components/rewind.js
function RewindDraftSync({ sessionId: slotSession, inputActions }) {
  const sessionId = slotSession || currentSessionId2(hostSessions());
  useEffect(() => {
    if (!sessionId) return;
    const armed = takeArmedFill(sessionId);
    if (armed) {
      scheduleComposerFill(sessionId, armed, inputActions);
      return;
    }
    scheduleEchoClear(sessionId, inputActions);
  }, [sessionId, inputActions]);
  return null;
}
function installRewindWatch(ctx) {
  const sessions = ctx && ctx.sessions || hostSessions();
  if (!sessions) return () => {
  };
  const tick = async () => {
    try {
      const data = await apiJson("/dsh-purge/rewind");
      if (!data || !data.sessionId || !data.at || data.at <= getRewindSeenAt())
        return;
      noteRewindAt(data.at);
      const current = currentSessionId2(sessions);
      if (current && current !== data.parentId) return;
      const text = isPluginDraft(data.text) ? "" : data.text || "";
      armComposerFill(data.sessionId, text);
      scheduleComposerFill(data.sessionId, text);
      await openRewoundSession(sessions, data.sessionId);
      scheduleComposerFill(data.sessionId, text);
    } catch {
    }
  };
  const timer = typeof window !== "undefined" && window.setInterval ? window.setInterval(tick, 1200) : null;
  return () => {
    if (timer && typeof window !== "undefined" && window.clearInterval)
      window.clearInterval(timer);
  };
}
function installRewindDraftSync(ctx) {
  bindRewindHost(ctx);
  ctx.slots.inject(
    "conversation.input.right",
    () => ctx.slots.register(
      {
        name: "conversation.input.right",
        id: "dsh-purge-draft-sync",
        order: 20,
        inject: (sessionId) => ({ sessionId })
      },
      RewindDraftSync
    )
  );
  ctx.effect(() => installRewindWatch(ctx), "dsh-purge: rewind watch");
}

// src/components/welcome.js
var rd2 = __toESM(require("react-dom"), 1);

// src/styles/welcome.css
var welcome_default = "/* The first-run dialog is rendered before any settings page. It must own its\r\n   styles and cannot depend on the optional drill vendor stylesheet. */\r\n.dshpp-welcome-mask {\r\n  position: fixed;\r\n  inset: 0;\r\n  z-index: 2147483000;\r\n  display: grid;\r\n  place-items: center;\r\n  padding: 24px;\r\n  overflow: auto;\r\n  box-sizing: border-box;\r\n  background: rgb(0 0 0 / 35%);\r\n  color: var(--dsw-alias-label-primary, #171717);\r\n  font-family: inherit;\r\n  font-size: 14px;\r\n  line-height: 1.6;\r\n  text-align: left;\r\n}\r\n.dshpp-welcome-card {\r\n  width: min(600px, 100%);\r\n  max-height: calc(100dvh - 48px);\r\n  overflow: auto;\r\n  box-sizing: border-box;\r\n  padding: 24px;\r\n  border: 1px solid var(--dsw-alias-border-l1, #ddd);\r\n  border-radius: 16px;\r\n  background: var(--dsw-alias-bg-layer-1, #fff);\r\n  box-shadow: 0 16px 64px rgb(0 0 0 / 18%);\r\n}\r\n.dshpp-welcome-card h2 {\r\n  margin: 0 0 6px;\r\n  font: inherit;\r\n  font-size: 20px;\r\n  font-weight: 600;\r\n}\r\n.dshpp-welcome-card h3 {\r\n  margin: 16px 0 6px;\r\n  font: inherit;\r\n  font-weight: 600;\r\n}\r\n.dshpp-welcome-lead {\r\n  color: var(--dsw-alias-label-secondary, #666);\r\n}\r\n.dshpp-welcome-warn {\r\n  margin: 16px 0;\r\n  padding: 12px;\r\n  border-radius: 8px;\r\n  background: var(--dsw-alias-bg-layer-2, #f5f5f5);\r\n}\r\n.dshpp-welcome-legal p {\r\n  margin: 10px 0;\r\n}\r\n.dshpp-welcome-legal a {\r\n  color: var(--dsw-alias-label-brand, #436ee8);\r\n  overflow-wrap: anywhere;\r\n}\r\n.dshpp-welcome-check {\r\n  display: flex;\r\n  align-items: flex-start;\r\n  gap: 10px;\r\n  margin-top: 20px;\r\n  cursor: pointer;\r\n}\r\n.dshpp-welcome-check input {\r\n  flex: 0 0 auto;\r\n  width: 16px;\r\n  height: 16px;\r\n  margin: 4px 0 0;\r\n  accent-color: var(--dsw-alias-label-brand, #436ee8);\r\n}\r\n.dshpp-welcome-ops {\r\n  display: flex;\r\n  justify-content: flex-end;\r\n  margin-top: 20px;\r\n}\r\n.dshpp-welcome-ops button {\r\n  min-height: 36px;\r\n  padding: 8px 16px;\r\n  border: 0;\r\n  border-radius: 8px;\r\n  background: var(--dsw-alias-label-primary, #171717);\r\n  color: var(\r\n    --dsw-alias-label-primary-inverted,\r\n    var(--dsw-alias-bg-layer-1, #fff)\r\n  );\r\n  font: inherit;\r\n  cursor: pointer;\r\n}\r\n.dshpp-welcome-ops button:disabled {\r\n  opacity: 0.4;\r\n  cursor: default;\r\n}\r\n.dshpp-welcome-ops button:focus-visible,\r\n.dshpp-welcome-check input:focus-visible {\r\n  outline: 2px solid var(--dsw-alias-label-brand, #436ee8);\r\n  outline-offset: 3px;\r\n}\r\n@media (max-height: 600px) {\r\n  .dshpp-welcome-mask {\r\n    padding: 12px;\r\n  }\r\n  .dshpp-welcome-card {\r\n    max-height: calc(100dvh - 24px);\r\n    padding: 18px;\r\n  }\r\n}\r\n\r\n/* Phone WebViews can put native navigation over the top-left of the page.\r\n   Reserve its row; keep a single scroll region for long notice text. */\r\n@media (max-width: 600px) and (min-height: 500px) {\r\n  .dshpp-welcome-mask {\r\n    padding: max(76px, env(safe-area-inset-top)) 12px\r\n      max(20px, env(safe-area-inset-bottom));\r\n    grid-template: minmax(0, 1fr) / minmax(0, 1fr);\r\n  }\r\n  .dshpp-welcome-card {\r\n    display: grid;\r\n    grid-template-rows: auto minmax(0, 1fr) auto auto;\r\n    max-height: 100%;\r\n    padding: 16px;\r\n  }\r\n  .dshpp-welcome-copy {\r\n    overflow: auto;\r\n    overscroll-behavior: contain;\r\n  }\r\n  .dshpp-welcome-check,\r\n  .dshpp-welcome-ops {\r\n    margin-top: 10px;\r\n  }\r\n}\r\n\r\n/* On touch and narrow screens the notice occupies the plugin page only. */\r\n.dshpp-welcome-mask.is-inline {\r\n  position: relative;\r\n  inset: auto;\r\n  z-index: auto;\r\n  padding: 12px;\r\n  background: transparent;\r\n}\r\n";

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
  if (!props.inline && rd2?.createPortal && typeof document !== "undefined" && document.body)
    return rd2.createPortal(node, document.body);
  return node;
}

// src/entry.js
var name = true ? "dsh-purge-community" : "dsh-purge-panel";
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
      repo: true ? "https://github.com/xiaojiuop/dsh-purge" : void 0
    },
    h(PurgePage)
  );
}
function DetailSettings({ view } = {}) {
  if (view === "summary")
    return h("span", null, "Purge \xB7 1.8.22");
  return h("div", { className: "dshpp-detail-settings" }, h(NoticePage));
}
function PanelOverlays() {
  const compact = useCompactNotice();
  return h(
    import_react.default.Fragment,
    null,
    h("style", null, PURGE_CSS),
    compact ? null : h(WelcomeNotice, {
      repo: true ? "https://github.com/xiaojiuop/dsh-purge" : void 0
    }),
    h(CompactionGuardNotice)
  );
}
function apply(ctx) {
  ctx.effect(() => installLegacyVisibility(), "panel legacy visibility");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "panel locale");
  const t = ctx.locale.bind(NS);
  setTranslate(t);
  if (true) {
    ctx.effect(() => {
      let alive = true;
      apiJson("/dsh-purge/lifecycle").then((result) => {
        if (alive && result?.ok && !result.paused && !result.resume_restart_required)
          installRuntime(ctx);
      }).catch((error) => {
        if (alive && error.status === 404) installRuntime(ctx);
      });
      return () => {
        alive = false;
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
        key: true ? "dsh-purge-community" : "dsh-purge-panel",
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
        key: name + "#" + (true ? "dsh-purge" : "dsh-purge-panel"),
        inject: () => ({ t })
      },
      DetailSettings
    )
  );
}
function installRuntime(ctx) {
  ctx.inject(["sessions", "uiWorkspace"], (host3) => {
    host3.effect(() => bindSessionContext(host3), "panel session context");
  });
  ctx.inject(
    ["sessions", "uiWorkspace", "conversation"],
    (host3) => installRewindDraftSync(host3)
  );
  ctx.slots.inject(
    "shell.overlay",
    () => ctx.slots.register(
      {
        name: "shell.overlay",
        id: "dsh-purge-panel-overlays",
        order: 60
      },
      PanelOverlays
    )
  );
}

return module.exports;
}});})();
