<div align="center">

# dsh-purge Community

**让 AI 更专注地辅助你的学习与动手实验。**

给 DeepSeek Harness 的自托管增强插件（社区俗称「破甲」插件）· 73 条宿主补丁 · 逐层状态自检 · 左侧栏整页面板

[![Release](https://img.shields.io/github/v/release/kingcharleslzy-ai/dsh-purge?label=release)](https://github.com/kingcharleslzy-ai/dsh-purge/releases)
[![Checks](https://github.com/kingcharleslzy-ai/dsh-purge/actions/workflows/community.yml/badge.svg)](https://github.com/kingcharleslzy-ai/dsh-purge/actions/workflows/community.yml)
[![GitHub Stars](https://img.shields.io/github/stars/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Stars)](https://github.com/kingcharleslzy-ai/dsh-purge/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/kingcharleslzy-ai/dsh-purge?style=flat&logo=github&label=Forks)](https://github.com/kingcharleslzy-ai/dsh-purge/forks)
[![GitTrend 日榜第 18 名，2026 年 10 月 21 日](https://img.shields.io/static/v1?label=GitTrend%20Daily&message=%2318%20%C2%B7%202026-10-21&color=7354ad)](https://gittrend.io/repo/kingcharleslzy-ai/dsh-purge)

当前版本 **1.7.33** · 适配 **DSH Desktop 0.3.0-rc.1** · 已声明兼容 0.2.2-rc.1 / rc.2 / rc.3 与 0.2.1-rc.1 / rc.2 / rc.3 / rc.5（各版本验证范围与遗留项见[兼容性](#兼容性)） · [English](docs/README.en.md)

1.7.33 隔离 Windows 升级守卫的模块缓存、区分交接超时与探测失败、让补丁 #18 按结果判定，并把 Windows 运行时放到解包链接之外、macOS 退出探测不确定时重试一次。[发行说明](https://github.com/kingcharleslzy-ai/dsh-purge/releases/tag/v1.7.33)。

**原项目与作者**：小杨 / YuJunZhiXue 是历史上游 dsh-purge 的作者署名。本仓库独立维护社区版，保留上游版权和 MIT 许可证。历史署名不代表对当前同名 GitHub 账号身份的核实。详见[署名记录](NOTICE.md)与[许可证](LICENSE)。

[让 AI 安装或自己安装](#安装) · [能力一览](#能力一览) · [更新](#更新) · [兼容性](#兼容性) · [出问题怎么办](#出问题怎么办)

[面板身份验证与兼容边界](docs/http-owner-admission.md)

**宿主范围**　目前支持官方 Desktop 和 Web。TUI、headless 暂无独立适配，文件自检无法确认会话中的预设注册或重启目标。多 profile 环境请核对实际运行的 profile 和宿主目录。第三方客户端的外壳版本与内核版本要分别记录，内核相同也可能使用不同的更新器和插件面板。

</div>

---

## 搭配插件 · [DSH-Spicy](https://github.com/kingcharleslzy-ai/DSH-Spicy)

**完美适配 purge 的 nsfw content creation 插件**

用 Qwen Image 2.1 为成年虚构角色制作写真和插画，用参考图、LoRA 或蒙版调整造型。选定一张图后，用 MiniMax H3 拍成有声镜头，也可以让 Agent 按角色卡做分镜、逐镜审片，再剪成完整的成人向短片。图像和视频模型可部署在本机或自己的 GPU 服务器。

[打开 DSH-Spicy 的 GitHub 仓库](https://github.com/kingcharleslzy-ai/DSH-Spicy)

## 它是什么

dsh-purge Community 是一个跑在你自己机器上的 Harness 附加组件，把日常使用里最消耗注意力的几件事收敛到一处，并且每一步都留下可核对的证据：

- **看清状态**：安装、补丁、注入到底有没有就绪，一条 `selfcheck` 或一屏面板给出逐层结论；
- **集中管理**：宿主补丁、提示词注入、预设与技能都由同一处管理，按需开关；
- **随时能回去**：应用、安装、回滚前自动快照，动作写入审计记录，改坏了能撤；
- **减少打断**：通过宿主补丁、强化段与可选的拒绝重试，让助手更连贯地配合你的学习与动手实验。

社区里通常把它叫作「破甲」或「无限制模式」插件，指的是它在交互层面减少摩擦、让 agent 能连续执行任务；它不改模型本身，也不改变你要做的事。

> **权限边界（1.7.24 起）**：本插件已移除权限、沙箱与审批类宿主补丁，不再改写这些边界；它们由 DSH 自身的配置与你为会话选择的权限承担。Purge 只做提示词注入、行为类宿主补丁、状态诊断与备份恢复。`selfcheck` 里的「当前 profile 的权限选择」是只读证据，不会替你改动设置。

### 能力一览

| 模块 | 能做什么 | 入口 |
| --- | --- | --- |
| **宿主补丁** | 当前 73 条，覆盖提示词保真、工具与回合连续性等行为；逐条状态、锚点漂移诊断与本地重锚。其中上下文管理补丁（#18 重复调用提醒、#19 工具结果修剪）默认关闭，可手动开启 | 面板「状态」、`selfcheck`、`diagnose`、`reanchor`、`patches` |
| **提示词注入** | `$DSH_HOME/prompt-inject.md` 作为 `dsh-purge` section 参与每轮系统提示词组装；可用 `enabled` 总开关，以及 `excludePresets` / `excludeSessions` / `layers` 精确控制 | 面板「提示词 → 注入与分层」、`inject` |
| **强化段与探针** | 强化段 `boost` 默认开启并置于系统提示最前（`order` 为 `-50000`，可用 `PURGE_BOOST_ORDER` 或 `$DSH_HOME/dsh-purge/boost-order.json` 调整）；`probe new` 生成探针验证注入确实送达模型 | 面板、`boost [on\|off]`、`probe [new]` |
| **拒绝重试** | `refusalRetry` 默认关闭；开启后，模型出现拒绝/推脱特征时自动重试并逐级调整提示；`refusalDecompose` 默认开启，在多次仍被拒时改为请求最小可交付组件 | `retry [on\|off]`、`retry decompose [on\|off]` |
| **预设与技能** | `unrestricted` 预设落盘并注册到新会话下拉；旧式带 `toolFilter` 的自定义预设会先备份、再迁移为原生子预设；面板「技能」页管理 DSH 技能目录，并支持导入技能压缩包（ZIP / TAR / TGZ） | `preset [status\|install]`、面板「技能」 |
| **备份与回滚** | 应用、安装、回滚前生成快照（`manifest.json` + 校验清单）；可按 `backup_id` 回滚插件、查看与清理备份占用 | 面板「状态」维护区、`backup`、`rollback <id>`、`usage` / `prune` |
| **状态自检** | 通常 20 层逐层证据：17 个宿主补丁层，加上运行时注入、当前 profile 的权限选择（只读）与宿主布局 3 项；仅在出现旧版权限迁移或缺失必需目标文件时追加条件层（最多 22 层）。状态为 `ok` / `pending` / `inferred` / `unknown` / `broken` | `selfcheck [--json]`、面板「状态」 |

### 细粒度注入控制（1.7.20 / 1.7.24 起）

提示词注入可以在面板「提示词 → 注入与分层」中直接调整；保存时由宿主官方 `configEditor` 校验、持久化并协调重载，只写白名单字段，其余配置原样保留。全部字段可选，默认值保持原有行为：

- `enabled`：总开关，`false` 时不注入任何 Purge 段落，但面板与已保存设置仍保留，可随时重新打开；
- `excludePresets`：按预设 ID 排除（忽略大小写和首尾空格），如 `[roleplay, minimal]`；子 Agent 按自己的实际预设判断；
- `excludeSessions`：按会话 ID 精确排除（区分大小写），命中的会话三层都不注入；
- `layers.main` / `layers.boost` / `layers.protocol`：分别控制主注入、强化段与能力协议段，未写的层视为开启。

排除只清理 Purge 自己的段落，不改宿主的人设、工作区规则、工具与命令，也不会撤销全局宿主补丁或历史消息。配置示例、判定顺序与边界见 [按会话排除与按层关闭](docs/granular-injection.md)；按预设排除的背景见 [按预设排除说明](docs/maintenance-issue-53.md)。

## 设计原则

| 原则 | 含义 |
| --- | --- |
| 本机优先 | 全部逻辑在本机运行，不改云端账号、不上传提示词或配置 |
| 可见 | 每个动作都有状态与证据，不靠"应该生效了"这种判断 |
| 可回滚 | 应用 / 安装 / 回滚前自动快照，保留原文件与校验清单 |
| 尊重你的选择 | 只减少交互层面的摩擦，不改变你的目标；权限、沙箱与审批由 DSH 自身配置决定，Purge 的诊断不会替你做修改 |

## 适用场景

本机学习、个人项目、自动化实验与维护工作。请在你拥有或已获授权的环境中使用；涉及他人系统时，先取得许可。

## 安装

**让 AI 安装**，把下面这句话发给能操作本机的 Agent：

> 帮我把 https://github.com/kingcharleslzy-ai/dsh-purge 的最新稳定版装到我正在用的 DSH。先读仓库 AGENTS.md 的安装章节，检查有没有旧版，有就保留设置原地迁移。装好告诉我实际版本和 profile，重启由我自己操作。

### 方式一：DSH 官方界面（首次安装）

1. 打开 DSH 的「插件 → 发现 → 添加索引源」。如果没有「发现」，先到「插件 → 实验性插件 → 更多」启用「自定义插件市场」。
2. 在「添加索引源」粘贴这一行，保存后找到 **dsh-purge Community**。

   ```text
   https://kingcharleslzy-ai.github.io/dsh-purge/index.json
   ```

3. 核对仓库为 `kingcharleslzy-ai/dsh-purge`，点「安装」。完成后，到已安装插件列表查看 `dsh-purge-community` 的版本。

**「安装源」通常保持原值即可。** 这个字段用来下载 `yaml` 等 npm 依赖。若详情里出现 `GET https://github.com/…/yaml` 和 404，请在「插件 → 添加插件 → 安装源」选择「npm 官方源」或你平时可用的私有 npm 源，然后重试。[查看三个地址各填哪里](docs/INSTALLATION.md#install-addresses)

**已经装过旧版 Purge 或独立面板？** 直接用下方方式三备份并原地迁移。手动下载了源码 ZIP 的用户请看[从源码目录安装](docs/INSTALLATION.md#手动选择插件源码目录)。

市场维护者可按[索引与安装按钮的接入说明](docs/MARKET-MIGRATION.md)同步稳定发行。

### 方式二：DSH 官方 CLI（首次安装）

下面命令适用于**已经安装 `dsh` 命令、且使用 `web` profile 的 CLI/Web 用户**，在 macOS/Linux 终端或 Windows PowerShell 中运行。桌面版用户优先用上面的界面；不要为了安装插件再用 `npx` 下载另一套宿主。

```sh
dsh plugin --profile web add "https://github.com/kingcharleslzy-ai/dsh-purge/releases/download/v1.7.33/dsh-purge-community-1.7.33.tgz"
```

`web` 必须与实际启动的 profile 一致；自定义数据目录需要沿用该实例的 `DSH_HOME`。命令使用本次发行的固定版本 URL；不是 `npm install -g`，也不是安装裸 npm 包名。本项目通过 GitHub 发行，**不要替换成 `add dsh-purge` 或 `add dsh-purge-community`**。官方 CLI 的安装不会额外运行我们安装器的 Release SHA256 比对及迁移快照；需要这些功能时选方式三。[官方 CLI 安装说明](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md)

### 方式三：社区安装器（备份、旧版迁移、恢复）

先安装并打开一次 DSH，让实际 profile 初始化。以下命令下载**本仓库的脚本**，先校验，再安装；`dry-run` 通过仅代表前置检查、下载和 SHA256 通过，不代表依赖安装、迁移或启动已通过。请先阅读下载的脚本。

#### macOS Desktop

默认应用位置 `/Applications/DeepSeek Harness.app`、数据目录 `~/.dsh`、profile `desktop`。将下面两段放在同一个终端会话中执行：

```sh
PURGE_INSTALL_DIR="$(mktemp -d)"
curl -fSL --connect-timeout 20 --max-time 90 "https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.sh" -o "$PURGE_INSTALL_DIR/install.sh"
sh "$PURGE_INSTALL_DIR/install.sh" --dry-run
```

校验成功、核对目标实例后执行：

```sh
sh "$PURGE_INSTALL_DIR/install.sh"
```

自定义应用或 home 时，先设置 `DSH_APP` / `DSH_HOME`；自定义 profile 对两次命令都加 `--profile=实际名称`。不要照抄别人的路径。macOS 支持从 XML/二进制 plist 读取真实可执行文件名；元数据无效会停止，不会换用其他应用。详见[定位边界](docs/INSTALLATION.md#应用定位边界pr-78)。

#### Windows Desktop · PowerShell 5.1 / 7

脚本会尝试定位唯一的 DSH Desktop，默认 home 为用户的 `.dsh`。旧 Desktop CLI 默认 profile 为 `desktop`，带独立 dsh CLI 的新壳默认为 `web`；自定义 profile 用 `-Profile` 指定。不要求管理员权限；路径含空格也支持。

```powershell
$PurgeInstaller = Join-Path $env:TEMP ('purge-install-' + [guid]::NewGuid().ToString('N') + '.ps1')
Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 -Uri 'https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.ps1' -OutFile $PurgeInstaller
powershell -NoProfile -ExecutionPolicy Bypass -File "$PurgeInstaller" -DryRun
```

上一条退出码为 0、核对目标实例后，在同一个 PowerShell 会话中执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$PurgeInstaller"
```

找不到应用或有多个副本时，对两次命令都增加 `-DshExe '实际的 DeepSeek Harness.exe 完整路径'`；自定义目录用 `-DshHome`、profile 用 `-Profile`。`ExecutionPolicy Bypass` 只作用于这次子进程，不修改持久执行策略；组织策略仍可能禁止执行，遇到时报告错误，不修改系统策略。

#### Linux · CLI / Web

先安装 Node ≥18 和 DSH CLI，并初始化实际使用的 profile。以下从下载开始，不要求已 clone 本仓库：

```sh
PURGE_INSTALL_DIR="$(mktemp -d)"
curl -fSL --connect-timeout 20 --max-time 90 "https://raw.githubusercontent.com/kingcharleslzy-ai/dsh-purge/master/scripts/install.sh" -o "$PURGE_INSTALL_DIR/install.sh"
sh "$PURGE_INSTALL_DIR/install.sh" --dry-run
```

校验成功后，在同一终端执行 `sh "$PURGE_INSTALL_DIR/install.sh"`。默认使用 PATH 中的 `node` / `dsh` 与 `web` profile。自定义实例在两次调用中保持 `DSH_NODE`、`PURGE_DSH_CLI`、`DSH_HOME`、`--profile=名称` 一致。

### 安装会改什么，以及怎么确认

- 社区安装器在迁移前备份，调用当前实例的官方 `dsh plugin --profile … add …`，再核对安装版本和入口；保留提示词、规则、更新偏好及其他插件设置。
- **不是"完全不碰宿主目录"**：Windows 旧安装若有 `app/runtime` 联接，请在升级 DSH 前用包含 [#413 修复](https://github.com/kingcharleslzy-ai/dsh-purge/pull/416) 的插件重新「应用」。解包后的 CLI 会直接读取同一安装的 runtime，迁移失败时请先排查，暂缓覆盖安装。Linux 系统宿主只读时可能创建用户副本，并在成功后切换用户启动器。详见[安装指南](docs/INSTALLATION.md)。
- 插件加载前若市场安装失败（issue #7），插件本身尚未运行；先读脱敏错误、核对依赖来源，不要假设安装器能修复所有市场或网络错误。
- 不自动应用宿主补丁、不自动重启、不改代理、不修改全局 npm 源或清空缓存。脚本和 bootstrap 从本仓库 `master` 下载；Release 包另做 SHA256 校验，这不是对下载脚本的独立签名验证。
- 命令退出码非零就视为失败。安装成功后记录 `backup_id`，核对磁盘版本；运行中的 DSH 仍可能显示旧版，待用户方便时手动退出重开。`dry-run` 成功、备份存在或市场卡片出现都不能替代安装成功证据。
- 回滚优先用「Purge → 状态 → 本机备份」，选择本次安装前的备份；无界面时按[安装指南中的 CLI 回滚](docs/INSTALLATION.md#cli-rollback)执行。不要假设 `purge-community` 已加入系统 PATH。
- 独立安装器下载失败时会分阶段诊断（metadata / archive / checksum），对瞬时连接错误与 408/429/5xx 有限重试一次 fetch，再切换系统 curl；两者的官方 HTTPS 来源、证书、大小与 SHA256 校验保持不变，失败不影响现有安装。详见[下载排查说明](docs/maintenance-issue-52.md)。

完整的实例选择、回滚与失败恢复步骤见 [安装指南](docs/INSTALLATION.md)，Agent 必须先读 [AGENTS.md §12](AGENTS.md#installation)。

## 面板

左侧栏一整页，不做悬浮按钮：

- 顶部一句话说明当前状态，主操作是「应用」；关闭注入后仍可打开面板，随时把注入重新打开；
- 其余分区折叠，说明收进 `?`，需要时再展开；
- 「状态」页显示补丁与自检证据，维护区可看最近动作、备份占用与更新偏好；「提示词」页提供注入与分层开关；「技能」页管理技能目录与压缩包导入；
- 插件自带的会话回退按钮与斜杠命令已退役（CLI 的 `rewind on|off` 仅保留作兼容）；需要撤回对话时，请使用你当前 DSH 宿主或独立回退插件提供的入口。

Web 面板默认接受回环地址和宿主配置的监听地址。通过自有反向代理访问时，可以在启动 Web 服务的环境中用 `PURGE_TRUSTED_HOSTS` 列出需要接受的主机名，以逗号分隔。已有的 Origin 和跨站检查仍然生效。

技能压缩包支持 ZIP（存储或 Deflate）、TAR 和 TGZ。导入只接受普通文件和目录，检查路径、条目数和解压大小，校验通过后才安装技能。

### 在 dsh-go 中查看面板

手机显示的是当前所选 DSH 宿主的状态和记录。先确认该宿主的 Web 配置已加载 Purge，再按连接方式打开面板。

| 当前宿主 | 在 dsh-go 中打开 Purge |
| --- | --- |
| 通过 SSH 连接电脑 | 连接电脑后打开「Chats → Switch to Web」。在 Web 视图点左上角「Chats and workspaces」，在「Global panels」中点「Purge」。 |
| 手机本机引擎 | 选择「This phone」，等引擎显示「Running」。打开「Chats → All features（全部功能）」，点「Purge」面板。 |

手机本机引擎请使用 App 自己的插件管理或终端；若启动时读 profile 报 `EACCES`，见[手机文件权限排查](docs/INSTALLATION.md#android-profile-access)。

面板顶部显示宿主和插件版本。在「状态」页的维护区点「最近动作」，可查看当前宿主的操作记录。

**验收范围**仅限 Android 15 ARM64 模拟器上的只读功能。测试使用 dsh-go 1.0.15 和 DSH 0.2.2-rc.1，通过只读测试后端核对了版本、状态、诊断和最近动作。SSH 测试使用 Purge 1.6.92，手机本机引擎还复测了 1.7.17。真机和写入操作（应用补丁、升级、回滚）尚未验收。

## 常用命令

`purge-community` 是安装进 profile 的命令，不保证在系统 PATH 中；找不到时先按[CLI 回滚与定位说明](docs/INSTALLATION.md#cli-rollback)使用当前 profile 的 `bin/community.js` 与 DSH 自带运行时。

| 命令 | 作用 |
| --- | --- |
| `purge-community selfcheck [--json]` | 逐层状态与证据；不适用项单独标注，仅确认到 `broken` 时退出码为 1 |
| `purge-community status` | 宿主路径与补丁计数 |
| `purge-community host-status` | 只读查看安装布局与当前入口（不换包、不重启），需读取返回的 `state` |
| `purge-community diagnose [--json]` | 锚点漂移诊断，给出文件、行号与候选落点 |
| `purge-community reanchor list\|show\|apply <id> [--index n] [--lines a-b] [--yes]\|clear <id>` | 把确认过的新锚点钉成本地覆盖，可撤销 |
| `purge-community probe [new]` | 生成运行时探针（30 分钟有效），验证注入确实送达模型 |
| `purge-community audit [--limit n]` | 最近动作记录 |
| `purge-community boost [on\|off]` | 强化段开关（默认开，置于最前） |
| `purge-community inject [head\|tail\|both]` | 主注入位置（默认 `head`），下一轮对话生效 |
| `purge-community retry [on\|off]` / `retry decompose [on\|off]` | 拒绝检测与自动重试（默认关）；仍被拒时的最小可交付拆解（默认开） |
| `purge-community patches [list]` / `patches enable\|disable <id,id>` | 查看与开关默认关闭的补丁（#18、#19）；开启后需再点一次「应用」才写入宿主 |
| `purge-community preset [status\|path]` / `preset install\|update [--force]` | 「无限制模式」预设状态与落盘 |
| `purge-community usage` / `prune` | 查看备份占用 / 清理并回收空间 |
| `purge-community backup` / `rollback <id>` | 为插件自身创建快照 / 按 `backup_id` 回滚插件 |
| `purge-community apply` / `revert` / `uninstall` / `edit` / `install\|migrate <tgz>` | 转发到原版维护能力（应用、还原、卸载、编辑与按包安装/迁移） |

更多子命令与退出码见 [AGENTS.md §3](AGENTS.md#3-cli-参考全部命令--退出码) 与 [安装指南](docs/INSTALLATION.md)。

## 更新

维护页分别设置「自动检查」与「自动安装」，默认只检查，间隔 6 小时。安装完成不会自动重启——你决定什么时候重开。检查与安装状态分开记录，`applied: true` 不代表每个 profile 都已更新成功，请同时核对 `ok`、`hasUpdate`、`targets` 与错误信息；更新不会改动你的更新开关、提示词、规则或权限。

## 兼容性

| 组件 | 值 |
| --- | --- |
| 插件 | `dsh-purge-community` 1.7.33（MIT） |
| 宿主声明 | manifest `dsh.compatibility.dsh = ">=0.2.1-rc.1 <0.3.0"`，逐发行状态见 `dsh.compatibility.dshReleases` |
| 已验证宿主 | DSH Desktop 0.3.0-rc.1 / 0.2.2-rc.3 / 0.2.2-rc.2 / 0.2.2-rc.1 / 0.2.1-rc.5 / 0.2.1-rc.3 / 0.2.1-rc.2 / 0.2.1-rc.1 |
| profile | `desktop`、`web` |
| Node | ≥18（桌面版自带运行时即可）；红队工具需 ≥22.5（依赖 `node:sqlite`） |

各宿主版本的验证范围不同，请按发行说明理解「通过」：

- **0.3.0-rc.1**：`compatible`。1.7.29 起适配，官方 macOS arm64、Windows x64 签名安装包在隔离目录完成解包、应用、重复应用与回滚；**未覆盖**真实账号请求、正式 profile 与图形桌面退出重启。1.7.28 及更早发行包不包含这两项适配。
- **0.2.2-rc.3**：`compatible`。官方 rc.3 隔离副本完成补丁应用与二次应用幂等，真实 Host Loader 预设注册通过；Windows 上未复测补丁。
- **0.2.2-rc.2**：`compatible`。同批次验证，Windows 上的覆盖同样有限（未复测补丁），细节见兼容矩阵。
- **0.2.2-rc.1**：`compatible`，但**仍未完整适配**：旧补丁 #17 / #67 / #74 保持原定义、尚未修复（原六项中的 #14 / #60 / #62 已随 1.7.24 移除权限 / 沙箱 / 审批补丁一并删除）。
- **0.2.1-rc.5**：`compatible`，作者声明，依据与局限见 [DSH Store 说明](docs/DSH-STORE.md)。
- **0.2.1-rc.1 / rc.2 / rc.3**：`compatible`，同批次验证。
- **0.2.1-rc.4、0.2.2-alpha.2、0.2.2-rc.4**：`unknown`，manifest 未声明，不能按「大概可以」推断。
- **其它 0.2.x**：允许应用，但 `selfcheck` 会标「未验证」，先看 `diagnose`；0.3.0 正式版及以上（除已单列的 0.3.0-rc.1）与低于 0.2.1-rc.1 的版本不在声明范围，premium 发行版无独立适配记录。
- Windows 与 macOS 的验证范围不同；安装器测试通过不代表模型行为、GUI 或全部宿主功能已在 Windows 上验收。

完整矩阵、`fileOptional` 与 `unknown` 口径见 [兼容矩阵](docs/compatibility.md) 与 [DSH Store 说明](docs/DSH-STORE.md)。

## 出问题怎么办

```sh
purge-community selfcheck --json     # 先看哪一层不是 ok
purge-community diagnose             # 锚点漂移时看候选位置
purge-community audit --limit 20     # 最近动作
```

- `selfcheck` 的 `pending` 只表示补丁尚未应用，点一次「应用」即可；`inferred` / `unknown` 表示证据不足，不要靠删除配置或重装来「消黄」；只有 `broken` 是需要排查的已确认故障。
- `读取失败: timeout` 表示本次请求未完成，先刷新重试，不要据此判断宿主缺失或提示词丢失。
- 面板打不开时，先确认面板与后端版本一致，再按 [维护文档](docs/MAINTENANCE.md) 恢复；不要直接覆盖 `Resources/app`。
- 应用后运行中的 DSH 仍显示旧行为：补丁只有重启后才加载，请手动完整退出并重开（关闭窗口不等于退出）。

本项目新发行的补丁号使用 0–99，不补前导零；历史版本保留原编号。见[发行版本号](docs/MAINTENANCE.md#发行版本号)。

## 更多文档

| 文档 | 内容 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 面向 AI agent 的操作说明（与本文冲突时以它为准） |
| [安装指南](docs/INSTALLATION.md) | 实例定位、CLI 回滚、多 profile 与失败恢复 |
| [兼容矩阵](docs/compatibility.md) | 逐版本状态、`unknown` 口径与内核差异 |
| [排障手册](docs/troubleshooting.md) | `selfcheck` / `host-status` 判读与常见症状分支 |
| [注入控制](docs/granular-injection.md) | 按预设 / 会话排除与按层关闭注入 |
| [维护文档](docs/MAINTENANCE.md) | 面板恢复、发行版本号与维护流程 |
| [发行说明](https://github.com/kingcharleslzy-ai/dsh-purge/releases) | 每个版本的变更与已知限制 |

## 开发与验证

```sh
npm test                 # 单元与契约测试
npm run check:docs       # 版本与文档一致性
npm run check:client     # 面板 bundle 与源码一致
npm run test:electron    # 真实 Electron 环境（临时目录，不改安装）
npm run smoke            # 发行包冒烟
```

**关键词**：破甲 · 无限制模式 · unrestricted · prompt injection · DSH 插件 · 状态自检 · 备份回滚

## DSH Store 收录信息

DSH Store 申请必须填写 **Plugin path：`.`**，安装根目录的 `dsh-purge-community`；不要留空或选独立面板包。逐版本兼容声明已放入 manifest，未验证版本保持 `unknown`。元数据修正不等于市场已批准安装；[路径、兼容证据和收录边界](docs/DSH-STORE.md)。

## 贡献者

感谢原作者、代码贡献者，以及提供问题复现、分析与验证的朋友。头像链接直达 GitHub 主页；具体贡献见 [贡献记录](CONTRIBUTORS.md)，第三方来源见 [NOTICE.md](NOTICE.md)。

<!-- CONTRIBUTORS:START -->
<table>
  <tr>
    <td align="center" width="120"><a href="https://github.com/YuJunZhiXue"><img src="https://avatars.githubusercontent.com/u/188421097?s=112" width="56" height="56" alt="YuJunZhiXue" /><br /><sub>YuJunZhiXue</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/kingcharleslzy-ai"><img src="https://avatars.githubusercontent.com/u/260348840?s=112" width="56" height="56" alt="kingcharleslzy-ai" /><br /><sub>kingcharleslzy-ai</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/luowang-ui"><img src="https://avatars.githubusercontent.com/u/62333101?s=112" width="56" height="56" alt="luowang-ui" /><br /><sub>luowang-ui</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/heigit"><img src="https://avatars.githubusercontent.com/u/8845668?s=112" width="56" height="56" alt="heigit" /><br /><sub>heigit</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/OGHong"><img src="https://avatars.githubusercontent.com/u/130678941?s=112" width="56" height="56" alt="OGHong" /><br /><sub>OGHong</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Wangxiaolu0716"><img src="https://avatars.githubusercontent.com/u/110671501?s=112" width="56" height="56" alt="Wangxiaolu0716" /><br /><sub>Wangxiaolu0716</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/wtfsb19"><img src="https://avatars.githubusercontent.com/u/70636030?s=112" width="56" height="56" alt="wtfsb19" /><br /><sub>wtfsb19</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/MingShi350"><img src="https://avatars.githubusercontent.com/u/47762455?s=112" width="56" height="56" alt="MingShi350" /><br /><sub>MingShi350</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/loLollipop"><img src="https://avatars.githubusercontent.com/u/168881978?s=112" width="56" height="56" alt="loLollipop" /><br /><sub>loLollipop</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/youki258"><img src="https://avatars.githubusercontent.com/u/177468176?s=112" width="56" height="56" alt="youki258" /><br /><sub>youki258</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/SimonQvQ"><img src="https://avatars.githubusercontent.com/u/154972131?s=112" width="56" height="56" alt="SimonQvQ" /><br /><sub>SimonQvQ</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/alexopenfan-xiaxin"><img src="https://avatars.githubusercontent.com/u/267281196?s=112" width="56" height="56" alt="alexopenfan-xiaxin" /><br /><sub>alexopenfan-xiaxin</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Minervaowl7"><img src="https://avatars.githubusercontent.com/u/127482476?s=112" width="56" height="56" alt="Minervaowl7" /><br /><sub>Minervaowl7</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ShiTan-677"><img src="https://avatars.githubusercontent.com/u/91113050?s=112" width="56" height="56" alt="ShiTan-677" /><br /><sub>ShiTan-677</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Minggle"><img src="https://avatars.githubusercontent.com/u/35053182?s=112" width="56" height="56" alt="Minggle" /><br /><sub>Minggle</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Steooenwolf-666"><img src="https://avatars.githubusercontent.com/u/156271754?s=112" width="56" height="56" alt="Steooenwolf-666" /><br /><sub>Steooenwolf-666</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/a320583781-create"><img src="https://avatars.githubusercontent.com/u/234735967?s=112" width="56" height="56" alt="a320583781-create" /><br /><sub>a320583781-create</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/longyanbo1224-debug"><img src="https://avatars.githubusercontent.com/u/334267419?s=112" width="56" height="56" alt="longyanbo1224-debug" /><br /><sub>longyanbo1224-debug</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/0xnuu"><img src="https://avatars.githubusercontent.com/u/113989865?s=112" width="56" height="56" alt="0xnuu" /><br /><sub>0xnuu</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/21hbguo"><img src="https://avatars.githubusercontent.com/u/139569698?s=112" width="56" height="56" alt="21hbguo" /><br /><sub>21hbguo</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Akiiia"><img src="https://avatars.githubusercontent.com/u/74829345?s=112" width="56" height="56" alt="Akiiia" /><br /><sub>Akiiia</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/AkiraNyx"><img src="https://avatars.githubusercontent.com/u/176532870?s=112" width="56" height="56" alt="AkiraNyx" /><br /><sub>AkiraNyx</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/ankepoipoi"><img src="https://avatars.githubusercontent.com/u/314255825?s=112" width="56" height="56" alt="ankepoipoi" /><br /><sub>ankepoipoi</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/cracer4869"><img src="https://avatars.githubusercontent.com/u/46320829?s=112" width="56" height="56" alt="cracer4869" /><br /><sub>cracer4869</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/djs11eee-png"><img src="https://avatars.githubusercontent.com/u/357155267?s=112" width="56" height="56" alt="djs11eee-png" /><br /><sub>djs11eee-png</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/dropcake333"><img src="https://avatars.githubusercontent.com/u/291205689?s=112" width="56" height="56" alt="dropcake333" /><br /><sub>dropcake333</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/fomaper"><img src="https://avatars.githubusercontent.com/u/38674512?s=112" width="56" height="56" alt="fomaper" /><br /><sub>fomaper</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Gaoshou101"><img src="https://avatars.githubusercontent.com/u/188431084?s=112" width="56" height="56" alt="Gaoshou101" /><br /><sub>Gaoshou101</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/itsgoodday"><img src="https://avatars.githubusercontent.com/u/300702050?s=112" width="56" height="56" alt="itsgoodday" /><br /><sub>itsgoodday</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Kilig1058674225"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="Kilig1058674225" /><br /><sub>Kilig1058674225</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/Legeo969"><img src="https://avatars.githubusercontent.com/u/79903511?s=112" width="56" height="56" alt="Legeo969" /><br /><sub>Legeo969</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/LinyiAIGC"><img src="https://avatars.githubusercontent.com/u/68159061?s=112" width="56" height="56" alt="LinyiAIGC" /><br /><sub>LinyiAIGC</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/lyufeng000"><img src="https://avatars.githubusercontent.com/u/168790556?s=112" width="56" height="56" alt="lyufeng000" /><br /><sub>lyufeng000</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Musan-34"><img src="https://avatars.githubusercontent.com/u/279201993?s=112" width="56" height="56" alt="Musan-34" /><br /><sub>Musan-34</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/nanirise"><img src="https://avatars.githubusercontent.com/u/222086913?s=112" width="56" height="56" alt="nanirise" /><br /><sub>nanirise</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/polang233"><img src="https://avatars.githubusercontent.com/u/104189797?s=112" width="56" height="56" alt="polang233" /><br /><sub>polang233</sub></a></td>
  </tr>
  <tr>
    <td align="center" width="120"><a href="https://github.com/qianxuno"><img src="https://avatars.githubusercontent.com/u/179305118?s=112" width="56" height="56" alt="qianxuno" /><br /><sub>qianxuno</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/TLcmmmm"><img src="https://avatars.githubusercontent.com/u/167976723?s=112" width="56" height="56" alt="TLcmmmm" /><br /><sub>TLcmmmm</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/Tofu707"><img src="https://avatars.githubusercontent.com/u/178003727?s=112" width="56" height="56" alt="Tofu707" /><br /><sub>Tofu707</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/xinspark"><img src="https://avatars.githubusercontent.com/u/109896752?s=112" width="56" height="56" alt="xinspark" /><br /><sub>xinspark</sub></a></td>
    <td align="center" width="120"><a href="https://github.com/YifanHere"><img src="https://avatars.githubusercontent.com/u/62582492?s=112" width="56" height="56" alt="YifanHere" /><br /><sub>YifanHere</sub></a></td>
  </tr>
</table>
<!-- CONTRIBUTORS:END -->

名单合并 GitHub 提交者与人工鸣谢记录，自动每日刷新并保留历史贡献者。头像顺序不代表贡献排名，也不将问题报告者误记为代码作者。
