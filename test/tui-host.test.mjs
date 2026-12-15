import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  currentHost,
  resolveInstance,
  resolveProfile,
  resolveProfileHost,
  setRuntimeProfileContext,
  profileUsesTui,
} from "../lib/instance.js";
import { detectSurface } from "../lib/surface.js";
import { hostAdapter } from "../lib/host.js";
import { selfCheck } from "../lib/selfcheck.js";
import { compatibility } from "../lib/community.js";

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function fixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-tui-")));
  const home = path.join(root, "home");
  const profile = path.join(home, "profiles", "dsh-tui");
  const prefix = path.join(root, "npm");
  const host = path.join(prefix, "node_modules", "@deepseek-ai");
  const dsh = path.join(host, "dsh");
  const bin = path.join(prefix, "bin");
  fs.mkdirSync(profile, { recursive: true });
  fs.mkdirSync(path.join(dsh, "lib"), { recursive: true });
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(profile, "package.json"), JSON.stringify({
    name: "dsh-profile-dsh-tui",
    dependencies: { "@deepseek-harness-tui/dsh-tui": "0.20.2" },
  }));
  fs.writeFileSync(path.join(dsh, "package.json"), JSON.stringify({
    name: "@deepseek-ai/dsh", version: "0.2.1-rc.5", bin: { dsh: "lib/bin.js" },
  }));
  fs.writeFileSync(path.join(dsh, "lib", "bin.js"), "// dsh cli\n");
  for (const pkg of ["dsh-agent-loop", "dsh-system-prompt", "dsh-agent-instructions"]) {
    fs.mkdirSync(path.join(host, pkg, "lib"), { recursive: true });
    fs.writeFileSync(path.join(host, pkg, "package.json"), JSON.stringify({
      name: `@deepseek-ai/${pkg}`, version: "0.2.1-rc.5",
    }));
  }
  return { root, home, profile, host, dsh, bin };
}

test("dsh-tui profileContext supplies the in-process kernel host and profile", t => {
  const f = fixture();
  const tuiEntry = path.join(f.profile, "node_modules", "@deepseek-harness-tui", "dsh-tui",
    "lib", "types", "dsh-adapter", "host-entry.js");
  const ctx = {
    get(name) {
      if (name !== "profileContext") return undefined;
      return {
        name: "dsh-tui",
        dir: f.profile,
        home: f.home,
        installAnchor: path.join(f.dsh, "package.json"),
      };
    },
  };
  setRuntimeProfileContext(ctx, {});
  t.after(() => {
    setRuntimeProfileContext(null);
    fs.rmSync(f.root, { recursive: true, force: true });
  });

  const argv = ["node", tuiEntry];
  const env = {};
  assert.equal(currentHost({ env, argv }), f.host);
  assert.equal(resolveInstance({ env, argv }).resolved, true);
  const selected = resolveProfile(f.home, { env, argv });
  assert.equal(selected.directory, f.profile);
  assert.equal(selected.source, "宿主 profileContext");
  assert.equal(detectSurface({ env, argv }), "tui");
});

test("standalone dsh-tui CLI resolves the DSH kernel from the same PATH entry", t => {
  const f = fixture();
  t.after(() => fs.rmSync(f.root, { recursive: true, force: true }));
  assert.equal(profileUsesTui(f.profile), true);

  // npm-style symlink launcher
  const linkedBin = path.join(f.bin, "dsh");
  fs.symlinkSync(path.join(f.dsh, "lib", "bin.js"), linkedBin);
  env: {
    const env = { PATH: f.bin, DSH_HOME: f.home };
    assert.equal(resolveProfileHost(f.home, { env, argv: [] }), f.host);
  }
  fs.unlinkSync(linkedBin);

  // npm/pnpm shell wrapper that mentions a JS entry without being a symlink
  fs.writeFileSync(linkedBin, '#!/bin/sh\nexec node "$basedir/../node_modules/@deepseek-ai/dsh/lib/bin.js" "$@"\n', { mode: 0o755 });
  assert.equal(resolveProfileHost(f.home, { env: { PATH: f.bin, DSH_HOME: f.home }, argv: [] }), f.host);

  // The PATH fallback is limited to profiles that actually use dsh-tui.
  const web = path.join(f.home, "profiles", "web");
  fs.mkdirSync(web, { recursive: true });
  fs.writeFileSync(path.join(web, "package.json"), "{}");
  assert.equal(resolveProfileHost(f.home, {
    env: { PATH: f.bin, DSH_HOME: f.home, DSH_PROFILE: "web" }, argv: [],
  }), "");
});

test("TUI adapter leaves restart to the user instead of spawning dsh web", () => {
  const adapter = hostAdapter("tui");
  const planned = adapter.scheduleRestart();
  assert.equal(planned.deferred, true);
  assert.equal(planned.restarting, false);
  assert.match(planned.error, /dsh-tui/);
  assert.match(adapter.restartNote(), /dsh-tui/);
});

test("purge-community --profile dsh-tui reaches the TUI kernel in a standalone process", t => {
  const f = fixture();
  t.after(() => fs.rmSync(f.root, { recursive: true, force: true }));
  fs.symlinkSync(path.join(f.dsh, "lib", "bin.js"), path.join(f.bin, "dsh"));
  const env = { ...process.env, HOME: f.root, DSH_HOME: f.home, PATH: f.bin };
  for (const key of ["DSH_BASE", "PURGE_DSH_CLI", "DSH_PROFILE", "DSH_TUI_PROFILE", "DSH_SURFACE", "DSH_PROFILE_DIR"]) delete env[key];
  const result = spawnSync(process.execPath, [path.join(PLUGIN, "bin", "community.js"), "--profile", "dsh-tui", "status"], { env, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.compatibility.host_version, "0.2.1-rc.5");
  assert.equal(report.host_selection, "explicit-or-running");

  const legacy = spawnSync(process.execPath, [path.join(PLUGIN, "bin", "dsh-purge.js"), "--profile", "dsh-tui", "--status"], { env, encoding: "utf8" });
  assert.equal(legacy.status, 0, legacy.stderr);
  assert.match(legacy.stdout, /插件根 \/ root/);
});

test("selfcheck accepts the dsh-tui profile while headless keeps its support note", async t => {
  const f = fixture();
  t.after(() => {
    setRuntimeProfileContext(null);
    fs.rmSync(f.root, { recursive: true, force: true });
  });
  const coreModule = { ALL_PATCHES: [], patchStatus: async () => ({}) };
  const report = await selfCheck(f.host, f.home, {
    env: { DSH_PROFILE: "dsh-tui", DSH_SURFACE: "tui" }, argv: [], coreModule,
  });
  assert.equal(report.support_note, undefined);
  assert.equal(report.layers.find(layer => layer.kind === "config").detail.profile, "dsh-tui");

  const headless = path.join(f.home, "profiles", "headless");
  fs.mkdirSync(headless, { recursive: true });
  fs.writeFileSync(path.join(headless, "package.json"), "{}");
  const unsupported = await selfCheck(f.host, f.home, {
    env: { DSH_PROFILE: "headless" }, argv: [], coreModule,
  });
  assert.match(unsupported.support_note, /TUI.*headless/);
});

test("global npm install with @deepseek-ai packages nested under dsh keeps the CLI identity", t => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "purge-nested-cli-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dsh = path.join(root, "@deepseek-ai", "dsh");
  const host = path.join(dsh, "node_modules", "@deepseek-ai");
  fs.mkdirSync(path.join(dsh, "lib"), { recursive: true });
  fs.writeFileSync(path.join(dsh, "package.json"), JSON.stringify({
    name: "@deepseek-ai/dsh", version: "0.3.0-rc.2", bin: { dsh: "lib/bin.js" },
  }));
  fs.writeFileSync(path.join(dsh, "lib", "bin.js"), "// dsh cli\n");
  for (const pkg of ["dsh-agent-loop", "dsh-system-prompt", "dsh-agent-instructions"]) {
    fs.mkdirSync(path.join(host, pkg, "lib"), { recursive: true });
    fs.writeFileSync(path.join(host, pkg, "package.json"), JSON.stringify({
      name: `@deepseek-ai/${pkg}`, version: "0.3.0-rc.2",
    }));
  }
  const report = compatibility(host);
  assert.equal(report.cli_version, "0.3.0-rc.2");
  assert.equal(report.level, "qualified");
});
