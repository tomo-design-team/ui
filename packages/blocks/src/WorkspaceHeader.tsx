'use client'
import { useState } from 'react'
import { Button, IconButton, Kbd, Surface, Dialog, Popover, cn } from '@tomo-design/ui'
import { Plus, Search, Palette } from 'lucide-react'
import type { WorkspaceHeaderProps } from './index.js'
import { AppearancePanel } from './AppearancePanel.js'
import { ConnectApps } from './ConnectApps.js'
import { CommandPaletteBlock } from './CommandPaletteBlock.js'
export function WorkspaceHeader({
  title = '工作台',
  scrolled = false,
  onOpenSearch,
  onOpenAppearance,
  onConnectAgent,
  appearanceContent,
  actions,
  showSearch = true,
  showAppearance = true,
  showConnectAction = true,
  searchPlaceholder = '搜索',
  className,
}: WorkspaceHeaderProps) {
  const [search, setSearch] = useState(false),
    [adding, setAdding] = useState(false)
  const trigger = (
    <IconButton label="外观" data-name="打开外观" onClick={onOpenAppearance}>
      <Palette size={17} />
    </IconButton>
  )
  return (
    <Surface
      data-name="工作区顶栏"
      material={scrolled ? 'floating' : 'regular'}
      className={cn(
        '@container sticky top-2 z-40 flex min-w-0 items-center gap-1 p-2 text-fg',
        scrolled ? 'rounded-full px-3' : 'bg-transparent shadow-none backdrop-filter-none',
        className,
      )}
    >
      <h2 className="mr-auto min-w-0 truncate pl-1 text-[1.24em] font-semibold tracking-tight">{title}</h2>
      {showSearch && (
        <Button
          data-name="全局搜索"
          variant={scrolled ? 'ghost' : 'secondary'}
          aria-label={(searchPlaceholder === '搜索' ? '全局搜索' : searchPlaceholder) + ' ⌘K'}
          className="px-2.5"
          onClick={() => (onOpenSearch ? onOpenSearch() : setSearch(true))}
        >
          <Search size={16} />
          <span className="hidden pr-6 text-fg-muted @min-[500px]:inline">{searchPlaceholder}</span>
          <Kbd className="hidden @min-[500px]:inline-flex">⌘K</Kbd>
        </Button>
      )}
      {showAppearance &&
        (onOpenAppearance && !appearanceContent ? (
          trigger
        ) : (
          <Popover trigger={trigger} className="w-[min(23rem,92vw)] p-0">
            {appearanceContent ?? <AppearancePanel compact />}
          </Popover>
        ))}
      {actions}
      {showConnectAction && (
        <Button
          data-name="接入 Agent"
          className="px-2.5"
          onClick={() => (onConnectAgent ? onConnectAgent() : setAdding(true))}
        >
          <Plus size={15} />
          接入 Agent
        </Button>
      )}
      {showSearch && !onOpenSearch && <CommandPaletteBlock open={search} onOpenChange={setSearch} />}
      {showConnectAction && !onConnectAgent && (
        <Dialog
          open={adding}
          onOpenChange={setAdding}
          trigger={null}
          title="选择客户端"
          className="w-[min(92vw,52rem)]"
        >
          <ConnectApps />
        </Dialog>
      )}
    </Surface>
  )
}
