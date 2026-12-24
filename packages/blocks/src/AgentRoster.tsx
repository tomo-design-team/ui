'use client'
import { useState } from 'react'
import { Badge, Button, cn, EmptyState, SegmentedControl, Surface, useTomoLocale } from '@tomo-design/ui'
import { ChevronRight, Plus } from 'lucide-react'
import type { AgentRosterItem, AgentRosterProps } from './index.js'
import { interactive, Mark, Panel } from './shared.js'
import { ConnectApps } from './ConnectApps.js'
function sampleAgents(t: (zh: string, en: string) => string): AgentRosterItem[] {
  return [
    {
      id: 'codex',
      name: 'Codex CLI',
      client: 'codex',
      space: t('产品设计', 'Product design'),
      permission: 'read-write',
      status: 'connected',
      lastUsed: t('刚刚', 'Just now'),
      calls7d: 3842,
    },
    {
      id: 'claude-code',
      name: 'Claude Code',
      client: 'claude-code',
      space: t('产品设计', 'Product design'),
      permission: 'admin',
      status: 'connected',
      lastUsed: t('8 分钟前', '8 min ago'),
      calls7d: 2106,
    },
    {
      id: 'vscode',
      name: 'VS Code',
      client: 'vscode',
      space: t('个人空间', 'Personal space'),
      permission: 'read-only',
      status: 'idle',
      lastUsed: t('昨天', 'Yesterday'),
      calls7d: 896,
    },
    {
      id: 't3',
      name: 'T3 Code',
      client: 't3',
      space: t('品牌资产', 'Brand assets'),
      permission: 'read-write',
      status: 'warning',
      lastUsed: t('3 天前', '3 days ago'),
      calls7d: 218,
    },
  ]
}

export const demoAgents = sampleAgents((zh) => zh)
const englishAgents = sampleAgents((_, en) => en)

export function AgentRoster({ agents: supplied, onConnect, onSelectAgent, className }: AgentRosterProps) {
  const { locale, t } = useTomoLocale()
  const agents = supplied ?? (locale === 'en' ? englishAgents : demoAgents)
  const status = {
    connected: t('已连接', 'Connected'),
    idle: t('空闲', 'Idle'),
    warning: t('需关注', 'Needs attention'),
  }
  const permission = {
    'read-write': t('读写', 'Read and write'),
    'read-only': t('只读', 'Read only'),
    admin: t('管理', 'Admin'),
  }
  const [filter, set] = useState('all'),
    [selected, select] = useState<string>(),
    [adding, add] = useState(false)
  const current = agents.find(a => a.id === selected)
  const visible = agents.filter((a) => filter === 'all' || a.status === filter)
  return (
    <Panel
      title="我的 Agent"
      titleEn="My agents"
      className={className}
      extra={
        <Button
          size="sm"
          variant="secondary"
          data-name="快速接入"
          onClick={() => (onConnect ? onConnect() : add(!adding))}
        >
          <Plus size={15} />
          {adding ? t('收起', 'Close') : t('接入 Agent', 'Connect agent')}
        </Button>
      }
    >
      {adding && <ConnectApps />}
      <SegmentedControl
        label={t('连接状态', 'Connection status')}
        className="self-start text-[.9em]"
        options={[
          { value: 'all', label: t('全部', 'All') },
          { value: 'connected', label: status.connected },
          { value: 'warning', label: t('需关注', 'Alerts') },
        ]}
        value={filter}
        onValueChange={(v) => {
          set(v)
          select(undefined)
        }}
      />
      <div data-name="连接列表" className="divide-y divide-border-soft">
        {visible.map((a) => (
          <button
            type="button"
            data-name={a.name + ' · 连接'}
            key={a.id}
            aria-pressed={current?.id === a.id}
            onClick={() => {
              select(current?.id === a.id ? undefined : a.id)
              onSelectAgent?.(a)
            }}
            className={cn(
              interactive,
              'grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-1 py-3 text-left aria-pressed:bg-select-soft @min-[520px]:grid-cols-[auto_1fr_1fr_auto_auto]',
            )}
          >
            <Mark name={a.client} />
            <span className="flex min-w-0 flex-col items-start gap-1">
              <strong className="font-medium">{a.name}</strong>
              <Badge
                variant={
                  a.status === 'connected' ? 'success' : a.status === 'warning' ? 'warning' : 'default'
                }
              >
                <span className="size-1.5 rounded-full bg-current" />
                {status[a.status]}
              </Badge>
            </span>
            <span className="col-span-3 flex flex-wrap items-center gap-2 pl-11 text-fg-muted @min-[520px]:col-span-1 @min-[520px]:pl-0">
              <Badge>{a.space}</Badge>
              <span className="text-[.85em]">{permission[a.permission]}</span>
            </span>
            <span className="col-start-3 row-start-1 text-right tabular-nums @min-[520px]:col-start-4">
              <b>{a.calls7d.toLocaleString('en-US')}</b>
              <span className="text-[.83em] text-fg-subtle">{t(' / 7 天', ' / 7d')}</span>
              <small className="block text-fg-muted">{a.lastUsed}</small>
            </span>
            <ChevronRight size={15} className="hidden text-fg-subtle @min-[520px]:block" />
          </button>
        ))}
        {!visible.length && <EmptyState title={t('暂无匹配的 Agent', 'No matching agents')} />}
      </div>
      {current && (
        <Surface material="inset" data-name="连接详情" className="p-3" role="status">
          {current.name} · {current.space} · {permission[current.permission]}{t('权限。', '. ')}
          {current.status === 'warning'
            ? t('授权已过期，请重新接入。', 'Authorization expired. Reconnect this agent.')
            : t('最近使用于' + current.lastUsed + '。', 'Last used · ' + current.lastUsed)}
        </Surface>
      )}
    </Panel>
  )
}
