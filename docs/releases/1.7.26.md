# 1.7.26

## 主修：仅思考响应被误判为「完成」（#347）

模型有时只输出 reasoning、没有正文（典型场景：在思考里推演完就停了，或在思考里拒绝然后断流）。这种回合在宿主看来是「正常完成」，但用户什么也没拿到。

新增 `lib/continue-retry.js`：

- 按 `finish` 原因判定是否异常：`error` / `aborted` / `interrupted` / `max-tokens`
- 区分**永久错误**（`AUTH` / `FORBIDDEN` / `QUOTA` / `CONTEXT_OVERFLOW` / `NO_ADAPTER` …）与**可重试错误**；永久错误不再派发续跑，避免无意义重试
- 官方已重试过的 `RATE_LIMIT` / `TRANSPORT` 也不再追加「继续」回合
- `autoContinue` 默认**关**：idle 后自动续跑会和用户手动提交抢跑（二轮立刻被拒的根因之一），只在 `autoRetry` 覆盖的请求错误路径上自动重试

对破甲的影响：仅思考响应过去会表现为「回合结束但没内容」，现在会被识别并按规则续跑，等于多了一条把"思考里已经推完的答案"捞回来的路径。

## 其它

- **NEXT 桌面**：排除项限制为四条官方 shell 操作（`9325ffd`），不再误排其它能力；移动端须知与 NEXT 诊断修正（`4c5f608`）
- **旧权限迁移**：修正 pnpm 场景下的迁移边界（`4c5f608`）
- **HTTP 错误详情**：复用同一套「不适用」证据（`b161b53`）
- **首页徽章**：Stars / Forks 与可核实的 GitTrend 日榜（#354）

## 验证

```
812 tests / 776 pass / 0 fail / 36 skipped
check-docs ✓ 1.7.26（package.json 与 package-lock.json 版本已同步）
```

## 升级

装好后重启 DSH。
