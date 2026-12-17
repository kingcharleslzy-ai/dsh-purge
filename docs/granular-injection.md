# Agent 预设范围、会话排除与分层开关

## 在面板中选择预设

「状态」旁的「预设」页自动读取当前 DSH 的 Agent 预设，支持按名称或 ID 搜索。新增、删除预设后可以点「刷新预设」。白名单勾选后点「保存并生效」，其余模式点「保存范围」。保存使用当前 profile 的 configEditor，不改预设文件。

| 模式 | 判断方式 | 新建预设 |
| --- | --- | --- |
| 全部预设 | `presetMode: all`，忽略两张名单 | 默认启用 |
| 白名单 | `presetMode: allowlist`，只接受 `includePresets` 中的准确 ID | 默认不启用 |
| 排除指定 | `presetMode: exclude`，按旧版 `excludePresets` 排除 | 默认启用 |

- 旧配置没有模式时沿用原来的全部或排除行为。首次进入白名单不预选。显示名称不参与匹配。删除再使用同一 ID 会沿用之前的选择，列表保留已移除的条目供你取消勾选。
- 白名单为空、模式无效或缺少可核实的身份时不注入。子 Agent 按自己的预设判断。会话排除、分层和总开关仍可进一步缩小范围。
- 自动续写、请求重试和消息处理在白名单中也要核对请求所属预设。不新增全局补丁或全局管理工具。所选会话支持过滤空回退标记，跨会话的整轮回退不在此模式启用。面板和手动管理命令保留。
- 已经写入的宿主文件会影响所有使用同一安装的 profile。保存白名单会保留已有的桌面外壳修复，自动还原可验证的其他共享文件。按弹窗提示完整退出重开，无需再点还原。参见[逐项说明及会话日志注意事项](preset-isolation.md)。其他 profile 对共享宿主的改动仍可能影响当前 profile。切回全部或排除模式也不会自动写补丁。如需恢复补丁，请手动应用。
- 预设范围只控制 Purge 当前的会话处理。DSH 自己读取的工作区文件、个人技能、独立预设和历史消息不会被删除或屏蔽。

## 会话和分层设置的历史背景

> 新增两个**纯可选**配置：`excludeSessions`（按会话 id 排除）与 `layers`（按层关闭）。
> **不配置时行为与 1.7.20 逐字一致**，没有任何默认值变化。

## 1. 为什么需要

现状（1.7.20）：

- 提示词注入、boost 强化段、能力协议段三层共用**同一个** `enabled` 开关，
  要么全开，要么全关。
- 排除粒度只有 `excludePresets`——按**预设**排除，无法按**具体会话**排除。

实际使用时会出现两个需求：

1. 某个会话在跑敏感内容，希望它不受注入影响，但其他会话照常。
2. 只想关掉 boost 段（它的措辞较强），但保留主注入和能力协议。

## 2. 新增配置

```yaml
- id: dsh-purge
  config:
    enabled: true          # 保持原语义：总开关，false 压过一切
    excludePresets: []     # 原有字段，语义不变
    # ---- 以下全部为可选，不写 = 行为完全不变 ----
    excludeSessions: []    # 按会话 id 精确排除
    layers:                # 按层关闭；不写的层保持开启
      main: true           # 主注入（prompt-inject.md）
      boost: true          # 尾部强化段
      protocol: true       # 能力协议说明
```

### `excludeSessions`

精确匹配会话 id（区分大小写、不做子串匹配）。命中则该会话**三层全部不注入**。

- 会话 id 拿不到时（例如 `context` 缺失）**不会**触发排除，避免误伤。
- 子 Agent 使用自己的会话 id 判定，与 `excludePresets` 的既有约定一致。

### `layers`

| 键 | 对应段 | 关闭后 |
| --- | --- | --- |
| `main` | `prompt-inject.md` 注入 | 用户注入正文不再进入系统提示 |
| `boost` | 尾部强化段 | 不再追加 `dsh-purge-boost` 段 |
| `protocol` | 能力协议说明 | 不再追加 capability 段 |

未写入的层按 `true` 处理——只关你关心的那层，其余保持原样。

## 3. 默认行为等价性

这是本改动的硬约束，由 `test/preset-injection-granular.test.mjs` 钉住：

- 实现里保留了一份 **1.7.20 原始判定的参照实现（oracle）**；
- 对 9 组 `config` × 5 个 `preset` × 3 个层的全部组合，断言
  `injectionPolicy(...).allowed` 与 oracle 结果**逐一相等**；
- 另外覆盖 `context === undefined` 的路径。

也就是说：**只要你不写 `excludeSessions` / `layers`，装上后行为与之前没有区别。**

`enabled: false` 仍然压过一切，保持原有总开关语义（有专门用例覆盖）。

## 4. 与 `excludePresets` 的关系

两者独立、可叠加。判定顺序：

```
enabled === false            → 不注入（总开关）
excludeSessions 命中         → 不注入
layers[layer] === false      → 该层不注入
当前预设不在启用范围内         → 不注入
预设信息缺失且排除列表非空    → 不注入（原有防泄漏约定）
```

## 5. 边界

- 本次改动**不涉及**宿主补丁、权限、沙箱、审批。
- 不修改任何默认值：`enabled`、`excludePresets`、`boost`、`refusalRetry`
  的默认值全部原样保留。
- 被排除的会话保留装配服务提供的人设、工作区规则、工具与变量，
  只清理 Purge 自己的段落（沿用 `withoutPurgeInjection` 的既有逻辑）。

## 6. 面板 UI

预设选择放在「预设」页。其余设置位于「提示词 → 注入与分层」。

| 控件 | 写入字段 |
| --- | --- |
| 启用注入 | `enabled` |
| 主注入 / 尾部强化段 / 能力协议说明 | `layers.main` / `layers.boost` / `layers.protocol` |
| 预设模式 / 白名单 | `presetMode` / `includePresets` |
| 按预设排除 | `excludePresets` |
| 按会话排除 | `excludeSessions` |

关闭「启用注入」后，Purge 保留面板和已保存的分层、排除设置，不自动恢复注入。可以切到「状态」查看宿主，再回到「提示词 → 注入与分层」重新打开。DSH 插件管理器里的停用操作仍由宿主处理。

如果宿主暂时无法确认身份或读取开关值，面板会显示具体错误。点击「重新读取注入设置」只会读取当前值，不会重发上一次保存请求。

### 写入路径

预设页通过 `GET /dsh-purge/presets` 读取名单，保存时使用同一路径的 POST 并核对上次读取的范围版本。其他注入设置使用 `POST /dsh-purge/inject-config`。两者都调用宿主服务
`ctx.get("configEditor").edit(entry, change)`：

- 校验、持久化、Loader 协调全部交给宿主，不手写 profile 文件；
- 拿不到 `configEditor` 或定位不到 entry 时返回 `503` 并在界面提示，
  **不设置文件直写的后备方案**；
- 只写相关字段（`presetMode` / `includePresets` / `excludePresets` / `excludeSessions` / `layers` / `enabled`），
  其余配置原样保留，避免 UI 覆盖用户手写的其它项。

### 重载安全性

`configEditor.edit` 会让 Loader 重新协调该 entry。宿主契约中
`systemPrompt.section(section)` 返回 disposer（`() => void`），而 `addPromptSection`
已通过 `ctx.effect` 登记清理，因此重载时旧 section 会被正确撤销，不会重复注册。

### 构建产物

`client.js` 用仓库自带脚本重新生成，并通过上游的校验模式确认一致：

```sh
node packages/purge-panel/scripts/build.mjs --community --check
# PASS: checked-in bundle matches source
```

## 7. 回归

```sh
node --test test/preset-injection-granular.test.mjs test/inject-config.test.mjs
```

新增 23 项（11 项判定等价性 + 12 项配置读写），全部通过。

全量对照上游 master：

| | tests | pass | fail |
| --- | --- | --- | --- |
| 上游 master | 792 | 757 | 4 |
| 本改动 | 815 | 780 | 4 |

失败项完全相同（`cwd-compat`、`desktop-presets`、`desktop-registration` 与一项并发状态读取，
均为本机环境所限），**无新增失败**。
