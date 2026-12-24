'use client'
import { useState } from 'react'
import { Badge, Button, Surface, cn } from '@tomo-design/ui'
import { Check, CircleCheck, Files, X } from 'lucide-react'
import { Mark, Panel } from '../shared.js'

export interface ParallelAttempt {
  id: string
  agent: string
  strategy: string
  steps: string[]
  completed: number
  files: number
  added: number
  removed: number
  passed: number
  tests: number
  cost: number
}
export interface ParallelAttemptsProps {
  title?: string
  attempts?: ParallelAttempt[]
  onAdopt?: (id: string) => void
  className?: string
}
const stages = ['分析', '编码', '测试', '复核']
const examples: ParallelAttempt[] = [
  {
    id: 'split',
    agent: 'Codex CLI',
    strategy: '按有效区间拆分折线',
    steps: stages,
    completed: 4,
    files: 2,
    added: 28,
    removed: 9,
    passed: 24,
    tests: 24,
    cost: 0.14,
  },
  {
    id: 'path',
    agent: 'Claude Code',
    strategy: '在空值处重启 SVG 路径',
    steps: stages,
    completed: 4,
    files: 3,
    added: 41,
    removed: 16,
    passed: 24,
    tests: 24,
    cost: 0.19,
  },
  {
    id: 'mask',
    agent: 'Gemini CLI',
    strategy: '用遮罩隐藏缺失点',
    steps: stages,
    completed: 3,
    files: 4,
    added: 52,
    removed: 12,
    passed: 22,
    tests: 24,
    cost: 0.11,
  },
]
export function ParallelAttempts({
  title = '并行方案 · 用量图断点',
  attempts = examples,
  onAdopt,
  className,
}: ParallelAttemptsProps) {
  const [selected, setSelected] = useState<string>()
  const [compare, setCompare] = useState(false)
  const adopted = attempts.find((a) => a.id === selected)
  return (
    <Panel
      title={title}
      className={className}
      extra={
        adopted ? (
          <Button size="sm" variant="ghost" aria-expanded={compare} onClick={() => setCompare(!compare)}>
            {compare ? '收起其他方案' : '查看其他方案'}
          </Button>
        ) : (
          <Badge>{attempts.length} 个方案</Badge>
        )
      }
    >
      <div
        data-name="并行方案对比"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3"
      >
        {(adopted && !compare ? [adopted] : attempts).map((a) => {
          const ready = a.completed >= a.steps.length,
            ok = a.passed === a.tests
          return (
            <Surface
              key={a.id}
              material="inset"
              data-name={a.agent + ' · 方案'}
              className={cn('flex min-w-0 flex-col gap-3 p-3', adopted === a && 'ring-1 ring-select')}
            >
              <div className="flex items-center gap-2">
                <Mark name={a.agent} />
                <b>{a.agent}</b>
              </div>
              <p className="grow">{a.strategy}</p>
              <div data-name="阶段进度" className="flex gap-1 text-[.83em] text-fg-muted">
                {a.steps.map((s, i) => (
                  <span key={i} className="flex-1 text-center">
                    <span
                      className={cn(
                        'mb-1 block h-1 rounded-full',
                        i < a.completed ? 'bg-select' : 'bg-track',
                      )}
                    />
                    {s}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <Files xmlns={undefined} size={15} />
                {a.files} 个文件<span className="ml-auto text-success-text">+{a.added}</span>
                <span className="text-danger-text">−{a.removed}</span>
              </div>
              <div className="flex items-center gap-1 tabular-nums">
                {ok ? (
                  <CircleCheck xmlns={undefined} className="text-success-text" size={15} />
                ) : (
                  <X xmlns={undefined} className="text-danger-text" size={15} />
                )}
                测试 {a.passed}/{a.tests}
                <span className="ml-auto text-fg-muted">{'$' + a.cost.toFixed(2)}</span>
              </div>
              {adopted === a ? (
                <Badge variant="success" className="self-start">
                  <Check xmlns={undefined} size={14} />
                  已采纳
                </Badge>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!ready || !ok}
                  onClick={() => {
                    setSelected(a.id)
                    setCompare(false)
                    onAdopt?.(a.id)
                  }}
                >
                  {!ok ? '测试未通过' : ready ? '采纳此方案' : '复核中'}
                </Button>
              )}
            </Surface>
          )
        })}
        {!attempts.length && <p className="text-fg-muted">暂无可比较的方案</p>}
      </div>
    </Panel>
  )
}
