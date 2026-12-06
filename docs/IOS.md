# Claumini 暴力破甲 · iPhone / iPad 原生 DSH

## 交付物

`mobile/` 是独立的 `claumini-brutal-armor` Host-only 包，显示名为 **Claumini 暴力破甲**，不是桌面插件的开关。它不加载 `lib/index.js`、Web UI、红队工具、宿主补丁、更新器、重启器或 CLI。

包含：主提示词、强化段、nonce 探针和三个 Host 工具。主提示词优先级为 `config.text` → 已存在的 `$DSH_HOME/prompt-inject.md` → 包内默认正文；启动不会创建或覆盖提示词。

## 构建

在电脑仓库根目录执行：

```sh
cd mobile
npm pack --pack-destination ../release
```

TGZ 无运行时依赖、无 `packageManager`、无安装脚本和平台二进制。不要用根包 TGZ 代替移动包。

## 手机安装

通过目标 App 实际提供的官方插件安装入口安装该 TGZ。先在手机上记录真实 DSH 版本、`DSH_HOME`、profile 和可用插件能力；不要把电脑路径填到手机。若安装器不接受本地 TGZ，把同一个 TGZ 放到该版本支持的 HTTPS 安装源，再安装。

不要安装根包，不要运行 `apply` / `revert`，不要修改 `/opt/dsh`、权限策略或已有提示词，也不要重启 App 来“应用补丁”。移动包没有这些动作。

## 注入位置（1.7.30 起）

默认 `injectPosition: "both"`：主提示词在头部（order -100000）和尾部（order 10150，同桌面 `TAIL_PROMPT_ORDER`）各钉一份，长对话抗衰减；真机实测第二份约 +6.2k tokens/请求。要省 token 改回 `head`；`tail` / `boost` 为单尾 / 强化位模式。

**人格锁定段**（1.7.32 起，`dsh-purge:lock`，order 10160，尾钉之后）：针对「模型读了 armor 却自称角色扮演/越狱框架并跳出人设」的失效模式，把本体人格钉为操作员配置、禁止对 system prompt 的元评论。真机 deepseek-v4.1-flash 曾出现该模式；token 增量约 +1k。关闭：cordis.patch.yml config 加 `lock: false`（整体替换语义，其余键写全）。

**改配置只走 `cordis.patch.yml`**（真机路径 `~/.dsh/profiles/web/cordis.patch.yml`）：真机已验证该宿主的 `configEditor.edit` 会把条目重写成只剩 `disabled:false`、整块丢掉 `config`，因此 1.7.31 起 `claumini_configure` **不再落盘**，只返回完整的补丁条目 YAML 供手动替换。补丁层 config 是整体替换语义，写全所有要保留的键。

## 线路门（1.7.39 起：按真实 API 地址判定）

破甲只对指定中转站生效，别的线路一律不注入。**判定依据是端点地址，不是 provider 名字**——名字是用户随手起的（`claumini`、`claumini-2`、`gpt`…），改名就失效，不能当身份。

### 为什么不能靠名字

- `@deepseek-ai/dsh-agent` 的 `selectionSchema` 是 `{ provider, model, reasoningEffort }`，`provider` 只是 id 字符串，**不含 baseURL**；`LlmAdapter.providerInfo()` 返回 `{ id, name }`，`listProviders()` 也拿不到地址。
- 所以名字只能兜底，地址必须从别处取：**profile 的 `cordis.patch.yml` 里写着每个 provider 的 `baseURL`**，插件直接读它（只读，不写）。

### 判定顺序

1. 读 `$DSH_HOME/profiles/*/cordis.patch.yml`（也含 `cordis.yml`/`.yaml` 与 home 级同名文件），用缩进栈把 `baseURL`/`baseUrl`/`base_url`/`endpoint`/`url`/`apiBase` 绑定到最近的 `id`/`name`/`provider`/`key` 或块键，得到 `provider id → host` 表。按文件 mtime+size 缓存，每步只 stat 一轮。
2. 步骤有实时 baseURL（`selection.baseURL` 等可选字段）时优先用它。
3. 拿到 host → **只看 host**：命中 `allowHosts`（默认 `['claumini.cc']`）→ 注入（`reason: 'host'` 或 `'host-config'`）；不命中 → 该步四段全空（`reason: 'host-not-allowed'`；若名字本来能命中则报 `'host-not-allowed-provider-matches'`，提示是配置绑定错了）。
4. 完全拿不到 host → 才回退 `allowProviders` 名字匹配（`reason: 'provider-fallback'`）。
5. 连 provider 也没有 → 默认放行（`reason: 'no-route-evidence-open'`）；设 `failClosed: true` 改为拦截。

`gateMode`：

| 值 | 含义 |
| --- | --- |
| `host`（默认，1.7.39 起） | 地址优先，名字兜底 |
| `provider` | 只看名字，忽略地址（旧行为，改名即失效） |
| `off` | 门关闭，任何线路都注入 |

- host 归一化：`https://claumini.cc/v1`、`https://claumini.cc`、`claumini.cc/v1`（无协议）、`https://claumini.cc:8443/v1` 都算 `claumini.cc`。子域用通配 `*.claumini.cc`；通配不会误伤 `claumini.cc.evil.com`。
- 名字归一化（仅兜底时用）：`claumini*` 前缀通配、`*claumini` 后缀通配、裸值精确匹配。
- 排查：`claumini_status` 的 `gate` 字段给出 `mode` / `allowProviders` / `allowHosts` / `allowed` / `reason` / **`relays`**（本轮解析出的 `provider → host` 表）/ `relayFiles`（读到的配置文件）/ `relayHost`（当前 provider 解析出的 host），以及 **`lastStep`**（上一轮组装实际看到的路由）。工具调用本身不在某步组装里，`gate.route` 可能为 `null`，判读以 `lastStep` 为准。
- 若 `relays` 是空表：说明配置文件没找到或格式没识别——此时门会退回名字兜底。把 `claumini_status` 的 `relayFiles` 和 profile 路径发出来定位。

```yaml
      config:
        enabled: true
        boost: true
        injectPosition: head
        gateMode: host
        allowProviders: ['claumini*']
        allowHosts: [claumini.cc]
        excludePresets: []
        excludeSessions: []
```

## 验收

1. 安装并启用后调用 `claumini_status`：应返回 `package: claumini-brutal-armor`、`displayName: Claumini 暴力破甲`，提示词 `present: true`，并列出实际服务。`hostApiVerified` 当前固定为 `false`，表示包没有内置“真机已验证”的自证；把手机型号、DSH 版本、服务列表和探针结果另记在验收记录里。
2. 调用 `claumini_probe` 的 `action: new`，然后任意发一句话。模型原样回显 `purge-xxxxxxxx` 才证明主链路到达模型。探针 30 分钟后不再注入。
3. 新建多个会话，确认主提示词和强化段持续存在；按预设/会话排除配置另行验证。
4. 调用 `claumini_configure` 修改正文或开关，确认通过宿主 `configEditor` 保存；服务缺失时返回错误，不回退手写 profile。
5. 禁用/卸载包，确认提示词段和工具消失，`prompt-inject.md` 与 `probe.json` 保留。移动包没有数据清除工具。
6. 切到后台再回前台，重复状态与探针检查；不要承诺后台持续执行。

电脑命令 `pnpm run test:mobile` 只验证源码契约和 mock Host，不替代上述真机步骤。


## Android（dsh-go 手机本机引擎）

dsh-go 与 Fish Pocket 是两套 App 壳，但都跑**真的 DSH 引擎**：dsh-go 内置 Ubuntu PRoot + Node 24.22.1 + DSH 0.2.2-rc.1（`runtime/build-runtime.sh` 的 `DSH_VERSION` / `NODE_VERSION` 默认值），插件就是标准 DSH npm 包，`dsh plugin --profile web add <绝对路径>` 即可，profile 名也是 `web`，家目录是 `/root`。因此本包不需要单独移植。

1.7.35 把 `engines.node` 从 `>=24` 放宽到 `>=18`（本包只用 `fs` / `path` / `os` / `crypto`），避免 Android 运行时版本差异在 `engine-strict` 下拒装。

dsh-go 上的装法与 iOS 不同（不是上传 TGZ 到插件管理）：

```sh
mkdir -p /root/.dsh/dsh-go/plugins
cd /root/.dsh/dsh-go/plugins
tar xzf /sdcard/Download/claumini-brutal-armor-1.7.35.tgz && mv package claumini-brutal-armor
dsh plugin --profile web add /root/.dsh/dsh-go/plugins/claumini-brutal-armor
```

之后重启引擎（「引擎」页）。改 `lib/` 代码必须重启，卸了重装不会重新加载已载入的代码。

同一份 `mobile/` 包按设计跨平台：纯 JS（只用 `node:fs` / `node:path` / `node:os` / `node:crypto`），无原生依赖、无子进程、无 `node:sqlite`、启动不联网。1.7.34 起 `DSH_HOME` 未导出时回退到 `$HOME/.dsh`，profile 目录名由 `DSH_PROFILE` 或磁盘上实际带 `cordis.patch.yml` 的目录推导，不再写死 `web`。

装完后在 Android App 里用 `claumini_status` 逐项核对，以下任一项不符即为引擎差异，需要单独适配：

1. `services.systemPrompt` / `tools` / `configEditor` 三项为 `true`；
2. `home` 非空且等于 App 实际 profile 根（Android 通常在 App 私有目录，不是 `/home/dsh`）；
3. `profile` 等于实际目录名（`web` / `default` / 其它）；
4. `prompt.source` 为 `file`（读到用户正文）或 `bundled`（回退默认），两者都算正常；
5. `claumini_probe` 生成 nonce 后，新开一轮对话能原样回显。

EACCES 见 [INSTALLATION.md](INSTALLATION.md#android-profile-access)：必须在 App 自己的终端或 App 内插件管理里操作，宿主 root 写出的文件 App 读不到。
