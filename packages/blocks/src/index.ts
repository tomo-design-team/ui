import type { ReactNode } from 'react'
import type {
  AgentRosterItem,
  ClientDirectoryItem,
  UsageDayPoint,
  TeamSpaceItem,
  WorkspaceFileItem,
} from './types.js'

export const BLOCKS_VERSION = '0.1.0'
export * from './types.js'
export { BLOCK_CATALOG } from './catalog.js'

export interface AgentRosterProps {
  agents?: AgentRosterItem[]
  onConnect?: () => void
  onSelectAgent?: (agent: AgentRosterItem) => void
  className?: string
}
export { AgentRoster } from './AgentRoster.js'

export { CLIENT_DIRECTORY, searchClients, GENERIC_MCP } from './clients.js'
export interface ConnectAppsProps {
  defaultClientId?: string
  defaultAuthMode?: 'oauth' | 'token'
  clients?: ClientDirectoryItem[]
  defaultCategory?: 'all' | 'cli' | 'editor' | 'app'
  onConnectClient?: (client: ClientDirectoryItem, mode: 'oauth' | 'token') => void
  className?: string
}
export { ConnectApps } from './ConnectApps.js'

export interface UsageOverviewProps {
  spaceName?: string
  defaultRange?: '7d' | '30d' | '90d'
  defaultMetric?: 'calls' | 'writeMb'
  daily?: UsageDayPoint[]
  className?: string
}
export { UsageOverview } from './UsageOverview.js'

export interface TeamSpacesProps {
  activeSpace?: string
  spaces?: TeamSpaceItem[]
  onCreateSpace?: (name: string) => void
  onOpenSpace?: (space: TeamSpaceItem) => void
  className?: string
}
export { TeamSpaces } from './TeamSpaces.js'

export interface FileBrowserProps {
  compact?: boolean
  defaultSelectedId?: string
  spaceName?: string
  path?: string[]
  files?: WorkspaceFileItem[]
  onCopyToAgent?: (files: WorkspaceFileItem[]) => void
  className?: string
}
export { FileBrowser } from './FileBrowser.js'

export interface WorkspaceSidebarProps {
  brand?: { name: string; subtitle?: string; icon?: ReactNode }
  items?: Array<{ key: string; label: string; icon?: ReactNode; badge?: ReactNode }>
  footer?: ReactNode
  showShortcuts?: boolean
  shortcuts?: string[]
  activeKey?: string
  collapsed?: boolean
  onNavigate?: (key: string) => void
  onToggleCollapse?: () => void
  className?: string
}
export { WorkspaceSidebar } from './WorkspaceSidebar.js'

export interface WorkspaceHeaderProps {
  appearanceContent?: ReactNode
  actions?: ReactNode
  showSearch?: boolean
  showAppearance?: boolean
  showConnectAction?: boolean
  searchPlaceholder?: string
  title?: string
  scrolled?: boolean
  onOpenSearch?: () => void
  onConnectAgent?: () => void
  onOpenAppearance?: () => void
  className?: string
}
export { WorkspaceHeader } from './WorkspaceHeader.js'

export interface AppearancePanelProps {
  compact?: boolean
  showCssExport?: boolean
  onExportCss?: (css: string) => void
  className?: string
}
export { AppearancePanel } from './AppearancePanel.js'

export interface CommandPaletteBlockProps {
  files?: WorkspaceFileItem[]
  open?: boolean
  defaultOpen?: boolean
  inline?: boolean
  onOpenChange?: (open: boolean) => void
  onSelectCommand?: (id: string) => void
  className?: string
}
export { CommandPaletteBlock } from './CommandPaletteBlock.js'

export interface AuthPermissionsCardProps {
  grants?: Array<{ client: string; space: string }>
  mode?: 'oauth' | 'token'
  onAuthorize?: (space: string) => void
  onRevoke?: (clients: string[]) => void
  clientName?: string
  accountName?: string
  spaces?: string[]
  className?: string
}
export { AuthPermissionsCard } from './AuthPermissionsCard.js'

export interface ApprovalRequestProps {
  /** Stable across translations of one request. Use a new ID for each new review. */
  requestId?: string
  onRequestEdit?: (note: string) => void
  onReset?: () => void
  title?: string
  agentName?: string
  action?: string
  summary?: string
  diffLines?: Array<{ kind: 'ctx' | 'add' | 'del'; text: string }>
  onApprove?: () => void
  onReject?: () => void
  className?: string
}
export { ApprovalRequest } from './ApprovalRequest.js'

export interface ToolExecutionProps {
  title?: string
  steps?: Array<{
    id: string
    tool: string
    status: 'done' | 'running' | 'pending' | 'error'
    duration: string
    input: string
    output?: string
  }>
  className?: string
}
export { ToolExecution } from './ToolExecution.js'

export interface ReasoningPanelProps {
  durationSeconds?: number
  thinking?: boolean
  summary?: string
  steps?: string[]
  defaultOpen?: boolean
  className?: string
}
export { ReasoningPanel } from './ReasoningPanel.js'

export interface CitationsPanelProps {
  title?: string
  citations?: Array<{
    id: number
    title: string
    source: string
    excerpt: string
    badge?: string
  }>
  className?: string
}
export { CitationsPanel } from './CitationsPanel.js'

export { demoFiles } from './FileBrowser.js'
export { demoSpaces, newSpace } from './TeamSpaces.js'
export { demoAgents } from './AgentRoster.js'

export * from './MetricTrendChart.js'
export * from './CapacityPoolCard.js'
export * from './ServiceAlertStrip.js'
export * from './layout-chat/index.js'
export * from './agent-ops/index.js'
export * from './collab-states/index.js'
export * from './ResponsiveWorkspace.js'
