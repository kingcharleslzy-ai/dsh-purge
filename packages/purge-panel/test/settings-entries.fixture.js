import React from "react";
import * as ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";

const slots = new Map();
window.__ModuleLoader__ = {
  load({ factory }) {
    const plugin = factory((name) => (name === "react" ? React : ReactDOM));
    plugin.apply({
      locale: { register() {}, bind: () => (key) => key },
      slots: {
        inject: (_, fn) => fn(),
        register: (spec, component) =>
          slots.set(spec.name + ":" + (spec.key || spec.id), component),
      },
      inject() {},
      effect() {},
    });
  },
};

const pause = () => new Promise((resolve) => setTimeout(resolve, 20));
async function until(check, label) {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await pause();
  }
  throw Error(label);
}

window.testEntries = async () => {
  const root = createRoot(document.querySelector("main"));
  const select = (id) =>
    document.querySelector("#" + id + ' select[aria-label="更新检查间隔"]');
  const entry = (id, key) =>
    React.createElement(
      "div",
      { id, key: id },
      React.createElement(slots.get(key), { view: "page" }),
    );
  if (!slots.get("sidebar.panellist:dsh-purge"))
    throw Error("missing sidebar link");
  const sidebar = entry("sidebar", "main:dsh-purge");
  const bundle = entry("bundle", "plugins.bundle.config:dsh-purge-community");
  const row = entry("row", "plugins.row.config:dsh-purge-community#dsh-purge");
  // Narrow WebViews and touch PCs must accept the inline notice before settings mount.
  if (__PHONE_WEB__ && !matchMedia("(max-width: 720px)").matches)
    throw Error("dsh-go check requires a narrow viewport");
  if (matchMedia("(max-width: 720px), (pointer: coarse)").matches) {
    root.render(sidebar);
    const notice = () =>
      document.querySelector("#sidebar .dshpp-welcome-mask.is-inline");
    await until(notice, "first-use notice");
    const confirm = notice().querySelector("button");
    if (!confirm.disabled) throw Error("missing first-use consent");
    notice().querySelector("input").click();
    await until(() => !confirm.disabled, "enable confirmation");
    confirm.click();
    await until(() => !notice(), "dismiss first-use notice");
  }
  root.render([sidebar, bundle]);
  await until(
    () => select("sidebar")?.value === "6" && select("bundle")?.value === "6",
    "initial load",
  );
  async function change(from, to, hours) {
    select(from).value = hours;
    select(from).dispatchEvent(new Event("change", { bubbles: true }));
    await until(
      () => select(to)?.value === hours && !select(from)?.disabled,
      from + " → " + to,
    );
  }
  await change("sidebar", "bundle", "12");
  await change("bundle", "sidebar", "24");
  function tab(entry, label) {
    return [...document.querySelectorAll("#" + entry + " [role=tab]")].find(
      (el) => el.textContent === label,
    );
  }
  function button(entry, label) {
    return [
      ...document.querySelectorAll("#" + entry + " .dshpp-presets button"),
    ].find((el) => el.textContent === label);
  }
  const preset = (entry, id) =>
    document.querySelector(
      "#" + entry + ' .dshpp-presets input[value="' + id + '"]',
    );
  for (const entry of ["sidebar", "bundle"]) {
    const names = [
      ...document.querySelectorAll("#" + entry + " [role=tab]"),
    ].map((el) => el.textContent);
    if (names.slice(0, 3).join("/") !== "状态/预设/提示词")
      throw Error("preset tab order");
    tab(entry, "预设").click();
  }
  await until(
    () => button("sidebar", "白名单") && button("bundle", "白名单"),
    "preset roster",
  );
  button("sidebar", "白名单").click();
  await until(() => preset("sidebar", "work"), "allowlist");
  if (preset("sidebar", "work").checked)
    throw Error("unexpected auto-selection");
  preset("sidebar", "work").click();
  await until(
    () => !button("sidebar", "保存并生效").disabled,
    "save on sidebar",
  );
  button("sidebar", "保存并生效").click();
  const dialog = () => document.querySelector(".dshpp-scope-dialog[open]");
  await until(dialog, "restart prompt");
  if (
    !dialog().textContent.includes("2 个宿主文件") ||
    !dialog().textContent.includes(__PHONE_WEB__ ? "重启当前 DSH 服务" : "⌘Q")
  )
    throw Error("restart instructions for the current host");
  dialog().querySelector("button").click();
  await until(() => !dialog(), "dismiss restart");
  await until(
    () =>
      preset("bundle", "work")?.checked && !preset("bundle", "work").disabled,
    "sidebar → bundle",
  );
  if (preset("bundle", "new").checked) throw Error("new preset auto-selected");
  for (const [id, label] of [
    ["ptc", "智能体模式"],
    ["standard", "传统模式"],
    ["cordis", "创造模式"],
  ]) {
    const input = preset("bundle", id);
    if (
      input.checked ||
      input.disabled ||
      !input.closest("label").textContent.includes(label)
    )
      throw Error("unexpected session mode " + id);
  }
  // A change of draft must not move the next tap target under a user's finger.
  const bundlePanel = document.querySelector("#bundle");
  bundlePanel.style.maxWidth = "360px";
  const rowTop = () => preset("bundle", "play").getBoundingClientRect().top;
  const checkPosition = (before) => {
    const shift = rowTop() - before;
    if (Math.abs(shift) > 0.5)
      throw Error("preset moved vertically by " + shift + " CSS pixels");
  };
  const top = rowTop();
  const counts = () =>
    document.querySelector("#bundle .dshpp-scope-toolbar").textContent;
  preset("bundle", "work-child-123").click();
  await until(
    () => counts().includes("已选 1 / 6 · 内部子预设 1 / 1"),
    "separate internal preset count",
  );
  checkPosition(top);
  preset("bundle", "work-child-123").click();
  await until(
    () => counts().includes("内部子预设 0 / 1"),
    "deselect internal preset",
  );
  checkPosition(top);
  preset("bundle", "cordis").click();
  await until(() => preset("bundle", "cordis").checked, "select Creator");
  if (preset("bundle", "standard").checked || preset("bundle", "ptc").checked)
    throw Error("Creator widened selection");
  checkPosition(top);
  if (
    !document
      .querySelector("#bundle .dshpp-presets")
      .textContent.includes("检测到独占提示词")
  )
    throw Error("missing complete preset explanation");
  preset("bundle", "play").click();
  await until(() => !button("bundle", "保存并生效").disabled, "save on bundle");
  button("bundle", "保存并生效").click();
  await until(() => preset("sidebar", "play")?.checked, "bundle → sidebar");
  if (
    !preset("sidebar", "cordis").checked ||
    preset("sidebar", "standard").checked
  )
    throw Error("historical selection changed on reload");
  if (dialog()) throw Error("repeated restart prompt");
  const afterSave = rowTop();
  preset("bundle", "play").click();
  await until(() => !preset("bundle", "play").checked, "edit saved presets");
  checkPosition(afterSave);
  root.render(row);
  await until(() => select("row")?.value === "24", "row detail after remount");
  // Exercise the shipped page, not just the count helpers. Tab return and
  // manual refresh must update both displays from the same request.
  const originalFetch = window.fetch;
  let second = "pending";
  let editableReads = 0;
  let restoreCalls = 0;
  window.fetch = (input, init) => {
    const path = new URL(input, location.href).pathname;
    if (path.endsWith("/dsh-purge/revert")) {
      restoreCalls++;
      return Promise.resolve(
        Response.json(
          { ok: false, error: "fixture-restore-error" },
          { status: 500 },
        ),
      );
    }
    if (path.endsWith("/override") || path.endsWith("/own-servers"))
      editableReads++;
    if (!path.endsWith("/dsh-purge/status")) return originalFetch(input, init);
    return Promise.resolve(
      Response.json(
        second === "error"
          ? { ok: false, error: "test-read-failure" }
          : {
              ok: true,
              ai_base: "fixture",
              surface: __PHONE_WEB__ ? "web" : "desktop",
              patch_status: {
                1: "applied",
                2: second,
                18: "disabled",
                82: "na",
              },
            },
      ),
    );
  };
  try {
    const tabs = document.querySelectorAll("#row [role=tab]");
    const scan = () => document.querySelector("#row .dshpp-scan").click();
    const both = (n) =>
      document
        .querySelector("#row .dshpp-strip")
        ?.textContent.includes(n + "/2") &&
      document.querySelector("#row .dshpp-fold-n")?.textContent === n + " / 2";
    scan();
    await until(() => both(1), "initial 1/2");
    const hint = document.querySelector("#row .dshpp-verdict")?.textContent;
    if (!hint?.includes(__PHONE_WEB__ ? "重启当前 DSH 服务" : "完整退出"))
      throw Error("wrong restart target for pending patches");
    tab("row", "规则").click();
    await until(
      () => tab("row", "规则").getAttribute("aria-selected") === "true",
      "left status",
    );
    second = "applied";
    tabs[0].click();
    await until(() => both(2), "return refreshed header and detail together");
    const detail = () => document.querySelector("#row .dshpp-patch-details");
    if (
      detail().open ||
      document.querySelector("#row .dshpp-bar .is-ok").style.width !== "100%"
    )
      throw Error("disabled and inapplicable patches must not shorten the bar");
    second = "partial";
    scan();
    await until(() => both(1) && detail().open, "expand partial host changes");
    second = "error";
    scan();
    await until(
      () =>
        document
          .querySelector("#row .dshpp-strip")
          ?.textContent.includes("evidence.unknown") &&
        document.querySelector("#row .dshpp-fold-n")?.textContent ===
          "detail.unknown",
      "failed refresh invalidates both views",
    );
    second = "pending";
    scan();
    await until(() => both(1), "successful retry");
    if (detail().open) throw Error("stale error after refresh");
    const admin = document.querySelector("#row .dshpp-admin");
    admin.querySelector("summary").click();
    admin.querySelector(".dshpp-admin-actions button").click();
    const error = ".dshpp-notice[role=alert]";
    await until(
      () =>
        admin
          .querySelector(error)
          ?.textContent.includes("fixture-restore-error"),
      "restore failure next to button",
    );
    admin.querySelector("summary").click();
    await until(
      () =>
        document
          .querySelector("#row .dshpp-status-body > " + error)
          ?.textContent.includes("fixture-restore-error"),
      "restore failure survives closing advanced actions",
    );
    if (restoreCalls !== 1) throw Error("restore was replayed");
    if (editableReads !== 0)
      throw Error("status refresh reloaded editable fields");
  } finally {
    window.fetch = originalFetch;
  }
  root.unmount();
};
