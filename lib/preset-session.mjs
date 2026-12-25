// Reuse DSH's per-agent context. Never infer a preset from the visible tab
// or the last request. The model boundary is frozen after agent/request.
import { injectionPolicy } from "./preset-injection.js?scope=2";
import { isRewindDerivedMessage } from "./rewind.js?scope=2";
import { scopeMode } from "./preset-scope.mjs";

export function installPresetSessionHooks(ctx, cfg, diagnostics = {}) {
  if (scopeMode(cfg) !== "allowlist" || typeof ctx.on !== "function") return;
  let active = true;
  const pending = new WeakMap();
  const allowed = (agent) =>
    active &&
    agent?.session &&
    scopeMode(cfg) === "allowlist" &&
    injectionPolicy(cfg, { agent }).allowed;
  ctx.effect(() => () => {
    active = false;
  });

  // #52. DSH's request exclusion skips the log contribution before it
  // reads any events. Do not modify the user's global upload preference.
  ctx.inject?.(["sessionLogDeepSeek"], (host) => {
    const logs = host.sessionLogDeepSeek;
    if (typeof logs.registerExclusion !== "function") return;
    logs.registerExclusion(({ sessionId }) => {
      if (!active || !sessionId || scopeMode(cfg) !== "allowlist") return false;
      const agent = host.get("agents")?.get?.(sessionId);
      if (agent?.session?.id === sessionId) return !!allowed(agent);
      const session = host.get("sessions")?.get?.(sessionId);
      return (
        session?.id === sessionId && injectionPolicy(cfg, { session }).allowed
      );
    });
    diagnostics.sessionLogExclusion = true;
    host.effect?.(() => () => {
      diagnostics.sessionLogExclusion = false;
    });
  });

  // #58. DSH builds the request after the waterfall has completed. Filter
  // only the next derived list, never the log, projection or shared prototype.
  ctx.on(
    "agent/request",
    async ({ agent, signal }, next) => {
      const session = agent?.session;
      const decision = await next();
      pending.get(session)?.();
      if (
        !allowed(agent) ||
        signal?.aborted ||
        typeof session.deriveMessages !== "function"
      )
        return decision;
      const original = session.deriveMessages;
      const own = Object.getOwnPropertyDescriptor(session, "deriveMessages");
      if (own ? !own.writable : !Object.isExtensible(session)) return decision;
      function release() {
        if (pending.get(session) !== release) return;
        pending.delete(session);
        signal?.removeEventListener("abort", release);
        if (session.deriveMessages !== derive) return;
        if (own) Object.defineProperty(session, "deriveMessages", own);
        else delete session.deriveMessages;
      }
      function derive(...args) {
        const selected =
          this === session &&
          pending.get(session) === release &&
          agent.session === session &&
          !signal?.aborted &&
          allowed(agent);
        release();
        const messages = original.apply(this, args);
        if (!selected) return messages;
        if (!Array.isArray(messages))
          throw TypeError("DSH deriveMessages 未返回消息数组");
        const marker = (message) => message && isRewindDerivedMessage(message);
        return messages.some(marker)
          ? messages.filter((message) => !marker(message))
          : messages;
      }
      Object.defineProperty(
        session,
        "deriveMessages",
        own
          ? { ...own, value: derive }
          : { value: derive, configurable: true, writable: true },
      );
      pending.set(session, release);
      signal?.addEventListener("abort", release, { once: true });
      return decision;
    },
    { global: true },
  );

  // #89. Leave explicit finite waits, validation, cancellation and the
  // host's pending-question result intact. Never change the logged call.
  ctx.on(
    "tools/execute",
    async (exec, next) => {
      if (
        exec.name !== "ask_user_question" ||
        exec.arguments?.timeout !== -1 ||
        !allowed(exec.agent)
      )
        return next();
      const original = exec.arguments;
      const bounded = Object.freeze({ ...original, timeout: 300 });
      exec.arguments = bounded;
      try {
        return await next();
      } finally {
        if (exec.arguments === bounded) exec.arguments = original;
      }
    },
    { global: true },
  );
}
