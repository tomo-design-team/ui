'use client'
import { useState } from 'react'
import { Badge, Button, Input, SegmentedControl, Surface, Tabs, cn } from '@tomo-design/ui'
import { ArrowDownAZ, ArrowUpAZ, Check, Columns3, LayoutGrid, List, Plus } from 'lucide-react'
import { interactive, toggle } from '../shared.js'
const views = [
  ['列表', List],
  ['看板', Columns3],
  ['网格', LayoutGrid],
] as const
const statuses = ['待开始', '进行中', '已完成']
const demo = [
  { name: '梳理 MCP 接入流程', status: '进行中', mine: true },
  { name: '同步图标库', status: '待开始', mine: false },
  { name: '校验暗色主题', status: '已完成', mine: true },
]
export interface PageHeaderToolbarProps {
  title?: string
  subtitle?: string
  items?: typeof demo
  defaultView?: '列表' | '看板' | '网格'
  onCreate?: (name: string) => void
  onViewChange?: (view: string) => void
  className?: string
}
export function PageHeaderToolbar({
  title = '本周迭代',
  subtitle = '设计系统 · 12 月 21 日至 27 日',
  items = demo,
  defaultView = '列表',
  onViewChange,
  onCreate,
  className,
}: PageHeaderToolbarProps) {
  const [view, setView] = useState<string>(defaultView),
    [density, setDensity] = useState('舒适'),
    [chips, setChips] = useState<string[]>([]),
    [reverse, setReverse] = useState(false),
    [name, setName] = useState<string | null>(null),
    [added, setAdded] = useState<typeof demo>([])
  const visible = [...added, ...items]
    .filter(
      (r) => (!chips.includes('我负责的') || r.mine) && (!chips.includes('未完成') || r.status !== '已完成'),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN') * (reverse ? -1 : 1))
  const board = view === '看板'
  function card(r: (typeof demo)[number], index: number) {
    return (
      <div
        key={index}
        data-name={r.name}
        className={cn(
          'flex flex-wrap gap-2 rounded-item bg-subtle',
          view === '列表' ? 'items-center justify-between' : 'flex-col items-start',
          density === '紧凑' ? 'px-3 py-1.5' : 'p-3',
        )}
      >
        <span className="font-medium">{r.name}</span>
        <Badge variant={r.status === '已完成' ? 'success' : r.status === '进行中' ? 'accent' : 'default'}>
          {board ? (r.mine ? '我' : '陈舟') : r.status}
        </Badge>
      </div>
    )
  }
  return (
    <Surface
      className={cn('@container grid min-w-0 gap-4 p-5 text-fg [overflow-wrap:anywhere]', className)}
      data-name="页面标题与工具栏"
    >
      <header className="flex flex-wrap items-center gap-2" data-name="页面操作">
        <div className="mr-auto">
          <h2 className="text-[1.4em] font-semibold tracking-tight">{title}</h2>
          <p className="text-fg-muted">{subtitle}</p>
        </div>
        <Button variant="secondary" onClick={() => setReverse(!reverse)}>
          {reverse ? <ArrowUpAZ size={16} /> : <ArrowDownAZ size={16} />}
          {reverse ? '名称降序' : '名称升序'}
        </Button>
        <Button onClick={() => setName('')}>
          <Plus size={16} />
          新建任务
        </Button>
      </header>
      {name !== null && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            setAdded([{ name: name.trim(), status: '待开始', mine: true }, ...added])
            onCreate?.(name.trim())
            setName(null)
          }}
        >
          <Input
            autoFocus
            className="min-w-28 flex-1"
            aria-label="任务名称"
            placeholder="任务名称"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button variant="ghost" onClick={() => setName(null)}>
            取消
          </Button>
          <Button type="submit" disabled={!name.trim()}>
            创建
          </Button>
        </form>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3" data-name="视图与密度">
        <Tabs
          label="任务视图"
          value={view}
          onValueChange={(v) => {
            setView(v)
            onViewChange?.(v)
          }}
          items={views.map(([value, Icon]) => ({
            value,
            label: (
              <span className="flex items-center gap-1.5">
                <Icon size={15} />
                {value}
              </span>
            ),
          }))}
        />
        <SegmentedControl
          label="显示密度"
          options={['舒适', '紧凑']}
          value={density}
          onValueChange={setDensity}
        />
      </div>
      <div data-name="任务筛选" className="flex flex-wrap items-center gap-2 text-[.92em]">
        {['我负责的', '未完成'].map((c) => (
          <button
            type="button"
            key={c}
            className={cn(
              interactive,
              'flex items-center gap-1 rounded-full border border-border-soft px-3 py-1 aria-pressed:bg-select-soft aria-pressed:text-select-text',
            )}
            aria-pressed={chips.includes(c)}
            onClick={() => setChips(toggle(chips, c))}
          >
            {chips.includes(c) && <Check size={13} />}
            {c}
          </button>
        ))}
        <span role="status" className="ml-auto text-fg-muted">
          {visible.length} 个任务
        </span>
      </div>
      <div
        data-name={view + '预览'}
        className={cn(
          'grid gap-2',
          view === '网格' && '@min-[360px]:grid-cols-2 @min-[620px]:grid-cols-3',
          board && '@min-[460px]:grid-cols-3',
        )}
      >
        {board
          ? [...new Set([...statuses, ...visible.map((r) => r.status)])].map((s) => (
              <section
                key={s}
                className="grid content-start gap-2 rounded-panel border border-border-soft p-2"
              >
                <b className="px-1 text-[.9em] text-fg-muted">{s}</b>
                {visible.filter((r) => r.status === s).map(card)}
              </section>
            ))
          : visible.map(card)}
      </div>
    </Surface>
  )
}
