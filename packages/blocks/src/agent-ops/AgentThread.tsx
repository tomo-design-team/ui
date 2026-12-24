'use client'
import { useState } from 'react'
import { Badge, Surface, cn } from '@tomo-design/ui'
import { ChevronRight, FilePenLine, FileText, Search, Terminal } from 'lucide-react'
import { interactive, toggle } from '../shared.js'
import { clock, useElapsed } from './indicators.js'

const kinds = {
  search: [Search, '搜索'],
  read: [FileText, '读取'],
  edit: [FilePenLine, '修改'],
  run: [Terminal, '运行'],
} as const
export interface ThreadStep {
  id: string
  kind: keyof typeof kinds
  label: string
  detail: string
  duration?: string
}
export interface AgentThreadProps {
  title?: string
  steps?: ThreadStep[]
  elapsed?: number
  defaultOpen?: boolean
  className?: string
}
const examples: ThreadStep[] = [
  {
    id: 'search',
    kind: 'search',
    label: '查找 writeMb 的使用位置',
    detail: 'rg writeMb src/ · 3 个文件，7 处匹配',
    duration: '0.3 s',
  },
  {
    id: 'data',
    kind: 'read',
    label: 'src/usage.ts',
    detail: '第 12–38 行 · 接口在缺失采样时返回 null。',
    duration: '0.1 s',
  },
  {
    id: 'view',
    kind: 'read',
    label: 'src/UsageChart.tsx',
    detail: '第 54–87 行 · 渲染器用 ?? 0 填充空值。',
    duration: '0.2 s',
  },
  {
    id: 'change',
    kind: 'edit',
    label: '保留缺失采样',
    detail: '− return day.writeMb ?? 0\n+ return day.writeMb',
    duration: '1.7 s',
  },
  { id: 'test', kind: 'run', label: 'pnpm test usage', detail: '已通过 18 项，正在验证跨月断点…' },
]
export function AgentThread({
  title = '检查并修复用量图',
  steps = examples,
  elapsed = 36,
  defaultOpen = true,
  className,
}: AgentThreadProps) {
  const [open, setOpen] = useState(defaultOpen),
    [expanded, setExpanded] = useState<string[]>([])
  const tick = useElapsed(steps.some((step) => !step.duration))
  return (
    <Surface
      data-name="会话内执行步骤"
      material="inset"
      className={cn('grid min-w-0 gap-1 p-2 text-fg [overflow-wrap:anywhere]', className)}
    >
      <button
        type="button"
        data-name="步骤摘要"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(interactive, 'flex flex-wrap items-center gap-2 p-2 text-left')}
      >
        <ChevronRight
          xmlns={undefined}
          size={16}
          className={cn('transition-transform', open && 'rotate-90')}
        />
        <b className="mr-auto">{title}</b>
        {Object.entries(kinds).map(([kind, [Icon, name]]) => {
          const n = steps.filter((s) => s.kind === kind).length
          return (
            n > 0 && (
              <Badge key={kind}>
                <Icon xmlns={undefined} size={13} />
                {name} {n}
              </Badge>
            )
          )
        })}
        <time className="text-[.9em] text-fg-muted tabular-nums">{clock(elapsed + tick)}</time>
      </button>
      {open && (
        <div className="ml-4 grid gap-0.5 border-l border-border pl-2" data-name="步骤列表">
          {steps.map((s) => {
            const [Icon, name] = kinds[s.kind],
              show = expanded.includes(s.id)
            return (
              <div key={s.id} data-name={name + ' · ' + s.label} className="min-w-0">
                <button
                  type="button"
                  aria-expanded={show}
                  className={cn(
                    interactive,
                    'flex w-full items-center gap-2 p-2 text-left',
                    !s.duration && 'text-select-text',
                  )}
                  onClick={() => setExpanded(toggle(expanded, s.id))}
                >
                  <Icon xmlns={undefined} size={15} className="shrink-0" />
                  <span className="mr-auto">{s.label}</span>
                  <small className="shrink-0 tabular-nums">{s.duration ?? '执行中'}</small>
                  <ChevronRight xmlns={undefined} size={14} className={cn('shrink-0', show && 'rotate-90')} />
                </button>
                {show && (
                  <pre
                    className="ml-6 rounded-item bg-subtle p-2 font-mono text-[.88em] whitespace-pre-wrap text-fg-muted"
                    data-name="步骤详情"
                  >
                    {s.detail}
                  </pre>
                )}
              </div>
            )
          })}
          {!steps.length && <p className="p-2 text-fg-muted">暂无步骤</p>}
        </div>
      )}
    </Surface>
  )
}
