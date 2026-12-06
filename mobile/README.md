# Claumini 暴力破甲

`claumini-brutal-armor`：iPhone/iPad 原生 DSH 的独立 Host-only 包，显示名 **Claumini 暴力破甲**。只使用 `systemPrompt.section`、`ctx.tools.register` 和可选 `configEditor`，不包含 Web UI、宿主补丁、权限修改、自动更新、外部进程或启动网络任务。

功能：主提示词（配置正文 → 现有 `$DSH_HOME/prompt-inject.md` → 包内默认正文）、强化段、30 分钟 nonce 探针、状态工具。默认只读；只有显式调用探针工具才写 `probe.json`，只有显式调用配置工具才经 `configEditor` 保存设置。

工具：`claumini_status`、`claumini_probe`、`claumini_configure`。

卸载插件只移除内存注册；不会删除 `prompt-inject.md`、探针或其它用户数据。

本包尚未在你的手机 DSH 版本上验证。先用 `claumini_status` 核对服务与提示词来源，再新建探针并确认模型原样回显 nonce。电脑测试通过不等于 iOS 真机兼容。
