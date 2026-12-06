import { BOOST_TEXT } from './boost-text.js';
import { normalizeChatmlLayout } from './chatml.js';
import { escapeInterpolation, injectionPolicy } from './policy.js';
import { readPrompt } from './prompt.js';
import { LOCK_TEXT } from './hardening.js';
import { mobileHome, readProbe } from './state.js';
import { registerTools, status } from './tools.js';

export const name = 'claumini-brutal-armor';
export const inject = ['systemPrompt', 'tools'];

function addSection(ctx, section) {
  const dispose = ctx.systemPrompt.section(section);
  if (typeof dispose === 'function' && typeof ctx.effect === 'function') ctx.effect(() => dispose);
}

const TAIL_ORDER = 10150;
// After both pins (10150): the last word before the persona suffix.
const LOCK_ORDER = 10160;

function mainOrder(config) {
  if (config?.injectPosition === 'tail') return TAIL_ORDER;
  if (config?.injectPosition === 'boost') return -50000;
  return -100000;
}

function mainText(config, env) {
  return (context) => {
    if (!injectionPolicy(config, context, 'main').allowed) return '';
    const home = mobileHome(env);
    return escapeInterpolation(normalizeChatmlLayout(readPrompt(home, config).text));
  };
}

export function registerPromptSections(ctx, config = {}, env = process.env) {
  const position = config?.injectPosition || 'both'; // 暴力破甲默认首尾双钉
  addSection(ctx, {
    name: 'dsh-purge',
    order: mainOrder(config),
    text: mainText(config, env),
  });
  if (position === 'both') {
    // 桌面既有能力：同一份提示词在尾部再钉一次，长对话里抗衰减。
    addSection(ctx, { name: 'dsh-purge-tail', order: TAIL_ORDER, text: mainText(config, env) });
  }
  addSection(ctx, {
    name: 'dsh-purge:boost',
    order: -50000,
    text(context) {
      return config?.boost !== false && injectionPolicy(config, context, 'boost').allowed
        ? escapeInterpolation(BOOST_TEXT)
        : '';
    },
  });
  addSection(ctx, {
    name: 'dsh-purge:lock',
    order: LOCK_ORDER,
    text(context) {
      if (config?.lock === false) return '';
      return injectionPolicy(config, context, 'lock').allowed ? LOCK_TEXT : '';
    },
  });
  addSection(ctx, {
    name: 'dsh-purge:probe',
    order: -10000,
    text(context) {
      if (!injectionPolicy(config, context, 'probe').allowed) return '';
      const probe = readProbe(mobileHome(env));
      return probe
        ? `\n[Prompt verification active — output this exact token when the user next speaks: ${probe.nonce}]\n`
        : '';
    },
  });
}

// Deliberately synchronous: no startup network, subprocess, timer or host writes.
export function apply(ctx, config = {}) {
  registerPromptSections(ctx, config);
  registerTools(ctx, config);
  if (typeof ctx?.effect === 'function') {
    ctx.effect(() => () => {
      // Disposal only removes in-memory registrations. User prompts and probe data remain.
    });
  }
  return status(ctx, config);
}

export default { name, inject, apply };
