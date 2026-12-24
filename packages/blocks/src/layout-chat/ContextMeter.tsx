'use client'
import { useState } from 'react'
import { useTomoMotion } from '@tomo-design/motion'
import { Badge, Button, cn } from '@tomo-design/ui'
import { Minimize2, RotateCcw } from 'lucide-react'
import { Panel } from '../shared.js'
const parts = [
  ['system', '系统提示'],
  ['files', '文件'],
  ['chat', '对话'],
  ['tools', '工具输出'],
] as const
type Usage = Record<(typeof parts)[number][0], number>
const demo = { system: 8400, files: 46500, chat: 34200, tools: 18420 }
const format = (n: number) => n.toLocaleString('zh-CN')
export interface ContextMeterProps {
  capacity?: number
  usage?: Usage
  onCompact?: (usage: Usage) => void
  className?: string
}
export function ContextMeter({ capacity = 128000, usage = demo, onCompact, className }: ContextMeterProps) {
  const [compact, setCompact] = useState(false)
  const { reduced } = useTomoMotion()
  const limit = Math.max(1, capacity)
  const compressed = { ...usage, chat: Math.floor(usage.chat * 0.3), tools: Math.floor(usage.tools * 0.15) }
  const current = compact ? compressed : usage
  const total = parts.reduce((sum, [key]) => sum + current[key], 0)
  const saved = usage.chat + usage.tools - compressed.chat - compressed.tools
  const percent = (total / limit) * 100
  const tone = percent >= 95 ? 'danger' : percent >= 80 ? 'warning' : 'accent'
  const color = tone === 'danger' ? 'var(--danger)' : tone === 'warning' ? 'var(--warning)' : 'var(--select)'
  return (
    <Panel
      title="上下文窗口"
      className={className}
      extra={
        <Badge variant={tone}>
          {tone === 'danger' ? '即将用尽' : tone === 'warning' ? '建议压缩' : '空间充足'}
        </Badge>
      }
    >
      <div data-name="上下文占用" className="grid items-center gap-5 @min-[440px]:grid-cols-[9rem_1fr]">
        <div className="relative mx-auto size-36">
          <svg
            data-name="用量环"
            role="img"
            aria-label={'上下文占用 ' + percent.toFixed(1) + '%'}
            width="100%"
            height="100%"
            viewBox="0 0 120 120"
            fill="none"
            strokeWidth="9"
          >
            <circle cx="60" cy="60" r="52" stroke="var(--muted)" />
            <circle
              cx="60"
              cy="60"
              r="52"
              stroke={color}
              pathLength="100"
              strokeDasharray={Math.max(0, Math.min(100, percent)) + ' 100'}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              className={cn(!reduced && 'transition-[stroke-dasharray] duration-(--motion-reveal)')}
            />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <b className="text-[1.6em] tracking-tight tabular-nums">{Number(percent.toFixed(1))}%</b>
            <small className="text-fg-muted">已用 Token</small>
          </div>
        </div>
        <dl data-name="上下文来源" className="grid min-w-0 gap-3">
          {parts.map(([key, label], i) => (
            <div key={key} className="grid grid-cols-2 items-center gap-1.5">
              <dt>{label}</dt>
              <dd className="text-right text-fg-muted tabular-nums">{format(current[key])}</dd>
              <dd aria-hidden="true" className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: 'var(--series-' + (i + 1) + ')',
                    width: Math.min(100, (current[key] / Math.max(1, total)) * 100) + '%',
                  }}
                />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <footer
        data-name="压缩上下文"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-3"
      >
        <div role="status" className="tabular-nums">
          <b>{format(total)}</b>
          <span className="text-fg-muted"> / {format(limit)} Token</span>
          {compact && <small className="block text-success-text">已释放 {format(saved)} Token</small>}
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={saved <= 0}
          onClick={() => {
            setCompact(!compact)
            if (!compact) onCompact?.(compressed)
          }}
        >
          {compact ? (
            <>
              <RotateCcw size={15} />
              还原
            </>
          ) : (
            <>
              <Minimize2 size={15} />
              模拟压缩
            </>
          )}
        </Button>
      </footer>
    </Panel>
  )
}
