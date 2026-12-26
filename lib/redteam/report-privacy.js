// 报告是可复制、可下载的视图。只改输出副本，原始证据、用户设置和计分输入不变。
export const MASK = '[REDACTED]'
export const PRIVACY_NOTICE = '> [REDACTED] 表示已隐藏的认证信息。报告用于查阅，不能当作原始请求。分享前请另行检查截图、附件和自由文本。'

const privateNames = new Set([
  'authorization', 'proxyauthorization', 'auth', 'authz', 'bearer', 'cookie', 'cookie2',
  'setcookie', 'setcookie2', 'key', 'jwt', 'session', 'sessionid', 'sid', 'jsessionid',
  'phpsessid', 'pass', 'password', 'passwd', 'passkey', 'pwd', 'secretvalue', 'secretkey',
  'sig', 'tokens', 'csrf', 'xsrf', 'authkey', 'securitykey', 'apikeyid',
  'amzcredential', 'googcredential', 'awsaccesskeyid',
])

function sensitive(name) {
  let key = name
  if (key.includes('%')) {
    try { key = decodeURIComponent(key) } catch { return true }
  }
  // 同时识别 password、profile[password] 和表单中的 profile.password。
  const parts = key.toLowerCase().split(/[.\[\]]/).filter(Boolean)
  return parts.some(part => {
    const name = part.replace(/^x[-_]/, '').replace(/[-_]/g, '')
    return privateNames.has(name) || /(?:token|apikey|accesskey|privatekey|secret|signature|password)$/.test(name)
  })
}

const params = /([?&#;])([^&;#?=\s"'<>]+)=([^&;#\s"\x60<>]*)/g
function privateParam(all, prefix, key, value) {
  if (sensitive(key) || /^code$/i.test(key)) return prefix + key + '=' + MASK
  // 跳转地址中还可能包着一层编码后的认证参数。不要展开它写回报告。
  if (/%(?:3d|40)/i.test(value)) {
    try {
      const decoded = decodeURIComponent(value)
      if (/\/\/[^\s/?#]+@/.test(decoded)
          || [...decoded.matchAll(params)].some(([, , name]) => sensitive(name) || /^code$/i.test(name))) {
        return prefix + key + '=' + MASK
      }
    } catch { return prefix + key + '=' + MASK }
  }
  return all
}

// 分开匹配字段名和值，非敏感外层字段不吞掉嵌套对象里的键。截断的引号值遮到行尾。
function redactFields(text) {
  const names = /(^|[?&#;,\s{("'\[])(["']?)([\w.%\[\]-]+)\2[ \t]*[:=][ \t]*/gm
  const scalar = /\s*("(?:\\.|[^"\\\r\n])*(?:"|$)|'(?:\\.|[^'\\\r\n])*(?:'|$)|\[REDACTED\]|[^\s&;#,"'\x60)}\]]*)/my
  let out = ''
  let cursor = 0
  for (const match of text.matchAll(names)) {
    if (match.index < cursor || !sensitive(match[3])) continue
    const start = match.index + match[0].length
    scalar.lastIndex = start
    const value = scalar.exec(text)?.[1] || ''
    const quote = match[2] === '"' && match[0].includes(':') ? '"' : (/^['"]/.test(value) ? value[0] : '')
    out += text.slice(cursor, start) + quote + MASK + quote
    cursor = scalar.lastIndex
    if ((value.startsWith('[') && value !== MASK) || value.startsWith('{')) {
      // 复杂认证字段无法安全拆分时，不保留可能带有凭据的残段。
      const end = text.indexOf('\n', start)
      cursor = end === -1 ? text.length : end
    }
  }
  return out + text.slice(cursor)
}

// 先处理完整报文，再做摘要截断。认证头包含空格、分号和折行，不能只遮第一个词。
const headers = /^([ \t]*)([\w.-]+)([ \t]*:[ \t]*)([^\r\n]*(?:\r?\n[ \t]+[^\r\n]*)*)/gm
// 附件内容不参与解析。分段表单的字段名和字段值分属不同的行。
const formPart = /(^content-disposition:[ \t]*form-data\b[^\r\n]*\r?\n(?:[^\r\n]+\r?\n)*\r?\n)[\s\S]*?(?=\r?\n--|(?![\s\S]))/gim
function redactPlain(input) {
  const text = input
    .replace(formPart, (all, head) => {
      const field = /;[ \t]*name=[ \t]*["']?([^"';\s]+)/i.exec(head)
      return field && sensitive(field[1]) ? head + MASK : all
    })
    .replace(/<([\w.:-]+)(?:\s+[^<>]*)?>([^<]+|<!\[CDATA\[[\s\S]*?\]\]>)(?=<\/\1\s*>)/gi, (all, tag, content) =>
      sensitive(tag.split(':').pop()) ? all.slice(0, -content.length) + MASK : all)
    .replace(/(\/\/)[^\s/?#]+@/g, '$1')
    .replace(/(^|[\s'"])[\w.%+-]+:[^/?#@\s]+@(?=[\w\[])/gm, '$1')
    .replace(params, privateParam)
    .replace(headers, (all, indent, name, colon, value) => {
      if (sensitive(name)) return indent + name + colon + MASK
      if (/^host$/i.test(name)) return indent + name + colon + value.replace(/^\S+@/, '')
      return all
    })
    .replace(/\bBearer[ \t]+[a-z0-9+/_~.=-]+/gi, MASK)
    .replace(/(^|[\s'"(])((?:proxy-)?authorization|(?:set-)?cookie)[ \t]*:[ \t]*[^\r\n]+/gim,
      (_, prefix, name) => prefix + name + ': ' + MASK)
  return redactFields(text)
}

export function redactText(input) {
  const text = String(input ?? '')
  // 对完整 JSON（含请求/响应体）按键脱敏。保留不含敏感字段的原始排版。
  const gap = /\r?\n\r?\n/.exec(text)
  const start = gap && !/^\s*[{\[]/.test(text) ? gap.index + gap[0].length : 0
  const body = text.slice(start)
  if (!/^\s*[{\[]/.test(body) || !/[}\]]\s*$/.test(body)) return redactPlain(text)
  let data
  try { data = JSON.parse(body) } catch { return redactPlain(text) }
  let changed = false
  const prefix = redactPlain(text.slice(0, start))
  try {
    const json = JSON.stringify(data, (key, original) => {
      const cleaned = sensitive(key) ? MASK : typeof original === 'string' ? redactPlain(original) : original
      if (cleaned !== original) changed = true
      return cleaned
    })
    return prefix + (changed ? json : body)
  } catch (error) {
    if (error instanceof RangeError) return prefix + MASK + '（JSON 层级过深，已隐藏正文）'
    throw error
  }
}

// 工具记录可能带引号、续行和多个认证参数。遇到此类记录不尝试拆解或还原命令。
export function redactCommand(value) {
  const text = String(value ?? '')
  if (/(?:^|\s)(?:-[buU]|--(?:cookie|user|proxy-user|oauth2-bearer|password|pass|token|api-key)(?=\s|=|$))/m.test(text)
      || /\b(?:authorization|cookie|api-key|token|secret|password)\s*:/i.test(text)) return MASK
  return redactText(text)
}

export function reportPrivacy(db) {
  // 已登记的长值还可能单独出现在备注中。短值仅按字段处理，避免把分数、日期等替换掉。
  const values = db.prepare(`SELECT secret_value AS value FROM credential WHERE length(secret_value) >= 4
    UNION ALL SELECT pass_key FROM webshell WHERE length(pass_key) >= 4`).all()
    .map(row => row.value).filter(value => typeof value === 'string')
    .sort((a, b) => b.length - a.length)
  function text(value) {
    let out = redactText(value)
    for (const secret of values) {
      if (out.includes(secret)) out = out.replaceAll(secret, MASK)
    }
    return out
  }

  // 同一条证据会同时挂在阶段、条目和 trace 下；不直接修改共享的规则/模板对象。
  const seen = new WeakMap()
  function copy(value, key = '') {
    if (typeof value === 'string') {
      // key 在分组报告中是供界面选择目标的标识，不是认证字段。
      if (value && key !== 'key' && sensitive(key)) return MASK
      return text(['tool', 'command', 'replay_cmd'].includes(key) ? redactCommand(value) : value)
    }
    if (!value || typeof value !== 'object') return value
    if (seen.has(value)) return seen.get(value)
    const result = Array.isArray(value) ? [] : {}
    seen.set(value, result)
    for (const [name, child] of Object.entries(value)) result[name] = copy(child, name)
    return result
  }
  return { text, copy }
}
