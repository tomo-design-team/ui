'use client'
import { useState } from 'react'
import { Badge, Button, Switch, cn } from '@tomo-design/ui'
import { AtSign, BellOff, CheckCheck, Clock3, MessageCircle } from 'lucide-react'
import { Panel, interactive, toggle } from '../shared.js'

const icons = { 提及: AtSign, 评论: MessageCircle, 任务: Clock3 }
const kinds = Object.keys(icons) as Kind[]
const groups = ['今天', '昨天', '更早'] as const
type Kind = keyof typeof icons
interface Notice {
  id: string
  group: (typeof groups)[number]
  type: Kind
  title: string
  detail: string
  time: string
  source?: string
  read?: boolean
}
const demo: Notice[] = [
  {
    id: '1',
    source: '设计系统',
    group: '今天',
    type: '提及',
    title: '林溪在「导航改版」中提到了你',
    detail: '请确认折叠状态下的快捷键提示。',
    time: '14:32',
  },
  {
    id: '2',
    source: '移动端',
    group: '今天',
    type: '任务',
    title: '收到评审邀请',
    detail: '移动端登录页 · 周五前完成',
    time: '10:20',
  },
  {
    id: '3',
    source: '设计系统',
    group: '昨天',
    type: '评论',
    title: '陈舟回复了你的评论',
    detail: '深色模式的对比度已调整，麻烦再看一下。',
    time: '17:52',
  },
  {
    id: '4',
    source: '设计系统',
    group: '昨天',
    type: '任务',
    title: '组件文档已同步',
    detail: '新增 4 个表单示例',
    time: '09:12',
    read: true,
  },
  {
    id: '5',
    source: '数据看板',
    group: '更早',
    type: '评论',
    title: '许安评论了「用量趋势」',
    detail: '建议把 Token 数量和调用次数分开显示。',
    time: '12 月 17 日',
    read: true,
  },
]
export interface NotificationsInboxProps {
  items?: Notice[]
  defaultUnreadOnly?: boolean
  defaultMuted?: Kind[]
  onRead?: (ids: string[]) => void
  onMute?: (kind: Kind, muted: boolean) => void
  className?: string
}
export function NotificationsInbox({
  items = demo,
  defaultUnreadOnly = false,
  defaultMuted = [],
  onRead,
  onMute,
  className,
}: NotificationsInboxProps) {
  const [read, setRead] = useState<string[]>([]),
    [only, setOnly] = useState(defaultUnreadOnly),
    [source, setSource] = useState<string>(),
    [muted, setMuted] = useState(defaultMuted),
    [feedback, setFeedback] = useState('')
  const sources = [...new Set(items.flatMap((n) => (n.source ? [n.source] : [])))]
  const current = source && sources.includes(source) ? source : undefined
  const scoped = current ? items.filter((n) => n.source === current) : items
  const seen = new Set(read)
  const isUnread = (n: Notice) => !n.read && !seen.has(n.id)
  const unread = scoped.filter(isUnread)
  const visible = (only ? unread : scoped).filter((n) => !muted.includes(n.type))
  const hidden = unread.filter((n) => muted.includes(n.type)).length
  const emptyText = !items.length
    ? '暂无通知'
    : only && !unread.length
      ? '没有未读通知'
      : '当前筛选下没有通知'

  function mark(ids: string[], label?: string) {
    setRead((previous) => [...previous, ...ids])
    setFeedback(label ?? (ids.length > 1 ? `已将 ${ids.length} 条通知标为已读` : '已标为已读'))
    onRead?.(ids)
  }

  return (
    <Panel
      name="通知收件箱"
      title="通知"
      className={className}
      extra={
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[.92em]">
            仅未读 <Switch checked={only} onCheckedChange={setOnly} />
          </label>
          <Button
            size="sm"
            variant="secondary"
            disabled={!unread.length}
            onClick={() =>
              mark(
                unread.map((n) => n.id),
                current ? `已将「${current}」全部标为已读` : `已将全部 ${unread.length} 条未读标为已读`,
              )
            }
          >
            <CheckCheck size={15} />
            {current ? '此来源已读' : '全部已读'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-3">
        {sources.length > 0 && (
          <div
            role="group"
            aria-label="通知来源"
            className="flex min-w-0 gap-1 overflow-x-auto p-1 text-[.92em]"
          >
            {[undefined, ...sources].map((item) => (
              <button
                type="button"
                key={item ? 'source-' + item : 'all'}
                aria-pressed={item === current}
                title={item}
                onClick={() => setSource(item)}
                className={cn(
                  interactive,
                  'max-w-full shrink-0 truncate px-2.5 py-1.5 text-fg-muted aria-pressed:bg-select-soft aria-pressed:font-medium aria-pressed:text-select-text',
                )}
              >
                {item ?? '全部来源'}
              </button>
            ))}
          </div>
        )}
        <span role="status" data-name="未读统计" className="text-[.9em] text-fg-muted tabular-nums">
          <b className="font-semibold text-fg">{unread.length}</b> 条未读 · 共 {scoped.length} 条
          {hidden > 0 && '（含 ' + hidden + ' 条静音）'}
        </span>
      </div>
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          data-name="操作反馈"
          className="flex items-center justify-between gap-2 rounded-control bg-subtle px-3 py-2 text-[.88em] text-fg-muted"
        >
          <span>{feedback}</span>
          <button
            type="button"
            className={cn(interactive, 'px-1.5 py-0.5 text-[.92em] text-select-text')}
            onClick={() => setFeedback('')}
          >
            关闭
          </button>
        </div>
      )}
      <div className="grid min-w-0 items-start gap-4 @min-[540px]:grid-cols-[minmax(0,1fr)_12.5em]">
        <div className="grid min-w-0 gap-3" data-name="通知列表">
          {!visible.length && (
            <div role="status" className="grid justify-items-center gap-2 py-6 text-center text-fg-muted">
              <CheckCheck size={22} />
              {emptyText}
              {only && scoped.some((n) => !muted.includes(n.type)) && (
                <Button variant="link" size="sm" onClick={() => setOnly(false)}>
                  查看已读通知
                </Button>
              )}
            </div>
          )}
          {groups.map((day) => {
            const rows = visible.filter((n) => n.group === day)
            const count = rows.filter(isUnread).length
            if (!rows.length) return null
            return (
              <section data-name={day} key={day} className="min-w-0">
                <h4 className="mb-1 flex items-center justify-between gap-2 px-2 text-[.9em] font-medium text-fg-muted">
                  {day}
                  {count > 0 && <span className="tabular-nums">{count} 条未读</span>}
                </h4>
                {rows.map((n) => {
                  const Icon = icons[n.type],
                    fresh = isUnread(n)
                  return (
                    <button
                      type="button"
                      data-name={n.title}
                      key={n.id}
                      disabled={!fresh}
                      aria-label={(fresh ? '标为已读 · ' : '已读 · ') + n.title}
                      className={cn(
                        interactive,
                        'flex w-full items-start gap-2.5 p-2 text-left disabled:cursor-default disabled:hover:bg-transparent',
                      )}
                      onClick={() => mark([n.id])}
                    >
                      <span
                        className={cn(
                          'shrink-0 rounded-full p-2',
                          fresh ? 'bg-select-soft text-select-text' : 'bg-subtle text-fg-muted',
                        )}
                      >
                        <Icon aria-hidden size={16} />
                      </span>
                      <span className="grid min-w-0 flex-1 gap-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className={fresh ? 'font-semibold' : 'text-fg-muted'}>{n.title}</span>
                          {fresh && <span className="mt-2 size-2 shrink-0 rounded-full bg-select" />}
                        </span>
                        <span className="text-[.93em] text-fg-muted">{n.detail}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-fg-muted">
                          <Badge>{n.type}</Badge>
                          {!current && n.source && <span className="text-[.86em]">{n.source}</span>}
                          <span className="ml-auto text-[.86em] tabular-nums">{n.time}</span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </section>
            )
          })}
        </div>
        <section data-name="通知静音设置" className="grid min-w-0 gap-3 rounded-panel bg-subtle p-3">
          <h4 className="flex items-center gap-1.5 text-[.92em] font-medium">
            <BellOff aria-hidden size={15} />
            静音并隐藏
          </h4>
          <div className="grid gap-3 @min-[360px]:grid-cols-3 @min-[540px]:grid-cols-1">
            {kinds.map((k) => {
              const count = items.filter((n) => n.type === k).length
              return (
                <label key={k} className="grid gap-1.5 text-[.91em]">
                  <span className="flex flex-wrap items-center gap-2">
                    {k}
                    <span className="mr-auto text-fg-muted tabular-nums">{count}</span>
                    <Switch
                      aria-label={'静音' + k}
                      checked={muted.includes(k)}
                      onCheckedChange={(v) => {
                        setMuted(toggle(muted, k))
                        setFeedback(v ? `已静音「${k}」通知` : `已恢复「${k}」通知`)
                        onMute?.(k, v)
                      }}
                    />
                  </span>
                  <span aria-hidden className="h-1 overflow-hidden rounded-full bg-track">
                    <span
                      className={cn('block h-full rounded-full bg-select', muted.includes(k) && 'opacity-30')}
                      style={{ width: (items.length ? (count / items.length) * 100 : 0) + '%' }}
                    />
                  </span>
                </label>
              )
            })}
          </div>
          <p className="text-[.86em] text-fg-muted">对所有来源生效，保留未读状态。</p>
        </section>
      </div>
    </Panel>
  )
}
