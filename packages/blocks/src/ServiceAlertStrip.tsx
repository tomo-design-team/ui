'use client'
import type { ReactNode } from 'react'
import { Alert, Badge, Button, Surface, cn, type Tone } from '@tomo-design/ui'

export interface ServiceAlert {
  id: string
  severity: 'critical' | 'warning' | 'info'
  title: string
  detail?: string
  actionLabel?: string
  onAction?: () => void
}
export interface ServiceStat {
  label: string
  value: ReactNode
  tone?: Tone
}
export interface ServiceAlertStripProps {
  alerts?: ServiceAlert[]
  stats?: ServiceStat[]
  actions?: ReactNode
  className?: string
}
const demoAlerts: ServiceAlert[] = [
  {
    id: 'capacity',
    severity: 'warning',
    title: '西区节点额度偏低',
    detail: '剩余 72 CU，新任务将优先分配至其他节点。',
  },
  { id: 'maintenance', severity: 'info', title: '北区节点将在 23:00 进入维护窗口' },
]
const demoStats: ServiceStat[] = [
  { label: '服务', value: '在线', tone: 'success' },
  { label: '活跃任务', value: 4 },
  { label: '排队', value: 2, tone: 'accent' },
  { label: '延迟', value: '43 ms' },
]
const priority = { critical: 0, warning: 1, info: 2 }
const tones = { critical: 'danger', warning: 'warning', info: 'accent' } as const
export function ServiceAlertStrip({ alerts, stats, actions, className }: ServiceAlertStripProps) {
  const demo = alerts === undefined && stats === undefined && actions === undefined
  const notices = demo ? demoAlerts : (alerts ?? [])
  const metrics = demo ? demoStats : (stats ?? [])
  return (
    <Surface
      data-name="Service Alert Strip"
      className={cn('flex min-w-0 flex-col gap-2 p-2 text-fg [overflow-wrap:anywhere]', className)}
    >
      {[...notices]
        .sort((a, b) => priority[a.severity] - priority[b.severity])
        .map((alert) => (
          <Alert
            key={alert.id}
            data-name={alert.title}
            variant={tones[alert.severity]}
            className="items-center [&>div]:min-w-0 [&>div]:flex-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1 basis-48">
                <strong className="block font-semibold">{alert.title}</strong>
                {alert.detail && <p className="mt-0.5 text-[.92em]">{alert.detail}</p>}
              </div>
              {alert.actionLabel && (
                <Button size="sm" variant="secondary" disabled={!alert.onAction} onClick={alert.onAction}>
                  {alert.actionLabel}
                </Button>
              )}
            </div>
          </Alert>
        ))}
      {(metrics.length > 0 || actions != null) && (
        <div
          data-name="Runtime Status"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 px-2 py-1 text-[.92em] tabular-nums"
        >
          {metrics.map((stat) => (
            <span key={stat.label} className="flex items-center gap-1.5 text-fg-muted">
              {stat.label}
              <Badge variant={stat.tone}>{stat.value}</Badge>
            </span>
          ))}
          {actions != null && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </Surface>
  )
}
