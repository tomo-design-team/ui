'use client'
import { useState, useRef, useEffect } from 'react'
import { Badge, Button, cn, EmptyState, SegmentedControl, Surface, useTomoLocale } from '@tomo-design/ui'
import { CheckCircle2, Plug } from 'lucide-react'
import type { ConnectAppsProps, ClientDirectoryItem } from './index.js'
import { CLIENT_DIRECTORY, GENERIC_MCP, searchClients, commandFor, clientDescriptionEn } from './clients.js'
import { CopyAction, interactive, Mark, Panel, SearchBox } from './shared.js'
function useClientName() {
  const { t } = useTomoLocale()
  return (client: ClientDirectoryItem) => client === GENERIC_MCP ? t(client.name, 'Generic MCP') : client.name
}
function Setup({
  client,
  onConnectClient,
  defaultAuthMode,
}: { client: ClientDirectoryItem } & Pick<ConnectAppsProps, 'onConnectClient' | 'defaultAuthMode'>) {
  const { t } = useTomoLocale()
  const clientName = useClientName()
  const [mode, setMode] = useState(
    defaultAuthMode && client.authModes.includes(defaultAuthMode)
      ? defaultAuthMode
      : (client.authModes[0] ?? 'token'),
  )
  const [requested, setRequested] = useState(false)
  const command = commandFor(client, mode)
  return (
    <Surface material="inset" data-name="接入配置" className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Mark name={clientName(client)} />
        <strong>{clientName(client)}</strong>
        {client.connected && <Badge variant="success">{t('已授权连接', 'Authorized')}</Badge>}
      </div>
      <SegmentedControl
        label={t('认证方式', 'Authentication')}
        options={client.authModes.map((value) => ({
          value,
          label: value === 'oauth' ? 'OAuth' : 'API Token',
        }))}
        value={mode}
        onValueChange={(v) => {
          setMode(v as typeof mode)
          setRequested(false)
        }}
      />
      <p className="text-fg-muted">{t(client.description, clientDescriptionEn(client))}</p>
      <Surface material="solid" data-name="配置示例" className="p-3">
        <pre className="max-h-48 overflow-auto font-mono text-[.88em] whitespace-pre-wrap break-all">
          {command}
        </pre>
      </Surface>
      <p className="text-[.89em] text-fg-muted">
        {t('请替换 MCP 服务地址。', 'Replace the MCP server URL. ')}
        {mode === 'token'
          ? t('仅在客户端安全设置中提供 API Token。', 'Enter the API token only in your client’s secure settings.')
          : t('复制后仍需在客户端完成 OAuth 授权。', 'After copying, complete OAuth in your client.')}
      </p>
      <div className="flex flex-wrap gap-2">
        <CopyAction key={mode} value={command} label={t('复制配置', 'Copy config')} done={t('已复制配置', 'Config copied')} />
        <Button
          data-name="接入指引"
          size="sm"
          onClick={() => {
            setRequested(true)
            onConnectClient?.(client, mode)
          }}
        >
          <Plug size={15} />
          {onConnectClient ? t('继续接入', 'Continue') : t('验证指引', 'How to verify')}
        </Button>
      </div>
      {requested && (
        <p role="status" className="text-select-text">
          {client.connected
            ? t('已授权连接', 'Authorized')
            : onConnectClient
              ? t('请在授权面板确认访问范围。', 'Confirm the access scope in the authorization panel.')
              : t(
                  '请在客户端工具列表中确认 Agent OSS 已启用，并测试读取空间。',
                  'Check that Agent OSS is enabled in the client’s tool list, then try reading a space.',
                )}
        </p>
      )}
    </Surface>
  )
}
export function ConnectApps({
  clients = CLIENT_DIRECTORY,
  defaultCategory = 'all',
  defaultClientId,
  defaultAuthMode,
  onConnectClient,
  className,
}: ConnectAppsProps) {
  const { t } = useTomoLocale()
  const clientName = useClientName()
  const categories = { all: t('全部', 'All'), cli: 'CLI', editor: 'Editor', app: 'App' }
  const [query, setQuery] = useState<string>(),
    [category, setCategory] = useState<string>(defaultCategory),
    [selected, setSelected] = useState(defaultClientId)
  const selectedButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const element = selectedButton.current
    const list = element?.parentElement
    if (list && element)
      list.scrollTop += element.getBoundingClientRect().top - list.getBoundingClientRect().top - 4
  }, [defaultClientId])
  const search = query ?? (defaultClientId === GENERIC_MCP.id ? clientName(GENERIC_MCP) : '')
  const results = searchClients(search, clients).filter((c) => category === 'all' || c.category === category)
  const current = results.find((c) => c.id === selected) ?? results[0]
  return (
    <Panel
      title="接入 Agent"
      titleEn="Connect agent"
      className={className}
      extra={<Badge>{clients.length}{t(' 个客户端', clients.length === 1 ? ' client' : ' clients')}</Badge>}
    >
      <SearchBox
        value={search}
        onChange={setQuery}
        placeholder={t('搜索客户端或别名，如 Cursor、Claude', 'Search clients or aliases')}
      />
      <SegmentedControl
        className="max-w-full self-start text-[.9em] [&_[role=radio]]:px-2"
        label={t('客户端类型', 'Client type')}
        value={category}
        onValueChange={setCategory}
        options={Object.entries(categories).map(([value, label]) => ({ value, label }))}
      />
      {current ? (
        <div className="grid min-w-0 items-start gap-4 @min-[640px]:grid-cols-[1fr_1.1fr]">
          <div
            data-name="客户端目录"
            className="grid max-h-48 min-w-0 content-start gap-1 overflow-auto p-1 @min-[640px]:max-h-[31rem] @min-[960px]:grid-cols-2"
          >
            {results.map((c) => (
              <button
                ref={c.id === current.id ? selectedButton : undefined}
                key={c.id}
                type="button"
                data-name={c.name}
                aria-pressed={c.id === current.id}
                className={cn(
                  interactive,
                  'flex min-w-0 items-center gap-2.5 p-2.5 text-left aria-pressed:bg-select-soft aria-pressed:text-select-text',
                )}
                onClick={() => setSelected(c.id)}
              >
                <Mark name={clientName(c)} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{clientName(c)}</span>
                  <span className="text-[.83em] text-fg-muted">
                    {categories[c.category]} ·{' '}
                    {c.authModes.map((m) => (m === 'oauth' ? 'OAuth' : 'Token')).join(' / ')}
                  </span>
                </span>
                {c.connected && (
                  <CheckCircle2 aria-label={t('已授权连接', 'Authorized')} size={15} className="shrink-0 text-success-text" />
                )}
              </button>
            ))}
          </div>
          <Setup
            defaultAuthMode={current.id === defaultClientId ? defaultAuthMode : undefined}
            key={current.id}
            client={current}
            onConnectClient={onConnectClient}
          />
        </div>
      ) : (
        <EmptyState title={t('未找到客户端', 'No clients found')}>
          <Button
            variant="secondary"
            onClick={() => {
              setQuery('')
              setCategory('all')
            }}
          >
            {t('清除筛选', 'Clear filters')}
          </Button>
        </EmptyState>
      )}
    </Panel>
  )
}
