window.__ModuleLoader__.load({
  id: 'dsh-mcp-hub',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useMemo } = React

    const SECTION_ID = 'mcp-hub'
    const STYLE_ID = 'dsh-mcp-hub-styles'
    const API_BASE = '/api/dsh-mcp-hub'

    const CSS_TEXT = `
.mh-root {
  --mh-surface: var(--dsw-alias-bg-layer, var(--dsw-alias-bg-elevated, rgba(127, 127, 127, 0.06)));
  --mh-surface-2: var(--dsw-alias-bg-subtle, rgba(127, 127, 127, 0.11));
  --mh-border: var(--dsw-alias-border-subtle, var(--dsw-alias-border-default, rgba(127, 127, 127, 0.2)));
  --mh-text: var(--dsw-alias-text-primary, inherit);
  --mh-text-2: var(--dsw-alias-text-secondary, rgba(127, 127, 127, 0.85));
  --mh-muted: var(--dsw-alias-text-tertiary, rgba(127, 127, 127, 0.62));
  --mh-accent: var(--dsw-alias-brand-primary, #3b82f6);
  --mh-accent-soft: rgba(59, 130, 246, 0.14);
  --mh-ok: #10b981;
  --mh-ok-soft: rgba(16, 185, 129, 0.14);
  --mh-warn: #f59e0b;
  --mh-warn-soft: rgba(245, 158, 11, 0.14);
  --mh-err: #ef4444;
  --mh-err-soft: rgba(239, 68, 68, 0.14);
  --mh-purple: #8b5cf6;
  --mh-purple-soft: rgba(139, 92, 246, 0.14);
  --mh-radius: var(--dsw-radius-md, 12px);

  width: 100%;
  box-sizing: border-box;
  padding: 2px 2px 24px;
  color: var(--mh-text);
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mh-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.mh-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.mh-title {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
}

.mh-sub {
  margin-top: 3px;
  font-size: 12px;
  color: var(--mh-text-2);
}

.mh-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.mh-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--mh-border);
  background: var(--mh-surface);
  color: var(--mh-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.14s ease;
  white-space: nowrap;
}

.mh-btn:hover:not(:disabled) {
  border-color: var(--mh-accent);
  background: var(--mh-accent-soft);
}

.mh-btn.primary {
  background: var(--mh-accent);
  border-color: var(--mh-accent);
  color: #ffffff;
}

.mh-btn.danger:hover:not(:disabled) {
  border-color: var(--mh-err);
  background: var(--mh-err-soft);
  color: var(--mh-err);
}

.mh-btn.sm {
  padding: 4px 8px;
  font-size: 11.5px;
  border-radius: 7px;
}

.mh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.mh-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 550;
  white-space: nowrap;
}

.mh-badge.neutral { background: var(--mh-surface-2); color: var(--mh-text-2); }
.mh-badge.accent { background: var(--mh-accent-soft); color: var(--mh-accent); }
.mh-badge.ok { background: var(--mh-ok-soft); color: var(--mh-ok); }
.mh-badge.warn { background: var(--mh-warn-soft); color: var(--mh-warn); }
.mh-badge.err { background: var(--mh-err-soft); color: var(--mh-err); }
.mh-badge.purple { background: var(--mh-purple-soft); color: var(--mh-purple); }

.mh-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  background: var(--mh-surface-2);
  padding: 1px 5px;
  border-radius: 5px;
  word-break: break-all;
}

.mh-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 680px) {
  .mh-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.mh-kpi {
  border: 1px solid var(--mh-border);
  border-radius: var(--mh-radius);
  background: var(--mh-surface);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.mh-kpi-label {
  font-size: 11.5px;
  color: var(--mh-text-2);
}

.mh-kpi-val {
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
}

.mh-kpi-sub {
  font-size: 11px;
  color: var(--mh-muted);
}

.mh-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--mh-border);
  padding-bottom: 8px;
}

.mh-tab-group {
  display: inline-flex;
  flex-wrap: wrap;
  padding: 3px;
  border-radius: 9px;
  border: 1px solid var(--mh-border);
  background: var(--mh-surface);
  gap: 2px;
}

.mh-tab {
  border: none;
  background: transparent;
  color: var(--mh-text-2);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.mh-tab:hover {
  color: var(--mh-text);
  background: var(--mh-surface-2);
}

.mh-tab.active {
  background: var(--mh-accent);
  color: #ffffff;
}

.mh-card {
  border: 1px solid var(--mh-border);
  border-radius: var(--mh-radius);
  background: var(--mh-surface);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mh-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mh-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.mh-input, .mh-select, .mh-textarea {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--mh-border);
  background: var(--mh-surface);
  color: var(--mh-text);
  font-size: 12px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
}

.mh-input:focus, .mh-select:focus, .mh-textarea:focus {
  border-color: var(--mh-accent);
}

.mh-search {
  flex: 1;
  min-width: 170px;
}

.mh-textarea {
  width: 100%;
  min-height: 70px;
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.5;
}

.mh-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 34px;
  height: 19px;
  border-radius: 999px;
  border: 1px solid var(--mh-border);
  background: var(--mh-surface-2);
  cursor: pointer;
  padding: 0;
  transition: all 0.16s ease;
  flex-shrink: 0;
}

.mh-switch.on {
  background: var(--mh-accent);
  border-color: var(--mh-accent);
}

.mh-switch:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.mh-switch-knob {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #ffffff;
  transform: translateX(2px);
  transition: transform 0.16s ease;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
}

.mh-switch.on .mh-switch-knob {
  transform: translateX(17px);
}

.mh-group-card {
  border: 1px solid var(--mh-border);
  border-radius: var(--mh-radius);
  background: var(--mh-surface);
  overflow: hidden;
}

.mh-group-head {
  padding: 10px 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
}

.mh-group-head:hover {
  background: var(--mh-surface-2);
}

.mh-tool-list {
  border-top: 1px solid var(--mh-border);
  display: flex;
  flex-direction: column;
}

.mh-tool-row {
  padding: 9px 12px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  border-top: 1px solid var(--mh-border);
}

.mh-tool-row:first-child {
  border-top: none;
}

.mh-tool-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.mh-tool-desc {
  font-size: 11.5px;
  color: var(--mh-text-2);
  line-height: 1.45;
}

.mh-bar {
  display: flex;
  height: 7px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--mh-surface-2);
  gap: 1px;
}

.mh-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 640px) {
  .mh-grid-2 { grid-template-columns: 1fr; }
}

.mh-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mh-field label {
  font-size: 11.5px;
  color: var(--mh-text-2);
  font-weight: 500;
}

.mh-check-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mh-check-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 8px;
  border: 1px solid var(--mh-border);
  background: var(--mh-surface);
  font-size: 11.5px;
  cursor: pointer;
}

.mh-pre {
  margin: 0;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--mh-border);
  background: rgba(15, 20, 28, 0.85);
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 240px;
  overflow-y: auto;
}

.mh-banner {
  border-radius: 9px;
  padding: 8px 12px;
  font-size: 12px;
  border: 1px solid transparent;
}

.mh-banner.err { background: var(--mh-err-soft); border-color: rgba(239, 68, 68, 0.35); color: var(--mh-err); }
.mh-banner.warn { background: var(--mh-warn-soft); border-color: rgba(245, 158, 11, 0.35); color: var(--mh-warn); }
.mh-banner.ok { background: var(--mh-ok-soft); border-color: rgba(16, 185, 129, 0.35); color: var(--mh-ok); }

.mh-empty {
  border: 1px dashed var(--mh-border);
  border-radius: var(--mh-radius);
  padding: 24px 16px;
  text-align: center;
  font-size: 12.5px;
  color: var(--mh-text-2);
}
`

    const BAR_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#64748b']

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      let el = document.getElementById(STYLE_ID)
      if (!el) {
        el = document.createElement('style')
        el.id = STYLE_ID
        el.textContent = CSS_TEXT
        document.head.appendChild(el)
      }
      return () => {
        const node = document.getElementById(STYLE_ID)
        if (node) node.remove()
      }
    }

    function McpHubIcon(props) {
      const size = (props && props.size) || 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('circle', { cx: '12', cy: '12', r: '3' }),
        h('path', { d: 'M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83' }),
      )
    }

    function Switch(props) {
      const { checked, disabled, onChange, title } = props
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': Boolean(checked),
          className: `mh-switch${checked ? ' on' : ''}`,
          disabled: Boolean(disabled),
          title: title || undefined,
          onClick: (e) => {
            e.stopPropagation()
            if (!disabled && onChange) onChange(!checked)
          },
        },
        h('span', { className: 'mh-switch-knob' }),
      )
    }

    async function apiJson(url, options) {
      const res = await fetch(url, options)
      const json = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `请求失败（HTTP ${res.status}）`)
      }
      return json.data
    }

    function parseKvLines(text) {
      const obj = {}
      for (const line of String(text || '').split('\n')) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const idx = trimmed.indexOf('=')
        if (idx <= 0) continue
        const k = trimmed.slice(0, idx).trim()
        const v = trimmed.slice(idx + 1).trim()
        if (k) obj[k] = v
      }
      return obj
    }

    function formatKvLines(obj) {
      if (!obj || typeof obj !== 'object') return ''
      return Object.entries(obj)
        .map(([k, v]) => `${k}=${v}`)
        .join('\n')
    }

    function formatKiB(bytes) {
      if (!Number.isFinite(bytes)) return '0 KiB'
      return `${(bytes / 1024).toFixed(1)} KiB`
    }

    function McpHubSettingsSection() {
      const [snapshot, setSnapshot] = useState(null)
      const [loading, setLoading] = useState(true)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [activeTab, setActiveTab] = useState('tools')

      // Tools tab state
      const [search, setSearch] = useState('')
      const [toolFilter, setToolFilter] = useState('all')
      const [expandedGroups, setExpandedGroups] = useState({})

      // Pack editor state
      const [editingPack, setEditingPack] = useState(null)

      // Server editor state
      const [editingServer, setEditingServer] = useState(null)
      const [showYamlPreview, setShowYamlPreview] = useState(false)

      // Logs tab state
      const [logFilter, setLogFilter] = useState('all')

      const showNotice = useCallback((msg) => {
        setNotice(msg)
        setTimeout(() => {
          setNotice((prev) => (prev === msg ? '' : prev))
        }, 4200)
      }, [])

      const loadState = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          const data = await apiJson(`${API_BASE}/state`)
          setSnapshot(data)
        } catch (err) {
          setError(err.message || String(err))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        loadState()
      }, [loadState])

      const postPolicy = useCallback(
        async (payload, successMsg) => {
          setSaving(true)
          setError('')
          try {
            const data = await apiJson(`${API_BASE}/policy`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            })
            setSnapshot(data)
            if (successMsg) showNotice(successMsg)
          } catch (err) {
            setError(err.message || String(err))
          } finally {
            setSaving(false)
          }
        },
        [showNotice],
      )

      const handleSavePack = useCallback(async () => {
        if (!editingPack) return
        setSaving(true)
        setError('')
        try {
          const data = await apiJson(`${API_BASE}/packs/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: editingPack.id || undefined,
              name: editingPack.name,
              description: editingPack.description,
              mode: editingPack.mode,
              groups: editingPack.groups,
              tools: String(editingPack.toolsText || '')
                .split(/[\n,]/)
                .map((s) => s.trim())
                .filter(Boolean),
              denyNamePatterns: String(editingPack.patternsText || '')
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            }),
          })
          setSnapshot(data)
          setEditingPack(null)
          showNotice('已保存工具集预设')
        } catch (err) {
          setError(err.message || String(err))
        } finally {
          setSaving(false)
        }
      }, [editingPack, showNotice])

      const handleDeletePack = useCallback(
        async (id) => {
          setSaving(true)
          setError('')
          try {
            const data = await apiJson(`${API_BASE}/packs/delete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id }),
            })
            setSnapshot(data)
            showNotice(`已删除预设：${id}`)
          } catch (err) {
            setError(err.message || String(err))
          } finally {
            setSaving(false)
          }
        },
        [showNotice],
      )

      const handleSaveServer = useCallback(async () => {
        if (!editingServer) return
        setSaving(true)
        setError('')
        try {
          const payload = {
            originalServerName: editingServer.originalServerName || undefined,
            serverName: editingServer.serverName,
            transport: editingServer.transport,
            enabled: editingServer.enabled !== false,
            toolLoading: editingServer.toolLoading || 'on-demand',
            catalogDescriptionMaxLength: Number(editingServer.catalogDescriptionMaxLength) || 160,
            description: editingServer.description || '',
            timeoutMs: editingServer.timeoutMs ? Number(editingServer.timeoutMs) : undefined,
          }
          if (payload.transport === 'stdio') {
            payload.command = editingServer.command
            payload.args = String(editingServer.argsText || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
            payload.cwd = editingServer.cwd || ''
            payload.env = parseKvLines(editingServer.envText)
          } else {
            payload.url = editingServer.url
            payload.headers = parseKvLines(editingServer.headersText)
          }
          const data = await apiJson(`${API_BASE}/servers/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
          setSnapshot(data)
          setEditingServer(null)
          showNotice(`已保存受管 MCP 服务：${payload.serverName}（记得点击「同步到 cordis.patch.yml」）`)
        } catch (err) {
          setError(err.message || String(err))
        } finally {
          setSaving(false)
        }
      }, [editingServer, showNotice])

      const handleDeleteServer = useCallback(
        async (serverName) => {
          setSaving(true)
          setError('')
          try {
            const data = await apiJson(`${API_BASE}/servers/delete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ serverName }),
            })
            setSnapshot(data)
            showNotice(`已移除受管服务：${serverName}`)
          } catch (err) {
            setError(err.message || String(err))
          } finally {
            setSaving(false)
          }
        },
        [showNotice],
      )

      const handleToggleManagedServer = useCallback(
        async (srv, patch) => {
          setSaving(true)
          setError('')
          try {
            const data = await apiJson(`${API_BASE}/servers/save`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...srv, ...patch, originalServerName: srv.serverName }),
            })
            setSnapshot(data)
            showNotice(`已更新服务「${srv.serverName}」，点击「同步到 cordis.patch.yml」生效`)
          } catch (err) {
            setError(err.message || String(err))
          } finally {
            setSaving(false)
          }
        },
        [showNotice],
      )

      const handleSyncPatch = useCallback(async () => {
        setSaving(true)
        setError('')
        try {
          const data = await apiJson(`${API_BASE}/servers/sync`, { method: 'POST' })
          if (data.snapshot) setSnapshot(data.snapshot)
          const r = data.syncResult
          showNotice(
            `已同步 ${r.activeManagedCount} 个受管 MCP 服务到 ${r.patchPath}${r.backedUp ? '（已自动备份原文件）' : ''}，重启 dsh web 后生效`,
          )
        } catch (err) {
          setError(err.message || String(err))
        } finally {
          setSaving(false)
        }
      }, [showNotice])

      const handleClearLogs = useCallback(async () => {
        try {
          await apiJson(`${API_BASE}/logs/clear`, { method: 'POST' })
          await loadState()
          showNotice('已清空调用审计日志')
        } catch (err) {
          setError(err.message || String(err))
        }
      }, [loadState, showNotice])

      const state = snapshot?.state
      const stats = snapshot?.stats
      const groups = snapshot?.groups || []

      const filteredGroups = useMemo(() => {
        const kw = search.trim().toLowerCase()
        return groups
          .map((g) => {
            if (toolFilter === 'mcp' && !g.isMcp) return null
            if (toolFilter === 'local' && g.isMcp) return null
            const matchedTools = g.tools.filter((t) => {
              if (toolFilter === 'disabled' && t.allowed) return false
              if (!kw) return true
              return `${t.name} ${t.description} ${g.label}`.toLowerCase().includes(kw)
            })
            if (matchedTools.length === 0) return null
            return { ...g, tools: matchedTools }
          })
          .filter(Boolean)
      }, [groups, search, toolFilter])

      const filteredLogs = useMemo(() => {
        const list = snapshot?.auditLogs || []
        if (logFilter === 'all') return list
        return list.filter((l) => l.status === logFilter)
      }, [snapshot, logFilter])

      const openNewPackEditor = () => {
        setEditingPack({
          id: '',
          name: '',
          description: '',
          mode: 'denylist',
          groups: [],
          toolsText: '',
          patternsText: '',
        })
      }

      const openEditPackEditor = (p) => {
        setEditingPack({
          id: p.id,
          name: p.name,
          description: p.description || '',
          mode: p.mode || 'denylist',
          groups: [...(p.groups || [])],
          toolsText: (p.tools || []).join('\n'),
          patternsText: (p.denyNamePatterns || []).join('\n'),
        })
      }

      const openNewServerEditor = () => {
        setEditingServer({
          originalServerName: '',
          serverName: '',
          transport: 'stdio',
          enabled: true,
          toolLoading: 'on-demand',
          catalogDescriptionMaxLength: 160,
          description: '',
          command: 'npx',
          argsText: '-y\n@modelcontextprotocol/server-fetch',
          cwd: '',
          envText: '',
          url: 'http://127.0.0.1:3000/mcp',
          headersText: '',
          timeoutMs: '',
        })
      }

      const openEditServerEditor = (srv) => {
        setEditingServer({
          originalServerName: srv.serverName,
          serverName: srv.serverName,
          transport: srv.transport,
          enabled: srv.enabled !== false,
          toolLoading: srv.toolLoading || 'on-demand',
          catalogDescriptionMaxLength: srv.catalogDescriptionMaxLength || 160,
          description: srv.description || '',
          command: srv.command || '',
          argsText: (srv.args || []).join('\n'),
          cwd: srv.cwd || '',
          envText: formatKvLines(srv.env),
          url: srv.url || '',
          headersText: formatKvLines(srv.headers),
          timeoutMs: srv.timeoutMs ? String(srv.timeoutMs) : '',
        })
      }

      const allSelectableGroups = useMemo(() => {
        const base = [
          { id: '__all_mcp__', label: '全部 MCP 工具 (mcp__*)' },
          { id: '__all_local__', label: '全部本地/插件工具' },
        ]
        for (const g of groups) {
          base.push({ id: g.id, label: `${g.label} (${g.totalTools})` })
        }
        return base
      }, [groups])

      return h(
        'div',
        { className: 'mh-root' },

        // Header
        h(
          'div',
          { className: 'mh-head' },
          h(
            'div',
            null,
            h(
              'div',
              { className: 'mh-title-row' },
              h('h2', { className: 'mh-title' }, 'MCP Hub'),
              snapshot?.effectivePack &&
                h('span', { className: 'mh-badge accent' }, `当前预设：${snapshot.effectivePack.name}`),
              state &&
                h(
                  'span',
                  { className: `mh-badge ${state.enabled && snapshot?.guardAttached ? 'ok' : 'warn'}` },
                  !state.enabled
                    ? '拦截已暂停'
                    : snapshot?.guardAttached
                      ? '实时拦截已就绪'
                      : '仅统计（无 guard）',
                ),
            ),
            h(
              'div',
              { className: 'mh-sub' },
              '按需管理 MCP 服务加载策略、上下文 Schema 体积、工具集预设与调用审计（不占用侧边栏）。',
            ),
          ),
          h(
            'div',
            { className: 'mh-actions' },
            h(
              'button',
              { type: 'button', className: 'mh-btn sm', disabled: loading, onClick: loadState },
              loading ? '刷新中…' : '刷新',
            ),
          ),
        ),

        error && h('div', { className: 'mh-banner err' }, error),
        notice && h('div', { className: 'mh-banner ok' }, notice),
        snapshot?.registryWarning &&
          h('div', { className: 'mh-banner warn' }, `工具注册表提示：${snapshot.registryWarning}`),

        // KPI
        stats &&
          h(
            'div',
            { className: 'mh-kpi-grid' },
            h(
              'div',
              { className: 'mh-kpi' },
              h('div', { className: 'mh-kpi-label' }, '已挂载工具'),
              h('div', { className: 'mh-kpi-val' }, String(stats.totalTools)),
              h('div', { className: 'mh-kpi-sub' }, `MCP ${stats.mcpTools} · 本地 ${stats.localTools}`),
            ),
            h(
              'div',
              { className: 'mh-kpi' },
              h('div', { className: 'mh-kpi-label' }, '放行 / 拦截'),
              h(
                'div',
                {
                  className: 'mh-kpi-val',
                  style: { color: stats.blockedTools > 0 ? 'var(--mh-warn)' : 'var(--mh-ok)' },
                },
                `${stats.enabledTools} / ${stats.blockedTools}`,
              ),
              h('div', { className: 'mh-kpi-sub' }, `${stats.mcpServerCount} 个活跃 MCP 命名空间`),
            ),
            h(
              'div',
              { className: 'mh-kpi' },
              h('div', { className: 'mh-kpi-label' }, 'Schema 估算占用'),
              h('div', { className: 'mh-kpi-val' }, `~${stats.totalTokens}`),
              h('div', { className: 'mh-kpi-sub' }, `tokens · ${formatKiB(stats.totalBytes)}`),
            ),
            h(
              'div',
              { className: 'mh-kpi' },
              h('div', { className: 'mh-kpi-label' }, 'MCP 上下文占比'),
              h(
                'div',
                {
                  className: 'mh-kpi-val',
                  style: { color: stats.mcpTokens > 3000 ? 'var(--mh-warn)' : 'var(--mh-accent)' },
                },
                stats.totalTokens > 0 ? `${Math.round((stats.mcpTokens / stats.totalTokens) * 100)}%` : '0%',
              ),
              h('div', { className: 'mh-kpi-sub' }, `MCP ~${stats.mcpTokens} tokens`),
            ),
          ),

        // Tabs
        h(
          'div',
          { className: 'mh-tabs' },
          h(
            'div',
            { className: 'mh-tab-group' },
            [
              { id: 'tools', label: '工具与瘦身', count: stats?.totalTools },
              { id: 'packs', label: '场景预设', count: state?.packs?.length },
              {
                id: 'servers',
                label: 'MCP 服务',
                count: (state?.managedServers?.length || 0) + (snapshot?.patch?.externalServers?.length || 0),
              },
              { id: 'logs', label: '调用审计', count: snapshot?.auditTotal },
            ].map((t) =>
              h(
                'button',
                {
                  key: t.id,
                  type: 'button',
                  className: `mh-tab${activeTab === t.id ? ' active' : ''}`,
                  onClick: () => setActiveTab(t.id),
                },
                t.label,
                t.count != null && h('span', { style: { opacity: 0.78, fontSize: '11px' } }, String(t.count)),
              ),
            ),
          ),
          state &&
            h(
              'div',
              { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px' } },
              h('span', { style: { color: 'var(--mh-text-2)' } }, '策略拦截'),
              h(Switch, {
                checked: state.enabled,
                disabled: saving,
                onChange: (val) => postPolicy({ enabled: val }, val ? '已开启实时工具拦截' : '已暂停实时工具拦截'),
              }),
            ),
        ),

        loading && !snapshot && h('div', { className: 'mh-empty' }, '正在读取工具注册表与 MCP 配置…'),

        // TAB 1: 工具与瘦身
        activeTab === 'tools' &&
          snapshot &&
          h(
            React.Fragment,
            null,
            // 分组 Schema 占比条
            groups.length > 0 &&
              stats.totalTokens > 0 &&
              h(
                'div',
                { className: 'mh-card' },
                h(
                  'div',
                  { className: 'mh-row' },
                  h('strong', { style: { fontSize: '12.5px' } }, '各分组 Schema 体积占比'),
                  h(
                    'span',
                    { style: { fontSize: '11px', color: 'var(--mh-muted)' } },
                    '提示：想彻底移出模型上下文，请在「MCP 服务」将对应服务设为 on-demand 按需加载',
                  ),
                ),
                h(
                  'div',
                  { className: 'mh-bar' },
                  groups.slice(0, 7).map((g, idx) =>
                    h('div', {
                      key: g.id,
                      title: `${g.label}: ~${g.totalTokens} tokens`,
                      style: {
                        width: `${Math.max(2, (g.totalTokens / stats.totalTokens) * 100)}%`,
                        background: BAR_COLORS[idx % BAR_COLORS.length],
                      },
                    }),
                  ),
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '11px', color: 'var(--mh-text-2)' } },
                  groups.slice(0, 6).map((g, idx) =>
                    h(
                      'span',
                      { key: g.id, style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
                      h('span', {
                        style: {
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: BAR_COLORS[idx % BAR_COLORS.length],
                        },
                      }),
                      `${g.label} (~${g.totalTokens})`,
                    ),
                  ),
                ),
              ),

            // 搜索与过滤
            h(
              'div',
              { className: 'mh-toolbar' },
              h('input', {
                className: 'mh-input mh-search',
                placeholder: '搜索工具名或描述…',
                value: search,
                onChange: (e) => setSearch(e.target.value),
              }),
              h(
                'div',
                { className: 'mh-tab-group' },
                [
                  { id: 'all', label: '全部' },
                  { id: 'mcp', label: '仅 MCP' },
                  { id: 'local', label: '本地与插件' },
                  { id: 'disabled', label: '已拦截' },
                ].map((f) =>
                  h(
                    'button',
                    {
                      key: f.id,
                      type: 'button',
                      className: `mh-tab${toolFilter === f.id ? ' active' : ''}`,
                      style: { padding: '4px 8px', fontSize: '11.5px' },
                      onClick: () => setToolFilter(f.id),
                    },
                    f.label,
                  ),
                ),
              ),
            ),

            filteredGroups.length === 0
              ? h('div', { className: 'mh-empty' }, '当前筛选条件下没有工具。')
              : filteredGroups.map((g) => {
                  const isOpen = Boolean(expandedGroups[g.id])
                  return h(
                    'div',
                    { key: g.id, className: 'mh-group-card' },
                    h(
                      'div',
                      {
                        className: 'mh-group-head',
                        onClick: () =>
                          setExpandedGroups((prev) => ({ ...prev, [g.id]: !prev[g.id] })),
                      },
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' } },
                        h('span', { style: { fontSize: '11px', color: 'var(--mh-muted)', width: '12px' } }, isOpen ? '▾' : '▸'),
                        h('strong', { style: { fontSize: '13px' } }, g.label),
                        h('span', { className: `mh-badge ${g.isMcp ? 'purple' : 'neutral'}` }, g.isMcp ? 'MCP' : '本地'),
                        h(
                          'span',
                          { className: `mh-badge ${g.blockedTools > 0 ? 'warn' : 'ok'}` },
                          `${g.enabledTools}/${g.totalTools} 放行`,
                        ),
                        h('span', { className: 'mh-badge neutral' }, `~${g.totalTokens} tok · ${formatKiB(g.totalBytes)}`),
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                        h('span', { className: 'mh-code' }, g.id),
                        h(Switch, {
                          checked: !g.manualDisabled,
                          disabled: saving || (g.id === 'plugin:dsh-mcp-hub' && state.protectSelfTools),
                          title: '切换该分组的手动禁用状态',
                          onChange: (allow) =>
                            postPolicy(
                              { toggleGroup: { groupId: g.id, enabled: allow } },
                              `${g.label} 已${allow ? '启用' : '禁用'}`,
                            ),
                        }),
                      ),
                    ),
                    isOpen &&
                      h(
                        'div',
                        { className: 'mh-tool-list' },
                        g.tools.map((t) =>
                          h(
                            'div',
                            { key: t.name, className: 'mh-tool-row' },
                            h(
                              'div',
                              { className: 'mh-tool-main' },
                              h(
                                'div',
                                { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                                h('span', { className: 'mh-code' }, t.name),
                                h('span', { className: 'mh-badge neutral' }, `${t.paramCount} 参数 · ~${t.tokens} tok`),
                                t.protected && h('span', { className: 'mh-badge accent' }, '受保护'),
                                !t.allowed && h('span', { className: 'mh-badge err' }, `已拦截 (${t.blockedBy})`),
                              ),
                              t.description && h('div', { className: 'mh-tool-desc' }, t.description),
                            ),
                            h(Switch, {
                              checked: !t.manualDisabled && t.allowed,
                              disabled: saving || t.protected,
                              title: t.protected ? '自身管理工具受保护' : '切换单工具手动禁用状态',
                              onChange: (allow) =>
                                postPolicy(
                                  { toggleTool: { toolName: t.name, enabled: allow } },
                                  `工具 ${t.name} 已${allow ? '放行' : '禁用'}`,
                                ),
                            }),
                          ),
                        ),
                      ),
                  )
                }),
          ),

        // TAB 2: 场景预设
        activeTab === 'packs' &&
          snapshot &&
          h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'mh-row' },
              h('strong', { style: { fontSize: '13px' } }, '工具集预设（实时生效，无需重启）'),
              h(
                'button',
                { type: 'button', className: 'mh-btn sm primary', onClick: openNewPackEditor },
                '+ 新建自定义预设',
              ),
            ),

            h(
              'div',
              { className: 'mh-grid-2' },
              (state.packs || []).map((p) => {
                const isActive = snapshot.effectivePack?.id === p.id
                return h(
                  'div',
                  {
                    key: p.id,
                    className: 'mh-card',
                    style: isActive ? { borderColor: 'var(--mh-accent)' } : undefined,
                  },
                  h(
                    'div',
                    { className: 'mh-row' },
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                      h('strong', { style: { fontSize: '13px' } }, p.name),
                      isActive && h('span', { className: 'mh-badge accent' }, '生效中'),
                      h('span', { className: 'mh-badge neutral' }, p.mode === 'allowlist' ? '白名单' : '黑名单'),
                      p.builtin && h('span', { className: 'mh-badge neutral' }, '内置'),
                    ),
                    h('span', { className: 'mh-code' }, p.id),
                  ),
                  p.description && h('div', { className: 'mh-tool-desc' }, p.description),
                  h(
                    'div',
                    { style: { fontSize: '11px', color: 'var(--mh-muted)' } },
                    `分组规则 ${p.groups.length} · 工具规则 ${p.tools.length} · 正则规则 ${p.denyNamePatterns.length}`,
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', gap: '6px', marginTop: 'auto', flexWrap: 'wrap' } },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: `mh-btn sm${isActive ? '' : ' primary'}`,
                        disabled: saving || isActive,
                        onClick: () => postPolicy({ activePackId: p.id }, `已切换到工具集「${p.name}」`),
                      },
                      isActive ? '当前已启用' : '启用此预设',
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'mh-btn sm', onClick: () => openEditPackEditor(p) },
                      '编辑',
                    ),
                    !p.builtin &&
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'mh-btn sm danger',
                          disabled: saving,
                          onClick: () => handleDeletePack(p.id),
                        },
                        '删除',
                      ),
                  ),
                )
              }),
            ),

            editingPack &&
              h(
                'div',
                { className: 'mh-card', style: { borderColor: 'var(--mh-accent)' } },
                h(
                  'div',
                  { className: 'mh-row' },
                  h('strong', { style: { fontSize: '13px' } }, editingPack.id ? `编辑预设：${editingPack.id}` : '新建自定义工具集'),
                  h('button', { type: 'button', className: 'mh-btn sm', onClick: () => setEditingPack(null) }, '取消'),
                ),
                h(
                  'div',
                  { className: 'mh-grid-2' },
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '预设名称'),
                    h('input', {
                      className: 'mh-input',
                      value: editingPack.name,
                      placeholder: '例如：工作极简模式',
                      onChange: (e) => setEditingPack({ ...editingPack, name: e.target.value }),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '匹配策略'),
                    h(
                      'select',
                      {
                        className: 'mh-select',
                        value: editingPack.mode,
                        onChange: (e) => setEditingPack({ ...editingPack, mode: e.target.value }),
                      },
                      h('option', { value: 'denylist' }, '黑名单（勾选的分组/工具将被拦截）'),
                      h('option', { value: 'allowlist' }, '白名单（仅放行勾选的分组/工具）'),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'mh-field' },
                  h('label', null, '说明'),
                  h('input', {
                    className: 'mh-input',
                    value: editingPack.description,
                    placeholder: '可选，描述适用场景',
                    onChange: (e) => setEditingPack({ ...editingPack, description: e.target.value }),
                  }),
                ),
                h(
                  'div',
                  { className: 'mh-field' },
                  h('label', null, editingPack.mode === 'allowlist' ? '允许的分组' : '屏蔽的分组'),
                  h(
                    'div',
                    { className: 'mh-check-grid' },
                    allSelectableGroups.map((opt) => {
                      const checked = editingPack.groups.includes(opt.id)
                      return h(
                        'label',
                        { key: opt.id, className: 'mh-check-chip' },
                        h('input', {
                          type: 'checkbox',
                          checked,
                          onChange: (e) => {
                            const next = e.target.checked
                              ? [...editingPack.groups, opt.id]
                              : editingPack.groups.filter((x) => x !== opt.id)
                            setEditingPack({ ...editingPack, groups: next })
                          },
                        }),
                        opt.label,
                      )
                    }),
                  ),
                ),
                h(
                  'div',
                  { className: 'mh-grid-2' },
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '附加精确工具名（每行一个）'),
                    h('textarea', {
                      className: 'mh-textarea',
                      value: editingPack.toolsText,
                      placeholder: 'mcp__github__delete_repo',
                      onChange: (e) => setEditingPack({ ...editingPack, toolsText: e.target.value }),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '附加拦截正则（每行一条，大小写不敏感）'),
                    h('textarea', {
                      className: 'mh-textarea',
                      value: editingPack.patternsText,
                      placeholder: '^mcp__.*__(delete|drop)_',
                      onChange: (e) => setEditingPack({ ...editingPack, patternsText: e.target.value }),
                    }),
                  ),
                ),
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } },
                  h(
                    'button',
                    { type: 'button', className: 'mh-btn sm primary', disabled: saving, onClick: handleSavePack },
                    saving ? '保存中…' : '保存预设',
                  ),
                ),
              ),

            // 模式视图联动 + 自我保护
            h(
              'div',
              { className: 'mh-card' },
              h(
                'div',
                { className: 'mh-row' },
                h(
                  'div',
                  null,
                  h('strong', { style: { fontSize: '13px' } }, '联动模式视图（dsh-mode-switcher）'),
                  h(
                    'div',
                    { className: 'mh-tool-desc' },
                    snapshot.modeSwitcher?.available
                      ? `已检测到模式视图（当前模式：${snapshot.modeSwitcher.activeMode}），开启后按工作/个人模式自动切换工具集。`
                      : '未检测到 dsh-mode-switcher 状态文件；安装并启用后可自动联动。',
                  ),
                ),
                h(Switch, {
                  checked: Boolean(state.modeLink?.enabled),
                  disabled: saving,
                  onChange: (val) =>
                    postPolicy({ modeLink: { enabled: val } }, val ? '已开启模式视图自动联动' : '已关闭模式视图联动'),
                }),
              ),
              state.modeLink?.enabled &&
                h(
                  'div',
                  { className: 'mh-grid-2' },
                  [
                    { key: 'workPackId', label: '工作模式 (work) 使用预设' },
                    { key: 'personalPackId', label: '个人模式 (personal) 使用预设' },
                    { key: 'allPackId', label: '全部模式 (all) 使用预设' },
                  ].map((item) =>
                    h(
                      'div',
                      { key: item.key, className: 'mh-field' },
                      h('label', null, item.label),
                      h(
                        'select',
                        {
                          className: 'mh-select',
                          value: state.modeLink[item.key] || 'all',
                          onChange: (e) =>
                            postPolicy({ modeLink: { [item.key]: e.target.value } }, '已更新模式联动映射'),
                        },
                        (state.packs || []).map((p) =>
                          h('option', { key: p.id, value: p.id }, `${p.name} (${p.id})`),
                        ),
                      ),
                    ),
                  ),
                ),
              h(
                'div',
                { className: 'mh-row', style: { borderTop: '1px solid var(--mh-border)', paddingTop: '10px' } },
                h(
                  'div',
                  null,
                  h('strong', { style: { fontSize: '12.5px' } }, '保护 MCP Hub 自身工具'),
                  h('div', { className: 'mh-tool-desc' }, '始终放行 mcp_hub_* 工具，防止误配置白名单后无法通过对话恢复。'),
                ),
                h(Switch, {
                  checked: state.protectSelfTools !== false,
                  disabled: saving,
                  onChange: (val) => postPolicy({ protectSelfTools: val }, '已更新自我保护选项'),
                }),
              ),
            ),
          ),

        // TAB 3: MCP 服务管理（原生 on-demand 上下文瘦身）
        activeTab === 'servers' &&
          snapshot &&
          h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'mh-card' },
              h(
                'div',
                { className: 'mh-row' },
                h(
                  'div',
                  null,
                  h('strong', { style: { fontSize: '13px' } }, '受管 MCP 服务（支持原生 toolLoading: on-demand）'),
                  h(
                    'div',
                    { className: 'mh-tool-desc' },
                    '目标补丁文件：',
                    h('span', { className: 'mh-code' }, snapshot.paths?.patchPath || ''),
                  ),
                ),
                h(
                  'div',
                  { className: 'mh-actions' },
                  h(
                    'button',
                    { type: 'button', className: 'mh-btn sm', onClick: () => setShowYamlPreview((v) => !v) },
                    showYamlPreview ? '隐藏 YAML' : '预览 YAML',
                  ),
                  h(
                    'button',
                    { type: 'button', className: 'mh-btn sm', onClick: openNewServerEditor },
                    '+ 新增 MCP 服务',
                  ),
                  h(
                    'button',
                    { type: 'button', className: 'mh-btn sm primary', disabled: saving, onClick: handleSyncPatch },
                    saving ? '同步中…' : '同步到 cordis.patch.yml',
                  ),
                ),
              ),
              showYamlPreview &&
                h('pre', { className: 'mh-pre' }, snapshot.patch?.managedPreview || '# 当前无启用的受管 MCP 服务'),
            ),

            (state.managedServers || []).length === 0
              ? h(
                  'div',
                  { className: 'mh-empty' },
                  '尚未添加受管 MCP 服务。点击「+ 新增 MCP 服务」可添加 stdio 或 streamable-http 服务，并默认以 on-demand 按需加载模式瘦身上下文。',
                )
              : (state.managedServers || []).map((srv) =>
                  h(
                    'div',
                    { key: srv.serverName, className: 'mh-card' },
                    h(
                      'div',
                      { className: 'mh-row' },
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                        h('strong', { style: { fontSize: '13.5px' } }, srv.serverName),
                        h('span', { className: 'mh-badge purple' }, srv.transport),
                        h(
                          'span',
                          { className: `mh-badge ${srv.toolLoading === 'on-demand' ? 'ok' : 'warn'}` },
                          srv.toolLoading === 'on-demand' ? 'on-demand（按需加载）' : 'eager（全量加载）',
                        ),
                        srv.enabled === false && h('span', { className: 'mh-badge neutral' }, '已停用'),
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'mh-btn sm',
                            disabled: saving,
                            onClick: () =>
                              handleToggleManagedServer(srv, {
                                toolLoading: srv.toolLoading === 'on-demand' ? 'eager' : 'on-demand',
                              }),
                          },
                          srv.toolLoading === 'on-demand' ? '切为 eager' : '切为 on-demand',
                        ),
                        h(
                          'button',
                          { type: 'button', className: 'mh-btn sm', onClick: () => openEditServerEditor(srv) },
                          '编辑',
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'mh-btn sm danger',
                            disabled: saving,
                            onClick: () => handleDeleteServer(srv.serverName),
                          },
                          '删除',
                        ),
                        h(Switch, {
                          checked: srv.enabled !== false,
                          disabled: saving,
                          onChange: (val) => handleToggleManagedServer(srv, { enabled: val }),
                        }),
                      ),
                    ),
                    h(
                      'div',
                      { style: { fontSize: '12px', color: 'var(--mh-text-2)' } },
                      srv.transport === 'stdio'
                        ? h('span', { className: 'mh-code' }, `${srv.command} ${(srv.args || []).join(' ')}`)
                        : h('span', { className: 'mh-code' }, srv.url),
                    ),
                    srv.description && h('div', { className: 'mh-tool-desc' }, srv.description),
                  ),
                ),

            editingServer &&
              h(
                'div',
                { className: 'mh-card', style: { borderColor: 'var(--mh-accent)' } },
                h(
                  'div',
                  { className: 'mh-row' },
                  h(
                    'strong',
                    { style: { fontSize: '13px' } },
                    editingServer.originalServerName ? `编辑 MCP 服务：${editingServer.originalServerName}` : '新增 MCP 服务',
                  ),
                  h('button', { type: 'button', className: 'mh-btn sm', onClick: () => setEditingServer(null) }, '取消'),
                ),
                h(
                  'div',
                  { className: 'mh-grid-2' },
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, 'serverName（1~32位 字母/数字/_/-）'),
                    h('input', {
                      className: 'mh-input',
                      value: editingServer.serverName,
                      placeholder: 'github',
                      onChange: (e) => setEditingServer({ ...editingServer, serverName: e.target.value }),
                    }),
                  ),
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '传输方式 (transport)'),
                    h(
                      'select',
                      {
                        className: 'mh-select',
                        value: editingServer.transport,
                        onChange: (e) => setEditingServer({ ...editingServer, transport: e.target.value }),
                      },
                      h('option', { value: 'stdio' }, 'stdio（本地命令行）'),
                      h('option', { value: 'streamable-http' }, 'streamable-http（远程/本地 HTTP）'),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '工具加载方式 (toolLoading)'),
                    h(
                      'select',
                      {
                        className: 'mh-select',
                        value: editingServer.toolLoading,
                        onChange: (e) => setEditingServer({ ...editingServer, toolLoading: e.target.value }),
                      },
                      h('option', { value: 'on-demand' }, 'on-demand（推荐：按需加载，显著省上下文）'),
                      h('option', { value: 'eager' }, 'eager（启动即全量暴露给模型）'),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'mh-field' },
                    h('label', null, '按需目录描述截断长度 (catalogDescriptionMaxLength)'),
                    h('input', {
                      className: 'mh-input',
                      type: 'number',
                      value: editingServer.catalogDescriptionMaxLength,
                      onChange: (e) =>
                        setEditingServer({ ...editingServer, catalogDescriptionMaxLength: e.target.value }),
                    }),
                  ),
                ),
                editingServer.transport === 'stdio'
                  ? h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { className: 'mh-grid-2' },
                        h(
                          'div',
                          { className: 'mh-field' },
                          h('label', null, '可执行命令 (command)'),
                          h('input', {
                            className: 'mh-input',
                            value: editingServer.command,
                            placeholder: 'npx / uvx / node',
                            onChange: (e) => setEditingServer({ ...editingServer, command: e.target.value }),
                          }),
                        ),
                        h(
                          'div',
                          { className: 'mh-field' },
                          h('label', null, '工作目录 cwd（可选）'),
                          h('input', {
                            className: 'mh-input',
                            value: editingServer.cwd,
                            placeholder: '/root/project',
                            onChange: (e) => setEditingServer({ ...editingServer, cwd: e.target.value }),
                          }),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'mh-grid-2' },
                        h(
                          'div',
                          { className: 'mh-field' },
                          h('label', null, '参数列表 args（每行一个参数）'),
                          h('textarea', {
                            className: 'mh-textarea',
                            value: editingServer.argsText,
                            onChange: (e) => setEditingServer({ ...editingServer, argsText: e.target.value }),
                          }),
                        ),
                        h(
                          'div',
                          { className: 'mh-field' },
                          h('label', null, '环境变量 env（每行 KEY=VALUE，可选）'),
                          h('textarea', {
                            className: 'mh-textarea',
                            value: editingServer.envText,
                            placeholder: 'API_KEY=xxx',
                            onChange: (e) => setEditingServer({ ...editingServer, envText: e.target.value }),
                          }),
                        ),
                      ),
                    )
                  : h(
                      React.Fragment,
                      null,
                      h(
                        'div',
                        { className: 'mh-field' },
                        h('label', null, '服务地址 (url)'),
                        h('input', {
                          className: 'mh-input',
                          value: editingServer.url,
                          placeholder: 'http://127.0.0.1:3000/mcp',
                          onChange: (e) => setEditingServer({ ...editingServer, url: e.target.value }),
                        }),
                      ),
                      h(
                        'div',
                        { className: 'mh-field' },
                        h('label', null, '请求头 headers（每行 Key=Value，可选）'),
                        h('textarea', {
                          className: 'mh-textarea',
                          value: editingServer.headersText,
                          placeholder: 'Authorization=Bearer xxx',
                          onChange: (e) => setEditingServer({ ...editingServer, headersText: e.target.value }),
                        }),
                      ),
                    ),
                h(
                  'div',
                  { className: 'mh-field' },
                  h('label', null, '备注（可选）'),
                  h('input', {
                    className: 'mh-input',
                    value: editingServer.description,
                    onChange: (e) => setEditingServer({ ...editingServer, description: e.target.value }),
                  }),
                ),
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } },
                  h(
                    'button',
                    { type: 'button', className: 'mh-btn sm primary', disabled: saving, onClick: handleSaveServer },
                    saving ? '保存中…' : '保存服务配置',
                  ),
                ),
              ),

            (snapshot.patch?.externalServers || []).length > 0 &&
              h(
                'div',
                { className: 'mh-card' },
                h('strong', { style: { fontSize: '12.5px' } }, '检测到外部手工配置的 MCP 服务（只读展示，同步时不会被覆盖）'),
                snapshot.patch.externalServers.map((ext) =>
                  h(
                    'div',
                    { key: `${ext.id}-${ext.serverName}`, className: 'mh-row', style: { fontSize: '12px' } },
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                      h('strong', null, ext.serverName),
                      h('span', { className: 'mh-badge neutral' }, ext.transport || 'unknown'),
                      h('span', { className: `mh-badge ${ext.toolLoading === 'on-demand' ? 'ok' : 'warn'}` }, ext.toolLoading),
                    ),
                    ext.target && h('span', { className: 'mh-code' }, ext.target),
                  ),
                ),
              ),
          ),

        // TAB 4: 调用审计
        activeTab === 'logs' &&
          snapshot &&
          h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'mh-row' },
              h(
                'div',
                { className: 'mh-tab-group' },
                [
                  { id: 'all', label: '全部' },
                  { id: 'ok', label: '放行' },
                  { id: 'blocked', label: '已拦截' },
                  { id: 'error', label: '报错' },
                ].map((f) =>
                  h(
                    'button',
                    {
                      key: f.id,
                      type: 'button',
                      className: `mh-tab${logFilter === f.id ? ' active' : ''}`,
                      style: { padding: '4px 8px', fontSize: '11.5px' },
                      onClick: () => setLogFilter(f.id),
                    },
                    f.label,
                  ),
                ),
              ),
              h(
                'button',
                { type: 'button', className: 'mh-btn sm danger', onClick: handleClearLogs },
                '清空日志',
              ),
            ),
            filteredLogs.length === 0
              ? h('div', { className: 'mh-empty' }, '暂无工具调用审计记录。发起对话并触发工具调用后将自动记录在此。')
              : h(
                  'div',
                  { className: 'mh-card', style: { gap: '0', padding: '0' } },
                  filteredLogs.map((l) =>
                    h(
                      'div',
                      { key: l.id, className: 'mh-tool-row' },
                      h(
                        'div',
                        { className: 'mh-tool-main' },
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                          h(
                            'span',
                            { className: `mh-badge ${l.status === 'ok' ? 'ok' : l.status === 'blocked' ? 'warn' : 'err'}` },
                            l.status === 'ok' ? '放行' : l.status === 'blocked' ? '已拦截' : '报错',
                          ),
                          h('span', { className: 'mh-code' }, l.toolName),
                          h('span', { style: { fontSize: '11px', color: 'var(--mh-muted)' } }, l.at.slice(11, 19)),
                          l.durationMs != null &&
                            h('span', { className: 'mh-badge neutral' }, `${l.durationMs}ms`),
                        ),
                        l.argsPreview &&
                          h('div', { className: 'mh-tool-desc', style: { fontFamily: 'monospace' } }, `args: ${l.argsPreview}`),
                        l.detail &&
                          h('div', { className: 'mh-tool-desc', style: { color: l.status === 'blocked' ? 'var(--mh-warn)' : 'var(--mh-err)' } }, l.detail),
                      ),
                    ),
                  ),
                ),
          ),
      )
    }

    exports.name = 'dsh-mcp-hub'
    exports.inject = ['slots']
    exports.apply = function apply(ctx) {
      const disposeStyles = ensureStyles()
      ctx.effect(() => disposeStyles)

      // 仅注册到 DSH 原生设置页（不占用左右侧边栏）
      ctx.slots.inject('settings.section', () =>
        ctx.slots.register(
          {
            name: 'settings.section',
            id: SECTION_ID,
            order: 65,
            label: 'MCP Hub',
          },
          McpHubSettingsSection,
        ),
      )

      ctx.slots.inject('settings.section.icon', () =>
        ctx.slots.register(
          {
            name: 'settings.section.icon',
            id: SECTION_ID,
          },
          McpHubIcon,
        ),
      )
    }

    return module.exports
  },
})
