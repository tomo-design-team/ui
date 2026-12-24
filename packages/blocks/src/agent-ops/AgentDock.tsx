'use client'
import { useState } from 'react'
import { Button, Surface, cn } from '@tomo-design/ui'
import { ChevronDown, Eye, Pause, Play } from 'lucide-react'
import { interactive } from '../shared.js'
import { Ring } from './indicators.js'

export interface DockAgent {
  id: string
  name: string
  task: string
  progress: number
  detail: string
  paused?: boolean
}
export interface AgentDockProps {
  agents?: DockAgent[]
  defaultOpen?: boolean
  onPauseChange?: (id: string, paused: boolean) => void
  onInspect?: (id: string) => void
  className?: string
}
const examples: DockAgent[] = [
  {
    id: 'ui',
    name: 'Builder',
    task: '重绘用量图',
    progress: 78,
    detail: 'src/UsageChart.tsx · 已更新分段绘制逻辑。',
  },
  {
    id: 'qa',
    name: 'Verifier',
    task: '运行回归测试',
    progress: 52,
    detail: 'pnpm test usage · 已通过 13 / 25 项。',
  },
  {
    id: 'docs',
    name: 'Writer',
    task: '补充组件文档',
    progress: 34,
    detail: 'docs/usage.md · 正在添加缺失数据示例。',
  },
]
export function AgentDock({
  agents = examples,
  defaultOpen = false,
  onPauseChange,
  onInspect,
  className,
}: AgentDockProps) {
  const [open, setOpen] = useState(defaultOpen),
    [paused, setPaused] = useState<Record<string, boolean>>({}),
    [detail, inspect] = useState<string>()
  const isPaused = (a: DockAgent) => (Object.hasOwn(paused, a.id) ? paused[a.id] : (a.paused ?? false))
  const running = agents.filter((a) => !isPaused(a) && a.progress < 100)
  return (
    <Surface
      material="floating"
      data-name="后台 Agent 浮窗"
      className={cn(
        'max-w-full p-1 text-fg [overflow-wrap:anywhere]',
        open ? 'w-[26rem]' : 'w-fit rounded-full',
        className,
      )}
    >
      <button
        type="button"
        data-name="后台任务摘要"
        aria-expanded={open}
        className={cn(interactive, 'flex w-full items-center gap-2 rounded-full px-3 py-2')}
        onClick={() => setOpen(!open)}
      >
        <span className="flex -space-x-2" data-name="并行任务进度">
          {running.slice(0, 4).map((a, i) => (
            <Ring
              key={a.id}
              percent={a.progress}
              size={25}
              className={cn(
                'rounded-full bg-solid',
                ['text-select', 'text-success', 'text-warning', 'text-fg-muted'][i],
              )}
            />
          ))}
        </span>
        <b className="mr-auto">{running.length} 个 Agent 运行中</b>
        <ChevronDown
          xmlns={undefined}
          size={15}
          className={cn('transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div data-name="后台任务列表" className="divide-y divide-border-soft px-2 pb-1">
          {agents.map((a) => {
            const stopped = isPaused(a),
              done = a.progress >= 100,
              Icon = stopped ? Play : Pause
            return (
              <section
                key={a.id}
                data-name={a.name + ' · ' + a.task}
                className="flex flex-wrap items-center gap-2 py-2"
              >
                <Ring percent={a.progress} className={stopped ? 'text-fg-muted' : 'text-select'} />
                <div className="mr-auto">
                  <b>
                    {a.name} · {done ? '已完成' : stopped ? '已暂停' : a.progress + '%'}
                  </b>
                  <p className="text-[.88em] text-fg-muted">{a.task}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-expanded={detail === a.id}
                  onClick={() => {
                    inspect(detail === a.id ? undefined : a.id)
                    if (detail !== a.id) onInspect?.(a.id)
                  }}
                >
                  <Eye xmlns={undefined} size={14} />
                  查看
                </Button>
                {!done && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setPaused({ ...paused, [a.id]: !stopped })
                      onPauseChange?.(a.id, !stopped)
                    }}
                  >
                    <Icon xmlns={undefined} size={14} />
                    {stopped ? '恢复' : '暂停'}
                  </Button>
                )}
                {detail === a.id && (
                  <p className="w-full rounded-item bg-subtle p-2 text-[.9em] text-fg-muted">{a.detail}</p>
                )}
              </section>
            )
          })}
          {!agents.length && <p className="p-3 text-fg-muted">暂无后台任务</p>}
        </div>
      )}
    </Surface>
  )
}
