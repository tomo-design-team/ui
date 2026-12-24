export const TEMPLATES_VERSION = '0.1.0'
export { TEMPLATE_CATALOG } from './catalog.js'
export type { TemplateMeta } from './catalog.js'

export interface AgentOssWorkspaceTemplateProps {
  viewport?: 'desktop' | 'mobile'
  defaultSection?: 'workspace' | 'connect' | 'usage' | 'spaces'
  className?: string
}
export { AgentOssWorkspaceTemplate } from './AgentOssWorkspaceTemplate.js'

export interface AiAgentWorkbenchTemplateProps {
  viewport?: 'desktop' | 'mobile'
  className?: string
}
export { AiAgentWorkbenchTemplate } from './AiAgentWorkbenchTemplate.js'
