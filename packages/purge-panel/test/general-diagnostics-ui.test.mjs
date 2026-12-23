import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { transformSync } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act, create } from "react-test-renderer";
import * as locale from "../src/shared/locale.js";

// Transform one component file at a time. Never resolve the panel dependency
// tree or load the host. Only the supplied stubs and real locale are available.
function isolated(name, stubs) {
  const file = new URL("../src/components/" + name + ".js", import.meta.url);
  const { code } = transformSync(readFileSync(file, "utf8"), { format: "cjs" });
  const module = { exports: {} };
  const imports = new Map(
    Object.entries({
      "../shared/locale.js": locale,
      "../shared/react.js": { ...React, h: React.createElement },
      ...stubs,
    }),
  );
  runInNewContext(
    code,
    {
      module,
      require: (id) => imports.get(id) ?? {},
      __PANEL_VERSION__: "test",
    },
    { filename: name },
  );
  return module.exports;
}

afterEach(() => locale.setTranslate(undefined));
const { StatusStrip, LayoutNotice, VersionNotice } = isolated("page", {
  "./primitives.js": { HelpTip: ({ children }) => children },
  "./patch-status.js": { patchEvidence: () => ({ kind: "unknown" }) },
});
const render = (component, info) =>
  renderToStaticMarkup(React.createElement(component, { info }));

test("host language switches refresh the compatibility tip and layout notices", () => {
  let lang = locale.en;
  locale.setTranslate((key) => lang[key]);
  const compat = {
    compatibility: {
      level: "qualified",
      message:
        "DSH 0.3.0-rc.4：逐条补丁锚点已回归验证，可直接应用；写入前自动备份。",
    },
  };
  const electron = {
    host_layout: {
      note: "当前服务启动入口指向 app.asar；此证据不等于磁盘目录内容已加载。 runtime/bin 未找到",
    },
  };
  const tauri = {
    host_layout: {
      family: "tauri",
      note: "Tauri Desktop：已核实托管归档内的 DSH 1.2 和 CLI 入口。 此诊断仅读取当前入口，不执行换包。",
    },
  };
  for (lang of [locale.en, locale.zh, locale.en]) {
    const english = lang === locale.en;
    assert.match(
      render(StatusStrip, compat),
      english ? /0\.3\.0-rc\.4 passed regression/ : /逐条补丁锚点/,
    );
    assert.match(
      render(LayoutNotice, electron),
      english
        ? /app\.asar.*does not confirm.*runtime\/bin was not found/
        : /不能证明|不等于磁盘目录/,
    );
    assert.match(
      render(LayoutNotice, tauri),
      english ? /Verified DSH 1\.2/ : /已核实托管归档/,
    );
  }
});

test("status failures show translated notices and escape unknown dynamic details", () => {
  locale.setTranslate((key) => locale.en[key]);
  assert.match(
    render(VersionNotice, {
      ok: false,
      error: "连不上接口，请确认 dsh 还在跑后 Ctrl+F5",
    }),
    /press Ctrl\+F5\. Host/,
  );
  assert.match(
    render(VersionNotice, { ok: false, error: "<file> & {error}" }),
    /&lt;file&gt; &amp; \{error\}/,
  );
});

test("compaction alert translates a mock warning again when the locale changes", async () => {
  let lang = locale.en;
  locale.setTranslate((key) => lang[key]);
  const { CompactionGuardSection } = isolated("compaction-guard", {
    "../api/client.js": {
      apiJson: async () => ({ warning: "无效的会话标识", mode: "off" }),
    },
    "../state/session-context.js": { useCurrentSessionId: () => null },
    "./patch-status.js": { Switch: () => null },
    "./primitives.js": { Btn: () => null },
  });
  let tree;
  const view = () =>
    React.createElement(CompactionGuardSection, { active: false });
  try {
    await act(async () => {
      tree = create(view());
    });
    const alert = () => tree.root.findByProps({ role: "alert" }).children[0];
    assert.equal(alert(), "Invalid session ID.");
    lang = locale.zh;
    act(() => tree.update(view()));
    assert.equal(alert(), "无效的会话标识");
  } finally {
    act(() => tree?.unmount());
  }
});
