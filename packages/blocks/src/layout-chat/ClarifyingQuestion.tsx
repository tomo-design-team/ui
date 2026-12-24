'use client'
import { useState } from 'react'
import { Badge, Button, Input, Kbd, Surface, cn } from '@tomo-design/ui'
import { Check, CircleCheck, PencilLine } from 'lucide-react'
import { interactive } from '../shared.js'

const demo = ['只更新当前页面', '同步整个工作区', '仅生成变更预览', '保留旧版并创建副本']
export interface ClarifyingQuestionProps {
  steps?: string[]
  question?: string
  context?: string
  options?: string[]
  defaultAnswer?: string
  onSubmit?: (answer: string) => void
  className?: string
}
export function ClarifyingQuestion({
  steps = ['检查了 8 个页面', '找到 3 处共用导航'],
  question = '这次调整要应用到哪些页面？',
  context = '工作区里的多个页面共用同一套导航。确认范围后，我再修改布局。',
  options = demo,
  defaultAnswer = '',
  onSubmit,
  className,
}: ClarifyingQuestionProps) {
  const [answer, setAnswer] = useState(defaultAnswer),
    [selected, select] = useState(options.indexOf(defaultAnswer)),
    [custom, setCustom] = useState(options.includes(defaultAnswer) ? '' : defaultAnswer)
  const value = (options[selected] ?? custom).trim()
  return (
    <Surface
      data-name="执行前确认"
      className={cn('grid min-w-0 gap-4 p-4 text-fg [overflow-wrap:anywhere]', className)}
    >
      {answer ? (
        <div data-name="已提交答案" role="status" className="flex flex-wrap items-center gap-2">
          <CircleCheck size={17} className="text-success-text" />
          <span className="text-fg-muted">{question}</span>
          <Badge variant="accent" className="max-w-full">
            {answer}
          </Badge>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setAnswer('')}>
            <PencilLine size={14} />
            编辑
          </Button>
        </div>
      ) : (
        <form
          data-name="澄清问题"
          tabIndex={0}
          aria-label={question}
          className="grid min-w-0 gap-4 rounded-item focus-visible:outline-2 focus-visible:outline-select"
          onKeyDown={(e) => {
            if (
              e.target instanceof HTMLInputElement ||
              e.ctrlKey ||
              e.altKey ||
              e.metaKey ||
              e.nativeEvent.isComposing ||
              !/^([1-4])$/.test(e.key)
            )
              return
            const i = Number(e.key) - 1
            if (i < options.length) {
              e.preventDefault()
              select(i)
            }
          }}
          onSubmit={(e) => {
            e.preventDefault()
            if (!value) return
            setAnswer(value)
            onSubmit?.(value)
          }}
        >
          <div data-name="已完成步骤" className="flex flex-wrap gap-x-4 gap-y-1 text-[.9em] text-fg-muted">
            {steps.map((s, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <Check size={14} className="text-success-text" />
                {s}
              </span>
            ))}
          </div>
          <header className="grid gap-1">
            <h3 className="text-[1.16em] font-semibold tracking-tight">{question}</h3>
            <p className="text-fg-muted">{context}</p>
          </header>
          <div data-name="可选范围" className="grid gap-2">
            {options.map((s, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={selected === i}
                className={cn(
                  interactive,
                  'flex items-center gap-3 border border-border-soft p-2.5 text-left aria-pressed:border-select aria-pressed:bg-select-soft aria-pressed:text-select-text',
                )}
                onClick={() => select(i)}
              >
                <Kbd>{i + 1}</Kbd>
                {s}
                {selected === i && <Check size={16} className="ml-auto shrink-0" />}
              </button>
            ))}
            <Input
              aria-label="自定义回答"
              placeholder="其他，请说明…"
              value={custom}
              onClick={() => select(-1)}
              onChange={(e) => {
                select(-1)
                setCustom(e.target.value)
              }}
            />
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2">
            <small className="text-fg-muted">
              {options.length > 0 && '按 1–' + Math.min(4, options.length) + ' 选择，或输入自己的回答'}
            </small>
            <Button type="submit" disabled={!value}>
              确认并继续
            </Button>
          </footer>
        </form>
      )}
    </Surface>
  )
}
