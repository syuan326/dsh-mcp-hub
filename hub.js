import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const MANAGED_START_MARKER = '# >>> dsh-mcp-hub managed start (自动维护区块，请勿手工修改)'
const MANAGED_END_MARKER = '# <<< dsh-mcp-hub managed end'

const SENSITIVE_KEY_RE =
  /(secret|token|password|passwd|apikey|api_key|authorization|cookie|private[_-]?key|credential|access[_-]?key)/i

const BUILTIN_PACKS = [
  {
    id: 'all',
    name: '全部放行',
    description: '放行所有已注册的本地工具与 MCP 工具（仍受下方手动单项开关约束）。',
    builtin: true,
    mode: 'denylist',
    groups: [],
    tools: [],
    denyNamePatterns: [],
  },
  {
    id: 'local-only',
    name: '纯本地模式（屏蔽全部 MCP）',
    description: '仅保留 DSH 原生与本地插件工具，拦截所有 mcp__* 外部工具调用。',
    builtin: true,
    mode: 'denylist',
    groups: ['__all_mcp__'],
    tools: [],
    denyNamePatterns: [],
  },
  {
    id: 'mcp-readonly',
    name: 'MCP 只读保护',
    description: '允许查询类 MCP 工具，自动拦截常见写入/修改/删除/执行类 MCP 工具名。',
    builtin: true,
    mode: 'denylist',
    groups: [],
    tools: [],
    denyNamePatterns: [
      '^mcp__.*__(create|update|delete|remove|drop|write|edit|patch|push|merge|exec|run|send|post|put|set|modify|destroy|purge)_?',
    ],
  },
]

export function resolveDshHome(config = {}) {
  return path.resolve(config?.dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
}

export function resolveStatePath(config = {}) {
  if (config?.storagePath) return path.resolve(config.storagePath)
  return path.join(resolveDshHome(config), 'storages', 'dsh-mcp-hub.json')
}

export function resolveProfilePatchPath(config = {}) {
  if (config?.patchPath) return path.resolve(config.patchPath)
  const profile = String(config?.profile || 'web').trim() || 'web'
  return path.join(resolveDshHome(config), 'profiles', profile, 'cordis.patch.yml')
}

export function resolveModeSwitcherPath(config = {}) {
  return path.join(resolveDshHome(config), 'storages', 'dsh-mode-switcher.json')
}

function normalizeStringList(list) {
  if (!Array.isArray(list)) return []
  return [...new Set(list.map((x) => String(x || '').trim()).filter(Boolean))]
}

function normalizePack(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = String(raw.id || '').trim()
  if (!id) return null
  return {
    id,
    name: String(raw.name || id).trim(),
    description: String(raw.description || '').trim(),
    builtin: Boolean(raw.builtin),
    mode: raw.mode === 'allowlist' ? 'allowlist' : 'denylist',
    groups: normalizeStringList(raw.groups),
    tools: normalizeStringList(raw.tools),
    denyNamePatterns: normalizeStringList(raw.denyNamePatterns),
  }
}

export function normalizeServerConfig(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('无效的 MCP 服务配置')
  const serverName = String(raw.serverName || '').trim()
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(serverName)) {
    throw new Error('serverName 必须为 1~32 位字母、数字、下划线或连字符（[A-Za-z0-9_-]{1,32}）')
  }
  const transport = raw.transport === 'streamable-http' ? 'streamable-http' : 'stdio'
  const toolLoading = raw.toolLoading === 'eager' ? 'eager' : 'on-demand'
  const catalogDescriptionMaxLength = Math.max(
    40,
    Math.min(1000, Number(raw.catalogDescriptionMaxLength) || 160),
  )
  const timeoutMs = Number(raw.timeoutMs) > 0 ? Number(raw.timeoutMs) : undefined
  const enabled = raw.enabled !== false

  const base = {
    id: String(raw.id || `mcp-hub-${serverName}`).trim(),
    serverName,
    transport,
    enabled,
    toolLoading,
    catalogDescriptionMaxLength,
    description: String(raw.description || '').trim(),
    ...(timeoutMs ? { timeoutMs } : {}),
  }

  if (transport === 'stdio') {
    const command = String(raw.command || '').trim()
    if (!command) throw new Error('stdio 模式必须填写 command（如 npx / uvx / node）')
    const args = Array.isArray(raw.args)
      ? raw.args.map((a) => String(a)).filter((a) => a.length > 0)
      : typeof raw.args === 'string'
        ? raw.args
            .split('\n')
            .map((a) => a.trim())
            .filter(Boolean)
        : []
    const env = {}
    if (raw.env && typeof raw.env === 'object' && !Array.isArray(raw.env)) {
      for (const [k, v] of Object.entries(raw.env)) {
        const key = String(k).trim()
        if (key) env[key] = String(v ?? '')
      }
    }
    const cwd = String(raw.cwd || '').trim()
    return {
      ...base,
      command,
      args,
      env,
      ...(cwd ? { cwd } : {}),
    }
  }

  const url = String(raw.url || '').trim()
  if (!/^https?:\/\/.+/i.test(url)) {
    throw new Error('streamable-http 模式必须填写以 http:// 或 https:// 开头的 url')
  }
  const headers = {}
  if (raw.headers && typeof raw.headers === 'object' && !Array.isArray(raw.headers)) {
    for (const [k, v] of Object.entries(raw.headers)) {
      const key = String(k).trim()
      if (key) headers[key] = String(v ?? '')
    }
  }
  return {
    ...base,
    url,
    headers,
  }
}

export function createDefaultState(config = {}) {
  return {
    version: 1,
    enabled: true,
    activePackId: 'all',
    protectSelfTools: config?.protectSelfTools !== false,
    modeLink: {
      enabled: false,
      workPackId: 'all',
      personalPackId: 'all',
      allPackId: 'all',
    },
    disabledGroups: [],
    disabledTools: [],
    packs: BUILTIN_PACKS.map((p) => ({ ...p })),
    managedServers: [],
    updatedAt: new Date().toISOString(),
  }
}

function mergeWithDefaults(parsed, config = {}) {
  const base = createDefaultState(config)
  if (!parsed || typeof parsed !== 'object') return base

  const rawPacks = Array.isArray(parsed.packs) ? parsed.packs.map(normalizePack).filter(Boolean) : []
  const packMap = new Map()
  for (const bp of BUILTIN_PACKS) {
    packMap.set(bp.id, { ...bp })
  }
  for (const up of rawPacks) {
    if (packMap.has(up.id) && packMap.get(up.id).builtin) {
      packMap.set(up.id, { ...packMap.get(up.id), ...up, builtin: true })
    } else {
      packMap.set(up.id, { ...up, builtin: false })
    }
  }

  const packs = [...packMap.values()]
  const activePackId = packMap.has(parsed.activePackId) ? parsed.activePackId : 'all'

  const managedServers = []
  if (Array.isArray(parsed.managedServers)) {
    for (const srv of parsed.managedServers) {
      try {
        managedServers.push(normalizeServerConfig(srv))
      } catch {
        // skip corrupted entries
      }
    }
  }

  return {
    version: 1,
    enabled: parsed.enabled !== false,
    activePackId,
    protectSelfTools: parsed.protectSelfTools !== undefined ? Boolean(parsed.protectSelfTools) : base.protectSelfTools,
    modeLink: {
      enabled: Boolean(parsed.modeLink?.enabled),
      workPackId: packMap.has(parsed.modeLink?.workPackId) ? parsed.modeLink.workPackId : 'all',
      personalPackId: packMap.has(parsed.modeLink?.personalPackId) ? parsed.modeLink.personalPackId : 'all',
      allPackId: packMap.has(parsed.modeLink?.allPackId) ? parsed.modeLink.allPackId : 'all',
    },
    disabledGroups: normalizeStringList(parsed.disabledGroups),
    disabledTools: normalizeStringList(parsed.disabledTools),
    packs,
    managedServers,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : base.updatedAt,
  }
}

export async function loadHubState(config = {}) {
  const statePath = resolveStatePath(config)
  try {
    const raw = await fs.readFile(statePath, 'utf8')
    return mergeWithDefaults(JSON.parse(raw), config)
  } catch {
    return createDefaultState(config)
  }
}

export function loadHubStateSync(config = {}) {
  const statePath = resolveStatePath(config)
  try {
    if (!fsSync.existsSync(statePath)) return createDefaultState(config)
    const raw = fsSync.readFileSync(statePath, 'utf8')
    return mergeWithDefaults(JSON.parse(raw), config)
  } catch {
    return createDefaultState(config)
  }
}

export async function saveHubState(config = {}, nextState) {
  const merged = mergeWithDefaults(
    {
      ...nextState,
      updatedAt: new Date().toISOString(),
    },
    config,
  )
  const statePath = resolveStatePath(config)
  await fs.mkdir(path.dirname(statePath), { recursive: true })
  const tmpPath = `${statePath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(tmpPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8')
  await fs.rename(tmpPath, statePath)
  return merged
}

export async function readModeSwitcherActiveMode(config = {}) {
  const filePath = resolveModeSwitcherPath(config)
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (['work', 'personal', 'all'].includes(parsed?.activeMode)) {
      return { available: true, activeMode: parsed.activeMode }
    }
  } catch {
    // ignore
  }
  return { available: false, activeMode: null }
}

/* ---------------- 工具分组与 Schema Token 估算 ---------------- */

export function classifyTool(toolName) {
  const name = String(toolName || '').trim()
  const mcpMatch = name.match(/^mcp__([A-Za-z0-9_-]+)__(.+)$/)
  if (mcpMatch) {
    return {
      isMcp: true,
      serverName: mcpMatch[1],
      rawName: mcpMatch[2],
      groupId: `mcp:${mcpMatch[1]}`,
      groupLabel: `MCP · ${mcpMatch[1]}`,
      kind: 'mcp',
    }
  }
  if (name.startsWith('mcp_hub_')) {
    return {
      isMcp: false,
      serverName: null,
      rawName: name,
      groupId: 'plugin:dsh-mcp-hub',
      groupLabel: '插件 · MCP Hub',
      kind: 'plugin',
    }
  }
  if (name.startsWith('txy_')) {
    return {
      isMcp: false,
      serverName: null,
      rawName: name,
      groupId: 'plugin:dsh-txy-monitor',
      groupLabel: '插件 · 轻量监控',
      kind: 'plugin',
    }
  }
  if (name.startsWith('shirone_')) {
    return {
      isMcp: false,
      serverName: null,
      rawName: name,
      groupId: 'plugin:dsh-shirone-studio',
      groupLabel: '插件 · Shirone',
      kind: 'plugin',
    }
  }
  if (name.startsWith('mode_')) {
    return {
      isMcp: false,
      serverName: null,
      rawName: name,
      groupId: 'plugin:dsh-mode-switcher',
      groupLabel: '插件 · 模式视图',
      kind: 'plugin',
    }
  }
  const underscoreIdx = name.indexOf('_')
  if (underscoreIdx > 1 && underscoreIdx <= 18) {
    const prefix = name.slice(0, underscoreIdx)
    return {
      isMcp: false,
      serverName: null,
      rawName: name,
      groupId: `local:${prefix}`,
      groupLabel: `本地 · ${prefix}`,
      kind: 'local',
    }
  }
  return {
    isMcp: false,
    serverName: null,
    rawName: name,
    groupId: 'local:core',
    groupLabel: '本地 · 核心工具',
    kind: 'local',
  }
}

export function estimateTokens(text) {
  const str = String(text || '')
  if (!str) return 0
  const cjk = (str.match(/[\u4e00-\u9fff\u3040-\u30ff]/g) || []).length
  const other = str.length - cjk
  return Math.max(1, Math.ceil(cjk * 1.4 + other / 3.6))
}

export function safeSerializeToolSchema(def) {
  try {
    const payload = {
      name: def?.name || '',
      description: def?.description || '',
      parameters: def?.parameters || def?.inputSchema || def?.schema || {},
    }
    const str = JSON.stringify(payload)
    return {
      bytes: Buffer.byteLength(str, 'utf8'),
      tokens: estimateTokens(str),
      paramCount:
        payload.parameters && typeof payload.parameters === 'object'
          ? payload.parameters.properties && typeof payload.parameters.properties === 'object'
            ? Object.keys(payload.parameters.properties).length
            : Object.keys(payload.parameters).length
          : 0,
    }
  } catch {
    return { bytes: 0, tokens: 0, paramCount: 0 }
  }
}

export function resolveEffectivePack(state, externalMode = null) {
  const packs = state?.packs || BUILTIN_PACKS
  const byId = new Map(packs.map((p) => [p.id, p]))
  let chosenId = state?.activePackId || 'all'
  let source = 'manual'

  if (state?.modeLink?.enabled && externalMode) {
    const mapped =
      externalMode === 'work'
        ? state.modeLink.workPackId
        : externalMode === 'personal'
          ? state.modeLink.personalPackId
          : state.modeLink.allPackId
    if (mapped && byId.has(mapped)) {
      chosenId = mapped
      source = `mode:${externalMode}`
    }
  }

  return {
    pack: byId.get(chosenId) || byId.get('all') || BUILTIN_PACKS[0],
    source,
  }
}

/**
 * 同步策略求值（供 ctx.tools.guard 与 UI 预览共用，保证判断完全一致）
 */
export function evaluateToolPolicy(toolName, state, externalMode = null) {
  const name = String(toolName || '').trim()
  if (!name) return { allowed: true, reason: '' }
  if (!state || state.enabled === false) {
    return { allowed: true, reason: '' }
  }
  if (state.protectSelfTools !== false && name.startsWith('mcp_hub_')) {
    return { allowed: true, reason: '', protected: true }
  }

  const info = classifyTool(name)

  // 1. 显式单工具或分组禁用（最高优先级）
  if (Array.isArray(state.disabledTools) && state.disabledTools.includes(name)) {
    return {
      allowed: false,
      reason: `[dsh-mcp-hub] 工具 "${name}" 已被手动禁用，可在「设置 → MCP Hub」中重新开启。`,
      by: 'manual-tool',
    }
  }
  if (Array.isArray(state.disabledGroups) && state.disabledGroups.includes(info.groupId)) {
    return {
      allowed: false,
      reason: `[dsh-mcp-hub] 工具分组 "${info.groupLabel}" 已被手动禁用，可在「设置 → MCP Hub」中重新开启。`,
      by: 'manual-group',
    }
  }

  // 2. 当前激活预设（含模式联动）
  const { pack, source } = resolveEffectivePack(state, externalMode)
  if (!pack) return { allowed: true, reason: '' }

  const matchGroup = (list) => {
    if (!Array.isArray(list) || list.length === 0) return false
    if (info.isMcp && list.includes('__all_mcp__')) return true
    if (!info.isMcp && list.includes('__all_local__')) return true
    return list.includes(info.groupId)
  }

  if (pack.mode === 'allowlist') {
    const inAllow =
      matchGroup(pack.groups) || (Array.isArray(pack.tools) && pack.tools.includes(name))
    if (!inAllow) {
      return {
        allowed: false,
        reason: `[dsh-mcp-hub] 当前工具集「${pack.name}」仅放行白名单工具，已拦截 "${name}"（来源：${source}）。`,
        by: `pack:${pack.id}`,
      }
    }
  } else {
    if (matchGroup(pack.groups) || (Array.isArray(pack.tools) && pack.tools.includes(name))) {
      return {
        allowed: false,
        reason: `[dsh-mcp-hub] 当前工具集「${pack.name}」已屏蔽 "${name}"（来源：${source}）。`,
        by: `pack:${pack.id}`,
      }
    }
  }

  if (Array.isArray(pack.denyNamePatterns) && pack.denyNamePatterns.length > 0) {
    for (const pat of pack.denyNamePatterns) {
      try {
        if (new RegExp(pat, 'i').test(name)) {
          return {
            allowed: false,
            reason: `[dsh-mcp-hub] 工具 "${name}" 命中工具集「${pack.name}」的拦截规则（${pat}）。`,
            by: `pattern:${pack.id}`,
          }
        }
      } catch {
        // ignore invalid regex
      }
    }
  }

  return { allowed: true, reason: '' }
}

/* ---------------- 敏感信息脱敏（供审计日志用） ---------------- */

export function maskSensitiveValue(value, depth = 0) {
  if (depth > 4) return '[depth-limit]'
  if (value === null || value === undefined) return value
  if (typeof value === 'string') {
    if (value.length > 260) return `${value.slice(0, 260)}… (${value.length} chars)`
    return value
  }
  if (typeof value !== 'object') return value
  if (Array.isArray(value)) {
    return value.slice(0, 12).map((item) => maskSensitiveValue(item, depth + 1))
  }
  const out = {}
  const entries = Object.entries(value).slice(0, 24)
  for (const [k, v] of entries) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '***'
    } else {
      out[k] = maskSensitiveValue(v, depth + 1)
    }
  }
  return out
}

export function formatArgsPreview(args) {
  try {
    const masked = maskSensitiveValue(args ?? {})
    const text = JSON.stringify(masked)
    return text.length > 360 ? `${text.slice(0, 360)}…` : text
  } catch {
    return '{}'
  }
}

/* ---------------- cordis.patch.yml 安全读取与受管区块同步 ---------------- */

function yamlScalar(value) {
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  const str = String(value ?? '')
  if (str === '') return "''"
  return `'${str.replace(/'/g, "''")}'`
}

export function renderManagedPatchBlock(managedServers = []) {
  const activeServers = managedServers.filter((s) => s && s.enabled !== false)
  if (activeServers.length === 0) return ''

  const lines = [MANAGED_START_MARKER, '- insert:']
  for (const s of activeServers) {
    lines.push(`    - id: ${yamlScalar(s.id || `mcp-hub-${s.serverName}`)}`)
    lines.push(`      name: '@deepseek-ai/dsh-mcp-client'`)
    lines.push('      config:')
    lines.push(`        serverName: ${yamlScalar(s.serverName)}`)
    lines.push(`        transport: ${yamlScalar(s.transport)}`)
    lines.push(`        toolLoading: ${yamlScalar(s.toolLoading || 'on-demand')}`)
    if (s.catalogDescriptionMaxLength) {
      lines.push(`        catalogDescriptionMaxLength: ${Number(s.catalogDescriptionMaxLength)}`)
    }
    if (s.timeoutMs) {
      lines.push(`        timeoutMs: ${Number(s.timeoutMs)}`)
    }
    if (s.transport === 'stdio') {
      lines.push(`        command: ${yamlScalar(s.command)}`)
      if (Array.isArray(s.args) && s.args.length > 0) {
        lines.push('        args:')
        for (const arg of s.args) {
          lines.push(`          - ${yamlScalar(arg)}`)
        }
      }
      if (s.cwd) {
        lines.push(`        cwd: ${yamlScalar(s.cwd)}`)
      }
      const envEntries = Object.entries(s.env || {}).filter(([k]) => k.trim())
      if (envEntries.length > 0) {
        lines.push('        env:')
        for (const [k, v] of envEntries) {
          lines.push(`          ${k}: ${yamlScalar(v)}`)
        }
      }
    } else {
      lines.push(`        url: ${yamlScalar(s.url)}`)
      const headerEntries = Object.entries(s.headers || {}).filter(([k]) => k.trim())
      if (headerEntries.length > 0) {
        lines.push('        headers:')
        for (const [k, v] of headerEntries) {
          lines.push(`          ${k}: ${yamlScalar(v)}`)
        }
      }
    }
  }
  lines.push(MANAGED_END_MARKER)
  return lines.join('\n')
}

function stripManagedBlock(content) {
  const normalized = String(content || '').replace(/\r\n/g, '\n')
  const startIdx = normalized.indexOf(MANAGED_START_MARKER)
  const endIdx = normalized.indexOf(MANAGED_END_MARKER)
  if (startIdx >= 0 && endIdx > startIdx) {
    const before = normalized.slice(0, startIdx).replace(/\n+$/, '')
    const after = normalized.slice(endIdx + MANAGED_END_MARKER.length).replace(/^\n+/, '')
    return [before, after].filter(Boolean).join('\n\n')
  }
  return normalized.trimEnd()
}

/**
 * 轻量扫描 cordis.patch.yml 中手工配置的 @deepseek-ai/dsh-mcp-client 条目（只读）
 */
export async function inspectExternalPatchServers(config = {}) {
  const patchPath = resolveProfilePatchPath(config)
  if (!fsSync.existsSync(patchPath)) {
    return { patchPath, exists: false, hasManagedBlock: false, externalServers: [] }
  }
  let raw = ''
  try {
    raw = await fs.readFile(patchPath, 'utf8')
  } catch {
    return { patchPath, exists: false, hasManagedBlock: false, externalServers: [] }
  }

  const hasManagedBlock =
    raw.includes(MANAGED_START_MARKER) && raw.includes(MANAGED_END_MARKER)
  const outside = stripManagedBlock(raw)
  const lines = outside.split('\n')
  const externalServers = []

  for (let i = 0; i < lines.length; i += 1) {
    if (!/name\s*:\s*['"]?@deepseek-ai\/dsh-mcp-client['"]?/.test(lines[i])) continue
    const baseIndent = (lines[i].match(/^(\s*)/)?.[1] || '').length
    let id = ''
    for (let b = Math.max(0, i - 3); b <= i; b += 1) {
      const m = lines[b].match(/id\s*:\s*['"]?([^'"\s#]+)['"]?/)
      if (m) id = m[1]
    }
    const entry = {
      id: id || `external-${externalServers.length + 1}`,
      serverName: '',
      transport: '',
      toolLoading: 'eager',
      target: '',
      source: 'external-patch',
    }
    for (let j = i + 1; j < lines.length; j += 1) {
      const l = lines[j]
      if (!l.trim() || l.trimStart().startsWith('#')) continue
      const indent = (l.match(/^(\s*)/)?.[1] || '').length
      if (indent < baseIndent || (indent === baseIndent && /^\s*-\s/.test(l))) break
      const sn = l.match(/^\s*serverName\s*:\s*['"]?([^'"\s#]+)['"]?/)
      if (sn) entry.serverName = sn[1]
      const tr = l.match(/^\s*transport\s*:\s*['"]?([^'"\s#]+)['"]?/)
      if (tr) entry.transport = tr[1]
      const tl = l.match(/^\s*toolLoading\s*:\s*['"]?([^'"\s#]+)['"]?/)
      if (tl) entry.toolLoading = tl[1]
      const cmd = l.match(/^\s*command\s*:\s*['"]?([^'"#]+)['"]?/)
      if (cmd && !entry.target) entry.target = cmd[1].trim()
      const url = l.match(/^\s*url\s*:\s*['"]?([^'"#]+)['"]?/)
      if (url) entry.target = url[1].trim()
    }
    if (entry.serverName) {
      externalServers.push(entry)
    }
  }

  return { patchPath, exists: true, hasManagedBlock, externalServers }
}

/**
 * 将受管 MCP 服务区块无损同步到 profile 的 cordis.patch.yml（写前自动备份）
 */
export async function syncManagedServersToPatch(config = {}, managedServers = []) {
  const patchPath = resolveProfilePatchPath(config)
  await fs.mkdir(path.dirname(patchPath), { recursive: true })

  let existing = ''
  const fileExists = fsSync.existsSync(patchPath)
  if (fileExists) {
    existing = await fs.readFile(patchPath, 'utf8')
    const backupPath = `${patchPath}.dsh-mcp-hub.bak`
    await fs.writeFile(backupPath, existing, 'utf8')
  }

  const outside = stripManagedBlock(existing)
  const nonCommentOutside = outside
    .split('\n')
    .filter((l) => l.trim() && !l.trimStart().startsWith('#'))
    .join('\n')
    .trim()

  const block = renderManagedPatchBlock(managedServers)
  let nextContent = ''

  if (!block) {
    nextContent = outside ? `${outside}\n` : '[]\n'
  } else if (!nonCommentOutside || nonCommentOutside === '[]') {
    const commentsOnly = outside
      .split('\n')
      .filter((l) => l.trimStart().startsWith('#'))
      .join('\n')
      .trim()
    nextContent = commentsOnly ? `${commentsOnly}\n\n${block}\n` : `${block}\n`
  } else {
    nextContent = `${outside}\n\n${block}\n`
  }

  const tmpPath = `${patchPath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(tmpPath, nextContent, 'utf8')
  await fs.rename(tmpPath, patchPath)

  return {
    patchPath,
    backedUp: fileExists,
    activeManagedCount: managedServers.filter((s) => s.enabled !== false).length,
    yamlPreview: block || '# 当前无启用的受管 MCP 服务',
  }
}
