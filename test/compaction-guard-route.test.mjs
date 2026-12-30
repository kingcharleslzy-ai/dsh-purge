// Owner-authenticated local routes for the compaction guard. All state is
// metadata/counts only; these tests also assert that synthetic canaries never
// appear in route responses.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Context, Service } from "@deepseek-ai/cordis";
import { createCompactionGuard } from "../lib/compaction-guard.js";
import { readTuning, writeTuning } from "../lib/tuning.js";

const BIND = "192.168.1.50";
const CANARY = "CANARY_ROUTE_PRIVATE_9f8e7d6c";

function makeFixture() {
  const events = [
    {
      seq: 1,
      type: "user/message",
      time: 100,
      data: { role: "user", content: [{ type: "text", text: CANARY }] },
    },
    { seq: 2, type: "step/start", time: 110, data: { turn: 4, step: 1 } },
    {
      seq: 3,
      type: "assistant/message",
      time: 120,
      data: {
        turn: 4,
        step: 1,
        message: { role: "assistant", content: [{ type: "text", text: CANARY }] },
        stream: [],
      },
    },
    { seq: 4, type: "compaction/start", time: 1000, data: { compactionId: "c1", turn: 4 } },
    {
      seq: 5,
      type: "compaction/end",
      time: 1250,
      data: { compactionId: "c1", turn: 4, error: "Provider finish_reason: content_filter" },
    },
  ];
  return {
    session: {
      id: "session-id-" + CANARY,
      header: { title: CANARY, cwd: "/tmp/" + CANARY },
      surface: { nodes: [1, 3] },
      snapshotEvents: () => events,
    },
    events,
    error: {
      code: "PI_AI_ERROR",
      message: "Provider finish_reason: content_filter",
      details: CANARY,
    },
  };
}

async function bootRoutes(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "purge-cg-route-"));
  const savedHome = process.env.DSH_HOME;
  const savedTrusted = process.env.PURGE_TRUSTED_HOSTS;
  process.env.DSH_HOME = home;
  delete process.env.PURGE_TRUSTED_HOSTS;

  const { apply } = await import("../lib/index.js");
  class Web extends Service {
    constructor(ctx) {
      super(ctx, "webServer");
      this.routes = new Map();
      this.host = BIND;
      this.port = 43120;
    }
    register(spec) {
      this.routes.set(spec.path, spec);
      return () => this.routes.delete(spec.path);
    }
  }
  const ctx = new Context();
  class Connection extends Service {
    constructor(ctx) {
      super(ctx, "connection");
      this.trustedHosts = [];
    }
    admit(request) {
      return request.headers.cookie === "fixture-owner"
        ? { peer: { principal: { kind: "owner" } } }
        : { rejection: 401 };
    }
  }
  await ctx.plugin(Connection);
  await ctx.plugin(Web);
  try {
    apply(ctx, { enabled: false });
  } catch {
    /* only the web routes are needed here */
  }
  await new Promise((resolve) => setTimeout(resolve, 200));

  t.after(async () => {
    await ctx.fiber.dispose().catch(() => {});
    fs.rmSync(home, { recursive: true, force: true });
    if (savedHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = savedHome;
    if (savedTrusted === undefined) delete process.env.PURGE_TRUSTED_HOSTS;
    else process.env.PURGE_TRUSTED_HOSTS = savedTrusted;
  });

  const call = async (routePath, options = {}) => {
    const { method = "GET", headers = {}, body = null, authenticated = true } = options;
    const spec = ctx.webServer.routes.get(routePath);
    if (!spec) return { registered: false };
    const res = {
      headers: {},
      setHeader() {},
      writeHead(code) {
        this.code = code;
      },
      end(bodyText) {
        this.body = bodyText;
      },
    };
    const chunks = body === null ? [] : [Buffer.from(JSON.stringify(body))];
    const request = Object.assign(Readable.from(chunks), {
      method,
      url: routePath,
      headers: {
        host: `${BIND}:43120`,
        ...(authenticated ? { cookie: "fixture-owner" } : {}),
        ...headers,
      },
    });
    try {
      await spec.handler(request, res);
    } catch (error) {
      return { registered: true, threw: String(error?.message || error) };
    }
    return { registered: true, code: res.code, body: String(res.body || "") };
  };
  return { ctx, call, home };
}

function seedObserved(home) {
  const guard = createCompactionGuard({ home, mode: "observe" });
  const fixture = makeFixture();
  guard.onSessionEvent(fixture.session, fixture.events[3]);
  guard.onSummaryError({
    session: fixture.session,
    sourceEventSeqs: [1, 3],
    error: fixture.error,
  });
  guard.onSessionEvent(fixture.session, fixture.events[4]);
  return { guard, fixture, record: guard.status().sessions[0], key: guard.status().sessions[0].key };
}

test("compaction guard routes require owner authentication and host admission", async (t) => {
  const { call } = await bootRoutes(t);
  const route = "/dsh-purge/compaction-guard";
  assert.equal((await call(route)).registered, true);
  const anonymous = await call(route, { authenticated: false });
  assert.equal(anonymous.code, 401);
  const rebinding = await call(route, {
    headers: { host: "rebind.evil.example:43120", origin: "http://rebind.evil.example:43120" },
  });
  assert.equal(rebinding.code, 403);
  const post = await call(route, {
    method: "POST",
    authenticated: false,
    body: { op: "status" },
  });
  assert.equal(post.code, 401);
});

test("diagnostic status returns counts/structure only and export is retired (formalHits = 0)", async (t) => {
  const { call, home } = await bootRoutes(t);
  const { key } = seedObserved(home);
  const route = "/dsh-purge/compaction-guard";
  const initial = JSON.parse((await call(route)).body);
  assert.equal(initial.mode, "off");
  assert.deepEqual(initial.sessions, []);
  await call(route, {method:"POST",body:{op:"mode",value:"observe"}});
  const status = await call(route);
  assert.equal(status.code, 200);
  assert.equal(status.body.includes(CANARY), false, "status must not leak content/title/session id");
  const parsed = JSON.parse(status.body);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.mode, "observe");
  assert.equal(parsed.sessions.length, 1);
  const record = parsed.sessions[0];
  assert.equal(record.key, key);
  assert.equal(record.key.includes(CANARY), false);
  assert.equal(record.state, "observed");
  assert.equal(record.failure_class, "content_filter");
  assert.equal(record.failed_compactions, 1);
  assert.equal(record.failed_duration_ms, 250);
  assert.equal(record.last_failure_seq, 5);
  assert.equal(record.source_turn, 4);
  assert.deepEqual(record.structure_summary, {
    steps_started: 1,
    messages_by_role: { user: 1, assistant: 1, tool: 0 },
    tool_calls_completed: 0,
    pending_tool_calls: 0,
  });
  assert.equal(record.handoff_path, undefined);
  const exported = await call(route, { method: "POST", body: { op: "handoff", key } });
  assert.equal(exported.code, 400);
  assert.equal(exported.body.includes(CANARY), false);
  assert.equal(fs.existsSync(path.join(home,"dsh-purge","handoffs")),false);

  let diskText = "";
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      diskText += "\n" + path.relative(home, full);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) diskText += "\n" + fs.readFileSync(full, "utf8");
    }
  };
  walk(home);
  assert.equal(diskText.includes(CANARY), false);

});

test("route reset, mode switch and boost integration reject retired settings", async (t) => {
  const { call, home } = await bootRoutes(t);
  const { key } = seedObserved(home);
  const route = "/dsh-purge/compaction-guard";
  const dismissed = await call(route, { method: "POST", body: { op: "dismiss", key } });
  assert.equal(dismissed.code, 400);
  assert.equal((await call(route, {method:"POST",body:{op:"mode",value:"guard"}})).code,400);
  assert.equal((await call("/dsh-purge/boost", {method:"POST",body:{compactionGuard:"guard"}})).code,400);

  const invalidMode = await call(route, {
    method: "POST",
    body: { op: "mode", value: "bogus" },
  });
  assert.equal(invalidMode.code, 400);
  assert.equal(readTuning(home).compactionGuard, "off");

  const observed = await call(route, { method: "POST", body: { op: "mode", value: "observe" } });
  assert.equal(observed.code, 200);
  assert.equal(JSON.parse(observed.body).mode, "observe");
  assert.equal(readTuning(home).compactionGuard, "observe");
  assert.equal(JSON.parse(observed.body).sessions[0].key,key);

  const boostGet = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(boostGet.compactionGuard, "observe");
  const boostPost = await call("/dsh-purge/boost", {
    method: "POST",
    body: { compactionGuard: "fallback" },
  });
  assert.equal(boostPost.code, 200);
  assert.equal(JSON.parse(boostPost.body).compactionGuard, "fallback");
  assert.equal(readTuning(home).compactionGuard, "fallback");

  assert.equal(JSON.parse((await call(route)).body).mode, "fallback");
  const reset = await call(route, { method: "POST", body: { op: "reset", key } });
  assert.equal(reset.code, 200);
  assert.equal(JSON.parse(reset.body).cleared, true);
  assert.deepEqual(JSON.parse((await call(route)).body).sessions, []);

  const unknown = await call(route, {
    method: "POST",
    body: { op: "reset", key: "a".repeat(32) },
  });
  assert.equal(unknown.code, 200);
  assert.equal(JSON.parse(unknown.body).cleared, false);
  const badKey = await call(route, { method: "POST", body: { op: "reset", key: "../../x" } });
  assert.equal(badKey.code, 400);
  const badOp = await call(route, { method: "POST", body: { op: "nope" } });
  assert.equal(badOp.code, 400);
  const badMethod = await call(route, { method: "DELETE" });
  assert.equal(badMethod.code, 405);
});

test("off-start retry sets new sessions Off, enables retry, and clears the legacy rescue override", async (t) => {
  const { call, home } = await bootRoutes(t);
  const profile = path.join(home, "profiles", "desktop", "cordis.patch.yml");
  fs.mkdirSync(path.dirname(profile), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(profile),"package.json"), "{}");
  fs.writeFileSync(
    profile,
    [
      "- id: agent-default-model",
      "  config:",
      "    provider: deepseek-account",
      "    model: deepseek-flash",
      "    reasoningEffort: max",
      "",
    ].join("\n"),
  );
  writeTuning(
    { refusalRetry: false, refusalRetryEffort: "off" },
    home,
  );

  const before = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(before.ok, true);
  assert.equal(before.thinkingEffort, "max");
  assert.equal(before.refusalRetry, false);
  assert.equal(before.refusalRetryEffort, "off");
  assert.equal(before.offStartRetry, false);

  const enabled = await call("/dsh-purge/boost", {
    method: "POST",
    body: { offStartRetry: true },
  });
  assert.equal(enabled.code, 200);
  assert.deepEqual(
    {
      ok: JSON.parse(enabled.body).ok,
      offStartRetry: JSON.parse(enabled.body).offStartRetry,
      thinkingEffort: JSON.parse(enabled.body).thinkingEffort,
      refusalRetry: JSON.parse(enabled.body).refusalRetry,
      refusalRetryEffort: JSON.parse(enabled.body).refusalRetryEffort,
      effective: JSON.parse(enabled.body).effective,
    },
    {
      ok: true,
      offStartRetry: true,
      thinkingEffort: "off",
      refusalRetry: true,
      refusalRetryEffort: "",
      effective: "new-conversations",
    },
  );
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: "off"/);
  assert.deepEqual(
    {
      refusalRetry: readTuning(home).refusalRetry,
      refusalRetryEffort: readTuning(home).refusalRetryEffort,
    },
    { refusalRetry: true, refusalRetryEffort: "" },
  );
  assert.equal(
    JSON.parse((await call("/dsh-purge/boost")).body).offStartRetry,
    true,
  );

  const disabled = await call("/dsh-purge/boost", {
    method: "POST",
    body: { offStartRetry: false },
  });
  assert.equal(disabled.code, 200);
  assert.equal(JSON.parse(disabled.body).offStartRetry, false);
  assert.equal(JSON.parse(disabled.body).thinkingEffort, "max");
  assert.equal(JSON.parse(disabled.body).refusalRetry, true);
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: max/);
  assert.equal(readTuning(home).refusalRetry, true);
  assert.equal(readTuning(home).refusalRetryEffort, "");

  const set = enabled => call("/dsh-purge/boost", {method:"POST", body:{offStartRetry:enabled}});
  const yaml = fs.readFileSync(profile,"utf8").replace("max", "'low' # keep").replace(/\n/g,"\r\n")
    + "- id: other\r\n  config:\r\n    reasoningEffort: high\r\n";
  fs.writeFileSync(profile,yaml);
  for (const on of [true, true, false, false]) assert.equal((await set(on)).code,200);
  assert.equal(fs.readFileSync(profile,"utf8"),yaml,"repeated toggles preserve CRLF, comments and previous effort");
  assert.equal((await set(true)).code,200);
  const manual = yaml.replace("'low'", "high");
  fs.writeFileSync(profile,manual);
  assert.equal((await set(false)).code,200);
  assert.equal(fs.readFileSync(profile,"utf8"),manual,"do not overwrite manual edits");
  fs.writeFileSync(profile,yaml.replace("'low'",'"off"'));
  assert.equal((await set(true)).code,200);
  assert.equal((await set(false)).code,200);
  assert.equal(JSON.parse((await call("/dsh-purge/boost")).body).offStartRetry,false);
  assert.equal(JSON.parse((await call("/dsh-purge/boost")).body).thinkingEffort,"off");

  // Reject the second publication after the profile changed. Never roll a
  // third party's edit back to our snapshot, even when recovery is incomplete.
  const tuning = path.join(home, "dsh-purge", "tuning.json");
  const bytes = fs.readFileSync(tuning);
  for (const edited of [false, true]) {
    fs.writeFileSync(profile, yaml);
    const rename = fs.renameSync;
    let observed = false;
    fs.renameSync = (from,to) => {
      if (to !== tuning) return rename(from,to);
      observed = fs.readFileSync(profile,"utf8").includes("'off' # keep");
      if (edited) fs.writeFileSync(profile,manual);
      throw Object.assign(Error("fixture ENOSPC"), {code:"ENOSPC"});
    };
    let failure;
    try { failure = await set(true); } finally { fs.renameSync = rename; }
    assert.ok(observed);
    assert.equal(failure.code,500);
    assert.match(failure.body,/ENOSPC/);
    assert.equal(failure.body.includes("未能回滚"),edited);
    assert.equal(fs.readFileSync(profile,"utf8"),edited ? manual : yaml);
    assert.deepEqual(fs.readFileSync(tuning),bytes);
  }
  const web = path.join(home,"profiles","web");
  fs.mkdirSync(web);
  fs.writeFileSync(path.join(web,"package.json"),"{}");
  fs.writeFileSync(path.join(web,"cordis.patch.yml"),CANARY);
  fs.writeFileSync(profile,yaml);
  assert.notEqual((await set(true)).code,200,"ambiguous profile");
  assert.equal(fs.readFileSync(profile,"utf8"),yaml);
  assert.equal(fs.readFileSync(path.join(web,"cordis.patch.yml"),"utf8"),CANARY);
  fs.rmSync(web,{recursive:true});
  for(const invalid of [
    yaml + yaml, yaml.replace("'low'",'['+CANARY),
    yaml.replace("'low' # keep","|-\r\n      high\r\n    after: another-value"),
    yaml + "- id: dsh-purge\r\n  config:\r\n    presetMode: allowlist\r\n",
    yaml.replace("config:", "config: &shared") + "- id: second\r\n  config: *shared\r\n",
    yaml + "- id: extra\r\n  config: &scope {presetMode: allowlist}\r\n- id: dsh-purge\r\n  config: *scope\r\n",
  ]) {
    fs.writeFileSync(profile,invalid);
    const status=JSON.parse((await call("/dsh-purge/boost")).body);
    assert.equal(status.thinkingEffort,null);
    assert.ok(status.offStartUnavailable);
    for(const body of [{offStartRetry:true},{thinkingOff:true}]) {
      const blocked=await call("/dsh-purge/boost",{method:"POST",body});
      assert.notEqual(blocked.code,200);
      assert.ok(!blocked.body.includes(CANARY));
    }
    assert.equal(fs.readFileSync(profile,"utf8"),invalid);
    assert.deepEqual(fs.readFileSync(tuning),bytes);
  }
  fs.writeFileSync(profile,yaml);

  // The legacy retry-only rescue still works independently in the advanced section.
  const legacy = await call("/dsh-purge/boost", {
    method: "POST",
    body: { rescue: true },
  });
  assert.equal(legacy.code, 200);
  assert.equal(JSON.parse(legacy.body).refusalRetryEffort, "off");
  assert.equal(readTuning(home).refusalRetryEffort, "off");
});

test("off-start retry toggle still works with refusal retry enabled by default", async (t) => {
  const { call, home } = await bootRoutes(t);
  const profile = path.join(home, "profiles", "desktop", "cordis.patch.yml");
  fs.mkdirSync(path.dirname(profile), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(profile), "package.json"), "{}");
  fs.writeFileSync(
    profile,
    [
      "- id: agent-default-model",
      "  config:",
      "    provider: deepseek-account",
      "    model: deepseek-flash",
      "    reasoningEffort: max",
      "",
    ].join("\n"),
  );

  const before = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(before.refusalRetry, true);
  assert.equal(before.thinkingEffort, "max");
  assert.equal(before.offStartRetry, false);

  const enabled = await call("/dsh-purge/boost", {
    method: "POST",
    body: { offStartRetry: true },
  });
  assert.equal(enabled.code, 200);
  const on = JSON.parse(enabled.body);
  assert.deepEqual(
    {
      offStartRetry: on.offStartRetry,
      thinkingEffort: on.thinkingEffort,
      refusalRetry: on.refusalRetry,
      refusalRetryEffort: on.refusalRetryEffort,
    },
    { offStartRetry: true, thinkingEffort: "off", refusalRetry: true, refusalRetryEffort: "" },
  );
  assert.equal(readTuning(home).refusalRetry, true);
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: "off"/);

  const disabled = await call("/dsh-purge/boost", {
    method: "POST",
    body: { offStartRetry: false },
  });
  assert.equal(disabled.code, 200);
  const off = JSON.parse(disabled.body);
  assert.equal(off.offStartRetry, false);
  assert.equal(off.thinkingEffort, "max");
  assert.equal(off.refusalRetry, true);
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: max/);
  assert.equal(JSON.parse((await call("/dsh-purge/boost")).body).offStartRetry, false);
});

test("refusal retry and new-session Off toggles are independent", async (t) => {
  const { call, home } = await bootRoutes(t);
  const profile = path.join(home, "profiles", "desktop", "cordis.patch.yml");
  fs.mkdirSync(path.dirname(profile), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(profile), "package.json"), "{}");
  fs.writeFileSync(
    profile,
    [
      "- id: agent-default-model",
      "  config:",
      "    provider: deepseek-account",
      "    model: deepseek-flash",
      "    reasoningEffort: high",
      "",
    ].join("\n"),
  );

  let state = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(state.refusalRetry, true);
  assert.equal(state.offDefault, false);
  assert.equal(state.thinkingEffort, "high");

  let response = await call("/dsh-purge/boost", { method: "POST", body: { refusalRetry: false } });
  assert.equal(response.code, 200);
  assert.equal(JSON.parse(response.body).refusalRetry, false);
  assert.equal(readTuning(home).refusalRetry, false);
  state = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(state.refusalRetry, false);
  assert.equal(state.offDefault, false);
  assert.equal(state.thinkingEffort, "high");

  response = await call("/dsh-purge/boost", { method: "POST", body: { offDefault: true } });
  assert.equal(response.code, 200);
  const enabled = JSON.parse(response.body);
  assert.deepEqual(
    { offDefault: enabled.offDefault, thinkingEffort: enabled.thinkingEffort, refusalRetry: enabled.refusalRetry },
    { offDefault: true, thinkingEffort: "off", refusalRetry: false },
  );
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: "off"/);
  assert.equal(readTuning(home).refusalRetry, false, "turning Off on must not force retry on");
  state = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(state.offDefault, true);
  assert.equal(state.thinkingEffort, "off");
  assert.equal(state.refusalRetry, false);

  response = await call("/dsh-purge/boost", { method: "POST", body: { offDefault: false } });
  assert.equal(response.code, 200);
  assert.equal(JSON.parse(response.body).thinkingEffort, "high");
  assert.equal(JSON.parse(response.body).offDefault, false);
  assert.match(fs.readFileSync(profile, "utf8"), /reasoningEffort: high/);

  response = await call("/dsh-purge/boost", { method: "POST", body: { refusalRetry: true } });
  assert.equal(JSON.parse(response.body).refusalRetry, true);
  state = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(state.thinkingEffort, "high");
  assert.equal(state.offDefault, false);

  for (const body of [{ refusalRetry: "yes" }, { offDefault: 1 }]) {
    const bad = await call("/dsh-purge/boost", { method: "POST", body });
    assert.equal(bad.code, 400);
  }
});
