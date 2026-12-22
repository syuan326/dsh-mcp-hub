# dsh-mcp-hub

DeepSeek Harness (DSH) **设置页内置 MCP 工具治理与上下文瘦身** 插件，零第三方运行时依赖、免构建。

插件**不占用左右侧边栏**，直接挂载在 DSH 原生 **「设置 → MCP Hub」**（通过 `settings.section` 与 `settings.section.icon` 插槽注册）。

## 功能特性

1. **工具与上下文体积透视（设置 → MCP Hub → 工具与瘦身）**：
   - 自动扫描当前 DSH 已注册的全部 MCP 工具（`mcp__<server>__*`）与本地/插件工具，按来源自动分组。
   - 计算每个分组与单个工具的 Schema 字节数与估算 Token 占用，直观定位最吃上下文的 MCP 服务。
   - 支持按分组或单个工具一键启停，通过 `ctx.tools.guard` 同步拦截，**无需重启立即生效**。
2. **场景工具集与模式联动（设置 → MCP Hub → 场景预设）**：
   - 内置「全部放行」「纯本地模式（屏蔽全部 MCP）」「MCP 只读保护」三种预设，并支持新建/编辑/删除自定义白名单或黑名单工具集及正则拦截规则。
   - 可选开启 **模式视图联动**：自动读取 `dsh-mode-switcher` 的当前模式（工作 / 个人 / 全部），不同模式自动套用不同工具集。
3. **MCP 服务管理与原生按需加载（设置 → MCP Hub → MCP 服务）**：
   - 只读识别 `cordis.patch.yml` 中已有的手工 `@deepseek-ai/dsh-mcp-client` 配置。
   - 可视化新增/编辑/启停/删除受管 `stdio` 与 `streamable-http` MCP 服务，默认启用 DSH 原生 **`toolLoading: on-demand`**（按需加载，真正把闲置 MCP Schema 移出模型上下文）并可调 `catalogDescriptionMaxLength`。
   - 同步写入 `cordis.patch.yml` 时仅维护带起止标记的受管区块，写前自动生成 `.dsh-mcp-hub.bak` 备份，不破坏已有插件配置与注释。
4. **调用审计（设置 → MCP Hub → 调用审计）**：
   - 内存中保留最近工具调用记录（允许 / 拦截 / 报错、耗时与参数摘要），自动对敏感字段（`token` / `secret` / `password` / `authorization` / `apiKey` 等）打码。
5. **3 个轻量 Agent 工具**：
   - `mcp_hub_inspect`：查看工具分组、Schema Token 占用与当前预设
   - `mcp_hub_switch_pack`：对话中切换预设或启停分组/工具
   - `mcp_hub_recent_calls`：查看最近工具调用审计

## 安装方式

```bash
dsh plugin --profile web add link:/绝对路径/dsh-mcp-hub
```

安装后重启 `dsh web`（或重启 Docker 容器）并强制刷新浏览器，点击左下角 **「设置」→「MCP Hub」** 即可使用。

## 配置项说明

可在 profile 的 `cordis.patch.yml` 中按需覆盖：

```yaml
- id: mcp-hub
  config:
    profile: web
    protectSelfTools: true
    maxAuditLogs: 120
    # 可选：自定义 DSH_HOME / cordis.patch.yml / 状态 JSON 路径
    # dshHome: "/root/.dsh"
    # patchPath: "/root/.dsh/profiles/web/cordis.patch.yml"
    # storagePath: "/root/.dsh/storages/dsh-mcp-hub.json"
```
