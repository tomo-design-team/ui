'use client'
import { useState } from 'react'
import { Badge, Button, Switch, cn } from '@tomo-design/ui'
import { RefreshCw, Search } from 'lucide-react'
import { Mark, Panel, SearchBox } from '../shared.js'

const states = {
  connected: ['已连接', 'bg-success'],
  login: ['需登录', 'bg-warning'],
  failed: ['连接失败', 'bg-danger'],
} as const
export interface McpServer {
  id: string
  name: string
  status: keyof typeof states
  tools: number
  enabled?: boolean
}
export interface McpServersProps {
  title?: string
  servers?: McpServer[]
  onToggle?: (id: string, enabled: boolean) => void
  onReconnect?: (id: string) => Promise<McpServer['status']> | McpServer['status']
  className?: string
}
const examples: McpServer[] = [
  { id: 'tomo', name: 'Tomo', status: 'connected', tools: 18 },
  { id: 'git', name: 'GitHub', status: 'connected', tools: 12 },
  { id: 'figma', name: 'Figma', status: 'login', tools: 9 },
  { id: 'docs', name: '文档索引', status: 'failed', tools: 4 },
]
export function McpServers({
  title = 'MCP 服务',
  servers = examples,
  onToggle,
  onReconnect,
  className,
}: McpServersProps) {
  const [searching, setSearching] = useState(false),
    [query, setQuery] = useState('')
  const [enabled, setEnabled] = useState<Record<string, boolean>>({}),
    [connections, setConnections] = useState<Record<string, McpServer['status'] | 'pending'>>({})
  const [attempts, setAttempts] = useState<Record<string, number>>({})
  const matches = servers.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
  async function reconnect(id: string) {
    setAttempts((prev) => ({ ...prev, [id]: (Object.hasOwn(prev, id) ? prev[id] : 0) + 1 }))
    setConnections((prev) => ({ ...prev, [id]: 'pending' }))
    try {
      const status = onReconnect ? await onReconnect(id) : 'connected'
      setConnections((prev) => ({ ...prev, [id]: status }))
    } catch {
      setConnections((prev) => ({ ...prev, [id]: 'failed' }))
    }
  }
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={searching}
          onClick={() => {
            setSearching(!searching)
            setQuery('')
          }}
        >
          <Search xmlns={undefined} size={14} />
          {searching ? '收起搜索' : '搜索'}
        </Button>
      }
    >
      {searching && <SearchBox value={query} onChange={setQuery} placeholder="搜索 MCP 服务" />}
      <div data-name="服务列表" className="divide-y divide-border-soft">
        {matches.map((s) => {
          const on = Object.hasOwn(enabled, s.id) ? enabled[s.id] : (s.enabled ?? true),
            state = Object.hasOwn(connections, s.id) ? connections[s.id] : s.status
          const [label, color] = !on
            ? ['已停用', 'bg-track-strong']
            : state === 'pending'
              ? ['连接中', 'bg-select']
              : states[state]
          return (
            <div
              data-name={s.name + ' · MCP'}
              key={s.id}
              className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <Mark name={s.name} />
              <div className="mr-auto grid gap-1">
                <b>{s.name}</b>
                <span role="status" className="flex items-center gap-1.5 text-[.88em] text-fg-muted">
                  <span className={cn('size-2 rounded-full', color)} />
                  {label}
                  {on && state !== 'pending' && Object.hasOwn(attempts, s.id)
                    ? ' · 已重试 ' + attempts[s.id] + ' 次'
                    : ''}
                </span>
              </div>
              <Badge>{s.tools} 个工具</Badge>
              <Button
                size="sm"
                variant="secondary"
                disabled={!on || state === 'pending'}
                aria-label={'重新连接 ' + s.name}
                onClick={() => reconnect(s.id)}
              >
                <RefreshCw xmlns={undefined} size={14} />
                {state === 'login' ? '登录并重连' : '重新连接'}
              </Button>
              <Switch
                aria-label={'启用 ' + s.name}
                checked={on}
                disabled={state === 'pending'}
                onCheckedChange={(v) => {
                  setEnabled({ ...enabled, [s.id]: v })
                  onToggle?.(s.id, v)
                }}
              />
            </div>
          )
        })}
        {!matches.length && (
          <p className="py-4 text-center text-fg-muted">{query ? '未找到匹配的服务' : '暂无 MCP 服务'}</p>
        )}
      </div>
    </Panel>
  )
}
