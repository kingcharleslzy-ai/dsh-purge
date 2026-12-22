# 1.8.22

修复 pnpm 10 安装的 DSH 在备份前报错、无法应用补丁的问题。此前遇到 `path outside allowed roots` 的用户，更新并重启 DSH 后可以重新点「应用」。

## 本版变化

- **备份与还原**。部分依赖的目录名会被 pnpm 缩短。Purge 现在能识别这种目录，仍会检查真实路径、包名和所属存储目录。无需手动改目录名或放宽权限。[问题记录 #577](https://github.com/kingcharleslzy-ai/dsh-purge/issues/577)
- **自检**。`purge-community doctor` 将暂时无法确认的项目与实际损坏分开显示。配置文件读取失败时，会保留其余自检结果，并返回具体错误。
- **应用按钮**。状态页的「应用」按钮改用实心底色，避免部分透明主题下看不清文字。

## 如何更新

打开「状态 → 维护 → 检查社区版更新」。待手头任务结束，完整退出并重新打开 DSH，确认面板显示 1.8.22。无需卸载或清空个人配置。

[改动与验收记录 #579](https://github.com/kingcharleslzy-ai/dsh-purge/pull/579)
