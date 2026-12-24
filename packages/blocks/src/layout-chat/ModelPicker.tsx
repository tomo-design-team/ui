'use client'
import { useState } from 'react'
import { Badge, Button, Progress, Switch, Table, cn } from '@tomo-design/ui'
import { Check, Circle, CircleCheck } from 'lucide-react'
import { Mark, Panel, interactive, toggle } from '../shared.js'

const demo = [
  {
    id: 'atlas',
    name: 'Atlas Pro',
    client: 'Codex',
    context: '256K',
    speed: 72,
    price: '¥12',
    strengths: ['代码', '推理'],
  },
  {
    id: 'nova',
    name: 'Nova Flash',
    client: 'Gemini',
    context: '1M',
    speed: 96,
    price: '¥3',
    strengths: ['长文档', '多模态'],
  },
  {
    id: 'sage',
    name: 'Sage Plus',
    client: 'Claude Code',
    context: '200K',
    speed: 84,
    price: '¥8',
    strengths: ['写作', '分析'],
  },
]
export interface ModelPickerProps {
  models?: typeof demo
  defaultModel?: string
  defaultCompare?: boolean
  onChange?: (id: string) => void
  className?: string
}
export function ModelPicker({
  models = demo,
  defaultModel = models[0]?.id,
  defaultCompare = false,
  onChange,
  className,
}: ModelPickerProps) {
  const [model, setModel] = useState(defaultModel),
    [compare, setCompare] = useState(defaultCompare),
    [ids, setIds] = useState(() => [...new Set([defaultModel, ...models.map((m) => m.id)])].slice(0, 2))
  const chosen = models.filter((m) => ids.includes(m.id))
  function choose(id: string) {
    setModel(id)
    onChange?.(id)
  }
  return (
    <Panel
      title="选择模型"
      name="模型选择与对比"
      className={className}
      extra={
        <label className="flex items-center gap-2">
          对比模型
          <Switch
            checked={compare && models.length > 1}
            disabled={models.length < 2}
            onCheckedChange={(enabled) => {
              if (enabled && !ids.includes(model)) setIds([model, ...ids].slice(0, 3))
              setCompare(enabled)
            }}
          />
        </label>
      }
    >
      {compare && models.length > 1 ? (
        <>
          <div className="flex flex-wrap items-center gap-2" data-name="对比对象">
            {models.map((m) => (
              <Button
                key={m.id}
                size="sm"
                variant={ids.includes(m.id) ? 'accent' : 'outline'}
                aria-pressed={ids.includes(m.id)}
                disabled={ids.includes(m.id) ? chosen.length <= 2 : chosen.length >= 3}
                onClick={() => setIds(toggle(ids, m.id))}
              >
                {ids.includes(m.id) && <Check size={13} />}
                {m.name}
              </Button>
            ))}
            <small className="text-fg-muted">选择 2–3 个模型</small>
          </div>
          <Table
            data-name="模型指标对比"
            className="whitespace-nowrap"
            headers={['指标', ...chosen.map((m) => m.name)]}
            rows={[
              ['上下文', ...chosen.map((m) => m.context)],
              ['速度', ...chosen.map((m) => m.speed + ' Token/s')],
              ['输入价格', ...chosen.map((m) => m.price)],
              ['擅长', ...chosen.map((m) => m.strengths.join(' · '))],
              [
                '使用',
                ...chosen.map((m) => (
                  <Button
                    key={m.id}
                    size="sm"
                    variant={m.id === model ? 'accent' : 'secondary'}
                    aria-pressed={m.id === model}
                    onClick={() => choose(m.id)}
                  >
                    {m.id === model ? '当前模型' : '选用'}
                  </Button>
                )),
              ],
            ]}
          />
        </>
      ) : (
        <div data-name="可用模型" className="grid gap-3 @min-[430px]:grid-cols-2 @min-[640px]:grid-cols-3">
          {models.map((m) => (
            <button
              type="button"
              data-name={m.name}
              key={m.id}
              aria-pressed={m.id === model}
              onClick={() => choose(m.id)}
              className={cn(
                interactive,
                'grid min-w-0 gap-3 rounded-panel border border-border-soft p-3 text-left aria-pressed:bg-select-soft aria-pressed:ring-2 aria-pressed:ring-select',
              )}
            >
              <span className="flex items-center gap-2">
                <Mark name={m.client} />
                <strong className="flex-1">{m.name}</strong>
                {m.id === model ? (
                  <CircleCheck size={18} className="text-select-text" />
                ) : (
                  <Circle size={18} className="text-fg-muted" />
                )}
              </span>
              <span className="flex justify-between gap-1 text-[.9em] text-fg-muted">
                上下文<b className="text-fg">{m.context}</b>
              </span>
              <span className="flex justify-between gap-1 text-[.9em] text-fg-muted">
                速度<b className="text-fg">{m.speed} Token/s</b>
              </span>
              <Progress
                label={m.name + ' 相对速度'}
                value={m.speed}
                max={Math.max(100, ...models.map((v) => v.speed))}
              />
              <span className="flex justify-between gap-1 text-[.9em] text-fg-muted">
                输入价格<b className="text-fg">{m.price}</b>
              </span>
              <span className="flex flex-wrap gap-1">
                {m.strengths.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </span>
            </button>
          ))}
          {!models.length && <p className="text-fg-muted">暂无可用模型</p>}
        </div>
      )}
      <small className="text-fg-muted">每百万输入 Token 计价 · 速度与价格为示例值</small>
    </Panel>
  )
}
