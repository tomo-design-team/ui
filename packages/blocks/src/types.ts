import type { LookPreset } from '@tomo-design/tokens'

export interface BlockMeta {
  slug: string
  name: string
  code?: string
  category:
    | 'Agent OSS'
    | 'AI Agents'
    | 'AI Chat'
    | 'Layout'
    | 'Collaboration'
    | 'States'
    | 'Governance'
    | 'LLM Ops'
    | 'Workspace'
    | 'Appearance'
    | 'Operations'
  description: string
  looks: LookPreset[]
  defaultSize: { width: number; height: number }
  dependencies: string[]
  registryDependencies: string[]
  keywords: string[]
  exampleCode: string
  sourceFile: string
}

export interface AgentRosterItem {
  id: string
  name: string
  client: string
  space: string
  permission: 'read-write' | 'read-only' | 'admin'
  status: 'connected' | 'idle' | 'warning'
  lastUsed: string
  calls7d: number
}

export interface ClientDirectoryItem {
  id: string
  name: string
  aliases: string[]
  category: 'cli' | 'editor' | 'app'
  authModes: ('oauth' | 'token')[]
  command: string
  description: string
  connected?: boolean
}

export interface UsageDayPoint {
  date: string
  calls: number
  writeMb: number | null
}

export interface TeamSpaceItem {
  id: string
  name: string
  role: 'owner' | 'editor' | 'viewer'
  members: Array<{ name: string; initials: string }>
  fileCount: number
  storageLabel: string
  updatedAt: string
}

export interface WorkspaceFileItem {
  id: string
  name: string
  path: string
  kind: 'html' | 'image' | 'markdown' | 'code' | 'pdf' | 'folder'
  size: string
  updatedBy: string
  updatedAt: string
  publicUrl?: string
}
