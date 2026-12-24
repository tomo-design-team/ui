'use client'
import { useId, useRef, useState } from 'react'
import { Avatar, Badge, IconButton, Input, Kbd, Surface, cn } from '@tomo-design/ui'
import { ArrowUp, AtSign, Slash, X } from 'lucide-react'
import { Mark, interactive } from '../shared.js'

interface Target {
  kind: 'Agent' | '成员' | '命令'
  name: string
  description: string
}
const demo: Target[] = [
  { kind: 'Agent', name: 'Codex', description: '代码审查与实现' },
  { kind: 'Agent', name: 'Claude Code', description: '分析代码库' },
  { kind: '成员', name: '林溪', description: '产品设计' },
  { kind: '成员', name: '陈舟', description: '前端开发' },
  { kind: '命令', name: 'review', description: '审查当前改动' },
  { kind: '命令', name: 'plan', description: '拆分实施步骤' },
  { kind: '命令', name: 'summarize', description: '提取讨论要点' },
]
export interface MentionPromptProps {
  items?: Target[]
  defaultValue?: string
  onSend?: (text: string, targets: Target[]) => void
  className?: string
}
export function MentionPrompt({
  items = demo,
  defaultValue = '请检查导航改动 @',
  onSend,
  className,
}: MentionPromptProps) {
  const [text, setText] = useState(defaultValue),
    [caret, setCaret] = useState(defaultValue.length),
    [active, setActive] = useState(0),
    [closed, setClosed] = useState(false),
    [picked, setPicked] = useState<Target[]>([]),
    [sent, setSent] = useState('')
  const input = useRef<HTMLInputElement>(null),
    listId = useId()
  const match = text.slice(0, caret).match(/(?:^|[\s\p{Script=Han}，。！？：])([@/])([^\s@/]*)$/u)
  const open = !!match && !closed
  const options = items.filter(
    (t) =>
      (t.kind === '命令') === (match?.[1] === '/') &&
      (t.name + ' ' + t.description).toLowerCase().includes(match?.[2].toLowerCase() ?? ''),
  )
  const index = active < options.length ? active : 0
  function change(value: string, position: number) {
    setText(value)
    setCaret(position)
    setActive(0)
    setClosed(false)
    setSent('')
  }
  function focus(position: number) {
    input.current?.focus()
    requestAnimationFrame(() => input.current?.setSelectionRange(position, position))
  }
  function pick(t: Target) {
    if (!match) return
    const start = caret - match[2].length - 1
    change(text.slice(0, start) + text.slice(caret), start)
    setClosed(true)
    if (!picked.includes(t)) setPicked([...picked, t])
    focus(start)
  }
  function trigger(symbol: string) {
    const position = input.current?.selectionStart ?? text.length
    const start = match ? caret - match[2].length - 1 : position
    const prefix = text.slice(0, start)
    const next = prefix + (prefix && !/\s$/.test(prefix) ? ' ' : '') + symbol
    change(next + text.slice(match ? caret : position), next.length)
    focus(next.length)
  }
  function label(t: Target) {
    return (t.kind === '命令' ? '/' : '@') + t.name
  }
  return (
    <Surface data-name="提及与命令" className={cn('grid min-w-0 gap-3 p-4 text-fg', className)}>
      <div data-name="已选对象" className="flex flex-wrap items-center gap-2">
        {picked.map((t, i) => (
          <Badge key={i} variant="accent">
            {label(t)}
            <IconButton
              size="sm"
              label={'移除 ' + label(t)}
              onClick={() => setPicked(picked.filter((v) => v !== t))}
            >
              <X size={12} />
            </IconButton>
          </Badge>
        ))}
        {!picked.length && (
          <span className="text-[.92em] text-fg-muted">用 @ 提及成员或 Agent，用 / 插入命令</span>
        )}
      </div>
      <form
        data-name="提及输入框"
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim() && !picked.length) return
          onSend?.(text.trim(), picked)
          setSent([...picked.map(label), text.trim()].join(' '))
          setText('')
          setCaret(0)
          setPicked([])
        }}
      >
        <Input
          ref={input}
          role="combobox"
          aria-label="输入消息"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && options.length ? listId + '-' + index : undefined}
          className="min-w-0 flex-1"
          placeholder="输入消息…"
          value={text}
          onChange={(e) => change(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? text.length)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !open) return
            if (e.key === 'Escape') {
              e.preventDefault()
              setClosed(true)
              return
            }
            if (!options.length) return
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
              setActive(next)
              document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' })
            }
            if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) {
              e.preventDefault()
              pick(options[index])
            }
          }}
        />
        <IconButton
          type="submit"
          variant="primary"
          label="发送消息"
          disabled={!text.trim() && !picked.length}
        >
          <ArrowUp size={16} />
        </IconButton>
      </form>
      {open && (
        <Surface
          material="inset"
          data-name="提及候选"
          id={listId}
          role="listbox"
          aria-label="候选项"
          className="grid max-h-60 gap-1 overflow-y-auto p-2"
        >
          {options.map((t, i) => (
            <button
              type="button"
              role="option"
              id={listId + '-' + i}
              key={i}
              aria-selected={i === index}
              tabIndex={-1}
              className={cn(
                interactive,
                'flex items-center gap-3 p-2 text-left aria-selected:bg-select-soft aria-selected:text-select-text',
              )}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(t)}
            >
              {t.kind === '成员' ? (
                <Avatar alt={t.name} />
              ) : t.kind === 'Agent' ? (
                <Mark name={t.name} />
              ) : (
                <Slash size={18} />
              )}
              <span className="min-w-0 flex-1">
                <b>{label(t)}</b>
                <small className="block text-fg-muted">{t.description}</small>
              </span>
              <Badge>{t.kind}</Badge>
            </button>
          ))}
          {!options.length && <p className="p-3 text-fg-muted">没有匹配项</p>}
        </Surface>
      )}
      <footer className="flex flex-wrap items-center gap-1 text-fg-muted">
        <IconButton label="提及成员或 Agent" size="sm" onClick={() => trigger('@')}>
          <AtSign size={16} />
        </IconButton>
        <IconButton label="插入命令" size="sm" onClick={() => trigger('/')}>
          <Slash size={15} />
        </IconButton>
        {open && (
          <small className="ml-auto">
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> 选择　<Kbd>Enter</Kbd> 确认
          </small>
        )}
        {sent && (
          <small role="status" className="ml-auto truncate">
            已发送 · {sent}
          </small>
        )}
      </footer>
    </Surface>
  )
}
