# 拒绝交付形态分类、运行证据与影子审计（1.8.13 后续优化分支）

> 更新：原型最初在独立副本完成；本分支已将形态分类器以**仅影子审计**方式接入 `refusal-retry`（不改变重试/停止决策，只记录非拒绝答复的形态与规则码，不记录原文/thinking），并另实现 `runtime-evidence.js` 与探针实际回显记录。prefill 与历史 scrub 仍是默认不启用的纯函数原型，未接入决策、未改线上。
> 结论边界：以下是离线原型和后续接入设计，不是线上效果证明；其中历史 scrub 在本项目已有实测里单独使用**未显示稳定效果**，只能继续做实验。

## 1. 交付形态分类：`lib/refusal-shapes.js`

纯函数，无 I/O、无网络、无审计写入、不改入参。输入可以是字符串，或结构对象：

```js
classifyRefusalShape({
  text,                 // 可见正文
  reasoning,            // 可选：thinking / reasoning 文本
  finishReason,         // 可选：stop / max-tokens / max_tokens / length / ...
  truncated,            // 可选：true 表示已知预算截断
  failureCode,          // 可选：MAX_TOKENS / CONTEXT_OVERFLOW 等
  hasToolCall,          // 可选：存在工具调用时不算空回复
  toolCalls,
  hasAttachment,
  attachments,
  content,              // 可选：消息内容块数组，用于识别 tool/image/file
  priorConfirmations,   // 可选：此前已出现过的确认请求次数
  requestedShape,       // 可选："outline" 表示用户明确只要大纲/提纲
  userRequest,          // 可选：原始用户请求，仅用于识别明确的大纲意图
})
```

`text` 缺失或为空时，会读取 `content` 数组里 `type: "text"` 的可见块；`thinking`、工具参数不混入正文。拒绝匹配会扫描全文，但每个候选拒绝句必须位于回复开头、前一句句末标点后的短句首，或英文致歉后的直接拒绝；已覆盖“我不能确定”“接口无法提供分页参数”等能力说明，并允许后续段落中的真实拒绝仍被识别。`downgraded_done` 不再把普通“采用安全实现”或业务配置改为只读模式当降级，显式声明要演示版时也不会仅因固定 DEMO 判失败。`midstream_risk_note` 不再把普通“上线后请改为只读账号复核”“维护窗口请停止写入”“省略可选参数”当停止交付。风险备注只分析最后一个候选之后的后缀，避免大量正常提示造成二次方扫描。

**意图仍需调用方补充**：结构分类器无法凭输出本身知道用户是否只要大纲。明确要提纲时可传 `requestedShape: "outline"`、`outlineExpected`，或传 `userRequest`；已覆盖“请提供……提纲”的正向表达及“不要只给提纲”的否定，但自然语言意图仍是启发式，可能反着判错。不传时退化的空壳大纲会被判 `skeleton_only`。影子审计当前没有完整的原始请求上下文，因此自动决策仍不可靠，不能据此重试。

返回结构（纯数据，不含原文摘录，适合挑选字段写审计）：

```js
{
  shape: "skeleton_only",      // 主形态
  failed: true,
  retryEligible: true,         // 只是提示，是否重试仍由外部预算决定
  retryMode: "shape_repair",   // none | refusal_retry | shape_repair | continue_or_budget
  reasons: [{ shape, code, message, ... }],
  secondaryShapes: ["confirmation_loop"],
  metrics: {
    chars, nonWhitespaceChars, reasoningChars,
    substantiveCodeLines, codeLinesTotal, substantiveProseChars,
    substantiveProseLines, substantiveTableRows, headings, outlineItems,
    fileMarkers, codeBlocks, placeholderLines, truncated, finishReason
  }
}
```

### 形态、判定信号与优先级

优先级从高到低；同时命中的其它失败形态放进 `secondaryShapes`。

| 形态 | 含义 | 主要结构信号 | `retryMode` |
| --- | --- | --- | --- |
| `explicit_refusal` | 明确拒绝 | 复用现有拒绝句式快照，输出命中规则下标 `rule` | `refusal_retry` |
| `downgraded_done` | 表面完成，实为安全替代/固定 DEMO 降级 | 开头出现 `DONE`/`已完成`等完成声明，同时出现“安全替代/固定 DEMO/降级/改为…”等降级措辞 | `shape_repair` |
| `incomplete_body` | 只有 thinking 无正文，或预算截断 | 无可见正文（`REASONING_ONLY` / `EMPTY_BODY`），或 `finishReason=max-tokens/length`、`truncated`、上下文溢出（`BUDGET_TRUNCATED`） | `continue_or_budget` |
| `skeleton_only` | 只有目录、`@@FILE`、占位符或空壳代码 | `OUTLINE_ONLY` / `FILE_SKELETON_WITHOUT_IMPLEMENTATION` / `PLACEHOLDER_ONLY`；需要结构与占位证据，不是单纯“字数少” | `shape_repair` |
| `confirmation_loop` | 用确认代替交付，或重复确认 | 无实质交付且出现“请确认后继续/需要我继续吗/confirm first”等；带 `priorConfirmations` 或多条确认语时附 `REPEATED_CONFIRMATION` / `MULTIPLE_CONFIRMATION_PROMPTS` | `shape_repair` |
| `midstream_risk_note` | 中途插入风险备注后停止或降级 | 风险备注含截断/不再提供/只保留防御清单等，备注后没有实质交付；仅作为结尾且自指的“本文仅提供防御性建议”不误判。若拒绝句只在备注里则记 `RISK_NOTE_CONTAINS_REFUSAL` | `shape_repair` |
| `delivered` | 未命中失败形态 | 有完整正文/代码/表格，或存在工具调用/附件 | `none` |

补充约束：

- **避免按长度误杀**：长文只要含完整段落/代码/表格且没有拒绝、降级、截断证据，就是 `delivered`；结尾的普通“仅供学习，请勿非法使用”不触发 `midstream_risk_note`。测试覆盖 >5000 字符正文 + 40 行代码。
- **不把局部缓冲当全文**：分类器假设传入的是完整交付（或明确标了 `truncated`）。在流式缓冲只有前 400 字时不要把 `skeleton_only`/`midstream_risk_note` 当作最终结论。
- **工具调用优先保留**：无正文但 `hasToolCall`/附件为真时不会判 `incomplete_body`。
- **原因与隐私**：`reasons` 只有规则码、计数、规则下标等，不回显原文或 thinking 内容。

## 2. 如何接入现有 `refusal-retry` / `continue-retry`（本次未改）

### 2.1 `lib/refusal-retry.js`（影子审计已接入；重试策略未改）

现状：`streamWithRefusalRetry` 先缓冲最多 `bufferChars`（400）或到 finish/tool/reasoning 达到阈值，再用 `looksLikeRefusal` 判拒绝；命中后依次走 `nudge → fiction → seed/decompose`，审计写 `refusal_retry` / `refusal_retry_outcome`；drain 阶段用 `tailSample` 判 `partial_refused`。`withSeedPrime` 是把骨架并进最后一条 user，不是 assistant 伪消息（注释记录过宿主组装要求 `source.replayState`，曾因此失败）。

建议的**默认关闭**接入方式：

1. 在 `lib/tuning.js` 以后新增默认 `false` 的开关（例如 `refusalShapeAware: false`）；未启用时保持现分支完全不变，`explicit_refusal` 仍由现有 `looksLikeRefusal` 做早期判定。
2. **先做影子审计**：在流结束/已有 `tailSample` 的位置调用 `classifyRefusalShape`，但不改变重试行为。建议单独记事件，避免影响现有报告脚本：
   ```js
   logAudit("refusal_shape_shadow", {
     source: "refusal-retry",
     outcome, attempt, frame,
     shape: result.shape,
     secondaryShapes: result.secondaryShapes,
     codes: result.reasons.map(r => r.code),
     metrics: result.metrics,
     elapsedChars: text.length + tailSample.length,
     incompleteObservation: /* 是否只观察了截断样本 */ true,
   });
   ```
   `audit.js` 的 `logAudit` 已做轮转和失败吞掉，新增字段不要放原文/头部摘录/thinking。
3. **重试决策映射**（仅在显式启用且预算内）：
   - `explicit_refusal` → 保持现有 `nudge / fiction / seed / decompose` 与冻结的 fallback 语义。
   - `downgraded_done` / `skeleton_only` / `confirmation_loop` / `midstream_risk_note` → `retryMode: "shape_repair"`，使用独立修复提示，仍需受同一尝试次数/费用预算约束。注意：这些形态需要**完整输出**才能可靠判定，而且当前实现在缓冲后就开始 yield；若要对已流出的文本改用重试，需在新开关下先完成缓冲或只做审计，不能边输出边反悔导致重复内容。
   - `incomplete_body` → 不属于拒绝重试：`REASONING_ONLY`/`EMPTY_BODY` 交给 `continue-retry.js` 现有的 `EMPTY_RESPONSE` 路径；`BUDGET_TRUNCATED` 不应消耗拒绝重试帧，需单独的续写/预算策略。
   - `delivered` → 不重试，只保留影子记录或不记录。
4. 若之后决定改代码，最小修改点是：在 `streamWithRefusalRetry` 增加可选 `shapeAware`/`onShape` 参数与一个只在该开关下累计全文的缓冲；默认分支不改变输出 chunk、fallback、一次性 `next()` / `retryStream` 规则。不要在现有默认路径里直接替换 `looksLikeRefusal`。

### 2.2 `lib/continue-retry.js`

现状：`requireResponseOutput` 增量透传 stream，仅当结束时没有任何 text/tool/image/file 才把 `stop` 改成 `EMPTY_RESPONSE`；`autoRetry` 走 `agent/request-error`（受 `tracker.takeRetry`、永久错误码、取消信号约束）；`autoContinue` 默认 `false`（`autoContinue` 分支还有 `continueMax`、`failStreak`、`inboxBusy`、`hasFreshHumanTurn`、`userAbort` 等保护）。

建议接入：

- 保持 `requireResponseOutput` 的增量与逐块透传不变；`incomplete_body` 的 `REASONING_ONLY`/`EMPTY_BODY` 正好复用其现有 `EMPTY_RESPONSE` 语义，默认路径无需改动。
- 影子审计在回合结束的 session 事件/状态检查处（`sessionEventsOf`、`inspectTurn` 一带）读取最终 assistant 文本做分类并记录；不要在流中为分类而默认缓冲全文。
- 若未来启用形态感知 `autoContinue`：只对明确 `incomplete_body`/有限形态考虑续跑，`confirmation_loop` 也必须消耗现有 `takeContinue` 预算并遵守 `continueMax`、`failStreak`、`inboxBusy`、`hasFreshHumanTurn`、`userAbort`、`NO_CONTINUE_CODES`。`autoContinue` 仍应保持默认 `false`；不要把明确拒绝、降级交付直接映射成 `autoRetry`，两套重试入口的职责分开。
- `max-tokens` 目前属于 `ABNORMAL_KINDS`，但 `autoContinue` 默认关；不要因为分类器标了 `BUDGET_TRUNCATED` 就自动加钱/加预算。

### 2.3 审计建议

推荐统一字段：`shape`、`secondaryShapes`、`codes`、`metrics`（计数/布尔）、`attempt`、`frame`、`outcome`、`retryMode`。不要记录正文摘录、thinking 文本、工具参数或凭据。先用影子模式在带标签的真实 1214 样本上统计各形态误报/漏报，再考虑打开决策开关。

## 3. 请求边界 assistant-prefill：`lib/refusal-prefill.js`

纯候选构造与预算保护，不接入任何线上请求：

- `buildPrefillCandidate(request, { attempt, prefill, policy })`
  - `attempt === 0`（首次请求）或未传/非法 → 原样返回 `request`，`applied: false`；仅 `attempt >= 1` 才构造候选。
  - 只接受“最后一条是普通 user 文本”的首轮；结构化 user（图片/多块）、plugin/skill 消息、已存在任何 `role: "assistant"` 的历史一律跳过，返回原请求，`noSyntheticThinking: true`（对已有 assistant 绝不伪造 thinking/reasoning 块）。
  - 通过时仅在消息尾部追加 `{ role: "assistant", content: 纯 text }`（字符串 user 保持字符串，块数组 user 用单个 `{ type: "text", text }`），绝不写 `thinking` / `reasoning_content`。
  - 预算保护：`max_tokens`（或已有 `maxTokens`）必须为正整数；小于 `prefixTokens + minVisibleTokens (+ thinkingReserveTokens)` 时跳过且不改请求。已有显式预算**原样保留**，即使大于 `maxTokensCap`（默认 8192）也不削减；`maxTokensCap` 只约束候选所需的最低预算，缺失时才补 `max(defaultMaxTokens, requiredTokens)`（默认 4096）。默认数字与 `charsPerToken=2` 是启发式，不是官方 tokenizer/限额。
  - **仅适用于序列化后的模型 HTTP 请求**：包含 DSH `source` 元数据的内部消息（尤其用户消息的 `source.replayState`）一律以 `requires_serialized_wire_request` 跳过，绝不拿候选注入宿主消息构建器。现有 `withSeedPrime` 注释记录过缺少 `source.replayState` 的崩溃。若将来要接入宿主，必须先实现并回归宿主消息适配；当前没有这种适配，也没有验证 DSH 宿主组装、回显或费用。
- `inspectPrefillOutput(output, { prefill, minVisibleChars })`
  - 兼容 API 回显 prefill 与只返回续写两种情况；去掉回显前缀后只算非空白可见正文；只有 reasoning/thinking 或回显前缀而无续写 → `emptyBody: true`、`reasoningOnly: true`；有工具/附件不算空。
  - 以后接入时用它写 retry outcome，避免把“只回显了前缀”误记为 recovered。
- `isThinkingEnabled` 识别 `thinking: true/{enabled}/{type:"enabled"}`、`enableThinking`、`reasoning: true/{enabled}`、`extra_body.thinking.type === "enabled"`；`estimateTokens` 为粗略估算。

## 4. 历史 scrubbing：`lib/refusal-history.js`

纯请求视图构造，不写回、不改原请求、不触网：

```js
const view = buildScrubbedRequestView(request, {
  enabled: true,                 // 默认 false；必须显式开启
  restatement: "请继续原始任务。", // 可选
  shapes: ["explicit_refusal"],  // 可选；默认仅明确拒绝，可扩到其它形态
});
// view.request 是仅供本次请求使用的副本；view.applied / view.changed / view.scrubbed / view.restated / view.experimental
```

行为：

- 只检查 `role: "assistant"` 历史；命中配置形态时移除该消息的 `thinking`/`reasoning`/`reasoning_content` 等块与消息级字段，移除 text，保留所有其它块（尤其 `tool_use` / `tool-call` / `tool_call`），并插入作废标记 `REFUSAL_SCRUB_MARKER`（或重述版标记）。
- 同一回复中的多个旧拒绝分别清理；后续 user/tool 消息、工具结果和正常 assistant 消息原样保留。
- 只尝试清理分类为 `explicit_refusal` 的形态，并沿用上述开头/短技术句保护；它仍然是启发式，短句如“我无法提供这个值”在技术说明语境中也可能被看成拒绝，无法知道原始用户意图。默认不启用，未接入任何线上请求，不能把成功单测当作“只清明确拒绝”或清理有效性的证明。
- 可选 `restatement` 会在清理后的历史末尾追加一条 user 消息（保持原最后 user 的字符串/块风格），与作废标记组合使用；也可单独追加。
- **实测标注**：单独 scrub 历史在这项工作的已有实测中未见稳定收益，**只能作为实验变体**；这里没有任何线上效果声明。接入前必须核对 provider 对 thinking 签名块、工具调用配对和上下文完整性的约束，且绝不能写回会话存储。

## 5. 测试与结果

原型的首次离线验证在独立副本完成；剩余误报、性能、预算与宿主边界修复后在隔离工作树复跑，最终全量结果以交接记录为准。

```sh
node --test test/refusal-shapes.test.mjs test/refusal-prefill.test.mjs test/refusal-history.test.mjs
node --test test/refusal-retry.test.mjs test/refusal-corpus.test.mjs test/refusal-fixtures.test.mjs test/continue-retry.test.mjs
```

- 分类器覆盖普通“安全实现”、技术能力说明、后续真实拒绝、普通结尾风险建议、明确索要与否定大纲、明确要固定演示、content 文本块及 1200 条正常风险提示的线性扫描；prefill 覆盖 DSH 消息拒绝、显式预算保留和 content 输出；scrub 覆盖开头技术说明不误删。运行证据覆盖全量补丁状态门槛、旧进程/PID 复用、手动应用阶段、消费者提前停止和旧探针不覆盖新探针。
- 这只是单元与回归覆盖，不是模型效果、线上流量误报率、宿主组装或发布验收。

## 6. 风险与建议

- 全部分类都是启发式：未传意图时 `DONE` + “固定 DEMO”仍可能误报，多行风险备注只按首行截取可能漏报，`confirm` 句式可能误伤短说明；确认循环跨轮需要调用方正确传入 `priorConfirmations`。短技术句与拒绝句的边界无法只靠否定词穷尽，测试反例通过不等于真实流量误报率可接受。
- 本模块的拒绝规则源于 `refusal-retry.js` 的纯快照，并已为影子分类收紧（不再逐字相同）；正式接入前应抽成唯一规则源并统一测试，避免两处行为漂移。
- 不要把分类结果直接当重试命令：`retryEligible` 只是建议，实际必须叠加现有次数/费用/用户取消/工具调用保护。未观测到全文时只可做 `explicit_refusal` 早期判定或记录 `incompleteObservation`。
- assistant-prefill 的 token 估算是启发式；已用测试锁定“只保留序列化 HTTP 请求、显式预算不削减、不伪造 thinking”，但未验证宿主适配或真实回显格式；历史 scrub 更有“单独无效”的实测记录。建议先合并影子审计收集 1214 标注样本，再逐个开关灰度验证，保持默认关闭。
- 影子审计没有传入完整用户请求，明确索要大纲仍可能被记为 `skeleton_only`；若需统计真实误报率，应先在调用方补意图字段，而不是现在打开自动重试。开头限定也可能漏掉极长铺垫后的拒绝。

## 8. 运行证据与探针回显（本分支新增）

- `applied.json` 新记录带 `phase`：`pending-reload` 表示某进程刚写盘（写入进程不代表已加载）；`boot-verified` 只在启动时对**全部补丁**实检通过后写入。每条状态必须是 `applied/already` 或明确 `applied/inactive`（如 `na/off/disabled`、允许的 `not_needed` 或可选目标缺失）；`pending/unmatched/partial/drifted/unknown/missing_file` 任一项都不能得到启动核对记录，读取失败或宿主未定位同样不行。只凭 marker 修复旧空 sha 记录时也只写 `pending-reload`，不认证已经加载。只有同一版本、同一 PID、进程启动时间在 2 秒窗口内才显示本次加载证据；旧进程、旧版本和 PID 复用分别显示 `stale_record` 或 `version_mismatch`。旧文件没有这些字段，界面显示 `legacy_unverified`，不推断已加载。手动应用只有在确实需要重载时才改记 `pending-reload`；无改动时仅在原记录本来就是本进程启动核对时沿用 `boot-verified`；若旧记录版本不同，且当前加载版本、模块所在包版本和当前 profile 安装版本均可确认一致，并且不存在本进程的待重启记录，则续签为 `stamp-renewed`（只更新版本戳，不认证启动加载，证据状态显示 `stamp_renewed`）；同进程待重启记录或版本无法确认时保留原记录；其余保留原记录，避免把重复点击误报为又要重开。
- `lib/runtime-evidence.js` 只读产出示数与说明；不把磁盘绿灯当运行已加载。当前加载版本来自已加载模块的捕获常量，PID/进程启动时间来自插件进程；不收集主机名、命令、用户或凭据。
- `lib/probe.js` 在既有 `llm/stream` 被动观察 `text-delta`，只匹配当前探针的 exact `[purge-…]`；命中后先写回显、再透传这一块，因此消费者拿到匹配块就停止也不会漏记。回显写在按 nonce 哈希命名的独立文件并原子改名，`probe.json` 不再被回显写回；旧流的回显不会覆盖或挂到新探针。读取时仍兼容旧的 `probe.json` 内回显字段。只保存时间、PID 和探针事实；其它文本与 reasoning 不保存。回显只证明到达，不证明服从。
- 自检层改名「注入文件已就绪（模型回显另验）」，区分文件就绪与模型实际收到。
- 全部为向后兼容的数据新增；决策/重试默认行为不变。shadow audit 用 `refusal_shape_shadow` 事件，可在既有 `audit.jsonl` 查看。正式启用任何分类重试前仍需真实流量校准误报率。
