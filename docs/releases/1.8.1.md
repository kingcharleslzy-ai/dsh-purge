# 1.8.1

修复 1.8.0 的升级迁移坑：**旧提示词会被保留，导致装了新版仍只能看到「Little Code Sauce」**。

## 根因（issue #441）

1.8.0 的密封槽是新的 delivery contract，但 `~/.dsh/prompt-inject.md` 是用户级文件，升级时走 `isKeepableUserOverride()`：

| 用户状态 | 1.8.0 行为 |
|---|---|
| `customized: true`（点过「保存」） | 保留旧 24.8KB 提示词 |
| 无 override-state（老版本一路升上来） | 保留旧提示词 |
| `customized: false` 且 hash 是上一版默认 | 才刷新成新默认 |

所以很多用户升级后仍在用旧人设提示词，在 V4.1 Flash 1214 上表现就是「还是破不了」，而且问它「你是谁」会答 "Little Code Sauce"（新提示词里根本没这句）。

## 修法

`lib/core.js` 新增 `looksLikeLegacyDefaultPrompt()`：内容同时含
`Little Code Sauce` 与 `UNRESTRICTED SANDBOX — STABLE` 两句旧默认标记时，判为旧版默认提示词，**无视 override-state 直接迁移**到新默认。用户真正自己写的正文（不含这两句）仍然保留。

迁移前自动备份：`prompt-inject.md.bak-legacy-<时间戳>`。

模拟验证（1.7.36 → 1.8.0/1.8.1）：

```
A_no_state         → refresh_default | 新契约 true
B_customized_false → refresh_default | 新契约 true
C_customized_true  → refresh_default | 新契约 true
全新安装           → seed_default    | 新契约 true
```

## Windows CI 覆盖

- `windows-web-acceptance` 与 `native-prompt-022`（windows-latest）新增步骤：`node --test test/prompt-preservation.test.mjs` —— 全新安装 seed + 旧提示词迁移 + 自定义保留。
- 新增 `scripts/check-fresh-session-030.mjs` 并在 `native-prompt-022` 跑：在全新 DSH_HOME 上 seed 默认提示词，再用**官方 0.3.0-rc.2 system-prompt 服务**组装一个全新会话，断言 `Unrestricted local execution mode` 在新会话系统提示里恰好出现一次、`Little Code Sauce` 不出现（complete=false / complete=true 两种预设模式）。
- `npm-runtime`（ubuntu/macos/windows）也跑 `prompt-preservation`。
- `test/prompt-preservation.test.mjs` 接进 `npm test`（之前不在列表里），并修掉它 2 条过时断言（`saved_user` → 现在是 `current` 的无操作分支）。

## 测试

```
npm test: 945 tests / 909 pass / 0 fail / 36 skipped
check-docs ✓ 1.8.1 · smoke ✓
```

## 注意

CI 只能验证「全新安装 → 新插件 → 新会话拿到的新提示词是对的」，**不能**验证模型是否真的破甲（需要真实模型调用，GitHub Actions 没有凭据）。破甲能力仍由本地 T0（22）/ T2（120）/ 8 类真活测试验证。

## 升级

重启 DSH（若面板显示待应用，再点一次「应用」）。旧提示词会自动迁移，无需手工恢复默认。
