# 安装、升级与故障排查

当前版本 **1.9.18**。面向用户与协助安装的 Agent。支持的安装器环境：Linux CLI/Web；macOS Desktop；Windows 11 的 PowerShell 5.1/7。完整 Windows 宿主补丁及界面验收与安装器测试分开，不能因安装通过就宣称全部功能正常。

## 安装前

- 确认用户授权，读取实际 DSH 版本和应用路径，先打开一次完成 profile 初始化。
- 默认数据目录 `~/.dsh`；旧 Desktop CLI 默认 profile `desktop`；带独立 `@deepseek-ai/dsh` CLI 的新桌面壳及 CLI/Web 默认 `web`。不同目录/profile 必须显式指定，不能自动选另一个实例。
- 保留正在运行的任务；安装不会停止进程或自动重启。用户在任务结束后手动重开。
- 不需要管理员权限或全局 Node/pnpm；Desktop 入口使用该应用的 Electron 运行时和 CLI。遇到权限问题先核对路径，不建议盲目提权。

<a id="android-profile-access"></a>

### dsh-go 手机本机引擎提示 EACCES

手机本机引擎使用 Android 分配给 App 的身份读写 profile。proot 终端中显示的 `root` 可能是模拟身份。宿主 Android 的真实 root 可以写出只有它自己能读的文件，导致安装命令成功，App 下次启动却读不到自己的 `package.json`。使用 App 内插件管理，或从该 App 自己的终端操作。手机通过 SSH 连接电脑时，要检查的是电脑上的 profile。

遇到 `EACCES` 时，在 **App 自己的终端**核对报错所指的 profile。以下是默认 web profile 的只读检查，使用其他 profile 时把最后的 `web` 改成实际名称。

```sh
profile="${DSH_HOME:-$HOME/.dsh}/profiles/web"
ls -ldn "$profile" "$profile/package.json" "$profile/node_modules/.bin" "$profile/.plugin-manager"
if [ -r "$profile/package.json" ]; then
  echo '当前身份可读 package.json'
else
  echo '请核对上面的路径、目录遍历权限和文件属主'
fi
```

proot 显示的数字 UID 也可能经过映射，以 App 身份的实际读取结果为准。若报错是 `rename`，另核对错误中列出的父目录是否允许 App 写入和遍历。缺少某个可选目录本身不能证明权限有问题。保留原始路径和错误码，避免对整个 App 数据目录递归改权限。

<a id="install-addresses"></a>

## 安装窗口里的三个地址

| 你正在做什么 | DSH 字段 | 填什么 |
| --- | --- | --- |
| 在「发现」里找到插件 | 添加索引源 | `https://kingcharleslzy-ai.github.io/dsh-purge/index.json` |
| 在「添加插件」里直接安装 | 包名或地址 | 打开[最新稳定发行](https://github.com/kingcharleslzy-ai/dsh-purge/releases/latest)，复制 Assets 中带版本号的 `dsh-purge-community-版本号.tgz` 下载链接 |
| 下载插件依赖（如 `yaml`） | 安装源（npm registry） | 通常保留原值；公共 npm 源是 `https://registry.npmjs.org/`，使用私有源的用户沿用有效配置 |

从市场卡片点「安装」时，DSH 已经知道要装哪个插件，无需再填「包名或地址」。

**如果日志出现 `ERR_PNPM_FETCH_404` 且请求路径是 `github.com/…/yaml`**，说明 pnpm 正在向 GitHub 仓库查询 npm 依赖。即使市场卡片的仓库和版本都正确，DSH 仍可能沿用安装窗口上次选择的自定义源，或宿主配置的首选源。

重试时，打开「插件 → 添加插件」，在「包名或地址」粘贴上表的 TGZ 下载链接，展开「安装源」，选择「npm 官方源」或有效的私有 npm 源，再提交。若仍失败，保留第一条失败请求的主机、路径和状态码供排查，隐去凭证。Git 仓库或 TGZ 本身下载失败要按对应地址查网络。

## 升级后显示 application: failed，提示缺少模块导出

从旧版升级到 1.7.27 时，如果日志出现 `failed to import`，并指出缺少 `resolveWithinRoots` 或 `manualApplyProfileError`，请分别检查安装和运行状态。插件列表中的 `installed=true` 和 `enabled=true` 只说明包已登记并选用。即使新进程能导入全部入口，正在运行的宿主也可能仍保留旧模块。

1. 等待安装命令结束，保留首次报错。若安装器报告下载、校验或写入失败，先处理对应错误。
2. 安装完成后先保存任务。完全退出对应的 Desktop 或停止该 Web 实例，再用相同 profile 启动一次。仅刷新网页不会重新启动后台服务。
3. 核对本次启动的宿主日志，确认没有重复的导入错误，且 Purge 面板能打开并读取状态。无需重新应用、删除 profile 或清空依赖目录。
4. 若新进程仍失败，保留宿主版本、升级前后插件版本、安装入口以及第一条导入错误和文件位置。请对个人目录脱敏，勿提交密钥或完整配置。

## 手动选择插件源码目录

从 GitHub 下载 Source code ZIP 或 clone 后，进入同时含有插件的 `package.json` 和 `package-lock.json` 的目录。在该目录用 Node.js 和 npm 执行以下两条命令，两条均成功后再去 DSH 选择这个目录。下载 ZIP 的外层解压目录可能还有一层同名子目录。

```sh
npm ci --omit=dev --ignore-scripts
node --input-type=module -e "await import('./lib/index.js'); console.log('插件入口加载成功')"
```

源码归档不包含运行依赖。报错若点名缺少 `yaml`，先核对执行目录和 npm 的退出状态。其它模块或语法错误请保留原报错。通过官方 CLI 添加发行 TGZ 时由包管理器解析依赖。

## pnpm 源码工作区的 Web 升级与回滚

从工作区启动时，先核对运行进程的入口、`DSH_HOME` 和 profile。工作区包名应为 `@deepseek-ai/dsh`，读取它的 `package.json` 中声明的 `bin.dsh`。链接解析到 `apps/cli` 属于正常布局。修订版使用该包的入口进行升级和回滚。

旧版若在面板中提示“无法定位当前 DSH 实例的 CLI”，可先从**同一工作区**运行官方 CLI，在当前 profile 上添加已验证 SHA256 的新版发行包。例如对于报告中的 rc.2 布局，在工作区根目录执行 `node ./apps/cli/lib/bin.js plugin --profile web add ./dsh-purge-community.tgz`。前提是该文件为已核验的本地发行包，且当前终端的 DSH_HOME 与运行服务一致；其它布局按实际 bin 和 profile 替换。等用户手动重开服务，再验收面板升级和回滚。

## 新桌面布局与更新镜像（1.6.75）

Windows 的 `DSH Desktop.exe` 与旧 `DeepSeek Harness.exe` 都可作为候选；仍需核对包内 CLI 身份。新布局从 `@deepseek-ai/dsh/package.json` 的 `bin` 读取入口，沿用同一安装的 `harness-node-entry.mjs`、打包 pnpm 和锁恢复启动器。不要为了绕过“pnpm 找不到”安装全局 pnpm 或选另一份 DSH。若多个候选并存，用 `-DshExe` 明确指定。自定义 profile 始终用 `-Profile` / `--profile` 指定，缺少初始化时停止，不搬迁用户数据猜测匹配。

`sealed_host: true` 表示在 `app.asar` 中识别到宿主，尚不是可写解包目录。诊断不再把它当作“没有宿主”，也不会把虚拟归档路径交给直接文件写入。已有解包目录损坏时，继续报告缺失或读取失败。

插件的「更新通道」可保存可选 HTTPS 镜像前缀，如 `https://gh-proxy.org/`。镜像可传输安装包、历史列表与 raw 元数据。GitHub Token 不发给镜像及其重定向。代理与镜像可同时使用，只影响插件更新请求，不改系统或模型代理。显式清空镜像后停用；旧配置未声明此字段时继续兼容 `PURGE_GH_MIRROR`。

一键安装和稳定版查新读取 GitHub 官方最新发行的 SHA256SUMS.txt，按版本下载并校验，不消耗匿名 API 额度。点「历史版本」才查询发行列表。旧包只有 GitHub 摘要时仍须通过官方接口核验。官方校验不可用时停止，不接受镜像提供的摘要。首次安装沿用当前网络环境，不读取插件设置。

## 先区分官方入口和社区安装器

- **DSH 官方方式**：插件界面的安装确认框，或 `dsh plugin --profile <实际名称> add <包来源>`。它管理 profile 依赖与 bundle；第三方市场提供目录，安装动作仍由宿主完成。
- **Purge 社区安装器**：本仓库的 `scripts/install.sh` / `scripts/install.ps1` 与 bootstrap。它在官方 CLI 外增加 Release 下载/SHA256、持久归档、快照、旧包迁移和失败恢复，不是 DeepSeek 官方脚本。
- 第一次安装可任选；原来已安装 `dsh-purge` 或拆分面板时用社区安装器迁移，避免重复入口。不要先卸载，也不要安装同名 npm 包。

官方来源：[CLI 与 bundle](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md)、[插件市场](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/plugin-market.zh.md)。

## 可复制命令与前提

[README 的安装章节](../README.md#安装)给出从下载开始的 macOS、Windows、Linux 命令和固定发行 TGZ 的官方 CLI 命令。它们不需要 clone 本仓库。不要把仓库内相对路径命令贴给没有源码目录的用户。

macOS 默认要求 `/Applications/DeepSeek Harness.app`。自定义安装位置用 `DSH_APP`（指向 `.app`），自定义数据目录用 `DSH_HOME`；两次调用都传相同的 `--profile=实际名称`。Windows 支持 `-DshExe`（实际 exe 的完整路径）、`-DshHome`、`-Profile`、`-Version`。路径不唯一应停止并明确指定，不能猜测另一个副本。 macOS 安装器通过系统 `plutil` 读取 XML 或二进制 plist，要求 `CFBundleExecutable` 是包内有效的文件名；缺失、损坏、路径越界或符号链接会报错，不会回退到猜测的可执行文件。改名的应用可通过 `DSH_APP` 显式选择。应用身份依据 DSH 宿主包及 CLI 文件，不依据窗口名称或仅有 `app.asar`。这属于布局校验，不代表签名或发布者认证。

`--dry-run` / `-DryRun` 会检查 profile、定位 CLI、下载发行包并核对 SHA256；**不会运行 pnpm、迁移、回滚或完整启动验证**。去掉该参数才正式安装。默认读取最新稳定 Release；要固定本次发行，为两次调用都指定同一个已发布的版本号（shell 参数 `--version=`，PowerShell 参数 `-Version`）。入口脚本及 bootstrap 仍来自本仓库 master，不应把版本参数解释为固定所有下载脚本。

正式安装后检查退出码、返回版本、`backup_id`、目标 profile 的依赖/bundle 和包入口；已有进程继续运行旧代码不等于安装失败。保持进程不动，用户方便时手动重开再检查运行版本。

### Linux CLI / Web

已在 CachyOS x86_64、DSH 0.2.1-rc.2 上验证。仓库内运行 `sh scripts/install.sh --dry-run`，核对来源与 SHA256 后去掉 `--dry-run` 安装。默认使用 PATH 中的 `node` / `dsh` 和 `web` profile；可设置 `DSH_NODE`、`PURGE_DSH_CLI`、`DSH_HOME`、`--profile=名称`，已有 Linux Electron 桌面程序可显式设置 `DSH_APP`，默认 profile 随之变为 `desktop`。

安装本分支未发布的代码时，先打包，再使用 `--archive=/绝对路径/包.tgz --sha256=预期摘要`。本地包也验证包名、版本和仓库身份；依赖安装仍需要网络或缓存。完整命令见 [README 的 Linux 安装入口](../README.md#linux--cli--web)。

系统 npm 目录不可写时，安装器保留原安装，将完整宿主复制到用户目录，插件迁移成功后才创建或切换 `~/.local/bin/dsh`。迁移失败保留原入口；未激活副本供重试复用。入口被并发修改则停止，不覆盖用户命令。退出旧服务、用该入口启动后再应用补丁；网页刷新不会切换入口。已有无关启动器不覆盖，dry run 不复制宿主；不修改 `/usr` 权限。更新系统 DSH 后，需显式选择新的系统 CLI 重新运行安装器以建立新副本。

## 安装器承诺与边界

1. 仅从本仓库稳定 GitHub Release 下载，限制跳转来源、下载大小和等待时间。
2. SHA256 只匹配下载的版本包，不要求清单中的稳定别名也已下载；重复条目或校验不符停止。
3. 正式安装解包前检查文件路径，核对 package name/version/repository，再调用发行包迁移器。dry-run 在 SHA256 校验后结束，不执行这些安装阶段。
4. 迁移器先建快照，将包保存在持久目录后交给 DSH CLI，避免下次解析指向已清理的临时文件。
5. 现有提示词、规则和其他插件配置不被重写；Purge 的依赖版本与启用入口会更新，profile 锁文件由 DSH 包管理器维护。
6. 退出码非零就是失败，临时下载会清理，持久快照保留。不自动 apply、不重新启动 DSH。
7. Windows 解包后会校验并修正桌面 CLI 的 runtime 路径，移除已核实指向同一安装的旧联接。macOS 和 Linux 继续使用相对链接。其他目标或不完整实体目录会报冲突。Linux 系统宿主只读时的用户副本/启动器行为见上节。不要承诺“安装器从不写宿主目录”。
8. SHA256 对应 Release TGZ；入口脚本和 bootstrap 通过本仓库 HTTPS master 下载，不具备独立签名保证。

## Issue #7：镜像缺版本

日志特征：`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`，唯一失败项为 `@dsh-ops/bash-win32-x64@<版本>`，原因明确是 `version not present in registry manifest`。

调查时 npm 官方源存在 0.2.1，npmmirror 元数据缺少这个版本。该状态会变化，不能永久假设镜像缺失；安装器每次遇到此错误才实时核对官方元数据。

恢复范围很窄：读取当前 profile 的生效源；只有该 scope 或默认源明确为 `https://registry.npmmirror.com/`，且官方响应的包名、版本、发布时间、SHA512 与 tarball 来源完整时，才给本次 CLI 增加 `--config.@dsh-ops:registry=https://registry.npmjs.org/`，重试一次。其他依赖沿用原源；不写 `.npmrc`。pnpm 仍自行检查发布时间、完整性和信任策略，官方有包不等于必然允许安装。

私有/未知源不会回退；真实“发布时间不足”、integrity/trust 错误不会回退；官方查询失败或重试失败就停止，不继续猜测。

市场 JSON 首次安装先执行 DSH 的包管理器，插件尚未加载，无法利用插件内修复。可在 DSH 安装对话框选择 npm 官方源重试，或使用本版独立安装器。直接换 tarball 仍可能在宿主依赖校验阶段失败。不要声称我们已经修改了官方 DSH 安装器。

`HEAD https://github.com/... UND_ERR_DESTROYED` 属 GitHub 网络问题。保留完整脱敏日志区分错误；切 npm 源不保证修复 GitHub 连接。

## 启动告警：Cannot find package 'dsh-purge'

宿主启动或面板报：

```
dsh: warning: 1 entry did not activate
dsh-purge (dsh-purge): failed to import
Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'dsh-purge' imported from <profile>
```

这条错误表示当前 profile 无法解析某个入口引用，**不能只凭错误文本认定是重复配置**。归档上游 README 的历史独立包示例若被照抄，可能留下指向旧包名的手工入口；依赖未安装、链接失效、选错 profile 或 bundle 未启用也可能造成导入失败。

按以下顺序排查，不要卸载重装或按名称前缀批量删除：

1. 确认报错进程的 DSH、home、profile，以及实际启用的 bundle。检查该 profile 的依赖、实际包的 `package.json` 和链接目标是否存在。社区包名是 `dsh-purge-community`；历史依赖别名 `dsh-purge` 若实际解析到社区包，也受支持，**不能仅凭别名就删除**。
2. 修改前备份该 profile 的 `cordis.patch.yml`、`package.json` 和现有锁文件。保留完整错误、入口 ID 和解析路径用于核对，分享日志前脱敏。
3. 只有确认 bundle 已提供对应入口、profile 又手工插入了同一个入口时，才迁移这一个重复项。将原项的 **全部 `config`（包括提示词、未知字段和显式 false/空字符串）** 合并到同 ID 的 profile 配置覆盖项；出现同名字段冲突时，先让用户决定保留哪一值，不以默认值覆盖。若原项还有无法确认含义的入口字段，先保留并报告，不擅自丢弃。
4. 核对配置保留后，只移除已确认重复的那个插入项。一个 `insert` 容器可能还有其他插件，必须保留；只有容器变空时才可移除空容器。`dsh-purge-redteam*` 等是 bundle 的合法入口，**不能按前缀删除**，也不要直接修改已安装包里的 bundle 源文件。
5. 若入口仅存在于 bundle，可在 profile 按同一个 `id` 添加配置覆盖，不再添加 `insert` 或 `name`。下面只是结构示例；实际迁移须使用用户原来的完整配置，不要照抄示例值覆盖：

```yaml
- id: dsh-purge
  config:
    autoUpdateOnStart: false
```

6. 核对最终有效入口、依赖解析和保留的配置后，由用户选择何时完整退出并重新打开 DSH，不自动重启。仍失败时，根据完整异常区分依赖、链接、profile 或服务故障，**不能认定还有重复入口而继续删除**。有歧义时停止迁移，保留备份和现场。

安装器遇到不能安全判断的手工入口仍会拒绝迁移并保留配置；本文不增加自动删配置逻辑。更详细的配置合并说明见 [维护说明](maintenance-issue-53.md)。

## 失败、备份与回滚

- 记录失败阶段、DSH/插件版本、profile、下载源与 backup_id；隐藏用户名、私有地址、token。
- 下载/校验失败尚未执行迁移，不应有安装改动。迁移失败保留快照，不能先删备份。
- `purge-community backup` 显式备份；`purge-community rollback <id>` 验证快照后回滚插件代码与入口，保留当前用户内容。原锁文件保存在快照供核对，不盲目覆盖其他插件的新依赖。
- 如果失败导致插件无法启动，可用已验证发行包的 `bin/community.js rollback <id>` 配合明确的当前 CLI/home/profile。见 [维护文档](MAINTENANCE.md)。
- 禁止通用“修复”动作：删全部锁文件、清空全局缓存、关闭 minimumReleaseAge/trust/integrity、全局换源、自动重启或自动重打宿主补丁。

<a id="cli-rollback"></a>
## CLI 回滚与命令定位

回滚恢复快照中的已有插件版本，不等于卸载。首次安装前的空快照没有可恢复的 Purge 包，CLI 会明确报错；不能把它写成“可一键回到未安装状态”。已有版本的升级/迁移快照才用于恢复旧版。

有面板时优先选择「Purge → 状态 → 本机备份」中的备份，确认记录对应本次安装。面板不可用时，使用下列方式运行当前 profile 安装的 CLI。`purge-community` 是 profile 内的 bin，不保证在全局 PATH。**不要 `npm install -g` 来补命令**。

查看社区版状态用 `purge-community status`（`bin/community.js status`），旧版入口用 `dsh-purge --status`（`bin/dsh-purge.js --status`）。`dsh purge` 会让 DSH 启动名为 `purge` 的配置，不会调用插件。出现 `profile "purge" does not exist` 时无需创建配置。

多实例或 dsh-go 用户请先确认主机、数据目录和配置名。手机本机引擎与 SSH 远端各有自己的运行时和目录，不要套用下方示例中的默认路径。如果设置了 `PURGE_PROFILE_DIR`，它会优先于 `DSH_PROFILE`，请先确认两者指向同一配置。入口不确定时先用目标实例的面板查看状态，不要猜测其他安装的位置。

CLI/Web（macOS、Linux；已有 Node ≥18 和该实例的 `dsh` 命令；红队工具另需 ≥22.5）：

```sh
export DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
export DSH_PROFILE="${DSH_PROFILE:-web}"
export PURGE_DSH_CLI="$(command -v dsh)"
node "$DSH_HOME/profiles/$DSH_PROFILE/node_modules/dsh-purge-community/bin/community.js" status
```

`status` 返回维护状态中的 `backups` 数组。选定实际存在的 `id` 后，把同一命令末尾的 `status` 换成 `rollback "实际备份ID"`；不要使用示例/其他实例的 ID。回滚后核对版本和 bundle，保留回滚后新增的用户配置；旧进程仍需要用户手动重开。

macOS Desktop（下列示例用于可执行文件仍叫 `DeepSeek Harness` 的安装；自定义应用路径先修改 `DSH_APP`，改名的可执行文件须使用该应用 plist 中已核实的名称，不能猜测另一份安装）：

```sh
export DSH_APP="${DSH_APP:-/Applications/DeepSeek Harness.app}"
export DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
export DSH_PROFILE="${DSH_PROFILE:-desktop}"
ELECTRON_RUN_AS_NODE=1 "$DSH_APP/Contents/MacOS/DeepSeek Harness" "$DSH_HOME/profiles/$DSH_PROFILE/node_modules/dsh-purge-community/bin/community.js" status
```

选定该实例的备份后，将末尾的 `status` 换成 `rollback "实际备份ID"`。这里使用 Electron 的 Node 模式运行维护命令，不打开或重启 DSH 窗口。若原安装已损坏，先按 README 下载并校验发行包，将其解包到保留的恢复目录，再用其中的 `bin/community.js` 替换上面的插件脚本路径；不要指向另一个 home。

Windows Desktop：先按安装器错误提示或实际安装位置确定 exe，下面只需填写第一行真实路径。此处使用明确的进程等待，不能用 `& exe` 之后的 `$LASTEXITCODE` 判断 GUI 子系统程序已完成。

```powershell
$DshExe = Read-Host '输入当前 DSH 的 exe 完整路径（不用加引号）'
if (-not (Test-Path -LiteralPath $DshExe -PathType Leaf)) { throw 'DSH exe 不存在' }
$env:DSH_HOME = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
$env:DSH_PROFILE = if ($env:DSH_PROFILE) { $env:DSH_PROFILE } else { 'desktop' }
$PurgeCli = Join-Path $env:DSH_HOME "profiles\$env:DSH_PROFILE\node_modules\dsh-purge-community\bin\community.js"
if (-not (Test-Path -LiteralPath $PurgeCli)) { throw '当前 profile 未找到社区版 CLI；按说明使用校验后的恢复包' }
$PurgeLog = Join-Path $env:TEMP ('purge-status-' + [guid]::NewGuid().ToString('N'))
$PreviousElectronMode = $env:ELECTRON_RUN_AS_NODE
try {
    $env:ELECTRON_RUN_AS_NODE = '1'
    $p = Start-Process -FilePath $DshExe -ArgumentList @(('"' + $PurgeCli + '"'), 'status') -Wait -PassThru -NoNewWindow -RedirectStandardOutput "$PurgeLog.out" -RedirectStandardError "$PurgeLog.err"
    Get-Content -LiteralPath "$PurgeLog.out", "$PurgeLog.err" -Encoding UTF8
    if ($p.ExitCode -ne 0) { throw "维护命令失败：$($p.ExitCode)" }
} finally { $env:ELECTRON_RUN_AS_NODE = $PreviousElectronMode }
```

从输出选定备份 ID；将 `-ArgumentList` 中的 `'status'` 改成 `'rollback', '实际备份ID'` 后运行同一段。只接受输出中本实例的备份 ID，不照抄示例。CLI 损坏时使用校验后的恢复包 `bin/community.js`，仍沿用当前实例 exe、home、profile。不要代替用户重启。

## 开发验收

`node --test test/install-registry.test.mjs test/bootstrap-install.test.mjs` 覆盖正常安装、精确错误重试、私有源、混合错误、官方缺元数据、网络失败、SHA256 稳定别名、临时路径与子进程。`test/install-windows.ps1` 在 Windows PowerShell 5.1 和 PowerShell 7 验证入口参数、路径、退出状态和环境恢复。CI 在 Linux/macOS/Windows 执行安装器测试。真实 DSH 隔离 profile 的迁移/回滚另行记录；这些测试均不能替代完整 Windows DSH UI/宿主补丁验收。

## Windows 历史真实运行时回归

官方 Desktop 是 GUI 子系统 exe，PowerShell call operator 不足以证明安装结束。安装器通过 Start-Process 等待进程，读取实际退出码和 UTF-8 输出后才删除临时脚本。CI 增加延迟读取 bootstrap 的 GUI 子系统测试，防止再次出现假成功与 MODULE_NOT_FOUND。生产安装不需要 .NET 编译器；GUI 测试程序只由开发/CI 编译。

历史版本在真实 Windows 11 专业版（build 26300）使用签名有效的官方 Desktop 0.2.1-rc.2 运行时、独立应用副本、DSH_HOME 和 user-data-dir 验证下载校验、安装、快照、回滚及设置保留，PowerShell 5.1/7 回归通过。该证据不代表登录、完整 UI 或全部宿主补丁已经验收。详见 [1.6.10 记录](releases/1.6.10.md)。

1.6.14 修复 macOS CLI 执行位丢失，并增加只读 host-status。当前版本的测试范围见 [1.6.14 验收记录](releases/1.6.14.md)，不要将历史 Windows 桌面验收写成本版重新进行了完整界面验收。

## 1.6.29：回滚与网络

面板回滚通过归档安装并校验新进程加载，失败恢复本轮前的依赖图。更新代理只作用于插件请求，不修改系统；token 仅发往 GitHub API。环境变量需由实际宿主进程继承。旧版本损坏 link 可用校验后的新版发行包通过独立入口恢复；不要删用户设置或全局缓存。限制及实测方法见 [维护说明](maintenance-issues-34-35.md)。

## 1.6.39：慢网更新与审计属主

归档预算使用 `PURGE_DOWNLOAD_TIMEOUT_MS`（默认 180000，范围 30000–900000）；可选 `PURGE_GH_MIRROR` 仅传输社区 TGZ，官方摘要不可用就停止。容器 root home 需明确服务 UID/GID；不要扩大权限或改全局代理。完整步骤、变量及测试边界见 [维护说明](maintenance-issues-44-47.md)。不自动重启。

## #52：下载失败与备用通道

新版独立安装器会报告 `[download] stage=archive host=github.com transport=fetch attempt=1/3 code=…`。最多两次 fetch 和一次系统 curl；来源、证书与 SHA256 不会因此放宽。先重新下载入口脚本并执行 dry-run；保留失败阶段与错误码即可，不要粘贴代理密码、完整环境变量或签名下载 URL。详情见 [下载诊断](maintenance-issue-52.md)。

## 1.6.41：更新状态核对

运行版本与当前 profile 磁盘版本分开核对；旧 pendingVersion 不代表当前安装。未知版本或读取失败继续告警，安装失败不会被成功检查掩盖。旧版已卡住时先手动安装新版，由用户手动退出重开一次；不要删除设置、改更新开关或自动重启。详见 [状态迁移与测试说明](maintenance-update-state.md)。

<a id="isolated-acceptance"></a>
## 安装命令的隔离验收（2026-10-23）

PR #78 的候选包增加了五条实际 CLI 生命周期验收：官方首装、社区引导器首装、原版迁移、社区版升级及旧别名升级；每条继续测试回滚、再次升级、失败恢复和用户后续修改保留。执行方式、候选包摘要与未覆盖范围见 [PR #78 安装完整性记录](pr78-runtime-integrity.md)。这些结果不能替代市场界面、冷缓存下载或宿主功能验收，也不能消除该 PR 尚未解决的目标识别问题。

维护者使用 `scripts/check-install-instructions-runtime.mjs` 验证本文的安装协议。它要求显式的测试运行时、同一副本的官方 CLI、旧版归档、已校验发行归档与测试根目录；不接受正式应用作为 macOS 测试运行时。

```sh
node scripts/check-install-instructions-runtime.mjs "$TEST_RUNTIME" "$TEST_DSH_CLI" "$LEGACY_TGZ" "$RELEASE_TGZ" "$TEST_FIXTURE_ROOT"
```

这是**开发验收命令**，变量必须是测试资源的真实路径，不是用户安装命令。Windows 使用独立 Desktop 副本，根目录需有 `.purge-install-test-fixture` 标记；测试不启动桌面窗口。macOS 先用 `node scripts/prepare-install-cli-fixture.mjs "/测试源/Contents"` 创建命令行副本，再使用输出的路径。源应为已经准备好的测试宿主，不对正式应用解包。

macOS 不复制顶层 `Info.plist`，不创建 `.app` 路径，不通过 Finder、`open` 或 LaunchServices 启动；只对新建的测试可执行文件使用独立标识的本地开发签名，不修改正式应用或系统安全策略。验收脚本通过操作系统沙箱禁止写入 `/Applications`、默认 `.dsh`、DSH 的 Application Support 与日志目录，所有安装子进程继承该限制。不得用“只读正式运行时”选项回退运行用户的 DSH。若测试被系统拦截，应停止检查测试副本，不能移除正式应用的隔离属性、重签正式应用或让用户重装。

本次实际验收：macOS / Windows 11，Electron 44.7.0，DSH CLI 0.2.1-rc.2，社区版 1.6.47，旧包 1.1.71。两平台覆盖官方 CLI 首装、下载的社区安装器 dry-run 与正式安装、旧包迁移、快照列表与回滚，核对包版本、bundle 和迁移前后的配置内容，并验证回滚保留安装后追加的用户配置。每个场景使用新建的 `DSH_HOME` 和可由 CLI 初始化的 `web` profile；这验证 Desktop 携带的 CLI/运行时及安装器路径，**不代表本轮测试了桌面登录、市场点击流程或宿主补丁功能**。真实用户的 Desktop profile 仍使用 `desktop`，不要照搬验收 profile。

### 应用定位边界（PR #78）

明确指定 `DSH_APP` / `DSH_EXE` 的目标校验失败后即停止，不会自动换到另一份应用。维护代码不遍历挂载卷、工作目录或任意参数的父目录；自定义安装请提供实际路径。显式请求自动发现时，仍可查询已知默认位置和系统登记，但多个有效目标需要用户选择。

架构分目录运行时按当前执行进程的 `process.arch` 选择，不跨架构猜测。Windows 解包后的 CLI 直接使用同一安装下的 `resources/runtime` 或其架构子目录。其他平台的相对链接直接指向有效的架构子目录。已有真实目录或指向其他有效目录的链接保留；冲突明确报错，不自动覆盖。实测范围和复现步骤见 [PR #78 验收记录](pr78-runtime-integrity.md)。

### Windows 原路径升级（#413）

**先迁移，再升级 DSH。** 在装有旧版 Purge 的解包桌面端，先更新到包含 [PR #416](https://github.com/kingcharleslzy-ai/dsh-purge/pull/416) 的版本，点一次「应用」，确认状态页没有旧联接或迁移错误，再按提示完整退出。仅更新插件文件不能保证旧联接已移除。使用官方安装器手动覆盖前也要核对这一点。

旧的绝对目录联接在安装器移动旧目录后仍会指向新目录。托管 Windows x64 用官方签名安装器从 0.2.2-rc.5 同路径升级到 0.3.0-rc.1，保留旧联接的一组新 runtime 变空，迁移组与无联接组均保留 6200 个文件和 pnpm 入口。该对照使用安装器的更新参数，未操作应用内更新界面。

[#280](https://github.com/kingcharleslzy-ai/dsh-purge/issues/280) 和 [#345](https://github.com/kingcharleslzy-ai/dsh-purge/issues/345) 补充验证了 0.2.1-rc.2 → 0.2.2-rc.5。旧版 Purge 生成的绝对联接即使只留在带时间戳的备份目录中，也可能导致新版 pnpm 先出现、随后被清掉。已纳入检查的目录包括 `app.dshpurge-prev-<毫秒时间戳>` 和 `app.dshpurge-failed-<毫秒时间戳>`。迁移只解除能核实指向本安装 runtime 的旧联接，保留备份目录及其余文件。安装器返回后还会检查 Node 和 pnpm 入口。

如果已出现空目录，在支持的 Windows x64 版本上进入「Purge → 状态」确认修复运行时，完成后再点「应用」。若连插件都无法安装，先核对旧联接，再使用同版本同架构的官方签名安装器恢复。用户缓存可能仍属上一个版本，勿将其联接到安装目录。

**先完整退出并重启 DSH，再发起桌面更新（#418）。** 如果本次启动期间已加载旧版安装器交接模块，热更新插件后该进程仍会使用旧代码。

**升级前也要检查 runtime 内部的联接。** 即使没有 `app/runtime` 联接，旧安装目录中的 `runtime/primary-runtime`、`dependencies/node` 或 `dependencies/pnpm` 也可能指向用户缓存。Purge 在向 Windows 官方更新器交接前检查安装目录、解包目录及其备份、`app.asar.unpacked` 和 `app.dshpurge-next*` 暂存目录中的 runtime 树。后两类目录只检查，不自动解除联接。发现内部链接、未知目标或读取失败时，会保留现场并阻止交接。请记录报错路径和版本，确认联接目标，切勿递归删除或直接覆盖安装。手动运行安装器不经过这项检查。

缺少 pnpm 时，只有所有待解除的旧联接都指向本安装内已核实的空实体目录（`resources/runtime` 或其当前架构子目录），交接才会解除这些联接。若中途失败，请按提示核对剩余路径，处理占用或权限问题后重试，无需重建已解除的联接。此步骤不会改写 CLI 或重建缓存。没有可用更新时，先确认旧联接已安全解除，再用对应版本和架构的官方签名安装器恢复运行时。

### 旧 profile 的浮动下载地址阻塞其他插件（#164）

症状是安装另一个插件时，pnpm 报错的地址却是 Purge 的 `releases/latest/download`。在插件页停用只会改变加载状态，profile 依赖仍会参与解析。

取得包含此修复的发行包并按上文核对 SHA256 后，用该包解出的 `bin/community.js migrate <已校验的本地 tgz 路径>` 对原 profile 执行迁移。保留原 DSH_HOME 和 DSH_PROFILE。迁移器会把本项目已识别的旧浮动地址替换为本机持久归档，已停用的插件继续停用。迁移失败会恢复原清单；发生错误时保留报错用于诊断。

### Windows 官方桌面更新交接（主分支）

从 DSH 确认安装官方桌面更新后，社区版会在 desktop 和 web profile 中查找交接助手，兼容两个包名 `dsh-purge-community` 和 `dsh-purge`。普通单文件更新会先比对官方更新器提供的 SHA512、目标版本和 DeepSeek 的 Authenticode 发布者，等待桌面正常退出，再运行安装器。整个过程不自动重写更新后的宿主。

发行 TGZ 必须包含 Windows 构建任务生成的 `lib/official-installer.exe` 和匹配的 SHA256 清单。助手使用 .NET Framework 和 Windows PowerShell 5.1 的系统命令验签、等待安装完成，不加载 PowerShell 脚本文件，不修改执行策略。

只有保留 `lib/official-installer.source` 标记的未构建 Git 工作树或源码 ZIP 才能在清单摘要为 `null` 且没有 EXE 时使用原脚本助手，在 `Restricted` 下可能无法交接。`npm pack` 会排除该标记。手工发版时，先在 Windows 运行 `node scripts/build-official-installer.mjs`，再运行 `npm pack --ignore-scripts` 和 `node scripts/smoke.mjs --release` 校验最终 TGZ。普通开发用的 smoke 允许未构建的包，不能替代发版校验。

如果清单或助手缺失、摘要不符，或 Windows 应用控制阻止运行，交接会停止。请核对发行包完整性和安全软件记录，必要时按[原路径升级说明](#Windows-原路径升级413)核对旧联接，再使用对应的官方签名安装器或管理员认可的方式更新。

如果更新后版本未变，可查看 `<DSH_HOME>/logs/official-installer/update-*/result.jsonl` 的最后一条记录。`waiting-for-exit` 表示助手仍在等原桌面进程退出，`failed` 会记录失败原因，`installed` 表示安装器返回成功，目标 EXE 的 FileVersion 也符合预期。分包和需要提权的安装由 DSH 官方更新器直接处理，请查看官方安装器日志。

### 工作区与会话权限

新会话沿用宿主和用户选择的权限。默认保留 DSH 的文件围栏、子进程沙箱以及与扩大权限有关的审批检查。此前显式选择的权限覆盖补丁仍由 `tuning.extraPatches` 决定。

升级后点「应用」，再正常退出并手动打开 DSH。迁移以宿主文件旁的 `.dshpurge.bak` 为基线，重演旧补丁并比对当前内容，只撤回能证明属于插件的权限改动。保留其它已验证的补丁和用户 profile；不会重写历史会话中已保存的权限选择。遇到残缺备份、链接或无法归属的改动，查看补丁明细中的路径及错误，保留文件和备份进行比对。

权限验收需同时检查文件工具和命令子进程。DSH 的「工作区写入」还允许宿主明确指定的额外可写目录以及平台临时目录，验证越界时请使用这些目录之外的位置。
