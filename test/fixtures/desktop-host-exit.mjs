// Desktop Host close and ready blocks from rc.5, with both historical patch variants.
const prefix = [
  '		child.on("message", (message) => {',
  '			if (message.type === "starting") this.runId = message.runId;',
  '			else if (message.type === "ready") this.readyResolve({',
  '				url: message.url,',
  '				injections: message.injections',
  '			});',
  '		});',
].join("\n");
const closeStart = [
  '		this.exitPromise = new Promise((resolve) => {',
  '			child.once("close", (code) => {',
  '				const suffix = this.stderr.trim() === "" ? "" : `: ${this.stderr.trim()}`;',
].join("\n");
const stopped = '				else this.fail(/* @__PURE__ */ new Error(`dsh desktop host stopped${suffix}`));';
const nonzero = '				if (code !== 0) this.fail(/* @__PURE__ */ new Error(`dsh desktop host exited with ${String(code)}${suffix}`));';
const closeEnd = ['				resolve();', '			});', '		});'].join("\n");
export const official = [prefix, closeStart, nonzero.replace("code !== 0", "code !== 0 && code !== null"), stopped, closeEnd].join("\n");
const legacy = [
  prefix,
  closeStart.replace("(code)", "(code, signal)"),
  '				// [dsh-purge] signal kill (code===null, 任何 signal 杀) 静默 resolve,不走 fail → 不写 crash log 不弹对话框',
  '				if (code === null || signal) { resolve(); return; }',
];
export const old83 = [...legacy, nonzero, stopped, closeEnd].join("\n");
export const oldBoth = [
  ...legacy,
  '				// [dsh-purge] close no-fail v2: code=0 正常退出不报错,只有真正非 0 exit 才弹对话框',
  nonzero,
  closeEnd,
].join("\n");
