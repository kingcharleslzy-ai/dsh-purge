# 自动上下文压缩守卫（Compaction Guard）

在「状态 → 自动上下文压缩守卫」选择处理方式。默认仅记录明确的摘要拒绝，不改变 DSH 的压缩行为。需要在原会话自动恢复时，可选「自动兜底（本地）」。白名单外、新建或无法识别的预设沿用 DSH 原生行为。

## 为什么需要

长会话的历史里可能已经含有会让 Provider 输入过滤命中的工具结果。普通生成仍可能继续，但原生自动压缩会把整段前缀加上 checkpoint 指令重新发给摘要路由；失败被宿主记录为一次 `compaction/start → compaction/end(error)`，旧 surface 不变，下一个 step 又会再试一次。实测事故中同一回合产生了 8 次失败、0 个 checkpoint、242.928 秒的无效摘要调用。

原生摘要失败有两个事实需要同时处理：

- `compaction/summary-error` 是同步 waterfall，默认返回 `false`；返回 `true` 表示"已经做了持久化输入变更，请重新派生并重试"。被动观察者必须调用 `next()` 恰好一次、**不得返回 `true`**，否则会变成紧循环重试。
- 该 hook 本身不能替代摘要，也不能阻止外层 pre-step 继续。真正的止损点在 `llm/stream`：原生摘要请求带有 `purpose: "compaction"` 与 `sessionId`，可以按会话在调用 `next()` 之前本地快速失败，做到零额外上游请求。

## 四种模式

配置项位于 `$DSH_HOME/dsh-purge/tuning.json`，也可以在面板「状态 → 自动上下文压缩守卫」或 `POST /dsh-purge/compaction-guard`（`{"op":"mode","value":"observe|fallback|guard|off"}`）切换；`/dsh-purge/boost` 也会读写该字段。

| 值 | 行为 |
| --- | --- |
| `guard` | 检测 → 按会话熔断 `purpose:"compaction"` 请求 → 生成本地安全 HANDOFF → 面板显示警告与恢复操作 |
| `fallback` | 优先使用 DSH 原生摘要，遇到明确拒绝或超限时尝试本地摘录，保留原会话 |
| `observe`（默认） | 只记录归一化后的失败类、次数、时长与结构计数；不拦截、不写 HANDOFF、不弹警告 |
| `off` | 不读取/写入任何状态，不拦截；宿主行为与原生一致 |

非法或缺失的 `compactionGuard` 值回退为 `observe`；也接受布尔别名 `false`（等价 `off`）与 `true`（等价 `guard`）。切换模式不需要重启 DSH。`enabled: false` 时整个运行时开关保持关闭，守卫也不拦截。

## 原会话自动兜底

仅在用户选择 `fallback` 时启用。DSH 自己选择需要压缩的范围。原生摘要明确被拒、超过上下文窗口（`CONTEXT_WINDOW_EXCEEDED`）或输出上限（`MAX_TOKENS`）时，插件从该范围提取开头与最近的用户要求、最近的助手正文和已有检查点的片段。不会主动调用其他模型，也不会在超时、限流或取消时替换摘要。

摘录会丢失细节。它进入 **DSH 的会话记录和后续模型请求**，不写入守卫的状态文件或交接文件。插件不直接摘录系统提示、工具结果或思考块。DSH 仍检查摘要是否更小、历史范围是否稳定，并负责提交。若无适合的正文、宿主不支持此接口或提交失败，面板不会报告恢复成功。原始事件仍由 DSH 保留。一次压缩不保证一定能腾出足够空间。

DSH Web 将压缩服务挂在预设内时，插件只在符合条件的会话开始压缩时接入该预设的引擎。同一预设下的并发会话分别判断，最后一个参与的会话结束压缩后撤掉临时处理。没有可用接口时沿用原生行为。

当宿主提供当前会话用量时，面板展示最近一次估算。自动兜底和拦截模式在估算用量达到窗口的 90% 时提醒，实际可用量还取决于输出预留和本轮新增内容。

## 拒绝检测口径

只有明确的证据才会触发，避免把普通网络错误误判为内容过滤：

- 结构化错误码 `CONTENT_REFUSED`（检查最外层及 `cause` 链）；
- 有界的 Provider 签名 `Provider finish_reason: content_filter`（实时读取结构化 `error`，或在 `compaction/end.error` 仅含消息文本时做窄匹配）。

以下情况**不会**触发：泛化的 `PI_AI_ERROR`（消息里没有上述签名）、超时、限流、5xx/服务器错误、`MAX_TOKENS` 截断、`ABORTED`、以及会话/工具内容里出现的 `content_filter` 字样。`compaction/summary` 已提交后仅在 `compaction/end` 阶段出现的错误（提交失败）也不算摘要被拒。

失败次数按真实失败的括号统计：`compaction/start` 记录起点，`compaction/summary-error`（实时结构化分类）或 `compaction/end.error`（仅窄签名）确认失败，`compaction/end` 补齐结束 `seq` 与 `time - start.time` 的耗时。同一个括号即使被重复通知也只会计数一次。成功提交的原生压缩（`compaction/end` 无错误）会清除该会话的旧记录与草稿。

## 按会话熔断

首次确认失败后，当前会话被标记为 compaction-blocked（`guard` 模式）：

- 之后同一个 `sessionId` 且 `options.purpose === "compaction"` 的 `llm/stream` 调用在调用 `next()` 之前直接抛出一个本地 `Error`，`error.code = "COMPACTION_GUARD_BLOCKED"`；不发起任何 Provider 请求。错误文本是固定的英文说明，不含原始 Provider 错误或会话内容。
- 原生宿主仍可能为该 step 写入 `compaction/start` 与失败的 `compaction/end` 记账；这保持原生所有权，不消耗上游调用，也不计入失败次数。
- 同会话的普通请求（`purpose` 不是 `"compaction"`）、其他会话、子智能体完全走原生路径。
- 即使全局开启 `refusalRetry`，`purpose: "compaction"` 的调用也不会进入拒答重试、加 nudge 或被重发（`lib/refusal-retry.js` 也做了兜底直通）。
- 熔断状态在重启/重载后从磁盘恢复。

## 安全 HANDOFF

触发时由 `lib/compaction-handoff.js` 生成：

- 位置：`$DSH_HOME/dsh-purge/handoffs/<随机 32 位十六进制>.md`，目录 `0700`、文件 `0600`（POSIX），原子写入并 `fsync`。
- 模式版本：`dsh-purge/handoff/v1`；内容由**允许列表 DTO** 渲染，不使用"从转录里删敏感词"的红黑名单式脱敏。
- 只包含：`reason`（固定为 `compaction_blocked_by_provider_filter`）、`failure_class`（`content_filter` / `CONTENT_REFUSED` / `unknown`）、`source_turn`、`failed_compactions`、`failed_duration_ms`、`last_failure_seq`、`structure_summary`（`steps_started`、`messages_by_role` 的 user/assistant/tool 计数、`tool_calls_completed`、`pending_tool_calls`）以及空白的 `task_capsule` 占位符（objective / confirmed_facts / next_action）。
- **不包含**：用户/助手/工具文本、reasoning、工具名/参数/结果、会话标题、会话 id、工作区路径、文件名、原始 Provider 错误或请求 id。会话 id 只以 SHA-256 截断后的不透明 key 出现在状态中；文件名是随机的不透明 id。
- 渲染是纯函数、确定性的：同一 DTO 产生完全相同的内容；不调用 LLM，不访问网络。

状态文件 `$DSH_HOME/dsh-purge/compaction-guard.json`（`0600`，原子写入）只保存：不透明会话 key、`state`（`blocked`/`observed`）、归一化失败类、次数/耗时/最近 seq 与时间、回合号、是否已忽略提示、不透明 HANDOFF id 以及结构计数。最多保留 64 条会话记录，超出时淘汰最旧记录并移除其草稿。状态文件损坏、缺失、为符号链接或宿主缺少相关事件时 fail-open，不阻塞宿主。

## 面板与恢复操作

选择「拦截并交接」并触发后，后续手动摘要也可能被拦截。

- `shell.overlay` 仅在当前受影响的会话显示警告（原因、失败次数、累计耗时、草稿位置与结构计数详情），按钮：**导出安全 HANDOFF**、**复制 HANDOFF**、**打开干净会话**、**忽略提示**、**解除拦截**；
- 面板「状态」页的「自动上下文压缩守卫」区域可切换模式、查看每条记录并做同样操作。

操作语义：

| 操作 | 行为 |
| --- | --- |
| 导出 / 复制 | 只导出/复制上述无内容 Markdown；不会自动附到任何会话或发送 |
| 编辑交接说明 | 可选。填写任务目标、进度和下一步，仅用于打开新会话时的草稿或手动复制，不写入交接文件 |
| 打开干净会话 | 用户点击后调用 `uiWorkspace.startSession(undefined, { prompt: handoff, whenDraftExists: "keep" })`：新建会话并只把 HANDOFF 填入草稿，**不自动发送**；随后忽略旧提示。若当前表面没有该 API，则复制 HANDOFF 并提示用户手动新建会话、粘贴并补充任务说明，不声称一键完成 |
| 忽略提示 | 隐藏当前会话的警告并持久化 `dismissed`，但熔断仍然有效 |
| 解除拦截 | 需要用户确认的显式覆盖：删除该会话的守卫记录与草稿，让下一次压缩请求重新走原生路径 |

所有新会话创建、复制、导出都由用户点击触发；不会自动新建会话、发送消息、删除旧会话、重写历史或上传遥测。旧会话日志保持原样供离线检查。

## 本地入口（仅宿主 owner）

- `GET /dsh-purge/compaction-guard` → `{ ok, mode, sessions: [...] }`（无原始 session id、无会话内容）。
- `POST /dsh-purge/compaction-guard`，body `op`：
  - `status`、`handoff`（`key`）、`dismiss`（`key`）、`reset`（`key`）、`mode`（`value: observe|fallback|guard|off`）。
- 路由复用 `registerPluginRoute` 的 Host 准入与 owner 认证；未认证请求得到 401/403/503。

## 审计事件

审计只记元数据，不记会话内容或原始错误文本：

- `compaction_guard_tripped`：`session_key`、`failure_class`、`failed_compactions`、`failed_duration_ms`、`last_failure_seq`、`source_turn`；
- `compaction_guard_observed`、`compaction_guard_cleared`、`compaction_guard_reset`；
- 模式切换沿用 `tuning_setting`（`key: "compactionGuard"`）。

## 兼容与限制

- 纯运行时模块与监听器，不需要新宿主补丁，不修改 `cordis.patch.yml`、默认提示词和安装、更新、回滚流程。
- 旧宿主没有 `compaction/summary-error` 或 `compaction/*` 事件时监听器不会触发；没有 `session.snapshotEvents` 时结构计数安全降级为 0。
- 被熔断的 step 仍可能由宿主写入原生 `compaction/start`/失败 `compaction/end` 记录与警告；彻底抑制这些原生事件需要宿主提供 per-session breaker 或侵入式补丁，不属于 P0。
- 安全 HANDOFF 的 `formalHits = 0` 只证明导出器没有复制会话/转录/错误内容，不代表新会话一定不会被 Provider 过滤，也不对用户自行填写的 `task_capsule` 内容作匿名性保证。
- 未包含 P1（请求级安全 sanitizer / 原生安全摘要接口）；不自动切换摘要模型或 Provider。
