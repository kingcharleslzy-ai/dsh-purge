// English localization layer for the embedded Lab UI (vendor/drill.js).
// Zero overhead in Chinese mode; in English mode, translates only intrinsic DOM
// text nodes and display attributes (title, placeholder, aria-label, alt) via
// O(1) exact Map lookups and anchored templates, leaving user/target data intact.

const HAS_CJK = /[\u4e00-\u9fff]/;

export const DRILL_EXACT = new Map([
  // Categories, roles, evidence, statuses & priorities
  ["远程命令执行", "Remote Code Execution"],
  ["反序列化", "Deserialization"],
  ["文件上传 getshell", "File Upload / WebShell"],
  ["SQL 注入", "SQL Injection"],
  ["未授权访问", "Unauthorized Access"],
  ["认证绕过 / 越权", "Auth Bypass / Privilege Escalation"],
  ["弱口令 / 爆破", "Weak Credentials / Brute Force"],
  ["目录穿越 / 任意文件读", "Path Traversal / Arbitrary File Read"],
  ["信息泄露", "Information Disclosure"],
  ["提权 / 横向", "Privilege Escalation / Lateral Movement"],
  ["隧道 / 代理", "Tunnel / Proxy"],
  ["其它", "Other"],
  ["其他", "Other"],
  ["主会话（指挥）", "Main Session (Coordinator)"],
  ["信息收集", "Reconnaissance"],
  ["资产梳理", "Asset Assessment"],
  ["漏洞发现", "Vulnerability Discovery"],
  ["漏洞利用", "Exploitation"],
  ["内网渗透", "Internal Network"],
  ["现场截图", "Live screenshot"],
  ["记录生成的证据摘录", "Evidence excerpt from logs"],
  ["载入中…", "Loading…"],
  ["证据 ", "Evidence "],
  [
    "由当日记录生成的证据摘录，不是现场截图 —— 报告里同样会标注",
    "Evidence excerpt generated from daily logs, not a live screenshot (labeled the same way in reports)",
  ],
  ["证据", "Evidence"],
  [
    "　·　由当日记录生成（非现场截图）",
    " · Generated from logs (not a live screenshot)",
  ],
  ["　·　点击任意处关闭", " · Click anywhere to close"],
  ["证据截图", "Evidence Screenshots"],
  ["显示 ", "Showing "],
  [" 张", " image(s)"],
  ["被动", "Passive"],
  ["主动", "Active"],
  ["未知", "Unknown"],
  ["已复制：", "Copied: "],
  [
    "复制失败（浏览器未授权剪贴板）—— 请手动选中文本复制",
    "Copy failed (clipboard permission denied) — select the text manually",
  ],
  ["未测试", "Untested"],
  ["测试中", "Testing"],
  ["已测试", "Tested"],
  ["被封禁", "Blocked"],
  ["已放弃", "Abandoned"],
  ["无攻击面", "No Attack Surface"],
  ["高", "High"],
  ["中", "Medium"],
  ["低", "Low"],
  ["未评", "Unrated"],
  ["查询失败", "Query failed"],

  // AssetsTab & DiscoveryView
  ["全部 C 段", "All /24 Subnets"],
  [" 个网段", " subnets"],
  [
    "正在跑的扫描 / 探测与进度（5 秒自动刷新）",
    "Active scans / probes and progress (auto-refreshes every 5s)",
  ],
  ["当前测试", "Active Testing"],
  [
    "当前测试（既非内网也非外网）",
    "Active Testing (neither internal nor external)",
  ],
  ["测", "Test"],
  ["正在跑的扫描与探测", "Active Scans & Probes"],
  ["收起本组", "Collapse group"],
  ["展开本组", "Expand group"],
  ["收起本组（并切回资产列表）", "Collapse group (and return to assets list)"],
  ["展开本组（并切回资产列表）", "Expand group (and return to assets list)"],
  ["（并切回资产列表）", " (and return to assets list)"],
  ["内网", "Intranet"],
  ["外网", "Internet"],
  [" 个 C 段", " /24 subnets"],
  [" 资产", " assets"],
  ["未知归属", "Unknown owner"],
  [" · 存活 ", " · Alive "],
  [" 台", " hosts"],
  ["筛选 C 段 ", "Filter /24 subnet "],
  ["内", "Int"],
  ["外", "Ext"],
  ["外网资产", "External Assets"],
  ["内网资产", "Internal Assets"],
  ["搜索 IP / 域名 / 指纹（回车）", "Search IP / domain / fingerprint (Enter)"],
  ["搜索", "Search"],
  ["服务", "Service"],
  ["端口", "Ports"],
  ["内外网不限", "All networks"],
  ["仅外网资产", "External only"],
  ["仅内网资产", "Internal only"],
  [
    "按端口来源过滤（列表已不再单列显示，详情里可见）",
    "Filter by port provenance (hidden as a column; shown in details)",
  ],
  ["来源不限", "All sources"],
  ["仅被动", "Passive only"],
  ["仅主动", "Active only"],
  ["易打性不限", "All priorities"],
  ["易打（高）", "High priority"],
  ["一般（中）", "Medium priority"],
  ["难打（低）", "Low priority"],
  ["测试状态不限", "All test states"],
  ["重新拉取快照与当前视图数据", "Reload snapshot and current view data"],
  ["刷新", "Refresh"],
  ["列表", "List"],
  [
    "按发现时间看资产（什么时候发现、哪天收了多少）",
    "View assets by discovery time (when found and daily counts)",
  ],
  ["发现时间", "Timeline"],
  ["域名", "Domains"],
  ["点击筛选 / 再点取消", "Click to filter / click again to clear"],
  ["台资产", " assets"],
  ["存活", "Alive"],
  ["待测", "Pending"],
  ["已测", "Tested"],
  ["放弃", "Abandoned"],
  ["列表排序方式", "Sort order"],
  ["排序：易打性优先", "Sort: Priority first"],
  ["排序：待测优先", "Sort: Pending first"],
  ["排序：最近发现优先", "Sort: Newest first"],
  ["排序：端口多优先", "Sort: Most ports first"],
  ["排序：按 IP", "Sort: By IP"],
  ["易打", "Priority"],
  ["测试状态", "Test Status"],
  ["开放端口 / 服务", "Open Ports / Services"],
  ["指纹", "Fingerprints"],
  ["发现时间：", "Discovered: "],
  ["未记录", "Not recorded"],
  ["发现时间未知", "Discovery time unknown"],
  ["封", "Blk"],
  ["未知服务", "Unknown service"],
  ["未知工具", "Unknown tool"],
  ["测试", "Testing"],
  ["未测过", "Not tested yet"],
  ["易打性", "Priority"],
  ["未评估", "Not assessed"],
  ["攻击面", "Attack Surface"],
  ["未记录（开放端口见下）", "Not recorded (see open ports below)"],
  ["无开放端口", "No open ports"],
  ["收起资产详情", "Collapse asset details"],
  ["展开资产详情", "Expand asset details"],
  ["收起全部 ▲", "Collapse all ▲"],
  [
    "展开全部（端口 · 指纹 · 采集溯源 · 测试记录）▼",
    "Expand all (Ports · Fingerprints · Provenance · Notes) ▼",
  ],
  ["主机名", "Hostname"],
  [
    '本条资产第一次进入资产库的时刻（重复采集只刷新"最近采集"）',
    'When this asset was first recorded (re-scans update only "Last seen")',
  ],
  ["最近采集", "Last Seen"],
  ["数据源首见", "First Seen by Source"],
  ["C 段", "/24 Subnet"],
  ["来源", "Source"],
  ["被动端口 ", "Passive ports "],
  [" · 主动端口 ", " · Active ports "],
  ["采集溯源（最近 8 条）", "Collection Provenance (latest 8)"],
  ["加载中…", "Loading…"],
  ["没有匹配的资产", "No matching assets"],
  [" 个资产", " assets"],
  [
    "该 C 段下暂无域名（切换到「全部 C 段」看全量）",
    'No domains in this /24 subnet (switch to "All /24 Subnets" to view all)',
  ],
  [
    "暂无域名数据（信息收集阶段会写入域名）",
    "No domains yet (populated during reconnaissance)",
  ],
  ["URL（可点击）", "URL (clickable)"],
  ["标题", "Title"],
  ["资产", "Asset"],
  ["该 C 段下暂无 Web 资产", "No web assets in this /24 subnet"],
  [
    "暂无 Web 资产（HTTP 探测后会写入 URL 与标题）",
    "No web assets yet (URLs and titles are populated after HTTP probing)",
  ],
  ["加载失败", "Failed to load"],
  ["资产发现时间线", "Asset Discovery Timeline"],
  ["共 ", "Total "],
  [" 台 · 最早 ", " hosts · Earliest "],
  [" · 最近 ", " · Latest "],
  [
    '（发现时间 = 第一次进入资产库的时刻；重复采集只刷新"最近采集"）',
    '(Discovered = first entry in store; re-scans update only "Last seen")',
  ],
  ["还没有资产。", "No assets yet."],
  ["按天统计", "Daily Breakdown"],
  [" 台（内网 ", " hosts (Intranet "],
  [" / 外网 ", " / Internet "],
  ["这一天没有新增资产。", "No new assets discovered on this date."],
  ["时间未知", "Unknown time"],
  [" 端口", " ports"],

  // PromptsTab
  ["读取失败", "Read failed"],
  [
    "当前为内置默认提示词（创建靶标后可按靶标保存修改）",
    "Showing built-in default prompts (create a target to save per-target edits)",
  ],
  ["请先创建靶标，再保存提示词", "Create a target before saving prompts"],
  ["保存失败", "Save failed"],
  ["已保存", "Saved"],
  [
    "请先创建靶标，再恢复默认提示词",
    "Create a target before restoring default prompts",
  ],
  ["恢复失败", "Restore failed"],
  ["（空）", "(empty)"],
  ["提示词", "Prompts"],
  [
    "把当前角色恢复成内置最新版提示词",
    "Restore this role to the latest built-in prompt",
  ],
  ["恢复默认为当前", "Restore Role Default"],
  [
    "四个角色全部恢复成内置最新版提示词",
    "Restore all four roles to the latest built-in prompts",
  ],
  ["全部恢复默认", "Restore All Defaults"],
  ["保存中…", "Saving…"],
  ["保存", "Save"],
  ["该角色的系统提示词（Markdown）", "System prompt for this role (Markdown)"],
  ["保存后写入 agents/", "Saves to agents/"],
  [
    ".md。子会话任务第一行写 redteamRole: recon、assess、vuln-scan、exploit 或 internal 后，对应文件进入系统提示词。",
    ".md. Start a sub-session task with `redteamRole: recon`, `assess`, `vuln-scan`, `exploit`, or `internal` to load its prompt.",
  ],

  // SkillsTab
  ["仅人工", "Manual only"],
  [
    "官方技能目录，不按红队工具路径检查",
    "Official skill catalog; not checked against red-team tool paths",
  ],
  ["官方", "Official"],
  [
    "可用：技能正文可以加载。缺的外部工具或密钥记在详情里，不阻止调用。",
    "Available: skill body can load. Missing external tools or keys are noted in details and do not block invocation.",
  ],
  ["可用", "Available"],
  ["不可用", "Unavailable"],
  ["（无描述）", "(no description)"],
  ["本插件自带", "Bundled"],
  ["红队技能", "Lab Skills"],
  ["官方技能", "Official Skills"],
  ["过滤技能", "Filter skills"],
  [
    "只看有明确缺口（缺 key / 缺本机路径 / 基础设施还是占位符）或判不了可用性的技能",
    "Show only skills with known gaps (missing keys, tool paths, or placeholder config) or unknown availability",
  ],
  [
    "技能正文或环境变量刚改过？点这里跳过 30 秒缓存重查",
    "Updated skill files or environment variables? Click to bypass the 30s cache and recheck",
  ],
  ["重新检查技能可用性", "Recheck skill availability"],
  ["重查可用性", "Recheck"],
  ["红队 ", "Lab "],
  [" · 官方 ", " · Official "],
  [
    "（技能多来自其它插件注册的根或你自己的技能目录；本插件只自带 ",
    " (most skills come from other plugins or your own directories; this plugin bundles ",
  ],
  [" 个）", ")"],
  ["技能目录（DSH 原生）", "Skill Catalog (DSH Native)"],
  ["刷新中…", "Refreshing…"],
  [
    "该模块的宿主代码已更新，需重启一次当前宿主（官方 exe / 社区版 / dsh web）后生效",
    "Host code for this module was updated; restart DSH to take effect",
  ],
  ["描述", "Description"],
  ["何时使用", "When to Use"],
  ["类型", "Type"],
  [
    "官方技能。由宿主按任务调用，不按红队工具路径检查。",
    "Official skill. Invoked by the host per task; not checked against red-team tool paths.",
  ],
  ["可用性", "Availability"],
  ["不可用（有明确缺口）", "Unavailable (known gaps)"],
  ["未知（正文读不到）", "Unknown (body unreadable)"],
  ["未装上的外部工具", "Missing External Tools"],
  ["缺口", "Gaps"],
  ["需要你提供", "Required Configuration"],
  ["文件", "File"],
  [
    "技能由 DSH 原生 skill 体系管理，红队智能体通过 skill 工具调用。",
    "Managed by DSH's native skill system and invoked by agents via the skill tool.",
  ],
  ["缓存于 ", "Cached at "],
  ["检查于 ", "Checked at "],
  ["现在跑不起来的技能：", "Currently unavailable skills: "],
  ["…另有 ", "…and "],
  [" 个目录（共 ", " more directories (total "],
  [" 个技能）", " skills)"],
  ["左侧选择技能查看内容", "Select a skill on the left to inspect it"],

  // FindingsTab & HttpBlock
  ["严重", "Critical"],
  ["高危", "High"],
  ["中危", "Medium"],
  ["低危", "Low"],
  ["信息", "Info"],
  ["待验证", "Unverified"],
  ["已确认", "Confirmed"],
  ["误报", "False Positive"],
  ["已利用", "Exploited"],
  ["已修复", "Fixed"],
  ["(未指定目标)", "(no target specified)"],
  ["证据摘要", "Summary"],
  ["原始报文", "Raw HTTP"],
  ["文本", "Text"],
  ["复制", "Copy"],
  ["HTTP 证据", "HTTP Evidence"],
  ["▸ 请求（可直接粘进 Burp Repeater）", "▸ Request (ready for Burp Repeater)"],
  ["▸ 响应", "▸ Response"],
  [
    "缺失 —— 未验证/无证据的漏洞不计入报告，请补 redteam_http_evidence_add",
    "Missing — unverified findings without evidence are excluded from reports; add via redteam_http_evidence_add",
  ],
  ["更新失败", "Update failed"],
  ["拿到权限", "Access Gained"],
  ["等级", "Severity"],
  ["漏洞 / 编号", "Finding / ID"],
  ["目标", "Target"],
  ["拿到什么", "Outcome"],
  ["状态", "Status"],
  ["置信", "Confidence"],
  [
    "未记录 —— 拿到权限/成果后请用 redteam_vuln_update 补 gained（例：服务器权限、内网隧道、后台管理员账号）",
    "Not recorded — update `gained` via redteam_vuln_update once access or impact is achieved",
  ],
  ["攻击文件", "Attack Files"],
  ["(未命名)", "(unnamed)"],
  [
    "（无）用 redteam_attack_file_add 把这条漏洞打通的脚本/马/EXP 归档，并带上 vuln_id",
    "(none) Archive working scripts/exploits with redteam_attack_file_add and attach vuln_id",
  ],
  ["确认", "Confirm"],
  ["未记录权限", "Access not recorded"],
  ["暂无漏洞记录", "No findings yet"],
  ["搜索标题 / CVE / 目标（回车）", "Search title / CVE / target (Enter)"],
  ["全部等级", "All severities"],
  ["全部状态", "All statuses"],
  ["凭据 · ", "Credentials · "],
  [
    "（明文直显，注意屏幕分享/录屏）",
    " (plaintext shown — watch out during screen sharing)",
  ],
  ["点击可全选", "Click to select all"],
  [
    "未记明文 —— 请用 redteam_credential_add 的 secret_value 补上，面板才能直显",
    "Plaintext not recorded — add secret_value via redteam_credential_add to display here",
  ],
  ["备注：", "Note: "],
  [
    "暂无凭据（拿到口令/密钥/Hash 后用 redteam_credential_add 落库，秒级可复用）",
    "No credentials yet (store passwords, keys, or hashes via redteam_credential_add)",
  ],
  ["暂无", "None"],
  ["漏洞", "Findings"],
  ["凭据", "Credentials"],
  ["访问会话", "Access Sessions"],
  ["展开所有目标", "Expand all targets"],
  ["全部展开", "Expand All"],
  ["收起所有目标", "Collapse all targets"],
  ["全部收起", "Collapse All"],
  ["当前：按目标聚合（先看哪台被打下什么）", "View: Grouped by target"],
  ["当前：平铺每条漏洞", "View: Flat list of findings"],
  ["按目标聚合", "Group by Target"],
  ["平铺列表", "Flat List"],
  [
    "攻击文件按靶标目录组织（原「攻击文件」页签）；每条漏洞的关联文件也能在该漏洞详情里直接看到。",
    "Attack files are organized by target folder; linked files also appear inside each finding's details.",
  ],
  [" 目前有 ", " Currently "],
  [
    " 个文件没挂 vuln_id，建议补上以便与漏洞对应。",
    " file(s) lack a vuln_id; attach one to link them to findings.",
  ],

  // ChainTab
  ["获得权限", "Access Gained"],
  ["内网突破", "Intranet Pivot"],
  ["敏感数据", "Sensitive Data"],
  ["利用漏洞", "Exploited Vulnerability"],
  ["次数", "Hits"],
  ["记录", "Record"],
  ["结果与证据", "Result & Evidence"],
  [
    "同一资产同一端口只算分值最高的一条",
    "Only the highest-scoring hit per host & port counts",
  ],
  ["服务已拿满 · 不计分", "Service capped · 0 pts"],
  ["动作：", "Action: "],
  ["（未命名步骤）", "(unnamed step)"],
  ["（推断）", " (inferred)"],
  ["还没有产生得分的资产", "No scoring assets yet"],
  ["本阶段命中 ", "Stage hits: "],
  ["本阶段还没有得分", "No score in this stage yet"],
  ["跨越靶标边界的通道 · ", "Target-Boundary Tunnels · "],
  [" 条", " item(s)"],
  ["（另有 ", " ("],
  [
    " 条只在自己 VPS/自建服务器上，不算突破）",
    " more on own VPS only — not counted as boundary breach)",
  ],
  [
    "⚠️ 现有的通道都在自己的服务器上，没有碰到目标 —— 不计边界突破。需要目标侧发起的通道（反弹 shell 到我这 / 目标上跑 frp 客户端 / 经目标 WebShell 的 suo5）。",
    "⚠️ Existing tunnels run only on your own servers and do not cross the target boundary. Use a target-side tunnel (reverse shell, frp client on target, or suo5 via WebShell).",
  ],
  [
    "还没有建立隧道（建好后用 redteam_tunnel_add 登记）",
    "No tunnels registered yet (register via redteam_tunnel_add)",
  ],
  ["阶段目标", "Stage Goal"],
  ["台资产拿到分", " scoring assets"],
  ["内 ", "Int "],
  ["外 ", "Ext "],
  ["攻击链", "Attack Chain"],
  [
    "信息收集 → 互联网资产权限 → 边界突破 → 内网资产权限 → 靶标权限",
    "Recon → External Access → Boundary Pivot → Internal Access → Target Control",
  ],
  [
    "竖向攻击链：逐阶段向下看细节",
    "Vertical attack chain: inspect each stage in detail",
  ],
  ["链路 A", "Chain A"],
  [
    "横向攻击链：一屏看完五个阶段",
    "Horizontal attack chain: all five stages at a glance",
  ],
  ["链路 B", "Chain B"],
  [
    "还没有得分记录。拿到成果后用 redteam_score_hit 记分，这条链才会长出来。",
    "No score hits yet. Record achievements with redteam_score_hit to populate the chain.",
  ],
  ["其他得分", "Other Scores"],

  // ReportTab
  ["生成失败", "Generation failed"],
  ["还没有可交付的成果", "No deliverable outcomes yet"],
  ["复制请求", "Copy Request"],
  ["目标 ", "Target "],
  ["拿到 ", "Gained "],
  ["利用漏洞 ", "Exploited "],
  ["结果 ", "Result "],
  ["取得时间 ", "Achieved at "],
  ["复现步骤（点击展开）", "Reproduction Steps (click to expand)"],
  ["复现材料待补", "Reproduction incomplete"],
  ["可复现", "Reproducible"],
  [
    "⚠️ 没有关联的攻击步骤：说不清这一步是怎么做的。请用 redteam_chain_add 补上动作（title / detail / tool / result），记分时也可以带 point_code + evidence 一次完成。",
    "⚠️ No linked attack steps. Add steps via redteam_chain_add (title / detail / tool / result), or pass point_code + evidence when scoring.",
  ],
  ["(未命名动作)", "(unnamed action)"],
  ["按同资产推断", "Inferred by asset"],
  ["执行 ", "Command "],
  [
    "未记录实际命令（redteam_chain_add 的 tool）",
    "No command recorded (set `tool` in redteam_chain_add)",
  ],
  ["复制命令", "Copy Command"],
  ["拿到的凭据（来源可追溯）", "Captured Credentials (traceable source)"],
  ["(无用户名)", "(no username)"],
  [" · 权限 ", " · Privilege "],
  [" · 来源 ", " · Source "],
  ["未标注", "Unlabeled"],
  [" · 取得方式 ", " · Method "],
  ["用到的隧道 / 通道", "Tunnels / Channels Used"],
  ["入口 ", "Entry "],
  ["未登记", "Not registered"],
  [" · 可达 ", " · Reach "],
  [" · 目标侧 ", " · Target-side "],
  ["未声明", "Undeclared"],
  [" · ⚠️ 不算跨越靶标边界", " · ⚠️ Does not cross target boundary"],
  [" · 命令 ", " · Command "],
  ["用到的 WebShell", "WebShells Used"],
  [" · 口令/密钥 ", " · Key/Password "],
  [
    "⚠️ 这一项没有原始请求记录，无法直接复现 —— 请用 redteam_http_evidence_add 补上",
    "⚠️ No raw HTTP request recorded — add one via redteam_http_evidence_add for reproduction",
  ],
  ["复现请求 ", "Repro Requests "],
  [
    "（按目标路径自动匹配，请核对）",
    " (auto-matched by target path — please verify)",
  ],
  ["复制到 Yakit", "Copy to Yakit"],
  ["响应摘要", "Response Summary"],
  ["备注 ", "Note "],
  ["攻击得分链路复现报告", "Attack Score & Reproduction Report"],
  [
    "复现链是否完整：有攻击步骤、写了实际命令、关联了漏洞/凭据/隧道",
    "Reproduction completeness: linked attack steps, actual commands, and related findings/credentials/tunnels",
  ],
  ["可复现 ", "Reproducible "],
  [
    "同一资产同一端口的重复账号/数据库权限命中：服务已拿满，不计分、不进报告",
    "Duplicate account/DB hits on the same host & port: service capped, excluded from score and report",
  ],
  ["整份报告", "Full Report"],
  ["复制全文", "Copy Full Report"],
  ["下载 .md", "Download .md"],
  ["生成中…", "Generating…"],
  ["重新生成", "Regenerate"],
  ["全部折叠", "Collapse All"],
  [" 项", " items"],
  ["还没有可交付的成果。", "No deliverable outcomes yet."],
  [
    '本报告只收录"拿到了分"的成果；没有得分的漏洞不进报告。拿到成果后用 redteam_score_hit 记分（目标资产 + 拿到的东西），并补 redteam_http_evidence_add 以便复现。',
    "This report includes only scored outcomes. Record achievements with redteam_score_hit and attach raw HTTP requests via redteam_http_evidence_add.",
  ],
  [
    "口径：只收录得分成果，每条附带可粘进 Yakit Repeater 的原始请求",
    "Scope: scored outcomes only, each paired with raw requests ready for Yakit Repeater",
  ],

  // AttackFilesTab & KnowledgeTab
  ["脚本", "Script"],
  ["字典", "Wordlist"],
  ["效果", "Effect"],
  ["路径", "Path"],
  [
    "暂无攻击文件（打通的脚本/POC/EXP 会按目标文件夹出现在这里）",
    "No attack files yet (working scripts, PoCs, and exploits appear here by target folder)",
  ],
  [
    "目录：attack-files/<IP|URL主机|C段>/ ｜ 只收录实际生效的文件",
    "Directory: attack-files/<IP|host|subnet>/ | Working files only",
  ],
  ["模板", "Template"],
  ["载荷", "Payload"],
  ["互联网", "Internet"],
  ["手搓", "Custom"],
  ["人工", "Manual"],
  ["nuclei 模板", "Nuclei Template"],
  ["知识库", "Knowledge Base"],
  [
    "未收到所请求的页面，仍显示上次结果。",
    "Requested page was not received; still showing previous results.",
  ],
  [
    "接口重复返回同一页，仍显示上次结果。",
    "API returned the same page again; still showing previous results.",
  ],
  ["控制台手动标记", "Marked manually in console"],
  ["已验证", "Verified"],
  ["未验证", "Unverified"],
  ["读取中…", "Loading…"],
  ["用法", "Usage"],
  ["说明", "Notes"],
  ["验证证据", "Verification Evidence"],
  ["最近使用", "Last Used"],
  ["落盘", "Saved File"],
  ["POC 正文", "PoC Body"],
  ["复制正文", "Copy Body"],
  ["记一次复用", "Record Reuse"],
  ["来源链接", "Source Link"],
  ["复制来源", "Copy Source"],
  [
    "\n…（已截断，完整内容见落盘文件）",
    "\n…(truncated; see saved file for full content)",
  ],
  [
    "这条只有元数据，没有正文 —— 拿到正文后用 redteam_poc_update 补上",
    "Metadata only, no PoC body — add content via redteam_poc_update",
  ],
  ["知识库 · POC / EXP", "Knowledge Base · PoC / Exploit"],
  [
    "这些条目还没归类：智能体回填时用 redteam_poc_add 的 category 参数标一下",
    "Uncategorized entries: set the `category` field when adding via redteam_poc_add",
  ],
  ["按归类分组显示 / 平铺显示", "Toggle grouped by category / flat list"],
  ["按归类分组", "Group by Category"],
  ["平铺显示", "Flat View"],
  ["检索中…", "Searching…"],
  [" · 本机模板 ", " · Local templates "],
  ["未提供", "Not provided"],
  [" · 知识库 ", " · Knowledge base "],
  [
    "搜 CVE / 组件 / 关键字（正文也会搜）",
    "Search CVE / component / keyword (full-text)",
  ],
  ["全部归类", "All categories"],
  ["全部来源靶标", "All source targets"],
  ["发现资产筛选", "Filter by discovered asset"],
  ["全部类型", "All types"],
  ["只看已验证", "Verified only"],
  ["检索", "Search"],
  ["未收到本机文件明细。", "No local template details received."],
  [
    "本机分类计数存在冲突。受影响的分类仅显示已知的库记录数，合计未知。",
    "Local category counts conflicted. Affected categories show only stored entries; totals are unknown.",
  ],
  ["未收到分类统计。", "Category statistics were not received."],
  [
    "分类统计不完整。「—」表示总数未知，「库」仅计知识库记录。",
    'Category counts are incomplete. "—" means unknown total; "Store" counts knowledge base entries only.',
  ],
  ["知识库：", "Knowledge Base: "],
  ["最近建立 ", "Recently added "],
  ["本机记录 · ", "Local templates · "],
  ["本机记录 · 本次返回 ", "Local templates · Returned "],
  [
    " 条。分页信息缺失或不一致，无法确认页码。",
    " item(s). Pagination metadata is missing or inconsistent.",
  ],
  ["模板命令", "Template command"],
  ["上一页", "Previous"],
  ["下一页", "Next"],
  ["正在刷新，仍显示上次结果…", "Refreshing — still showing previous results…"],
  ["未收到知识库列表。", "Knowledge base list was not received."],
  ["知识库暂无记录。", "No entries in knowledge base yet."],
  ["当前页没有知识库记录。", "No knowledge base entries on this page."],
  [
    "全局共享（跨靶标）｜ 落盘：pocs/<code>/ ｜ 只收录通用可复用的 POC/EXP，靶标专用脚本走「攻击文件」",
    'Shared across targets | Path: pocs/<code>/ | Reusable PoCs/exploits only; use "Attack Files" for target-specific scripts',
  ],

  // EnvironmentCheck & EnvTab
  [
    "宿主未返回自检结果，请核对插件版本。",
    "Host did not return environment check results. Verify the plugin version.",
  ],
  [
    "安装状态未确认，请重新自检。",
    "Installation status unconfirmed. Run the check again.",
  ],
  ["自检失败。", "Environment check failed."],
  ["基础环境", "Base Environment"],
  ["正在安装…", "Installing…"],
  ["检查中…", "Checking…"],
  ["一键环境自检", "Run Environment Check"],
  [
    "只读检查 DSH 所在设备的运行环境和已保存配置。不会保存表单、执行检测到的命令或修改代理。",
    "Read-only check of the DSH host runtime and saved settings. Does not save forms, run detected binaries, or change proxies.",
  ],
  ["，完成后自动复查。", " — will recheck automatically when done."],
  ["最近安装结果", "Latest Installation Result"],
  [
    "仅勾选需要补装的普通依赖。未找到表示当前宿主未在常用目录或搜索路径中发现该命令。",
    "Select only standard dependencies you want to install. Missing means the command was not found in common directories or PATH.",
  ],
  ["将通过 ", "Will install via "],
  [" 在 DSH 所在设备安装 ", " on the DSH host: "],
  [
    "。包管理器可能同时安装所需的依赖。已有项会跳过，不自动提权。",
    ". The package manager may install required sub-dependencies. Existing packages are skipped without privilege elevation.",
  ],
  ["取消", "Cancel"],
  ["确认安装", "Confirm Install"],
  ["安装所选依赖（", "Install Selected ("],
  ["请先填写工具所在文件夹路径", "Enter the tools folder path first"],
  ["自动分配失败", "Auto-assign failed"],
  ["，并识别 nuclei-templates", ", and detected nuclei-templates"],
  ["环境适配", "Environment"],
  ["待配置", "Setup needed"],
  [
    "均可选填：留空则用默认路径/自动查找。填了的覆盖默认。密钥类只在需要测绘/反弹时才填。",
    "All fields are optional: leave blank for default paths or auto-discovery. Keys are needed only for asset mapping or reverse shells.",
  ],
  ["整包文件夹 → 自动分配工具", "Bundle Folder → Auto-Assign Tools"],
  [
    "工具都在同一个文件夹（含子目录）时，填路径后点「自动分配」：会写入 toolkitDir，并按文件名匹配 nmap / nuclei / fscan 等填到下方。",
    'If all tools live in one folder (including subfolders), enter its path and click "Auto-Assign" to set toolkitDir and match nmap / nuclei / fscan below.',
  ],
  [
    "例如 D:\\pentest-tools 或 /opt/toolkit",
    "e.g. D:\\pentest-tools or /opt/toolkit",
  ],
  ["扫描中…", "Scanning…"],
  ["自动分配", "Auto-Assign"],
  ["出网状态（借鉴 Z3r0 egress，只读）", "Egress Status (read-only)"],
  ["(空)", "(empty)"],
  ["平台与目录", "Platform & Directories"],
  ["平台模式", "Platform Mode"],
  ["auto（跟随本机，默认）", "auto (follow host OS, default)"],
  [
    "工具箱目录 toolkitDir（留空＝默认）",
    "Toolkit directory `toolkitDir` (blank = default)",
  ],
  [
    "nuclei 模板目录（留空＝自动：toolkit/nuclei-templates）",
    "Nuclei templates directory (blank = auto: toolkit/nuclei-templates)",
  ],
  [
    "工具搜索目录 binDirs（留空＝只搜 toolkit + PATH；每行一个）",
    "Tool search dirs `binDirs` (blank = toolkit + PATH; one per line)",
  ],
  ["可选。例如：", "Optional, e.g.: "],
  [
    "密钥与 VPS（留空＝不覆盖；进程环境变量优先）",
    "API Keys & VPS (blank = do not override; process env takes precedence)",
  ],
  [
    "留空；需要时填私钥绝对路径",
    "Leave blank; enter absolute private key path when needed",
  ],
  ["留空；需要时填 user@host", "Leave blank; enter user@host when needed"],
  ["留空；测绘时再填", "Leave blank; fill in when using asset mapping"],
  [
    "工具可执行文件（留空＝自动查找）",
    "Tool Executables (blank = auto-detect)",
  ],
  [
    "解析顺序：本表绝对路径 → toolkitDir → binDirs → PATH。留空即走默认查找。",
    "Resolution order: explicit path here → toolkitDir → binDirs → PATH.",
  ],
  ["未找到（可留空等装好）", "Not found (leave blank until installed)"],
  ["留空自动找：", "Auto-detect if blank: "],
  ["备注", "Notes"],
  ["可选。例如：工具来自某某绿色包", "Optional, e.g. portable toolkit source"],
  ["配置文件：", "Config file: "],
  [" | 留空字段全部走默认", " | Blank fields use defaults"],

  // ScoreTab
  ["名称不能为空", "Name is required"],
  [
    "已保存「启用/停用」。分值未改动：这是随《得分规则》分发的内置得分点，分值 / 上限 / 计分口径由规则锁定（同一条规则的上限按组内所有得分点累计，单独改分值会让一条命中吃掉整组上限）。要自定义分值时请「+ 新增得分点」。",
    'Saved enable/disable state. Points are locked for built-in scoring items (group caps sum across items in the rule). Use "+ New Score Item" to create a custom-scored item.',
  ],
  ["删除失败", "Delete failed"],
  ["已删除", "Deleted"],
  [" · 各项上限合计 ", " · Combined item caps: "],
  [" 分（各项独立，不跨项累加）", " pts (independent per item)"],
  ["分", " pts"],
  ["已计入 ", "Counted "],
  [" 次，另有 ", " hit(s); "],
  [" 条因「", ' excluded by "'],
  ["计分口径", "scoring policy"],
  ["」或已达上限不计分", '" or cap'],
  ["未命中", "No hits"],
  ["　上限 ", " · Cap "],
  ["未指定资产", "Unspecified asset"],
  [
    "自己注册/自建的账号不算得分权限，只作过程记录",
    "Self-registered/self-created accounts do not score; kept for logs only",
  ],
  ["自建 · 不计分", "Self-created · 0 pts"],
  [
    "同一资产同一端口只算分值最高的一条，这条不计分",
    "Only the highest-scoring hit per host & port counts; this entry scores 0",
  ],
  [
    "这条命中有证据截图（展开得分点即可看到代表图）",
    "This hit has evidence screenshots (expand the score item to view)",
  ],
  ["复制这一条", "Copy item"],
  ["未填账号密码/结果", "No credentials or outcome recorded"],
  ["得分条件", "Scoring Criteria"],
  ["启用", "Enabled"],
  ["停用", "Disabled"],
  [" 分/次 · 命中 ", " pts/hit · "],
  [" 次 = ", " hits = "],
  ["服务封顶", "Service cap"],
  [
    "；账号权限与数据库权限按「同资产同端口」只算一次，拿到最高权限账号即该服务拿满",
    "; account & database access counts once per host & port (highest privilege caps the service)",
  ],
  ["证据截图 · ", "Evidence Screenshots · "],
  ["命中记录 · ", "Hit Log · "],
  [
    "（只记资产与账号密码，详细复现见报告）",
    " (assets & credentials only; see Report for full repro)",
  ],
  ["命中记录", "Hit Log"],
  [
    "还没有 —— 拿下成果后用 redteam_score_hit 记分：写明目标资产 + 拿到的账号密码/权限",
    "No hits yet — record with redteam_score_hit (target asset + credentials/access gained)",
  ],
  ["编辑", "Edit"],
  ["得分目标", "Scoring"],
  ["总分", "Total Score"],
  [
    "自己注册/自己创建的账号不算得分权限，只作过程记录（不计分、不占上限、不进报告）",
    "Self-registered accounts do not score, do not consume caps, and are excluded from reports",
  ],
  [
    "账号权限与数据库权限按「同资产同端口」只算一次：该服务已拿满，这些重复命中不计分（只作留痕）",
    "Account & DB access counts once per host & port; duplicate hits on a capped service score 0",
  ],
  ["+ 新增得分点", "+ New Score Item"],
  [
    "内置得分点（来自《突破入侵类得分规则（合并版）》）",
    "Built-in Score Item (from standard scoring rubric)",
  ],
  [
    "分值、上限、计分口径与名称由规则锁定 —— 同一条规则的上限按组内所有得分点累计，单独改分值会让一条命中吃掉整组上限。这里可以改「启用 / 停用」；要自定义分值时请返回上一屏点「+ 新增得分点」。",
    'Points, cap, policy, and name are locked by the rubric so group caps remain consistent. You can toggle Enabled/Disabled here, or go back and click "+ New Score Item" for custom scoring.',
  ],
  ["规则原文序号 ", "Rubric #"],
  ["　·　不设上限", " · No cap"],
  ["名称（必填）", "Name (required)"],
  [
    "内置得分点的名称由规则锁定",
    "Built-in score item names are locked by the rubric",
  ],
  ["分类，如 账号权限", "Category, e.g. Account Access"],
  [
    "内置得分点的分类由规则锁定（决定它属于面板哪一组）",
    "Built-in score item categories are locked by the rubric",
  ],
  ["单次分值", "Points per Hit"],
  [
    "内置得分点的分值由《得分规则》锁定，不能在这里改",
    "Built-in item points are locked by the scoring rubric",
  ],
  [
    "这一类的单次分值；每命中一次就按这个分值累加（受该条规则上限约束）",
    "Points awarded per hit in this category (subject to rule cap)",
  ],
  ["得分条件说明", "Scoring Criteria Notes"],
  [
    "内置得分点的条款正文由规则锁定",
    "Built-in score item criteria are locked by the rubric",
  ],
  [
    "内置得分点不能删除：删掉会让面板缺一条规则、报告少一类成果（下次启动还会自动补回来）。要让它不参与计分请改用「停用」。",
    'Built-in score items cannot be deleted (they are restored on restart). Set the item to "Disabled" to exclude it from scoring.',
  ],
  ["删除（内置项不可删）", "Delete (built-in locked)"],
  ["删除", "Delete"],
  ["分值", "Points"],
  ["得分点（按分值从低到高）", "Score Items (low to high)"],
  ["命中 / 上限", "Hits / Cap"],
  ["已得分", "Earned"],
  [
    "暂无得分点，点右上角「新增得分点」",
    'No score items yet — click "+ New Score Item"',
  ],

  // Section, TestingTab, SessionTab
  ["收起", "Collapse"],
  ["展开", "Expand"],
  ["测试记录", "Test Notes"],
  ["展开最近动过与待测队列", "Show recent activity and pending queue"],
  ["只留正在测", "Active Only"],
  ["每 5 秒自动刷新", "Auto-refresh every 5 seconds"],
  ["实时 · 5s", "Live · 5s"],
  ["已暂停", "Paused"],
  ["正在测", "In Progress"],
  ["agent 正在打这些资产", "Assets currently being tested by agents"],
  [
    "agent 开始测某台资产后会实时出现在这里",
    "Assets appear here in real time when an agent starts testing them",
  ],
  ["当前没有资产处于「测试中」", "No assets currently in progress"],
  ["最近动过", "Recently Touched"],
  ["已测过的资产", "Assets tested recently"],
  ["待测队列", "Pending Queue"],
  ["按易打性与端口数排出先打哪几台", "Ordered by priority and open port count"],
  [
    "完整清单（含筛选与排序）见「资产测绘」页",
    'See the "Assets" tab for the full filterable list',
  ],
  ["没有待测资产", "No pending assets"],
  ["检测失败", "Check failed"],
  ["界面手动标记", "Marked manually in UI"],
  ["怎么做（点击展开）", "How to fix (click to expand)"],
  ["有 ", "Found "],
  [
    " 个入口不是冰蝎马/哥斯拉马（用户连不上，不算可交付入口）",
    " entry/entries not using Behinder/Godzilla (not directly deliverable)",
  ],
  [
    "用技能 webshell-toolkit 重新上传冰蝎马（behinder）或哥斯拉马（godzilla），并把 shell_type + pass_key 写进 redteam_webshell_add。只作临时中转的可在备注里写明。",
    "Upload a Behinder or Godzilla shell via `webshell-toolkit` and record `shell_type` + `pass_key` with `redteam_webshell_add`. Note temporary relays in comments.",
  ],
  ["现有 ", "Current "],
  [
    ' 条通道都不算"跨越靶标边界"（不算边界/内网突破）',
    " tunnel(s) do not cross the target boundary (not counted as a pivot)",
  ],
  [
    "自己的 VPS / 自建服务器上开的 socks5、frp、代理不算隧道。必须是目标侧发起的通道：目标反弹 shell 到我方、目标上跑 frp/Stowaway 客户端、或经目标 WebShell 建的 suo5/HTTP 隧道；登记时用 entry_kind 说明。",
    "Proxies running solely on your own VPS do not count. Use a target-side tunnel (reverse shell, frp/Stowaway client on target, or suo5/HTTP via WebShell) and set `entry_kind`.",
  ],
  [
    "还没有可用的 suo5 隧道（打进内网的标准通道）",
    "No active suo5 tunnel yet (standard internal pivot channel)",
  ],
  [
    "用技能 suo5-tunnel 通过上面的 WebShell 建 socks5 隧道，再 redteam_tunnel_add（kind=suo5、listen=127.0.0.1:1080、entry=WebShell URL、reach=可达网段）登记，最后点「检测连通性」确认 status=active。",
    'Use `suo5-tunnel` over the WebShell to open a SOCKS5 tunnel, register via `redteam_tunnel_add` (kind=suo5, listen=127.0.0.1:1080, entry=WebShell URL, reach=subnets), then click "Check Connectivity".',
  ],
  ["用户连不上", "Not directly connectable"],
  ["已复制", "Copied"],
  ["复制 URL", "Copy URL"],
  ["标记失效", "Mark Inactive"],
  [
    "加密马（冰蝎/哥斯拉，用户可直连）",
    "Encrypted shell (Behinder/Godzilla, directly connectable)",
  ],
  [
    "非加密马 —— 用户连不上，仅可作临时中转",
    "Non-encrypted shell — temporary relay only",
  ],
  ["连接口令", "Key / Password"],
  ["所在资产", "Host Asset"],
  ["权限", "Privilege"],
  ["凭据引用", "Credential Ref"],
  ["最后检测", "Last Checked"],
  ["未检测", "Not checked"],
  ["检测说明", "Check Notes"],
  ["(未填监听地址)", "(no listen address)"],
  ["非 suo5 标准通道", "Non-suo5 channel"],
  ["目标侧通道", "Target-side tunnel"],
  [
    "只在自己 VPS/自建服务器上开的通道，没有碰到目标 —— 不算边界突破/内网突破",
    "Runs only on own VPS without touching the target — not counted as boundary/internal pivot",
  ],
  ["不算突破", "Not a pivot"],
  [
    "未声明 entry_kind：请说明目标侧的那一端是什么（target-outbound / target-http / target-agent）",
    "Missing entry_kind: specify target side (target-outbound / target-http / target-agent)",
  ],
  ["待确认", "Unconfirmed"],
  ["复制地址", "Copy Address"],
  ["标记可用", "Mark Active"],
  ["目标侧入口", "Target-side Entry"],
  ["跨越边界", "Boundary Crossing"],
  ["已确认目标侧", "Confirmed target-side"],
  ["不算突破（只在自己 VPS 上开代理）", "Not a pivot (own VPS proxy only)"],
  ["未声明 entry_kind，待确认", "Undeclared entry_kind (pending)"],
  ["可达网段", "Reachable Subnets"],
  ["建立命令（点击展开 / 复制）", "Setup Command (click to expand / copy)"],
  ["点击复制", "Click to copy"],
  [
    "走这条隧道扫描（gogo / fscan 命令）",
    "Scan Through This Tunnel (gogo / fscan)",
  ],
  ["复制 gogo 命令", "Copy gogo Command"],
  ["复制 fscan 命令", "Copy fscan Command"],
  ["会话与入口", "Sessions & Entry Points"],
  [" 在线", " online"],
  [" 可用", " active"],
  ["检测中…", "Checking…"],
  ["检测连通性", "Check Connectivity"],
  [
    "还没有登记任何 WebShell 或隧道。",
    "No WebShells or tunnels registered yet.",
  ],
  [
    "拿到 WebShell 用 redteam_webshell_add；建好隧道用 redteam_tunnel_add（suo5 / socks5 / ssh -R）；之后智能体用 redteam_sessions 就能看到。",
    "Register WebShells with `redteam_webshell_add` and tunnels with `redteam_tunnel_add` so agents can inspect them via `redteam_sessions`.",
  ],
  ["已上线的可控入口", "Active Controllable Entry Points"],
  [
    "暂无（拿到 WebShell 后用 redteam_webshell_add 登记）",
    "None yet (register WebShells via redteam_webshell_add)",
  ],
  ["内网隧道", "Internal Tunnels"],
  ["可直接给扫描器当代理用", "Ready as scanner proxy"],
  [
    "暂无（建好隧道后用 redteam_tunnel_add 登记）",
    "None yet (register tunnels via redteam_tunnel_add)",
  ],
  ["回到资产测绘", "Back to Assets"],

  // AgentsTab, ConcurrencyCard, VersionBar, Panel
  ["作战智能体", "Lab Agents"],
  ["占用未知", "Usage unknown"],
  ["并发规则（硬约束）", "Concurrency Rules (Hard Constraints)"],
  ["· 同一靶标**同时最多 ", "· At most "],
  [
    " 个执行智能体**；主会话派活前用 `redteam_agent_slot` 占位，满了直接拒绝。",
    " concurrent execution agent(s) per target; coordinator acquires a slot via `redteam_agent_slot` before dispatching.",
  ],
  [
    "· **默认一个一个派、按顺序推进**；只有确实互不依赖的活才并行。",
    "· Dispatch sequentially by default; run tasks in parallel only when truly independent.",
  ],
  [
    "· 每个会话有**自己的靶标绑定**：多会话并行不会把报告写串（子智能体继承父会话的靶标）。",
    "· Each session has its own target binding so parallel sessions never mix reports (subagents inherit their parent target).",
  ],
  ["六个角色", "Six Roles"],
  [
    "① 信息收集 `recon` —— 只收集资产，把单位资产收集完整（含边缘与未备案资产）",
    "① Recon `recon` — collect complete target assets (including edge and uncataloged assets)",
  ],
  [
    "② 资产梳理 `assess` —— 一条一条过，评易打性并全部落库",
    "② Assessment `assess` — triage assets one by one, rate priority, and store results",
  ],
  [
    "③ 漏洞发现 `vuln-scan` —— 先查库去重 → Nday/1day 优先 → 接口未授权探测",
    "③ Vuln Scan `vuln-scan` — deduplicate via store → prioritize N-day/1-day → test unauthorized APIs",
  ],
  [
    "④ 漏洞利用 `exploit` —— 先拿服务器权限（冰蝎/哥斯拉马）+ 建 suo5 隧道，再打其它得分项",
    "④ Exploit `exploit` — secure server access (Behinder/Godzilla) + suo5 tunnel first, then pursue other score items",
  ],
  [
    "⑤ 内网渗透 `internal` —— 走隧道，依次拉起 ①②③④ 做内网",
    "⑤ Internal `internal` — pivot through the tunnel and run ①–④ on internal subnets",
  ],
  [
    "⑥ 主会话 `plan` —— 只做计划、派活、汇总、汇报，不动手",
    "⑥ Coordinator `plan` — plan, dispatch, aggregate, and report without running exploits directly",
  ],
  [
    "角色提示词（按靶标存，可在这里编辑）",
    "Role Prompts (stored per target, editable here)",
  ],
  [
    "「智能体提示词」已并入本页；下面是完整编辑器（改完点保存，只影响当前靶标）。",
    "Role prompt editing is integrated below (changes affect only the current target).",
  ],
  ["面板中设置", "Panel setting"],
  ["环境变量 REDTEAM_MAX_AGENTS", "Env REDTEAM_MAX_AGENTS"],
  ["默认值", "Default"],
  ["并发数量", "Concurrency Limit"],
  [
    "同一靶标**同时最多几个执行智能体**。当前生效：**",
    "Max concurrent execution agents per target. Active: ",
  ],
  ["（在跑 ", " (running "],
  ["，剩余 ", ", available "],
  ["，来源：", ", source: "],
  [
    "。改完**立即生效**，不用重启。",
    ". Takes effect immediately without restart.",
  ],
  [
    "⚠️ 调大不等于更快：**同一个模型 API Key 的并发/速率上限是共享的**，同时派太多会互相挤占，表现为排队等待、超时、返回被截断甚至限流报错 —— 反而让测试结果不稳定（漏测、半途而废）。建议从 2–3 开始，只有在确认 Key 的额度足够、任务之间确实互不依赖时才调大。",
    "⚠️ Higher concurrency is not always faster: model API keys share rate limits, so spawning too many agents can trigger queueing, timeouts, truncation, or rate-limit errors. Start at 2–3 and raise only when quota and task independence allow.",
  ],
  ["检查更新失败", "Update check failed"],
  ["检查更新", "Check Update"],
  ["重新检查 npm 上的最新版本", "Recheck latest version on npm"],
  ["更新 RedTeam 模式", "Update Lab Mode"],
  ["当前版本", "Current Version"],
  ["最新版本", "Latest Version"],
  ["安装方式", "Install Method"],
  ["开发态（源码软链）", "Development (linked source)"],
  ["包安装（", "Package install ("],
  ["安装位置", "Install Path"],
  ["现在不能更新：", "Cannot update now: "],
  [
    "更新过程：安装新版本 → 自动重启当前宿主（官方 exe / 社区版 / dsh web；当前页面会断开，约 5–10 秒后自动刷新）。重启前会检查有没有智能体在跑，有就拦住不动。",
    "Update flow: install new version → restart host automatically (page disconnects and reloads in ~5–10s). Blocked if any agent is currently running.",
  ],
  ["关闭", "Close"],
  ["开发态安装请用仓库流程升级", "Update development installs via Git"],
  ["先解决上面的阻塞项", "Resolve the blocking issues above first"],
  ["安装并重启", "Install and restart"],
  ["更新中…", "Updating…"],
  ["一键更新并重启", "Update & Restart"],
  ["无法连接资产库", "Cannot connect to asset store"],
  [
    "无法管理靶标，请检查插件版本",
    "Cannot manage targets — check the plugin version",
  ],
  ["已归档，可在下方恢复。", "Archived. You can restore it below."],
  ["已恢复到靶标列表。", "Restored to active target list."],
  ["已彻底删除这份归档。", "Archive permanently deleted."],
  ["靶标管理", "Manage Targets"],
  [
    "归档保留全部文件。请先停止相关任务。",
    "Archiving keeps all files. Stop related tasks first.",
  ],
  ["刷新列表", "Refresh List"],
  ["处理中…", "Working…"],
  [" · 当前", " · Current"],
  ["归档", "Archive"],
  ["恢复", "Restore"],
  ["彻底删除", "Delete Permanently"],
  [
    "将永久删除该归档的数据库、配置、运行记录和报告，无法恢复。共享资料保留。",
    "Permanently deletes this archive's database, config, run logs, and reports. Shared knowledge is kept.",
  ],
  ["确认靶标名称", "Confirm target name"],
  ["确认永久删除", "Confirm Permanent Delete"],
  ["创建失败", "Create failed"],
  ["资产测绘", "Assets"],
  ["智能体", "Agents"],
  ["会话隧道", "Sessions"],
  ["漏洞战果", "Findings"],
  ["报告", "Report"],
  ["技能库", "Skills"],
  ["还没有靶标", "No Target Yet"],
  [
    "输入攻防演练靶标单位名称，创建演练并开始资产测绘。",
    "Enter a target name to create a lab engagement and begin asset discovery.",
  ],
  ["例如：示例科技有限公司", "e.g. Example Lab Corp"],
  ["创建中…", "Creating…"],
  ["创建靶标", "Create Target"],
  ["未知页签", "Unknown tab"],
  ["拖动调整宽度", "Drag to resize width"],
  ["拖动调整高度", "Drag to resize height"],
  ["拖动调整大小", "Drag to resize"],
  ["按住拖动面板", "Drag to move panel"],
  ["演练台 · 全面浏览", "Lab · Full View"],
  ["演练台", "Lab"],
  ["独立窗口", "Popout"],
  ["选择靶标", "Select target"],
  ["暂无靶标", "No targets"],
  ["未命名", "Unnamed"],
  ["收起管理", "Close Manager"],
  ["管理靶标", "Manage Targets"],
  ["回到带侧栏的普通界面（或按 Esc）", "Return to sidebar view (or press Esc)"],
  ["退出全面浏览", "Exit Full View"],
  [
    "刷新名册、快照与当前页面数据",
    "Refresh targets, snapshot, and current view",
  ],
  ["在新浏览器窗口打开完整控制台", "Open full console in a new browser window"],
  ["全面浏览", "Full View"],
  ["收起面板", "Close Panel"],
  ["有新内容", "New updates"],
  ["C 段 ", "Subnets "],
  ["正在处理 ", "Installing "],
  ["（存活 ", " (alive "],
  ["指纹 ", "Fingerprints "],
  ["被动/主动 ", "Passive/Active "],
  [
    "按 Esc 或点右上角「退出全面浏览」回到带侧栏的界面",
    'Press Esc or click "Exit Full View" to return to the sidebar view',
  ],
  ["RedTeam 控制台（常驻右侧栏）", "Lab Console (right sidebar)"],
  [
    "全面浏览：在新窗口打开完整控制台（当前窗口不受影响；新窗口内按 Esc 退出）",
    "Full View: open the full console in a new window (press Esc inside the new window to exit)",
  ],
]);

// Translate dynamic composed Lab UI strings while keeping variable tokens intact.
const DRILL_PATTERNS = [
  [/^证据 (\S+)$/, (_, id) => `Evidence ${id}`],
  [
    /^([\s\S]*?)　·　(?:(由当日记录生成（非现场截图）)　·　)?(?:([^　]+)　·　)?点击任意处关闭$/,
    (_, label, gen, ts) =>
      [
        label,
        gen ? "Generated from daily log (not a live screenshot)" : "",
        ts || "",
        "Click anywhere to close",
      ]
        .filter(Boolean)
        .join(" · "),
  ],
  [
    /^显示 (\d+) 张（该得分点共 (\d+) 张，取代表图）$/,
    (_, shown, total) =>
      `Showing ${shown} (${total} total for this score item; representative)`,
  ],
  [/^显示 (\d+) 张$/, (_, n) => `Showing ${n}`],
  [
    /^（该得分点共 (\d+) 张，取代表图）$/,
    (_, n) => ` (${n} images total; showing representative)`,
  ],
  [/^已复制：([\s\S]+)$/, (_, s) => `Copied: ${drillText(s)}`],
  [
    /^(.+?) · 存活 (\d+)\/(\d+) 台$/,
    (_, org, live, total) => `${drillText(org)} · Alive ${live}/${total}`,
  ],
  [/^(\d+) 个网段$/, (_, n) => `${n} subnets`],
  [
    /^(.+) · (\d+) 个 C 段$/,
    (_, title, n) => `${drillText(title)} · ${n} /24 subnets`,
  ],
  [/^(\d+) 资产$/, (_, n) => `${n} assets`],
  [/^筛选 C 段 (.+)$/, (_, cidr) => `Filter /24 subnet ${cidr}`],
  [/^(\d+) 台$/, (_, n) => `${n} hosts`],
  [
    /^按「(.+)」筛选（(\d+)）$/,
    (_, label, n) => `Filter by "${drillText(label)}" (${n})`,
  ],
  [/^展开资产 (.+)$/, (_, ip) => `Expand asset ${ip}`],
  [
    /^([\s\S]*?) · 未知工具 · ([\s\S]+)$/,
    (_, val, ts) => `${val} · Unknown tool · ${ts}`,
  ],
  [/^未测过 · ([\s\S]+)$/, (_, by) => `Not tested · ${by}`],
  [
    /^被动端口 (\d+) · 主动端口 (\d+)$/,
    (_, p, a) => `Passive ports ${p} · Active ports ${a}`,
  ],
  [
    /^共 (\d+) 台 · 最早 ([^·]+) · 最近 ([^（]+)（发现时间 = 第一次进入资产库的时刻；重复采集只刷新"最近采集"）$/,
    (_, total, first, last) =>
      `${total} hosts total · Earliest ${first.trim()} · Latest ${last.trim()} (Discovered = first recorded; rescans only update "Last seen")`,
  ],
  [
    /^发现时间：(.+?)(?:\n最近采集：(.+))?$/,
    (_, first, last) =>
      `Discovered: ${drillText(first)}` + (last ? `\nLast seen: ${last}` : ""),
  ],
  [/^封(\d+)$/, (_, n) => `Blk ${n}`],
  [/^被封 (\d+) 次$/, (_, n) => `Blocked ${n} time(s)`],
  [
    /^([\s\S]*?) · 预期：([\s\S]+)$/,
    (_, a, b) => `${drillText(a)} · Potential: ${drillText(b)}`,
  ],
  [
    /^([\s\S]*?) · 依据：([\s\S]+)$/,
    (_, a, b) => `${drillText(a)} · Rationale: ${drillText(b)}`,
  ],
  [/^未评估（(.+)）$/, (_, ts) => `Not assessed (${ts})`],
  [
    /^(高|中|低|未评估) · 预期：([\s\S]+)$/,
    (_, p, rest) => `${drillText(p)} · Potential: ${drillText(rest)}`,
  ],
  [
    /^(高|中|低|未评估) · 依据：([\s\S]+)$/,
    (_, p, rest) => `${drillText(p)} · Rationale: ${drillText(rest)}`,
  ],
  [/^测试记录（(\d+) 条）$/, (_, n) => `Test Notes (${n})`],
  [/^(\d+) 个资产$/, (_, n) => `${n} assets`],
  [/^清除按天筛选：(.+)$/, (_, day) => `Clear date filter: ${day}`],
  [/^清除筛选：(.+)$/, (_, day) => `Clear filter: ${day}`],
  [/^筛选 (.+) 发现的资产$/, (_, day) => `Filter assets discovered on ${day}`],
  [
    /^(.+)：新增 (\d+) 台（内网 (\d+) \/ 外网 (\d+)）$/,
    (_, d, t, i, e) => `${d}: +${t} hosts (Intranet ${i} / Internet ${e})`,
  ],
  [
    /^(\d+) 台 · 内 (\d+) \/ 外 (\d+)$/,
    (_, t, i, e) => `${t} hosts · Int ${i} / Ext ${e}`,
  ],
  [
    /^(.+) 发现的资产（(\d+)）$/,
    (_, day, n) => `Assets discovered on ${day} (${n})`,
  ],
  [/^最近发现的资产（(\d+)）$/, (_, n) => `Recently discovered assets (${n})`],
  [/^(.+) · (\d+) 端口$/, (_, name, n) => `${name} · ${n} ports`],
  [/^ · (\d+) 端口$/, (_, n) => ` · ${n} ports`],
  [
    /^保存后写入 agents\/([^。]+)\.md。子会话任务第一行写 redteamRole: recon、assess、vuln-scan、exploit 或 internal 后，对应文件进入系统提示词。$/,
    (_, role) =>
      `Saved to agents/${role}.md. Start a sub-session task with "redteamRole: recon, assess, vuln-scan, exploit, or internal" on line 1 to inject this file into the system prompt.`,
  ],
  [
    /^已恢复内置默认：([\s\S]+)$/,
    (_, list) => `Restored built-in defaults: ${list.replaceAll("、", ", ")}`,
  ],
  [/^查看「(.+)」提示词$/, (_, title) => `View "${drillText(title)}" prompt`],
  [/^更新 (.+)$/, (_, ts) => `Updated ${ts}`],
  [/^查看技能 (.+)$/, (_, name) => `Inspect skill ${name}`],
  [/^来源 (.+)$/, (_, src) => `Source: ${drillText(src)}`],
  [/^红队 (\d+) · 官方 (\d+)$/, (_, r, o) => `RedTeam ${r} · Official ${o}`],
  [
    /^（技能多来自其它插件注册的根或你自己的技能目录；本插件只自带 (\d+) 个）$/,
    (_, n) =>
      `(Most skills come from other plugins or your own skill folders; this plugin bundles ${n})`,
  ],
  [/^（缓存于 (.+)）$/, (_, ts) => ` (cached ${ts})`],
  [/^（检查于 (.+)）$/, (_, ts) => ` (checked ${ts})`],
  [
    /^…另有 (\d+) 个目录（共 (\d+) 个技能）$/,
    (_, dirs, skills) => `…and ${dirs} more folders (${skills} skills total)`,
  ],
  [/^只看本插件自带（(\d+) 个）$/, (_, n) => `Bundled only (${n})`],
  [
    /^只看不可用\/未知（(\d+)(?: 个)?）$/,
    (_, n) => `Unavailable / Unknown only (${n})`,
  ],
  [/^可用 (\d+)$/, (_, n) => `Available ${n}`],
  [/^不可用 (\d+)$/, (_, n) => `Unavailable ${n}`],
  [/^未知 (\d+)$/, (_, n) => `Unknown ${n}`],
  [/^(\d+) 个 · (.+)$/, (_, n, k) => `${n} · ${k}`],
  [/^已更新为「(.+)」$/, (_, st) => `Updated to "${drillText(st)}"`],
  [
    /^默认按目标聚合 · 共 (\d+) 个目标$/,
    (_, n) => `Grouped by target · ${n} targets`,
  ],
  [
    /^· (\[[^\]]+\] )?\(未命名\)( — [\s\S]+)?$/,
    (_, kind, desc) => `· ${kind || ""}(unnamed)${desc || ""}`,
  ],
  [/^(\d+) 个漏洞$/, (_, n) => `${n} findings`],
  [/^已利用 (\d+)$/, (_, n) => `Exploited ${n}`],
  [
    /^凭据 · (\d+)（明文直显，注意屏幕分享\/录屏）$/,
    (_, n) => `Credentials · ${n} (shown in plaintext — mind screen sharing)`,
  ],
  [/^凭据 · (\d+)$/, (_, n) => `Credentials · ${n}`],
  [
    /^攻击文件按靶标目录组织（原「攻击文件」页签）；每条漏洞的关联文件也能在该漏洞详情里直接看到。 目前有 (\d+) 个文件没挂 vuln_id，建议补上以便与漏洞对应。$/,
    (_, n) =>
      `Attack files are organized by target folder; linked files also appear in each finding's details. ${n} file(s) currently lack a vuln_id — link them to match findings.`,
  ],
  [
    /^资产 (\d+)（存活 (\d+)）$/,
    (_, total, live) => `Assets ${total} (alive ${live})`,
  ],
  [/^资产 (.+)$/, (_, ip) => `Asset ${ip}`],
  [/^工具 (.+)$/, (_, tool) => `Tool ${tool}`],
  [/^备注：([\s\S]+)$/, (_, note) => `Note: ${note}`],
  [/^已获得访问会话 · (\d+)$/, (_, n) => `Active Access Sessions · ${n}`],
  [
    /^同类第 (\d+) 次 · \+(\d+) 分$/,
    (_, nth, pts) => `#${nth} of type · +${pts} pts`,
  ],
  [/^同类第 (\d+) 次$/, (_, nth) => `#${nth} of type`],
  [/^第 (\d+) 次$/, (_, nth) => `#${nth}`],
  [
    /^动作：([\s\S]+?)(（推断）)?$/,
    (_, title, inf) =>
      `Action: ${title === "（未命名步骤）" ? "(unnamed step)" : title}${inf ? " (inferred)" : ""}`,
  ],
  [
    /^本阶段命中 (\d+) 次(?: · \+(\d+) 分)?$/,
    (_, hits, pts) => `Stage hits: ${hits}` + (pts ? ` · +${pts} pts` : ""),
  ],
  [
    /^跨越靶标边界的通道 · (\d+) 条(?:（另有 (\d+) 条只在自己 VPS\/自建服务器上，不算突破）)?$/,
    (_, n, selfOnly) =>
      `Boundary-crossing tunnels · ${n}` +
      (selfOnly
        ? ` (${selfOnly} more on own VPS/self-hosted only, not counted)`
        : ""),
  ],
  [
    /^(内|外) (\S+  \+\d+)$/,
    (_, sc, rest) => `${sc === "内" ? "Int" : "Ext"} ${rest}`,
  ],
  [
    /^(.+?) \/ ([^·]+?)(?: · 权限 ([^·]+?))? · 来源 ([^·]+?)(?: · 取得方式 ([\s\S]+))?$/,
    (_, user, stype, priv, src, how) =>
      `${user === "(无用户名)" ? "(no username)" : user} / ${stype}` +
      (priv ? ` · Privilege ${priv}` : "") +
      ` · Source ${src === "未标注" ? "Unspecified" : src}` +
      (how ? ` · Method ${how}` : ""),
  ],
  [
    /^入口 ([^·]+?)(?: · 可达 ([^·]+?))? · 目标侧 ([^·]+?)( · ⚠️ 不算跨越靶标边界)?(?: · (?!命令 )([^·]+?))?(?: · 命令 ([\s\S]+))?$/,
    (_, entry, reach, kind, notLegit, status, cmd) =>
      `Entry ${entry === "未登记" ? "Unregistered" : entry}` +
      (reach ? ` · Reach ${reach}` : "") +
      ` · Target side ${kind === "未声明" ? "Undeclared" : kind}` +
      (notLegit ? " · ⚠️ Does not cross target boundary" : "") +
      (status ? ` · ${status}` : "") +
      (cmd ? ` · Cmd ${cmd}` : ""),
  ],
  [
    /^([^·]*?)(?: · 口令\/密钥 ([^·]+?)(?: · 权限 ([^·]+?))?| · 权限 ([^·]+?))(?: · ([^·]+))?$/,
    (_, url, key, privA, privB, status) => {
      const priv = privA || privB;
      return (
        url +
        (key ? ` · Pass/Key ${key}` : "") +
        (priv ? ` · Privilege ${priv}` : "") +
        (status ? ` · ${status}` : "")
      );
    },
  ],
  [
    /^复现请求 (\d+)(（按目标路径自动匹配，请核对）)?$/,
    (_, n, auto) =>
      `Replay request ${n}${auto ? " (auto-matched by target path — verify)" : ""}`,
  ],
  [/^可复现 (\d+)\/(\d+)$/, (_, a, b) => `Reproducible ${a}/${b}`],
  [/^端口 (\d+)$/, (_, n) => `Ports ${n}`],
  [/^漏洞 (\d+)$/, (_, n) => `Findings ${n}`],
  [/^易打 (.+)$/, (_, pri) => `Priority ${drillText(pri)}`],
  [/^\+(\d+) 分$/, (_, pts) => `+${pts} pts`],
  [/^(\d+) 次$/, (_, n) => `${n} hits`],
  [/^拿到分数的资产 · (\d+) 台$/, (_, n) => `Scoring Assets · ${n} hosts`],
  [/^ · \+(\d+) 分$/, (_, pts) => ` · +${pts} pts`],
  [/^可达 (.+)$/, (_, reach) => `Reachable ${reach}`],
  [/^涉及资产 · (\d+) 台$/, (_, n) => `Assets Involved · ${n} hosts`],
  [/^累计 (\d+) 分$/, (_, pts) => `Cumulative ${pts} pts`],
  [/^合计 (\d+) 分$/, (_, pts) => `Total ${pts} pts`],
  [/^隧道 (\d+) 条$/, (_, n) => `${n} tunnels`],
  [/^隧道 (\d+)$/, (_, n) => `Tunnels ${n}`],
  [/^(.+?)  \+(\d+) 分$/, (_, ip, pts) => `${ip}  +${pts} pts`],
  [/^(\d+) 次命中$/, (_, n) => `${n} hits`],
  [/^…另有 (\d+) 次$/, (_, n) => `…and ${n} more`],
  [/^涉及 (\d+) 台资产$/, (_, n) => `${n} assets involved`],
  [/^总分 (\d+) 分$/, (_, pts) => `Total ${pts} pts`],
  [/^已下载：(.+)$/, (_, label) => `Downloaded: ${drillText(label)}`],
  [/^下载失败：([\s\S]+)$/, (_, err) => `Download failed: ${err}`],
  [/^第 (\d+) 项请求$/, (_, seq) => `Request #${seq}`],
  [/^(\d+) 个动作$/, (_, n) => `${n} actions`],
  [/^(\d+) 条凭据$/, (_, n) => `${n} credentials`],
  [/^(\d+) 条隧道$/, (_, n) => `${n} tunnels`],
  [/^第 (\d+) 步命令$/, (_, n) => `Step ${n} command`],
  [/^⚠️ 复现缺口：([\s\S]+)$/, (_, gaps) => `⚠️ Reproduction gaps: ${gaps}`],
  [/^请求 (\d+)$/, (_, n) => `Request ${n}`],
  [/^(\d+) 项得分$/, (_, n) => `${n} scored items`],
  [/^(\d+)\/(\d+) 项带原始请求$/, (_, a, b) => `${a}/${b} with raw requests`],
  [/^同服务已拿满不计分 (\d+)$/, (_, n) => `Service-capped (0 pts): ${n}`],
  [/^(\d+) 项$/, (_, n) => `${n} items`],
  [/^(\d+) 个文件$/, (_, n) => `${n} files`],
  [/^(\d+) 个目标 \/ (\d+) 个文件$/, (_, a, b) => `${a} targets / ${b} files`],
  [/^已记一次复用：([\s\S]+)$/, (_, title) => `Recorded reuse: ${title}`],
  [/^复用 (\d+)$/, (_, n) => `Reused ${n}`],
  [/^归类 (.+)$/, (_, cat) => `Category: ${drillText(cat)}`],
  [/^影响版本 (.+)$/, (_, v) => `Affected: ${v}`],
  [/^建立时间 (.+)$/, (_, t) => `Created: ${t}`],
  [/^来源靶标 (.+)$/, (_, e) => `Source target: ${e}`],
  [/^发现资产 (.+)$/, (_, a) => `Asset: ${a}`],
  [/^发现角色 (.+)$/, (_, r) => `Found by: ${drillText(r)}`],
  [/^知识库 (\S+)$/, (_, n) => `Knowledge Base ${n}`],
  [/^已验证 (\S+)$/, (_, n) => `Verified ${n}`],
  [/^累计复用 (\S+)$/, (_, n) => `Total Reuses ${n}`],
  [/^未归类 (\d+)$/, (_, n) => `Uncategorized ${n}`],
  [/^本机文件 (\S+)$/, (_, n) => `Local Files ${n}`],
  [
    /^(.+?) · 本机模板 (\S+) · 知识库 (\S+?)(?:（已验证 (\d+)）)?$/,
    (_, hint, loc, kb, ver) =>
      `${drillText(hint)} · Local templates ${loc === "未提供" ? "N/A" : loc} · KB ${kb === "未提供" ? "N/A" : kb}` +
      (ver ? ` (verified ${ver})` : ""),
  ],
  [
    /^(.+?)（已验证 (\d+)）$/,
    (_, cat, ver) => `${drillText(cat)} (verified ${ver})`,
  ],
  [/^（已验证 (\d+)）$/, (_, n) => ` (verified ${n})`],
  [
    /^知识库：([^（]+?)(?:（根目录 ([^）]+)）)?$/,
    (_, db, root) => `Knowledge Base: ${db}` + (root ? ` (root ${root})` : ""),
  ],
  [/^最近建立 (.+)$/, (_, ts) => `Latest created ${ts}`],
  [/^本机记录 · (\d+–\d+ \/ \d+)$/, (_, range) => `Local records · ${range}`],
  [
    /^本机记录 · 本次返回 (\d+) 条。分页信息缺失或不一致，无法确认页码。$/,
    (_, n) =>
      `Local records · Returned ${n} item(s). Pagination metadata is missing or inconsistent.`,
  ],
  [/^(nuclei -t .+) -u <目标>$/, (_, head) => `${head} -u <target>`],
  [
    /^知识库读取失败 · ([\s\S]+)$/,
    (_, err) => `Knowledge base read failed · ${err}`,
  ],
  [
    /^本机统计到 (\d+) 个文件，本次没有返回本机记录。$/,
    (_, n) =>
      `${n} local file(s) counted, but no local template records were returned.`,
  ],
  [
    /^本页返回本机记录 (\d+) 条。$/,
    (_, n) => `Returned ${n} local template(s) on this page.`,
  ],
  [/^（根目录 ([^）]+)）$/, (_, root) => ` (root ${root})`],
  [/^(\d+) 条$/, (_, n) => `${n} items`],
  [/^模板目录：([\s\S]+)$/, (_, dir) => `Templates dir: ${dir}`],
  [/^可选。例如：\n([\s\S]+)$/, (_, rest) => `Optional. Example:\n${rest}`],
  [
    /^留空自动找：([\s\S]+)$/,
    (_, names) => `Leave empty to auto-detect: ${names}`,
  ],
  [
    /^配置文件：(.+?) \| 留空字段全部走默认$/,
    (_, p) => `Config file: ${p} | Blank fields use defaults`,
  ],
  [
    /^(\d+) 项 · 各项上限合计 (\d+) 分（各项独立，不跨项累加）$/,
    (_, n, sum) =>
      `${n} items · Sum of caps ${sum} pts (each item capped independently)`,
  ],
  [
    /^已计入 (\d+) 次，另有 (\d+) 条因「(.+?)」或已达上限不计分$/,
    (_, counted, capped, scope) =>
      `Counted ${counted}; ${capped} not scored due to "${drillText(scope)}" or cap reached`,
  ],
  [/^　上限 (\d+\/\d+)$/, (_, r) => ` · Cap ${r}`],
  [
    /^服务已拿满 · 不计分（(.+)）$/,
    (_, svc) => `Service capped · 0 pts (${svc})`,
  ],
  [
    /^(启用|停用) · (\d+) 分\/次 · 命中 (\d+) 次 = (\d+) 分(?:（另有 (\d+) 次自建不计分）)?(?:（另有 (\d+) 次同服务重复命中不计分）)?$/,
    (_, state, pts, hits, earned, selfN, capN) =>
      `${state === "启用" ? "Enabled" : "Disabled"} · ${pts} pts/hit · ${hits} hits = ${earned} pts` +
      (selfN ? ` (${selfN} self-created, 0 pts)` : "") +
      (capN ? ` (${capN} service-capped duplicates, 0 pts)` : ""),
  ],
  [
    /^([\s\S]+?)；账号权限与数据库权限按「同资产同端口」只算一次，拿到最高权限账号即该服务拿满$/,
    (_, head) =>
      `${drillText(head)}; account and DB privileges count once per asset+port — highest privilege caps the service`,
  ],
  [/^证据截图 · (\d+) 张$/, (_, n) => `Evidence Screenshots · ${n}`],
  [
    /^命中记录 · (\d+)（只记资产与账号密码，详细复现见报告）$/,
    (_, n) =>
      `Hit Log · ${n} (records asset & credentials only; see Report for full reproduction)`,
  ],
  [
    /^(在线|离线|可用|不可用|失败|未检测|异常|超时)（(\d+ms)）$/,
    (_, st, ms) => `${drillText(st)} (${ms})`,
  ],
  [/^WebShell (\d+\/\d+) 在线$/, (_, r) => `WebShells ${r} online`],
  [/^隧道 (\d+\/\d+) 可用$/, (_, r) => `Tunnels ${r} active`],
  [/^(\d+\/\d+) 在线$/, (_, r) => `${r} online`],
  [/^(\d+\/\d+) 可用$/, (_, r) => `${r} active`],
  [
    /^· 同一靶标\*\*同时最多 (\d+) 个执行智能体\*\*；主会话派活前用 `redteam_agent_slot` 占位，满了直接拒绝。$/,
    (_, n) =>
      `· At most **${n} concurrent worker agents** per target; the main session reserves slots via \`redteam_agent_slot\` and rejects when full.`,
  ],
  [
    /^同一靶标\*\*同时最多几个执行智能体\*\*。当前生效：\*\*(\d+|\?)\*\*(?:（在跑 (\d+)，剩余 (\d+)）)?，来源：(.+?)。改完\*\*立即生效\*\*，不用重启。$/,
    (_, max, used, avail, src) =>
      `Maximum **concurrent worker agents** per target. Active: **${max}**` +
      (used !== undefined ? ` (running ${used}, available ${avail})` : "") +
      `, source: ${drillText(src)}. Takes effect **immediately**, no restart needed.`,
  ],
  [/^包安装（(.+)）$/, (_, pm) => `Package install (${pm})`],
  [
    /^安装状态未确认，请重新自检。([\s\S]+)$/,
    (_, e) => `Installation status unconfirmed. Recheck. ${e}`,
  ],
  [/^自检失败。([\s\S]+)$/, (_, e) => `Environment check failed. ${e}`],
  [/^正在处理 (.+)$/, (_, name) => `Installing ${name}`],
  [/^已保存到 (.+)$/, (_, p) => `Saved to ${p}`],
  [
    /^已从文件夹分配 (\d+) 个工具([\s\S]*)$/,
    (_, n, tail) => `Auto-assigned ${n} tool(s) from folder${drillText(tail)}`,
  ],
  [/^就绪 · ([\s\S]*)$/, (_, r) => `Ready${r ? " · " + r : ""}`],
  [
    /^(HTTP_PROXY|HTTPS_PROXY|ALL_PROXY|NO_PROXY)=\(空\)$/,
    (_, k) => `${k}=(empty)`,
  ],
  [/^默认：([\s\S]+)$/, (_, d) => `Default: ${d}`],
  [/^(.+)（可选）$/, (_, k) => `${k} (optional)`],
  [/^(.+) · 已找到$/, (_, src) => `${src} · Found`],
  [/^(\d+)分$/, (_, pts) => `${pts} pts`],
  [/^图 (\d+)$/, (_, n) => `Imgs ${n}`],
  [/^（另有 (\d+) 次自建不计分）$/, (_, n) => ` (${n} self-created, 0 pts)`],
  [
    /^（另有 (\d+) 次同服务重复命中不计分）$/,
    (_, n) => ` (${n} service-capped duplicates, 0 pts)`,
  ],
  [/^(\d+) 个得分点$/, (_, n) => `${n} score items`],
  [/^命中 (\d+) 次$/, (_, n) => `${n} hits`],
  [/^自建不计分 (\d+)$/, (_, n) => `Self-created (0 pts): ${n}`],
  [/^服务已拿满不计分 (\d+)$/, (_, n) => `Service-capped (0 pts): ${n}`],
  [/^　·　上限分组 rule=(.+)$/, (_, r) => ` · Cap group rule=${r}`],
  [/^　·　上限 (\d+) 分$/, (_, cap) => ` · Cap ${cap} pts`],
  [
    /^规则原文序号 (\S+)(?:　·　上限分组 rule=([^　]+))?(?:　·　上限 (\d+) 分|　·　不设上限)$/,
    (m, src, rule, cap) =>
      `Rubric #${src}` +
      (rule ? ` · Cap group rule=${rule}` : "") +
      (cap ? ` · Cap ${cap} pts` : " · No cap"),
  ],
  [
    /^有 (\d+) 个入口不是冰蝎马\/哥斯拉马（用户连不上，不算可交付入口）$/,
    (_, n) =>
      `${n} entry/entries not using Behinder/Godzilla (not directly deliverable)`,
  ],
  [
    /^现有 (\d+) 条通道都不算"跨越靶标边界"（不算边界\/内网突破）$/,
    (_, n) =>
      `${n} tunnel(s) do not cross the target boundary (not counted as a pivot)`,
  ],
  [
    /^([\s\S]*)\n…（已截断，完整内容见落盘文件）$/,
    (_, head) => `${head}\n…(truncated; see saved file for full content)`,
  ],
  [
    /^(\.\/(?:gogo|fscan) -[^<]+)<内网CIDR>([\s\S]+)$/,
    (_, a, b) => `${a}<internal-CIDR>${b}`,
  ],
  [/^开放 (\d+) 端口$/, (_, n) => `${n} open ports`],
  [/^已确认漏洞 (\d+)$/, (_, n) => `${n} confirmed findings`],
  [/^测试面：([\s\S]+)$/, (_, s) => `Surface: ${s}`],
  [/^预期得分：([\s\S]+)$/, (_, s) => `Expected score: ${s}`],
  [/^更新于 (.+)$/, (_, t) => `Updated ${t}`],
  [
    /^检测完成：WebShell 在线 (\d+\/\d+)，隧道可用 (\d+\/\d+)$/,
    (_, ws, tn) =>
      `Check complete: WebShells online ${ws}, tunnels active ${tn}`,
  ],
  [/^凭据 (\d+)$/, (_, n) => `Credentials ${n}`],
  [/^访问会话 (\d+)$/, (_, n) => `Access Sessions ${n}`],
  [/^该页面渲染出错：([\s\S]+)$/, (_, m) => `View render error: ${m}`],
  [/^并发上限 (\d+)$/, (_, n) => `Concurrency limit ${n}`],
  [/^在跑 (\d+) \/ 剩余 (\d+)$/, (_, u, r) => `Running ${u} / Available ${r}`],
  [
    /^已保存：并发上限 (\d+)（立即生效，不用重启）$/,
    (_, n) =>
      `Saved: concurrency limit ${n} (active immediately, no restart needed)`,
  ],
  [/^范围 1 – (\d+)$/, (_, n) => `Range 1 – ${n}`],
  [
    /^已安装 (.*?)，正在重启当前宿主…$/,
    (_, v) => `Installed ${v}, restarting host…`,
  ],
  [
    /^当前版本 ([\s\S]+)$/,
    (_, rest) =>
      "Current version " +
      rest
        .replace(/\n最新版本 /g, "\nLatest version ")
        .replace(
          /\n安装方式：开发态（源码软链）/g,
          "\nInstall mode: Development (linked source)",
        )
        .replace(/\n安装方式：包安装/g, "\nInstall mode: Package install")
        .replace(/\n检查失败：/g, "\nCheck failed: "),
  ],
  [
    /^发现新版本 ([^：]+)：点击查看并一键更新（会重启当前宿主）$/,
    (_, v) =>
      `New version ${v} available: click to inspect and update (restarts host)`,
  ],
  [/^有新版本 v(.+)$/, (_, v) => `New v${v}`],
  [
    /^宿主正在重启，(\d+) 秒后自动刷新页面…$/,
    (_, s) => `Host is restarting; reloading in ${s}s…`,
  ],
  [/^已归档 · (\d+)$/, (_, n) => `Archived · ${n}`],
  [/^输入完整名称：([\s\S]+)$/, (_, name) => `Type exact name: ${name}`],
  [/^无法打开新窗口：([\s\S]+)$/, (_, e) => `Could not open new window: ${e}`],
  [
    /^(.+?)：有新内容，点开看过红点就会消失$/,
    (_, tab) => `${drillText(tab)}: new items — open to clear the indicator`,
  ],
  [/^C 段 (\d+)$/, (_, n) => `Subnets ${n}`],
  [/^指纹 (\d+)$/, (_, n) => `Fingerprints ${n}`],
  [/^被动\/主动 (.+)$/, (_, s) => `Passive/Active ${s}`],
];

export function drillText(value) {
  if (typeof value !== "string" || !HAS_CJK.test(value)) return value;
  const hit = DRILL_EXACT.get(value);
  if (hit !== undefined) return hit;
  for (const [pattern, format] of DRILL_PATTERNS) {
    const match = pattern.exec(value);
    if (match) return format(...match);
  }
  return value;
}

const DISPLAY_PROPS = ["title", "placeholder", "aria-label", "alt"];

function translateProps(props) {
  if (!props || typeof props !== "object") return props;
  let next = null;
  for (const key of DISPLAY_PROPS) {
    const raw = props[key];
    if (typeof raw !== "string" || !HAS_CJK.test(raw)) continue;
    const translated = drillText(raw);
    if (translated !== raw) {
      if (!next) next = Object.assign({}, props);
      next[key] = translated;
    }
  }
  return next || props;
}

function translateChild(child) {
  if (typeof child === "string") return drillText(child);
  if (Array.isArray(child)) {
    let changed = false;
    const out = new Array(child.length);
    for (let i = 0; i < child.length; i++) {
      const next = translateChild(child[i]);
      if (next !== child[i]) changed = true;
      out[i] = next;
    }
    return changed ? out : child;
  }
  return child;
}

export function createDrillH(createElement, isEn) {
  return function h(type, props, ...children) {
    if (!isEn() || typeof type !== "string")
      return createElement(type, props, ...children);
    const nextProps = translateProps(props);
    if (!children.length) return createElement(type, nextProps);
    let changed = false;
    const nextChildren = new Array(children.length);
    for (let i = 0; i < children.length; i++) {
      const next = translateChild(children[i]);
      if (next !== children[i]) changed = true;
      nextChildren[i] = next;
    }
    return createElement(
      type,
      nextProps,
      ...(changed ? nextChildren : children),
    );
  };
}
