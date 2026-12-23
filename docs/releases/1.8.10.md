# 1.8.10

本版合并 PR #481（关联 #460、#475、#477），适配 DSH **0.3.0-rc.3** 的官方签名包与拆分模块。核心代码来自 `@mindydora8023-prog` 的原始提交与后续验收补强。

## 1. 背景

在官方 macOS arm64 稳定版 rc.3 上，旧版校验会报 `frame-forwarding.node` 预期 173664 字节、实际 191776 字节。四个官方 rc.3 构建（macOS arm64 / Windows x64 × stable / develop）里各有 3 个原生模块是在写入 ASAR 记录之后又被签名，导致完整文件与头部记录不一致。

## 2. 改动

### 2.1 签名模块与 ASAR 校验

- `lib/signed-sidecars.mjs` 为 rc.3 的四套官方构建逐项登记三个原生模块（`frame-forwarding.node`、`shared-texture-hop.node`、`shared-texture-ingress.node`），同时绑定归档头、相对路径和签名后完整 SHA-256。
- 其余文件的原有校验保留；伪造、替换或未登记的版本仍拒绝，不放宽成“跳过校验”。
- `scripts/check-signed-sidecars.mjs` 扩展 rc.3 的 stable/develop（`-develop` 键）解析；Windows 两份安装包实际调用运行时修复读取器，校验运行时目录树摘要并验证篡改安装包会被拒绝。

### 2.2 版本、路由与运行时

- `package.json` 的 `dsh.compatibility.dshReleases` 新增 `0.3.0-rc.3: compatible`；`lib/community.js` 将 rc.3 纳入桌面（macOS arm64 / Windows x64 bundled-host）与 Web 的已验证集合。
- `lib/core.js` 的会话归属与子代理 disposition 判定识别 `0.3.0-rc.3`，补丁 #55/#58/#87/#88 等继续走拆分模块；官方 rc.1/rc.2 路径保留回归。
- `lib/desktop-pnpm.js` 固定 rc.3 的 pnpm 清单摘要。
- `lib/windows-runtime-releases.mjs` 固定 rc.3 两份 Windows 签名安装包（stable 文件长度 312768240、payload offset 889416、SHA-256 `c1aa5be8febe858da8ced39e400efe841e3b07e3db2d8858b8b181b5f2a10593`；develop 为 alternate installer，长度 312768616、payload offset 889418、SHA-256 `7ca398a0e248723ef391f0ec2ea3030136d3db05c0c7bf575c65bda9d411ded7`）及相同运行时树摘要。
- `lib/windows-runtime-repair.mjs` 支持 alternate installer：本地同名包大小和完整 SHA-256 必须命中固定清单，官方下载同样按完整摘要核验，并验证发布者签名与提取后的运行时树。

### 2.3 CI 与回归

- `.github/workflows/sidecar-integrity.yml` 加入 rc.3 的 macOS arm64 与 Windows x64 stable/develop 四个官方安装包摘要，按渠道下载并验证签名、ASAR 内容与替换拒绝。
- `.github/workflows/community.yml` 的宿主矩阵加入 `0.3.0-rc.3`。
- 新增/加强 `test/patch-anchors.test.mjs`、`test/maintenance-boundaries.test.mjs`、`test/community.test.mjs` 及升级验收脚本，覆盖签名模块接受/替换拒绝、rc.3 正反向与混版子代理路由、pnpm 入口及备份还原。

## 3. 验收记录（来自 PR #481 与 CI）

- 官方 macOS arm64 stable/develop 签名包在隔离目录内通过解包、文件替换拒绝、补丁应用、重复应用与 66 个文件的还原核验。
- 实际 npm 版 rc.3 的 Web 面板通过关闭、重新开启并刷新，原设置保留；Web 模块的写入与回滚单独检查。
- 托管 Windows 在两份官方 rc.3 安装包上走完整流程：运行时提取、运行时树摘要核对、篡改拒绝与还原。
- 旧 rc.1/rc.2 回归保留；**不推定 rc.4 或其他后续预发行版兼容**。

## 4. 发版同步

- 版本号、README / README.zh-CN / docs/README.en.md、安装与维护文档、兼容矩阵、`client.js`（由 `npm run build:client` 生成）同步到 1.8.10。
- 本地验证（正常 bash、清空代理变量）：`node scripts/check-docs.mjs` ✓ 1.8.10；`npm run build:client`、`npm run check:client`、`npm run test:ui` ✓；`npm run smoke` ✓（429 files）；`npm test` **976 tests / 937 pass / 0 fail / 39 skipped**。
- 发布由 tag `v1.8.10` 触发 Community release 工作流生成三个资产（`dsh-purge-community-1.8.10.tgz`、`dsh-purge-community.tgz`、`SHA256SUMS.txt`）。
