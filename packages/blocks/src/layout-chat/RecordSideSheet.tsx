'use client'
import { useState } from 'react'
import { Avatar, Badge, IconButton, Sheet, Surface, Table, cn } from '@tomo-design/ui'
import { ChevronRight, Clock3, X } from 'lucide-react'
import { interactive } from '../shared.js'

const demo = [
  {
    id: 'PR-42',
    title: '新版导航原型',
    owner: '林溪',
    status: '评审中',
    note: '验证紧凑侧栏下的快捷入口与搜索体验。',
    activity: ['14:26　陈舟添加了评审意见', '11:40　林溪提交了交互原型', '昨天　创建记录'],
  },
  {
    id: 'PR-41',
    title: 'Token 命名规范',
    owner: '陈舟',
    status: '已确认',
    note: '基础色板与语义色分层，补全对应关系。',
    activity: ['上午　林溪通过了评审', '昨天　陈舟更新了命名表'],
  },
  {
    id: 'PR-40',
    title: '移动端登录页',
    owner: '许安',
    status: '草稿',
    note: '优先展示常用登录方式，支持键盘自动填充。',
    activity: ['昨天　许安上传了低保真稿', '周一　创建记录'],
  },
  {
    id: 'PR-39',
    title: 'API 用量趋势',
    owner: '周宁',
    status: '评审中',
    note: '缺失数据以断点标识，保留零用量。',
    activity: ['昨天　周宁补充了空数据示例', '周一　提交评审'],
  },
  {
    id: 'PR-38',
    title: '空间成员权限',
    owner: '林溪',
    status: '已确认',
    note: '统一查看者与编辑者的操作范围。',
    activity: ['周一　陈舟通过了评审', '上周　林溪更新权限矩阵'],
  },
]
export interface RecordSideSheetProps {
  items?: typeof demo
  defaultOpenId?: string | null
  inline?: boolean
  onOpenChange?: (id: string | null) => void
  className?: string
}
export function RecordSideSheet({
  items = demo,
  inline = true,
  defaultOpenId = inline ? items[0]?.id : null,
  onOpenChange,
  className,
}: RecordSideSheetProps) {
  const [id, setId] = useState<string | null>(defaultOpenId ?? null)
  const record = items.find((r) => r.id === id)
  function open(next: string | null) {
    setId(next)
    onOpenChange?.(next)
  }
  function status(s: string) {
    return (
      <Badge
        variant={s === '已确认' ? 'success' : s === '评审中' ? 'accent' : 'default'}
        className="whitespace-nowrap"
      >
        {s}
      </Badge>
    )
  }
  const details = record && (
    <div data-name="详情与活动" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <code className="mr-auto text-fg-muted">{record.id}</code>
        {status(record.status)}
      </div>
      <p>{record.note}</p>
      <div className="flex items-center gap-2 text-fg-muted">
        <Avatar alt={record.owner} className="size-7" />
        负责人 · {record.owner}
      </div>
      <section data-name="活动时间线" className="border-t border-border-soft pt-4">
        <h4 className="flex items-center gap-2 font-medium">
          <Clock3 size={15} />
          最近活动
        </h4>
        <ol className="mt-3 ml-1.5 grid gap-3 border-l border-border-soft text-[.92em] text-fg-muted">
          {record.activity.map((text, i) => (
            <li key={i} className="relative pl-4">
              <span className="absolute top-[.5em] -left-1 size-2 rounded-full bg-select" />
              {text}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
  return (
    <Surface
      data-name="记录侧栏"
      className={cn('@container overflow-hidden text-fg [overflow-wrap:anywhere]', className)}
    >
      <div className={cn('grid', inline && record && '@min-[660px]:grid-cols-[1fr_40%]')}>
        <section data-name="评审记录" className="min-w-0 p-3">
          <h3 className="flex items-center gap-2 px-3 py-2 text-[1.12em] font-semibold">
            设计评审 <Badge>{items.length}</Badge>
          </h3>
          <Table headers={['记录', '状态', '负责人']} className="whitespace-nowrap">
            <tbody>
              {items.map((r) => (
                <tr
                  key={r.id}
                  data-name={r.id}
                  className={cn('cursor-pointer', r === record && 'bg-select-soft text-select-text')}
                  onClick={() => open(r.id)}
                >
                  <td>
                    <button
                      type="button"
                      className={cn(interactive, 'flex items-center gap-1.5 text-left')}
                      aria-expanded={r === record}
                    >
                      <span>
                        <small className="block font-mono text-fg-muted">{r.id}</small>
                        {r.title}
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  </td>
                  <td>{status(r.status)}</td>
                  <td>{r.owner}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          {!items.length && <p className="p-3 text-fg-muted">暂无评审记录</p>}
        </section>
        {inline ? (
          record && (
            <aside
              data-name="内联详情侧栏"
              className="grid content-start gap-3 border-border-soft bg-subtle p-4 @min-[660px]:border-l"
            >
              <header className="flex items-center justify-between gap-2">
                <h3 className="text-[1.15em] font-semibold">{record.title}</h3>
                <IconButton label="关闭详情" size="sm" onClick={() => open(null)}>
                  <X size={16} />
                </IconButton>
              </header>
              {details}
            </aside>
          )
        ) : (
          <Sheet
            title={record?.title ?? '记录详情'}
            trigger={null}
            open={!!record}
            onOpenChange={(v) => {
              if (!v) open(null)
            }}
          >
            {details}
          </Sheet>
        )}
      </div>
    </Surface>
  )
}
