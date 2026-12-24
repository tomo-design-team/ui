'use client'
import { useState } from 'react'
import { Badge, CodeBlock, SegmentedControl, cn } from '@tomo-design/ui'
import { ChevronDown } from 'lucide-react'
import { Panel, SearchBox, interactive } from '../shared.js'

const kinds = ['全部', '权限', '写入', 'Token', '配置'] as const
interface AuditEvent {
  id: string
  kind: Exclude<(typeof kinds)[number], '全部'>
  actor: string
  action: string
  resource: string
  time: string
  detail?: Record<string, unknown>
}
export interface AuditLogProps {
  events?: AuditEvent[]
  className?: string
}
const samples: AuditEvent[] = [
  {
    id: 'evt-108',
    kind: '权限',
    actor: '乔安',
    action: '授予编辑权限',
    resource: '林一 · 品牌设计',
    time: '今天 15:12',
    detail: { from: 'viewer', to: 'editor' },
  },
  {
    id: 'evt-107',
    kind: '写入',
    actor: 'Codex CLI',
    action: '更新画板',
    resource: '城市漫游.tomo',
    time: '今天 14:28',
    detail: { frame: '路线详情', layers: 12 },
  },
  {
    id: 'evt-106',
    kind: 'Token',
    actor: '沈舟',
    action: '撤销 API Key',
    resource: '归档任务',
    time: '今天 10:04',
    detail: { source: '控制台' },
  },
  {
    id: 'evt-105',
    kind: '配置',
    actor: '乔安',
    action: '调整预警阈值',
    resource: 'Token 预算',
    time: '昨天 18:35',
    detail: { from: 75, to: 80 },
  },
  {
    id: 'evt-104',
    kind: '写入',
    actor: 'Claude Code',
    action: '创建文件',
    resource: '品牌规范.md',
    time: '昨天 17:10',
    detail: { source: 'MCP' },
  },
]
export function AuditLog({ events = samples, className }: AuditLogProps) {
  const [kind, setKind] = useState('全部'),
    [query, setQuery] = useState(''),
    [open, setOpen] = useState<string>()
  const term = query.trim().toLowerCase()
  const results = events.filter(
    (e) =>
      (kind === '全部' || kind === e.kind) &&
      [e.id, e.actor, e.action, e.resource, e.kind, e.time].join(' ').toLowerCase().includes(term),
  )
  return (
    <Panel title="工作区审计日志" className={className} extra={<Badge>{results.length} 条事件</Badge>}>
      <div className="flex flex-wrap items-center gap-3" data-name="审计筛选">
        <SegmentedControl
          className="max-w-full overflow-x-auto text-[.9em]"
          options={kinds}
          label="操作类型"
          value={kind}
          onValueChange={setKind}
        />
        <div className="min-w-0 flex-1 basis-52">
          <SearchBox value={query} onChange={setQuery} placeholder="搜索成员、操作或资源" />
        </div>
      </div>
      <div data-name="审计事件" className="divide-y divide-border-soft">
        {results.map((e) => (
          <div key={e.id} data-name={e.action} className="min-w-0 py-1">
            <button
              type="button"
              aria-expanded={open === e.id}
              onClick={() => setOpen(open === e.id ? undefined : e.id)}
              className={cn(interactive, 'flex w-full items-center gap-3 px-2 py-2 text-left')}
            >
              <Badge
                variant={e.kind === '权限' ? 'warning' : e.kind === '写入' ? 'accent' : 'default'}
                className="shrink-0"
              >
                {e.kind}
              </Badge>
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-1">
                <span>
                  <b>{e.actor}</b> {e.action}
                  <span className="block text-[.9em] text-fg-muted">{e.resource}</span>
                </span>
                <span className="text-[.86em] whitespace-nowrap text-fg-muted tabular-nums">{e.time}</span>
              </span>
              <ChevronDown
                size={16}
                className={cn('shrink-0 text-fg-muted', open === e.id && 'rotate-180')}
              />
            </button>
            {open === e.id && (
              <CodeBlock
                data-name="原始事件 JSON"
                language={e.id + ' · JSON'}
                code={JSON.stringify(e, null, 2)}
                className="my-2 text-[.88em]"
              />
            )}
          </div>
        ))}
        {!results.length && (
          <p role="status" className="p-6 text-center text-fg-muted">
            没有符合条件的事件
          </p>
        )}
      </div>
    </Panel>
  )
}
