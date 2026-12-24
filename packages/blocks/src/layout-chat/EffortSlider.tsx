'use client'
import { useState } from 'react'
import { Badge, Slider, Surface, cn } from '@tomo-design/ui'
import { Clock3, Coins } from 'lucide-react'
import { Panel, interactive } from '../shared.js'
const stops = [
  ['low', '快速回答，适合简单查询。', '1–3', 1],
  ['medium', '适合日常编写和小范围修改。', '4–8', 2],
  ['high', '适合跨文件修改和多步骤推理。', '10–20', 4],
  ['xhigh', '深入分析依赖，复查复杂变更。', '25–45', 8],
  ['max', '为复杂架构决策预留充分的推理时间。', '60–90', 16],
] as const
type Level = (typeof stops)[number][0]
export interface EffortSliderProps {
  defaultValue?: Level
  recommended?: Level
  onValueChange?: (level: Level) => void
  className?: string
}
export function EffortSlider({
  defaultValue = 'high',
  recommended = 'high',
  onValueChange,
  className,
}: EffortSliderProps) {
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      stops.findIndex((s) => s[0] === defaultValue),
    ),
  )
  const [level, description, latency, cost] = stops[index]
  function change(i: number) {
    setIndex(i)
    onValueChange?.(stops[i][0])
  }
  return (
    <Panel
      title="推理强度"
      className={className}
      extra={
        <Badge variant="accent" className="font-mono">
          {level}
        </Badge>
      }
    >
      <p className="text-fg-muted">{description}</p>
      <div data-name="推理档位" className="grid gap-1">
        <div className="mx-[10%]">
          <Slider
            label="推理强度"
            min={0}
            max={4}
            step={1}
            value={index}
            onValueChange={change}
            className="[&_[data-name=Track]]:bg-[linear-gradient(90deg,var(--series-1),var(--select),var(--warning),var(--danger))] [&_[data-name=Fill]]:bg-transparent"
          />
        </div>
        <div className="grid grid-cols-5 items-start">
          {stops.map(([name], i) => (
            <button
              type="button"
              key={name}
              aria-pressed={level === name}
              className={cn(
                interactive,
                'grid justify-items-center gap-1 py-1 text-[clamp(0.68rem,3.2cqw,0.9rem)] text-fg-muted aria-pressed:font-bold aria-pressed:text-select-text',
              )}
              onClick={() => change(i)}
            >
              <span>{name}</span>
              {name === recommended && <Badge variant="accent">推荐</Badge>}
            </button>
          ))}
        </div>
      </div>
      <Surface
        material="inset"
        data-name="预估消耗"
        aria-live="polite"
        className="grid grid-cols-2 divide-x divide-border-soft py-3 text-center tabular-nums"
      >
        <div>
          <span className="flex items-center justify-center gap-1.5 text-[.9em] text-fg-muted">
            <Clock3 size={15} />
            预计延迟
          </span>
          <b className="mt-1 block text-[1.18em]">{latency} 秒</b>
        </div>
        <div>
          <span className="flex items-center justify-center gap-1.5 text-[.9em] text-fg-muted">
            <Coins size={15} />
            预计用量
          </span>
          <b className="mt-1 block text-[1.18em]">{cost} 积分</b>
        </div>
      </Surface>
    </Panel>
  )
}
