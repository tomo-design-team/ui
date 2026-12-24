import type { ClientDirectoryItem } from './types.js'

// The generic setup is a fallback, separate from the 30 named clients.
const directory: [string, string, ClientDirectoryItem['category'], string, string[], string, string][] = [
  [
    'codex',
    'Codex CLI',
    'cli',
    'ot',
    ['Codex', 'OpenAI'],
    '在终端添加远程 MCP 服务，用 codex mcp login 完成授权。',
    'Add the remote MCP server in your terminal and run codex mcp login to authorize it.',
  ],
  [
    'claude-code',
    'Claude Code',
    'cli',
    'ot',
    ['ClaudeCode', 'Anthropic'],
    '通过 claude mcp add 注册 HTTP 服务，再打开 /mcp 确认授权。',
    'Register the HTTP server with claude mcp add. Open /mcp to confirm authorization.',
  ],
  [
    'grok-build',
    'Grok Build',
    'editor',
    'ot',
    ['Grok', 'Cursor', 'xAI'],
    '在 Customize 中打开 MCP，添加远程服务。已有的 .cursor/mcp.json 可以继续使用。',
    'Open MCP in Customize and add the remote server. You can keep your existing .cursor/mcp.json.',
  ],
  [
    't3', 'T3 Code', 'app', 't', ['T3'],
    '把接入指令发给 T3 Code，在安全输入框提供 API Token。',
    'Send T3 Code the connection instructions and enter the API token in the secure prompt.',
  ],
  [
    'vscode',
    'VS Code',
    'editor',
    'ot',
    ['VSCode', 'Visual Studio Code', 'GitHub Copilot', 'Microsoft'],
    '运行 MCP: Add Server，选择 HTTP，填入地址并选定用户或工作区。',
    'Run MCP: Add Server, select HTTP, enter the URL and choose user or workspace settings.',
  ],
  [
    'chatgpt',
    'ChatGPT',
    'app',
    'o',
    ['ChatGPT', 'OpenAI'],
    '在开发者模式中创建自定义应用，使用 ChatGPT 可访问的 HTTPS 服务地址。',
    'Create a custom app in developer mode. Use an HTTPS URL that ChatGPT can reach.',
  ],
  [
    'antigravity',
    'Antigravity',
    'editor',
    'ot',
    ['Antigravity', 'Google'],
    '在 MCP 配置中填入 serverUrl，保存后刷新工具列表。',
    'Set serverUrl in the MCP configuration, save it and refresh the tool list.',
  ],
  [
    'opencode',
    'OpenCode',
    'cli',
    'ot',
    ['OpenCode', 'Anomaly'],
    '在当前版本的 MCP 配置中添加 remote 服务，填入 URL，执行 opencode mcp auth。',
    'Add a remote server with its URL to the MCP configuration, then run opencode mcp auth.',
  ],
  [
    'claude',
    'Claude',
    'app',
    'o',
    ['Claude', 'Claude Desktop', 'Anthropic', 'Cowork'],
    '在设置的连接器中添加自定义连接器。请确认 Anthropic 的云端可以访问服务地址。',
    'Add a custom connector in Settings. Confirm that Anthropic can reach the server from its cloud.',
  ],
  [
    'kimi',
    'Kimi Code CLI',
    'cli',
    'ot',
    ['Kimi', '月之暗面', 'Moonshot AI'],
    '运行 /mcp-config 添加 HTTP 服务，再用 /mcp-config login agent-oss 授权。',
    'Use /mcp-config to add an HTTP server. Authorize it with /mcp-config login agent-oss.',
  ],
  [
    'trae',
    'TRAE IDE',
    'editor',
    't',
    ['Trae', '字节跳动'],
    '打开设置 → MCP → 添加 → 手动添加，配置 url 和 headers。',
    'Go to Settings → MCP → Add → Add manually and set url and headers.',
  ],
  [
    'cherry-studio',
    'Cherry Studio',
    'app',
    'o',
    ['CherryStudio', '樱桃工作室'],
    '打开设置 → MCP 服务器 → 添加 → 快速创建，选择「可流式传输的 HTTP」。',
    'Go to Settings → MCP Servers → Add → Quick Create and choose Streamable HTTP.',
  ],
  [
    'kiro',
    'Kiro IDE',
    'editor',
    'ot',
    ['Kiro', 'AWS', 'Amazon'],
    '从命令面板打开工作区 MCP 配置，在 .kiro/settings/mcp.json 中填写 url。',
    'Open the workspace MCP configuration from the command palette and set url in .kiro/settings/mcp.json.',
  ],
  [
    'copilot',
    'GitHub Copilot CLI',
    'cli',
    'ot',
    ['GithubCopilot', 'Github', 'Microsoft'],
    '使用 copilot mcp add 添加服务，在交互会话输入 /mcp auth 开始授权。',
    'Run copilot mcp add to add the server. Enter /mcp auth in an interactive session to authorize it.',
  ],
  [
    'qwen',
    'Qwen Code',
    'cli',
    'ot',
    ['Qwen', '通义千问', 'Alibaba'],
    '在 .qwen/settings.json 的 mcpServers 下使用 httpUrl，url 字段用于 SSE。',
    'Set httpUrl under mcpServers in .qwen/settings.json. The url field is for SSE.',
  ],
  [
    'zed',
    'Zed',
    'editor',
    'ot',
    ['Zed', 'Zed Industries'],
    '打开 Settings → AI → MCP Servers，选择 Add Remote Server。',
    'Go to Settings → AI → MCP Servers and choose Add Remote Server.',
  ],
  [
    'qoder-ide',
    'Qoder IDE',
    'editor',
    'h',
    ['Qoder', '通义灵码', 'Alibaba'],
    '在 Settings → MCP → My Servers 中选择 Add，填写远程服务地址。',
    'Go to Settings → MCP → My Servers, select Add and enter the remote server URL.',
  ],
  [
    'goose',
    'goose',
    'app',
    'ot',
    ['Goose', 'Block', 'Linux Foundation'],
    '打开 Extensions，添加类型为 Streamable HTTP 的自定义扩展。',
    'Open Extensions and add a custom Streamable HTTP extension.',
  ],
  [
    'gemini',
    'Gemini CLI',
    'cli',
    'ot',
    ['GeminiCLI', 'Google', '兼容旧版'],
    '旧版 Gemini CLI 在 mcpServers 中使用 httpUrl。请勿将服务地址放入 SSE 使用的 url 字段。',
    'In older Gemini CLI versions, use httpUrl under mcpServers. The url field is for SSE.',
  ],
  [
    'cline',
    'Cline',
    'editor',
    't',
    ['Cline', 'VS Code 扩展'],
    '在 MCP Servers 中添加远程服务，明确选择 streamableHttp 并配置授权请求头。',
    'Add a remote server under MCP Servers. Select streamableHttp and set the authorization header.',
  ],
  [
    'devin',
    'Devin Desktop',
    'editor',
    'o',
    ['Devin', 'Windsurf', 'Cognition'],
    '在 Agents → Customize → MCPs 选择「此计算机」，添加远程服务。',
    'Go to Agents → Customize → MCPs, select This computer and add the remote server.',
  ],
  [
    'lm-studio',
    'LM Studio',
    'app',
    'o',
    ['LMStudio', 'LM Studio'],
    '在 mcp.json 的 mcpServers 下填写 url，再从工具菜单启用服务。',
    'Set url under mcpServers in mcp.json, then enable the server in the tools menu.',
  ],
  [
    'junie',
    'Junie CLI',
    'cli',
    'ot',
    ['Junie', 'JetBrains'],
    '在交互终端输入 /mcp，或编辑项目配置 .junie/mcp/mcp.json。',
    'Enter /mcp in an interactive terminal or edit .junie/mcp/mcp.json in your project.',
  ],
  [
    'codebuddy',
    'CodeBuddy Code',
    'cli',
    't',
    ['CodeBuddy', '腾讯', 'Tencent'],
    '使用 codebuddy mcp add 注册服务，指定 --transport http 和 --scope user。',
    'Register the server with codebuddy mcp add using --transport http and --scope user.',
  ],
  [
    'jetbrains',
    'JetBrains AI Assistant',
    'editor',
    'h',
    ['JetBrains', 'IntelliJ IDEA', 'WebStorm', 'PyCharm'],
    '打开 Settings → Tools → AI Assistant → Model Context Protocol，选择 Add。',
    'Go to Settings → Tools → AI Assistant → Model Context Protocol and choose Add.',
  ],
  [
    'chatbox',
    'Chatbox',
    'app',
    'o',
    ['Chatbox', 'Chatbox AI'],
    '在 1.23.2 或更高版本中，打开设置 → MCP，选择 Remote (http/sse)，测试通过后保存。',
    'In version 1.23.2 or later, open Settings → MCP and choose Remote (http/sse). Test and save.',
  ],
  [
    'jan',
    'Jan',
    'app',
    'o',
    ['Jan', 'Jan AI'],
    '在 Settings → MCP Servers 中添加 HTTP 服务，启用后在 Auth 行选择 Sign in。',
    'Add an HTTP server in Settings → MCP Servers, enable it and select Sign in under Auth.',
  ],
  [
    'mistral',
    'Mistral Vibe CLI',
    'cli',
    'ot',
    ['Mistral', 'Mistral Vibe Code', '法国'],
    '添加 MCP 服务，传输方式选择 streamable-http。',
    'Add an MCP server and select the streamable-http transport.',
  ],
  [
    'amp',
    'Amp',
    'cli',
    'ot',
    ['Amp', 'Amp Code', 'Sourcegraph'],
    '在本地命令行的 MCP 设置中添加 URL。使用云端 Orbs 时需另行确认网络可达。',
    'Add the URL to the MCP settings in your local CLI. For cloud Orbs, also check network access.',
  ],
  [
    'qoder-cli',
    'Qoder CLI',
    'cli',
    'ot',
    ['Qoder', '阿里云', '通义灵码'],
    '用 qoder mcp add -t http 添加服务，已开启的会话输入 /mcp reload。',
    'Run qoder mcp add -t http to add the server. In an open session, enter /mcp reload.',
  ],
  [
    'generic',
    '通用 MCP',
    'app',
    't',
    ['MCP', '自定义', 'HTTP', 'JSON', '其他客户端', 'Aider'],
    '选择 Streamable HTTP 传输方式。按客户端要求将地址与请求头写入配置。',
    'Choose Streamable HTTP. Add the URL and headers to the configuration as required by your client.',
  ],
]
const endpoint = '<MCP_URL>'
function setup(id: string, token: boolean) {
  if (id === 'codex')
    return (
      'codex mcp add agent-oss --url "$MCP_URL"' +
      (token ? ' --bearer-token-env-var AGENT_OSS_TOKEN' : '\ncodex mcp login agent-oss')
    )
  if (id === 'claude-code')
    return (
      'claude mcp add --transport http agent-oss "$MCP_URL"' +
      (token ? ' --header "Authorization: Bearer $AGENT_OSS_TOKEN"' : '')
    )
  if (id === 'qoder-cli' || id === 'codebuddy')
    return (
      (id === 'codebuddy' ? 'codebuddy mcp add --transport http --scope user' : 'qoder mcp add -t http') +
      ' agent-oss "$MCP_URL"' +
      (token ? ' --header "Authorization: Bearer $AGENT_OSS_TOKEN"' : '')
    )
  const field = ['qwen', 'gemini'].includes(id) ? 'httpUrl' : id === 'antigravity' ? 'serverUrl' : 'url'
  const config = { [field]: endpoint, ...(token ? { headers: { Authorization: 'Bearer <API_TOKEN>' } } : {}) }
  if (id === 'opencode')
    return JSON.stringify({ mcp: { 'agent-oss': { type: 'remote', ...config, oauth: !token } } }, null, 2)
  if (id === 'vscode')
    return JSON.stringify({ servers: { 'agent-oss': { type: 'http', ...config } } }, null, 2)
  if (['chatgpt', 'claude', 'jan', 'chatbox', 'devin', 'cherry-studio'].includes(id)) return endpoint
  return JSON.stringify({ mcpServers: { 'agent-oss': config } }, null, 2)
}
function client([
  id,
  name,
  category,
  mode,
  aliases,
  description,
]: (typeof directory)[number]): ClientDirectoryItem {
  const authModes: ClientDirectoryItem['authModes'] =
    mode === 'ot' ? ['oauth', 'token'] : mode === 'o' ? ['oauth'] : ['token']
  return {
    id,
    name,
    category,
    aliases,
    description,
    authModes,
    command: setup(id, authModes[0] === 'token'),
    connected: ['codex', 'claude-code', 'vscode'].includes(id),
  }
}
export const CLIENT_DIRECTORY = directory.slice(0, -1).map(client)
export const GENERIC_MCP = client(directory[directory.length - 1])
// Keep application-supplied client objects and their descriptions untouched.
const english = new Map([...CLIENT_DIRECTORY, GENERIC_MCP].map((item, i) => [item, directory[i][6]]))
export function clientDescriptionEn(item: ClientDirectoryItem) {
  return english.get(item) ?? item.description
}

export function commandFor(item: ClientDirectoryItem, mode: 'token' | 'oauth') {
  return CLIENT_DIRECTORY.some((c) => c.id === item.id && c.command === item.command) &&
    mode !== item.authModes[0]
    ? setup(item.id, mode === 'token')
    : item.command
}
const normalize = (s: string) => s.toLowerCase().replace(/[\s._-]/g, '')
export function searchClients(query: string, clients = CLIENT_DIRECTORY) {
  const term = normalize(query)
  const matches = clients.filter((c) =>
    [c.name, c.id, ...c.aliases].some((value) => normalize(value).includes(term)),
  )
  return !matches.length &&
    ['aider', '通用mcp', 'genericmcp'].includes(term) &&
    CLIENT_DIRECTORY.every((item) => clients.some((c) => c.id === item.id))
    ? [GENERIC_MCP]
    : matches
}
