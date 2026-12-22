import { defineTool } from '@deepseek-ai/dsh-tools'
import Schema from '@deepseek-ai/schemastery'
import {
  classifyTool,
  evaluateToolPolicy,
  formatArgsPreview,
  inspectExternalPatchServers,
  loadHubState,
  loadHubStateSync,
  normalizeServerConfig,
  readModeSwitcherActiveMode,
  renderManagedPatchBlock,
  resolveEffectivePack,
  resolveProfilePatchPath,
  resolveStatePath,
  safeSerializeToolSchema,
  saveHubState,
  syncManagedServersToPatch,
} from './hub.js'

export const name = 'dsh-mcp-hub'
export const inject = ['tools']

export const Config = Schema.object({
  dshHome: Schema.string().description('可选，显式指定 DSH_HOME 目录（留空自动读取环境变量 DSH_HOME 或 ~/.dsh）'),
  profile: Schema.string().default('web').description('同步受管 MCP 服务时使用的 profile 名称（默认 web）'),
  patchPath: Schema.string().description('可选，显式指定 cordis.patch.yml 文件路径'),
  storagePath: Schema.string().description('可选，MCP Hub 状态持久化 JSON 文件路径'),
  protectSelfTools: Schema.boolean()
    .default(true)
    .description('保护 mcp_hub_* 自身管理工具不被策略误拦截'),
  maxAuditLogs: Schema.number().default(120).description('内存中保留的最近工具调用审计条数'),
})

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function collectLiveTools(ctx) {
  const toolsSvc = ctx?.tools
  if (!toolsSvc) {
    return { entries: [], warning: 'ctx.tools 服务不可用' }
  }
  try {
    let raw = null
    if (typeof toolsSvc.getAll === 'function') {
      raw = toolsSvc.getAll()
    } else if (typeof toolsSvc.list === 'function') {
      raw = toolsSvc.list()
    } else {
      return { entries: [], warning: '当前 DSH 版本的 ctx.tools 未暴露 getAll/list 枚举接口' }
    }

    let list = []
    if (Array.isArray(raw)) {
      list = raw
    } else if (raw instanceof Map) {
      list = [...raw.values()]
    } else if (raw && typeof raw[Symbol.iterator] === 'function') {
      list = [...raw]
    } else if (raw && typeof raw === 'object') {
      list = Object.values(raw)
    }

    const normalized = []
    for (const item of list) {
      if (!item || typeof item !== 'object') continue
      const def = item.definition && typeof item.definition === 'object' ? item.definition : item
      const toolName = String(def.name || item.name || '').trim()
      if (!toolName) continue
      const schemaStats = safeSerializeToolSchema(def)
      normalized.push({
        name: toolName,
        description: String(def.description || '').trim(),
        bytes: schemaStats.bytes,
        tokens: schemaStats.tokens,
        paramCount: schemaStats.paramCount,
      })
    }
    normalized.sort((a, b) => a.name.localeCompare(b.name))
    return { entries: normalized, warning: '' }
  } catch (err) {
    return {
      entries: [],
      warning: err instanceof Error ? err.message : String(err),
    }
  }
}

function buildSnapshotPayload(ctx, config, state, externalModeInfo, patchInfo, auditLogs, guardAttached) {
  const { entries, warning } = collectLiveTools(ctx)
  const externalMode = externalModeInfo?.activeMode || null
  const effective = resolveEffectivePack(state, externalMode)

  const groupMap = new Map()
  let totalBytes = 0
  let totalTokens = 0
  let enabledBytes = 0
  let enabledTokens = 0
  let mcpToolCount = 0
  let mcpTokens = 0
  let enabledCount = 0
  let blockedCount = 0

  const tools = entries.map((item) => {
    const meta = classifyTool(item.name)
    const decision = evaluateToolPolicy(item.name, state, externalMode)
    totalBytes += item.bytes
    totalTokens += item.tokens
    if (meta.isMcp) {
      mcpToolCount += 1
      mcpTokens += item.tokens
    }
    if (decision.allowed) {
      enabledCount += 1
      enabledBytes += item.bytes
      enabledTokens += item.tokens
    } else {
      blockedCount += 1
    }

    if (!groupMap.has(meta.groupId)) {
      groupMap.set(meta.groupId, {
        id: meta.groupId,
        label: meta.groupLabel,
        kind: meta.kind,
        isMcp: meta.isMcp,
        serverName: meta.serverName,
        totalTools: 0,
        enabledTools: 0,
        blockedTools: 0,
        totalBytes: 0,
        totalTokens: 0,
        manualDisabled: state.disabledGroups.includes(meta.groupId),
        tools: [],
      })
    }

    const g = groupMap.get(meta.groupId)
    g.totalTools += 1
    if (decision.allowed) g.enabledTools += 1
    else g.blockedTools += 1
    g.totalBytes += item.bytes
    g.totalTokens += item.tokens

    const enriched = {
      name: item.name,
      rawName: meta.rawName,
      groupId: meta.groupId,
      groupLabel: meta.groupLabel,
      isMcp: meta.isMcp,
      serverName: meta.serverName,
      description: item.description,
      bytes: item.bytes,
      tokens: item.tokens,
      paramCount: item.paramCount,
      allowed: decision.allowed,
      blockedBy: decision.by || '',
      blockedReason: decision.reason || '',
      protected: Boolean(decision.protected),
      manualDisabled: state.disabledTools.includes(item.name),
    }
    g.tools.push(enriched)
    return enriched
  })

  const groups = [...groupMap.values()].sort((a, b) => {
    if (a.isMcp !== b.isMcp) return a.isMcp ? -1 : 1
    return b.totalTokens - a.totalTokens
  })

  return {
    state,
    effectivePack: {
      id: effective.pack.id,
      name: effective.pack.name,
      source: effective.source,
    },
    modeSwitcher: externalModeInfo,
    guardAttached,
    registryWarning: warning,
    paths: {
      statePath: resolveStatePath(config),
      patchPath: resolveProfilePatchPath(config),
    },
    stats: {
      totalTools: tools.length,
      mcpTools: mcpToolCount,
      localTools: tools.length - mcpToolCount,
      enabledTools: enabledCount,
      blockedTools: blockedCount,
      totalBytes,
      totalTokens,
      enabledBytes,
      enabledTokens,
      mcpTokens,
      groupCount: groups.length,
      mcpServerCount: groups.filter((g) => g.isMcp).length,
    },
    groups,
    patch: {
      ...patchInfo,
      managedPreview: renderManagedPatchBlock(state.managedServers),
    },
    auditLogs: auditLogs.slice(0, 60),
    auditTotal: auditLogs.length,
    updatedAt: new Date().toISOString(),
  }
}

export function apply(ctx, config = {}) {
  const maxAuditLogs = Math.max(20, Math.min(500, Number(config?.maxAuditLogs) || 120))
  const auditLogs = []
  let logSeq = 0
  let cachedState = loadHubStateSync(config)
  let cachedModeInfo = { available: false, activeMode: null }

  const pushAuditLog = (entry) => {
    auditLogs.unshift({
      id: `log_${Date.now()}_${++logSeq}`,
      at: new Date().toISOString(),
      ...entry,
    })
    if (auditLogs.length > maxAuditLogs) {
      auditLogs.length = maxAuditLogs
    }
  }

  const refreshExternalMode = async () => {
    cachedModeInfo = await readModeSwitcherActiveMode(config)
    return cachedModeInfo
  }

  // 启动时异步同步一次状态与模式联动
  void loadHubState(config).then((s) => {
    cachedState = s
  })
  void refreshExternalMode()

  // 每 5 秒轻量刷新一次 mode-switcher 模式（仅在开启模式联动时读盘）
  const modePollTimer = setInterval(() => {
    if (cachedState?.modeLink?.enabled) {
      void refreshExternalMode()
    }
  }, 5000)
  modePollTimer.unref?.()
  ctx.effect(() => () => clearInterval(modePollTimer))

  // 1. 注册同步 Tool Guard（实时按策略拦截被禁用的 MCP/本地工具）
  let guardAttached = false
  if (typeof ctx.tools?.guard === 'function') {
    try {
      const disposeGuard = ctx.tools.guard((exec) => {
        try {
          const toolName = String(exec?.name || exec?.toolName || exec?.tool?.name || '').trim()
          if (!toolName) return undefined
          const extMode = cachedState?.modeLink?.enabled ? cachedModeInfo.activeMode : null
          const decision = evaluateToolPolicy(toolName, cachedState, extMode)
          if (!decision.allowed) {
            const meta = classifyTool(toolName)
            pushAuditLog({
              toolName,
              groupId: meta.groupId,
              groupLabel: meta.groupLabel,
              isMcp: meta.isMcp,
              status: 'blocked',
              durationMs: 0,
              argsPreview: formatArgsPreview(exec?.arguments ?? exec?.args),
              detail: decision.reason,
            })
            return decision.reason
          }
          return undefined
        } catch {
          return undefined
        }
      })
      guardAttached = true
      if (typeof disposeGuard === 'function') {
        ctx.effect(() => disposeGuard)
      }
    } catch {
      guardAttached = false
    }
  }

  // 2. 监听 tools/result 记录放行调用耗时与错误状态（防崩容错）
  if (typeof ctx.on === 'function') {
    try {
      const disposeResult = ctx.on('tools/result', (event) => {
        try {
          const toolName = String(
            event?.name || event?.toolName || event?.call?.name || event?.tool?.name || '',
          ).trim()
          if (!toolName) return
          const meta = classifyTool(toolName)
          const isError = Boolean(event?.isError || event?.result?.isError || event?.error)
          const rawDetail = event?.error?.message || event?.error || ''
          pushAuditLog({
            toolName,
            groupId: meta.groupId,
            groupLabel: meta.groupLabel,
            isMcp: meta.isMcp,
            status: isError ? 'error' : 'ok',
            durationMs: Number.isFinite(Number(event?.durationMs)) ? Number(event.durationMs) : null,
            argsPreview: formatArgsPreview(event?.arguments ?? event?.args ?? event?.call?.arguments),
            detail: rawDetail ? String(rawDetail).slice(0, 260) : '',
          })
        } catch {
          // never break host pipeline
        }
      })
      if (typeof disposeResult === 'function') {
        ctx.effect(() => disposeResult)
      }
    } catch {
      // event not present on this runtime version
    }
  }

  // 3. 注册轻量 3 个 Agent 工具（避免增加上下文负担）
  ctx.tools.register(
    defineTool({
      name: 'mcp_hub_inspect',
      description:
        '查看当前 DSH 已挂载的 MCP 服务与本地工具分组、各分组 Schema 体积与估算 Token 占用，以及当前激活的工具集预设。',
      parameters: {
        onlyMcp: {
          type: 'boolean',
          description: '可选，为 true 时仅展示 MCP 分组，默认 false。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const [state, modeInfo, patchInfo] = await Promise.all([
          loadHubState(config),
          refreshExternalMode(),
          inspectExternalPatchServers(config),
        ])
        cachedState = state
        const snap = buildSnapshotPayload(ctx, config, state, modeInfo, patchInfo, auditLogs, guardAttached)
        const groups = args.onlyMcp ? snap.groups.filter((g) => g.isMcp) : snap.groups
        const lines = [
          `### MCP Hub 状态（当前预设：${snap.effectivePack.name}）`,
          '',
          `- **运行拦截引擎**：${state.enabled ? (guardAttached ? '已启用' : '配置已启用（当前运行时未暴露 guard）') : '已暂停'}`,
          `- **工具统计**：共 ${snap.stats.totalTools} 个（MCP ${snap.stats.mcpTools} / 本地 ${snap.stats.localTools}），放行 ${snap.stats.enabledTools} / 禁用 ${snap.stats.blockedTools}`,
          `- **Schema 估算占用**：总计约 **${snap.stats.totalTokens} tokens**（${(snap.stats.totalBytes / 1024).toFixed(1)} KiB），其中 MCP 占约 **${snap.stats.mcpTokens} tokens**`,
        ]
        if (snap.registryWarning) {
          lines.push(`- **注**：${snap.registryWarning}`)
        }
        lines.push(
          '',
          '| 分组 | 类型 | 工具数（放行/总计） | Schema 估算 | 状态 |',
          '| --- | --- | --- | --- | --- |',
          ...groups.map(
            (g) =>
              `| ${escapeCell(g.label)} (\`${g.id}\`) | ${g.isMcp ? 'MCP' : '本地'} | ${g.enabledTools}/${g.totalTools} | ~${g.totalTokens} tok (${(g.totalBytes / 1024).toFixed(1)} KiB) | ${g.manualDisabled ? '已手动禁用' : g.blockedTools > 0 ? '部分受限' : '正常'} |`,
          ),
        )
        return lines.join('\n')
      },
    }),
  )

  ctx.tools.register(
    defineTool({
      name: 'mcp_hub_switch_pack',
      description: '切换 MCP Hub 的当前工具集预设，或即时启用/禁用指定工具分组或单个工具（无需重启）。',
      parameters: {
        packId: {
          type: 'string',
          description: '可选，要切换的工具集预设 ID（如 "all"、"local-only"、"mcp-readonly" 或自定义预设 ID）。',
        },
        groupId: {
          type: 'string',
          description: '可选，要启用或禁用的分组 ID（如 "mcp:github"）。',
        },
        toolName: {
          type: 'string',
          description: '可选，要启用或禁用的单个工具名。',
        },
        enabled: {
          type: 'boolean',
          description: '配合 groupId / toolName 使用：true 为启用，false 为禁用。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const state = await loadHubState(config)
        const next = {
          ...state,
          disabledGroups: [...state.disabledGroups],
          disabledTools: [...state.disabledTools],
        }
        const notes = []

        if (args.packId) {
          const found = state.packs.find((p) => p.id === args.packId)
          if (!found) {
            throw new Error(`未找到预设 "${args.packId}"，可用预设：${state.packs.map((p) => p.id).join(', ')}`)
          }
          next.activePackId = found.id
          notes.push(`当前工具集已切换为 **${found.name}** (\`${found.id}\`)`)
        }

        if (args.groupId && typeof args.enabled === 'boolean') {
          const gid = String(args.groupId).trim()
          next.disabledGroups = next.disabledGroups.filter((x) => x !== gid)
          if (!args.enabled) next.disabledGroups.push(gid)
          notes.push(`分组 \`${gid}\` 已${args.enabled ? '启用' : '禁用'}`)
        }

        if (args.toolName && typeof args.enabled === 'boolean') {
          const tname = String(args.toolName).trim()
          next.disabledTools = next.disabledTools.filter((x) => x !== tname)
          if (!args.enabled) next.disabledTools.push(tname)
          notes.push(`工具 \`${tname}\` 已${args.enabled ? '启用' : '禁用'}`)
        }

        if (notes.length === 0) {
          throw new Error('请至少指定 packId，或同时指定 groupId/toolName 与 enabled')
        }

        cachedState = await saveHubState(config, next)
        return `${notes.join('；')}。规则已立即生效，也可在「设置 → MCP Hub」中继续调整。`
      },
    }),
  )

  ctx.tools.register(
    defineTool({
      name: 'mcp_hub_recent_calls',
      description: '查看 MCP Hub 记录的最近工具调用审计日志（已自动脱敏敏感字段），用于排查被拦截或失败的 MCP 调用。',
      parameters: {
        limit: {
          type: 'integer',
          description: '返回条数，默认 15，最多 50。',
        },
        status: {
          type: 'string',
          description: '可选状态过滤："all"（默认）、"blocked"、"error" 或 "ok"。',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args) {
        const limit = Math.max(1, Math.min(50, Number(args.limit) || 15))
        const statusFilter = args.status && args.status !== 'all' ? String(args.status) : null
        const items = auditLogs
          .filter((item) => (!statusFilter ? true : item.status === statusFilter))
          .slice(0, limit)
        if (items.length === 0) return '暂无符合条件的工具调用记录。'
        const lines = [
          `### 最近工具调用审计（共 ${items.length} 条）`,
          '',
          '| 时间 | 工具 | 状态 | 耗时 | 参数摘要 / 说明 |',
          '| --- | --- | --- | --- | --- |',
          ...items.map(
            (l) =>
              `| ${l.at.slice(11, 19)} | \`${escapeCell(l.toolName)}\` | ${l.status} | ${l.durationMs != null ? `${l.durationMs}ms` : '-'} | ${escapeCell(l.detail || l.argsPreview)} |`,
          ),
        ]
        return lines.join('\n')
      },
    }),
  )

  // 4. 注册设置页后端 HTTP API
  ctx.inject(['webServer'], (webCtx) => {
    const dispose = webCtx.webServer.register({
      kind: 'prefix',
      path: '/api/dsh-mcp-hub',
      // DSH 0.3 requires an explicit authentication policy on named WebRoutes.
      auth: 'required',
      handler: async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://127.0.0.1')
          const pathname = url.pathname

          if (req.method === 'GET' && pathname === '/api/dsh-mcp-hub/state') {
            const [state, modeInfo, patchInfo] = await Promise.all([
              loadHubState(config),
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            cachedState = state
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, state, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'GET' && pathname === '/api/dsh-mcp-hub/logs') {
            sendJson(res, 200, { ok: true, data: { logs: auditLogs } })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/logs/clear') {
            auditLogs.length = 0
            sendJson(res, 200, { ok: true, data: { cleared: true } })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/policy') {
            const body = await readJsonBody(req)
            const state = await loadHubState(config)
            const next = {
              ...state,
              disabledGroups: [...state.disabledGroups],
              disabledTools: [...state.disabledTools],
              modeLink: { ...state.modeLink },
            }

            if (typeof body.enabled === 'boolean') next.enabled = body.enabled
            if (typeof body.protectSelfTools === 'boolean') next.protectSelfTools = body.protectSelfTools
            if (typeof body.activePackId === 'string') next.activePackId = body.activePackId
            if (Array.isArray(body.disabledGroups)) next.disabledGroups = body.disabledGroups
            if (Array.isArray(body.disabledTools)) next.disabledTools = body.disabledTools
            if (body.modeLink && typeof body.modeLink === 'object') {
              next.modeLink = { ...next.modeLink, ...body.modeLink }
            }

            if (body.toggleGroup && typeof body.toggleGroup.groupId === 'string') {
              const gid = body.toggleGroup.groupId.trim()
              const allow = Boolean(body.toggleGroup.enabled)
              next.disabledGroups = next.disabledGroups.filter((x) => x !== gid)
              if (!allow) next.disabledGroups.push(gid)
            }

            if (body.toggleTool && typeof body.toggleTool.toolName === 'string') {
              const tname = body.toggleTool.toolName.trim()
              const allow = Boolean(body.toggleTool.enabled)
              next.disabledTools = next.disabledTools.filter((x) => x !== tname)
              if (!allow) next.disabledTools.push(tname)
            }

            cachedState = await saveHubState(config, next)
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, cachedState, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/packs/save') {
            const body = await readJsonBody(req)
            const state = await loadHubState(config)
            const rawName = String(body.name || '').trim()
            if (!rawName) {
              sendJson(res, 400, { ok: false, error: '预设名称不能为空' })
              return
            }
            const rawId = String(body.id || '')
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9_-]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
            const id = rawId || `pack-${Date.now().toString(36)}`
            const existing = state.packs.find((p) => p.id === id)
            const pack = {
              id,
              name: rawName,
              description: String(body.description || '').trim(),
              builtin: Boolean(existing?.builtin),
              mode: body.mode === 'allowlist' ? 'allowlist' : 'denylist',
              groups: Array.isArray(body.groups) ? body.groups : [],
              tools: Array.isArray(body.tools) ? body.tools : [],
              denyNamePatterns: Array.isArray(body.denyNamePatterns) ? body.denyNamePatterns : [],
            }
            const nextPacks = existing
              ? state.packs.map((p) => (p.id === id ? pack : p))
              : [...state.packs, pack]

            cachedState = await saveHubState(config, { ...state, packs: nextPacks })
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, cachedState, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/packs/delete') {
            const body = await readJsonBody(req)
            const id = String(body.id || '').trim()
            const state = await loadHubState(config)
            const target = state.packs.find((p) => p.id === id)
            if (!target) {
              sendJson(res, 404, { ok: false, error: '未找到指定预设' })
              return
            }
            if (target.builtin) {
              sendJson(res, 400, { ok: false, error: '内置预设不可删除' })
              return
            }
            const nextPacks = state.packs.filter((p) => p.id !== id)
            const nextActive = state.activePackId === id ? 'all' : state.activePackId
            cachedState = await saveHubState(config, {
              ...state,
              activePackId: nextActive,
              packs: nextPacks,
            })
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, cachedState, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/servers/save') {
            const body = await readJsonBody(req)
            const normalized = normalizeServerConfig(body)
            const state = await loadHubState(config)
            const idx = state.managedServers.findIndex(
              (s) => s.serverName === normalized.serverName || (body.originalServerName && s.serverName === body.originalServerName),
            )
            const nextServers = [...state.managedServers]
            if (idx >= 0) nextServers[idx] = normalized
            else nextServers.push(normalized)

            cachedState = await saveHubState(config, { ...state, managedServers: nextServers })
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, cachedState, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/servers/delete') {
            const body = await readJsonBody(req)
            const serverName = String(body.serverName || '').trim()
            const state = await loadHubState(config)
            const nextServers = state.managedServers.filter((s) => s.serverName !== serverName)
            cachedState = await saveHubState(config, { ...state, managedServers: nextServers })
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: buildSnapshotPayload(ctx, config, cachedState, modeInfo, patchInfo, auditLogs, guardAttached),
            })
            return
          }

          if (req.method === 'POST' && pathname === '/api/dsh-mcp-hub/servers/sync') {
            const state = await loadHubState(config)
            const syncResult = await syncManagedServersToPatch(config, state.managedServers)
            const [modeInfo, patchInfo] = await Promise.all([
              refreshExternalMode(),
              inspectExternalPatchServers(config),
            ])
            sendJson(res, 200, {
              ok: true,
              data: {
                syncResult,
                snapshot: buildSnapshotPayload(ctx, config, state, modeInfo, patchInfo, auditLogs, guardAttached),
              },
            })
            return
          }

          sendJson(res, 404, { ok: false, error: 'Not Found' })
        } catch (err) {
          sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          })
        }
      },
    })

    if (typeof dispose === 'function') {
      webCtx.effect(() => dispose)
    }
  })
}
