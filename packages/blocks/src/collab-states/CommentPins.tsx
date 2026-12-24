'use client'
import { useState } from 'react'
import { Avatar, Button, IconButton, Input, Surface, Switch, cn } from '@tomo-design/ui'
import { Check, CircleCheck, MapPin, Send, X } from 'lucide-react'
import { interactive, Panel } from '../shared.js'

interface Thread {
  id: number
  x: number
  y: number
  resolved?: boolean
  messages: { author: string; body: string; time: string }[]
}
export interface CommentPinsProps {
  initialThreads?: Thread[]
  defaultShowResolved?: boolean
  onReply?: (id: number, body: string) => void
  onResolve?: (id: number, resolved: boolean) => void
  className?: string
}
const threads: Thread[] = [
  {
    id: 1,
    x: 73,
    y: 34,
    messages: [
      { author: '林一', time: '14:26', body: '首屏能看到路线总长吗？方便大家安排时间。' },
      { author: '乔安', time: '14:31', body: '放在标题下，和步行时长并排。' },
    ],
  },
  {
    id: 2,
    x: 23,
    y: 71,
    messages: [{ author: '沈舟', time: '14:32', body: '从美术馆南门出发，记得更新集合点。' }],
  },
  {
    id: 3,
    x: 85,
    y: 80,
    resolved: true,
    messages: [{ author: '乔安', time: '13:05', body: '已补上最后一站的地址。' }],
  },
]
export function CommentPins({
  initialThreads = threads,
  defaultShowResolved = true,
  onReply,
  onResolve,
  className,
}: CommentPinsProps) {
  const [items, setItems] = useState(initialThreads)
  const [show, setShow] = useState(defaultShowResolved)
  const [selected, select] = useState<number | undefined>(
    initialThreads.find((t) => !t.resolved || defaultShowResolved)?.id,
  )
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const visible = items.filter((t) => show || !t.resolved)
  const active = visible.find((t) => t.id === selected)
  const draft = active ? (drafts[active.id] ?? '') : ''
  function update(thread: Thread) {
    setItems(items.map((t) => (t.id === thread.id ? thread : t)))
  }
  return (
    <Panel
      title={'画布评论 · ' + items.filter((t) => !t.resolved).length + ' 条待处理'}
      name="画布评论"
      className={className}
      extra={
        <label className="flex items-center gap-2 text-[.9em] text-fg-muted">
          显示已解决
          <Switch
            checked={show}
            onCheckedChange={(v) => {
              setShow(v)
              if (!v && active?.resolved) select(undefined)
            }}
          />
        </label>
      }
    >
      <div className={cn('grid gap-3', active && '@min-[590px]:grid-cols-[1.2fr_1fr]')}>
        <Surface
          data-name="路线画板"
          material="inset"
          className="relative grid min-h-72 place-items-center p-5"
          style={{
            backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        >
          <Surface material="solid" className="w-full max-w-72 overflow-hidden" data-name="周末漫游 · 详情页">
            <div className="bg-select-soft p-4 pb-0">
              <p className="text-[.8em] tracking-widest text-select-text">城市漫游 / 03</p>
              <strong className="text-[1.5em] tracking-tight">沿江散步指南</strong>
              <svg viewBox="0 0 260 92" className="w-full" aria-hidden="true">
                <path fill="var(--series-3)" opacity=".26" d="M0 78Q80 -35 143 55T260 20V92H0Z" />
                <path fill="var(--series-1)" opacity=".35" d="M0 45Q86 122 161 49T260 43V92H0Z" />
                <path
                  d="M28 64C88 1 110 79 155 50S196 33 224 30"
                  stroke="var(--fg)"
                  strokeWidth="2"
                  strokeDasharray="4 5"
                  fill="none"
                />
                <circle cx="28" cy="64" r="5" fill="var(--fg)" />
                <circle cx="224" cy="30" r="5" fill="var(--fg)" />
              </svg>
            </div>
            <div className="flex items-center gap-2 p-4 text-[.9em]">
              <MapPin size={16} />
              美术馆 → 江滨书店
            </div>
          </Surface>
          {visible.map((t) => (
            <button
              key={t.id}
              type="button"
              data-name={'评论标记 ' + t.id}
              aria-label={'评论 ' + t.id + (t.resolved ? ' 已解决' : '')}
              aria-expanded={selected === t.id}
              className={cn(
                interactive,
                'absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full rounded-bl-sm font-semibold shadow-[var(--shadow-control)] ring-2 ring-solid',
                t.resolved
                  ? 'bg-success-soft text-success-text hover:bg-success-soft'
                  : 'bg-select text-primary-foreground hover:bg-select',
                selected === t.id && 'outline-2 outline-offset-2 outline-select',
              )}
              style={{ left: t.x + '%', top: t.y + '%' }}
              onClick={() => select(selected === t.id ? undefined : t.id)}
            >
              {t.resolved ? <Check size={16} /> : t.id}
            </button>
          ))}
        </Surface>
        {active && (
          <Surface material="floating" data-name="评论对话" className="flex min-w-0 flex-col gap-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <b>评论 #{active.id}</b>
              <IconButton label="关闭评论" size="sm" onClick={() => select(undefined)}>
                <X size={15} />
              </IconButton>
            </div>
            <div className="grid gap-3" aria-live="polite">
              {active.messages.map((m, i) => (
                <div key={i} className="flex gap-2" data-name={m.author + ' 的留言'}>
                  <Avatar className="size-7" fallback={m.author.slice(0, 1)} />
                  <div>
                    <span className="font-medium">{m.author}</span>{' '}
                    <small className="text-fg-muted">{m.time}</small>
                    <p className="mt-1 text-[.94em]">{m.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-auto grid gap-2">
              {!active.resolved && (
                <form
                  className="flex min-w-0 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const body = draft.trim()
                    if (!body) return
                    update({
                      ...active,
                      messages: [...active.messages, { author: '你', body, time: '刚刚' }],
                    })
                    setDrafts({ ...drafts, [active.id]: '' })
                    onReply?.(active.id, body)
                  }}
                >
                  <Input
                    className="min-w-0"
                    aria-label="回复评论"
                    placeholder="写下回复…"
                    value={draft}
                    onChange={(e) => setDrafts({ ...drafts, [active.id]: e.target.value })}
                  />
                  <IconButton type="submit" variant="primary" disabled={!draft.trim()} label="发送回复">
                    <Send size={15} />
                  </IconButton>
                </form>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  update({ ...active, resolved: !active.resolved })
                  if (!show) select(undefined)
                  onResolve?.(active.id, !active.resolved)
                }}
              >
                <CircleCheck size={15} />
                {active.resolved ? '重新打开' : '标记已解决'}
              </Button>
            </div>
          </Surface>
        )}
      </div>
    </Panel>
  )
}
