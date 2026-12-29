// 证据账本必须能挂在真实红队库上，路径导入必须挡住越界源文件。
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RedteamStore, dispatch } from "../lib/redteam/store-core.js";
import { EvidenceLedger, UnknownRegistry } from "../lib/redteam/evidence-ledger.mjs";
import { parseTarget, buildHttpRequest, buildCurlCommand } from "../lib/redteam/report-replay.js";

const withStore = (fn) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rt-store-"));
  const store = new RedteamStore(root);
  try {
    return fn(store, root);
  } finally {
    // Windows 上 SQLite 句柄没关时删目录会 EBUSY；先关库再清临时目录。
    try { store.close?.(); } catch { /* 已关闭 */ }
    fs.rmSync(root, { recursive: true, force: true });
  }
};

test("ledger reads and writes through the real store handle", () => {
  withStore((store) => {
    const id = store.openEngagement("ledger-fixture", "10.0.0.5").id;
    const ledger = new EvidenceLedger(store.db(id));
    const rec = ledger.record({ operation: "nmap_scan", result: { port: 22 }, confidence: "observed", engagement_id: id });
    assert.equal(rec.ok, true);
    assert.equal(ledger.list({ engagement_id: id }).length, 1);

    const unknown = new UnknownRegistry(store.db(id));
    const u = unknown.record({ question: "is 10.0.0.5:8080 admin?", domain: "web" });
    assert.equal(u.ok, true);
    assert.equal(unknown.list({}).length, 1);
  });
});

test("engagement ids cannot escape the engagements directory", () => {
  withStore((store) => {
    assert.throws(() => store.dirOf("../../etc"), /outside allowed roots|允许的根|path/i);
  });
});

test("imports stay within this engagement", () => {
  withStore((store, root) => {
    const id = store.openEngagement("guard-fixture", "10.0.0.6").id;
    const other = path.join(root, "another-task.txt");
    fs.writeFileSync(other, "private fixture");
    assert.throws(() => store.addShot(id, { path: other }), /outside allowed roots/i);
    const incoming = path.join(store.dirOf(id), "incoming");
    fs.mkdirSync(incoming);
    fs.writeFileSync(path.join(incoming, "sample.txt"), "ok");
    assert.ok(store.addShot(id, { path: "incoming/sample.txt" }));

  });
});

test("reject aliased ids and linked import sources and output directories", () => withStore((store, root) => {
  const { id } = store.openEngagement("demo");
  for (const alias of [".", "../demo", "a/../demo", "a\\demo", "C:demo", "demo.", "con"]) {
    assert.throws(() => store.dirOf(alias), /path/i);
  }
  const outside = path.join(root, "other-task");
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, "marker.txt"), "untouched");
  const linkType = process.platform === "win32" ? "junction" : "dir";
  for (const name of ["incoming", "shots", "attack-files"]) {
    fs.symlinkSync(outside, path.join(store.dirOf(id), name), linkType);
  }
  const file = {target:"demo", name:"marker.txt", evidence:"fixture", content:"changed"};
  assert.throws(() => store.addAttackFile(id, file), /symbolic link|outside allowed/i);
  assert.throws(() => store.addShot(id, {file:"marker.txt", data_base64:"aGk="}), /symbolic link|outside allowed/i);
  fs.unlinkSync(path.join(store.dirOf(id), "shots"));
  assert.throws(() => store.addShot(id, {path:"incoming/marker.txt"}), /outside allowed/i);
  assert.deepEqual(fs.readdirSync(outside), ["marker.txt"]);
  assert.equal(fs.readFileSync(path.join(outside, "marker.txt"), "utf8"), "untouched");
}));

test("report-replay parseTarget preserves query strings and strips userinfo", () => {
  assert.deepEqual(parseTarget("http://10.0.0.5:8080/api/items?id=1&v=2#frag"), {
    scheme: "http",
    host: "10.0.0.5",
    port: 8080,
    path: "/api/items?id=1&v=2",
    authority: "10.0.0.5:8080",
    ipv6: false,
  });
  assert.equal(parseTarget("http://10.0.0.5?v=1#top").path, "/?v=1");
  assert.deepEqual(parseTarget("https://admin:p@ss@[2001:db8::1]:8443/x?k=v"), {
    scheme: "https",
    host: "2001:db8::1",
    port: 8443,
    path: "/x?k=v",
    authority: "[2001:db8::1]:8443",
    ipv6: true,
  });
  assert.equal(parseTarget("http://user@/"), null);
  assert.equal(parseTarget("http://:8080/"), null);
});

test("report-replay buildHttpRequest emits Host header, preserves query, and avoids duplicate Host", () => {
  const req = buildHttpRequest({ url: "http://10.0.0.5:8080/api?id=1" });
  const lines = req.split("\r\n");
  assert.equal(lines[0], "GET /api?id=1 HTTP/1.1");
  assert.equal(lines[1], "Host: 10.0.0.5:8080");

  const defaultPortReq = buildHttpRequest({ url: "https://example.com/login" });
  assert.match(defaultPortReq, /^GET \/login HTTP\/1\.1\r\nHost: example\.com\r\n/);

  const ipv6Req = buildHttpRequest({ url: "https://admin:secret@[2001:db8::1]:8443/v1?ok=1" });
  assert.match(ipv6Req, /^GET \/v1\?ok=1 HTTP\/1\.1\r\nHost: \[2001:db8::1\]:8443\r\n/);
  assert.doesNotMatch(ipv6Req, /admin:secret/);

  const customHost = buildHttpRequest({
    url: "http://10.0.0.5/admin",
    headers: ["Host: vhost.internal", "Authorization: Bearer tok"],
  });
  const hostLines = customHost.split("\r\n").filter((l) => /^host:/i.test(l));
  assert.deepEqual(hostLines, ["Host: vhost.internal"]);
  assert.match(customHost, /Authorization: \[REDACTED\]/);
  assert.doesNotMatch(customHost, /Bearer tok/);
});

test("report exports hide authentication without changing the local evidence", () => withStore((store) => {
  const { id } = store.openEngagement("privacy", ["192.0.2.10/32"]);
  const db = store.db(id);
  store.seedScorePoints(id);
  const point_id = db.prepare("SELECT id FROM score_point WHERE enabled=1 ORDER BY id LIMIT 1").get().id;
  const asset_id = Number(db.prepare("INSERT INTO asset (segment_cidr, ip) VALUES (?, ?)")
    .run("192.0.2.10/32", "192.0.2.10").lastInsertRowid);
  const target = "https://192.0.2.10/status?tab=one&api_key=privateQuery";
  const url = target.replace("://", "://demo:privateUser@");
  const { id: vuln_id } = store.addVuln(id, { target: url, title: "fixture", status: "confirmed", severity: "medium" });
  const request = [
    "GET /status?tab=one&access_token=privatePath HTTP/1.1",
    "Host: 192.0.2.10", "Authorization: Bearer privateHeader", "Cookie: sid=privateCookie; other=privateOther",
    "Content-Type: application/json", "", '{"password":"privateBody","visible":true}',
  ].join("\r\n");
  const response = 'HTTP/1.1 200 OK\r\nSet-Cookie: sid=privateSession\r\n\r\n{"access_token":"privateResponse"}';
  store.addHttpEvidence(id, { vuln_id, url, request, response });
  store.addCredential(id, { asset_id, host: "192.0.2.10", username: "example", secret_value: "privateValue" });
  store.addScoreHit(id, { point_id, asset_id, target, vuln_id, evidence: "sample", note: "privateValue" });

  const score = store.scoreReport(id);
  const report = store.report(id);
  const grouped = store.reportTargets(id);
  const command = buildCurlCommand({ url, headers: ["Authorization: Basic privateAuth"], cookie: "sid=private'Cookie" });
  for (const output of [score, report, grouped, command]) {
    assert.doesNotMatch(JSON.stringify(output), /private[A-Z']/);
    assert.match(JSON.stringify(output), /\[REDACTED\]/);
  }
  assert.deepEqual(grouped.targets.map(t => t.key), ["192.0.2.10"]);
  assert.equal(score.items[0].trace.credentials[0].secret_value, "[REDACTED]");
  assert.match(score.items[0].requests[0].request, /Content-Type: application\/json/);
  assert.match(score.markdown, /tab=one/);
  assert.match(report.markdown, /"visible":true/);
  assert.equal(store.listHttpEvidence(id)[0].request, request);
  assert.equal(store.listHttpEvidence(id)[0].response, response);
  assert.equal(store.listCredentials(id)[0].secret_value, "privateValue");
}));

test("#501 nuclei templates index excludes non-templates, returns categories, empty-query list and pagination", () => withStore((store, root) => {
  const tplDir = path.join(root, "toolkit", "nuclei-templates");
  fs.mkdirSync(path.join(tplDir, "http", "cves", "2024"), { recursive: true });
  fs.mkdirSync(path.join(tplDir, "http", "exposures"), { recursive: true });
  fs.mkdirSync(path.join(tplDir, ".github", "workflows"), { recursive: true });
  fs.mkdirSync(path.join(tplDir, "profiles"), { recursive: true });
  fs.mkdirSync(path.join(tplDir, "helpers"), { recursive: true });
  fs.writeFileSync(path.join(tplDir, "http", "cves", "2024", "CVE-2024-0001.yaml"), "id: CVE-2024-0001\ninfo:\n  name: Redis RCE 1\n  severity: critical\n  tags: cve,rce,redis\n");
  fs.writeFileSync(path.join(tplDir, "http", "cves", "2024", "CVE-2024-0002.yaml"), "id: CVE-2024-0002\ninfo:\n  name: Redis RCE 2\n  severity: high\n  tags: cve,rce,redis\n");
  fs.writeFileSync(path.join(tplDir, "http", "cves", "2024", "CVE-2024-0003.yaml"), "id: CVE-2024-0003\ninfo:\n  name: Demo SQLi\n  severity: high\n  tags: cve,sqli,demo\n");
  fs.writeFileSync(path.join(tplDir, "http", "exposures", "config-leak.yaml"), "id: config-leak\ninfo:\n  name: Config Info Leak\n  severity: medium\n  tags: exposure,leak\n");
  // Non-template YAML files that must not be counted.
  fs.writeFileSync(path.join(tplDir, ".github", "workflows", "ci.yml"), "name: CI\non: push\n");
  fs.writeFileSync(path.join(tplDir, "profiles", "default.yml"), "id: profile\n");
  fs.writeFileSync(path.join(tplDir, "helpers", "helper.yaml"), "name: helper\n");
  fs.writeFileSync(path.join(tplDir, ".pre-commit-config.yml"), "repos: []\n");

  // Legacy v1 cache without byCategory must rebuild automatically.
  fs.mkdirSync(store.pocsDirOf(), { recursive: true });
  const cachePath = path.join(store.pocsDirOf(), ".nuclei-index.json");
  fs.writeFileSync(cachePath, JSON.stringify({ built_at: Date.now(), dir: tplDir, items: [["stale.yaml", "stale", "low", ""]] }));

  const stats = store.templateStats();
  assert.equal(stats.dir, tplDir);
  assert.equal(stats.total, 4);
  assert.equal(stats.cve, 3);
  assert.ok(Array.isArray(stats.byCategory) && stats.byCategory.length >= 10);
  const byCode = Object.fromEntries(stats.byCategory.map((c) => [c.code, c.n]));
  assert.equal(byCode.rce, 2);
  assert.equal(byCode.sqli, 1);
  assert.equal(byCode["info-leak"], 1);
  assert.equal(stats.byCategory.reduce((sum, c) => sum + c.n, 0), 4);

  // Empty search returns first page with pagination metadata and byCategory.
  const page0 = dispatch(store, { op: "pocSearch", templateOffset: 0, templateLimit: 2 });
  assert.equal(page0.ok, true);
  assert.equal(page0.templates.total, 4);
  assert.equal(page0.templates.matched, 4);
  assert.equal(page0.templates.offset, 0);
  assert.equal(page0.templates.items.length, 2);
  assert.ok(Array.isArray(page0.templates.byCategory));

  // Second page advances offset without repeating page 0.
  const page1 = dispatch(store, { op: "pocSearch", templateOffset: 2, templateLimit: 2 });
  assert.equal(page1.templates.offset, 2);
  assert.equal(page1.templates.matched, 4);
  assert.equal(page1.templates.items.length, 2);
  assert.notEqual(page1.templates.items[0].path, page0.templates.items[0].path);

  // Category-only filter (empty q) and comma-separated multi-category filter.
  const rceOnly = dispatch(store, { op: "pocSearch", category: "rce", templateOffset: 0, templateLimit: 10 });
  assert.equal(rceOnly.templates.matched, 2);
  assert.equal(rceOnly.templates.items.length, 2);
  assert.ok(rceOnly.templates.items.every((item) => item.category === "rce"));

  const multiCat = store.searchTemplates("", 10, 0, "rce,sqli");
  assert.equal(multiCat.matched, 3);
  assert.equal(multiCat.items.length, 3);

  // Keyword + pagination via templateSearch op.
  const kwPage1 = dispatch(store, { op: "templateSearch", q: "redis", offset: 1, limit: 1 });
  assert.equal(kwPage1.ok, true);
  assert.equal(kwPage1.matched, 2);
  assert.equal(kwPage1.offset, 1);
  assert.equal(kwPage1.items.length, 1);
  assert.match(kwPage1.items[0].path, /CVE-2024-0002\.yaml$/);
}));
