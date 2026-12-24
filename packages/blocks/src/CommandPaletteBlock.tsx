'use client'
import { useState, useEffect, useId, useRef } from 'react'
import { Button, Dialog, Input, InputGroup, Kbd, Surface, cn, EmptyState } from '@tomo-design/ui'
import { Box, File, CornerDownLeft, Search, Zap } from 'lucide-react'
import type { CommandPaletteBlockProps } from './index.js'
import { demoFiles } from './FileBrowser.js'
import { CLIENT_DIRECTORY } from './clients.js'
import { BLOCK_CATALOG } from './catalog.js'
import { Mark, interactive } from './shared.js'
export function CommandPaletteBlock({
  inline = false,
  open,
  defaultOpen = inline,
  files = demoFiles,
  onOpenChange,
  onSelectCommand,
  className,
}: CommandPaletteBlockProps) {
  const [local, setOpen] = useState(defaultOpen),
    [query, setQuery] = useState(''),
    [index, setIndex] = useState(0),
    [last, setLast] = useState('')
  const isOpen = open ?? local,
    uid = useId(),
    row = useRef<HTMLButtonElement>(null)
  function change(next: boolean) {
    setOpen(next)
    onOpenChange?.(next)
    setIndex(0)
    setQuery('')
  }
  useEffect(() => {
    if (inline) return
    function shortcut(e: KeyboardEvent) {
      if (!e.defaultPrevented && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        change(!isOpen)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })
  const list = [
    ...['workspace', 'connect', 'usage', 'spaces', 'personal'].map((id, i) => ({
      id,
      label: ['打开工作台', '接入 Agent', '查看用量分析', '打开协作空间', '打开个人空间'][i],
      group: '操作',
      terms: 'Action',
    })),
    ...files.map((f) => ({ id: 'file:' + f.id, label: f.name, group: '文件', terms: 'File ' + f.path })),
    ...CLIENT_DIRECTORY.map((c) => ({
      id: 'agent:' + c.id,
      label: c.name,
      group: 'Agent',
      terms: c.aliases.join(' '),
    })),
    ...BLOCK_CATALOG.map((b) => ({
      id: 'block:' + b.slug,
      label: b.name,
      group: 'Block',
      terms: [b.slug, b.description, ...b.keywords].join(' '),
    })),
  ].filter((c) => [c.label, c.group, c.terms].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const active = Math.min(index, list.length - 1)
  useEffect(() => {
    // Only scroll the result list. An inline showcase must not move the host page.
    const option = row.current
    const list = option?.parentElement
    if (!isOpen || !option || !list) return
    const bounds = list.getBoundingClientRect()
    const rect = option.getBoundingClientRect()
    if (rect.top < bounds.top) list.scrollTop += rect.top - bounds.top
    else if (rect.bottom > bounds.bottom) list.scrollTop += rect.bottom - bounds.bottom
  }, [active, query, isOpen])
  function choose(item: (typeof list)[number]) {
    setLast(item.label)
    onSelectCommand?.(item.id)
    change(false)
  }
  const contents = (
    <div
      className="grid min-w-0 gap-3"
      data-name="命令面板"
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape') {
          e.preventDefault()
          change(false)
        } else if (list.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault()
          setIndex((active + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length)
        } else if (e.key === 'Enter' && list[active] && e.target instanceof HTMLInputElement) {
          e.preventDefault()
          choose(list[active])
        }
      }}
    >
      <InputGroup>
        <Search size={18} />
        <Input
          autoFocus={!inline}
          role="combobox"
          aria-label="搜索命令"
          aria-expanded={true}
          aria-controls={uid}
          aria-activedescendant={active >= 0 ? uid + '-' + active : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          placeholder="搜索 Agent、文件、Block 或操作"
        />
        <Kbd>⌘K</Kbd>
      </InputGroup>
      <div id={uid} data-name="搜索结果" role="listbox" className="max-h-80 overflow-y-auto p-1">
        {list.map((c, i) => (
          <button
            type="button"
            data-name={c.label}
            id={uid + '-' + i}
            key={c.id}
            role="option"
            tabIndex={-1}
            ref={i === active ? row : null}
            aria-selected={i === active}
            onClick={() => choose(c)}
            onPointerMove={() => setIndex(i)}
            className={cn(
              interactive,
              'flex w-full items-center gap-3 px-3 py-2.5 text-left aria-selected:bg-select-soft aria-selected:text-select-text',
            )}
          >
            {c.group === 'Agent' ? (
              <Mark name={c.label} />
            ) : c.group === '文件' ? (
              <File size={16} />
            ) : c.group === 'Block' ? (
              <Box size={16} />
            ) : (
              <Zap size={16} />
            )}
            <span className="min-w-0 flex-1 truncate">{c.label}</span>
            <small className="text-fg-subtle">{c.group}</small>
            {i === active && <CornerDownLeft size={14} />}
          </button>
        ))}
        {!list.length && <EmptyState title="没有匹配的命令" />}
      </div>
      <footer data-name="快捷键" className="flex flex-wrap items-center gap-2 text-[.86em] text-fg-muted">
        <Kbd>↑ ↓</Kbd>选择<Kbd>↵</Kbd>执行<Kbd>Esc</Kbd>关闭
      </footer>
    </div>
  )
  const trigger = (
    <Button data-name="打开命令面板" variant="secondary" onClick={() => change(true)}>
      <Search size={16} />
      {last ? '已选择 ' + last : '搜索命令'}
      <Kbd>⌘K</Kbd>
    </Button>
  )
  if (inline)
    return (
      <Surface data-name="内嵌命令面板" material="floating" className={cn('min-w-0 p-4', className)}>
        {isOpen ? contents : trigger}
      </Surface>
    )
  return (
    <>
      {open === undefined && trigger}
      <Dialog
        title="全局搜索"
        trigger={null}
        className={cn('w-[min(92vw,36rem)]', className)}
        open={isOpen}
        onOpenChange={change}
      >
        {contents}
      </Dialog>
    </>
  )
}
