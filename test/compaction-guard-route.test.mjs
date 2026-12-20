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
import { readTuning } from "../lib/tuning.js";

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

function seedBlocked(home) {
  const guard = createCompactionGuard({ home, mode: "guard" });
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

test("route status and handoff export return counts/structure only (formalHits = 0)", async (t) => {
  const { call, home } = await bootRoutes(t);
  const { key } = seedBlocked(home);
  const route = "/dsh-purge/compaction-guard";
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
  assert.equal(record.state, "blocked");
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
  assert.match(record.handoff_path, /^dsh-purge\/handoffs\/[a-f0-9]{32}\.md$/);

  const exported = await call(route, { method: "POST", body: { op: "handoff", key } });
  assert.equal(exported.code, 200);
  assert.equal(exported.body.includes(CANARY), false, "handoff must not leak content");
  const doc = JSON.parse(exported.body);
  assert.equal(doc.filename, path.basename(record.handoff_path));
  assert.match(doc.markdown, /^# Purge safe recovery handoff \(dsh-purge\/handoff\/v1\)/);
  assert.match(doc.markdown, /^failed_compactions: 1$/m);
  assert.match(doc.markdown, /^failed_duration_ms: 250$/m);
  assert.match(doc.markdown, /^last_failure_seq: 5$/m);
  assert.match(doc.markdown, /^  steps_started: 1$/m);

  // State, handoff, and audit files on disk stay canary-free too.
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

  const missing = await call(route, {
    method: "POST",
    body: { op: "handoff", key: "0".repeat(32) },
  });
  assert.equal(missing.code, 404);
});

test("route dismiss, reset, mode switch and boost integration", async (t) => {
  const { call, home } = await bootRoutes(t);
  const { key, record } = seedBlocked(home);
  const route = "/dsh-purge/compaction-guard";

  const dismissed = await call(route, { method: "POST", body: { op: "dismiss", key } });
  assert.equal(dismissed.code, 200);
  assert.equal(JSON.parse(dismissed.body).session.dismissed, true);
  const afterDismiss = JSON.parse((await call(route)).body);
  assert.equal(afterDismiss.sessions[0].dismissed, true);

  // Dismiss keeps the breaker active.
  const guard = createCompactionGuard({ home, mode: "guard" });
  assert.ok(guard.streamBlock({ purpose: "compaction", sessionId: "session-id-" + CANARY }));

  const invalidMode = await call(route, {
    method: "POST",
    body: { op: "mode", value: "bogus" },
  });
  assert.equal(invalidMode.code, 400);
  assert.equal(readTuning(home).compactionGuard, "observe");

  const observed = await call(route, { method: "POST", body: { op: "mode", value: "observe" } });
  assert.equal(observed.code, 200);
  assert.equal(JSON.parse(observed.body).mode, "observe");
  assert.equal(readTuning(home).compactionGuard, "observe");
  // In observe mode the breaker no longer blocks even while the record exists.
  assert.equal(
    createCompactionGuard({ home, mode: "observe" }).streamBlock({
      purpose: "compaction",
      sessionId: "session-id-" + CANARY,
    }),
    null,
  );

  const boostGet = JSON.parse((await call("/dsh-purge/boost")).body);
  assert.equal(boostGet.compactionGuard, "observe");
  const boostPost = await call("/dsh-purge/boost", {
    method: "POST",
    body: { compactionGuard: "guard" },
  });
  assert.equal(boostPost.code, 200);
  assert.equal(JSON.parse(boostPost.body).compactionGuard, "guard");
  assert.equal(readTuning(home).compactionGuard, "guard");

  const handoffFile = path.join(home, record.handoff_path);
  assert.equal(fs.existsSync(handoffFile), true);
  const reset = await call(route, { method: "POST", body: { op: "reset", key } });
  assert.equal(reset.code, 200);
  assert.equal(JSON.parse(reset.body).cleared, true);
  assert.equal(fs.existsSync(handoffFile), false);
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
