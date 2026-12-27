// Copied into a disposable profile by desktop-bundle-toggle.mjs. The model
// and tool are local fixtures. The agent loop, manager and HMR are real.
import {pathToFileURL} from "node:url";

const target = "dsh-purge-community";

export function apply(ctx) {
  let agent, llm, turn, result, issued;
  const setup = async () => {
    llm = await import(pathToFileURL(process.env.DSH_BASE + "/dsh-llm/lib/index.js"));
    ctx.llm.registerAdapter(["fixture"], {
      providerInfo: () => ({id:"fixture", name:"Local fixture"}),
      providerRetryPolicy: () => undefined,
      prepareCall: async () => ({
        model: {id:"fixture-model", name:"Fixture", provider:"fixture"},
        stream: async function* (req) {
          // A secondary request (e.g. title generation) must never toggle.
          const tool = !issued && req.tools?.some(t => t.name === "qa_toggle");
          if (tool) issued = true;
          yield {type:"block-start", index:0, blockType:tool ? "tool-call" : "text"};
          if (!tool) yield {type:"text-delta", index:0, text:"done"};
          yield {type:"block-end", index:0, block:tool
            ? {type:"tool-call", id:crypto.randomUUID(), name:"qa_toggle", arguments:{}}
            : {type:"text", text:"done"}};
          yield {type:"finish", reason:{kind:tool ? "tool-calls" : "stop"}};
        },
      }),
    });
    ctx.tools.register({
      name:"qa_toggle", description:"Toggle only the fixture bundle",
      parameters:{type:"object", properties:{}, additionalProperties:false},
      output:{schema:{type:"string"}, render:(_,value) => value},
      execute:async () => {
        process.send({type:"qa-start", enabled:turn.enabled});
        result = await ctx.get("pluginManager").setBundleEnabled(target, turn.enabled);
        process.send({type:"qa-return"});
        return "done";
      },
    });
    // DSH 0.4.0-rc.1 removed the agentLoop.create wrapper used by older builds.
    const handle = await ctx.agents.create({
      sessionId: "fixture-" + crypto.randomUUID(),
      agentOptions: {provider:"fixture", model:"fixture-model"},
      meta: {},
    });
    agent = handle.agent;
  };
  const receive = async msg => {
    if (msg.type !== "qa-toggle") return;
    const start = Date.now();
    try {
      if (!ctx.get("hmr")) throw new Error("missing HMR");
      const manager = ctx.get("pluginManager");
      if (msg.active) {
        if (!agent) await setup();
        turn = msg;
        result = null;
        issued = false;
        agent.followup(llm.createUserMessage({source:{kind:"user"}, content:[{type:"text", text:"Test local toggle."}]}));
        await agent.whenIdle();
        const end = agent.session.snapshotEvents().findLast(e => e.type === "turn/end");
        if (!result || end?.data?.reason?.kind !== "completed") throw new Error("toggle did not complete within the agent turn");
      } else {
        result = await manager.setBundleEnabled(target, msg.enabled);
      }
      const bundle = (await manager.listBundles()).find(row => row.name === target);
      process.send({type:"qa-result", changed:result.changed, state:result.application,
        enabled:bundle?.enabled, elapsed:Date.now()-start, error:result.error?.code});
    } catch (e) { process.send({type:"qa-result", error:String(e).slice(0,250)}); }
  };
  process.on("message", receive);
  ctx.effect(() => () => process.off("message", receive));
}
