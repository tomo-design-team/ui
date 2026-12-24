'use client'
import { useState, type ReactNode } from 'react'
import { Avatar, Badge, Dialog, IconButton, Kbd, Sheet, Surface, cn } from '@tomo-design/ui'
import {
  Blocks,
  ChevronRight,
  Folder,
  History,
  Inbox,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Star,
} from 'lucide-react'
import { Mark, SearchBox, interactive } from '../shared.js'

const sections = [
  ['最近活动', History],
  ['收件箱', Inbox],
  ['我的收藏', Star],
  ['项目文件', Folder],
] as const
const tasks = [
  ['Codex', '补全工作台的快捷键说明', '产品设计', '刚刚'],
  ['Claude Code', '检查 MCP 的只读权限', '开发工具', '8 分钟前'],
  ['Gemini', '整理访谈记录与待办事项', '用户研究', '25 分钟前'],
  ['VS Code', '更新组件库示例', '设计系统', '1 小时前'],
  ['Codex', '修复移动端导航遮挡', '产品设计', '2 小时前'],
  ['Zed', '同步 API 类型定义', '开发工具', '昨天'],
  ['Gemini', '归档新用户反馈', '用户研究', '昨天'],
  ['Claude Code', '复查深色主题对比度', '设计系统', '周一'],
]
export interface AppShellProps {
  workspace?: string
  defaultCollapsed?: boolean
  onNavigate?: (section: string) => void
  renderContent?: (section: string) => ReactNode
  className?: string
}
export function AppShell({
  workspace = '工作室',
  defaultCollapsed = false,
  onNavigate,
  renderContent,
  className,
}: AppShellProps) {
  const [collapsed, collapse] = useState(defaultCollapsed)
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(0)
  const title = sections[current][0]
  function navigate(index: number) {
    setCurrent(index)
    setDrawer(false)
    setSearch(false)
    setQuery('')
    onNavigate?.(sections[index][0])
  }
  function nav(rail: boolean, filter = '') {
    const items = sections.map(
      ([title, Icon], i) =>
        title.includes(filter.trim()) && (
          <button
            key={title}
            type="button"
            data-name={title}
            title={title}
            aria-label={title}
            aria-current={current === i ? 'page' : undefined}
            onClick={() => navigate(i)}
            className={cn(
              interactive,
              'flex items-center gap-2.5 p-2.5 text-fg-muted aria-[current=page]:bg-select-soft aria-[current=page]:text-select-text',
              rail && 'justify-center',
            )}
          >
            <Icon size={17} />
            {!rail && (
              <>
                {title}
                {i === 1 && <Badge className="ml-auto">3</Badge>}
              </>
            )}
          </button>
        ),
    )
    return (
      <nav data-name="工作区导航" aria-label="工作区导航" className="grid gap-1">
        {items.some(Boolean) ? items : <p className="p-3 text-fg-muted">没有匹配的页面</p>}
      </nav>
    )
  }
  const rows = [tasks, tasks.slice(0, 3), tasks.filter((_, index) => index % 2 === 1), tasks.slice(2)][
    current
  ]
  return (
    <Surface
      data-name="应用框架"
      className={cn('@container flex h-[28rem] min-w-0 overflow-hidden text-fg', className)}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault()
          setSearch(true)
        }
      }}
    >
      <aside
        data-name="桌面侧栏"
        className={cn(
          'hidden shrink-0 flex-col gap-5 border-r border-border-soft bg-subtle p-3 @min-[600px]:flex',
          collapsed ? 'w-16' : 'w-48',
        )}
      >
        <header className={cn('flex items-center gap-2', collapsed && 'flex-col')}>
          <Blocks size={22} className="text-select-text" />
          {!collapsed && <strong className="mr-auto truncate">{workspace}</strong>}
          <IconButton
            size="sm"
            label={collapsed ? '展开侧栏' : '收起侧栏'}
            aria-expanded={!collapsed}
            onClick={() => collapse(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </IconButton>
        </header>
        {nav(collapsed)}
        <div className="mt-auto flex items-center gap-2">
          <Avatar alt="林溪" fallback="林" />
          {!collapsed && (
            <span>
              林溪<small className="block text-fg-muted">产品设计组</small>
            </span>
          )}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header data-name="面包屑与搜索" className="flex items-center gap-2 border-b border-border-soft p-3">
          <Sheet
            title={workspace}
            side="left"
            open={drawer}
            onOpenChange={setDrawer}
            trigger={
              <IconButton label="打开导航" className="@min-[600px]:hidden">
                <Menu size={17} />
              </IconButton>
            }
          >
            {nav(false)}
          </Sheet>
          <span className="truncate text-fg-muted">{workspace}</span>
          <ChevronRight size={14} className="shrink-0 text-fg-muted" />
          <strong className="shrink-0">{title}</strong>
          <Dialog
            title="搜索页面"
            open={search}
            onOpenChange={(open) => {
              setSearch(open)
              setQuery('')
            }}
            trigger={
              <button
                type="button"
                aria-label="搜索页面"
                className={cn(interactive, 'ml-auto flex items-center gap-2 p-2 text-fg-muted')}
              >
                <Search size={16} />
                <span className="hidden @min-[440px]:inline">
                  搜索 <Kbd>⌘K</Kbd>
                </span>
              </button>
            }
          >
            <SearchBox value={query} onChange={setQuery} placeholder="输入页面名称" />
            {nav(false, query)}
          </Dialog>
        </header>
        <section
          key={title}
          data-name="滚动工作区"
          aria-label={title}
          tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto p-4"
        >
          {renderContent ? (
            renderContent(title)
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2">
                <h3 className="text-[1.25em] font-semibold">{title}</h3>
                <Badge>{rows.length}</Badge>
              </div>
              {rows.map(([client, task, project, time]) => (
                <article
                  key={task}
                  data-name={task}
                  className="flex items-center gap-3 border-b border-border-soft py-3 last:border-0"
                >
                  <Mark name={client} />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate font-medium">{task}</b>
                    <small className="text-fg-muted">
                      {project} · {client}
                    </small>
                  </div>
                  <small className="shrink-0 text-fg-muted">{time}</small>
                </article>
              ))}
            </>
          )}
        </section>
      </div>
    </Surface>
  )
}
