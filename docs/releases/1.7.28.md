# 1.7.28

只有一个主题，但很关键：**从旧版升级时的导入报错**。

## 现象

上一版（1.7.27）安装后，激活阶段可能报：

```
dsh-purge (dsh-purge-community): failed to import:
SyntaxError: The requested module './path-boundary.js'
does not provide an export named 'resolveWithinRoots'
dsh-purge-presets: failed to import: ...
```

## 根因（#402）

路径与 profile 的辅助函数原本放在 `path-boundary.js` / `apply-gate.js` 里，而这些模块在升级过程中可能**仍是旧副本**（pnpm 换文件与宿主激活并发，或进程内已有旧模块缓存）。新代码去旧模块里取新导出，自然取不到。

修法是**把新函数拆到独立模块**：

- `lib/checked-path.js`：路径检查（含 `resolveWithinRoots`）
- `lib/manual-apply-profile.js`：`manualApplyProfileError`

导入方从此直接指向新文件，不再经过可能被缓存的旧模块。

## 升级排障文档

新增说明（`docs/troubleshooting.md`）：

1. 安装命令报错时先保留首次报错，不要重试掩盖
2. 安装完成后先保存任务，**完全退出** Desktop（或停止 Web 实例）再以同一 profile 启动；**刷新网页不算重启后台服务**
3. 检查新进程的宿主日志，确认没有重复导入错误
4. 仍失败时保留宿主版本、升级前后插件版本、第一条导入错误与文件位置（个人目录需脱敏）

## 回归

新增 `test/fixtures/upgrade-imports.mjs`：CI 会下载**上一版发行包**，用当前代码跨版本导入验证，专门防这类"旧模块 + 新导入"的回归。

## 验证

```
847 tests / 811 pass / 0 fail / 36 skipped
check-docs ✓ 1.7.28 · smoke ✓
```

## 升级

装好后**完全退出** DSH 再启动。若面板没出现，先看宿主日志里是否还有 `failed to import`；缓存里保留着 1.7.26/1.7.27 的发行包，可随时回滚。
