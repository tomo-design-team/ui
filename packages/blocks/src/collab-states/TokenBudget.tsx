'use client'
import { useState } from 'react'
import { Badge, Progress, Slider, Surface, cn } from '@tomo-design/ui'
import { BellRing } from 'lucide-react'
import { Mark, Panel } from '../shared.js'

interface AgentBudget {
  name: string
  used: number
  budget: number
}
export interface TokenBudgetProps {
  agents?: AgentBudget[]
  month?: string
  elapsedDays?: number
  daysInMonth?: number
  defaultThreshold?: number
  onThresholdChange?: (threshold: number) => void
  className?: string
}
const sample: AgentBudget[] = [
  { name: 'Codex CLI', used: 2100000, budget: 3000000 },
  { name: 'Claude Code', used: 1680000, budget: 2000000 },
  { name: 'Gemini CLI', used: 1100000, budget: 1000000 },
  { name: 'VS Code', used: 400000, budget: 2000000 },
]
const format = (value: number) =>
  value.toLocaleString('zh-CN', { notation: 'compact', maximumFractionDigits: 1 })
const positive = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0)
const series = (i: number) => 'var(--series-' + ((i % 5) + 1) + ')'
export function TokenBudget({
  agents = sample,
  month = '12 月',
  elapsedDays = 22,
  daysInMonth = 31,
  defaultThreshold = 80,
  onThresholdChange,
  className,
}: TokenBudgetProps) {
  const [threshold, setThreshold] = useState(
    Math.min(100, Math.max(50, Math.round(positive(defaultThreshold)))),
  )
  const rows = agents.map((a) => ({ ...a, used: positive(a.used), budget: positive(a.budget) }))
  const total = rows.reduce((sum, a) => sum + a.budget, 0),
    used = rows.reduce((sum, a) => sum + a.used, 0)
  const pace = Math.round(used * Math.max(1, positive(daysInMonth) / Math.max(1, positive(elapsedDays))))
  const scale = Math.max(1, total, pace)
  return (
    <Panel title="Token 预算" className={className} extra={<Badge>{month} · 按月重置</Badge>}>
      <Surface material="inset" data-name="本月用量" className="grid gap-3 p-4 tabular-nums">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span>
            <b className="text-[1.8em] tracking-tight">{format(used)}</b>
            <span className="text-fg-muted"> / {format(total)} Token</span>
          </span>
          <Badge variant={used > total ? 'danger' : 'default'}>
            {total ? '已用 ' + Math.round((used / total) * 100) + '%' : '未分配预算'}
          </Badge>
        </div>
        <div data-name="分段总量" className="relative my-1">
          <div className="flex h-3 overflow-hidden rounded-full bg-track">
            {rows.map((a, i) => (
              <span
                key={i}
                data-name={a.name + ' 用量'}
                title={a.name + ' · ' + format(a.used)}
                style={{ background: series(i), width: (a.used / scale) * 100 + '%' }}
              />
            ))}
          </div>
          {pace > total && total > 0 && (
            <span
              className="absolute -inset-y-1 border-l-2 border-dashed border-danger"
              style={{ left: (total / scale) * 100 + '%' }}
              data-name="预算上限"
            />
          )}
          <span
            data-name="月底预测标记"
            className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-fg"
            style={{ left: (pace / scale) * 100 + '%' }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[.9em] text-fg-muted">
          <i className="h-3 w-0.5 bg-fg" />
          预计月底用量 {format(pace)}
          {pace > total && <span className="text-danger-text">预计超出 {format(pace - total)}</span>}
        </div>
      </Surface>
      <div data-name="各 Agent 预算" className="grid gap-4">
        {rows.map(({ name, used, budget }, i) => {
          const percent = budget ? (used / budget) * 100 : 0
          const over = used > budget,
            warn = percent >= threshold
          const color = over ? 'var(--danger)' : warn ? 'var(--warning)' : 'var(--select)'
          return (
            <div key={i} data-name={name + ' 预算'} className="flex items-center gap-3">
              <Mark name={name} />
              <div className="grid min-w-0 flex-1 gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[.94em]">
                  <span className="size-2 rounded-full" style={{ background: series(i) }} />
                  <b className="mr-auto">{name}</b>
                  <span className="text-fg-muted tabular-nums">
                    {format(used)} / {format(budget)}
                  </span>
                  <span
                    className={cn(
                      'font-medium tabular-nums',
                      over ? 'text-danger-text' : warn ? 'text-warning-text' : 'text-fg-muted',
                    )}
                  >
                    {over ? '超额 ' : warn ? '预警 ' : ''}
                    {budget ? Math.round(percent) + '%' : '未分配'}
                  </span>
                </div>
                <Progress
                  label={name + ' 预算用量'}
                  value={over ? 100 : percent}
                  className="[&>div>div]:bg-current"
                  style={{ color }}
                />
              </div>
            </div>
          )
        })}
        {!rows.length && <p className="text-fg-muted">暂无 Agent 用量</p>}
      </div>
      <div className="grid gap-2 border-t border-border-soft px-1 pt-4" data-name="预警设置">
        <div className="flex items-center gap-2">
          <BellRing size={16} />
          预警阈值 <b className="ml-auto text-select-text tabular-nums">{threshold}%</b>
        </div>
        <Slider
          label="预警阈值"
          value={threshold}
          min={50}
          max={100}
          step={1}
          onValueChange={(value) => {
            setThreshold(value)
            onThresholdChange?.(value)
          }}
        />
        <div className="flex justify-between text-[.82em] text-fg-muted">
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
    </Panel>
  )
}
