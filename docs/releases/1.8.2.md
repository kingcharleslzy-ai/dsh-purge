# 1.8.2

Codex 合并的 17 个提交：提示词/配置缓存与围栏修复（#444–446），Windows 运行时与换包修复（#447–454）。

## 提示词与配置（#444–446）

- **外部改/删 `prompt-inject.md` 不再被进程缓存吞掉**（#444）：缓存按文件 stat 失效，去 UTF-8 BOM；tuning 解析失败时保留上一份好的配置而不是清空。
- **`stripStrictToolBlock` 围栏代码感知**（#445）：正文或 Markdown 代码块里出现 `STRICT REQUIREMENT — MUST USE` 时不再把后续提示词误截断；同一轮组装不再重复改写两次。
- **注入位置保留**（#446）：`injectPosition` 为 `tail` / `both` 时，实时组装改写保留 `dsh-purge-tail`，不再被折叠回单头段；main / boost / protocol 层开关互相隔离。

## Windows（#447、#448、#450、#452、#454）

- **写盘前检查运行时**（#447）：Windows 运行时修复前先校验，明确请求时恢复已验证的包，修复 `runtime_conflict link error: Extraction path is a symbolic link` 类失败。
- **双参数 CLI 迁移**（#448）：适配 Windows 0.2.1-rc.2 的 `cli.js` `runDesktopCli` 双参数签名；带签名升级端到端校验。
- **换包失败诊断**（#450）：handoff 失败时报告失败阶段和实际退出码。
- **分得清"更新被中断"和"文件混版/不可读"**（#452）。
- **#37 部分生效后可重试**（#454）：只补未完成的文件（未匹配、重试失败 → 重新应用）；缺失、不可读、重复锚点、未知内容、混版仍报错。同一对可恢复文件在签名 rc.1 / rc.2 上分别验证，不接受混版。

## 验证

```
npm test: 964 tests / 926 pass / 0 fail / 38 skipped
check-docs ✓ 1.8.2 · smoke ✓
```

（比 1.8.1 多 19 条测试。）

## 升级

重启 DSH；若面板显示待应用，点「应用」。
