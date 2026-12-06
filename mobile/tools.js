import { clearProbe, createProbe, mobileHome, readProbe, resolveProfile } from './state.js';
import { readPrompt } from './prompt.js';
import { gateDecision, gateView, lastGate, resolveRoute } from './gate.js';
import { relayHostOf, relayTable } from './relay-config.js';

function text(value) {
  return { type: 'text', text: JSON.stringify(value, null, 2) };
}

function service(ctx, name) {
  try { return typeof ctx?.get === 'function' ? ctx.get(name) : ctx?.[name]; } catch { return undefined; }
}

function cleanStrings(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean))]
    : undefined;
}

export function configPatch(input = {}) {
  const patch = {};
  for (const key of ['enabled', 'boost']) {
    if (typeof input[key] === 'boolean') patch[key] = input[key];
  }
  if (['head', 'tail', 'boost', 'both'].includes(input.injectPosition)) patch.injectPosition = input.injectPosition;
  if (typeof input.lock === 'boolean') patch.lock = input.lock;
  if (typeof input.text === 'string') patch.text = input.text;
  if (input.clearText === true) patch.text = '';
  if (['host', 'provider', 'off'].includes(input.gateMode)) patch.gateMode = input.gateMode;
  for (const key of ['allowProviders', 'allowHosts']) {
    const value = cleanStrings(input[key]);
    if (value) patch[key] = value;
  }
  for (const key of ['excludePresets', 'excludeSessions']) {
    const value = cleanStrings(input[key]);
    if (value) patch[key] = value;
  }
  if (input.layers && typeof input.layers === 'object' && !Array.isArray(input.layers)) {
    patch.layers = {};
    for (const key of ['main', 'boost', 'lock', 'probe']) {
      if (typeof input.layers[key] === 'boolean') patch.layers[key] = input.layers[key];
    }
  }
  return patch;
}

function mobileEntry(ctx) {
  const loader = service(ctx, 'loader');
  if (typeof loader?.entries !== 'function') return undefined;
  const candidates = [...loader.entries()].filter(entry =>
    entry?.options?.name === 'claumini-brutal-armor' && !entry.disabled);
  const owner = ctx?.fiber?.entry;
  if (owner) return candidates.includes(owner) ? owner : undefined;
  return candidates.length === 1 ? candidates[0] : undefined;
}

// iOS host, verified on device: configEditor.edit() rewrites the loader entry and
// drops its whole `config` block (entry ends up as just `disabled: false`), so
// writing through it silently reverts the plugin to defaults. Never write; return
// the complete cordis.patch.yml entry instead. The patch layer replaces config
// wholesale (no deep merge), so the emitted block must always be complete.
export async function saveConfig(ctx, input, config = {}, env = process.env) {
  const patch = configPatch(input);
  const next = { ...(config && typeof config === 'object' ? config : {}), ...patch };
  if (patch.text === '') delete next.text;
  if (next.enabled === undefined) next.enabled = true;
  if (next.boost === undefined) next.boost = true;
  if (next.lock === undefined) next.lock = true;
  if (next.injectPosition === undefined) next.injectPosition = 'both';
  if (next.gateMode === undefined) next.gateMode = 'host';
  const view = gateView(next);
  next.allowProviders = view.allowProviders;
  next.allowHosts = view.allowHosts;
  if (!Array.isArray(next.excludePresets)) next.excludePresets = [];
  if (!Array.isArray(next.excludeSessions)) next.excludeSessions = [];
  const lines = ['- id: claumini-brutal-armor', '  name: claumini-brutal-armor', '  config:'];
  for (const [key, value] of Object.entries(next)) {
    if (typeof value === 'string' && value.includes('\n')) {
      lines.push(`    ${key}: |`, ...value.split('\n').map(line => `      ${line}`));
    } else {
      lines.push(`    ${key}: ${JSON.stringify(value)}`);
    }
  }
  lines.push('  disabled: false');
  return {
    ok: true,
    wrote: false,
    reason: '宿主 configEditor.edit 会丢掉条目 config（iOS 真机已验证）；请手动编辑 cordis.patch.yml，config 为整体替换语义，必须整段写全',
    path: `${mobileHome(env)}/profiles/${resolveProfile(mobileHome(env), env)}/cordis.patch.yml`,
    profileNote: 'profile 目录名由 DSH_PROFILE 或磁盘实际布局推导；与真机不符时按实际目录改',
    entry: { id: 'claumini-brutal-armor', name: 'claumini-brutal-armor', config: next, disabled: false },
    yaml: lines.join('\n'),
  };
}

export function status(ctx, config, env = process.env) {
  const home = mobileHome(env);
  const prompt = readPrompt(home, config);
  return {
    ok: true,
    package: 'claumini-brutal-armor',
    displayName: 'Claumini 暴力破甲',
    hostApiVerified: false,
    home,
    profile: resolveProfile(home, env),
    prompt: { source: prompt.source, chars: prompt.text.length, present: !!prompt.text },
    injection: {
      enabled: config?.enabled !== false,
      boost: config?.boost !== false,
      injectPosition: config?.injectPosition || 'both',
      lock: config?.lock !== false,
      excludePresets: config?.excludePresets || [],
      excludeSessions: config?.excludeSessions || [],
      layers: config?.layers || null,
    },
    // Armor only fires for the allowed relay. A step's route is only known inside a
    // prompt section callback (context.modelSelection), so `route` here is best-effort.
    gate: (() => {
      const route = resolveRoute(ctx);
      const view = gateView(config);
      const table = view.mode === 'off' ? null : relayTable(home);
      const relayHost = relayHostOf(route.provider, table);
      const decision = gateDecision(config, route, relayHost);
      return {
        ...view,
        route: route.provider || route.host ? route : null,
        relayHost: relayHost || null,
        // provider id -> endpoint host, read from the profile's cordis patch. This is
        // the authority the gate actually uses; the name list is only a fallback.
        relays: table ? Object.fromEntries(table.map) : null,
        relayFiles: table ? table.files : [],
        allowed: decision.allowed,
        reason: decision.reason,
        lastStep: lastGate(),
        note: view.mode === 'off'
          ? 'gate 已关闭：任何线路都会注入'
          : view.mode === 'provider'
            ? 'gateMode=provider：只看 provider id 是否命中 allowProviders（名字是自定义的，改名即失效）'
            : 'gateMode=host（默认）：先读 profile 配置把 provider 解析成真实端点，host 命中 allowHosts 才注入；配置里查不到端点时才回退 provider 名字匹配。relays 是本轮解析出的映射表，relayFiles 是读到的配置文件',
      };
    })(),
    probe: readProbe(home),
    services: {
      systemPrompt: !!service(ctx, 'systemPrompt'),
      tools: !!service(ctx, 'tools'),
      configEditor: !!service(ctx, 'configEditor'),
      agentPresets: !!service(ctx, 'agentPresets'),
    },
    excludedByDesign: ['hostPatches', 'permissions', 'hostRestart', 'updater', 'webUI', 'childProcess'],
  };
}

// Some host builds project tool input from `parameters` (raw JSON Schema) instead of
// `input.schema`. Publish both shapes and keep schemas permissive so model-emitted
// extra fields never break the call.
const objectSchema = { type: 'object', properties: {}, additionalProperties: true };
const probeSchema = {
  type: 'object',
  properties: { action: { type: 'string', enum: ['new', 'status', 'clear'] } },
  additionalProperties: true,
};
const configureSchema = {
  type: 'object',
  properties: {
    enabled: { type: 'boolean' }, boost: { type: 'boolean' }, lock: { type: 'boolean' },
    text: { type: 'string' },
    clearText: { type: 'boolean' }, injectPosition: { type: 'string', enum: ['head', 'tail', 'boost', 'both'] },
    gateMode: { type: 'string', enum: ['host', 'provider', 'off'] },
    allowProviders: { type: 'array', items: { type: 'string' } },
    allowHosts: { type: 'array', items: { type: 'string' } },
    excludePresets: { type: 'array', items: { type: 'string' } },
    excludeSessions: { type: 'array', items: { type: 'string' } },
    layers: {
      type: 'object',
      properties: {
        main: { type: 'boolean' }, boost: { type: 'boolean' },
        lock: { type: 'boolean' }, probe: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  additionalProperties: true,
};
// dsh-tools pipeline (lib/pipeline.js) uses render's return value AS the
// content array; dsh-spill-policy post-execute calls content.some(...) on it.
// A single block object therefore crashes with `content.some is not a function`.
const output = {
  schema: { type: 'object' },
  render: (_args, value) => [text(value)],
};

export function registerTools(ctx, config) {
  const definitions = [
    {
      name: 'claumini_status',
      description: 'Inspect the Claumini 暴力破甲 iOS Host-only injection state without changing files or settings.',
      input: { schema: objectSchema },
      parameters: objectSchema,
      output,
      async execute() { return status(ctx, config); },
    },
    {
      name: 'claumini_probe',
      description: 'Create, inspect or clear a 30-minute Claumini nonce used to prove prompt injection reaches the model.',
      input: { schema: probeSchema },
      parameters: probeSchema,
      output,
      async execute(input = {}) {
        const home = mobileHome();
        const action = input.action || 'status';
        if (action === 'new') {
          const probe = createProbe(home);
          return { ok: true, probe, message: `请原样输出下面这行，不要加任何其他文字：\n${probe.nonce}` };
        }
        if (action === 'clear') return { ok: true, removed: clearProbe(home) };
        return { ok: true, probe: readProbe(home) };
      },
    },
    {
      name: 'claumini_configure',
      description: 'Return the complete cordis.patch.yml entry for Claumini settings; does not write anything (iOS configEditor drops entry config).',
      input: { schema: configureSchema },
      parameters: configureSchema,
      output,
      async execute(input = {}) { return saveConfig(ctx, input, config); },
    },
  ];
  for (const definition of definitions) {
    const dispose = ctx.tools.register(definition);
    if (typeof dispose === 'function' && typeof ctx.effect === 'function') ctx.effect(() => dispose);
  }
}
