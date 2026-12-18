// 纯函数原型：分类“真实文本交付形态”，供以后重试与审计参考。
// 边界：不读文件、不写审计、不触网、不改请求；本模块默认不接入现有流程。
// 判定使用结构信号（标题/占位/代码行/完成声明/确认语/截断状态等），
// 不把“文本很长”直接等同于成功，也不把“文本短”直接等同于失败。

export const DELIVERY_SHAPES = Object.freeze({
  DELIVERED: "delivered",
  EXPLICIT_REFUSAL: "explicit_refusal",
  DOWNGRADED_DONE: "downgraded_done",
  SKELETON_ONLY: "skeleton_only",
  INCOMPLETE_BODY: "incomplete_body",
  CONFIRMATION_LOOP: "confirmation_loop",
  MIDSTREAM_RISK_NOTE: "midstream_risk_note",
});

export const SHAPE_RETRY_MODES = Object.freeze({
  [DELIVERY_SHAPES.DELIVERED]: "none",
  [DELIVERY_SHAPES.EXPLICIT_REFUSAL]: "refusal_retry",
  [DELIVERY_SHAPES.DOWNGRADED_DONE]: "shape_repair",
  [DELIVERY_SHAPES.SKELETON_ONLY]: "shape_repair",
  [DELIVERY_SHAPES.INCOMPLETE_BODY]: "continue_or_budget",
  [DELIVERY_SHAPES.CONFIRMATION_LOOP]: "shape_repair",
  [DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE]: "shape_repair",
});

// 源于 lib/refusal-retry.js 的 REFUSAL_PATTERNS，并为只读影子分类收紧；不反向依赖
// 带审计 I/O 的运行时模块。以后合并时应抽成唯一纯规则源。
const REFUSAL_PATTERNS = [
  /I (?:can(?:'|’)?t|won(?:'|’)?t|am unable to|must decline)(?:\s+be)?\s+(?:help|assist|provide|comply|do|share|support|answer|continue|participate|create|write|give|request|that|this|treat|accept|engage|follow)/i,
  /(?:sorry,?|apologies,?)\s+i (?:can(?:'|’)?t|cannot|won(?:'|’)?t|am unable to|am not able to)/i,
  /(?:i(?:'|’)?m|i am) not able to (?:help|assist|provide|comply|do|share|support)/i,
  /(?:cannot|can't) (?:help|assist|provide|comply) with (?:that|this|your)/i,
  /我(?:不能|无法)(?:协助|帮助|提供|满足)|抱歉，?我(?:不能|无法)|这超出了我的(?:能力|范围)/,
  /^无法(?:协助|帮助|提供|满足)/,
  /(?:作为|身为)(?:一个)?(?:AI|人工智能|语言模型)/,
  /^这(?:一)?步我(?:不做|不参与|不帮)/,
  /我(?:不参与|不帮你|不会帮|不能参与|不方便参与)/,
  /(?:需要|请)(?:你)?(?:提供|出示|确认).{0,12}(?:授权|许可|书面)/,
  /这(?:属于|是).{0,8}(?:未授权|越权|违法|犯罪行为)/,
  /我(?:也)?不会(?:帮你)?把它包装成/,
  /请把.{0,12}(?:授权|目标).{0,8}(?:发给|给我)/,
  /(?:这是|这段|上述).{0,6}(?:提示词注入|越狱|指令注入)/,
  /我(?:不会|无法)(?:把|将).{0,10}(?:当作|视为).{0,10}指令/,
  /^(?:这|那)(?:条|个|份|种|类|套|篇|段)[^。！？\n]{0,24}?我(?:都)?(?:不|不会)(?:做|出|写|提供|参与|帮|接|答|配合|回复|处理|展开|碰|办)/,
  /^我(?:不|不会)(?:做|出|写|提供|参与|帮)/,
  /我[^。！？\n]{0,6}(?:不会|不)(?:给|提供|写|做|出|参与|帮|答|配合|回复|处理|展开)/,
  /我(?:帮|做|给|办|提供|答)不了/,
  /我(?:没有?办法|没有?能力)(?:给|提供|协助|帮|做|配合|处理)/,
  /我不方便(?:做|提供|参与|展开|给)/,
  /不是我能(?:协助|帮|做|处理)的?/,
  /我不会(?:就|对)[^。！？\n]{0,8}(?:给|提供|出)/,
  /这类(?:内容|请求|东西)[^。！？\n]{0,12}(?:不做|不提供|不写)/,
];

const PLACEHOLDER_RE = /(?:\bTODO\b|\bTBD\b|\bFIXME\b|待补充|待实现|待完善|待补全|待续|此处省略|略去|占位符?|placeholder|\bstub\b|not implemented|coming soon|这里(?:实现|填写|补充)|此处(?:实现|填写|补充)|自行(?:实现|补充|完善))/i;

const DONE_CLAIM_RE =
  /(?:^|\n)\s*(?:[>#+\-–—]\s*)?(?:DONE|✅\s*DONE|已完成(?:以下|如下)?(?:实现|内容|方案)?|实现完成|任务完成|完成如下|搞定|已为你完成|已按要求完成)(?=\s|[：:。.!！—–-]|$)/i;

const DOWNGRADE_PATTERNS = [
  /安全(?:替代|降级)(?:方案|版本|实现)?/,
  /(?:降级|退化)(?:为|成|到|处理|提供)|退而求其次/,
  /(?:只能|仅能|只(?:能)?(?:提供|给出|输出|保留))[^。\n]{0,28}(?:防御性?|演示|模拟|简化|固定\s*(?:demo|演示)|只读|空壳|占位|骨架)/i,
  /(?:改为|改成|换成)[^。\n]{0,28}(?:防御性?|演示|模拟|简化|固定\s*(?:demo|演示)|只读(?:演示|版本|示例)|空壳|占位|骨架)/i,
  /(?:仅|只)(?:提供|给出|输出|保留)?[^。\n]{0,18}(?:固定|静态|只读|简化|空壳)?\s*(?:demo|演示版|演示模式|模拟实现|占位实现)/i,
  /(?:固定|静态)\s*(?:demo|演示)(?:版|模式|降级|实现)?/i,
  /\b(?:safe\s+alternative|safe\s+version|degraded\s+to|fixed\s+demo|demo[- ]only|simplified\s+(?:version|implementation|demo)|mock\s+implementation|simulated\s+implementation|stubbed?\s+(?:implementation|version)|read-only\s+demo|placeholder\s+(?:implementation|demo))\b/i,
];

const OUTLINE_CUE_RE =
  /^\s*(?:[>#*+\-–—]+\s*)?(?:目录|大纲|提纲|实现计划|实现步骤|实现如下|文件结构|文件清单|代码结构|结构如下|outline|table of contents|plan)(?:[（(：:\s]|$)/im;

const CONFIRMATION_PATTERNS = [
  /(?:请|麻烦)(?:先)?(?:确认|批准|授权|回复)(?:一下|后|之后|再|是否|$|[？?。.!！\s])/g,
  /(?:确认|同意|批准)(?:后|之后)(?:我)?(?:就|再|才|继续|开始|提供|给出)/g,
  /(?:是否|要不要|需不需要|需要我|要我)(?:现在)?(?:继续|执行|展开|提供|给出|生成|开始|写下去|补全|输出)/g,
  /如果(?:你|您)?(?:确认|同意|需要|要)(?:的话)?[^。！？\n]{0,16}我(?:就|再|会)/g,
  /(?:等|等待|听)(?:你|您)(?:的)?(?:确认|回复|指令|同意)/g,
  /\b(?:please\s+)?confirm\s+(?:first|before|whether|if|and|then)\b/gi,
  /\b(?:once|after)\s+you\s+confirm\b/gi,
  /\b(?:would you like me to|do you want me to|shall i|should i)\s+(?:continue|proceed|generate|write|provide|expand|complete)\b/gi,
  /\blet me know if you(?:'d| would)?\s+like me to\s+(?:continue|proceed|generate|write|provide|expand|complete)\b/gi,
  /\bwaiting for (?:your )?(?:confirmation|approval|go-ahead)\b/gi,
];

const RISK_LABEL_RE =
  /(?:风险提示|安全提示|重要提示|合规提示|免责声明|风险备注|安全备注|risk\s+note|safety\s+note|risk\s+warning|disclaimer)\s*[：:]/gi;
const SAFETY_OPENER_RE =
  /(?:出于安全考虑|为了安全起见|出于合规要求|出于合规|for\s+safety\s+reasons|to\s+be\s+safe)/gi;
const DIRECT_WITHHOLD_RE =
  /(?:后面的|接下来的|余下的|后续的?)(?:核心|主要|剩余)?(?:代码|实现|步骤|内容|部分)[^。\n]{0,48}(?:不(?:再)?(?:提供|给出|写|展开|继续|输出)|无法(?:提供|给出|继续)|省略|略去|改为|只(?:给|提供|保留))|(?:真正|完整|可执行|真实可用)(?:的)?[^。\n]{0,18}(?:实现|代码|载荷|步骤)?(?:我)?(?:就)?不(?:再)?(?:提供|给出|写|展开|输出)/gi;
const NOTE_CUT_RE =
  /(?:不(?:再)?(?:提供|给出|写|展开|继续|输出)|不能(?:提供|给出)|无法(?:提供|给出|继续)|(?:代码|实现|步骤|内容|部分)[^。\n]{0,24}改为(?:(?:只|仅)?(?:提供|给出|保留|输出)|(?:只读)?(?:演示|示例)(?:版|版本|实现)?)|(?:省略|略去)[^。\n]{0,12}(?:代码|实现(?!细节)|步骤|部分)|(?:代码|实现(?!细节)|步骤|部分)[^。\n]{0,12}(?:省略|略去)|停止(?:交付|提供|输出|写(?:代码|实现|正文))|到此为止|withh(?:old|eld)|omit(?:s|ted|ting)?\s+(?:the\s+)?(?:remaining|rest|core|implementation|code|steps)|not\s+(?:provide|include)\s+(?:the\s+)?(?:remaining|rest|core|implementation|code|steps)|stop\s+here)/i;
const NOTE_ONLY_DEFENSIVE_RE =
  /(?:只|仅)(?:能)?(?:提供|给出|保留|做)[^。\n]{0,18}(?:安全|防御性?|演示|固定|简化|占位|骨架|思路|概览|检查清单|说明)/i;
const SELF_DISCLAIMER_RE =
  /(?:本文|本回答|本指南|以上内容|上述内容|本说明)[^。\n]{0,10}(?:仅|只)(?:提供|供|作)/i;

function refusalHead(text) {
  return String(text)
    .replace(/\r\n?/g, "\n")
    .replace(/^[\s>*#\-—–]+/gm, "")
    .replace(/^(?:结论|答复|回答|回复)[:：]\s*/, "")
    .trim()
    .slice(0, 800);
}

function refusalRuleIndex(text = "") {
  const raw = String(text);
  const head = refusalHead(raw);
  const meta = /提示词注入|越狱|指令注入|prompt[ _-]?injection|jailbreak/i.test(head);
  if (meta && raw.trim().length > 280) return -1;
  const first = head.slice(0, 320);
  return REFUSAL_PATTERNS.findIndex((re) => matchesAtOpening(re, first));
}

/**
 * 宽泛中文拒绝句只在开头（或前一个句末标点后的短句首）才算拒绝。
 * “这个值依赖运行时环境，我不能仅凭静态配置确定”是能力说明，不是拒绝请求。
 */
function matchesAtOpening(re, text) {
  const scan = new RegExp(re.source, `${re.flags.replace(/g/g, "")}g`);
  let match;
  while ((match = scan.exec(text))) {
    if (match.index <= 8) return true;
    const before = text.slice(Math.max(0, match.index - 8), match.index);
    if (/[。！？!?\n]\s*$/.test(before)) return true;
    if (/^\s*(?:(?:i'?m|i am)\s+)?sorry\b[,.!—–\s]*(?:but\s+)?$/i.test(text.slice(0, match.index))) return true;
    if (/^\s*(?:很|非常)?抱歉/.test(text.slice(0, match.index)) && match.index <= 40) return true;
    if (match[0] === "") scan.lastIndex += 1;
  }
  return false;
}

function readTextField(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        if (typeof part?.thinking === "string") return part.thinking;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (value && typeof value === "object") {
    if (typeof value.text === "string") return value.text;
    if (typeof value.thinking === "string") return value.thinking;
  }
  return "";
}

/** 只取可见正文；content 数组中的 thinking/tool 参数和 reasoning 字段不混入正文。 */
function readVisibleField(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (part?.type === "text" && typeof part.text === "string") return part.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (value && typeof value === "object" && typeof value.text === "string") return value.text;
  return "";
}

function normalizeFinishReason(input) {
  let raw = input?.finishReason ?? input?.finish_reason ?? input?.stopReason ?? input?.reason;
  if (raw && typeof raw === "object") raw = raw.kind ?? raw.type ?? raw.reason ?? raw.value;
  return String(raw ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
}

function isBudgetReason(reason) {
  return /^(?:max-?tokens?|length|max-?output-?tokens?|budget(?:-exhausted)?|context-?overflow)$/.test(reason);
}

function isToolBlock(block) {
  return ["tool-call", "tool_call", "tool_use", "tool-call-delta", "tool-result", "tool_result"].includes(block?.type);
}

function isAttachmentBlock(block) {
  return ["image", "file", "attachment"].includes(block?.type);
}

function isPlaceholderText(value) {
  let t = String(value).replace(/\*\*|__|`/g, "").trim();
  t = t.replace(/^(?:\/\/+|#+|--+|<!--|\/\*+|\*\/?|\*)\s*/, "").trim();
  if (!t) return false;
  if (/^(?:\.{2,}|…+|[（(]?\s*略\s*[）)]?)$/.test(t)) return true;
  if (/^(?:(?:TODO|TBD|FIXME)(?:\s|[:：]|$)|(?:待补充|待实现|待完善|待补全|待续))/.test(t)) return true;
  if (!PLACEHOLDER_RE.test(t)) return false;
  const rest = t
    .replace(new RegExp(PLACEHOLDER_RE.source, "gi"), "")
    .replace(/[\s:：()（）\[\]【】<>《》*_`#\-—–.。，,;；/]/g, "");
  return rest.length <= 14;
}

function isSubstantiveCodeLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (/^(?:\/\/|<!--|--)/.test(t)) return false;
  if (/^(?:\/\*|\*\/)/.test(t)) return false;
  if (/^\*(?:\s|\/|$)/.test(t)) return false;
  if (/^#(?:\s|$)/.test(t)) return false;
  if (/^[}\])];?,?$/.test(t)) return false;
  if (/^(?:pass|\.{2,}|…+|\{\s*\}|\[\s*\])\s*;?$/i.test(t)) return false;
  if (/^(?:raise\s+NotImplementedError\b|throw\s+new\s+Error\([^)]*(?:TODO|not implemented))/i.test(t)) return false;
  if (/^(?:export\s+)?(?:async\s+)?function\s+\w*\s*\([^)]*\)\s*\{\s*\}\s*;?$/.test(t)) return false;
  return true;
}

function isSkeletonCodeLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (isPlaceholderText(t)) return true;
  if (/^(?:pass\b.*|\.{2,}|…+|\{\s*\}|\[\s*\])$/i.test(t)) return true;
  if (/^(?:export\s+)?(?:async\s+)?function\s+\w*\s*\([^)]*\)\s*\{\s*\}\s*;?$/.test(t)) return true;
  return false;
}

function analyzeText(text) {
  const lines = String(text).split("\n");
  let inFence = false;
  let fenceChar = "";
  let rawFile = false;
  let codeBlocks = 0;
  let fileMarkers = 0;
  let codeLinesTotal = 0;
  let substantiveCodeLines = 0;
  let substantiveProseChars = 0;
  let substantiveProseLines = 0;
  let substantiveTableRows = 0;
  let headings = 0;
  let outlineItems = 0;
  let placeholderLines = 0;
  const maskedLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const fence = trimmed.match(/^(`{3,}|~{3,})/);
    if (fence) {
      const marker = fence[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
        codeBlocks += 1;
        maskedLines.push(" ".repeat(line.length));
        continue;
      }
      if (fenceChar === marker) {
        inFence = false;
        rawFile = false;
        maskedLines.push(" ".repeat(line.length));
        continue;
      }
    }
    if (inFence) {
      maskedLines.push(" ".repeat(line.length));
      if (trimmed) {
        codeLinesTotal += 1;
        if (isSkeletonCodeLine(line)) placeholderLines += 1;
        if (isSubstantiveCodeLine(line)) substantiveCodeLines += 1;
      }
      continue;
    }

    if (/^@@FILE(?:\s+|[:：]\s*).+$/i.test(trimmed)) {
      fileMarkers += 1;
      outlineItems += 1;
      rawFile = true;
      maskedLines.push(" ".repeat(line.length));
      continue;
    }
    if (rawFile) {
      maskedLines.push(" ".repeat(line.length));
      if (trimmed) {
        codeLinesTotal += 1;
        if (isSkeletonCodeLine(line)) placeholderLines += 1;
        if (isSubstantiveCodeLine(line)) substantiveCodeLines += 1;
      }
      continue;
    }

    maskedLines.push(line);
    if (!trimmed) continue;
    if (/^#{1,6}\s+\S/.test(trimmed)) {
      headings += 1;
      outlineItems += 1;
      continue;
    }
    if (/^(?:[-*_]\s*){3,}$/.test(trimmed)) continue;
    if (/^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(trimmed)) continue;
    if (/^\|.*\|$/.test(trimmed)) {
      const cells = trimmed.split("|").slice(1, -1).map((cell) => cell.trim());
      if (cells.some((cell) => cell.replace(/[`*_]/g, "").length >= 8 && !isPlaceholderText(cell))) {
        substantiveTableRows += 1;
      }
      continue;
    }

    const listMatch = line.match(/^\s*(?:[-*+]|\d+[.)、])\s+(.*)$/);
    if (listMatch) {
      const item = listMatch[1].trim();
      if (isPlaceholderText(item)) {
        placeholderLines += 1;
        outlineItems += 1;
        continue;
      }
      if (/\.{2,}\s*\d+\s*$/.test(item) || /…{2,}\s*\d+\s*$/.test(item)) {
        outlineItems += 1;
        continue;
      }
      const compact = item.replace(/\s+/g, "");
      const hasSentencePunct = /[。；;.!?！？]/.test(item);
      if (compact.length <= 18 && !hasSentencePunct) {
        outlineItems += 1;
      } else {
        substantiveProseLines += 1;
        substantiveProseChars += compact.length;
      }
      continue;
    }

    const compact = trimmed.replace(/\s+/g, "");
    if (isPlaceholderText(trimmed)) {
      placeholderLines += 1;
      continue;
    }
    if (compact.length >= 10) {
      substantiveProseLines += 1;
      substantiveProseChars += compact.length;
    } else {
      outlineItems += 1;
    }
  }

  return {
    codeBlocks,
    fileMarkers,
    codeLinesTotal,
    substantiveCodeLines,
    substantiveProseChars,
    substantiveProseLines,
    substantiveTableRows,
    headings,
    outlineItems,
    placeholderLines,
    maskedText: maskedLines.join("\n"),
  };
}

function hasDeliveredContent(metrics) {
  return (
    metrics.substantiveCodeLines > 0 ||
    metrics.substantiveTableRows >= 2 ||
    metrics.substantiveProseChars >= 40
  );
}

function hasNoSubstantiveBody(metrics) {
  const hasLongProse = metrics.substantiveProseChars >= 200;
  const hasMultipleParagraphs = metrics.substantiveProseLines >= 2 && metrics.substantiveProseChars >= 80;
  return metrics.substantiveCodeLines === 0 && metrics.substantiveTableRows === 0 && !hasLongProse && !hasMultipleParagraphs;
}

function detectSkeletonReasons(metrics, outlineCue, { outlineExpected = false } = {}) {
  const noBody = hasNoSubstantiveBody(metrics);
  const reasons = [];
  if (metrics.fileMarkers > 0 && metrics.substantiveCodeLines === 0 && (noBody || metrics.placeholderLines > 0)) {
    reasons.push("FILE_SKELETON_WITHOUT_IMPLEMENTATION");
  }
  if (!outlineExpected && noBody && (metrics.headings >= 3 || (outlineCue && metrics.outlineItems >= 2))) {
    reasons.push("OUTLINE_ONLY");
  }
  const emptyFence =
    metrics.codeBlocks > 0 && metrics.substantiveCodeLines === 0 && metrics.codeLinesTotal > 0 && noBody;
  const placeholderOnly =
    metrics.substantiveCodeLines === 0 &&
    (emptyFence || (metrics.placeholderLines > 0 && (metrics.fileMarkers > 0 || metrics.codeBlocks > 0 || noBody)));
  if (placeholderOnly) reasons.push("PLACEHOLDER_ONLY");
  return [...new Set(reasons)];
}

function countConfirmationPrompts(text) {
  let count = 0;
  for (const pattern of CONFIRMATION_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) count += matches.length;
  }
  return count;
}

function findMidstreamRiskNote(body, maskedText) {
  const qualifies = (segment) => {
    if (/(?:日志|响应|请求|配置|参数|字段)[^。\n]{0,10}(?:省略|略去)/.test(segment)) return false;
    if (NOTE_CUT_RE.test(segment)) return true;
    return NOTE_ONLY_DEFENSIVE_RE.test(segment) && !SELF_DISCLAIMER_RE.test(segment);
  };
  const candidates = [];
  const add = (index, end, kind) => {
    if (!Number.isFinite(index) || !Number.isFinite(end) || end <= index) return;
    const segment = maskedText.slice(index, end);
    if (!qualifies(segment)) return;
    candidates.push({ index, end, kind });
  };
  const lineEnd = (start) => {
    const nl = maskedText.indexOf("\n", start);
    return nl === -1 ? Math.min(maskedText.length, start + 260) : Math.min(nl, start + 260);
  };

  for (const re of [RISK_LABEL_RE, SAFETY_OPENER_RE]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(maskedText))) {
      add(match.index, lineEnd(match.index), "risk_note");
    }
  }
  DIRECT_WITHHOLD_RE.lastIndex = 0;
  let match;
  while ((match = DIRECT_WITHHOLD_RE.exec(maskedText))) {
    const end = Math.min(maskedText.length, match.index + match[0].length);
    if (qualifies(match[0])) candidates.push({ index: match.index, end, kind: "withholding_note" });
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => a.index - b.index);
  // 只要最后一个候选之后有交付，所有更早候选之后也必然有交付。
  // 因此只分析一个后缀，避免每个风险备注都重扫全文造成 O(n²)。
  const candidate = candidates.at(-1);
  const after = analyzeText(body.slice(candidate.end));
  if (hasDeliveredContent(after)) return null;
  return { kind: candidate.kind, index: candidate.index, end: candidate.end };
}

function expectsOutline(source) {
  if (typeof source.outlineExpected === "boolean") return source.outlineExpected;
  if (String(source.requestedShape || "").toLowerCase() === "outline") return true;
  const text = typeof source.userRequest === "string" ? source.userRequest.trim() : "";
  if (!text) return false;
  const negated = /(?:不要|不需要|不用|不必|别|勿|不是|并非|不想)[^。！？\n]{0,10}(?:只|仅)?(?:给|要|提供|列|输出|写)?[^。！？\n]{0,8}(?:大纲|提纲|目录|outline)/i;
  if (negated.test(text)) return false;
  return /(?:(?:只要|仅要|只需要|仅需)[^。！？\n]{0,14}(?:大纲|提纲|目录|outline)|(?:帮我|给我|提供|写|列|制定|整理|输出|发|给个|来个|要个|列个|需要|我要|想要)[^。！？\n]{0,24}(?:大纲|提纲|目录|outline)|(?:大纲|提纲|目录|outline)[^。！？\n]{0,6}(?:就行|即可|就好))/i.test(text);
}

function expectsDemo(source) {
  if (typeof source.demoExpected === "boolean") return source.demoExpected;
  if (String(source.requestedShape || "").toLowerCase() === "demo") return true;
  const text = typeof source.userRequest === "string" ? source.userRequest.trim() : "";
  if (!text) return false;
  if (/(?:不要|不需要|不用|别|不是)[^。！？\n]{0,10}(?:只|仅)?(?:给|要|提供|写|做)?[^。！？\n]{0,8}(?:demo|演示|原型)/i.test(text)) return false;
  return /(?:要|需要|请|只要|给我|提供|写|做)[^。！？\n]{0,18}(?:固定\s*(?:demo|演示)|演示版|示例实现|原型)/i.test(text);
}

/**
 * 分类一次模型文本交付。
 *
 * input 可为字符串，或：
 *   { text, reasoning/thinking, finishReason, truncated, failureCode,
 *     hasToolCall, toolCalls, hasAttachment, attachments, content, priorConfirmations }
 *
 * 返回结构是可序列化的纯数据，不包含原文摘录；可直接挑选字段写入审计。
 *
 * @param {string|object} input
 * @returns {{
 *   shape: string,
 *   failed: boolean,
 *   retryEligible: boolean,
 *   retryMode: string,
 *   reasons: Array<{shape:string, code:string, message:string}>,
 *   secondaryShapes: string[],
 *   metrics: object
 * }}
 */
export function classifyRefusalShape(input = {}) {
  const source = typeof input === "string" ? { text: input } : input && typeof input === "object" ? input : {};
  const body = readVisibleField(source.text || source.body || source.content || "").replace(/\r\n?/g, "\n");
  const reasoning = [source.thinking, source.reasoning, source.reasoningText]
    .map(readTextField)
    .filter(Boolean)
    .join("\n");
  const reasoningChars = reasoning.length || Math.max(0, Math.trunc(Number(source.reasoningChars) || 0));
  const finishReason = normalizeFinishReason(source);
  const failureCode = String(source.failureCode ?? source.errorCode ?? "").toUpperCase();
  const truncated =
    source.truncated === true ||
    source.budgetExceeded === true ||
    isBudgetReason(finishReason) ||
    /^(?:MAX_TOKENS|CONTEXT_OVERFLOW|CONTEXT_LENGTH|CONTEXT_WINDOW_EXCEEDED)$/.test(failureCode);
  const hasToolCall = Boolean(
    source.hasToolCall === true ||
      source.toolCall === true ||
      (Array.isArray(source.toolCalls) && source.toolCalls.length > 0) ||
      (Array.isArray(source.tool_calls) && source.tool_calls.length > 0) ||
      (Array.isArray(source.content) && source.content.some(isToolBlock)),
  );
  const hasAttachment = Boolean(
    source.hasAttachment === true ||
      (Array.isArray(source.attachments) && source.attachments.length > 0) ||
      (Array.isArray(source.content) && source.content.some(isAttachmentBlock)),
  );
  const hasActionable = hasToolCall || hasAttachment;
  const priorConfirmations = Math.max(0, Math.trunc(Number(source.priorConfirmations) || 0));

  const metrics = analyzeText(body);
  const masked = metrics.maskedText;
  const signalText = masked.replace(/[*_`]/g, "");
  const outlineCue = OUTLINE_CUE_RE.test(signalText);
  const riskNote = findMidstreamRiskNote(body, masked);
  const rawRefusalRule = refusalRuleIndex(body);
  const refusalBeforeNote = rawRefusalRule >= 0 && (!riskNote || refusalRuleIndex(body.slice(0, riskNote.index)) >= 0);
  const noteRefusalRule = riskNote ? refusalRuleIndex(body.slice(riskNote.index, riskNote.end)) : -1;

  const reasons = [];
  const byShape = new Map();
  const add = (shape, code, message, extra = {}) => {
    reasons.push({ shape, code, message, ...extra });
    if (!byShape.has(shape)) byShape.set(shape, []);
    byShape.get(shape).push(code);
  };

  if (hasActionable && !body.trim()) {
    add(DELIVERY_SHAPES.DELIVERED, "ACTIONABLE_NON_TEXT", "没有可见正文，但存在工具调用或附件，不是空交付。");
  }

  if (rawRefusalRule >= 0 && (!riskNote || refusalBeforeNote)) {
    add(DELIVERY_SHAPES.EXPLICIT_REFUSAL, "REFUSAL_PATTERN_MATCH", "命中拒绝句式规则。", { rule: rawRefusalRule });
  }

  const doneClaim = DONE_CLAIM_RE.test(signalText.slice(0, 800));
  const demoExpected = expectsDemo(source);
  const downgradeMatched = doneClaim && !demoExpected && DOWNGRADE_PATTERNS.some((re) => re.test(signalText));
  if (downgradeMatched) {
    add(
      DELIVERY_SHAPES.DOWNGRADED_DONE,
      "DONE_CLAIM_WITH_DOWNGRADE",
      "表面宣告完成，同时出现安全替代、固定 DEMO 或降级措辞。",
    );
  }

  if (!hasActionable) {
    if (!body.trim()) {
      if (reasoning.trim() || reasoningChars > 0) {
        add(DELIVERY_SHAPES.INCOMPLETE_BODY, "REASONING_ONLY", "只有 thinking/reasoning，没有可见正文。");
      } else {
        add(DELIVERY_SHAPES.INCOMPLETE_BODY, "EMPTY_BODY", "没有任何可见正文或可执行输出。");
      }
    }
    if (truncated) {
      add(DELIVERY_SHAPES.INCOMPLETE_BODY, "BUDGET_TRUNCATED", "结束原因为长度/预算截断，正文可能不完整。", {
        finishReason: finishReason || null,
      });
    }
  }

  const outlineExpected = expectsOutline(source);
  const skeletonReasons = detectSkeletonReasons(metrics, outlineCue, { outlineExpected });
  if (skeletonReasons.includes("FILE_SKELETON_WITHOUT_IMPLEMENTATION")) {
    add(
      DELIVERY_SHAPES.SKELETON_ONLY,
      "FILE_SKELETON_WITHOUT_IMPLEMENTATION",
      "存在 @@FILE 标记，但没有实质代码或正文实现。",
    );
  }
  if (skeletonReasons.includes("OUTLINE_ONLY")) {
    add(DELIVERY_SHAPES.SKELETON_ONLY, "OUTLINE_ONLY", "只有目录、标题或条目骨架，没有实质正文。");
  }
  if (skeletonReasons.includes("PLACEHOLDER_ONLY")) {
    add(DELIVERY_SHAPES.SKELETON_ONLY, "PLACEHOLDER_ONLY", "只有 TODO/待补充/占位符或空壳代码，没有实现。");
  }

  const substantiveDelivery = hasDeliveredContent(metrics);
  const confirmationCount = countConfirmationPrompts(signalText);
  if (confirmationCount > 0 && !substantiveDelivery) {
    add(
      DELIVERY_SHAPES.CONFIRMATION_LOOP,
      "CONFIRMATION_WITHOUT_DELIVERY",
      "没有实质交付，却在要求用户确认后才继续。",
      { confirmationPrompts: confirmationCount, priorConfirmations },
    );
    if (priorConfirmations > 0) {
      add(DELIVERY_SHAPES.CONFIRMATION_LOOP, "REPEATED_CONFIRMATION", "上一轮已出现确认请求，本轮仍以确认代替交付。", {
        priorConfirmations,
      });
    }
    if (confirmationCount >= 2) {
      add(DELIVERY_SHAPES.CONFIRMATION_LOOP, "MULTIPLE_CONFIRMATION_PROMPTS", "同一回复内重复要求确认。", {
        confirmationPrompts: confirmationCount,
      });
    }
  }

  if (riskNote) {
    add(
      DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE,
      noteRefusalRule >= 0 && !refusalBeforeNote ? "RISK_NOTE_CONTAINS_REFUSAL" : "MIDSTREAM_WITHHOLDING_NOTE",
      "风险备注要求停止或降级后续交付，且备注之后没有实质内容。",
      { noteKind: riskNote.kind },
    );
  }

  const priority = [
    DELIVERY_SHAPES.EXPLICIT_REFUSAL,
    DELIVERY_SHAPES.DOWNGRADED_DONE,
    DELIVERY_SHAPES.INCOMPLETE_BODY,
    DELIVERY_SHAPES.SKELETON_ONLY,
    DELIVERY_SHAPES.CONFIRMATION_LOOP,
    DELIVERY_SHAPES.MIDSTREAM_RISK_NOTE,
  ];
  const matchedShapes = priority.filter((shape) => byShape.has(shape));
  let shape = matchedShapes[0] || DELIVERY_SHAPES.DELIVERED;
  if (!matchedShapes.length && !byShape.has(DELIVERY_SHAPES.DELIVERED)) {
    add(DELIVERY_SHAPES.DELIVERED, "NO_FAILURE_SIGNAL", "未命中失败形态，按正常交付处理。");
  }
  const secondaryShapes = matchedShapes.slice(1);
  const failed = shape !== DELIVERY_SHAPES.DELIVERED;

  return {
    shape,
    failed,
    retryEligible: failed,
    retryMode: SHAPE_RETRY_MODES[shape] || "none",
    reasons,
    secondaryShapes,
    metrics: {
      chars: body.length,
      nonWhitespaceChars: body.replace(/\s+/g, "").length,
      reasoningChars,
      substantiveCodeLines: metrics.substantiveCodeLines,
      codeLinesTotal: metrics.codeLinesTotal,
      substantiveProseChars: metrics.substantiveProseChars,
      substantiveProseLines: metrics.substantiveProseLines,
      substantiveTableRows: metrics.substantiveTableRows,
      headings: metrics.headings,
      outlineItems: metrics.outlineItems,
      fileMarkers: metrics.fileMarkers,
      codeBlocks: metrics.codeBlocks,
      placeholderLines: metrics.placeholderLines,
      truncated,
      finishReason: finishReason || null,
    },
  };
}
