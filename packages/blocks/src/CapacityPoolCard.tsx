'use client'
import type { ReactNode } from 'react'
import { Badge, Button, EmptyState, MeterBar, Surface, type Tone } from '@tomo-design/ui'
import { CircleAlert, RefreshCw } from 'lucide-react'
import { Panel } from './shared.js'

export interface CapacityPoolItem {
  id: string
  name: string
  subtitle?: string
  credits?: number | null
  unit?: string
  maxCredits?: number
  rateLabel?: string
  activeCount?: number
  status: 'idle' | 'busy' | 'warning' | 'paused' | 'error'
  statusLabel?: string
  error?: string
  updatedAt?: string
  meta?: ReactNode
  actions?: ReactNode
}
export interface CapacityPoolCardProps {
  title?: string
  items?: CapacityPoolItem[]
  onRefreshAll?: () => void
  refreshing?: boolean
  headerExtra?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  className?: string
}
const demoItems: CapacityPoolItem[] = [
  {
    id: 'north',
    name: '北区节点',
    subtitle: '标准实例',
    credits: 840,
    unit: 'CU',
    maxCredits: 1000,
    activeCount: 0,
    status: 'idle',
    updatedAt: '刚刚',
  },
  {
    id: 'east',
    name: '东区节点',
    subtitle: '高性能实例',
    credits: 312,
    unit: 'CU',
    maxCredits: 1000,
    activeCount: 3,
    rateLabel: '12 CU/h',
    status: 'busy',
    updatedAt: '刚刚',
  },
  {
    id: 'west',
    name: '西区节点',
    subtitle: '标准实例',
    credits: 72,
    unit: 'CU',
    maxCredits: 1000,
    activeCount: 1,
    rateLabel: '2 CU/h',
    status: 'warning',
    statusLabel: '额度偏低',
    updatedAt: '1 分钟前',
  },
]
const statuses: Record<CapacityPoolItem['status'], [Tone, string]> = {
  idle: ['success', '空闲'],
  busy: ['accent', '运行中'],
  warning: ['warning', '警告'],
  paused: ['default', '已暂停'],
  error: ['danger', '异常'],
}
function CapacityRow({ item }: { item: CapacityPoolItem }) {
  const [tone, status] = statuses[item.status]
  const { credits, maxCredits } = item
  const known = credits != null && Number.isFinite(credits)
  return (
    <Surface data-name={item.name} material="inset" className="grid min-w-0 gap-2 p-3 tabular-nums">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="font-semibold">{item.name}</strong>
        <Badge variant={tone}>{item.statusLabel ?? status}</Badge>
        {item.activeCount != null && <Badge>{item.activeCount} 活跃</Badge>}
        {item.actions != null && <div className="ml-auto flex flex-wrap gap-1">{item.actions}</div>}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[.88em] text-fg-muted">
        {item.subtitle && <span>{item.subtitle}</span>}
        {item.rateLabel && <span>{item.rateLabel}</span>}
        {item.updatedAt && <span>更新于 {item.updatedAt}</span>}
        {credits !== undefined && (
          <span className="ml-auto">
            剩余{' '}
            <b className="text-[1.16em] font-semibold text-fg">
              {known ? credits.toLocaleString('en-US') : '—'}
            </b>{' '}
            {item.unit}
          </span>
        )}
      </div>
      {known && maxCredits != null && Number.isFinite(maxCredits) && maxCredits > 0 && (
        <MeterBar
          label="已用额度"
          value={maxCredits - credits}
          max={maxCredits}
          className="gap-1 text-[.88em] text-fg-muted"
        />
      )}
      {item.error && (
        <div role="alert" className="flex items-start gap-1.5 text-[.9em] text-danger-text">
          <CircleAlert aria-hidden size={15} className="mt-0.5 shrink-0" />
          {item.error}
        </div>
      )}
      {item.meta}
    </Surface>
  )
}
export function CapacityPoolCard({
  title = '节点容量',
  items = demoItems,
  onRefreshAll,
  refreshing = false,
  headerExtra,
  emptyTitle = '暂无节点',
  emptyDescription,
  className,
}: CapacityPoolCardProps) {
  return (
    <Panel
      name="Capacity Pool Card"
      title={title}
      className={className}
      extra={
        <div className="flex flex-wrap items-center gap-2">
          {headerExtra}
          <Button
            size="sm"
            variant="secondary"
            loading={refreshing}
            disabled={!onRefreshAll}
            onClick={onRefreshAll}
          >
            {!refreshing && <RefreshCw size={14} aria-hidden />}
            {refreshing ? '刷新中' : '全部刷新'}
          </Button>
        </div>
      }
    >
      {items.length ? (
        <div className="grid gap-2" aria-busy={refreshing}>
          {items.map((item) => (
            <CapacityRow key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      )}
    </Panel>
  )
}
