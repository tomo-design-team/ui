'use client'
import { useState, useRef, type ComponentType } from 'react'
import { cn, Dialog, MobileTabBar } from '@tomo-design/ui'
import { LayoutDashboard, Plug, ChartNoAxesCombined, FolderHeart, Users } from 'lucide-react'
import * as Blocks from '@tomo-design/blocks'
import {
  AgentRoster,
  AppearancePanel,
  AuthPermissionsCard,
  BLOCK_CATALOG,
  CLIENT_DIRECTORY,
  GENERIC_MCP,
  CommandPaletteBlock,
  ConnectApps,
  FileBrowser,
  TeamSpaces,
  UsageOverview,
  WorkspaceHeader,
  WorkspaceSidebar,
  demoAgents,
  demoFiles,
  demoSpaces,
  newSpace,
  type AgentRosterItem,
  type ClientDirectoryItem,
} from '@tomo-design/blocks'
import type { AgentOssWorkspaceTemplateProps } from './index.js'
const navigation = [
  ['workspace', '工作台', LayoutDashboard],
  ['connect', '接入 Agent', Plug],
  ['usage', '用量分析', ChartNoAxesCombined],
  ['personal', '个人空间', FolderHeart],
  ['spaces', '协作空间', Users],
] as const
const initialGrants = demoAgents
  .filter((a) => a.status !== 'warning')
  .map((a) => ({ client: a.name, space: a.space }))
export function AgentOssWorkspaceTemplate({
  viewport = 'desktop',
  defaultSection = 'workspace',
  className,
}: AgentOssWorkspaceTemplateProps) {
  const [section, setSection] = useState<string>(defaultSection),
    [scrolled, setScrolled] = useState(false),
    [search, setSearch] = useState(false),
    [collapsed, collapse] = useState(false)
  const [space, setSpace] = useState(demoSpaces[0].name),
    [spaces, setSpaces] = useState(demoSpaces),
    [file, setFile] = useState(''),
    [preview, setPreview] = useState('')
  const [client, setClient] = useState('opencode'),
    [mode, setMode] = useState<'oauth' | 'token'>('oauth'),
    [grants, setGrants] = useState(initialGrants)
  const scroll = useRef<HTMLDivElement>(null),
    auth = useRef<HTMLDivElement>(null)
  const clients = CLIENT_DIRECTORY.map((c) => ({ ...c, connected: grants.some((g) => g.client === c.name) }))
  const roster: AgentRosterItem[] = grants.map((g) => {
    const record = demoAgents.find((a) => a.name === g.client)
    const id = [...clients, GENERIC_MCP].find((c) => c.name === g.client)?.id ?? g.client
    return {
      id,
      name: g.client,
      client: id,
      calls7d: record?.calls7d ?? 0,
      permission: record?.permission ?? 'read-write',
      lastUsed: record?.lastUsed ?? '刚刚',
      status: record?.status === 'idle' ? 'idle' : 'connected',
      space: g.space,
    }
  })
  if (!grants.some((g) => g.client === 'T3 Code')) roster.push(demoAgents[3])
  const target = clients.find((c) => c.id === client)
  const block = BLOCK_CATALOG.find((b) => b.slug === preview)
  const Preview = block ? (Blocks[block.name as keyof typeof Blocks] as ComponentType) : undefined
  function navigate(key: string) {
    setFile('')
    if (key.startsWith('block:')) {
      setPreview(key.slice(6))
      return
    }
    if (key.startsWith('space:')) {
      setSpace(key.slice(6))
      key = 'spaces'
    }
    if (key.startsWith('agent:')) {
      const id = key.slice(6)
      setClient(id)
      setMode([...clients, GENERIC_MCP].find((c) => c.id === id)?.authModes[0] ?? 'oauth')
      key = 'connect'
    }
    if (key.startsWith('file:')) {
      setFile(key.slice(5))
      key = 'personal'
    }
    setSection(key)
    scroll.current?.scrollTo({ top: 0 })
    setScrolled(false)
  }
  function connect(item: ClientDirectoryItem, next: typeof mode) {
    setClient(item.id)
    setMode(next)
    auth.current?.scrollIntoView({ block: 'nearest' })
  }
  const heading = navigation.find(([key]) => key === section)?.[1] ?? '工作台'
  const teams = (
    <TeamSpaces
      spaces={spaces}
      activeSpace={section === 'spaces' ? space : undefined}
      onOpenSpace={(s) => navigate('space:' + s.name)}
      onCreateSpace={(name) => {
        setSpaces([newSpace(name), ...spaces])
        setSpace(name)
      }}
    />
  )
  const mobile = viewport === 'mobile'
  return (
    <div
      data-name="Agent OSS 工作区"
      data-viewport={viewport}
      className={cn(
        '@container/wall relative isolate mx-auto flex w-full min-w-0 flex-col overflow-hidden rounded-frame bg-canvas text-fg',
        mobile ? 'h-[844px] max-w-[390px]' : 'h-[960px] max-w-[1440px]',
        className,
      )}
      style={{ backgroundImage: 'var(--tomo-stage)', backgroundSize: 'cover' }}
    >
      <div className="flex min-h-0 flex-1 gap-4 p-2 @min-[780px]/wall:p-4">
        {!mobile && (
          <WorkspaceSidebar
            className="hidden @min-[780px]/wall:flex"
            shortcuts={spaces.map((s) => s.name)}
            activeKey={section}
            collapsed={collapsed}
            onToggleCollapse={() => collapse(!collapsed)}
            onNavigate={navigate}
          />
        )}
        <div
          data-name="工作区内容"
          className="min-w-0 flex-1 overflow-y-auto px-1 pb-6 @min-[780px]/wall:px-3"
          ref={scroll}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}
        >
          <WorkspaceHeader
            title={heading}
            className="mb-4"
            scrolled={scrolled}
            onOpenSearch={() => setSearch(true)}
            onConnectAgent={() => navigate('connect')}
            appearanceContent={<AppearancePanel compact />}
          />
          <div data-name={heading} data-studio-panels="" className="@container grid min-w-0 flex-col gap-4">
            {section === 'workspace' && (
              <>
                <div className="grid min-w-0 gap-4 @min-[920px]/wall:grid-cols-[1.05fr_1fr] !bg-transparent">
                  <AgentRoster
                    agents={roster}
                    onConnect={() => navigate('connect')}
                    onSelectAgent={(a) => navigate('agent:' + a.client)}
                  />
                  <UsageOverview />
                </div>
                {teams}
                <FileBrowser compact />
              </>
            )}
            {section === 'connect' && (
              <div className="grid min-w-0 items-start gap-4 @min-[1280px]/wall:grid-cols-[minmax(0,1fr)_21rem] !bg-transparent">
                <ConnectApps
                  key={client}
                  defaultClientId={client}
                  defaultAuthMode={mode}
                  clients={clients}
                  onConnectClient={connect}
                />
                <div ref={auth} className="scroll-mt-20">
                  <AuthPermissionsCard
                    mode={mode}
                    clientName={target?.name ?? '通用 MCP'}
                    grants={grants}
                    spaces={['个人空间', ...spaces.map((s) => s.name)]}
                    onAuthorize={(s) => {
                      const name = target?.name ?? '通用 MCP'
                      setGrants([{ client: name, space: s }, ...grants.filter((g) => g.client !== name)])
                    }}
                    onRevoke={(names) => setGrants(grants.filter((g) => !names.includes(g.client)))}
                  />
                </div>
              </div>
            )}
            {section === 'usage' && <UsageOverview defaultRange="30d" />}
            {section === 'personal' && <FileBrowser key={file} defaultSelectedId={file} />}
            {section === 'spaces' && (
              <>
                {teams}
                <FileBrowser
                  key={space}
                  spaceName={space}
                  files={spaces.find((s) => s.name === space)?.fileCount ? demoFiles : []}
                />
              </>
            )}
          </div>
        </div>
      </div>
      <MobileTabBar
        className={cn('m-2 mt-0', !mobile && '@min-[780px]/wall:hidden')}
        items={navigation.map(([key, label, Icon]) => ({ key, label, icon: <Icon size={18} /> }))}
        activeKey={section}
        onNavigate={navigate}
      />
      <CommandPaletteBlock open={search} onOpenChange={setSearch} onSelectCommand={navigate} />
      {block && Preview && (
        <Dialog
          trigger={null}
          open
          title={block.name}
          onOpenChange={(v) => {
            if (!v) setPreview('')
          }}
          className="w-[min(94vw,52rem)]"
        >
          {block.slug === 'command-palette-block' ? (
            <CommandPaletteBlock
              inline
              onSelectCommand={(id) => {
                setPreview('')
                navigate(id)
              }}
            />
          ) : (
            <Preview />
          )}
        </Dialog>
      )}
    </div>
  )
}
