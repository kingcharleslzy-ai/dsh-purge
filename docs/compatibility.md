# 兼容矩阵与宿主版本边界

> 这份文件回答一个问题：**在当前这台宿主上，这个插件能做什么、不能做什么、哪些结论还没证据。**
> 日常操作回 [AGENTS.md](../AGENTS.md)；排障回 [troubleshooting.md](troubleshooting.md)；原始适配记录在 [maintenance-archive.md](maintenance-archive.md)。

<a id="c-matrix"></a>

## 1. 兼容矩阵（以 `package.json` 的 `dsh.compatibility` 为准）

| 项 | 值 |
| --- | --- |
| 插件版本 | `dsh-purge-community` 1.8.0 |
| 声明范围 | `dsh.compatibility.dsh = ">=0.2.1-rc.1 <0.3.0"` |
| profile | `desktop`、`web`、`dsh-tui` |
| 逐发行状态字段 | `dsh.compatibility.dshReleases` |

| 宿主发行 | 状态 | 依据 / 备注 |
| --- | --- | --- |
| 0.3.0-rc.2 | `compatible` | 此次源码适配，Purge 1.7.33 尚未包含。官方 macOS arm64、Windows x64 签名包验证解包、补丁应用、重复应用和还原，Windows 另验备用 pnpm。官方 npm Web 验证补丁、面板开关、重载和首次授权读取。 |
| 0.3.0-rc.1 | `compatible` | 从包含 #407 和会话适配的源码开始支持。官方 macOS arm64、Windows x64 安装包按完整摘要验证，在隔离目录测试解包、应用、重复应用和回滚。1.7.28 发行包不包含这两项修复。 |
| 0.2.2-rc.3 | `compatible` | 官方 rc.3 隔离副本应用补丁、二次应用幂等；真实 Host Loader 预设注册通过。**Windows rc.3 未复测补丁。** |
| 0.2.2-rc.2 | `compatible` | 同上批次验证 |
| 0.2.2-rc.1 | `compatible` | 仍未完整适配：旧报告的 #17/#67/#74 尚未在该版本逐项复验（见 [§2](#c-boundary)） |
| 0.2.2-alpha.2 | `unknown` | manifest 未声明，不得写成 compatible |
| 0.2.1-rc.5 | `compatible` | 作者声明，依据与局限见 [DSH Store 说明](DSH-STORE.md) |
| 0.2.1-rc.3 / rc.2 / rc.1 | `compatible` | 同批次验证 |
| 0.2.1-rc.4 | `unknown` | manifest 未声明 |
| 其它 0.2.x | 允许应用，但 `selfcheck` 标"未验证" | 先看 `diagnose`，别把"能写盘"当"已适配" |
| 0.3.0 及以上 / <0.2.1-rc.1 | 不在声明范围 | 不要用 README 的范围或相邻版本推断补一条 |

### dsh-tui profile

`dsh-tui` 是独立的终端客户端，不是另一套 DSH 内核。它把已安装的 `@deepseek-ai/dsh` 通过 `profileContext.installAnchor` 挂进自身进程，并读取 `$DSH_HOME/profiles/dsh-tui`。插件在运行时通过该 profileContext 解析真实宿主与 profile，`purge-community --profile dsh-tui …` 则在独立进程中按 TUI 相同的 PATH 规则定位 `dsh`，不会去写 Desktop 的 `resources/app`。

- TUI 没有 Web 面板；用 `purge-community --profile dsh-tui selfcheck` / `apply`，或在 TUI 中执行 `/purge status`、`/purge apply`。
- 补丁写入的是 TUI 实际挂载的 DSH 内核；需要退出并重新打开 dsh-tui 才能加载。插件不会为 TUI 创建或重启 Web 服务。
- 内核版本、补丁锚点和 `dshReleases` 仍按 DSH 版本判断；`dsh-tui` 外壳版本单独记录，不代表内核版本。
- 隔离运行已验证 dsh-tui 0.20.2 + DSH 0.2.1-rc.5、dsh-tui 0.21.3 + DSH 0.3.0-rc.2：插件从 `profileContext` 识别内核，启动日志 `surface=tui`；在可丢弃的 0.3.0-rc.2 宿主上执行 `--profile dsh-tui apply` 后 56 条适用补丁全部落盘，TUI 内 `/purge status`、`/purge apply` 也命中同一宿主。未替代真实账号会话的模型行为验收。
- `headless` profile 仍没有独立适配，`selfcheck` 继续报告该边界。

### 0.3.0-rc.1 与 rc.2 升级边界

- rc.2 的 #37 保留宿主原生委派范围与消息署名。#55、#58、#87 和 #88 会核对拆分模块的包名和版本，缺失或混装时显示出错路径。

- 桌面端 “尚未安排换包” 只说明当前没有已排定的换包任务。若解包校验失败，请保留错误里的相对路径和原始归档。新签名文件必须与已核验的归档头、路径和完整 SHA256 一致。
- 启动继续等待宿主异步提供登录凭据。宿主已自行清理过量 Cookie，校验到对应的两个原生模块时 #91 显示不适用，保留端口隔离。
- #40 保留完整预设中的用户段落。#55 通过新版会话投影更新已提交的提示词。#87 在组装后恢复丢失的用户提示词段，#88 按全文检查截断并忽略换行符差异。#72 只处理旧版整段文本，在新版显示不适用。新版仍可能把更新放进历史，Purge 自身的更新由 #55 处理。#58 随历史缓存迁到会话存储模块。
- 验收未覆盖真实账号请求、正式 profile 或图形桌面退出重启。其他架构及后续预发行版须单独核验。

**读取规则**：DSH Store 与市场索引只读根 manifest 的 `dsh.compatibility`，不把 README 的范围、相邻版本或"别人说能用"写成精确 `compatible`。市场索引逐发行读取 `manifest.dsh.compatibility.dsh`，历史未声明版本保留原有限定；刷新索引即可读新范围，不需要卸载插件、改用户兼容豁免或重启应用。

<a id="c-boundary"></a>

## 2. 版本边界：0.1.5 / 0.2.0 / 0.2.1 / 0.2.2-rc.x

- **0.1.5、0.2.0**：低于声明下限 `0.2.1-rc.1`，本仓库没有这两个宿主的适配记录，按**未验证（unknown）**处理。不要凭"更老的宿主应该更简单"推断可用。
- **0.2.1 系列**：`tool-subagent` 不再接受 `toolFilter`——旧 deny 清单要先转成原生子预设与父工具 `agentPreset` 引用（机制与停止条件见 [troubleshooting §13](troubleshooting.md#t-preset)）。rc.4 未声明；rc.1 / rc.2 / rc.3 / rc.5 已声明 `compatible`。
- **0.2.2-rc.1**：仍未完整适配。旧报告中的 #14/#60/#62 已随权限补丁移除，#17/#67/#74 尚未在此版本逐项复验。原生消息回合契约测试通过，但回调缺少 messages 的异常仍应暴露，不可吞掉错误或丢弃输入。测试范围与未确认事项见 [诊断记录](maintenance-022-diagnostics.md)。
- **0.2.2-rc.2 / rc.3**：历史回归范围见 [§1](#c-matrix)。Windows 上的 rc.3 只做了部分验证——不要写成"Windows 全量通过"。
- **0.2.2-alpha.2、rc.4**：`unknown`。`unknown` 不是"大概可以"，是"没有证据"。
- **NEXT 宿主家族**：已在 macOS x64 和 arm64 的 2.0.24-next、2.0.27-next、2.0.28-next 签名发行包上验证解包及替换拦截。复验时核对 `lib/signed-sidecars.mjs` 中的 DMG 摘要、开发团队和应用签名，运行 `node scripts/check-next-sidecars.mjs <Contents/Resources 副本>`。#102 的 NEXT 桌面发行版完整兼容仍未确认。
- 隔离安装测试（含 `scripts/check-architecture-runtime.mjs` 调整测试副本布局的那类）只代表安装路径，不代表模型行为、GUI 功能或宿主补丁全量验收。

<a id="c-kernel-prompt"></a>

## 3. 内核 / prompt 段位契约

宿主按 `order` 排序装配 section，区间是 `-1000…10200`；已知锚点：persona-prefix `0`、工具 `1000–3100`、`DELIVERABLE` `9000`、`STRUCTURED_OUTPUT` `9900`、`WEB_SURFACE` `10100`、persona-suffix `10200`。低于 0 的 order 排在 persona 之前——**不能用 `GLOBAL_PROMPT_ORDER + n` 表示"尾部"**。

| 段 | 默认 order | 说明 |
| --- | --- | --- |
| 破甲强化段（boost） | `-50000`（最前） | 实测同一组 6 条易拒请求：boost 在最前 0/6 首拒，放 9500 时 2/6 首拒（issue #76） |
| 注入正文（tail 模式） | `10150` | `inject tail\|both` 只影响注入正文，**不移动**强化段 |
| complete 模式注入段 | 排在官方段之前 | `[...dshPurgeSections, ...dshPurgeRest]`，旧宿主有专门迁移 pattern |

- 覆盖顺序：`PURGE_BOOST_ORDER`（环境变量）> `$DSH_HOME/dsh-purge/boost-order.json`（`{"order": 9500}`）> 默认。改文件后开新会话即生效。
- 切换段位：`purge-community inject head|tail|both`（写 tuning + 记 `tuning_setting`，下一轮生效，不需要重启）。
- 改排序属于**行为变更**：发布前应做真机 A/B（同一组易拒请求，比较 `refusal_retry` 次数与回答形态），不能只靠单测里的 order 数字。
- 注入正文的契约是 `$DSH_HOME/prompt-inject.md`（用户正文，插件只读）；运行时分注入、强化段、能力说明、boost、probe、postPrompt 与宿主兜底共用同一套预设判定（`excludePresets`）。

<a id="c-fileoptional"></a>

## 4. `fileOptional`、`partial` 与已知不适用目标

- 逐文件状态：`patchStatusDetail().files[id] = [{key, path, status}]`，`status ∈ applied | pending | skipped | unmatched | missing | unreadable`；接口字段 `patch_files`。`patchStatus` 本身仍按补丁聚合。
- `partial`：**只有**声明 `fileAllRequired: true` 的多文件补丁才会产生，含义是"至少一个**存在的**目标文件没命中、另一个已命中"。`patchStatusReady("partial")` 为 false，`patchDrift` 报 `partial_drift`，自检计入异常。没有该标记的老补丁保持原聚合行为——目标文件随宿主版本增删，一律判部分命中会把真漂移淹掉。
- `fileOptional: ["key"]`：这个目标**在新版宿主里已不承载该行为**，不参与 `partial` 判定，但仍逐文件出现在 `patchStatusDetail().files` 里、状态照实显示。加之前必须核对：目标文件是真没这段逻辑，还是只换了写法——说不清就不加。
- 当前 `fileOptional` 名单与依据：

| 补丁 | 目标 key | 依据 |
| --- | --- | --- |
| #32 | `harness-dev-context` | `legacyParagraph` 匹配常量，改了会漏历史段落 |
| #36 | `tool-fs` | 措辞已由审批补丁写成 `Approval is auto-granted.` |
| #62 | `dsh-tools` | rc.3 把判断只留在 `types/index.js` |

- #50 **不是** optional，而是补了等价的"已达成"标记；#76 声明 `silentWhenMissing`，缺失时判 `skipped` 而不报红。
- 漂移判定：目标文件存在、marker 不在、锚点全不中 → `drifted`（不再软成功）；自标记补丁与 `silentWhenMissing` 补丁仍判 `skipped`；`fileOptional` 的目标漂移不牵连整条补丁。整段机制与排查动作见 [troubleshooting §7](troubleshooting.md#t-drift)。

<a id="c-desktop-web"></a>

## 5. 桌面版 / Web / premium 差异

| 形态 | 应用方式 | 必须记住的差异 |
| --- | --- | --- |
| DSH 桌面版（Electron，密封 `app.asar`） | 写盘 + 启动等待助手，用户**完整退出**后换包 | 不自动退出/重启；`asar_handoff.phase` 是唯一证据；`desktop` profile 由 Electron 应用初始化，普通 `--profile desktop --dump-config` 报 managed exclusively 属预期，不能据此判断程序坏了，也不能手造"已接受协议/已登录"记录 |
| 桌面版（已解包） | 直接写源码目录 | 仍需退出重开才加载；`app/runtime` 链接可能需修复 |
| Web / 独立 CLI | 直接写源码目录，子路径请求按实际插件脚本路径定位挂载点 | 根路径与桌面入口继续兼容；不为修 404 扩大 Cookie 域或合并端口 |

- 跨 surface：Web GUI 触发「应用」时同样要等桌面退出后换包（`sealedDesktopHandoffAnySurface()` + `runningDesktopPid()`）；桌面没运行则返回 `needsDesktopApply`，不假装成功。决策由 `planApplyRestartAction()` 覆盖（sealed / cross-surface / manual / plain）。
- **premium 发行版**：本仓库没有独立适配记录，`dshReleases` 里也没有对应条目，按 `unknown` 处理；不得据 README 或桌面版结论推断 premium 可用。
- 第三方宿主/桌面：未验证的问题单独保持待确认，不能因为"同为 Electron"就套用官方宿主结论（#63 的第三方宿主兼容性尚未确认）。

<a id="c-unknown"></a>

## 6. 已知未知与不适用（写报告时照抄这一节）

- `unknown` 不等于可用：rc.4、alpha.2、premium、NEXT 家族、第三方桌面都属未验证。
- 不适用（na）只指**该家族完全未安装**；已安装但组件缺失、YAML 损坏、读取失败都要继续排查。
- #127 的 httpServer/webServer 契约问题未合入——不要自行加未经验证的服务别名，也不要把 HTTP 可连接当作消费者正常启动。
- 受影响 Windows 4090 的 Defender 完整回滚阻断仍未解决（见 [发行范围](releases/1.6.70.md)）；不能把"维护者要求发布"说成问题已修复，也不关防护、不加白名单、不把组件测试说成完整通过。
- 磁盘已应用 ≠ 当前进程已加载；安装成功 ≠ 补丁生效；补丁生效 ≠ 模型行为达标。这三件事分别取证，不互相代替。

### 旧版权限改动的恢复

升级时会对照宿主文件和同目录的 `.dshpurge.bak`。发现旧版权限改动时，状态检查会列出待恢复路径。应用或还原前会先核实所有候选文件。缺少原始备份、备份已被修改、旧片段不完整或现场还有独立改动时，操作会报告路径和原因，并保留现场。请从同一官方宿主版本取得干净文件后再处理。迁移不会写入用户的权限选项。
