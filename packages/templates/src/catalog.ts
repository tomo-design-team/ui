import type { LookPreset } from '@tomo-design/tokens'

export interface TemplateMeta {
  slug: string
  name: string
  category: string
  description: string
  looks: LookPreset[]
  defaultSize: { width: number; height: number }
  blocks: string[]
  keywords: string[]
  exampleCode: string
  sourceFile: string
}

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    slug: 'agent-oss-workspace',
    name: 'AgentOssWorkspaceTemplate',
    category: 'Agent OSS',
    description: '整合 Agent 接入、权限、用量和空间管理的响应式工作区。',
    looks: ['standard', 'glass', 'studio'],
    defaultSize: { width: 1440, height: 960 },
    blocks: [
      'agent-roster',
      'connect-apps',
      'usage-overview',
      'team-spaces',
      'file-browser',
      'workspace-sidebar',
      'workspace-header',
      'appearance-panel',
      'command-palette-block',
      'auth-permissions-card',
    ],
    keywords: ['Agent OSS', '工作区', 'MCP', '移动端'],
    exampleCode: '<AgentOssWorkspaceTemplate viewport="desktop" />',
    sourceFile: 'packages/templates/src/AgentOssWorkspaceTemplate.tsx',
  },
  {
    slug: 'ai-agent-workbench',
    name: 'AiAgentWorkbenchTemplate',
    category: 'AI Agents',
    description: '在会话中查看工具执行、审阅变更、核对引用并预览代码与产物。',
    looks: ['standard', 'glass', 'studio'],
    defaultSize: { width: 1440, height: 960 },
    blocks: ['reasoning-panel', 'tool-execution', 'approval-request', 'citations-panel', 'usage-overview'],
    keywords: ['AI', '会话', '审批', '代码', '预览'],
    exampleCode: '<AiAgentWorkbenchTemplate viewport="desktop" />',
    sourceFile: 'packages/templates/src/AiAgentWorkbenchTemplate.tsx',
  },
]
