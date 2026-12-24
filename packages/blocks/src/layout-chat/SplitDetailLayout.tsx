'use client'
import { useState } from 'react'
import { Avatar, Badge, Button, IconButton, Input, Surface, cn } from '@tomo-design/ui'
import { Check, Send, Undo2 } from 'lucide-react'
import { SearchBox, interactive, toggle } from '../shared.js'

interface RecordItem {
  id: string
  title: string
  owner: string
  project: string
  due: string
  description: string
  done?: boolean
}
const records: RecordItem[] = [
  {
    id: 'UI-128',
    title: '统一表单的错误提示',
    owner: '林溪',
    project: '设计系统',
    due: '今天 18:00',
    description: '在字段下方展示验证失败的原因，用户修正后自动清除提示。',
  },
  {
    id: 'UI-124',
    title: '补充深色模式示例',
    owner: '陈舟',
    project: '组件文档',
    due: '明天 12:00',
    description: '为导航、对话框和菜单补齐深色模式截图。',
  },
  {
    id: 'UI-119',
    title: '工作台的键盘导航',
    owner: '许安',
    project: '工作台',
    due: '12 月 24 日',
    description: '方向键切换记录时，焦点跟随选中项。',
  },
  {
    id: 'UI-106',
    title: '校对 CLI 安装指南',
    owner: '林溪',
    project: '开发工具',
    due: '12 月 20 日',
    description: '核实安装命令、版本要求和常见报错。',
    done: true,
  },
  {
    id: 'UI-102',
    title: '更新空状态插画',
    owner: '陈舟',
    project: '设计系统',
    due: '12 月 19 日',
    description: '适配紧凑布局，保留插画的原始比例。',
    done: true,
  },
]
export interface SplitDetailLayoutProps {
  items?: RecordItem[]
  defaultSelectedId?: string
  onSelect?: (id: string) => void
  onComment?: (id: string, text: string) => void
  onStatusChange?: (id: string, done: boolean) => void
  className?: string
}
export function SplitDetailLayout({
  items = records,
  defaultSelectedId,
  onSelect,
  onComment,
  onStatusChange,
  className,
}: SplitDetailLayoutProps) {
  const [query, filter] = useState('')
  const [id, setId] = useState(defaultSelectedId)
  const [changed, setChanged] = useState<string[]>([])
  const [comments, setComments] = useState<Record<string, string[]>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const visible = items.filter((r) =>
    [r.id, r.title, r.owner, r.project].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const active = visible.find((r) => r.id === id) ?? visible[0]
  const done = (r: RecordItem) => Boolean(r.done) !== changed.includes(r.id)
  function select(next: string) {
    setId(next)
    onSelect?.(next)
  }
  const draft = active ? (drafts[active.id] ?? '') : ''
  return (
    <Surface
      data-name="记录与详情"
      className={cn('@container overflow-hidden text-fg [overflow-wrap:anywhere]', className)}
    >
      <div className="grid @min-[580px]:grid-cols-[36%_1fr]">
        <aside data-name="记录筛选" className="grid min-w-0 content-start gap-3 bg-subtle p-3">
          <SearchBox value={query} onChange={filter} placeholder="搜索编号、标题或负责人" />
          <div
            role="listbox"
            aria-label="记录"
            data-name="记录列表"
            className="grid max-h-44 gap-1 overflow-y-auto p-1 @min-[580px]:max-h-96"
          >
            {visible.map((r, i) => (
              <button
                type="button"
                role="option"
                key={r.id}
                aria-selected={active === r}
                tabIndex={active === r ? 0 : -1}
                className={cn(
                  interactive,
                  'grid min-w-0 gap-1 p-2.5 text-left aria-selected:bg-select-soft aria-selected:text-select-text',
                )}
                onClick={() => select(r.id)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                  e.preventDefault()
                  const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length
                  select(visible[next].id)
                  e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
                }}
              >
                <small className="flex items-center gap-2 text-fg-muted">
                  <span className={cn('size-2 rounded-full', done(r) ? 'bg-success' : 'bg-select')} />
                  {r.id} · {r.owner}
                </small>
                <span className="font-medium">{r.title}</span>
              </button>
            ))}
          </div>
        </aside>
        {active ? (
          <section data-name="记录详情" className="flex min-w-0 flex-col gap-4 p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <code className="text-fg-muted">{active.id}</code>
              <Badge variant={done(active) ? 'success' : 'accent'}>
                {done(active) ? '已完成' : '进行中'}
              </Badge>
            </header>
            <h3 className="text-[1.25em] font-semibold tracking-tight">{active.title}</h3>
            <p className="text-fg-muted">{active.description}</p>
            <dl
              data-name="记录属性"
              className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 border-y border-border-soft py-3 [&_dt]:text-fg-muted"
            >
              <dt>负责人</dt>
              <dd className="flex items-center gap-2">
                <Avatar alt={active.owner} className="size-6" />
                {active.owner}
              </dd>
              <dt>所属项目</dt>
              <dd>{active.project}</dd>
              <dt>截止时间</dt>
              <dd>{active.due}</dd>
            </dl>
            <div data-name="评论" aria-live="polite" className="grid max-h-36 gap-2 overflow-y-auto">
              {comments[active.id]?.map((text, i) => (
                <p key={i} className="rounded-item bg-subtle p-2">
                  <b>我</b>　{text}
                </p>
              ))}
            </div>
            <form
              data-name="评论与状态操作"
              className="mt-auto flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const text = draft.trim()
                if (!text) return
                setComments({ ...comments, [active.id]: [...(comments[active.id] ?? []), text] })
                setDrafts({ ...drafts, [active.id]: '' })
                onComment?.(active.id, text)
              }}
            >
              <Input
                className="min-w-24 flex-1"
                placeholder="添加评论…"
                aria-label="添加评论"
                value={draft}
                onChange={(e) => setDrafts({ ...drafts, [active.id]: e.target.value })}
              />
              <IconButton type="submit" label="发送评论" disabled={!draft.trim()} variant="secondary">
                <Send size={15} />
              </IconButton>
              <Button
                variant="secondary"
                onClick={() => {
                  setChanged(toggle(changed, active.id))
                  onStatusChange?.(active.id, !done(active))
                }}
              >
                {done(active) ? (
                  <>
                    <Undo2 size={15} />
                    重新打开
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    完成
                  </>
                )}
              </Button>
            </form>
          </section>
        ) : (
          <p role="status" className="p-6 text-fg-muted">
            没有匹配的记录
          </p>
        )}
      </div>
    </Surface>
  )
}
