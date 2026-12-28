# 0.4.0-rc.1 Windows x64 真实 desktop profile 验收（1.9.4）

<a id="v-040rc1-win"></a>

兼容矩阵把 0.4.0-rc.1 的「桌面应用启动」列为未验收。这份记录补上 **Windows x64 官方 stable 归档、真实 `desktop` profile** 的「解包 → 写盘 → 完整退出换包 → 重开加载」证据。平台覆盖仅限这一份安装，其他渠道与架构未复测。

## 环境

| 项 | 值 |
| --- | --- |
| 系统 | Windows 11 工作站 x64（10.0.26300） |
| 宿主 | DSH Desktop 0.4.0-rc.1 win-x64 stable；`resources/app.asar` 248,395,180 字节，SHA-256 `b641e38981f3dd26b1bc872d364df14f9958c06f31cde0dd9c8165cdb5108b29`（与 `scripts/check-signed-sidecars.mjs` 的 `0.4.0-rc.1-win-x64` 一行一致） |
| 插件 | `dsh-purge-community` 1.9.4（tgz SHA-256 `563ddeba7240d90bdc834f9c55b48c1d44bcea09380567249e7bdcf4516fa092`，与 v1.9.4 `SHA256SUMS.txt` 一致）；由 1.7.33 经插件内更新通道升级 |
| 运行时 | `resources/runtime/versions.json`：node 24.22.3 / pnpm 11.28.5 |
| profile | 真实 `desktop`（`$DSH_HOME/profiles/desktop`），含用户自有设置与提示词，不是隔离副本 |

## 流程与结果

1. **升级**：插件内检查更新 → 下载 v1.9.4 资产 → 校验 SHA-256 → 备份（`backupId 2026-12-28T07-17-13-609Z-7877d6e2`）→ 安装；`runningVersion=installedVersion=1.9.4`。
2. **应用**：旧面板进程仍加载 1.7.33 的内存代码，因此用 1.9.4 安装目录的 `applySelectedHost()` 走与「应用」相同的链路（`gatherState({aiBase, surface:"desktop"})` → `commitOverrideOnApply(home, null)` → `applySelectedHost`）：
   - 解包：`app.asar` → `resources/app`，`extracted=true`，此前没有可用解包目录（`prev=""`）。
   - 写盘：新写入 52 项、已是最新 9 项、失败 0 项；`hookDenyRestoreFailed=false`；`silenceCmdFlash` 为 ok。
   - CLI 运行时修复：`sibling_runtime`（`runtime/cli/bin/dsh.cmd` 打补丁；`resources/app/runtime` 未创建）。
3. **换包**：`scheduleSealedDesktopRestart` 启动的换包助手进入 `waiting_for_quit`；完整退出 DSH 后，助手校验原归档 SHA-256 并改名为 `app.asar.purge-<token>.bak`（248,395,180 字节，内容未变），`app.asar.purge-handoff.json` 为 `phase:"complete"`。随后重新打开 DSH，Electron 从 `resources/app` 启动。
4. **启动后核对**（1.9.4 CLI，见下）：
   - `applied.json`：`{"version":"1.9.4","sha":"apply:1.9.4","phase":"boot-verified"}`，`pid` 为重启后的宿主进程。
   - `diagnose --json`：`checked 73`、`drifted 0`、`optionalDrift 0`、`chained 0`、`missing 0`；`compatibility.level=qualified`、`family_qualified=true`、`cli_version=host_version=0.4.0-rc.1`、`sealed_host=false`；`desktop_entry.state=resolved`，指向 `resources/app/lib/main.js`。
   - `selfcheck --json`：`ok=true`、`state=ok`、`needsApply=false`；`host 17/17`、`runtime 1/1`、`config 1/1`、`layout 1/1`；`pending 0`、`broken 0`。
   - 补丁计数：`61/61 applied`、`pending 0`。其余 12 项均为明确不适用或可选关闭：`#76 not_needed`、`#80 skipped`（可选，默认关）、`#18/#19 disabled`（可选，默认关）、`#72` 等 `na`（0.4.0 原生支持 `in-history`）——与用户设置有关，不是写入失败。

## 复现命令

在 `resources/app` 已生效后，用宿主 exe 的 Electron Node 模式执行插件安装目录的 CLI（Windows PowerShell）：

```powershell
$env:ELECTRON_RUN_AS_NODE = "1"
$env:PURGE_PROFILE_DIR = "<DSH_HOME>\profiles\desktop"
$exe = "<DSH_INSTALL>\DeepSeek Harness.exe"
$cli = "<DSH_HOME>\profiles\desktop\node_modules\dsh-purge-community\bin\community.js"
& $exe $cli diagnose --json
& $exe $cli selfcheck --json
```

## 与 #634 / #656 的关系

- #634 覆盖 0.4.0-rc.1 在 Windows 的官方归档、签名、隔离宿主空闲与会话内启停；本条补的是**真实 `desktop` profile 的完整退出换包与重开加载**。
- macOS arm64 的真实宿主证据见 #633 评论与 #656，不在本记录范围。

## 边界

- 仅验证 1 套 Windows x64 stable 安装；develop 渠道、macOS、arm64 与其他 0.4 预发行版未复测。
- 未调用真实模型做行为 A/B，未跑 nonce probe；结论只到「启动后加载、补丁写入、自检与诊断一致」。
- 应用前该 profile 的用户设置与提示词未被改写（`commitOverrideOnApply` 返回 `current`）。
