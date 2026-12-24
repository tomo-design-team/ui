'use client'
import { useId, useState, useEffect } from 'react'
import { Badge, Button, Textarea, cn } from '@tomo-design/ui'
import { Check, Play, Plus, Square } from 'lucide-react'
import { Panel, interactive } from '../shared.js'
import { clock, Ring } from './indicators.js'

export interface HumanCheckpointProps {
  title?: string
  completed?: string[]
  choices?: string[]
  seconds?: number
  onContinue?: (choice: string, note: string) => void
  onStop?: () => void
  onExtend?: (seconds: number) => void
  className?: string
}
const options = ['仅写入当前工作区', '另存为独立副本', '只生成 diff，暂不写入']
export function HumanCheckpoint({
  title = '需要确认写入方式',
  completed = ['完成 2 个文件的修改', '24 项测试全部通过'],
  choices = options,
  seconds = 264,
  onContinue,
  onStop,
  onExtend,
  className,
}: HumanCheckpointProps) {
  const name = useId()
  const [choice, choose] = useState(choices[0]),
    [note, setNote] = useState(''),
    [budget, setBudget] = useState(() => Math.max(0, seconds)),
    [result, setResult] = useState('')
  const [remaining, setRemaining] = useState(budget)
  const expired = remaining <= 0
  useEffect(() => {
    if (result || expired) return
    const deadline = Date.now() + remaining * 1000
    const timer = setInterval(
      () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      1000,
    )
    return () => clearInterval(timer)
  }, [budget, result, expired])
  const active = choices.includes(choice) ? choice : choices[0]
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <Badge variant={result ? 'default' : 'warning'}>
          {result || (!remaining ? '已超时' : '等待人工确认')}
        </Badge>
      }
    >
      <div data-name="已完成的操作" className="grid gap-1.5">
        {completed.map((text, i) => (
          <div className="flex items-center gap-2 text-fg-muted" key={i}>
            <Check xmlns={undefined} size={15} className="shrink-0 text-success-text" />
            {text}
          </div>
        ))}
      </div>
      {result ? (
        <p role="status" className="rounded-panel bg-subtle p-3">
          {result}
          {result === '已继续执行' && ' · ' + active}
          {note.trim() && ' · ' + note.trim()}
        </p>
      ) : (
        <>
          <fieldset data-name="执行决策" className="grid min-w-0 gap-1">
            <legend className="mb-2 font-medium">下一步如何处理？</legend>
            {choices.map((option) => (
              <label
                key={option}
                className={cn(
                  interactive,
                  'flex items-center gap-2.5 border px-3 py-2.5',
                  active === option
                    ? 'border-select-line bg-select-soft text-select-text'
                    : 'border-border-soft',
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={option}
                  checked={active === option}
                  onChange={() => choose(option)}
                  className="accent-select"
                />
                {option}
              </label>
            ))}
          </fieldset>
          <Textarea
            aria-label="执行备注"
            placeholder="补充说明（选填）"
            className="min-h-16"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <footer className="flex flex-wrap items-center gap-2 border-t border-border-soft pt-3">
            <div
              data-name="确认倒计时"
              className={cn(
                'flex items-center gap-2 tabular-nums',
                remaining < 60 ? 'text-danger-text' : 'text-select-text',
              )}
            >
              <Ring percent={budget ? (100 * remaining) / budget : 0} />
              <time role="timer">{clock(remaining)}</time>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="mr-auto"
              aria-label="+5 分钟"
              onClick={() => {
                setBudget((b) => b + 300)
                setRemaining((r) => r + 300)
                onExtend?.(300)
              }}
            >
              <Plus xmlns={undefined} size={14} />5 分钟
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setResult('已停止')
                onStop?.()
              }}
            >
              <Square xmlns={undefined} size={13} />
              停止
            </Button>
            <Button
              size="sm"
              disabled={!active || !remaining}
              onClick={() => {
                setResult('已继续执行')
                onContinue?.(active, note.trim())
              }}
            >
              <Play xmlns={undefined} size={14} />
              继续执行
            </Button>
          </footer>
          {!remaining && (
            <p role="status" className="text-danger-text">
              已超时，任务保持暂停。请延长时间或停止。
            </p>
          )}
        </>
      )}
    </Panel>
  )
}
