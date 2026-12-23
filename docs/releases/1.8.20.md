# 1.8.20

本版修复 Windows 安装和换包时的两类报错，也修复了自定义提示词在会话中缺少部分正文的问题。

## 本版变化

- **Windows 安装**（[修复记录](https://github.com/kingcharleslzy-ai/dsh-purge/pull/569)）修复 PowerShell 5.1 偶尔读不到已退出进程结果的问题。安装失败时仍会显示实际错误。使用本地保存的安装脚本时，请重新下载最新版脚本。
- **桌面换包**（[问题 #570](https://github.com/kingcharleslzy-ai/dsh-purge/issues/570)）修复 DataElement DSH Desktop 0.16.0 Windows x64 因 31 个签名文件长度变化而取消换包的问题。插件逐个核对完整文件，遇到未知或被替换的文件仍会停止。
- **自定义提示词**（[修复记录](https://github.com/kingcharleslzy-ai/dsh-purge/pull/565)）组装会话时保留此前会被旧规则误删的正文。原提示词文件无需重写。

## 如何更新

打开「状态 → 维护 → 检查社区版更新」。升级后请在手头任务结束时完整退出并重新打开 DSH，确认 Purge 显示 1.8.20。若之前遇到上述换包报错，再点一次「应用」，按提示退出重开并核对状态。无需卸载插件或清空配置。
