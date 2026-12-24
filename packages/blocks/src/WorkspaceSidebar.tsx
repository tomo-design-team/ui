'use client'
import { useState, type ReactNode } from 'react'
import { Avatar, IconButton, Surface, cn } from '@tomo-design/ui'
import {
  Blocks,
  ChartNoAxesCombined,
  ChevronsUpDown,
  Folder,
  FolderHeart,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Users,
} from 'lucide-react'
import type { WorkspaceSidebarProps } from './index.js'
import { interactive } from './shared.js'
const nav = [
  ['workspace', '工作台', LayoutDashboard],
  ['connect', '接入 Agent', Plug],
  ['usage', '用量分析', ChartNoAxesCombined],
  ['personal', '个人空间', FolderHeart],
  ['spaces', '协作空间', Users],
] as const
export function WorkspaceSidebar({
  brand,
  items,
  footer,
  showShortcuts = true,
  activeKey,
  collapsed,
  onToggleCollapse,
  onNavigate,
  shortcuts = ['产品设计', '品牌资产'],
  className,
}: WorkspaceSidebarProps) {
  const [local, toggle] = useState(false),
    [current, set] = useState(items?.[0]?.key ?? 'workspace'),
    [account, show] = useState(false)
  const rail = collapsed ?? local
  function item(key: string, label: string, icon?: ReactNode, badge?: ReactNode) {
    return (
      <button
        type="button"
        key={key}
        title={label}
        data-name={label}
        aria-label={label}
        aria-current={(activeKey ?? current) === key ? 'page' : undefined}
        className={cn(
          interactive,
          'flex w-full items-center gap-3 px-3 py-2.5 text-left font-medium text-fg-muted aria-[current=page]:bg-select-soft aria-[current=page]:text-select-text',
          rail && 'justify-center px-1',
        )}
        onClick={() => {
          set(key)
          show(false)
          onNavigate?.(key)
        }}
      >
        {icon ?? (rail && <span aria-hidden="true">{label.slice(0, 1)}</span>)}
        {!rail && <span className="truncate">{label}</span>}
        {!rail && badge != null && <span className="ml-auto">{badge}</span>}
      </button>
    )
  }
  return (
    <Surface
      data-name="工作区侧栏"
      className={cn(
        'flex min-h-[30rem] max-w-full shrink-0 flex-col gap-5 p-3 text-fg [[data-look=studio]_&]:bg-transparent [[data-look=studio]_&]:shadow-none [[data-look=standard]_&]:border [[data-look=standard]_&]:border-border [[data-look=standard]_&]:shadow-none',
        rail ? 'w-16' : 'w-[14rem]',
        className,
      )}
    >
      <header
        data-name={brand?.name ?? 'Agent OSS'}
        className={cn('flex items-center justify-between gap-2 py-1', rail ? 'flex-col' : 'pl-2')}
      >
        {brand ? (
          <div className="flex min-w-0 items-center gap-2" title={brand.name}>
            {brand.icon ?? (rail && <strong>{brand.name.slice(0, 1)}</strong>)}
            {!rail && (
              <div className="min-w-0">
                <strong className="block truncate text-[1.1em] tracking-tight">{brand.name}</strong>
                {brand.subtitle && <small className="block truncate text-fg-muted">{brand.subtitle}</small>}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Blocks className="rounded-item bg-inverse p-1.5 text-inverse-fg" size={32} />
            {!rail && <strong className="text-[1.1em] tracking-tight">Agent OSS</strong>}
          </div>
        )}
        <IconButton
          size="sm"
          label={rail ? '展开侧栏' : '收起侧栏'}
          onClick={() => {
            toggle(!rail)
            onToggleCollapse?.()
          }}
        >
          {rail ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </IconButton>
      </header>
      <nav data-name="主导航" aria-label="工作区" className="grid gap-1">
        {items
          ? items.map(({ key, label, icon, badge }) => item(key, label, icon, badge))
          : nav.map(([key, label, Icon]) => item(key, label, <Icon size={17} className="shrink-0" />))}
      </nav>
      {showShortcuts && !!shortcuts.length && (
        <nav data-name="快捷访问" className="grid min-h-0 gap-1 overflow-y-auto">
          {!rail && <b className="px-3 text-[.83em] font-medium text-fg-subtle">快捷访问</b>}
          {shortcuts.map((s) => item('space:' + s, s, <Folder size={17} className="shrink-0" />))}
        </nav>
      )}
      {footer !== undefined ? (
        <footer data-name="侧栏页脚" className="mt-auto">
          {footer}
        </footer>
      ) : (
        <footer data-name="账户" className="relative mt-auto">
          {account && (
            <Surface
              material="floating"
              data-name="账户详情"
              className="absolute bottom-full left-0 z-20 mb-2 w-48 p-3"
            >
              <b>林溪</b>
              <p className="text-fg-muted">个人账户 · 免费版</p>
              {item('personal', '打开个人空间', <FolderHeart size={17} className="shrink-0" />)}
            </Surface>
          )}
          <button
            type="button"
            data-name="账户菜单"
            aria-label="账户菜单"
            aria-expanded={account}
            className={cn(
              interactive,
              'flex w-full items-center gap-2 py-2 text-left',
              rail ? 'justify-center' : 'px-2',
            )}
            onClick={() => show(!account)}
          >
            <Avatar alt="林溪" fallback="林" />
            {!rail && (
              <>
                <span className="flex-1 font-medium">
                  林溪<small className="block text-fg-muted">个人账户</small>
                </span>
                <ChevronsUpDown size={15} />
              </>
            )}
          </button>
        </footer>
      )}
    </Surface>
  )
}
