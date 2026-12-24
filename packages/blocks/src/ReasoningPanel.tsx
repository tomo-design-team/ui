'use client'
import { Badge, cn, Surface, useTomoLocale } from '@tomo-design/ui'
import { ChevronDown, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { interactive } from './shared.js'
import type { ReasoningPanelProps } from './index.js'
export function ReasoningPanel({
  durationSeconds = 8,
  thinking = false,
  summary,
  steps,
  defaultOpen = true,
  className,
}: ReasoningPanelProps) {
  const { t } = useTomoLocale()
  const items = steps ?? [
    t('核对写入流量的数据定义', 'Check how write volume is measured'),
    t('检查图表对空值和零值的处理', 'Compare how the chart handles missing values and zeros'),
    t('整理变更范围与回归用例', 'List the changes and regression tests'),
  ]
  const [expanded, set] = useState(defaultOpen)
  return (
    <Surface data-name="思考摘要" className={cn('min-w-0 p-3 text-fg', className)}>
      <button
        type="button"
        data-name="切换思考步骤"
        className={cn(interactive, 'flex w-full items-center gap-2 p-1.5 text-left')}
        aria-expanded={expanded}
        onClick={() => set(!expanded)}
      >
        <Sparkles size={17} className="text-select-text" />
        <b className="mr-auto">{thinking ? t('思考中', 'Thinking') : t('思考摘要', 'Reasoning summary')}</b>
        {thinking && <span className="size-2 animate-pulse rounded-full bg-select" />}
        <Badge>{durationSeconds}{t(' 秒', 's')}</Badge>
        <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} size={15} />
      </button>
      {expanded && (
        <ol data-name="处理步骤" className="grid gap-2 px-2 py-3 text-fg-muted">
          {items.map((s, i) => (
            <li key={i} className="flex items-start gap-2" data-name={'步骤 ' + (i + 1)}>
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-subtle text-[.84em] tabular-nums">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      )}
      <p data-name="摘要" className="px-2 pt-1 pb-1.5 text-[.94em] leading-relaxed text-fg-muted">
        {summary ??
          (thinking
            ? t('正在整理记录…', 'Reviewing the data…')
            : t(
                '已定位到缺失值的处理逻辑，建议保留真实的零值，仅在记录缺失处中断曲线。',
                'The chart treats missing values as zeros. Keep actual zeros and break the line only where data is missing.',
              ))}
      </p>
    </Surface>
  )
}
