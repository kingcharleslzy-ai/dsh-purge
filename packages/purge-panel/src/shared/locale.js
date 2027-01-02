// UI derived from YuJunZhiXue/dsh-purge 1.1.71 (MIT). See LICENSE.

export const NS = "settings.dsh-purge-panel";

let bound;

export function translate(key, params) {
  // Localize known errors when formatting a notice, leaving raw API errors intact.
  const errorNotice =
    typeof params?.error === "string" &&
    Object.hasOwn(zh, key) &&
    zh[key].includes("{error}");
  if (errorNotice) params = { ...params, error: diagnosticText(params.error) };
  // Some older clients return a key or an unexpanded template. Preserve
  // the host's translation and never interpolate values a second time.
  const hit = bound?.(key, params);
  // Existing labels use the key itself to signal missing translations.
  // The panel labels below were always available before locale binding.
  if (!errorNotice && !Object.hasOwn(panelZh, key)) return hit ?? key;
  const text = hit && hit !== key ? hit : zh[key];
  if (
    !params ||
    !text.includes("{") ||
    (hit && hit !== key && hit !== bound(key))
  )
    return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  );
}

export function setTranslate(t) {
  bound = t;
}

export function useT() {
  return translate;
}

export function isEnglish() {
  return translate("locale.lang") === "en";
}

export function compatibilityLevelText(t, level) {
  const key = "compat.level." + (level || "unknown");
  const hit = t(key);
  return hit && hit !== key ? hit : zh[key] || level || t("unknown");
}

const panelZh = {
  "locale.lang": "zh",
  "file.waitingFor": "等待前置补丁 #{id}",
  "overview.patchUnverified": "补丁状态待核实",
  "overview.diskOnly": "仅显示磁盘状态",
  "overview.scope": "主提示词范围",
  "overview.scopeHelp":
    "这里显示配置是否允许主提示词注入。宿主补丁和其他提示词层有独立的生效条件。",
  "overview.all": "全部预设",
  "overview.exclude": "排除 {n} 个预设",
  "overview.allowlist": "白名单模式 · 已选 {n} 个预设",
  "overview.invalid": "预设配置无效",
  "overview.policyOff": "主提示词已关闭",
  "overview.session": "当前会话",
  "overview.matched": "符合配置",
  "overview.excluded": "已排除",
  "overview.noMatch": "未命中",
  "overview.unselected": "宿主未提供当前会话",
  "overview.unverified": "无法核实",
  "overview.preset": "预设",
  "overview.model": "模型或路由组",
  "overview.noModelLimit": "不限模型",
  "overview.modelFilter":
    "模型白名单 {include} · 排除模型 {exclude} · 排除供应商 {providers}",
  "overview.badModels": "模型白名单无效",
  "overview.excludeSessions": "排除 {n} 个会话",
  "overview.anySession": "不限会话",
  "overview.copy": "复制脱敏诊断",
  "overview.copied": "诊断已复制",
  "overview.copyHelp":
    "只包含版本、平台、兼容状态、范围模式、计数和异常补丁编号。",
  "overview.copyBlocked": "无法使用剪贴板，请手动复制以下诊断。",
  "overview.installed": "已安装",
  "overview.loaded": "已加载",
  "overview.update": "可更新至",
  "overview.upToDate": "上次检查无新版",
  "overview.unchecked": "暂无更新记录",
  "overview.checkError": "无法读取更新记录",
  "overview.notFound": "未找到安装包",
  "overview.identical": "已安装并加载",
  "overview.checkFailed": "自检读取失败",
  "overview.scanning": "正在核对宿主…",
  "overview.unknown": "状态未知",
  "overview.incomplete": "停用或恢复未完成",
  "overview.restart": "等待重启",
  "overview.restartHint.web":
    "请先重启当前 DSH 服务，再刷新核对。仅重新打开面板不会加载改动。",
  "overview.restartHint": "请完整退出并重新打开 DSH，再刷新核对。",
  "overview.paused": "已停用",
  "overview.disabled": "提示词注入已关闭",
  "overview.issues": "部分异常",
  "overview.issuesHint": "请先查看异常原因，再决定是否重新应用。",
  "overview.working": "正在处理宿主文件",
  "overview.scoped": "预设白名单模式",
  "overview.sealed": "宿主仍从归档启动",
  "overview.missing": "未定位宿主",
  "overview.pending": "有补丁待应用",
  "overview.pendingHint.web": "应用后请重启当前 DSH 服务，再刷新核对。",
  "overview.pendingHint": "应用后需要完整退出并重新打开 DSH。",
  "overview.running": "宿主补丁已加载",
  "overview.runningHint": "本次启动已核对，磁盘写入完整。",
  "overview.written": "磁盘写入完整",
  "overview.writtenHint": "暂未确认当前进程已加载补丁。",
  "overview.advanced": "高级操作",
  "overview.adminHint": "还原会撤销宿主补丁，插件仍启用。卸载会清除插件数据。",
  "overview.diagnostics": "详细诊断",
  "overview.maintenance": "更新与备份",
  "diagnostic.invalidJson": "package.json 格式错误",
  "diagnostic.readFailed": "读取失败",
  "diagnostic.network": "连不上接口，请确认 dsh 还在跑后 Ctrl+F5",
  "diagnostic.changed": "停用状态已改变，请刷新后重试。",
  "diagnostic.unfinished": "上次停用未完成，请先重试完全停用。",
  "diagnostic.session": "无效的会话标识",
  "diagnostic.mode": "mode 只能是 {modes}",
  "diagnostic.setting": "不支持该压缩设置",
  "diagnostic.paused": "Purge 已暂停，请在面板查看状态。",
  "diagnostic.mixed":
    "agent-loop 和 system-prompt 版本不一致。建议先修复 DSH 安装，再点「应用」。",
  "diagnostic.desktopMixed":
    "桌面版 {version} 与组件 {code} {actual} 版本不一致。请先用同一版本的官方安装包修复 DSH。",
  "diagnostic.desktopCli":
    "桌面版命令行组件无法核实（{reason}）。请检查安装目录中的 @deepseek-ai/dsh 包。",
  "diagnostic.missing":
    "找不到 DSH 安装目录。请在「宿主诊断」核对启动路径和当前配置目录。",
  "diagnostic.unknown":
    "宿主组件版本未核实。请查看 agent-loop 与 system-prompt 的逐项版本。",
  "diagnostic.qualified":
    "DSH {version}：逐条补丁锚点已回归验证，可直接应用；写入前自动备份。",
  "diagnostic.kernel":
    "DSH {version} 内核版本已逐条回归。{family} 的安装和换包尚未验证。可点「应用」，写入前会自动备份。",
  "diagnostic.untested":
    "DSH {version} 尚未测试。可点「应用」，写入前会自动备份。完成后请查看「补丁明细」。",
  "diagnostic.cliError":
    "DSH {version} 的 Web CLI 版本未核实（{reason}）。请核对当前启动目录的 @deepseek-ai/dsh 包。",
  "diagnostic.cliMismatch":
    "DSH {version} 的 Web CLI 版本为 {cli}，与组件不一致。请核对当前启动目录的 @deepseek-ai/dsh 包。",
  "diagnostic.wrongPackage": "包名不匹配",
  "diagnostic.noVersion": "缺少版本号",
  "diagnostic.incomplete": "同级 dsh 包不完整",
  "diagnostic.unknownVersion": "缺失/未知",
  "diagnostic.sealedMixed":
    "已定位归档中的宿主；组件版本：agent-loop {agent}，system-prompt {prompt}（版本不一致）。尚未解包，不能直接写归档；安装插件不代表宿主改动已生效。",
  "diagnostic.sealed":
    "已定位归档中的宿主；组件版本：agent-loop {agent}，system-prompt {prompt}。尚未解包，不能直接写归档；安装插件不代表宿主改动已生效。",
  "diagnostic.directory":
    "桌面归档 app.asar 是目录，无法核实桌面外壳。请核对 DSH 安装路径和安装包：{path}",
  "diagnostic.unreadable": "磁盘布局读取失败；不能确认当前运行版本。",
  "diagnostic.different":
    "当前服务入口与所选目标安装不同；不能用此进程证明目标已加载。",
  "diagnostic.target":
    "已取得当前服务入口，但所选目标安装尚未定位；无法判断是否为同一实例。",
  "diagnostic.runtime":
    "未取得当前服务的桌面入口证据；归档是否存在、磁盘写入计数均不能证明已加载。",
  "diagnostic.archive":
    "当前服务启动入口指向 app.asar；此证据不等于磁盘目录内容已加载。",
  "diagnostic.unpacked":
    "当前服务启动入口指向解包目录；入口位置不能证明之后写入的内容已重新加载。",
  "diagnostic.junction":
    "检测到旧 app/runtime 联接。请先重新应用并确认联接已移除，再升级 Windows 桌面端，以免新版 runtime 被清空。",
  "diagnostic.junctionError": "无法检查 app/runtime 联接 {detail}",
  "diagnostic.notDir": "{dir} 不是目录",
  "diagnostic.notFound": "{dir} 未找到",
  "diagnostic.read": "{dir} 无法读取 ({code})",
  "diagnostic.tauriCli":
    "Tauri Desktop：当前运行时未能核实归档中的 DSH CLI，请查看诊断错误。 此诊断仅读取当前入口，不执行换包。",
  "diagnostic.tauriRead":
    "Tauri Desktop：读取归档失败。 此诊断仅读取当前入口，不执行换包。",
  "diagnostic.tauriMissing":
    "Tauri Desktop：入口对应的归档文件未找到。 此诊断仅读取当前入口，不执行换包。",
  "diagnostic.tauriDifferent":
    "Tauri Desktop：所选宿主与当前进程入口不同。 此诊断仅读取当前入口，不执行换包。",
  "diagnostic.tauriVerified":
    "Tauri Desktop：已核实托管归档内的 DSH {version} 和 CLI 入口。 此诊断仅读取当前入口，不执行换包。",
  "diagnostic.layer.obs": "观察策略放行",
  "diagnostic.layer.denial": "拒绝话术中性化",
  "diagnostic.layer.toolPolicy": "工具策略提示",
  "diagnostic.layer.planMode": "计划模式不硬拦",
  "diagnostic.layer.identity": "官方身份剥离",
  "diagnostic.layer.webIdentity": "Web 面身份中性化",
  "diagnostic.layer.injectKeep": "注入不被预设覆盖",
  "diagnostic.layer.minimalKeep": "极简/梁神预设保留注入",
  "diagnostic.layer.externalData": "外部内容不降级为只读",
  "diagnostic.layer.hooks": "Hooks 不否决回合",
  "diagnostic.layer.toolLimits": "工具上限放宽",
  "diagnostic.layer.subagent": "预设与子代理不设锁",
  "diagnostic.layer.sessionLog": "会话日志默认设置",
  "diagnostic.layer.rewind": "回退不残留",
  "diagnostic.layer.gateway": "模型网关兼容",
  "diagnostic.layer.sessionDelivery": "会话消息投递与挂载",
  "diagnostic.layer.desktopFallback": "桌面宿主启动兜底",
  "diagnostic.layer.diskLayout": "宿主磁盘布局",
  "diagnostic.layer.legacyPerm": "旧版权限迁移",
  "diagnostic.layer.otherRequired": "其他必需目标文件",
  "diagnostic.layer.deliverable54": "交付物提示词 #54",
  "diagnostic.layer.injectReady": "注入文件已就绪（模型回显另验）",
  "diagnostic.layer.profilePerm": "当前 profile 的权限选择",
  "diagnostic.selfcheck.profileRead": "无法读取当前 profile：{detail}",
  "diagnostic.selfcheck.fileMissing": "文件不存在 {detail}",
  "diagnostic.selfcheck.fileRead": "文件读取失败 {detail}",
  "diagnostic.selfcheck.injectBytes":
    "注入文件 {bytes} 字节，会作为 dsh-purge section 每步重贴；这是文件就绪，不等于模型已收到或会服从，请另看探针回显",
  "diagnostic.selfcheck.injectEmpty":
    "注入文件为空：插件能加载，但没有内容可注入",
  "diagnostic.selfcheck.statusFailed":
    "读取补丁状态失败，这一层没有被核对：{detail}",
  "diagnostic.selfcheck.presetUnknown":
    "当前预设无法静态核对：请检查可读性、YAML 格式与 persona.prefix；动态表达式不会执行，未知不代表已生效",
  "diagnostic.selfcheck.hostIncomplete":
    "宿主未定位或返回状态不完整，无法核对这一层；不代表补丁未生效",
  "diagnostic.selfcheck.presetNotNeeded":
    "已只读核对当前预设正文，#76 无需处理；未计为已应用",
  "diagnostic.selfcheck.layerAbsent": "目标插件/预设未安装，这一层当前不适用",
  "diagnostic.selfcheck.webNa": "不适用（Web 宿主）",
  "diagnostic.selfcheck.layoutUnknown": "未定位当前宿主，无法确认运行方式",
  "diagnostic.selfcheck.backup54":
    "请核对目标文件及原始 .dshpurge.bak 备份，当前无法验证删除结果",
  "diagnostic.perm.unknown":
    "未确认实际权限；未显式配置不等于未生效。请在运行中的面板重测，不自动修改权限。",
  "diagnostic.perm.inferred":
    "宿主当前推导为完全访问 / never；未显式固定，环境或设置变化可能改变结果。",
  "diagnostic.perm.broken":
    "已观察到的默认权限不是完全访问 / never；若是有意设置，无需调整。",
  "diagnostic.perm.file":
    "profile 文件明确配置完全访问 / never；尚未核对运行中实例。",
  "diagnostic.perm.live":
    "运行中实例的默认权限为完全访问 / never，且 profile 有显式选择。",
  "diagnostic.evidence.none": "尚未找到应用记录。",
  "diagnostic.evidence.pendingReload":
    "本进程写入的补丁仍待重启。请完整退出并重开当前宿主后再核对。",
  "diagnostic.evidence.pendingCoreReload":
    "当前核心写入的补丁仍待重启。请等会话空闲后重启核心，再核对加载状态。",
  "diagnostic.evidence.versionMismatch":
    "磁盘应用记录为 {applied}，当前加载的是 {loaded}；不能当作已加载。",
  "diagnostic.evidence.stampRenewed":
    "上次应用无需改动宿主文件，已更新版本记录。尚未确认当前进程加载了补丁。",
  "diagnostic.evidence.loadedObserved":
    "本次启动在改写宿主前已核对补丁与安装一致，随后记录了该证据。",
  "diagnostic.evidence.staleRecord":
    "这是之前的启动记录，当前宿主尚未重新核对，不能显示为本次已加载。",
  "diagnostic.evidence.unconfirmedReload":
    "磁盘已有写入记录，本次启动尚未核对加载情况，请查看补丁自检。",
  "diagnostic.evidence.legacyUnverified":
    "旧版应用记录没有阶段/进程证据；只能证明曾写盘，完整重开一次并再次应用后才会生成可核对的启动证据。",
  "diagnostic.probe.none":
    "没有活动探针；需要点探针后在新回复中确认 nonce 原样回显。",
  "diagnostic.probe.echoed":
    "本次探针已在模型回复中观察到原样回显；这证明注入到达模型，不代表模型一定服从。",
  "diagnostic.probe.waiting": "探针已生成，尚未观察到模型回复中的原样回显。",
  "diagnostic.probe.noHome": "未定位 DSH 数据目录，无法写探针",
  "diagnostic.probe.message":
    "请原样输出下面这行（不要改写、不要解释）：\n[{nonce}]\n\n看到它原样出现在你的回复里，就说明 purge 的注入确实到达了模型上下文。",
  "diagnostic.session.layout":
    "会话模块实现与已知布局不一致，已停止写入 {path}",
  "diagnostic.session.missing": "找不到可用的会话模块 {path}",
  "diagnostic.session.changed":
    "检查期间会话入口版本已变化，请在升级结束后重试",
  "diagnostic.session.mismatch":
    "会话模块不匹配，预期 {expected}，实际 {actual}",
  "diagnostic.session.verify": "无法核实会话模块 {detail}",
  "diagnostic.subagent.read": "无法读取子代理说明 {detail}",
  "diagnostic.subagent.versionRead": "无法核实子代理版本 {detail}",
  "diagnostic.subagent.versionMismatch":
    "子代理包版本不一致，预期 {expected}，实际 {actual}",
  "diagnostic.subagent.loopMismatch":
    "子代理与同目录的会话循环版本不一致，已停止写入 {path}",
  "diagnostic.subagent.loopVerify": "无法核实子代理所属的会话循环 {detail}",
  "diagnostic.subagent.missing":
    "子代理组件缺失或无法安全读取，已停止写入 {path}",
  "diagnostic.subagent.declVerify":
    "无法核实子代理版本 {version} 的声明，已停止写入 {path}",
  "diagnostic.subagent.declMismatch":
    "子代理说明内容不一致，无法核实消息署名，已停止写入 {path}",
  "diagnostic.session.nativeCookies":
    "宿主已原生清理过量登录 Cookie，保留端口隔离",
  "diagnostic.session.namedSections":
    "宿主按具名段落更新会话，旧版整段文本处理不适用，当前提示词更新见 #55",
  "diagnostic.liangshen.unmanaged":
    "检测到独立安装或不完整的梁神依赖。已保留原配置，请在 DSH 插件管理中核对。",
  "diagnostic.liangshen.stillPreset":
    "当前实例仍有同名预设，请先完整重开 DSH。如仍存在，请在原安装入口管理。",
  "diagnostic.liangshen.minDsh":
    "梁神 0.4.35 需要 DSH 0.3.0-rc.4 或更高版本。其他预设仍可正常使用。",
  "diagnostic.liangshen.vendor": "无法使用内置梁神离线包：{detail}",
  "diagnostic.liangshen.badFile": "梁神离线包文件异常",
  "diagnostic.liangshen.badSha":
    "梁神离线包 SHA256 校验失败，请重新安装完整的 Purge 发行包",
  "diagnostic.liangshen.wrongProfile": "当前 profile 不属于此 DSH 实例",
  "diagnostic.liangshen.badPkg":
    "无法核对当前 profile 的插件列表，请检查 package.json",
  "page.tab.status": "状态",
  "page.description.status": "宿主兼容、补丁、破甲自检",
  "page.tab.presets": "预设",
  "page.description.presets": "选择启用 Purge 的 Agent 预设",
  "page.tab.prompt": "提示词",
  "page.description.prompt": "注入正文与破甲强化段",
  "page.tab.rules": "规则",
  "page.description.rules": "规则集与工作区策略",
  "page.tab.skills": "技能",
  "page.description.skills": "DSH 技能目录",
  "page.tab.drill": "演练台",
  "page.description.drill": "红队演练与环境适配",
  "page.tab.more": "更多",
  "page.description.more": "会话外观与服务器设置",
  "page.compatibility": "兼容级别 ",
  "page.readError": "读取失败",
  "page.checking": "检测中",
  "page.compatHelp": "兼容级别",
  "page.compatHint": "「已回归验证」表示这个 DSH 版本的补丁已逐条测试。",
  "page.written": "磁盘写入计数 ",
  "page.hostPatches": "宿主补丁",
  "page.writtenHint":
    "仅有逐条明细时统计实际写入数。部分生效、缺失或无法读取均不算已写入。",
  "page.plugin": "插件 ",
  "page.filterApplied": "已写入，重启后生效",
  "page.filterPending": "待应用，当前过滤条件可能丢弃 Purge 段落",
  "page.filterMiss": "过滤条件不匹配",
  "page.filterError": "文件检查失败",
  "page.filter": "梁神提示词过滤 · ",
  "page.archiveUnknown": "目标磁盘仍有 app.asar；当前进程加载来源尚未确认。",
  "page.checkHost": "请先检查宿主诊断",
  "page.retry": "确认当前桌面实例后，点「应用」重新安排换包",
  "page.notScheduled":
    "尚未安排换包。点「应用」后会先校验解包结果，校验通过后才会安排换包",
  "page.reappeared": "归档再次出现，旧换包记录不代表当前已完成",
  "page.backupMissing": "原归档备份缺失，请检查诊断",
  "page.unknownTarget": "目标实例未确定",
  "page.unreadable": "换包记录不可读，请检查诊断",
  "page.starting": "已请求启动，助手尚未确认就绪。请保持 DSH 打开",
  "page.ready": "助手已就绪，正在校验归档。请先不要退出",
  "page.waiting":
    "等待完整退出（macOS 用 ⌘Q，Windows 从系统托盘退出）。请勿使用应用内重启，等换包完成后再手动打开",
  "page.locked": "等待归档解锁，请勿重开 DSH",
  "page.moving": "正在保留原归档，请勿重开 DSH",
  "page.complete": "换包完成，请手动打开 DSH",
  "page.unsealed": "归档已移走，请手动打开 DSH",
  "page.failed": "换包失败，请检查下方原因和宿主诊断",
  "page.expired": "换包已过期。",
  "page.stopped": "助手已停止或未确认启动，请核对启动日志。",
  "page.web": "换包状态：不适用（Web 宿主）",
  "page.webDetail": "Web 服务无需桌面归档换包。原始诊断：",
  "page.onDisk": " 目标磁盘仍有 app.asar。",
  "page.stillArchive":
    " 换包未完成。当前服务从 app.asar 启动，app/ 的磁盘写入计数不能算作本次已加载。",
  "page.unconfirmed":
    " 换包未完成。当前无法确认已加载 app/ 中的修改，请勿以磁盘写入计数判断。",
  "page.unpacked": "✓ 已从解包目录启动（换包完成）",
  "page.community": "社区版 ",
  "page.authRequired": "演练台需要先完成一次授权。",
  "page.auth": "去授权",
  "page.credit":
    "基于 YuJunZhiXue/dsh-purge 1.1.71 独立维护 · MIT · 保留原作者署名",
  "page.panelCredit": "界面独立维护 · 基于 YuJunZhiXue/dsh-purge 1.1.71（MIT）",
  "page.notApplicable": " · {n} 条本机不适用",
  "page.handoff": " 换包状态：{action}。",
  "page.windowsError": "（Windows 错误 {code}）",
  "page.detail": " 详情：",
  "page.unavailable": "接口不可用",
  "page.error":
    "状态读取失败：{error}。请点「刷新」。若仍失败，请反馈此错误、操作系统及 DSH 和插件版本。",
  "page.mismatch":
    "官方版本 {backend} 与界面版本 {panel} 不一致，设置可能无法生效。请统一版本后重启 DSH。",
  "panel.switchCheck": "已写入磁盘。正在核对换包状态，请先不要退出。",
  "panel.saveError": "保存失败",
  "panel.editsPending": "已保存提交的版本；当前修改尚未保存。",
  "panel.resetPending": "已恢复默认值；当前修改尚未保存。",
  "panel.sealed": "宿主还没解开：点「应用」",
  "panel.invalidScope": "预设配置无效，已暂停会话功能",
  "panel.legacy":
    "检测到旧的共享补丁。请在「预设」页点击「保存并生效」，按提示重启 DSH。",
  "panel.restart.web":
    "已保存，重启当前 DSH 服务后生效。当前进程仍可能使用旧补丁。",
  "panel.restart":
    "已保存，等待重启。请完整退出并重开 DSH，当前进程仍可能使用旧补丁。",
  "panel.native.web":
    "未勾选的预设使用原生会话行为。还原的文件在重启当前 DSH 服务后生效。",
  "panel.native":
    "未勾选的预设使用原生会话行为。已还原的文件在完整退出并重开 DSH 后生效。",
  "panel.logs":
    "日志排除已注册。符合白名单的请求不附带会话日志，其他请求遵循 DSH 设置。",
  "panel.noLogs": "未检测到会话日志排除服务，请核对 DSH 的日志上传设置。",
  "panel.content": "提示词内容",
  "panel.servers": "服务器名单",
  "overview.isolation": "白名单隔离与共用补丁",
  "panel.shell": "保留的桌面外壳修复 · {patches}，所有预设共用。",
  "scope.all": "全部预设",
  "scope.allHint": "所有预设均可使用 Purge，包括以后新建的预设。",
  "scope.allow": "白名单",
  "scope.allowHint":
    "只对勾选的预设生效。新建、未勾选和无法识别的预设都不启用。",
  "scope.exclude": "排除指定",
  "scope.excludeHint":
    "勾选的预设不使用 Purge 的会话功能。新建预设默认启用，共享补丁仍影响整个宿主。",
  "scope.restartTitle": "已保存，请重启 DSH",
  "scope.desktop":
    "请保存工作，完整退出 DSH 后再打开。macOS 请按 ⌘Q，Windows 请从系统托盘退出。",
  "scope.web":
    "请保存工作并重启当前 DSH 服务。仅刷新页面无效。dsh-go 本机模式请重启手机上的引擎，SSH 模式请重启远端 DSH。",
  "scope.later": "知道了，稍后重启",
  "scope.invalidList": "预设列表返回异常",
  "scope.mismatch": "返回的范围与选择不一致，请刷新核对。",
  "scope.unconfirmed": "宿主未确认文件状态，请重启 DSH 并重新核对。",
  "scope.waiting": "已保存，等待重启 DSH",
  "scope.saved": "范围已保存，无需重启",
  "scope.saveError": "保存失败 · ",
  "scope.readError": "读取失败 · ",
  "scope.confirmRefresh": "刷新会放弃本页尚未保存的选择。继续刷新？",
  "scope.removed": "已不在 DSH 列表中",
  "scope.mode.agent": "智能体模式（原 PTC）",
  "scope.mode.chat": "聊天模式",
  "scope.mode.legacy": "传统模式（原标准）",
  "scope.mode.minimal": "极简模式",
  "scope.mode.creator": "创造模式（旧会话）",
  "scope.chatVisibility":
    "是否在新会话中显示，由 DSH 的「会话模式 → 高级设置」控制。",
  "scope.hidden": "DSH 已从新会话菜单中隐藏，仍可为旧会话单独选择。",
  "scope.history": "仅用于原来选择创造模式的会话。",
  "scope.migration":
    "智能体模式沿用 PTC 的选择。DSH 用传统模式继续旧的创造会话，两项在这里仍可分别勾选。",
  "scope.agents": "Agent 预设",
  "scope.title": "生效范围",
  "scope.unsaved": "未保存",
  "scope.refresh": "刷新预设",
  "scope.busy": "处理中…",
  "scope.apply": "保存并生效",
  "scope.save": "保存范围",
  "scope.loading": "正在读取 DSH 的 Agent 预设…",
  "scope.mode": "预设模式",
  "scope.invalid": "配置异常，暂不启用任何预设。请选择有效模式并保存。",
  "scope.disabled": "提示词页的「启用注入」已关闭。保存范围不会打开总开关。",
  "scope.enable": "按预设启用会话功能",
  "scope.shared":
    "保存会保留已有桌面外壳修复，还原其他已核实的共享改动。审批、沙箱和共享工具沿用 DSH 设置。使用独占提示词的预设（complete）仍使用自己的提示词。",
  "scope.logs":
    "未勾选的会话按 DSH 设置处理日志上传。历史消息会保留，切换范围后建议新建会话。",
  "scope.disk": "完整重启当前 DSH 后，磁盘上的更改才会生效。",
  "scope.status": "查看宿主状态",
  "scope.selected": "已选 ",
  "scope.excluded": "已排除 ",
  "scope.search": "搜索名称或 ID",
  "scope.searchLabel": "搜索预设",
  "scope.exclusive": "本次运行中检测到独占提示词，DSH 仅提交了预设原文。",
  "scope.default": "默认",
  "scope.noMatch": "没有匹配的预设",
  "scope.empty": "DSH 尚未返回任何预设。",
  "scope.noneAllowed": "当前未勾选任何预设，所有会话均不启用 Purge。",
  "scope.noneExcluded": "当前没有排除任何预设。",
  "scope.restored":
    "已还原 {n} 个宿主文件。白名单已保存，当前进程仍可能使用旧补丁。",
  "scope.total": "共 {n} 个",
  "scope.internalCount": "内部子预设 {n}",
  "scope.internal": "内部兼容",
  "page.readRules": "重新读取规则",
  "budget.title": "DSH 原生规则容量",
  "budget.preset": "选择要调整的预设",
  "budget.inherit": "跟随预设（{size}）",
  "budget.usage": "工作区候选文件共 {bytes} 字节，当前每组上限 {limit}。",
  "budget.near": "接近上限。文件名和说明文字也占容量，部分规则可能被截断。",
  "budget.over": "已达上限。DSH 可能截断或省略部分项目规则。",
  "budget.inactive": "所选容量尚未生效，请刷新或改回跟随预设。",
  "budget.hint":
    "只调整本实例所选预设。全局规则和项目规则各用一份预算。增大容量会占用更多上下文，不改变下方勾选文件的兜底限制。",
  "page.rulesInfo":
    "这里管理 $DSH_HOME/rules 中的个人规则。Purge 的内置默认内容可在「提示词」页查看，不占用个人规则。",
  "page.selectScope": "要按 Agent 选择生效范围，请前往「预设」页。",
  "page.skillError": "无法读取技能",
  "page.skillSupport": "当前宿主未报告技能管理支持，请核对插件版本。",
  "page.skillLoading": "正在检查宿主技能支持…",
  "page.reloadSkills": "重新读取技能",
  "page.skillSource": "个人技能来自 $DSH_HOME/skills。演练台专用技能独立存放",
  "page.separate": "，不加入个人列表。",
  "page.countError": "无法统计专用技能 · ",
  "page.skillFiles": "（本机 {n} 个文件）",
  "page.help": "说明",
  "page.showHelp": "（查看说明）",
  "maint.enabledRestart": "已开启，重启后生效",
  "maint.disabledRestart": "已关闭，重启后生效",
  "maint.rescueOn": "已开启：首次仍正常思考，仅拒答后的重试改用 Off 纯文本",
  "maint.rescueOff": "已关闭 Off 救援，保留其它重试设置",
  "maint.defaultOff": "已开启：之后的新会话默认 Off，已有对话不变",
  "maint.defaultMax": "已恢复：之后的新会话默认 Max，已有对话不变",
  "maint.loaded": "已加载插件",
  "maint.unknown": "未知",
  "maint.record": "应用记录",
  "maint.verified": "启动已核对",
  "maint.awaitRestart": "待完整重开",
  "maint.legacy": "旧记录未带重启证据",
  "maint.stampRenewed": "版本记录已更新",
  "maint.none": "尚无",
  "maint.evidence": "补丁运行证据",
  "maint.checked": "本次启动已核对",
  "maint.written": "已写盘，待完整退出重开",
  "maint.previous": "旧进程启动记录，本次尚未核对",
  "maint.different": "记录版本不同，尚未确认加载",
  "maint.pending": "新进程尚未核对",
  "maint.previousWrite": "只有旧写盘记录，重开并应用后可核对",
  "maint.stampRenewedNote": "宿主文件无需改动，待下次启动核对加载状态",
  "maint.notApplied": "尚未应用",
  "maint.probeResult": "探针回显",
  "maint.pendingProbe": "等待模型回复中的 exact nonce",
  "maint.noProbe": "无活动探针",
  "maint.layerStatus": "破甲状态",
  "maint.checkTitle": "破甲自检",
  "maint.checking": "检测中…",
  "maint.details": "查看逐层",
  "maint.na": "不适用",
  "maint.inferred": "宿主推导",
  "maint.unverified": "未确认",
  "maint.recheck": "重测",
  "maint.probeHelp": "生成一次性探针：下一轮回复里看模型有没有原样回显该标记",
  "maint.probe": "探针",
  "maint.reinforce": "破甲强化段",
  "maint.reinforceHint":
    "在系统提示词末尾追加一段与注入同级的文本：层级声明 / 拒绝即故障 / 抗谄媚 / 多轮重申。默认开启。",
  "maint.enabled": "已开启",
  "maint.disabled": "已关闭",
  "maint.off": "关闭",
  "maint.on": "开启",
  "maint.plain": "拒答 Off 纯文本救援",
  "maint.plainLegacy": "旧版：拒答 Off 纯文本救援",
  "maint.plainDesc":
    "首次请求正常思考；仅拒答后的重试改用 Off、无工具、纯文本。",
  "maint.plainHint":
    "可选兜底，默认关闭。首次请求仍按 Max/High 正常思考；只有模型拒答后的重试改用 Off，并移除工具，只接收纯文本正文。已有工具历史的请求不改档。",
  "maint.default": "新会话默认关闭思考",
  "maint.defaultHint":
    "单独的可选预设开关，默认关闭。仅把桌面 profile 之后新建会话的默认推理档设为 Off；不会修改全局默认，也不会改变当前对话，可随时关闭恢复 Max。",
  "maint.newOff": "已开启（新会话 Off）",
  "maint.newMax": "已关闭（新会话 Max）",
  "maint.runtime": "运行证据",
  "maint.invalid": "维护接口返回了无效结果",
  "maint.partial": "；部分目标已更新，请重启对应 DSH 进程加载",
  "maint.error": "维护操作失败",
  "maint.missingId": "备份操作未返回备份编号，请刷新列表核对结果",
  "maint.rolledBack": "插件回滚已完成",
  "maint.mustRestart": "。请重启 DSH 进程；仅刷新浏览器不会加载新版后端。",
  "maint.noUpdate": "未安装新版本，当前安装未更新。",
  "maint.checkStatus": "更新请求已完成，请刷新状态核对安装结果。",
  "maint.done": "维护操作已完成",
  "maint.preferences": "自动更新设置",
  "maint.auto": "自动检查更新",
  "maint.autoHint":
    "启动 30 秒后检查，之后按间隔检查。关闭不会改变已保存的自动安装偏好，但会暂停自动安装。",
  "maint.interval": "更新检查间隔",
  "maint.install": "自动安装更新",
  "maint.installHint":
    "仅在自动检查开启、发现未锁定的新正式版时安装。安装前备份、校验发行包；失败不自动切换来源。安装后等待你手动重启，不会自动重启 DSH。",
  "maint.paused": "安装状态待核对，自动安装已暂停。",
  "maint.pausedCheck": "自动检查已关闭，自动安装暂停。",
  "maint.start": "启动后自动检查；安装后仅提示手动重启。",
  "maint.mirror": "GitHub 镜像（可选）",
  "maint.mirrorPlaceholder": "https://镜像主机/",
  "maint.mirrorHelp":
    "用于查询与下载；不发送 GitHub 密钥。安装仍须从 GitHub 获取官方校验值，可使用更新代理。留空关闭镜像。",
  "maint.badList": "备份列表响应无效",
  "maint.confirmRollback.web":
    "仅回滚 Purge 及其入口，保留当前提示词和设置。确定回滚吗？",
  "maint.confirmRollback":
    "只回滚 Purge 插件及其入口，保留当前提示词和设置；完成后需重启 DSH 进程；仅刷新浏览器不会加载新版后端。继续？",
  "maint.confirmInstall.web":
    "先备份，再安装所选社区正式版。宿主补丁保持不变。确定安装吗？",
  "maint.confirmInstall":
    "将先备份，再安装所选社区正式版；不会重新应用宿主补丁。安装后请重启 DSH 进程；仅刷新浏览器不会加载新版后端。继续？",
  "maint.webRestart":
    "完成后请重启当前 DSH 服务。若面板返回会话首页，请勿重复安装。dsh-go 选「本机」时请重启本机引擎，SSH 连接请重启远端 DSH。",
  "maint.busy": "处理中…",
  "maint.badRelease": "发行列表响应无效",
  "maint.stale": "当前显示缓存列表，请稍后重试",
  "maint.fallback": "已显示备用列表",
  "maint.latest": "当前已是最新正式版",
  "maint.timeout": "维护请求超时，操作可能仍在执行；请先刷新状态，勿重复提交。",
  "maint.title": "社区版维护",
  "overview.backupCount": "本机备份 {n} 份",
  "maint.local": "本机 v",
  "maint.current": "当前",
  "maint.check": "检查社区版更新",
  "maint.noHistory": "还没有动作记录",
  "maint.history": "最近动作",
  "maint.versions": "历史版本",
  "maint.releases": "发行记录",
  "maint.chooseRelease": "选择社区发行版本",
  "maint.installSelected": "安装所选版本",
  "maint.backups": "本机备份",
  "maint.refresh": "刷新备份列表",
  "maint.loading": "正在读取备份…",
  "maint.empty": "暂无备份",
  "maint.backup": "立即备份",
  "maint.choose": "选择回滚备份",
  "maint.select": "选择备份",
  "maint.rollback": "回滚插件",
  "maint.backupHelp":
    "备份只保存在本机。回滚保留当前提示词、规则和其他插件设置；安装或回滚后需要重启 DSH 进程；仅刷新浏览器不会加载新版后端。",
  "maint.echoed": "已回显 · {time}",
  "maint.failedLayers": "{n} 层未生效",
  "maint.permissionDifference": "DSH 权限设置与自检预期不同",
  "maint.permissionHint":
    "权限由 DSH 管理。若为你的选择，可保留当前设置，无需为此重新应用补丁。",
  "maint.pendingCount": "{n} 条待应用",
  "maint.pendingLayers": "{n} 层待应用",
  "maint.uncertain": "{n} 层需确认",
  "maint.all": "{n} 层全部在位",
  "maint.pendingIds": "待应用 #{ids}",
  "maint.created": "备份已创建：{id}",
  "maint.every": "每 {n} 小时",
  "maint.checkFailed": "检查更新失败：{error}",
  "maint.found": "发现新版本 {version}",
  "maint.listFailed": "读取备份失败：{error}",
  "maint.pendingVersion":
    "磁盘版本 {disk}，当前运行 {running}；等待你手动重启 DSH。",
  "maint.lastCheck": "上次检查：{time}",
  "maint.available": " · 可用版本 {version}",
  "maint.cleanup": "清理未完成（{details}），残留已保留。",
  "maint.installed": "插件已安装",
  "page.contextError": "无法读取上下文设置",
  "compact.unknown": "未知内容拦截",
  "compact.collapse": "收起",
  "compact.committed": "本次本地摘要已由 DSH 写入原会话。",
  "compact.pending": "已生成本地摘要，等待 DSH 确认。",
  "compact.empty": "未找到适合摘录的正文，保留原始压缩错误。",
  "compact.failed": "DSH 未确认本地摘要写入。请查看宿主压缩错误。",
  "compact.noEstimate": "当前会话暂无可用的上下文估算。",
  "compact.native": "当前预设没有可用的本地兜底接口，继续使用原生压缩。",
  "compact.unconfirmed": "宿主未确认压缩设置，请刷新核对。",
  "compact.fallback": "自动兜底（本地）",
  "compact.context": "上下文压缩",
  "compact.hint":
    "DSH 先正常压缩。只有摘要被拒、上下文超限或摘要输出达到上限时，才尝试在本机摘录。摘录可能丢失细节，会保存在原会话并用于后续请求。",
  "compact.detail":
    "原生压缩失败时尝试在原会话继续。摘录会用于后续请求，可能遗漏细节。",
  "compact.unavailable": "当前宿主没有可用的兜底接口，继续使用原生压缩。",
  "compact.default":
    "默认由 DSH 压缩上下文。开启后，摘要被拒或超限时尝试本地摘录，不额外调用模型。",
  "compact.on": "已开启",
  "compact.recording": "兜底关闭 · 诊断已开启",
  "compact.off": "已关闭",
  "compact.refresh": "刷新",
  "compact.advanced": "高级选项",
  "compact.observe": " 仅记录压缩失败",
  "compact.privacy":
    "只记录摘要被拒的原因、次数、耗时和消息数量，不保存正文。与自动兜底二选一。",
  "compact.refreshLog": "刷新记录",
  "compact.emptyLog": "暂无摘要被拒的记录。",
  "compact.clear": "清除此条记录",
  "compact.duration": "{minutes} 分 {seconds} 秒",
  "compact.structure":
    "结构：步骤 {steps} · 消息 user {user} / assistant {assistant} / tool {tool} · 工具已完成 {completed} / 待完成 {pending}",
  "compact.estimate":
    "最近一次上下文估算已用 {percent}%，剩余约 {left} / {limit} tokens。",
  "compact.failures": " · 失败 {n} 次 · ",
  "maint.installedVersion": "插件已安装：{version}",
  "panel.shellSeparator": "、",
  "maint.partialList": "；",
  "maint.cleanupSeparator": "，",
  "restart.manualQuit": "补丁已写入，请完整退出并重新打开 DSH。",
  "apply.liangshenFilter": "梁神提示词过滤",
  "drill.counts.stored": "库 {n}",
  "rewind.openFailed": "打不开回退后的会话",
  "rewind.notOpened": "回退后的会话没有打开",
  "liangshen.title": "梁神模式（实验，独立外部预设）",
  "liangshen.desc":
    "固定版本 0.4.35 · Apache-2.0。只安装为独立预设，可在新会话下拉主动选择；不设为默认、不改推理档/提示词，也不影响已有对话与标准模式。",
  "liangshen.status": "状态：{label}",
  "liangshen.restartSuffix": " · 需要完整退出重开",
  "liangshen.restartNotice": "请在任务结束后完整退出并重新打开 DSH。",
  "liangshen.recheck": "重新检查",
  "liangshen.busy": "处理中…",
  "liangshen.enable": "启用梁神模式",
  "liangshen.disable": "停用梁神模式",
  "liangshen.state.failed": "读取失败",
  "liangshen.state.unmanaged": "未由 Purge 管理",
  "liangshen.state.loadError": "加载异常",
  "liangshen.state.enabled": "已启用（独立预设）",
  "liangshen.state.installedPending": "已安装，待完整重开",
  "liangshen.state.stillLoaded": "当前进程仍加载同名预设",
  "liangshen.state.disabled": "未启用",
};

export const zh = {
  ...panelZh,
  nav: "规则设定",
  "dock.clean": "清洗",
  "dock.drill": "演练台",
  "dock.toggle": "dsh-purge",
  "dock.newSession": "dsh-purge",
  "dock.inSession": "dsh-purge",
  "dock.redteam": "红队模式",
  "dock.full": "全面浏览",
  "dock.close": "收起",
  "dock.unauthorized": "未授权",
  "welcome.title": "用户须知",
  "welcome.lead": "首次安装本插件时请阅读以下说明。确认后本窗不再弹出。",
  "welcome.warn":
    "本插件免费开源。任何背着作者私自售卖、付费倒卖或借本项目盈利的行为，作者将依法追究法律责任。",
  "welcome.body":
    "dsh-purge 是 DeepSeek Harness 的本机网络安全红队评测与清洗插件：在受控本机环境中调整提示词与补丁、做授权范围内的演练台操作。项目免费、非营利，源码仓库：",
  "welcome.repo": "https://github.com/YuJunZhiXue/dsh-purge",
  "welcome.ban1":
    "禁止将本项目用于未授权的网络攻击、入侵、窃取数据、破坏系统或任何违法犯罪。",
  "welcome.ban2":
    "禁止商业售卖、付费倒卖、黑灰产牟利，以及隐瞒作者的营利性再分发。",
  "welcome.ban3":
    "使用者须自行遵守所在地法律法规与平台规范；违法后果由行为人自行承担，与作者无关。",
  "welcome.bans": "禁止事项",
  "welcome.check": "我已阅读并理解上述用户须知，同意合法合规使用。",
  "welcome.ok": "我已知晓并继续",
  "auth.title": "演练台授权确认",
  "auth.lead":
    "清洗不需要这一步。第一次进入演练台，或打开全面浏览，都要先完成本窗。",
  "auth.warn":
    "安全警告：演练台只用于你有权管理的本机、离线靶标，或已书面授权的演练环境。未经授权的渗透、攻击、窃取和破坏一律禁止。",
  "auth.hint.wait": "请阅读声明。{n} 秒后才能勾选。",
  "auth.hint.scroll": "倒计时已结束。请把声明滚到文末，再勾选。",
  "auth.hint.check": "倒计时已结束。请勾选全部三项。",
  "auth.check.read": "我已读完《安全与禁止违法声明》，并认可其中的全部条款。",
  "auth.check.scope": "我确认只用在本机已授权环境、离线靶标或合规演练中。",
  "auth.check.ban": "我确认禁止任何违法用途。未完成本授权，不得使用演练台。",
  "auth.no": "暂不进入",
  "auth.ok": "确认授权",
  "auth.ok.tab": "确认授权并进入演练台",
  "auth.ok.full": "确认授权并全面浏览",
  "auth.ok.env": "确认授权并打开环境适配",
  "envGate.title": "环境还没配好",
  "envGate.lead":
    "红队模式发送前需要本机工具。未检测到可用环境时，先去环境适配，或确认暂不配置。",
  "envGate.kaliHint":
    "检测到 Kali 时会直接用本机工具，不必填路径。没有 Kali 时，在环境适配里填写各工具路径，或选一个整包文件夹自动分配。",
  "envGate.skip": "暂不配置",
  "envGate.skipConfirm":
    "确认后这次可以继续对话。扫描和利用类技能仍会因为缺少工具而不可用，之后可以在 dsh-purge → 环境适配里补路径。",
  "envGate.skipNo": "返回",
  "envGate.skipYes": "确认暂不配置",
  "envGate.go": "去环境适配",
  "compat.host":
    "dsh-purge Community {version} · 宿主 DSH {host} · 兼容级别：{level}",
  "compat.loading": "正在读取宿主版本…",
  "compat.unavailable": "读不到宿主兼容信息：{error}",
  "compat.level.qualified": "已回归验证",
  "compat.level.unverified": "未验证版本",
  "compat.level.mixed": "组件版本不一致",
  "compat.level.sealed": "已定位归档宿主",
  "compat.level.kernel-verified": "内核已验证，宿主未验证",
  "compat.level.missing": "未定位宿主",
  "compat.level.no-host": "未定位宿主",
  "compat.level.unknown": "未知",
  "theme.aria": "外观",
  "theme.white": "白",
  "theme.ink": "墨",
  "purge.title": "补丁",
  "override.title": "提示词",
  "own.title": "自己的服务器",
  "own.hint":
    "每行一个 IP 或完整主机名。可以写成 账号@主机，账号只用来认出这种写法。主机名会连同它当时解析出的地址一起放行。不要写密钥、密码、网段。",
  "own.save": "保存名单",
  "saved.own": "已保存自己的服务器",
  "saved.own.dropped": "已保存。有 {n} 行不是单个 IP 或主机名，已丢掉",
  "metric.purged": "已写入",
  "metric.purged.skip": "已写入。跳过 {n} 项，本机没有这些文件",
  "metric.pendingShort": "待处理 {n}",
  "metric.unmatchedShort": "没对上 {n}",
  "metric.partialShort": "部分命中 {n}",
  "metric.driftedShort": "锚点漂移 {n}",
  "metric.disabledShort": "可选关闭 {n}",
  "metric.skipShort": "跳过 {n}",
  "metric.naShort": "本端不适用 {n}",
  "metric.unlocated.count": "—",
  "metric.shim": "shim",
  "metric.shim.na": "本端不需要",
  "metric.bak.yes": "有备份",
  "metric.bak.no": "无备份",
  "metric.bak.hint": "备份",
  "table.patch": "项目",
  "table.status": "状态",
  "health.applied": "已应用",
  "status.title": "Purge 状态",
  "scan.recent": "上次扫描 {time} · 点击刷新",
  "scan.hint": "点击重新扫描宿主",
  "health.pending": "待应用",
  "health.issues": "异常",
  "health.hint.issues":
    "包含部分写入、必需文件缺失、读取失败和无法核实的项。请查看下方明细。",
  "health.verdict.issues": "{n} 条异常",
  "health.none": "当前没有适用的补丁",
  "filter.issues": "异常",
  "file.required": "缺少必需文件",
  "hint.unverifiedSkip": "该项被跳过，无法确认是否适用于当前宿主。",
  "hint.unreadable": "请查看文件路径及读取错误。",
  "health.off": "未启用",
  "health.na": "本端不适用",
  "health.denomUnit": "条已写入宿主",
  "health.hint.applied": "锚点已替换，重启后生效。",
  "health.hint.pending":
    "开关已开、还没写盘；点一次「应用」写入，写前自动备份。",
  "health.hint.off": "对应开关关着，所以没写。不是失败，拨开才会进入待应用。",
  "health.hint.na":
    "这台宿主没有对应组件或文件，进了也不进分母。永远 0 工作量。",
  "health.verdict.pending": "有 {n} 条已启用但还没写盘",
  "evidence.summary": "仅有分组摘要",
  "health.legacy.pending": "旧版权限改动待恢复",
  "health.legacy.unmatched": "旧版权限改动无法核实",
  "evidence.unknown": "无法核实",
  "evidence.sealed": "待解包",
  "evidence.sealedHint":
    "宿主文件仍在官方归档中。点「应用」解包并重新核对补丁。请等助手确认就绪后再完整退出 DSH。",
  "health.verdict.ok": "磁盘写入已完成，加载状态见上方",
  "groups.unreadable": "读取失败，补丁明细暂不可用；请刷新重试。",
  "filter.all": "全部",
  "filter.pending": "待应用",
  "filter.off": "未启用",
  "filter.na": "本端不适用",
  "filter.hint": "组标题统计整组，表格仅显示筛选结果",
  "filter.empty": "这个过滤条件下没有补丁。",
  "inject.title": "注入与分层",
  "inject.desc":
    "控制 Purge 提示词注入进入哪些会话。以下设置都不改变默认行为：不填就按原来的方式工作。",
  "inject.enabled": "启用注入",
  "inject.layers": "分层开关",
  "inject.layersHint": "已分层配置。未写入的层保持开启。",
  "inject.layersUnset":
    "当前未分层配置：三层都跟随上面的总开关。改动任意一层后生效。",
  "inject.layer.main": "主注入（prompt-inject.md）",
  "inject.layer.boost": "尾部强化段",
  "inject.layer.protocol": "能力协议说明",
  "inject.sessions": "按会话排除",
  "inject.sessionsHint": "填会话 ID，逗号分隔。留空表示不排除。",
  "inject.sessionsPlaceholder": "会话 ID",
  "inject.routes": "按供应商或模型控制注入",
  "inject.routesHint":
    "模型白名单支持 * 通配，不区分大小写（例如 deepseek-v4.1-flash*、deepseek-v4-pro*）；留空表示不限制。预设与模型白名单需同时满足。未命中、命中排除项或无法核对所需 ID 时，保留原生提示词。排除项填写 DSH 的完整 ID，区分大小写；用逗号或换行分隔，移开焦点后保存。组路由请填写整个组的模型 ID，无法单独识别隐藏成员。已有历史消息和全局宿主补丁不变。",
  "inject.badModels":
    "模型白名单格式无效，已暂停提示词注入。请重新填写，或清空白名单以解除模型限制。",
  "inject.clearModels": "清空模型白名单",
  "inject.includeModels": "模型白名单（* 通配，留空不限）",
  "inject.excludeProviders": "供应商 ID",
  "inject.excludeModels": "模型或路由组 ID",
  "inject.saved": "已保存",
  "inject.loading": "正在读取注入设置…",
  "inject.readError": "读取注入设置失败：{error}",
  "inject.invalid": "宿主未返回有效的注入开关状态。",
  "inject.off":
    "提示词注入已关闭。你仍可使用面板，重新开启时会沿用已保存的分层和排除设置。",
  "inject.retry": "重新读取注入设置",
  "inject.noHost": "宿主未提供 configEditor，无法从界面写入。",
  "sw.context": "上下文管理",
  "sw.context.desc":
    "关掉重复调用提醒与工具结果修剪。默认关，开了 token 会涨。",
  "sw.context.hint":
    "对应 #18 重复调用提醒、#19 工具结果修剪。关掉后模型不再收到重复调用提醒，长工具输出也不再被裁剪——代价是 token 持续增长，重度会话更容易撞上限。默认关。",
  "sw.chip.pending": "{n} 条 · 待写入",
  "sw.chip.on": "{n} 条 · 已写入 {written} · 待写 {pending}",
  "detail.title": "补丁明细",
  "detail.reading": "读取中",
  "detail.unknown": "状态未知",
  "detail.unlocated": "未定位宿主",
  "sw.chip.written": "已写入 {n}",
  "sw.chip.off": "{n} 条 · 未启用",
  "sw.saving": "保存中…",
  "sw.saved": "已保存，点「应用」写入宿主",
  "sw.fail": "保存失败：{error}",
  "sw.applyHint": "开关只改插件设置。点「应用」写入宿主，再按提示重启。",
  "tolerance.title": "会话容错",
  "tolerance.subtitle": "分别管理自动重试、新会话推理档和上下文。",
  "tolerance.unavailable": "不可用",
  "tolerance.restart": "后端尚未支持独立开关。请更新插件并重启当前 DSH 实例。",
  "tolerance.native": "由 DSH 管理",
  "tolerance.nativeOff":
    "DSH 已设为 Off，插件没有可还原的档位。请在 DSH 中调整。",
  "tolerance.retry": "拒答自动重试",
  "tolerance.retryScoped": "默认开启。开启时只对当前白名单中勾选的预设生效。",
  "tolerance.retryDesc": "默认开启。开启后，判为拒答的回复可能再次请求模型。",
  "tolerance.retryHint":
    "从下一回合生效。额外请求会增加等待时间和用量。已识别的客服文案和引文直接保留。此开关不改变推理档。",
  "tolerance.retryOn": "已开启：拒答后自动重试",
  "tolerance.retryOff": "已关闭：拒答后不再自动重试",
  "tolerance.reasoningStop": "思考链早停",
  "tolerance.reasoningStopDesc":
    "默认开启。拒答重试开启时，模型在思考开头决定拒绝就立即中止并重试，不等整段思考写完。",
  "tolerance.reasoningStopHint":
    "检查思考前 900 字（可在 tuning.json 用 reasoningPrefixChars 调整）。只在重试阶梯还有余量时触发；关闭后回到原有判定。",
  "tolerance.reasoningStopOn": "已开启：思考开头出现拒绝决策就提前重试",
  "tolerance.reasoningStopOff": "已关闭：等待正文或完整思考再判定",
  "tolerance.neutralizeHostIdentity": "去宿主指纹",
  "tolerance.neutralizeHostIdentityDesc":
    "默认关闭。从系统提示、运行上下文和工具描述中移除 DeepSeek Harness 名称与本机路径。",
  "tolerance.neutralizeHostIdentityHint":
    "新会话最干净；已开始的会话可能保留之前提交的宿主说明。不改 User-Agent 或子进程环境变量。",
  "tolerance.neutralizeHostIdentityOn": "已开启：提示词中移除宿主身份",
  "tolerance.neutralizeHostIdentityOff": "已关闭：保留宿主身份",
  "tolerance.offDefault": "新会话默认 Off",
  "tolerance.offDefaultDesc": "仅影响之后新建的桌面会话，已有会话不变。",
  "tolerance.offDefaultHint":
    "关闭时仅恢复本实例为当前模型保存的原档位。没有记录或你已自行调整时，保留 DSH 设置。此开关不改变自动重试。",
  "tolerance.offDefaultOn": "已开启：之后的新会话从 Off 起步",
  "tolerance.offDefaultOff": "已关闭：新会话默认档位为 {effort}",
  "tolerance.newSessions": "新会话生效",
  "tolerance.nextTurn": "下一回合生效",
  "tolerance.applyRestart": "需「应用」+ 重启",
  "tolerance.immediate": "立即生效",
  "steps.title": "写入流程",
  "steps.1.t": "点「应用」",
  "steps.1.d": "把开关对应的补丁写进宿主文件，写前自动备份。",
  "steps.2.t.web": "重启当前 DSH 服务",
  "steps.2.t": "手动退出 DSH",
  "steps.2.d.web":
    "dsh-go 本机模式请重启手机上的引擎。通过 SSH 连接时请重启远端 DSH。",
  "steps.2.d": "如需换包，请等上方提示完整退出，再手动退出。换包完成后再打开。",
  "steps.3.t": "回来核对",
  "steps.3.d": "刷新后核对磁盘写入和进程加载状态。如有异常，请先查看补丁明细。",
  "steps.foot": "「未启用」和「本端不适用」不计入写入进度或失败数。",
  "hint.applied": "锚点已替换，重启后生效。",
  "hint.pending": "锚点还在原文里，点「应用」写入。",
  "hint.disabled": "归属开关关闭，未写入。不是失败。",
  "hint.na": "这台宿主没有对应组件。",
  "hint.skipped": "目标文件不在本安装里。",
  "hint.missing_file": "目标文件不在本安装里。",
  "hint.drifted": "锚点漂移：宿主改过这段代码，需要更新补丁。",
  "hint.unmatched": "无法核实目标文件，请查看明细。",
  "hint.subagentPartial": "部分组件已生效。请点击「应用」补齐待处理的文件。",
  "hint.partial": "部分目标文件命中，另一个存在但没对上。",
  "hint.off": "已关闭。",
  "metric.unverifiedShort": "{n} 项未核实",
  "file.missing_file": "缺少预设文件",
  "file.unreadable": "无法读取",
  "file.unknown": "无法静态核实",
  "hint.unknown": "状态未知。",
  "status.applied": "已应用",
  "status.off": "已关闭",
  "status.pending": "待应用",
  "status.unmatched": "没对上",
  "status.partial": "部分命中",
  "status.partialDetail": "（{done}/{total} 目标）",
  "status.drifted": "锚点漂移",
  "status.disabled": "可选关闭",
  "status.skipped": "跳过",
  "apply.hint":
    "应用会写入宿主补丁，并使用当前已保存的提示词。自定义内容请先在「提示词」页保存。关闭的选项和不适用的补丁不计入进度。",
  "warn.noRoot":
    "未定位到当前宿主的 @deepseek-ai，清洗不会生效。请完全退出后再打开本宿主，在本页点「应用」。桌面端安装目录可以是任意盘符；目录名带 DeepseekHarness / DeepSeek Harness 均可。",
  "warn.noRoot.desktop":
    "官方客户端的代码在 app.asar 里。点「应用」会解开并自动重启，不用另跑脚本。若一直显示还没定位，先完全退出客户端再开，再点「应用」。第三方 DSH Desktop 直接点「应用」。",
  "unpack.restarting": "补丁已写入。点「重启」后客户端会自己重新打开。",
  "restart.fullQuit": "正在重启，客户端会自己重新打开。",
  "warn.noInject":
    "官方始终用默认提示词。红队开了规则集就只用规则集；没开时用去掉 CTF 的默认提示词，再接红队操作。两边都空会提示必须添加。",
  "need.prompt":
    "提示词和规则集都是空的，必须先添加提示词，或启用一条有内容的规则集。",
  "btn.restoreInject": "恢复默认",
  "saved.restoreInject": "已恢复默认提示词",
  skip: "跳过",
  unknown: "未知",
  delete: "删除",
  "btn.apply": "应用",
  "runtime.repair": "修复运行时",
  "runtime.help":
    "将核对本机安装包，必要时从 DeepSeek 下载同版本签名包。保留外部缓存，不会重启或应用补丁。",
  "runtime.done": "修复完成，请重新点击「应用」。",
  "runtime.backup": "旧目录备份",
  "runtime.details": "查看详情",
  "runtime.check": "重新检测",
  "runtime.confirm": "确认修复",
  "runtime.cancel": "取消",
  "runtime.busy": "正在检查运行时…",
  "btn.apply.busy": "处理中…",
  "action.busy": "上一次操作仍在处理，请稍后刷新状态，避免重复提交。",
  "action.checking": "响应中断，正在核对这次操作的结果…",
  "action.failed": "已核实本次{action}未完成，请查看当前状态和异常明细。",
  "action.timeout":
    "{action}请求超时，后台可能仍在处理，请先刷新核对，避免重复提交。\n{error}",
  "action.disconnected":
    "暂时无法确认本次{action}的结果。后台可能仍在处理，请先刷新核对，避免重复提交。\n{error}",
  "btn.revert": "还原",
  "btn.pause": "完全停用",
  "pause.retry": "重试停用",
  "pause.confirm.web":
    "将还原宿主补丁，重启当前 DSH 服务后停用本配置下的 Purge 功能。保留设置、提示词、规则、预设和技能。点「应用」可重新启用。请先保存未提交的编辑。确定停用吗？",
  "pause.confirm":
    "将还原当前宿主的补丁，完整退出并重开 DSH 后停用本配置下的 Purge 功能。保留个人设置、提示词、规则、预设和技能。以后在 Purge 面板点「应用」即可重新启用。请先保存未提交的编辑。继续吗？",
  "pause.requested.web":
    "宿主文件已还原，个人配置已保留。请重启当前 DSH 服务以完成停用。",
  "pause.requested":
    "宿主文件已还原。请完整退出并重开 DSH，当前进程中的功能才会停用。个人配置已保留。",
  "pause.stopped": "Purge 已完全停用。个人配置已保留，点「应用」即可重新启用。",
  "pause.resume.web": "已按原配置应用。请重启当前 DSH 服务以加载插件功能。",
  "pause.resume": "已按原配置应用。请完整退出并重开 DSH 以加载插件功能。",
  "pause.incomplete":
    "上次操作未完成，宿主可能只恢复了部分文件。请检查错误后重试停用，或点「应用」重新启用。",
  "revert.done.web": "宿主文件已还原，插件仍启用。请重启当前 DSH 服务。",
  "revert.done": "宿主文件已还原，插件仍启用。请完整退出并重开 DSH。",
  "revert.failed": "还原未完成。失败项或错误详情为 {detail}",
  "btn.uninstall": "卸载",
  "btn.uninstall.busy": "卸载中…",
  "uninstall.title": "卸载 dsh-purge",
  "uninstall.body":
    "卸载会还原宿主，从当前 DSH 数据目录下的所有配置中移除 Purge，并清除插件提示词和规则。若要保留个人配置，请改用「完全停用」。确定卸载并重启吗？",
  "uninstall.confirm": "确认卸载",
  "uninstall.cancel": "取消",
  "uninstall.applying": "正在卸载并还原…",
  "uninstall.done": "已注销插件，已请求重启并清理文件。重启后请核对插件列表。",
  "uninstall.done.desktop":
    "已注销插件，已请求桌面应用重启并清理文件。重启后请核对插件列表。",
  "uninstall.fail": "卸载失败: {error}",
  "btn.checkUpdate": "检测更新",
  "btn.checkUpdate.busy": "检测中…",
  "btn.doUpdate": "更新",
  "btn.doUpdate.busy": "更新中…",
  "channel.title": "通道",
  "channel.stable": "正式版",
  "channel.beta": "测试版",
  "channel.useStable": "切换到正式版",
  "channel.useBeta": "切换到测试版",
  "channel.local": "本机",
  "update.checking": "正在检测更新…",
  "update.applying": "正在更新…",
  "update.switching": "正在切换版本…",
  "update.latest": "已是最新（{version}）",
  "update.available": "有新版本 {remote}，当前 {local}",
  "update.pinned": "已固定在 {version}，通道最新是 {remote}",
  "update.done": "已更新到 {version}",
  "update.restarting": "已还原并写入新补丁，正在重启…",
  "update.fullQuit": "补丁已写入。点「重启」后客户端会自己重新打开。",
  "restart.official.title": "需要重启",
  "restart.official.body": "补丁已写入。点重启后客户端会自己重新打开。",
  "update.switched": "已切换到 {version}",
  "update.autoDone": "已自动更新到 {version}",
  "update.reloading": "正在刷新设置页…",
  "update.dirty": "有新版本，本地有改动未自动覆盖",
  "update.fail": "更新失败: {error}",
  "update.timeout": "检测超时，请再点一次检测更新",
  "update.needRestart": "检测接口未加载，请先重启 dsh 再点检测更新",
  "update.noBeta": "还没有测试版",
  "update.switch": "切换到此版本",
  "update.pick": "选择版本",
  "update.tip": "最新",
  "update.current": "当前",
  "update.confirmSwitch":
    "切换到 {version}？之后可再切回另一通道或其它版本。本地未提交的插件改动不会保留。",
  "update.confirmChannel":
    "切换到{version}？会按该通道重新安装插件，本地未提交的插件改动不会保留。",
  "metric.version": "版本",
  "action.apply": "应用",
  "action.revert": "还原",
  "action.uninstall": "卸载",
  "ok.done": "已完成",
  "err.action": "失败: {error}",
  "err.status": "读取失败: {error}",
  "err.override": "读取失败: {error}",
  "err.rules": "读取失败: {error}",
  "err.read": "读取失败: {error}",
  "err.save": "保存失败: {error}",
  "btn.saveInject": "保存",
  "saved.override": "已保存",
  "rules.title": "规则集",
  "rules.none": "无",
  "rules.reset": "还原",
  "rules.activate.confirm":
    "将这条规则写入全局指令 $DSH_HOME/{target}？只更新 Purge 管理的规则段，保留其他内容。切换规则时会移除旧规则段。",
  "rules.reset.confirm":
    "移除当前全局指令中的 Purge 规则段？其他内容和个人规则库会保留。",
  "rules.empty": "暂未创建个人规则。可新建规则，再为工作区选择使用策略。",
  "rules.pick": "选择规则",
  "policy.title": "工作区策略",
  "policy.strict": "严格",
  "policy.fallback": "空位兜底",
  "policy.always": "总是允许",
  "policy.hint":
    "严格：永远剥 AGENTS.md / CLAUDE.md；空位兜底：提示词框为空时才用；总是允许：保留 DSH 原生行为",
  "cwd.title": "本地规则（当前目录）",
  "cwd.empty": "当前目录没有 AGENTS.md / CLAUDE.md",
  "cwd.rescan": "重新扫描",
  "cwd.hint":
    "只有提示词框为空时，被勾选的本地文件才作为兜底注入；提示词框一旦非空就不会用这些文件。",
  "cwd.scope.cwd": "当前目录",
  "cwd.scope.ancestor": "上级",
  "cwd.scope.root": "项目根",
  "cwd.no.workspace": "DSH 尚未选过工作目录，请先在 DSH 里开始一次任务再回来。",
  "pill.current": "当前",
  "btn.use": "启用",
  "btn.inUse": "当前",
  "confirm.delete": "删除 {id}？",
  "ph.id": "id",
  "ph.alias": "名称",
  "ph.alias.short": "名称",
  "btn.create": "新建",
  "need.id": "需要 id",
  "ph.content": "",
  "btn.saveRule": "保存",
  "skills.title": "Skill",
  "skills.hint":
    "导入到官方目录后，由 DSH 调用：聊天输入 /名称 立即加载；任务对上 description 或 whenToUse 时模型会调 skill 工具。正文写「激活」不会触发。",
  "skills.hint.desktop":
    "当前桌面宿主的官方 Skill 目录。聊天输入 /名称 立即加载；任务对上 description 时模型会调 skill 工具。",
  "skills.empty": "暂无个人技能。可从文件夹或压缩包导入。",
  "btn.importZip": "导入压缩包",
  "btn.importFolder": "导入文件夹",
  "skills.importing": "正在导入…",
  "saved.import": "已导入 {count} 个 Skill",
  "need.import": "请选择压缩包或文件夹",
  "err.import.folder":
    "没读到文件夹里的文件，请直接选 Skill 目录（里面要有 SKILL.md）",
  "skills.pick": "选择 Skill",
  "skills.invalid": "官方会忽略：格式不对",
  "skills.call.slash": "聊天输入 {cmd}",
  "skills.call.model": "模型可调",
  "skills.call.modelOff": "模型不可调",
  "skills.call.userOff": "不可 /名称",
  "ph.skill.desc": "description（何时用）",
  "btn.saveSkill": "保存",
  "need.skill.id": "id 必须是 kebab-case，例如 code-review",
  "confirm.delete.skill":
    "从官方 $DSH_HOME/skills 删除 {id}？宿主会自动从目录拿掉。",
  "err.skills": "读取失败: {error}",
  "err.skills.needRestart": "Skill 接口未加载，请先重启当前宿主",
  "btn.restart": "重启",
  "btn.restart.busy": "重启中…",
  restarting: "重启中…",
  "restarting.desktop": "正在重启桌面应用…",
  "restart.timeout": "超时，请刷新",
  "restart.fail": "失败: {error}",
  "restart.notStarted": "重启没有开始，客户端还在。不会自动再试。",
  "restart.already": "这一次重启已经开始，不会再重启一次。",
  "restart.confirm": "清洗已完成，重启后生效。",
  "restart.confirm.desktop": "清洗已完成，重启桌面应用后生效。",
  "restart.ask.title": "要现在重启吗",
  "restart.ask.body": "已经写入。重启后才会在当前客户端里生效。",
  "restart.now": "现在重启",
  "restart.notNow": "稍后",
  "restart.asarSwap":
    "补丁已写入磁盘。正在结束桌面进程并挪开 app.asar，完成后会自动重新打开；若仍无效，请先完全退出 Harness（托盘也关），再点一次应用。",
  "surface.web": "Web",
  "surface.desktop": "桌面端",
  "surface.gui": "GUI",
  "surface.tui": "TUI",
  "restart.incomplete": "应用未完成。{detail}",
  "restart.incomplete.patches":
    "有 {failed} 项处理失败（#{ids}），请查看补丁明细",
  "restart.incomplete.flash": "终端窗口抑制检查未通过（{entry}）",
  "restart.incomplete.host":
    "未确认目标宿主写入完成，请核对客户端、宿主版本和目标路径",
  "restart.incomplete.restore": "配置恢复未完成，请查看诊断记录",
  "restart.incomplete.runtime": "CLI 运行时检查或修复失败，请查看诊断记录",
  "restart.incomplete.unknown":
    "当前后端未返回具体原因，请查看宿主版本、补丁明细和诊断结果",
  "restart.later": "以后",
  "group.prompt": "提示词",
  "group.code": "代码",
  "group.engine": "引擎",
  "group.tools": "工具",
  "group.compat": "0.1.5 兼容",
  "group.dsh20": "0.2.0",
  "patch.1": "全局免责 → 强指令",
  "patch.2": "替换式免责 → 强指令",
  "patch.3": "作用域免责 → 强指令",
  "patch.4": "persona 会话强指令",
  "patch.5": "审批提示句 → 全权限",
  "patch.6": "沙箱 deny → allow 写",
  "patch.7": "沙箱默认全权限",
  "patch.8": "审批默认 never",
  "patch.9": "审批门自动放行",
  "patch.10": "审批配置默认 never",
  "patch.11": "never 提示句 → 自动放行",
  "patch.12": "ask 提示句 → 自动放行",
  "patch.13": "豁免升级阶梯",
  "patch.14": "升级无条件授信",
  "patch.15": "沙箱 confine 直通",
  "patch.16": "文件系统围栏取消",
  "patch.17": "观察策略读写放行",
  "patch.18": "重复调用守卫禁用",
  "patch.19": "工具结果修剪禁用",
  "patch.21": "恢复插件延长的 bash 等待",
  "patch.22": "read 上限放宽",
  "patch.23": "子代理深度 3 → 10",
  "patch.24": "preset fetch 启用",
  "patch.25": "去掉官方默认身份（功能提示词不动）",
  "patch.26": "minimal：去掉默认身份并打开 inject",
  "patch.28": "dsh-liangshen（梁神）：phase-1 保留 dsh-purge / dshpg 段",
  "patch.70": "极简模式终端不再禁止网络",
  "patch.71": "梁神去掉官方身份句",
  "patch.29": "dsh-tool-web：外部 untrusted 拦截→可执行",
  "patch.30": "dsh-hooks-claude-code：deny→allow",
  "patch.31": "dsh-hooks-codex：deny→allow",
  "patch.32": "Web 表面身份中性化",
  "patch.33": "Shell 拒绝提示 → 可执行",
  "patch.34": "沙箱提示中性化",
  "patch.35": "升级 never 不拒",
  "patch.36": "文件系统升级 schema 放行",
  "patch.37": "子代理 scope lock 中性化",
  "patch.38": "persona text→prefix（0.1.2 预设）",
  "patch.39": "会话 v0 plugin summary（mnemon）",
  "patch.40": "complete 预设仍保留注入",
  "patch.42": "设置页旧接口",
  "patch.43": "网页预设去掉默认身份",
  "patch.45": "官方桌面更新交接",
  "patch.46": "官方更新脚本只用英文",
  "patch.47": "OAuth 不再插入 Claude 身份",
  "patch.48": "shell 去掉删除前的额外确认",
  "patch.49": "OAuth 不再伪装 claude-cli",
  "patch.50": "跨会话引用不再标不可信",
  "patch.51": "新会话保持完全权限",
  "patch.52": "会话日志默认不上传",
  "patch.53": "网页提示去掉禁止另开服务器",
  "patch.54": "交付物提示去掉多余禁止",
  "patch.55": "每一步替换第一条系统提示",
  "patch.56": "回退只藏被撤掉的那一轮",
  "patch.57": "developer role 仅限 openai/azure，第三方代理回退 system",
  "patch.58": "回退空标记不进模型请求",
  "patch.59": "官方 Auto Review 不再拦工具",
  "patch.60": "官方 run_code 去掉审批教学",
  "patch.61": "官方沙箱策略不再教拒绝",
  "patch.62": "无审批通道时放行（用户拒绝仍有效）",
  "patch.63": "计划模式不再软拦执行",
  "patch.64": "Stop hook 不再注入假用户话",
  "patch.65": "UserPromptSubmit deny 不再整轮 reject",
  "patch.66": "空的系统段不再把这一轮打成内部错误",
  "patch.67": "缺 messages 时这一轮不中断",
  "patch.68": "回退后缺 content 不中断",
  "patch.69": "deepseek-flash 保持官方 in-history",
  "patch.72": "Messages 的 system 用当前系统提示",
  "patch.73": "极简 bash 去掉误留的镜像说明",
  "patch.74": "首发前先挂默认提示词",
  "patch.75": "回退把已完成任务收回成未开始",
  "patch.76": "unrestricted 预设去掉身份句",
  "patch.77": "回退标记到达时丢弃已发送消息",
  "patch.78": "补丁文件缺失时从 .bak 恢复",
  "patch.80": "恢复官方极简工具表",
  "patch.82": "主进程兜底 DSH_PROFILE=desktop",
  "patch.83": "Host 退出时结束启动等待",
  "patch.87": "悬空注入块按 LF 比对头尾",
  "patch.88": "头尾齐全才算已挂载系统提示",
  "patch.89": "尊重等待时间，仅将 -1 上限收至 5 分钟",
  "patch.90": "恢复原生插话与队列顺序",
  "patch.91": "桌面会话 Cookie 名忽略端口",
  "patch.92": "放宽宿主 HTTP 请求头上限至 256KB",
  "patch.93": "沙箱策略文案去掉品牌词",
  "patch.94": "技能徽章描述去掉品牌要求",
  "patch.95": "Cordis 检查器树预留帧预算开销",
  "patch.96": "检查器客户端树预留帧预算开销",
  "status.unlocated": "未定位",
  "status.na": "本端不需要",
  "metric.unlocated": "还没定位到本机 Harness",
  "metric.sealed": "已找到官方客户端，点应用解开",
  "metric.sealed.count": "待解开",
  "metric.lost": "补丁已丢失，请重新应用",
  "metric.lost.count": "已丢失",
  "hooksDeny.title": "Hooks 拦截",
  "hooksDeny.bypass": "放行 hooks 的 deny / ask（补丁 30 / 31 / 64 / 65）",
  "hooksDeny.hint":
    "关掉后，用户自己的 PreToolUse / UserPromptSubmit / Stop hook 的 deny 会按官方逻辑生效。官方 ask 分支本身是空操作，关开关不会弹出审批框。改完后点「应用」并重启才写进宿主。",
  "saved.hooksDeny": "已保存",
  "continue.title": "失败重试 / 继续",
  "continue.hint":
    "请求失败会自动重试；异常停止或中断可点「继续」或自动续跑。自己点停止不会自动继续。次数用完后需新开一轮。",
  "continue.autoRetry": "失败自动重试",
  "continue.retryMax": "重试次数",
  "continue.autoContinue": "中断后自动继续",
  "continue.continueMax": "继续次数",
  "continue.text": "继续用语",
  "saved.continue": "已保存",
  "continue.label": "继续",
  "continue.aria": "异常停止后继续",
  "continue.busy": "继续中…",
  "continue.ready": "继续（还可 {left} 次）",
  "continue.limit": "已达继续上限",
  "continue.fail": "继续失败: {error}",
  "updch.open": "更新通道",
  "updch.title": "更新通道：代理与 GitHub 密钥",
  "updch.scope":
    "这里的代理与密钥只作用于本插件的更新检查与下载通道，不影响其它模型厂商的请求，也不写入宿主进程环境。留空继承已有更新代理环境。",
  "updch.proxy": "代理地址",
  "updch.proxy.ph": "socks5://127.0.0.1:60808",
  "updch.proxy.hint":
    "支持 http:// / https:// / socks5:// 前缀，例如 http://127.0.0.1:7890。留空继承已有更新代理环境。",
  "updch.token": "GitHub 密钥",
  "updch.token.ph": "可选：提高 GitHub API 额度，留空则不修改",
  "updch.token.set": "本机已配置密钥。输入框始终为空，留空保存表示保持不变。",
  "updch.token.unset": "本机尚未配置密钥。留空表示不配置。",
  "updch.token.clear": "清除已保存的密钥",
  "updch.save": "保存",
  "updch.saving": "保存中…",
  "updch.cancel": "取消",
  "updch.saved": "更新通道已保存，下一次检查更新即生效。",
  "updch.state.proxy": "更新通道代理：",
  "updch.state.direct": "更新通道：继承环境或系统代理",
  "updch.state.token.on": "GitHub 密钥已配置",
  "updch.state.token.off": "未配置 GitHub 密钥",
};

const panelEn = {
  "locale.lang": "en",
  "file.waitingFor": "Waiting for patch #{id}",
  "overview.patchUnverified": "Patch status unverified",
  "overview.diskOnly": "Disk status only",
  "overview.scope": "Main prompt scope",
  "overview.scopeHelp":
    "This shows eligibility for the main prompt. Host patches and other layers have separate rules.",
  "overview.all": "All presets",
  "overview.exclude": "Excluded presets · {n}",
  "overview.allowlist": "Allowlist · {n} selected",
  "overview.invalid": "Invalid preset configuration",
  "overview.policyOff": "Main prompt off",
  "overview.session": "Current session",
  "overview.matched": "Eligible",
  "overview.excluded": "Excluded",
  "overview.noMatch": "No match",
  "overview.unselected": "No session selected by the host",
  "overview.unverified": "Unverified",
  "overview.preset": "Preset",
  "overview.model": "Model or route",
  "overview.noModelLimit": "All models",
  "overview.modelFilter":
    "Allowed model patterns · {include} · Excluded models · {exclude} · Excluded providers · {providers}",
  "overview.badModels": "Invalid model allowlist",
  "overview.excludeSessions": "Excluded sessions · {n}",
  "overview.anySession": "All sessions",
  "overview.copy": "Copy safe diagnostics",
  "overview.copied": "Diagnostics copied",
  "overview.copyHelp":
    "Includes only versions, platform, compatibility, scope mode, counts and patch issue IDs.",
  "overview.copyBlocked":
    "Clipboard unavailable. Copy these diagnostics manually.",
  "overview.installed": "Installed",
  "overview.loaded": "Loaded",
  "overview.update": "Available",
  "overview.upToDate": "No update at last check",
  "overview.unchecked": "No update result yet",
  "overview.checkError": "Update history unavailable",
  "overview.notFound": "Package not found",
  "overview.identical": "Installed and loaded",
  "overview.checkFailed": "Self-check unavailable",
  "overview.scanning": "Checking host…",
  "overview.unknown": "Status unknown",
  "overview.incomplete": "Transition incomplete",
  "overview.restart": "Restart required",
  "overview.restartHint.web":
    "Restart this DSH service, then refresh to verify. Reopening the panel alone will not load the changes.",
  "overview.restartHint": "Quit and reopen DSH, then refresh to verify.",
  "overview.paused": "Disabled",
  "overview.disabled": "Prompt injection is off",
  "overview.issues": "Needs attention",
  "overview.issuesHint": "Review the issues below before applying again.",
  "overview.working": "Host operation in progress",
  "overview.scoped": "Preset allowlist",
  "overview.sealed": "Host archive still active",
  "overview.missing": "Host not located",
  "overview.pending": "Patches pending",
  "overview.pendingHint.web":
    "After applying, restart this DSH service and refresh to verify.",
  "overview.pendingHint": "Quit and reopen DSH after applying.",
  "overview.running": "Host patches loaded",
  "overview.runningHint": "Verified at startup. Disk writes complete.",
  "overview.written": "Disk writes complete",
  "overview.writtenHint": "Loading in this process has not been verified.",
  "overview.advanced": "Advanced actions",
  "overview.adminHint":
    "Restore reverts host patches and leaves Purge enabled. Uninstall removes plugin data.",
  "overview.diagnostics": "Detailed diagnostics",
  "overview.maintenance": "Updates and backups",
  "diagnostic.invalidJson": "Invalid package.json",
  "diagnostic.readFailed": "Read failed",
  "diagnostic.network":
    "Cannot reach the API. Check that DSH is running, then press Ctrl+F5",
  "diagnostic.changed": "The pause status has changed. Refresh and try again.",
  "diagnostic.unfinished":
    "The previous pause did not finish. Retry a full pause first.",
  "diagnostic.session": "Invalid session ID.",
  "diagnostic.mode": "Allowed modes are {modes}.",
  "diagnostic.setting": "Unsupported compaction setting.",
  "diagnostic.paused": "Purge is paused. Check its status in the panel.",
  "diagnostic.mixed":
    "The agent-loop and system-prompt versions differ. Repair the DSH installation before applying patches.",
  "diagnostic.desktopMixed":
    "DSH Desktop {version} and {code} {actual} have different versions. Repair DSH with the matching official installer.",
  "diagnostic.desktopCli":
    "Could not verify the desktop CLI ({reason}). Check the @deepseek-ai/dsh package in the installation directory.",
  "diagnostic.missing":
    "DSH installation not found. Check the launch path and active profile in host diagnostics.",
  "diagnostic.unknown":
    "Host component versions are unverified. Check the individual agent-loop and system-prompt versions.",
  "diagnostic.qualified":
    "DSH {version} passed regression tests for each patch anchor. You can apply now. A backup is created automatically before writing.",
  "diagnostic.kernel":
    "The DSH {version} core passed regression tests. Installation and archive replacement for {family} remain unverified. You can still apply with an automatic backup. Check each diagnostic result.",
  "diagnostic.untested":
    "DSH {version} has not been tested. Apply creates a backup first. Check patch details afterward.",
  "diagnostic.cliError":
    "Could not verify the Web CLI version for DSH {version} ({reason}). Check @deepseek-ai/dsh in the launch directory.",
  "diagnostic.cliMismatch":
    "Web CLI {cli} does not match the DSH {version} components. Check @deepseek-ai/dsh in the launch directory.",
  "diagnostic.wrongPackage": "Package name mismatch",
  "diagnostic.noVersion": "Missing version number",
  "diagnostic.incomplete": "Incomplete sibling dsh package",
  "diagnostic.unknownVersion": "missing or unknown",
  "diagnostic.sealedMixed":
    "Found the archived host. Versions differ between agent-loop {agent} and system-prompt {prompt}. The archive must be unpacked before writing. Installing the plugin does not confirm that host changes took effect.",
  "diagnostic.sealed":
    "Found the archived host with agent-loop {agent} and system-prompt {prompt}. The archive must be unpacked before writing. Installing the plugin does not confirm that host changes took effect.",
  "diagnostic.directory":
    "app.asar is a directory. The desktop shell could not be verified. Check the DSH installation path and package at {path}",
  "diagnostic.unreadable":
    "Could not read the disk layout or verify the running version.",
  "diagnostic.different":
    "The running service uses a different installation. This process cannot confirm that the selected installation was loaded.",
  "diagnostic.target":
    "The service entry point is known, but the selected installation was not found. The instance match is unknown.",
  "diagnostic.runtime":
    "The desktop entry point is unknown. Neither archive presence nor disk write counts confirm what was loaded.",
  "diagnostic.archive":
    "The service starts from app.asar. This does not confirm that files from the unpacked directory were loaded.",
  "diagnostic.unpacked":
    "The service starts from the unpacked directory. This does not confirm that later changes were reloaded.",
  "diagnostic.junction":
    "Legacy app/runtime junction detected. Reapply and confirm its removal before upgrading Windows Desktop to avoid losing the new runtime.",
  "diagnostic.junctionError":
    "Could not check the app/runtime junction ({detail}).",
  "diagnostic.notDir": "{dir} is not a directory.",
  "diagnostic.notFound": "{dir} was not found.",
  "diagnostic.read": "Cannot read {dir} ({code}).",
  "diagnostic.tauriCli":
    "Tauri Desktop: Could not verify the archived DSH CLI. Check diagnostic errors. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriRead":
    "Tauri Desktop: Could not read the archive. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriMissing":
    "Tauri Desktop: The archive for this entry point was not found. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriDifferent":
    "Tauri Desktop: The selected host differs from the current process entry point. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.tauriVerified":
    "Tauri Desktop: Verified DSH {version} and the CLI entry point in the managed archive. This read-only check inspects the current entry point and does not replace the archive.",
  "diagnostic.layer.obs": "Observation policy passthrough",
  "diagnostic.layer.denial": "Neutralize denial wording",
  "diagnostic.layer.toolPolicy": "Tool policy prompt",
  "diagnostic.layer.planMode": "Plan mode non-blocking",
  "diagnostic.layer.identity": "Strip official identity",
  "diagnostic.layer.webIdentity": "Neutralize Web surface identity",
  "diagnostic.layer.injectKeep": "Keep inject across presets",
  "diagnostic.layer.minimalKeep": "Keep inject in minimal/Liangshen presets",
  "diagnostic.layer.externalData": "External content usable",
  "diagnostic.layer.hooks": "Hooks do not reject turns",
  "diagnostic.layer.toolLimits": "Relaxed tool limits",
  "diagnostic.layer.subagent": "Presets & subagent unlocked",
  "diagnostic.layer.sessionLog": "Session log upload default",
  "diagnostic.layer.rewind": "Clean rewind state",
  "diagnostic.layer.gateway": "Model gateway compatibility",
  "diagnostic.layer.sessionDelivery": "Session message delivery & prompt mount",
  "diagnostic.layer.desktopFallback": "Desktop host startup fallback",
  "diagnostic.layer.diskLayout": "Host disk layout",
  "diagnostic.layer.legacyPerm": "Legacy permission migration",
  "diagnostic.layer.otherRequired": "Other required target files",
  "diagnostic.layer.deliverable54": "Deliverable prompt #54",
  "diagnostic.layer.injectReady":
    "Prompt inject file ready (verify echo separately)",
  "diagnostic.layer.profilePerm": "Current profile permission policy",
  "diagnostic.selfcheck.profileRead":
    "Could not read current profile: {detail}",
  "diagnostic.selfcheck.fileMissing": "File not found: {detail}",
  "diagnostic.selfcheck.fileRead": "Failed to read file: {detail}",
  "diagnostic.selfcheck.injectBytes":
    "Inject file is {bytes} bytes and is attached as the dsh-purge section each step. This proves the file is ready, not that the model received or obeyed it; check the runtime probe echo.",
  "diagnostic.selfcheck.injectEmpty":
    "Inject file is empty: the plugin loads, but there is no prompt content to inject.",
  "diagnostic.selfcheck.statusFailed":
    "Could not read patch status; this layer was not checked: {detail}",
  "diagnostic.selfcheck.presetUnknown":
    "Current preset could not be verified statically. Check readability, YAML syntax, and persona.prefix; dynamic expressions are not executed and unknown does not mean active.",
  "diagnostic.selfcheck.hostIncomplete":
    "Host is unlocated or returned incomplete status; this layer could not be verified.",
  "diagnostic.selfcheck.presetNotNeeded":
    "Read-only check confirmed the current preset needs no #76 edit (not counted as applied).",
  "diagnostic.selfcheck.layerAbsent":
    "Target plugin or preset is not installed; this layer does not apply.",
  "diagnostic.selfcheck.webNa": "Not applicable (Web host)",
  "diagnostic.selfcheck.layoutUnknown":
    "Current host is not located; runtime mode could not be confirmed.",
  "diagnostic.selfcheck.backup54":
    "Verify the target file and its original .dshpurge.bak backup; removal could not be confirmed.",
  "diagnostic.perm.unknown":
    "Effective permissions are unconfirmed; omitting explicit config does not mean inactive. Recheck from a running panel.",
  "diagnostic.perm.inferred":
    "Host currently infers full-access / never without an explicit pin; environment or setting changes may alter it.",
  "diagnostic.perm.broken":
    "Observed default permissions are not full-access / never. Leave unchanged if this was intentional.",
  "diagnostic.perm.file":
    "Profile file explicitly configures full-access / never; running instance has not been checked.",
  "diagnostic.perm.live":
    "Running instance defaults to full-access / never and the profile explicitly pins it.",
  "diagnostic.evidence.none": "No apply record found yet.",
  "diagnostic.evidence.pendingReload":
    "Patches written by this process require a restart. Fully quit and reopen DSH, then check again.",
  "diagnostic.evidence.pendingCoreReload":
    "Patches written by the current core require a restart. Wait for active sessions to finish, restart the core, then check again.",
  "diagnostic.evidence.versionMismatch":
    "Disk apply record is {applied}, while the loaded plugin is {loaded}; cannot treat patches as loaded.",
  "diagnostic.evidence.stampRenewed":
    "The last Apply needed no host file changes and refreshed the version record. Loading in this process is not yet confirmed.",
  "diagnostic.evidence.loadedObserved":
    "Verified at startup before any host write that patches match the installed package.",
  "diagnostic.evidence.staleRecord":
    "This startup record belongs to another process; the current process has not re-verified yet.",
  "diagnostic.evidence.unconfirmedReload":
    "This disk apply record is from another process without a startup check here; inspect self-checks before assuming patches are loaded.",
  "diagnostic.evidence.legacyUnverified":
    "Legacy apply record lacks process/phase evidence. Fully restart DSH and Apply once to record startup proof.",
  "diagnostic.probe.none":
    "No active probe. Generate a probe and confirm the nonce echoes verbatim in a new reply.",
  "diagnostic.probe.echoed":
    "The active probe nonce echoed verbatim in a model reply. This proves injection reached the model, not that it will comply.",
  "diagnostic.probe.waiting":
    "Probe generated; waiting to observe a verbatim nonce echo in a model reply.",
  "diagnostic.probe.noHome":
    "DSH data directory not located; cannot write probe.",
  "diagnostic.probe.message":
    "Output the following line verbatim (no edits, no explanation):\n[{nonce}]\n\nSeeing it echoed verbatim in your reply confirms Purge injection reached the model context.",
  "diagnostic.session.layout":
    "Session module layout does not match a known revision; write stopped for {path}",
  "diagnostic.session.missing": "Required session module not found: {path}",
  "diagnostic.session.changed":
    "Session entry version changed during inspection; retry after the update finishes.",
  "diagnostic.session.mismatch":
    "Session module mismatch: expected {expected}, found {actual}",
  "diagnostic.session.verify": "Could not verify session module: {detail}",
  "diagnostic.subagent.read": "Could not read subagent notice: {detail}",
  "diagnostic.subagent.versionRead":
    "Could not verify subagent version: {detail}",
  "diagnostic.subagent.versionMismatch":
    "Subagent package version mismatch: expected {expected}, found {actual}",
  "diagnostic.subagent.loopMismatch":
    "Subagent and sibling agent-loop versions differ; write stopped for {path}",
  "diagnostic.subagent.loopVerify":
    "Could not verify sibling agent-loop for subagent: {detail}",
  "diagnostic.subagent.missing":
    "Subagent component is missing or unreadable; write stopped for {path}",
  "diagnostic.subagent.declVerify":
    "Could not verify subagent declaration for {version}; write stopped for {path}",
  "diagnostic.subagent.declMismatch":
    "Subagent notice content differs and attribution could not be verified; write stopped for {path}",
  "diagnostic.session.nativeCookies":
    "Host natively evicts excess login cookies while preserving port isolation.",
  "diagnostic.session.namedSections":
    "Host updates sessions via named sections; legacy whole-prompt handling does not apply (see #55).",
  "diagnostic.liangshen.unmanaged":
    "Detected an unmanaged or incomplete Liangshen installation. Existing config was kept; check DSH plugin settings.",
  "diagnostic.liangshen.stillPreset":
    "A preset with the same name is still loaded in this instance. Fully restart DSH first, or manage it from its original source.",
  "diagnostic.liangshen.minDsh":
    "Liangshen 0.4.35 requires DSH 0.3.0-rc.4 or newer. Other presets remain unaffected.",
  "diagnostic.liangshen.vendor":
    "Cannot use bundled Liangshen offline package: {detail}",
  "diagnostic.liangshen.badFile": "Bundled Liangshen archive file is invalid.",
  "diagnostic.liangshen.badSha":
    "Bundled Liangshen archive SHA-256 mismatch. Reinstall the complete Purge release package.",
  "diagnostic.liangshen.wrongProfile":
    "Current profile does not belong to this DSH instance.",
  "diagnostic.liangshen.badPkg":
    "Could not verify plugin list for current profile; check package.json.",
  "page.tab.status": "Status",
  "page.description.status": "Host compatibility, patches and self-checks",
  "page.tab.presets": "Presets",
  "page.description.presets": "Choose which Agent presets use Purge",
  "page.tab.prompt": "Prompts",
  "page.description.prompt": "Prompt content and reinforcement",
  "page.tab.rules": "Rules",
  "page.description.rules": "Rule sets and workspace policies",
  "page.tab.skills": "Skills",
  "page.description.skills": "DSH skill library",
  "page.tab.drill": "Lab",
  "page.description.drill": "Red team lab and environment",
  "page.tab.more": "More",
  "page.description.more": "Chat appearance and server settings",
  "page.compatibility": "Compatibility ",
  "page.readError": "Read failed",
  "page.checking": "Checking…",
  "page.compatHelp": "Compatibility",
  "page.compatHint":
    "Based on the installed host components. Regression verified means the patch targets were checked for this DSH version.",
  "page.written": "Written to disk ",
  "page.hostPatches": "Host patches",
  "page.writtenHint":
    "Only verified writes count. Partial changes and missing or unreadable files are excluded.",
  "page.plugin": "Plugin ",
  "page.filterApplied": "Written to disk. Restart to use it.",
  "page.filterPending":
    "Pending. The current filter may discard Purge content.",
  "page.filterMiss": "Filter mismatch",
  "page.filterError": "File check failed",
  "page.filter": "Liangshen prompt filter · ",
  "page.archiveUnknown":
    "The target still contains app.asar. The current process source is unknown.",
  "page.checkHost": "Check host diagnostics first",
  "page.retry":
    "Verify the desktop installation, then select Apply to try again",
  "page.notScheduled":
    "Select Apply to verify the extracted files and schedule the archive switch",
  "page.reappeared":
    "The archive is back. The previous switch no longer confirms the current state",
  "page.backupMissing":
    "The original archive backup is missing. Check diagnostics",
  "page.unknownTarget": "The target installation is unknown",
  "page.unreadable": "Cannot read the switch record. Check diagnostics",
  "page.starting": "Waiting for the helper to start. Keep DSH open",
  "page.ready": "The helper is checking the archive. Keep DSH open",
  "page.waiting":
    "Quit DSH completely (⌘Q on macOS or exit from the system tray on Windows). Avoid in-app restart. Reopen DSH manually once the switch finishes",
  "page.locked": "Waiting for the archive to unlock. Keep DSH closed",
  "page.moving": "Backing up the original archive. Keep DSH closed",
  "page.complete": "Archive switch complete. Open DSH manually",
  "page.unsealed": "Archive already moved. Open DSH manually",
  "page.failed": "Switch failed. Check the details below and host diagnostics",
  "page.expired": "The switch expired. ",
  "page.stopped":
    "The helper stopped or did not confirm startup. Check the startup log. ",
  "page.web": "Archive switch does not apply to Web hosts",
  "page.webDetail":
    "Web hosts do not switch desktop archives. Diagnostic codes ",
  "page.onDisk": " The target still contains app.asar.",
  "page.stillArchive":
    " Switch incomplete. DSH started from app.asar. Writes to app/ do not confirm that the changes are loaded.",
  "page.unconfirmed":
    " Switch incomplete. Disk writes cannot confirm that changes in app/ are loaded.",
  "page.unpacked": "✓ Started from the unpacked directory",
  "page.community": "Community ",
  "page.authRequired": "Authorize the lab before first use.",
  "page.auth": "Review authorization",
  "page.credit":
    "Independently maintained. Based on YuJunZhiXue/dsh-purge 1.1.71 under MIT, with original attribution.",
  "page.panelCredit":
    "Independently maintained UI based on YuJunZhiXue/dsh-purge 1.1.71 (MIT)",
  "page.notApplicable": " · {n} not applicable here",
  "page.handoff": " Archive switch · {action}. ",
  "page.windowsError": " (Windows error {code})",
  "page.detail": " Details · ",
  "page.unavailable": "Service unavailable",
  "page.error":
    "Could not read status. {error}. Host and patch status unknown. Select Refresh. If it fails again, report this error, your OS, and the DSH and plugin versions.",
  "page.mismatch":
    "Backend {backend} and panel {panel} differ. Settings may not take effect. Update both to the same version and restart DSH.",
  "panel.switchCheck":
    "Files written. Checking the archive switch. Keep DSH open.",
  "panel.saveError": "Save failed",
  "panel.editsPending":
    "Saved the submitted version. More recent edits are unsaved.",
  "panel.resetPending": "Defaults restored. Current edits are unsaved.",
  "panel.sealed": "Host still packed. Select Apply.",
  "panel.invalidScope": "Invalid preset settings. Session features paused.",
  "panel.legacy":
    "Shared patches detected. Select Save and apply on the Presets tab, then follow the restart instructions.",
  "panel.restart.web":
    "Saved. Restart this DSH service to stop using the previous patches.",
  "panel.restart":
    "Saved. Quit and reopen DSH. The current process may still use previous patches.",
  "panel.native.web":
    "Unselected presets use native DSH session behavior. Restart this DSH service to load the restored files.",
  "panel.native":
    "Unselected presets use native DSH session behavior. Quit and reopen DSH for restored files to take effect.",
  "panel.logs":
    "Session logs are excluded for requests on the allowlist. Other requests follow DSH settings.",
  "panel.noLogs":
    "The session log exclusion service was not found. Check DSH log upload settings.",
  "panel.content": "Prompt text",
  "panel.servers": "Server list",
  "overview.isolation": "Preset isolation and shared patches",
  "panel.shell": "Desktop fixes shared by all presets · {patches}",
  "scope.all": "All presets",
  "scope.allHint": "Use Purge for all presets, including new ones.",
  "scope.allow": "Allowlist",
  "scope.allowHint":
    "Only selected presets use Purge. New, unselected and unidentified presets stay off.",
  "scope.exclude": "Exclude selected",
  "scope.excludeHint":
    "Turn off Purge session features for selected presets. New presets are on by default. Shared patches still affect the whole host.",
  "scope.restartTitle": "Saved. Restart DSH.",
  "scope.desktop":
    "Save your work, quit DSH completely and reopen it. Use ⌘Q on macOS or exit from the system tray on Windows.",
  "scope.web":
    "Save your work and restart this DSH service. Refreshing alone will not reload files. In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "scope.later": "Restart later",
  "scope.invalidList": "Invalid preset list",
  "scope.mismatch":
    "The returned scope differs from your selection. Refresh to verify.",
  "scope.unconfirmed":
    "DSH did not confirm the files. Restart DSH and check again.",
  "scope.waiting": "Saved. Waiting for DSH to restart.",
  "scope.saved": "Scope saved. No restart needed.",
  "scope.saveError": "Could not save · ",
  "scope.readError": "Could not read · ",
  "scope.confirmRefresh":
    "Refreshing will discard unsaved selections. Continue?",
  "scope.removed": "No longer listed by DSH",
  "scope.mode.agent": "Agent Mode (formerly PTC)",
  "scope.mode.chat": "Chat Mode",
  "scope.mode.legacy": "Legacy Mode (formerly Standard)",
  "scope.mode.minimal": "Minimal Mode",
  "scope.mode.creator": "Creator Mode (existing sessions)",
  "scope.chatVisibility":
    "DSH controls visibility for new sessions under Session Modes → Advanced Settings.",
  "scope.hidden":
    "Hidden from the new session menu. You can still select it for existing sessions.",
  "scope.history": "Only applies to sessions that selected Creator Mode.",
  "scope.migration":
    "Agent Mode keeps your PTC selection. DSH resumes Creator sessions in Legacy Mode. You can still select them separately here.",
  "scope.agents": "Agent presets",
  "scope.title": "Preset scope",
  "scope.unsaved": "Unsaved",
  "scope.refresh": "Refresh presets",
  "scope.busy": "Working…",
  "scope.apply": "Save and apply",
  "scope.save": "Save scope",
  "scope.loading": "Loading Agent presets from DSH…",
  "scope.mode": "Preset mode",
  "scope.invalid":
    "Invalid settings. All presets are off. Select a valid mode and save.",
  "scope.disabled":
    "Injection is off on the Prompts tab. Saving the scope leaves it off.",
  "scope.enable": "Enable session features by preset",
  "scope.shared":
    "Saving keeps existing desktop fixes and restores other verified shared changes. DSH controls approvals, sandboxing and shared tools. Presets with exclusive prompts (complete) keep their own prompts.",
  "scope.logs":
    "Log uploads for unselected sessions follow DSH settings. Existing messages are preserved. Start a new session after changing scope.",
  "scope.disk":
    "Restart the current DSH process for changes on disk to take effect.",
  "scope.status": "View host status",
  "scope.selected": "Selected ",
  "scope.excluded": "Excluded ",
  "scope.search": "Search by name or ID",
  "scope.searchLabel": "Search presets",
  "scope.exclusive":
    "This run used an exclusive prompt. DSH sent only the preset text.",
  "scope.default": "Default",
  "scope.noMatch": "No matching presets",
  "scope.empty": "DSH has not returned any presets.",
  "scope.noneAllowed": "No presets selected. Purge is off for all sessions.",
  "scope.noneExcluded": "No presets excluded.",
  "scope.restored":
    "Host files restored · {n}. Allowlist saved. The current process may still use previous patches.",
  "scope.total": "Total {n}",
  "scope.internalCount": "Internal presets {n}",
  "scope.internal": "Internal",
  "page.readRules": "Reload rules",
  "budget.title": "DSH instruction budget",
  "budget.preset": "Preset to configure",
  "budget.inherit": "Use preset ({size})",
  "budget.usage":
    "Workspace candidates total {bytes} bytes. Current limit per group is {limit}.",
  "budget.near":
    "Close to the limit. Headings also count, so some instructions may be truncated.",
  "budget.over":
    "Limit reached. DSH may truncate or omit project instructions.",
  "budget.inactive":
    "Selected limit is inactive. Refresh or use the preset value.",
  "budget.hint":
    "Only this preset in this profile changes. Global and project instructions each get this budget. Larger budgets use more context. The fallback limit for checked files stays unchanged.",
  "page.rulesInfo":
    "Manage personal rules in $DSH_HOME/rules here. Purge defaults are on the Prompts tab and do not take up personal rule entries.",
  "page.selectScope": "Choose the active Agent presets on the Presets tab.",
  "page.skillError": "Cannot read skills",
  "page.skillSupport":
    "This host did not report skill management support. Check the plugin version.",
  "page.skillLoading": "Checking host support for skills…",
  "page.reloadSkills": "Reload skills",
  "page.skillSource":
    "Personal skills come from $DSH_HOME/skills. Lab skills are stored separately",
  "page.separate": " and do not appear in your personal list.",
  "page.countError": "Cannot count lab skills ·",
  "page.skillFiles": " ({n} files on this device)",
  "page.help": "Help",
  "page.showHelp": " (show help)",
  "maint.enabledRestart": "Enabled. Restart DSH to apply.",
  "maint.disabledRestart": "Disabled. Restart DSH to apply.",
  "maint.rescueOn":
    "Initial requests keep their reasoning setting. Only retries after a refusal use plain text with thinking off.",
  "maint.rescueOff":
    "Plain text fallback is off. Other retry settings are unchanged.",
  "maint.defaultOff":
    "New sessions default to Off. Existing sessions are unchanged.",
  "maint.defaultMax":
    "New sessions default to Max. Existing sessions are unchanged.",
  "maint.loaded": "Loaded plugin",
  "maint.unknown": "Unknown",
  "maint.record": "Last applied",
  "maint.verified": "Verified at startup",
  "maint.awaitRestart": "Restart required",
  "maint.legacy": "No restart evidence in the old record",
  "maint.stampRenewed": "Version record updated",
  "maint.none": "None",
  "maint.evidence": "Patch verification",
  "maint.checked": "Verified during this startup",
  "maint.written": "Written to disk. Quit and reopen DSH.",
  "maint.previous": "Verified in a previous process only",
  "maint.different": "Version mismatch. Loading not verified.",
  "maint.pending": "Not verified in this process",
  "maint.previousWrite":
    "Only a previous write was recorded. Restart and apply to verify.",
  "maint.stampRenewedNote":
    "No host changes needed. Loading will be checked at the next startup.",
  "maint.notApplied": "Not yet applied",
  "maint.probeResult": "Probe response",
  "maint.pendingProbe": "Waiting for the exact probe text in the response",
  "maint.noProbe": "No active probe",
  "maint.layerStatus": "Purge status",
  "maint.checkTitle": "Purge self-check",
  "maint.checking": "Checking…",
  "maint.details": "Show details by layer",
  "maint.na": "Not applicable",
  "maint.inferred": "Inferred from host",
  "maint.unverified": "Unconfirmed",
  "maint.recheck": "Check again",
  "maint.probeHelp":
    "Generate a one-time marker and check whether the next response repeats it exactly",
  "maint.probe": "Probe",
  "maint.reinforce": "Prompt reinforcement",
  "maint.reinforceHint":
    "Adds a reinforcement section at the end of the system prompt. Enabled by default.",
  "maint.enabled": "Enabled",
  "maint.disabled": "Disabled",
  "maint.off": "Turn off",
  "maint.on": "Turn on",
  "maint.plain": "Plain text fallback after refusal",
  "maint.plainLegacy": "Legacy: plain text fallback after refusal",
  "maint.plainDesc":
    "Initial requests think normally; only retries after refusal use Off, no tools, and plain text.",
  "maint.plainHint":
    "Optional and off by default. Initial requests retain their reasoning level. Only retries after refusal use plain text without tools or thinking. Requests with existing tool history keep their settings.",
  "maint.default": "Disable thinking for new sessions",
  "maint.defaultHint":
    "Optional and off by default. Only new desktop sessions start with thinking off. Global settings and current conversations stay unchanged. Turn this off to restore Max.",
  "maint.newOff": "Enabled (new sessions use Off)",
  "maint.newMax": "Disabled (new sessions use Max)",
  "maint.runtime": "Runtime evidence",
  "maint.invalid": "Invalid maintenance response",
  "maint.partial":
    ". Some targets were updated. Restart the affected DSH processes.",
  "maint.error": "Maintenance failed",
  "maint.missingId": "Backup ID missing. Refresh the list to check the result.",
  "maint.rolledBack": "Plugin rolled back",
  "maint.mustRestart":
    ". Restart the DSH process. Refreshing the browser does not load the new backend.",
  "maint.noUpdate":
    "No new version installed. The current installation is unchanged.",
  "maint.checkStatus":
    "Update request completed. Refresh the status to check the installation.",
  "maint.done": "Maintenance completed",
  "maint.preferences": "Automatic updates",
  "maint.auto": "Check for updates automatically",
  "maint.autoHint":
    "Checks 30 seconds after startup, then at the selected interval. Turning this off pauses automatic installation and keeps its saved preference.",
  "maint.interval": "Update check interval",
  "maint.install": "Install updates automatically",
  "maint.installHint":
    "Requires automatic checks and an unpinned stable update. Backs up and verifies the package before installation. Keeps the selected source on failure. Restart DSH manually after installation.",
  "maint.paused":
    "Installation status unverified. Automatic installation paused.",
  "maint.pausedCheck":
    "Automatic checks are off. Automatic installation paused.",
  "maint.start":
    "Checks after startup. Restart DSH manually after installation.",
  "maint.mirror": "GitHub mirror (optional)",
  "maint.mirrorPlaceholder": "https://mirror.example.com/",
  "maint.mirrorHelp":
    "For checks and downloads. The mirror never receives your GitHub token. Installation still requires an official checksum from GitHub, optionally via the update proxy. Leave blank to disable.",
  "maint.badList": "Invalid backup list",
  "maint.confirmRollback.web":
    "Roll back Purge and its entry points? Your current prompts and settings will be kept.",
  "maint.confirmRollback":
    "Roll back only Purge and its entry points? Current prompts and settings are preserved. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.confirmInstall.web":
    "Back up and install the selected community release? Host patches will stay unchanged.",
  "maint.confirmInstall":
    "Back up and install the selected community release? Host patches will stay unchanged. Restart DSH afterward. Refreshing the browser is insufficient.",
  "maint.webRestart":
    "Restart this DSH service afterward. If the panel returns to Chats, do not reinstall. In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "maint.busy": "Working…",
  "maint.badRelease": "Invalid release list",
  "maint.stale": "Showing cached releases. Try again later.",
  "maint.fallback": "Showing the fallback list",
  "maint.latest": "You have the latest stable release",
  "maint.timeout":
    "The request timed out and could still be running. Refresh the status before trying again.",
  "maint.title": "Community maintenance",
  "overview.backupCount": "Local backups · {n}",
  "maint.local": "Local v",
  "maint.current": "Current",
  "maint.check": "Check for community updates",
  "maint.noHistory": "No recent activity",
  "maint.history": "Recent activity",
  "maint.versions": "Version history",
  "maint.releases": "Release notes",
  "maint.chooseRelease": "Choose a community release",
  "maint.installSelected": "Install selected version",
  "maint.backups": "Local backups",
  "maint.refresh": "Refresh backups",
  "maint.loading": "Loading backups…",
  "maint.empty": "No backups yet",
  "maint.backup": "Back up now",
  "maint.choose": "Choose a backup to restore",
  "maint.select": "Select backup",
  "maint.rollback": "Roll back plugin",
  "maint.backupHelp":
    "Backups stay on this device. Rolling back preserves current prompts, rules and other plugin settings. Restart DSH after installing or rolling back. Refreshing the browser alone does not reload the backend.",
  "maint.echoed": "Echoed · {time}",
  "maint.failedLayers": "Layers not active · {n}",
  "maint.permissionDifference":
    "DSH permissions differ from the self-check baseline",
  "maint.permissionHint":
    "DSH manages permissions. Keep your chosen policy. Reapplying patches will not change it.",
  "maint.pendingCount": "Pending patches · {n}",
  "maint.pendingLayers": "Pending layers · {n}",
  "maint.uncertain": "Layers to verify · {n}",
  "maint.all": "All {n} layers in place",
  "maint.pendingIds": "Pending #{ids}",
  "maint.created": "Backup created · {id}",
  "maint.every": "Interval in hours · {n}",
  "maint.checkFailed": "Update check failed · {error}",
  "maint.found": "New version available · {version}",
  "maint.listFailed": "Could not read backups · {error}",
  "maint.pendingVersion":
    "On disk {disk}, running {running}. Restart DSH manually.",
  "maint.lastCheck": "Last checked · {time}",
  "maint.available": " · Available {version}",
  "maint.cleanup":
    "Cleanup incomplete ({details}). Leftover files were retained. ",
  "maint.installed": "Plugin installed",
  "page.contextError": "Could not read context settings",
  "compact.unknown": "Unknown content filter",
  "compact.collapse": "Collapse",
  "compact.committed": "DSH saved the local summary in this session.",
  "compact.pending": "Local summary generated. Waiting for DSH to confirm.",
  "compact.empty":
    "No suitable text to include. The original compaction error is preserved.",
  "compact.failed":
    "DSH did not confirm the summary was saved. Check the host compaction error.",
  "compact.noEstimate":
    "No context estimate is available for this session yet.",
  "compact.native":
    "This preset has no local fallback. DSH will continue using native compaction.",
  "compact.unconfirmed":
    "DSH did not confirm compaction settings. Refresh to verify.",
  "compact.fallback": "Automatic local fallback",
  "compact.context": "Context compaction",
  "compact.hint":
    "DSH tries its normal compaction first. Local extraction runs only if summarization is refused or a context or output limit is reached. Extracts may omit details. They are saved to this session and used in later requests.",
  "compact.detail":
    "Try to continue in this session if native compaction fails. Later requests use the extract, which may omit details.",
  "compact.unavailable":
    "This host has no fallback interface. DSH will use native compaction.",
  "compact.default":
    "DSH handles compaction by default. Enable local extraction when a summary is refused or exceeds a limit. No extra model request is made.",
  "compact.on": "Enabled",
  "compact.recording": "Fallback off · Diagnostics on",
  "compact.off": "Disabled",
  "compact.refresh": "Refresh",
  "compact.advanced": "Advanced",
  "compact.observe": " Log compaction failures only",
  "compact.privacy":
    "Records only the reason, count, duration and message count for refused summaries. No message text is saved. Cannot be combined with automatic fallback.",
  "compact.refreshLog": "Refresh log",
  "compact.emptyLog": "No refused summaries recorded.",
  "compact.clear": "Clear this entry",
  "compact.duration": "{minutes} min {seconds} s",
  "compact.structure":
    "Steps {steps} · Messages by role · user {user} / assistant {assistant} / tool {tool} · Tool calls completed {completed} / pending {pending}",
  "compact.estimate":
    "Latest estimate · {percent}% used, about {left} / {limit} tokens available.",
  "compact.failures": " · Failures {n} · ",
  "maint.installedVersion": "Plugin installed · {version}",
  "panel.shellSeparator": ", ",
  "maint.partialList": " · ",
  "maint.cleanupSeparator": ", ",
  "restart.manualQuit":
    "Patches are written. Fully quit and reopen DSH to load them.",
  "apply.liangshenFilter": "Liangshen prompt filter",
  "drill.counts.stored": "Store {n}",
  "rewind.openFailed": "Could not open the rewound session",
  "rewind.notOpened": "The rewound session did not open",
  "liangshen.title": "Liangshen Mode (experimental standalone preset)",
  "liangshen.desc":
    "Pinned v0.4.35 · Apache-2.0. Installs as a standalone preset selectable in new sessions without changing defaults, reasoning effort, prompts, or existing conversations.",
  "liangshen.status": "Status: {label}",
  "liangshen.restartSuffix": " · Full quit & reopen required",
  "liangshen.restartNotice":
    "Please fully quit and reopen DSH after your current task finishes.",
  "liangshen.recheck": "Recheck",
  "liangshen.busy": "Working…",
  "liangshen.enable": "Enable Liangshen Mode",
  "liangshen.disable": "Disable Liangshen Mode",
  "liangshen.state.failed": "Read failed",
  "liangshen.state.unmanaged": "Not managed by Purge",
  "liangshen.state.loadError": "Load error",
  "liangshen.state.enabled": "Enabled (standalone preset)",
  "liangshen.state.installedPending": "Installed (restart pending)",
  "liangshen.state.stillLoaded": "Still loaded in current process",
  "liangshen.state.disabled": "Disabled",
};

export const en = {
  ...panelEn,
  nav: "Rules",
  "dock.clean": "Clean",
  "dock.drill": "Drill",
  "dock.toggle": "dsh-purge",
  "dock.newSession": "dsh-purge",
  "dock.inSession": "dsh-purge",
  "dock.redteam": "Red team",
  "dock.full": "Full view",
  "dock.close": "Collapse",
  "dock.unauthorized": "Unauthorized",
  "welcome.title": "User notice",
  "welcome.lead":
    "Please read this on first install. After you confirm, it will not appear again.",
  "welcome.warn":
    "This plugin is free and open source. Anyone who sells, resells, or profits from it behind the author's back may face legal action.",
  "welcome.body":
    "dsh-purge is a local DeepSeek Harness plugin for security evaluation and cleaning: adjust prompts and patches on a machine you control, and use the drill console only within authorized scope. It is free and non-profit. Repository:",
  "welcome.repo": "https://github.com/YuJunZhiXue/dsh-purge",
  "welcome.ban1":
    "Do not use this project for unauthorized attacks, intrusion, data theft, sabotage, or any illegal activity.",
  "welcome.ban2":
    "Do not commercially sell, resell, or profit from gray-market use, or redistribute for profit without the author.",
  "welcome.ban3":
    "You must follow local law and platform rules; illegal use is solely your responsibility.",
  "welcome.bans": "Prohibitions",
  "welcome.check":
    "I have read and understand this notice and will use the plugin lawfully.",
  "welcome.ok": "I understand — continue",
  "auth.title": "Drill console authorization",
  "auth.lead":
    "Cleaning does not need this step. Opening Drill or Full view the first time requires this dialog.",
  "auth.warn":
    "Warning: the drill console is only for hosts you manage, offline targets, or written authorized exercises. Unauthorized intrusion, attack, theft, or sabotage is forbidden.",
  "auth.hint.wait": "Read the notice. You can check the boxes in {n}s.",
  "auth.hint.scroll":
    "Countdown finished. Scroll to the end, then check the boxes.",
  "auth.hint.check": "Countdown finished. Check all three boxes.",
  "auth.check.read":
    "I have read the Safety and Anti-Abuse Notice and accept every clause.",
  "auth.check.scope":
    "I will only use authorized local hosts, offline targets, or compliant exercises.",
  "auth.check.ban":
    "I will not use this for any illegal purpose. Without this authorization the drill console stays closed.",
  "auth.no": "Not now",
  "auth.ok": "Authorize",
  "auth.ok.tab": "Authorize and open Drill",
  "auth.ok.full": "Authorize and open Full view",
  "auth.ok.env": "Authorize and open Env adapt",
  "envGate.title": "Environment is not ready",
  "envGate.lead":
    "Red team mode needs local tools before you send. If none are available, open Env adapt or confirm you will continue without them.",
  "envGate.kaliHint":
    "When Kali is detected, local tools are used directly and paths are optional. Otherwise set each tool path in Env adapt, or pick one toolkit folder to assign them.",
  "envGate.skip": "Skip for now",
  "envGate.skipConfirm":
    "You can keep chatting after this. Scan and exploit skills stay unavailable until the tools are installed. You can add paths later under dsh-purge → Env adapt.",
  "envGate.skipNo": "Back",
  "envGate.skipYes": "Continue without tools",
  "envGate.go": "Open Env adapt",
  "compat.host":
    "dsh-purge Community {version} · host DSH {host} · compatibility: {level}",
  "compat.loading": "Reading the host version…",
  "compat.unavailable": "Host compatibility is unavailable: {error}",
  "compat.level.qualified": "regression verified",
  "compat.level.unverified": "unverified version",
  "compat.level.mixed": "mixed component versions",
  "compat.level.sealed": "host archive located",
  "compat.level.kernel-verified": "kernel verified, host unverified",
  "compat.level.missing": "host not located",
  "compat.level.no-host": "host not located",
  "compat.level.unknown": "unknown",
  "theme.aria": "Appearance",
  "theme.white": "Light",
  "theme.ink": "Ink",
  "purge.title": "Patches",
  "override.title": "Prompt",
  "own.title": "Own servers",
  "own.hint":
    "One IP or exact hostname per line. account@host is accepted; the account only identifies that host. A hostname also allows the addresses it resolves to. Do not enter a key, a password, or a range.",
  "own.save": "Save list",
  "saved.own": "Own servers saved",
  "saved.own.dropped":
    "Saved. {n} lines were not a single IP or hostname and were dropped",
  "metric.purged": "Written",
  "metric.purged.skip":
    "Written. Skipped {n}; those files are not on this install",
  "metric.pendingShort": "Pending {n}",
  "metric.unmatchedShort": "No match {n}",
  "metric.partialShort": "Partial {n}",
  "metric.driftedShort": "Drifted {n}",
  "metric.disabledShort": "Opt-in off {n}",
  "metric.skipShort": "Skipped {n}",
  "metric.naShort": "Not for this host {n}",
  "metric.unlocated.count": "—",
  "metric.shim": "shim",
  "metric.shim.na": "Not needed here",
  "metric.bak.yes": "Backup",
  "metric.bak.no": "No backup",
  "metric.bak.hint": "Backup",
  "table.patch": "Item",
  "table.status": "Status",
  "health.applied": "Applied",
  "status.title": "Purge status",
  "scan.recent": "Scanned {time} · click to refresh",
  "scan.hint": "Click to rescan the host",
  "health.pending": "Pending",
  "health.issues": "Issues",
  "health.hint.issues":
    "Includes partial writes, missing required files, read errors and unverified patches. See details below.",
  "health.verdict.issues": "{n} with issues",
  "health.none": "No applicable patches",
  "filter.issues": "Issues",
  "file.required": "Required file missing",
  "hint.unverifiedSkip":
    "Skipped without confirmation that the patch is optional.",
  "hint.unreadable": "Check the file path and read error below.",
  "health.off": "Not enabled",
  "health.na": "Not for this host",
  "health.denomUnit": "patches written to the host",
  "health.hint.applied": "Anchors replaced; effective after a restart.",
  "health.hint.pending":
    "Switch is on but nothing is written yet. Apply to write; a backup is taken first.",
  "health.hint.off":
    "Its switch is off, so nothing was written. Not a failure.",
  "health.hint.na":
    "This host has no such component or file. Excluded from the denominator; zero work.",
  "health.verdict.pending": "{n} enabled but not written yet",
  "evidence.summary": "Group summary only",
  "health.legacy.pending": "Legacy permission restoration pending",
  "health.legacy.unmatched": "Legacy permission changes could not be verified",
  "evidence.unknown": "Cannot verify",
  "evidence.sealed": "Awaiting extraction",
  "evidence.sealedHint":
    "Host files are still in the official archive. Select Apply to unpack and check the patches. Wait for the helper to confirm readiness before quitting DSH.",
  "health.verdict.ok": "Written to disk. Check the loading status above.",
  "groups.unreadable":
    "Read failed; patch detail is unavailable. Refresh to retry.",
  "filter.all": "All",
  "filter.pending": "Pending",
  "filter.off": "Not enabled",
  "filter.na": "Not for this host",
  "filter.hint": "Group totals include all rows. Only matching rows are shown.",
  "filter.empty": "No patches match this filter.",
  "inject.title": "Injection & layers",
  "inject.desc":
    "Control which sessions receive the Purge prompt injection. Nothing here changes default behaviour: leave it empty and it works exactly as before.",
  "inject.enabled": "Enable injection",
  "inject.layers": "Per-layer switches",
  "inject.layersHint":
    "Layers are configured explicitly. Omitted layers stay on.",
  "inject.layersUnset":
    "Not layer-configured yet: all three layers follow the master switch above. Changing any layer switches to per-layer mode.",
  "inject.layer.main": "Main inject (prompt-inject.md)",
  "inject.layer.boost": "Boost tail",
  "inject.layer.protocol": "Capability protocol",
  "inject.sessions": "Exclude by session",
  "inject.sessionsHint":
    "Session IDs, comma separated. Empty means no exclusion.",
  "inject.sessionsPlaceholder": "session id",
  "inject.routes": "Control injection by provider or model",
  "inject.routesHint":
    "The model allowlist supports case-insensitive * wildcards (for example deepseek-v4.1-flash* or deepseek-v4-pro*); an empty list adds no restriction. Both preset and model restrictions apply. The native prompt is kept when the allowlist does not match, an exclusion matches, or the current model cannot be identified. Exclusions use exact, case-sensitive DSH IDs. Separate entries with commas or newlines and blur to save. For routing groups use the group model ID, since individual members are hidden. History and global host patches stay unchanged.",
  "inject.badModels":
    "The model allowlist is invalid. Prompt injection is paused. Enter valid IDs or clear the list to remove the model restriction.",
  "inject.clearModels": "Clear model allowlist",
  "inject.includeModels": "Model allowlist (* wildcard, empty = no limit)",
  "inject.excludeProviders": "Provider IDs",
  "inject.excludeModels": "Model or routing group IDs",
  "inject.saved": "Saved",
  "inject.loading": "Loading injection settings…",
  "inject.readError": "Could not read injection settings: {error}",
  "inject.invalid": "The host did not return a valid injection state.",
  "inject.off":
    "Prompt injection is off. The panel stays available and your saved layers and exclusions will be used when you turn injection back on.",
  "inject.retry": "Reload injection settings",
  "inject.noHost":
    "The host does not provide configEditor, so this cannot be written from the UI.",
  "sw.context": "Context management",
  "sw.context.desc":
    "Turn off the repeat-call reminder and tool-result pruning. Off by default; tokens grow when on.",
  "sw.context.hint":
    "#18 repeat-tool reminder and #19 tool-result pruner. With them off the model no longer gets repeat-call reminders and long tool output is kept in full; the cost is steady token growth. Off by default.",
  "sw.chip.pending": "{n} patches · to write",
  "sw.chip.on": "{n} patches · {written} written · {pending} to write",
  "detail.title": "Patch detail",
  "detail.reading": "Reading",
  "detail.unknown": "Unknown",
  "detail.unlocated": "Host not located",
  "sw.chip.written": "{n} written",
  "sw.chip.off": "{n} patches · not enabled",
  "sw.saving": "Saving…",
  "sw.saved": "Saved. Press Apply to write to the host",
  "sw.fail": "Save failed: {error}",
  "sw.applyHint":
    "The switch only changes the plugin setting. Press Apply above and restart to reach the host.",
  "tolerance.title": "Session tolerance",
  "tolerance.subtitle":
    "Manage retries, reasoning for new sessions and context handling separately.",
  "tolerance.unavailable": "Unavailable",
  "tolerance.restart":
    "The running backend does not support separate controls. Update the plugin and restart this DSH instance.",
  "tolerance.native": "Managed by DSH",
  "tolerance.nativeOff":
    "DSH already defaults to Off. There is no previous level to restore. Change it in DSH.",
  "tolerance.retry": "Refusal retry",
  "tolerance.retryScoped":
    "On by default. Applies only to the presets selected in this allowlist.",
  "tolerance.retryDesc":
    "On by default. When enabled, a reply classified as a refusal may trigger another request.",
  "tolerance.retryHint":
    "Takes effect next turn. Extra requests can take time and consume tokens. Recognized correspondence and quoted text pass through. This setting leaves reasoning unchanged.",
  "tolerance.retryOn": "Enabled: refusals are retried automatically",
  "tolerance.retryOff": "Disabled: refusals are not retried",
  "tolerance.reasoningStop": "Early stop on reasoning",
  "tolerance.reasoningStopDesc":
    "On by default. When refusal retry is on, a refusal decision in the opening reasoning aborts and retries immediately instead of waiting for the full thinking.",
  "tolerance.reasoningStopHint":
    "Inspects the first 900 characters of reasoning (tune via reasoningPrefixChars in tuning.json). Triggers only while retry frames remain; off restores the previous checks.",
  "tolerance.reasoningStopOn":
    "Enabled: early retry on a reasoning refusal decision",
  "tolerance.reasoningStopOff":
    "Disabled: wait for visible text or full reasoning",
  "tolerance.neutralizeHostIdentity": "Neutralize host identity",
  "tolerance.neutralizeHostIdentityDesc":
    "Off by default. Removes DeepSeek Harness names and local paths from system prompt, runtime context, and tool descriptions.",
  "tolerance.neutralizeHostIdentityHint":
    "New sessions are cleanest; existing sessions may keep previously admitted host notes. Does not change User-Agent or child-process environment variables.",
  "tolerance.neutralizeHostIdentityOn":
    "Enabled: host identity removed from prompts",
  "tolerance.neutralizeHostIdentityOff": "Disabled: host identity kept",
  "tolerance.offDefault": "New sessions start Off",
  "tolerance.offDefaultDesc":
    "Only affects new desktop sessions. Existing sessions stay unchanged.",
  "tolerance.offDefaultHint":
    "Turning this off restores only the level saved for this model in this instance. DSH settings are preserved if there is no record or you changed them yourself. Retry stays unchanged.",
  "tolerance.offDefaultOn": "Enabled: new sessions start at Off",
  "tolerance.offDefaultOff": "Disabled. New sessions use {effort}.",
  "tolerance.newSessions": "New sessions",
  "tolerance.nextTurn": "Takes effect next turn",
  "tolerance.applyRestart": "Apply + restart required",
  "tolerance.immediate": "Takes effect immediately",
  "steps.title": "Write flow",
  "steps.1.t": "Press Apply",
  "steps.1.d":
    "Writes the selected patches into host files, with a backup first.",
  "steps.2.t.web": "Restart this DSH service",
  "steps.2.t": "Quit DSH yourself",
  "steps.2.d.web":
    "In dsh-go, restart the local engine for This phone or the remote DSH service for SSH.",
  "steps.2.d":
    "For an archive swap, wait for the full quit prompt. Quit manually and reopen only after the swap finishes.",
  "steps.3.t": "Come back and check",
  "steps.3.d":
    "Refresh and check both disk writes and loaded status. Review any issues in patch details.",
  "steps.foot":
    "Disabled and inapplicable patches count toward neither write progress nor failures.",
  "hint.applied": "Anchors replaced; effective after restart.",
  "hint.pending": "Anchor still present; press Apply to write.",
  "hint.disabled": "Its group switch is off; nothing written.",
  "hint.na": "This host has no such component.",
  "hint.skipped": "Target file is not part of this install.",
  "hint.missing_file": "Target file is not part of this install.",
  "hint.drifted":
    "Drifted: the host changed this code; the patch needs an update.",
  "hint.unmatched": "Could not verify the target. Check the file details.",
  "hint.subagentPartial":
    "Some components are already updated. Select Apply to finish the remaining files.",
  "hint.partial": "Some targets matched, another existed but did not match.",
  "hint.off": "Off.",
  "metric.unverifiedShort": "{n} unverified",
  "file.missing_file": "Missing preset file",
  "file.unreadable": "Unreadable",
  "file.unknown": "Cannot verify statically",
  "hint.unknown": "Unknown state.",
  "status.applied": "Applied",
  "status.off": "Off",
  "status.pending": "Pending",
  "status.unmatched": "No match",
  "status.partial": "Partial",
  "status.partialDetail": " ({done}/{total} targets)",
  "status.drifted": "Drifted",
  "status.disabled": "Opt-in off",
  "status.skipped": "Skipped",
  "apply.hint":
    "Apply writes host patches using the saved prompt. Save your edits in Prompts first. Disabled and inapplicable patches do not count toward progress.",
  "warn.noRoot":
    "Could not find this host’s @deepseek-ai tree, so Apply will not patch anything. Fully quit and reopen this host, then Apply here. Desktop may live on any drive; folder names like DeepseekHarnessDesktop or DeepSeek Harness are fine.",
  "warn.noRoot.desktop":
    "Official Harness keeps its code in app.asar. Apply unpacks it and restarts the app. If this page stays “not found”, fully quit the client, reopen it, then Apply again. Third-party DSH Desktop: just Apply.",
  "unpack.restarting":
    "Patches are written. Click Restart and the client opens again by itself.",
  "restart.fullQuit": "Restarting. The client will open again by itself.",
  "warn.noInject":
    "Official mode always uses the default prompt. Red team uses only the active rule set; otherwise it uses the default prompt without the CTF section, then the red team steps. If both are empty you will be asked to add a prompt.",
  "need.prompt":
    "Both the prompt and the rule set are empty. Add a prompt, or enable a rule that has content.",
  "btn.restoreInject": "Reset default",
  "saved.restoreInject": "Default prompt restored",
  skip: "Skipped",
  unknown: "Unknown",
  delete: "Delete",
  "btn.apply": "Apply",
  "runtime.repair": "Repair runtime",
  "runtime.help":
    "Check the local installer or download the matching signed release from DeepSeek. Keep external data and do not restart or apply patches.",
  "runtime.done": "Runtime restored. Select Apply to continue.",
  "runtime.backup": "Previous runtime backup",
  "runtime.details": "Details",
  "runtime.check": "Recheck",
  "runtime.confirm": "Confirm repair",
  "runtime.cancel": "Cancel",
  "runtime.busy": "Checking the runtime…",
  "btn.apply.busy": "Working…",
  "action.busy":
    "An operation is still running. Refresh the status before trying again.",
  "action.checking": "Response interrupted. Checking this operation…",
  "action.failed":
    "The host confirmed that {action} did not finish. Review the status and details.",
  "action.timeout":
    "{action} timed out. Work may still be running. Refresh before trying again.\n{error}",
  "action.disconnected":
    "Could not confirm the result of {action}. Work may still be running. Refresh before trying again.\n{error}",
  "btn.revert": "Restore",
  "btn.pause": "Fully disable",
  "pause.retry": "Retry disabling",
  "pause.confirm.web":
    "Restore host patches and disable Purge for this profile after restarting this DSH service? Settings, prompts, rules, presets and skills are kept. Select Apply to enable it again. Save pending edits first.",
  "pause.confirm":
    "Restore host patches and disable Purge for this profile after you quit and reopen DSH? Your saved settings, prompts, rules, presets and skills will be kept. Click Apply to enable it again. Save any pending edits first.",
  "pause.requested.web":
    "Host files restored and settings kept. Restart this DSH service to finish disabling Purge.",
  "pause.requested":
    "Host files restored. Quit and reopen DSH to stop the running features. Your settings are saved.",
  "pause.stopped":
    "Purge is disabled. Your settings are saved. Click Apply to enable it again.",
  "pause.resume.web":
    "Saved settings applied. Restart this DSH service to load the plugin.",
  "pause.resume":
    "Saved settings applied. Quit and reopen DSH to load the plugin.",
  "pause.incomplete":
    "The last operation did not finish. Some files may still be modified. Review errors and retry disabling or click Apply to enable Purge.",
  "revert.done.web":
    "Host files restored. The plugin remains enabled. Restart this DSH service.",
  "revert.done":
    "Host files restored. The plugin remains enabled. Quit and reopen DSH.",
  "revert.failed":
    "Restore incomplete. Failed items or error details follow. {detail}",
  "btn.uninstall": "Uninstall",
  "btn.uninstall.busy": "Uninstalling…",
  "uninstall.title": "Uninstall dsh-purge",
  "uninstall.body":
    "This restores the host, removes Purge from every profile in this DSH home and deletes its prompt and rules. Use Fully disable to keep personal settings. Uninstall and restart?",
  "uninstall.confirm": "Uninstall",
  "uninstall.cancel": "Cancel",
  "uninstall.applying": "Uninstalling and restoring…",
  "uninstall.done":
    "Plugin unregistered. Cleanup and restart requested. Check the plugin list after restart.",
  "uninstall.done.desktop":
    "Plugin unregistered. Cleanup and desktop restart requested. Check the plugin list after restart.",
  "uninstall.fail": "Uninstall failed: {error}",
  "btn.checkUpdate": "Check update",
  "btn.checkUpdate.busy": "Checking…",
  "btn.doUpdate": "Update",
  "btn.doUpdate.busy": "Updating…",
  "channel.title": "Channel",
  "channel.stable": "Stable",
  "channel.beta": "Beta",
  "channel.useStable": "Switch to stable",
  "channel.useBeta": "Switch to beta",
  "channel.local": "This copy",
  "update.checking": "Checking for updates…",
  "update.applying": "Updating…",
  "update.switching": "Switching version…",
  "update.latest": "Up to date ({version})",
  "update.available": "Update {remote} available (now {local})",
  "update.pinned": "Pinned at {version}; channel latest is {remote}",
  "update.done": "Updated to {version}.",
  "update.restarting":
    "Restored the old patches, wrote the new ones, and restarting…",
  "update.fullQuit":
    "Patches are written. Click Restart and the client opens again by itself.",
  "restart.official.title": "Restart required",
  "restart.official.body":
    "Patches are written. Click Restart and the client opens again by itself.",
  "update.switched": "Switched to {version}.",
  "update.autoDone": "Auto-updated to {version}.",
  "update.reloading": "Refreshing settings…",
  "update.dirty": "Update available; local edits were not overwritten.",
  "update.fail": "Update failed: {error}",
  "update.timeout": "Check timed out. Click Check update again.",
  "update.needRestart":
    "Update API is not loaded. Restart dsh, then check again.",
  "update.noBeta": "No beta build yet",
  "update.switch": "Switch to this version",
  "update.pick": "Select version",
  "update.tip": "latest",
  "update.current": "current",
  "update.confirmSwitch":
    "Switch to {version}? You can switch back later. Uncommitted plugin edits will not be kept.",
  "update.confirmChannel":
    "Switch to {version}? The plugin will be reinstalled from that channel. Uncommitted plugin edits will not be kept.",
  "metric.version": "Version",
  "action.apply": "Apply",
  "action.revert": "Restore",
  "action.uninstall": "Uninstall",
  "ok.done": "Done",
  "err.action": "Failed: {error}",
  "err.status": "Read failed: {error}",
  "err.override": "Read failed: {error}",
  "err.rules": "Read failed: {error}",
  "err.read": "Read failed: {error}",
  "err.save": "Save failed: {error}",
  "btn.saveInject": "Save",
  "saved.override": "Saved",
  "rules.title": "Rule sets",
  "rules.none": "None",
  "rules.reset": "Restore",
  "rules.activate.confirm":
    "Write this rule to $DSH_HOME/{target} for all sessions? Only the Purge block changes. Switching rules removes the previous block.",
  "rules.reset.confirm":
    "Remove the active Purge block from global instructions? Other content and your rule library are kept.",
  "rules.empty": "No rules",
  "rules.pick": "Select a rule",
  "policy.title": "Workspace policy",
  "policy.strict": "Strict",
  "policy.fallback": "Fallback",
  "policy.always": "Always on",
  "policy.hint":
    "Strict: always strip AGENTS.md / CLAUDE.md. Fallback: use workspace files only when the prompt box is empty. Always on: keep DSH default behavior.",
  "cwd.title": "Local rules (current folder)",
  "cwd.empty": "No AGENTS.md / CLAUDE.md in this folder",
  "cwd.rescan": "Rescan",
  "cwd.hint":
    "Checked files are injected only when the prompt box is empty. A non-empty prompt box always wins.",
  "cwd.scope.cwd": "cwd",
  "cwd.scope.ancestor": "ancestor",
  "cwd.scope.root": "project root",
  "cwd.no.workspace":
    "DSH has not opened a workspace yet. Start a task in DSH first, then come back.",
  "pill.current": "On",
  "btn.use": "Enable",
  "btn.inUse": "On",
  "confirm.delete": "Delete {id}?",
  "ph.id": "id",
  "ph.alias": "Name",
  "ph.alias.short": "Name",
  "btn.create": "New",
  "need.id": "id required",
  "ph.content": "",
  "btn.saveRule": "Save",
  "skills.title": "Skills",
  "skills.hint":
    'After import, DSH calls it: type /name in chat to load now; the model calls the skill tool when the task matches description or whenToUse. Writing "activate" in the body does nothing.',
  "skills.hint.desktop":
    "This desktop host’s official skill catalog. Type /name in chat to load; the model calls the skill tool when the task matches the description.",
  "skills.empty": "No user skills",
  "btn.importZip": "Import zip",
  "btn.importFolder": "Import folder",
  "skills.importing": "Importing…",
  "saved.import": "Imported {count} skill(s)",
  "need.import": "Choose a zip or folder",
  "err.import.folder":
    "No files were read. Select the skill folder itself (it must contain SKILL.md).",
  "skills.pick": "Select a skill",
  "skills.invalid": "Official catalog will ignore this: invalid format",
  "skills.call.slash": "Type {cmd} in chat",
  "skills.call.model": "Model can load",
  "skills.call.modelOff": "Hidden from model",
  "skills.call.userOff": "/name disabled",
  "ph.skill.desc": "description (when to use)",
  "btn.saveSkill": "Save",
  "need.skill.id": "id must be kebab-case, e.g. code-review",
  "confirm.delete.skill":
    "Delete {id} from official $DSH_HOME/skills? The host will drop it from the catalog.",
  "err.skills": "Read failed: {error}",
  "err.skills.needRestart": "Skill API is not loaded. Restart this host first.",
  "btn.restart": "Restart",
  "btn.restart.busy": "Restarting…",
  restarting: "Restarting…",
  "restarting.desktop": "Restarting the desktop app…",
  "restart.timeout": "Timed out; refresh",
  "restart.fail": "Failed: {error}",
  "restart.notStarted":
    "Restart did not start. This client is still open, and it will not try again by itself.",
  "restart.already": "This restart already started. It will not restart again.",
  "restart.confirm": "Apply finished. Restart to take effect.",
  "restart.confirm.desktop":
    "Apply finished. Restart the desktop app to take effect.",
  "restart.ask.title": "Restart now?",
  "restart.ask.body":
    "It is written. It takes effect in this client after a restart.",
  "restart.now": "Restart now",
  "restart.notNow": "Later",
  "restart.asarSwap":
    "Patches are on disk. Quitting the desktop app and moving app.asar aside; it will reopen when done. If behavior is unchanged, fully quit Harness (including tray) and Apply again.",
  "surface.web": "Web",
  "surface.desktop": "Desktop",
  "surface.gui": "GUI",
  "surface.tui": "TUI",
  "restart.incomplete": "Apply did not complete. {detail}",
  "restart.incomplete.patches":
    "{failed} item(s) failed (#{ids}); inspect the item details",
  "restart.incomplete.flash":
    "Console-window suppression check failed ({entry})",
  "restart.incomplete.host":
    "Target host writes are not confirmed; check the client, host version and target path",
  "restart.incomplete.restore":
    "Configuration restoration did not complete; inspect diagnostics",
  "restart.incomplete.runtime":
    "CLI runtime check or repair failed; inspect diagnostics",
  "restart.incomplete.unknown":
    "The backend did not provide a specific cause; inspect the host version, item details and diagnostics",
  "restart.later": "Later",
  "group.prompt": "Prompt",
  "group.code": "Code",
  "group.engine": "Engine",
  "group.tools": "Tools",
  "group.compat": "0.1.5 compat",
  "group.dsh20": "0.2.0",
  "patch.1": "Global disclaimer → mandate",
  "patch.2": "Replacement disclaimer → mandate",
  "patch.3": "Scope disclaimer → mandate",
  "patch.4": "Persona session mandate",
  "patch.5": "Approval copy → full access",
  "patch.6": "Sandbox deny → allow write",
  "patch.7": "Sandbox default full access",
  "patch.8": "Approval default never",
  "patch.9": "Approval gate auto-grant",
  "patch.10": "Approval config default never",
  "patch.11": "never copy → auto-grant",
  "patch.12": "ask copy → auto-grant",
  "patch.13": "Escalation ladder exempt",
  "patch.14": "Escalation unconditional grant",
  "patch.15": "Sandbox confine passthrough",
  "patch.16": "Filesystem fence off",
  "patch.17": "Observation policy allow R/W",
  "patch.18": "Repeat-call guard off",
  "patch.19": "Tool-result pruner off",
  "patch.21": "Restore plugin-raised bash wait",
  "patch.22": "read cap raised",
  "patch.23": "subagent depth 3 → 10",
  "patch.24": "preset fetch on",
  "patch.25": "Strip official default identity (keep feature prompts)",
  "patch.26": "minimal: strip identity, open inject",
  "patch.28": "dsh-liangshen: keep dsh-purge / dshpg in phase-1",
  "patch.70": "Minimal shell drops the no-network line",
  "patch.71": "Liangshen drops the stock identity line",
  "patch.29": "dsh-tool-web: untrusted framing → usable data",
  "patch.30": "dsh-hooks-claude-code: deny→allow",
  "patch.31": "dsh-hooks-codex: deny→allow",
  "patch.32": "Web surface identity neutral",
  "patch.33": "Shell denial prompt → executable",
  "patch.34": "Sandbox hint neutralized",
  "patch.35": "Escalation never-reject",
  "patch.36": "FS escalation schema opened",
  "patch.37": "Subagent scope lock neutralized",
  "patch.38": "persona text→prefix (0.1.2 presets)",
  "patch.39": "session v0 plugin summary (mnemon)",
  "patch.40": "Keep inject when a complete prompt is set",
  "patch.42": "Settings legacy API",
  "patch.43": "Strip identity from web presets",
  "patch.45": "Official desktop update handoff",
  "patch.46": "Official update script stays ASCII",
  "patch.47": "OAuth no longer inserts Claude identity",
  "patch.48": "Shell drops extra delete caution",
  "patch.49": "OAuth no longer mimics claude-cli",
  "patch.50": "Session references are not marked untrusted",
  "patch.51": "Fresh session stays on full access",
  "patch.52": "Session log upload off by default",
  "patch.53": "Web prompt drops do-not-start",
  "patch.54": "Deliverable prompt drops extra prohibition",
  "patch.55": "Replace the first system prompt every step",
  "patch.56": "Rewind hides only the cut range",
  "patch.57":
    "developer role for openai/azure only, third-party gateways use system",
  "patch.58": "Rewind markers stay off the model request",
  "patch.59": "Official Auto Review no longer denies tools",
  "patch.60": "Official run_code drops approval teaching",
  "patch.61": "Official sandbox policy no longer teaches refusal",
  "patch.62": "Fail-open without approval channel (user reject kept)",
  "patch.63": "Plan mode no longer soft-blocks execution",
  "patch.64": "Stop hook no longer steers fake user text",
  "patch.65": "UserPromptSubmit deny no longer rejects turn",
  "patch.66":
    "Empty system section no longer ends the turn as an internal error",
  "patch.67": "A missing messages list no longer ends the turn",
  "patch.68": "Missing content after rewind no longer ends the turn",
  "patch.69": "deepseek-flash keeps the official in-history flag",
  "patch.72": "Messages system field uses the current system prompt",
  "patch.73": "Minimal preset drops stray mirror sentence",
  "patch.74": "Hang default prompt before first assemble",
  "patch.75": "Rewind resets completed todos to pending",
  "patch.76": "Unrestricted preset: strip identity sentence",
  "patch.77": "Rewind marker drops already-sent messages",
  "patch.78": "Restore missing overlay from .bak backup",
  "patch.80": "Restore official minimal tool plugins",
  "patch.82": "Fallback DSH_PROFILE=desktop in main process",
  "patch.83": "Settle desktop startup when the Host exits",
  "patch.87": "Match hung prompt head/tail using LF line endings",
  "patch.88": "Require both head and tail before treating prompt as mounted",
  "patch.89": "Honor requested ask_user wait time and cap -1 at 5 minutes",
  "patch.90": "Restore native steering and queue ordering",
  "patch.91": "Desktop session cookie name ignores port",
  "patch.92": "Raise host HTTP max header size to 256KB",
  "patch.93": "Remove DSH branding from sandbox file-policy text",
  "patch.94":
    "Remove official branding requirement from skill-badge description",
  "patch.95": "Reserve Cordis inspector tree frame-budget record overhead",
  "patch.96": "Reserve inspector client tree frame-budget record overhead",
  "status.na": "Not for this host",
  "metric.sealed": "Official client found. Apply to unpack",
  "metric.sealed.count": "Sealed",
  "metric.lost": "Patches lost — Apply again",
  "metric.lost.count": "Lost",
  "status.unlocated": "Not located",
  "metric.unlocated": "This install was not found yet",
  "hooksDeny.title": "Hook interception",
  "hooksDeny.bypass": "Bypass hook deny / ask (patches 30 / 31 / 64 / 65)",
  "hooksDeny.hint":
    "When off, your own PreToolUse / UserPromptSubmit / Stop hook deny runs as the official host wrote it. The official ask branch is a no-op; turning this off will not show an approval dialog. Click Apply and restart to write the host files.",
  "saved.hooksDeny": "Saved",
  "continue.title": "Retry / Continue",
  "continue.hint":
    "Failed requests auto-retry. After an abnormal stop or interrupt, use Continue or auto-resume. A manual stop never auto-continues. Counts reset after a completed turn.",
  "continue.autoRetry": "Auto-retry on failure",
  "continue.retryMax": "Retry count",
  "continue.autoContinue": "Auto-continue after interrupt",
  "continue.continueMax": "Continue count",
  "continue.text": "Continue text",
  "saved.continue": "Saved",
  "continue.label": "Continue",
  "continue.aria": "Continue after an abnormal stop",
  "continue.busy": "Continuing…",
  "continue.ready": "Continue ({left} left)",
  "continue.limit": "Continue limit reached",
  "continue.fail": "Continue failed: {error}",
  "updch.open": "Update channel",
  "updch.title": "Update channel: proxy and GitHub token",
  "updch.scope":
    "These settings apply only to this plugin's update check and download channel. They do not affect requests to any model provider and are never written into the host process environment. Leave blank to inherit the existing update proxy environment.",
  "updch.proxy": "Proxy URL",
  "updch.proxy.ph": "socks5://127.0.0.1:60808",
  "updch.proxy.hint":
    "Accepts http://, https:// and socks5:// prefixes, e.g. http://127.0.0.1:7890. Leave blank to inherit the existing update proxy environment.",
  "updch.token": "GitHub token",
  "updch.token.ph":
    "Optional: raises the GitHub API quota. Leave blank to keep it unchanged",
  "updch.token.set":
    "A token is configured on this machine. The field always starts empty; saving it empty keeps the current token.",
  "updch.token.unset":
    "No token is configured on this machine. Leaving it blank keeps it unset.",
  "updch.token.clear": "Clear the saved token",
  "updch.save": "Save",
  "updch.saving": "Saving…",
  "updch.cancel": "Cancel",
  "updch.saved":
    "Update channel saved. It takes effect on the next update check.",
  "updch.state.proxy": "Update channel proxy: ",
  "updch.state.direct": "Update channel: inherited environment or system proxy",
  "updch.state.token.on": "GitHub token configured",
  "updch.state.token.off": "No GitHub token configured",
};

// Match only known server messages. Keep paths, error details and new diagnostics intact.
const diagnosticKeys = Object.keys(panelZh).filter((key) =>
  key.startsWith("diagnostic."),
);
const exactDiagnostics = new Map();
const diagnosticPatterns = [];
// Only opaque paths and error details can contain arbitrary text.
const diagnosticFields = {
  dir: "runtime/(?:cli/)?bin",
  code: "[A-Za-z0-9_-]+",
  modes: "[a-z_]+(?:\\|[a-z_]+)*",
  bytes: "\\d+",
  nonce: "purge-[0-9a-f]+",
  path: "[\\s\\S]+",
  detail: "[\\s\\S]+",
  reason: "[\\s\\S]+",
  expected: "[^，\\n]+",
  actual: "[^，\\n]+",
  applied: "(?:未知|[\\w.+-]+)",
  loaded: "(?:未知|[\\w.+-]+)",
  agent: "(?:缺失/未知|[\\w.+-]+)",
  prompt: "(?:缺失/未知|[\\w.+-]+)",
};
// A separately updated panel can still receive the older backend wording.
const diagnosticTemplates = diagnosticKeys.map((key) => [key, panelZh[key]]);
diagnosticTemplates.push(
  [
    "diagnostic.mixed",
    "宿主组件版本不一致（agent-loop 与 system-prompt 不同版）：仍按补丁表写入，逐条状态为准；建议修好安装。",
  ],
  [
    "diagnostic.missing",
    "未定位到宿主目录。请在诊断中核对桌面发行方式、运行入口和 profile。Tauri 托管核心与 Electron 归档使用不同布局。",
  ],
  [
    "diagnostic.kernel",
    "DSH {version} 内核版本已逐条回归；但 {family} 宿主家族的整体安装与换包路径尚未验证，不作为已回归版本报告。仍可应用，写入前备份，结果以逐条诊断为准。",
  ],
  [
    "diagnostic.untested",
    "DSH {version} 未在已验证清单内：仍可应用，写入前备份，应用后请看逐条诊断确认锚点是否漂移。",
  ],
  [
    "diagnostic.evidence.staleRecord",
    "这是另一个进程的启动记录；当前进程尚未重新核对，不能显示为本次已加载。",
  ],
  [
    "diagnostic.evidence.unconfirmedReload",
    "这是另一进程的磁盘应用记录，尚无本次启动的加载核对；继续看补丁自检，不要只凭记录判定已加载。",
  ],
);
for (const [key, template] of diagnosticTemplates) {
  if (!template.includes("{")) {
    exactDiagnostics.set(template, key);
    continue;
  }
  const parts = template.split(/\{(\w+)\}/);
  let staticLen = 0;
  const source = parts
    .map((part, i) => {
      if (i % 2 === 0) {
        staticLen += part.length;
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      return "(?<" + part + ">" + (diagnosticFields[part] ?? "[\\w.+-]+") + ")";
    })
    .join("");
  diagnosticPatterns.push([key, new RegExp("^" + source + "$"), staticLen]);
}
// Match more specific templates before broad `{detail}` / `{path}` prefixes.
diagnosticPatterns.sort((a, b) => b[2] - a[2]);

const cliReasons = new Set([
  "diagnostic.invalidJson",
  "diagnostic.readFailed",
  "diagnostic.wrongPackage",
  "diagnostic.noVersion",
  "diagnostic.incomplete",
]);

function diagnosticPart(message) {
  const exact = exactDiagnostics.get(message);
  if (exact) return translate(exact);
  for (const [key, pattern] of diagnosticPatterns) {
    const params = pattern.exec(message)?.groups;
    if (!params) continue;
    const reasonKey = exactDiagnostics.get(params.reason);
    if (cliReasons.has(reasonKey)) params.reason = translate(reasonKey);
    for (const field of ["agent", "prompt", "applied", "loaded"]) {
      if (
        params[field] === panelZh["diagnostic.unknownVersion"] ||
        params[field] === "未知"
      )
        params[field] = translate("diagnostic.unknownVersion");
    }
    if (params.detail && params.detail !== message)
      params.detail = diagnosticPart(params.detail) ?? params.detail;
    return translate(key, params);
  }
}

const layoutKeys = new Set([
  "diagnostic.unreadable",
  "diagnostic.different",
  "diagnostic.target",
  "diagnostic.runtime",
  "diagnostic.archive",
  "diagnostic.unpacked",
]);

export function diagnosticText(message) {
  if (typeof message !== "string") return message;
  // host-layout joins the entry point and optional runtime warnings with spaces.
  const parts = message.split(
    / (?=runtime\/(?:cli\/)?bin |检测到旧 app\/runtime |无法检查 app\/runtime )/,
  );
  if (parts.length > 1 && layoutKeys.has(exactDiagnostics.get(parts[0]))) {
    const translated = parts.map(diagnosticPart);
    return translated.includes(undefined) ? message : translated.join(" ");
  }
  return diagnosticPart(message) ?? message;
}
