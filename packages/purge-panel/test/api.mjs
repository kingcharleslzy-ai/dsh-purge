import assert from "node:assert/strict";
import { apiUrl, apiTimeoutMs, responseNeedsPrompt } from "../src/api/client.js";
globalThis.window = { location: { origin: "http://fixture" } };

for (const prefix of ["/", "/app/fn-deepseek-harness/"]) {
  const href = "https://host.test:58983" + prefix + "?session=private#chat";
  const moduleUrl =
    "https://host.test:58983" +
    prefix +
    "plugins/dsh-purge-community/client.js?rev=1";
  assert.equal(
    apiUrl("/dsh-purge/status", { href, moduleUrl }),
    "https://host.test:58983" + prefix + "dsh-purge/status",
  );
  assert.equal(
    apiUrl("/", { href, moduleUrl }),
    "https://host.test:58983" + prefix,
  );
}
assert.equal(
  apiUrl("/dsh-purge/status", {
    href: "https://host.test/app/dsh",
    baseURI: "https://evil.test/",
  }),
  "https://host.test/app/dsh/dsh-purge/status",
);
assert.equal(
  apiUrl("https://other.test/file", { href: "https://host.test/app/" }),
  "https://other.test/file",
);
assert.equal(apiTimeoutMs("/dsh-purge/status"), 60000);
assert.equal(apiTimeoutMs("/dsh-purge/apply", { method: "POST" }), 240000);
assert.equal(apiTimeoutMs("/dsh-purge/uninstall", { method: "POST" }), 90000);
assert.equal(responseNeedsPrompt({ needPrompt: true }), true);
assert.equal(responseNeedsPrompt({ ok: true }), false);
console.log("PASS: subpath mounts, timeouts and prompt detection");
