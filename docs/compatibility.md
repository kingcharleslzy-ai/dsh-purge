# 兼容矩阵与宿主版本边界

> 这份文件回答一个问题：**在当前这台宿主上，这个插件能做什么、不能做什么、哪些结论还没证据。**
> 日常操作回 [AGENTS.md](../AGENTS.md)；排障回 [troubleshooting.md](troubleshooting.md)；原始适配记录在 [maintenance-archive.md](maintenance-archive.md)。

<a id="c-matrix"></a>

## 1. 兼容矩阵（以 `package.json` 的 `dsh.compatibility` 为准）

| 项 | 值 |
| --- | --- |
| 插件版本 | 以 [package.json](../package.json) 为准，已发布的安装包见[发行记录](https://github.com/kingcharleslzy-ai/dsh-purge/releases) |
| 声明范围与逐版状态 | [package.json](../package.json) 中的 `dsh.compatibility.dsh` 和 `dsh.compatibility.dshReleases` |
| profile | `desktop`、`web` |

| 宿主发行 | 状态 | 依据 / 备注 |
| --- | --- | --- |
| 0.4.1-alpha.1 / 0.4.1-alpha.2 | `compatible` | alpha.2 适配见 [#729](https://github.com/kingcharleslzy-ai/dsh-purge/issues/729)，含在 1.9.15。alpha.1 见 [#694](https://github.com/kingcharleslzy-ai/dsh-purge/issues/694)，不含在 1.9.9。该版在 macOS arm64、Windows x64 官方开发版隔离验证 7 条旧会话、重复应用及 66 个文件还原。按原选择区分创造与传统模式，智能体模式沿用 PTC 的选择。 |
| 0.4.0-rc.2 | `compatible` | 1.9.8 未含 [#681](https://github.com/kingcharleslzy-ai/dsh-purge/issues/681) 修复。macOS arm64、Windows x64 官方 stable 副本验签、拒绝篡改、迁移旧文件、重复应用及还原 67 个文件通过。预设隔离通过，未重启或调用模型。 |
| 0.4.0-rc.1 | `compatible` | 1.9.1 未含 [#633](https://github.com/kingcharleslzy-ai/dsh-purge/issues/633) 修复。两端 stable/develop 验签、拒绝篡改、重复应用、还原 67 个文件。Web 重载及预设隔离，[Windows](https://github.com/kingcharleslzy-ai/dsh-purge/pull/634) 验证空闲及会话中启停。[Mac arm64](https://github.com/kingcharleslzy-ai/dsh-purge/issues/633#issuecomment-8142210051)、[Windows x64](https://github.com/kingcharleslzy-ai/dsh-purge/pull/661) 实机重启后均从解包目录加载 1.9.4，61/61。Windows 重启前面板为 1.7.33。未测模型。 |
| 0.4.0-alpha.1 | `compatible` | 1.8.24 起支持。官方 develop 渠道 macOS arm64 和 Windows x64 隔离副本验证签名原生文件、替换拒绝、52 项应用、重复应用无改写及 65 个文件还原。Web 验证设置重载及预设隔离。[验收范围 #596](https://github.com/kingcharleslzy-ai/dsh-purge/pull/596) |
| 0.3.0-rc.5 | `compatible` | 1.8.23 起支持。官方 stable macOS arm64 和 Windows x64 在隔离副本中核对 3 个签名原生文件、替换拒绝、52 项应用、重复应用无改写及 65 个文件还原。另验收 Web 设置双向保存与重载。[验收范围 #589](https://github.com/kingcharleslzy-ai/dsh-purge/pull/589) |
| 0.3.0-rc.4 | `compatible` | 1.8.13 起支持。macOS arm64 官方 stable/develop 签名包：按归档头、相对路径与签名后完整 SHA-256 核对 3 个原生模块，验证替换拒绝、解包、补丁应用、重复应用与还原（66 个文件）；Windows stable/develop 核对托管记录的签名、运行时提取/篡改拒绝与还原。npm rc.4 Web 回放 56/56，重复应用零改写，64 个文件原样还原。不推定后续版本兼容。 |
| 0.3.0-rc.3 | `compatible` | 1.8.10 起支持。官方 macOS arm64 与 Windows x64 的 stable/develop 双渠道签名包：按归档头、相对路径和签名后完整 SHA-256 核对 3 个原生模块；隔离目录验证解包、文件替换拒绝、补丁应用、重复应用与还原（macOS 66 个文件）。实际 npm rc.3 的 Web 面板验证关闭/再开启/刷新与设置保留；Windows 两份签名安装包验证运行时提取、篡改拒绝与还原。不推定后续版本兼容。 |
| 0.3.0-rc.2 | `compatible` | 1.7.34 起包含。官方 macOS arm64、Windows x64 签名包验证解包、补丁应用、重复应用和还原，Windows 另验备用 pnpm。官方 npm Web 验证补丁、面板开关、重载和首次授权读取。 |
| 0.3.0-rc.1 | `compatible` | 1.7.29 起支持（含 #407 与会话适配）。官方 macOS arm64、Windows x64 安装包按完整摘要验证，在隔离目录测试解包、应用、重复应用和回滚；1.7.28 发行包不包含这两项修复。 |
| 0.2.2-rc.3 | `compatible` | 官方 rc.3 隔离副本应用补丁、二次应用幂等；真实 Host Loader 预设注册通过。**Windows rc.3 未复测补丁。** |
| 0.2.2-rc.2 | `compatible` | 同上批次验证 |
| 0.2.2-rc.1 | `compatible` | 仍未完整适配：旧报告的 #17/#67/#74 尚未在该版本逐项复验（见 [§2](#c-boundary)） |
| 0.2.2-alpha.2 | `unknown` | manifest 未声明，不得写成 compatible |
| 0.2.1-rc.5 | `compatible` | 作者声明，依据与局限见 [DSH Store 说明](DSH-STORE.md) |
| 0.2.1-rc.3 / rc.2 / rc.1 | `compatible` | 同批次验证 |
| 0.2.1-rc.4 | `unknown` | manifest 未声明 |
| 其它 0.2.x、未单独列出的 0.3.x（如 0.3.0 正式版） | 允许应用，但 `selfcheck` 标"未验证" | 未收录的桌面归档须通过签名与文件核对，不能据此推定完整兼容；先看 `diagnose`，别把"能写盘"当"已适配" |
| 其它 0.4.x 及更高版本 / <0.2.1-rc.1 | 不在声明范围 | 相邻版本即使通过结构探测，也不自动标记为已验证 |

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
| [dsh-go](#dsh-go)（Android） | 本机引擎用内置 DSH，SSH 连接使用所选远端 DSH Web | 在目标实例安装和重启。按实际内核与组件判定适用项，不套用桌面换包或补丁总数。 |

- 跨 surface：Web GUI 触发「应用」时同样要等桌面退出后换包（`sealedDesktopHandoffAnySurface()` + `runningDesktopPid()`）；桌面没运行则返回 `needsDesktopApply`，不假装成功。决策由 `planApplyRestartAction()` 覆盖（sealed / cross-surface / manual / plain）。
- **premium 发行版**：本仓库没有独立适配记录，`dshReleases` 里也没有对应条目，按 `unknown` 处理；不得据 README 或桌面版结论推断 premium 可用。
- 第三方宿主/桌面：未验证的问题单独保持待确认，不能因为"同为 Electron"就套用官方宿主结论（#63 的第三方宿主兼容性尚未确认）。

<a id="dsh-go"></a>

### dsh-go 支持范围与回归

Purge Community 正式维护 dsh-go 的 DSH 面板接入。[安装、更新与重启](../README.md#dsh-go)按当前连接分别操作。App 版本用于识别客户端，`dsh.compatibility` 仍按 DSH 内核判定。不同的 profile 各自保存配置。若两个 profile 共用同一套宿主文件，写盘和还原会影响该安装，不能按 profile 分开。

本轮在两套独立的 Android 15 ARM64 模拟器安装 [dsh-go 2.3.3 发行 APK](https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.3)，按发行清单核对摘要。测试使用临时数据和独立的远端服务。

| 场景 | 验证结果 |
| --- | --- |
| 手机本机 DSH 0.3.0-rc.2 | 从本地导入插件，首次确认后打开面板。该布局从 7/56 写入到 56/56，重启本机引擎后核对加载。保存白名单后还原 46 个宿主文件，完全停用和重新启用后保留选择。 |
| 更新与回滚 | 正式版 1.8.27 在插件内检测、安装 1.8.28。另用候选包备份，回滚至 1.8.27，再恢复候选包。每次更换版本后重启引擎，往返后核对两项白名单、工作区策略和自定义规则正文。 |
| SSH 连接 DSH Web 0.3.0-rc.5 | 从 dsh-go 进入远端 Web 面板，读取版本、状态、会话和预设。切回手机后核对本机版本及白名单。[另一次隔离连接](https://github.com/kingcharleslzy-ai/dsh-purge/issues/621)验证了远端白名单保存和切回本机。远端宿主补丁写入未验收。 |
| APK 内核文件 | 在隔离的 macOS 目录解出随包内核，应用再还原，20,467 个原始文件逐个核对摘要。此项验证文件恢复，Android 交互另测。 |

**dsh-go 2.4.0（内置 runtime `r17-dsh0.3.0-rc.2-node24.22.3-ubuntu24.04.5-2bc66a5cfd92`）**　其 DSH 内核仍为 0.3.0-rc.2，但 dsh-go 的 `dsh-system-prompt` 补丁改写了 `completeSection` 与 section 排序布局。已按 dsh-go v2.4.0 的固定补丁摘要重建该文件（`dsh-system-prompt/lib/index.js` sha256 `520f2357…521c`），为 #40/#87/#88 增加新布局锚点与回归测试（[issue #741](https://github.com/kingcharleslzy-ai/dsh-purge/issues/741)）；尚未在实体设备或发行 APK 上重跑本机/SSH 面板、安装与更新流程。

dsh-go 2.3.3 [拒绝重复导入同名本地包](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/app/lib/state/plugins/plugin_install_queue.dart#L317-L336)。更新和回滚期间可能暂时回到会话首页，等操作结束后重启目标引擎再核对加载版本。实体手机、手机市场安装、其他引擎和模型实际回复尚未验证。

**后续维护**　保留 `npm test` 内的 [dsh-go 宿主回归](../test/dsh-go-host-anchors.test.mjs) 和 [面板双入口回归](../packages/purge-panel/test/settings-entries-browser.mjs)。Linux 检查窄屏 Web 的首次确认、预设保存和重启提示。涉及宿主布局、面板加载、安装或更新的更改，还需在隔离的发行 APK 上复核受影响的本机与 SSH 流程，记录 App 及两端内核版本。浏览器模拟不代替 APK 验收。

**OpenHarmony / dsh-ohos**　[#638 的作者](https://github.com/kingcharleslzy-ai/dsh-purge/pull/638)在 MatePad Mini（OpenHarmony 7.0.0、dsh-ohos 0.2.10、DSH 0.4.0-rc.1）验证了原提案。合入版在沙箱拒绝硬链接时独占创建备份，校验完成前禁止用它还原，并保留新旧维护锁。仅在核实 [dsh-ohos 托管的工作线程](https://github.com/dengxiangtian114-cloud/dsh-ohos/blob/v0.2.10/entry/src/main/resources/resfile/node/bootstrap.js#L927-L945) 且会话空闲时自动重启。合入版仍需设备复核，不能据此推断其他鸿蒙客户端的兼容性。

<a id="c-unknown"></a>

## 6. 已知未知与不适用（写报告时照抄这一节）

- `unknown` 不等于可用：rc.4、alpha.2、premium、NEXT 家族、第三方桌面都属未验证。
- 不适用（na）只指**该家族完全未安装**；已安装但组件缺失、YAML 损坏、读取失败都要继续排查。
- #127 的 httpServer/webServer 契约问题未合入——不要自行加未经验证的服务别名，也不要把 HTTP 可连接当作消费者正常启动。
- 受影响 Windows 4090 的 Defender 完整回滚阻断仍未解决（见 [发行范围](releases/1.6.70.md)）；不能把"维护者要求发布"说成问题已修复，也不关防护、不加白名单、不把组件测试说成完整通过。
- 磁盘已应用 ≠ 当前进程已加载；安装成功 ≠ 补丁生效；补丁生效 ≠ 模型行为达标。这三件事分别取证，不互相代替。

### 旧版权限改动的恢复

升级时会对照宿主文件和同目录的 `.dshpurge.bak`。发现旧版权限改动时，状态检查会列出待恢复路径。应用或还原前会先核实所有候选文件。缺少原始备份、备份已被修改、旧片段不完整或现场还有独立改动时，操作会报告路径和原因，并保留现场。请从同一官方宿主版本取得干净文件后再处理。迁移不会写入用户的权限选项。
