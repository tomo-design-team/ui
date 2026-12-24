'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Avatar, Checkbox, MeterBar, MobileTabBar, Surface, cn, type MobileTabItem } from '@tomo-design/ui'
import { CalendarDays, Layers, LayoutDashboard, ListChecks, Users } from 'lucide-react'
import { WorkspaceSidebar } from './WorkspaceSidebar.js'
import type { WorkspaceSidebarProps } from './index.js'

export interface ResponsiveWorkspaceProps {
  brand?: WorkspaceSidebarProps['brand']
  /** Three to five destinations. Disabled entries are omitted from both navigation surfaces. */
  items?: readonly MobileTabItem[]
  activeKey?: string
  defaultActiveKey?: string
  onNavigate?: (key: string) => void
  renderContent?: (key: string) => ReactNode
  className?: string
}

const destinations = [
  { key: 'overview', label: '概览', icon: <LayoutDashboard size={18} /> },
  { key: 'tasks', label: '任务', icon: <ListChecks size={18} /> },
  { key: 'agenda', label: '日程', icon: <CalendarDays size={18} /> },
  { key: 'team', label: '成员', icon: <Users size={18} /> },
]

export function ResponsiveWorkspace({
  brand,
  items = destinations,
  activeKey,
  defaultActiveKey,
  onNavigate,
  renderContent,
  className,
}: ResponsiveWorkspaceProps) {
  const [local, select] = useState(defaultActiveKey)
  const scroll = useRef<HTMLDivElement>(null)
  // Publish the same reachable destinations on both sides of the breakpoint.
  const available = items.filter((item) => !item.disabled)
  const current = available.find((item) => item.key === (activeKey ?? local)) ?? available[0]
  const selected = current?.key
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
  }, [selected])
  function navigate(key: string) {
    if (activeKey === undefined) select(key)
    onNavigate?.(key)
  }
  const example = items === destinations && !renderContent
  const identity = brand ?? {
    name: example ? '设计小组' : '工作区',
    icon: <Layers size={28} className="shrink-0 rounded-item bg-select-soft p-1 text-select-text" />,
  }
  return (
    <div
      data-name="Responsive Workspace"
      className={cn(
        '@container/workspace flex h-[32rem] min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-frame bg-canvas text-fg',
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 gap-2 p-2 @min-[780px]/workspace:p-3">
        {current && (
          <WorkspaceSidebar
            brand={identity}
            items={available}
            activeKey={selected}
            onNavigate={navigate}
            showShortcuts={false}
            footer={null}
            className="hidden min-h-0 overflow-y-auto @min-[780px]/workspace:flex [&_button]:min-h-[44px] [&_header_strong]:block [&_header_strong]:truncate [&_header_small]:truncate"
          />
        )}
        <div
          data-name="工作区内容"
          ref={scroll}
          role="region"
          aria-label={current?.label ?? identity.name}
          tabIndex={0}
          className="min-w-0 flex-1 overflow-y-auto rounded-panel p-2 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring @min-[780px]/workspace:p-4"
        >
          <header className="mb-4 flex min-w-0 items-center gap-3">
            {identity.icon && <div className="shrink-0 @min-[780px]/workspace:hidden">{identity.icon}</div>}
            <h2 className="min-w-0 truncate text-[1.35em] font-semibold" title={current?.label}>
              {current?.label ?? identity.name}
            </h2>
          </header>
          {current && (example ? <ProjectDemo page={current.key} /> : renderContent?.(current.key))}
        </div>
      </div>
      {current && (
        <MobileTabBar
          label="移动导航"
          className="shrink-0 @min-[780px]/workspace:hidden"
          items={available}
          activeKey={selected}
          onNavigate={navigate}
        />
      )}
    </div>
  )
}

const members = ['夏宁', '陆辰', '沈禾']
const tasks = [
  ['调整首页导航间距', '09:30', members[0]],
  ['核对深色主题对比度', '10:30', members[1]],
  ['校对新手引导文案', '11:00', members[2]],
  ['检查横屏与安全区', '14:00', members[1]],
  ['复测键盘操作', '15:30', members[0]],
  ['整理发布说明', '17:00', members[2]],
]

function ProjectDemo({ page }: { page: string }) {
  const [done, setDone] = useState(() => tasks.map((_, i) => i < 3))
  const count = done.filter(Boolean).length
  const overview = page === 'overview'
  return (
    <div className="grid min-w-0 gap-4 tabular-nums">
      {overview && (
        <Surface data-name="交付进度" className="grid min-w-0 gap-3 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="text-[1.14em]">新版工作台</strong>
            <span className="text-fg-muted">已完成 {count} / {tasks.length}</span>
          </div>
          <MeterBar label="今日进度" value={count} max={tasks.length} />
        </Surface>
      )}
      <Surface data-name="项目计划" className="min-w-0 divide-y divide-border-soft px-4 py-1">
        {page === 'team'
          ? members.map((name) => (
              <div key={name} className="flex min-h-16 items-center gap-3">
                <Avatar fallback={name[0]} />
                <strong>{name}</strong>
                <span className="ml-auto text-fg-muted">
                  {tasks.filter(([, , owner], i) => owner === name && !done[i]).length} 项待办
                </span>
              </div>
            ))
          : tasks.map(([title, time, owner], i) => {
              // The afternoon checklist keeps its order and keyboard focus as items are checked.
              if (overview && i < 3) return null
              if (page === 'agenda')
                return (
                  <div key={title} className="flex min-h-16 items-center gap-3 py-2">
                    <time className="shrink-0 font-medium text-select-text">{time}</time>
                    <span>{title}</span>
                    <small className="ml-auto shrink-0 text-fg-muted">{owner}</small>
                  </div>
                )
              return (
                <label key={title} className="flex min-h-16 cursor-pointer items-center gap-3 py-2">
                  <Checkbox
                    aria-label={title}
                    checked={done[i]}
                    onCheckedChange={(value) =>
                      setDone((prev) => prev.map((v, index) => (index === i ? value : v)))
                    }
                  />
                  <span className={done[i] ? 'text-fg-muted line-through' : 'font-medium'}>{title}</span>
                  <small className="ml-auto shrink-0 text-fg-muted">{time}</small>
                </label>
              )
            })}
        {overview && count === tasks.length && <p className="py-4 text-success-text">今天的任务已全部完成</p>}
      </Surface>
    </div>
  )
}
