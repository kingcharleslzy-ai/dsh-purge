// Portalled rows belong to PresetPicker on newer hosts. Its CSS module is
// independent of the new-session and composer triggers, even in the same app.
const bindings = new WeakMap();

function field(root, suffix) {
  const element = root.querySelector(`[class*="${suffix}"]`);
  const token =
    element && [...element.classList].find((x) => x.endsWith(suffix));
  if (token && token.length > suffix.length)
    return { element, prefix: token.slice(0, -suffix.length) };
}

export function bindPresetMenu(doc, listPresets) {
  let turn = 0;
  let cleanup = () => {};
  function cancel() {
    turn++;
    cleanup();
  }
  // A native popup has no profile ID. During an overlapping host mount leave
  // it untouched rather than using a roster from another connection.
  const owners = bindings.get(doc) ?? new Set();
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
    const active = () =>
      revision === turn &&
      trigger.isConnected &&
      trigger.getAttribute("aria-expanded") === "true";
    doc.defaultView.setTimeout(async () => {
      if (!active()) return;
      const menus = [...doc.querySelectorAll('[role="menu"]')].filter(
        (menu) => !previous.has(menu) && field(menu, "_itemName"),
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
      const hidden = new Set();
      function restore(button) {
        button.disabled = false;
        button.removeAttribute("data-purge-collapsed-alias");
        hidden.delete(button);
      }
      function reconcile() {
        const rendered = new Map();
        for (const button of menu.querySelectorAll('button[role="menuitem"]')) {
          if (button.closest('[role="menu"]') !== menu) continue;
          const title = field(button, "_itemName");
          if (!title || button.getAttribute("aria-disabled") === "true")
            continue;
          const name = title.element.textContent;
          const description = button.getElementsByClassName(
            title.prefix + "_itemDesc",
          )[0]?.textContent;
          if (!name || !description || (button.disabled && !hidden.has(button)))
            continue;
          const matches = rows.filter(
            (row) => row?.name === name && row.description === description,
          );
          if (matches.length === 1) rendered.set(button, matches[0]);
        }
        const collapse = new Set();
        for (const [button, row] of rendered) {
          const suffix = /^unrestricted-child-([a-f0-9]{10})$/.exec(
            row.id,
          )?.[1];
          const marker = "（历史兼容 · " + suffix + "）";
          if (
            !suffix ||
            !row.name?.endsWith(marker) ||
            row.broken !== undefined ||
            row.isDefault ||
            row.name === seat.element.textContent ||
            button.contains(doc.activeElement)
          )
            continue;
          const canonical = row.name.slice(0, -marker.length);
          if (
            canonical.endsWith(" · 子任务") &&
            [...rendered.values()].some(
              (other) =>
                /^unrestricted-child-[a-f0-9]{10}$/.test(other.id) &&
                other.name === canonical &&
                other.description === row.description &&
                other.broken === undefined,
            )
          )
            collapse.add(button);
        }
        for (const button of hidden) if (!collapse.has(button)) restore(button);
        for (const button of collapse) {
          // DSH walks enabled buttons on arrow keys, including invisible rows.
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
        attributeFilter: ["disabled", "aria-disabled"],
      });
      observer.observe(trigger, {
        attributes: true,
        attributeFilter: ["aria-expanded"],
      });
      observer.observe(doc.body, { childList: true });
      cleanup = () => {
        observer.disconnect();
        for (const button of hidden) restore(button);
        cleanup = () => {};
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
