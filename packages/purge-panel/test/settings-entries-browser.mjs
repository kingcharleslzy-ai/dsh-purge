// Chrome exercises the shipped client. Preferences use a temporary home and the DSH registry is simulated in memory.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { listPresets } from "../../../lib/preset-scope.mjs";
import {
  preferences,
  publicPreferences,
  savePreferences,
} from "../../../lib/update-policy.js";

const home = await fs.mkdtemp(path.join(os.tmpdir(), "purge-settings-ui-"));
const writes = [];
const phone = process.platform === "linux";
const fixture = await build({
  entryPoints: [
    fileURLToPath(new URL("settings-entries.fixture.js", import.meta.url)),
  ],
  bundle: true,
  write: false,
  define: {
    "process.env.NODE_ENV": '"production"',
    __PHONE_WEB__: String(phone),
  },
});
const client = await fs.readFile(
  new URL("../../../client.js", import.meta.url),
);
const html =
  '<!doctype html><meta charset=utf-8><main></main><script src="/fixture.js"></script><script src="/client.js"></script><script>testEntries().then(()=>report("ok"),e=>report(String(e))); function report(result){fetch("/result",{method:"POST",body:result});}</script>';
let done;
const result = new Promise((resolve) => {
  done = resolve;
});
let scope = { presetMode: "all", includePresets: [], excludePresets: [] };
const presets = [
  { id: "work", name: "工作" },
  { id: "play", name: "个人" },
];
const server = createServer(async (req, res) => {
  const send = (type, body) => {
    res.setHeader("content-type", type);
    res.end(body);
  };
  try {
    if (req.url === "/") return send("text/html", html);
    if (req.url === "/fixture.js")
      return send("text/javascript", fixture.outputFiles[0].contents);
    if (req.url === "/client.js") return send("text/javascript", client);
    let body = "";
    for await (const part of req) body += part;
    if (req.url === "/result") {
      done(body);
      return res.end();
    }
    if (req.url === "/dsh-purge/notice-v1") {
      if (req.method === "POST")
        assert.equal(req.headers["x-purge-notice"], "v1");
      return send(
        "application/json",
        JSON.stringify({ ok: true, accepted: false }),
      );
    }
    if (req.url === "/dsh-purge/presets") {
      if (req.method === "POST") {
        const { base, presetMode, includePresets, applyScope } =
          JSON.parse(body);
        assert.equal(applyScope, true);
        assert.equal(base, JSON.stringify(scope));
        assert.equal(presetMode, "allowlist");
        scope = { ...scope, presetMode, includePresets };
        presets.find((row) => row.id === "work").completeObserved = true;
        if (presets.length === 2)
          presets.push(
            { id: "new", name: "新建" },
            { id: "work-child-123", name: "子预设" },
            ...(await listPresets({
              agentPresets: {
                remoteExportList: () => ({
                  presets: [{ id: "ptc", isDefault: true }],
                  unavailable: {
                    standard: { id: "standard" },
                    cordis: { id: "standard" },
                  },
                }),
              },
            })),
          );
      }
      return send(
        "application/json",
        JSON.stringify({
          ok: true,
          config: scope,
          transition: {
            restored:
              req.method === "POST" && scope.includePresets.length === 1
                ? 2
                : 0,
            surface: phone ? "web" : "desktop",
          },
          restart_required: scope.presetMode === "allowlist",
          presets,
          base: JSON.stringify(scope),
        }),
      );
    }
    if (req.url === "/dsh-purge/community") {
      if (req.method === "POST") {
        const { op, value } = JSON.parse(body);
        assert.equal(op, "preferences");
        assert.deepEqual(Object.keys(value), ["intervalHours"]);
        savePreferences(home, value);
        writes.push(value.intervalHours);
      }
      return send(
        "application/json",
        JSON.stringify({
          ok: true,
          backups: [],
          update_preferences: publicPreferences(preferences(home)),
        }),
      );
    }
    if (req.url === "/dsh-purge/rules" && req.method === "POST") {
      assert.equal(JSON.parse(body).op, "status");
      return send("application/json", JSON.stringify({ ok: true, rules: [] }));
    }
    assert.equal(req.method, "GET");
    send("application/json", JSON.stringify({ ok: true }));
  } catch (err) {
    done(String(err));
    res.statusCode = 500;
    res.end();
  }
});
let browser, exited, timer;
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  browser = spawn(
    process.env.CHROME_BIN || "google-chrome",
    [
      "--headless",
      // Exercise the dsh-go WebView layout on Linux, keep native pointer detection elsewhere.
      ...(phone ? ["--window-size=390,844"] : []),
      "--disable-extensions",
      "--disable-background-networking",
      "--no-first-run",
      "--user-data-dir=" + path.join(home, "chrome"),
      "http://127.0.0.1:" + server.address().port,
    ],
    { stdio: "ignore" },
  );
  exited = once(browser, "exit");
  const outcome = await Promise.race([
    result,
    exited.then(() => "Chrome exited before reporting"),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve("browser timed out"), 25000);
    }),
  ]);
  assert.equal(outcome, "ok");
  assert.deepEqual(writes, [12, 24]);
  assert.equal(preferences(home).intervalHours, 24);
  console.log(
    "PASS: sidebar → bundle → sidebar; row detail reloaded 24 hours from disk",
  );
} finally {
  clearTimeout(timer);
  if (browser?.pid && browser.exitCode === null) {
    browser.kill();
    await exited;
  }
  server.close();
  server.closeAllConnections();
  await fs.rm(home, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}
