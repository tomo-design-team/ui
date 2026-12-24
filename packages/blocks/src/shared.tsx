'use client'
import { useState, type ReactNode } from 'react'
import { Button, Surface, cn, InputGroup, Input, IconButton, copyText, useTomoLocale } from '@tomo-design/ui'
import { Check, Copy, Search, X } from 'lucide-react'
import { CLIENT_DIRECTORY } from './clients.js'

export const interactive =
  'cursor-pointer rounded-item outline-none transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-select focus-visible:outline-offset-2'
export function Panel({
  title,
  titleEn,
  extra,
  children,
  className,
  name = title,
}: {
  name?: string
  title: string
  titleEn?: string
  extra?: ReactNode
  children: ReactNode
  className?: string
}) {
  const { t } = useTomoLocale()
  return (
    <Surface
      data-name={name}
      className={cn(
        '@container flex min-w-0 flex-col gap-4 p-4 text-fg [overflow-wrap:anywhere] @min-[540px]/wall:p-5',
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2" data-name={title + ' · 标题'}>
        <h3 className="text-[1.14em] font-semibold tracking-tight">{titleEn ? t(title, titleEn) : title}</h3>
        {extra}
      </header>
      {children}
    </Surface>
  )
}
const marks: Record<string, string> = {
  codex: 'M4 7l5 5-5 5m8 0h8M12 3l9 4v6',
  'claude-code': 'M12 2v20M2 12h20M5 5l14 14M5 19L19 5M8 3l8 18M3 16l18-8M3 8l18 8M8 21l8-18',
  vscode: 'M3 7l3-2 14 13V5L5 19l-2-2 13-14 5 2v14l-5 2Z',
  gemini: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
  opencode: 'M4 4h16v16H4zM9 9h6v7H9z',
  zed: 'M4 4h16L4 20h16V9M4 14V4',
}
export function Mark({ name }: { name: string }) {
  const idx = CLIENT_DIRECTORY.findIndex((c) =>
    [c.id, c.name, ...c.aliases].some((a) => a.toLowerCase() === name.toLowerCase()),
  )
  const id = CLIENT_DIRECTORY[idx]?.id ?? name
  const color = 'var(--series-' + ((Math.abs(idx + 4) % 5) + 1) + ')'
  const path = marks[id === 'claude' ? 'claude-code' : id]
  return (
    <svg
      data-name={name + ' · 标识'}
      aria-hidden="true"
      viewBox="0 0 32 32"
      width="34"
      height="34"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="10" fill={color} opacity=".14" />
      {path ? (
        <path
          d={path}
          transform="translate(4 4)"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <text x="16" y="21" fontSize="14" fontWeight="700" textAnchor="middle" fill="var(--fg)">
          {(CLIENT_DIRECTORY[idx]?.aliases[0] ?? name).slice(0, 2).toUpperCase()}
        </text>
      )}
    </svg>
  )
}
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (s: string) => void
  placeholder: string
}) {
  const { t } = useTomoLocale()
  return (
    <InputGroup data-name="搜索">
      <Search size={16} />
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <IconButton label={t('清空搜索', 'Clear search')} size="sm" onClick={() => onChange('')}>
          <X size={14} />
        </IconButton>
      )}
    </InputGroup>
  )
}
export function CopyAction({
  value,
  label,
  done,
  onCopied,
}: {
  value: string
  label?: string
  done?: string
  onCopied?: () => void
}) {
  const { t } = useTomoLocale()
  const [result, set] = useState<{ value: string; ok: boolean }>()
  const current = result?.value === value ? result : undefined
  return (
    <>
      <Button
        data-name={label ?? '复制'}
        size="sm"
        variant="secondary"
        aria-live="polite"
        onClick={async () => {
          try {
            await copyText(value)
          } catch {
            set({ value, ok: false })
            return
          }
          set({ value, ok: true })
          onCopied?.()
        }}
      >
        {current?.ok ? <Check size={14} /> : <Copy size={14} />}
        {current?.ok ? (done ?? t('已复制', 'Copied')) : (label ?? t('复制', 'Copy'))}
      </Button>
      {current && !current.ok && (
        <div className="w-full text-[.9em] text-danger-text" role="alert">
          {t('无法访问剪贴板，请手动复制', 'Clipboard unavailable. Copy the text below.')}
          <textarea
            readOnly
            aria-label={t('手动复制', 'Copy manually')}
            className="block w-full bg-subtle p-2 text-fg"
            value={value}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
    </>
  )
}
export function toggle<T>(items: T[], id: T) {
  return items.includes(id) ? items.filter((i) => i !== id) : [...items, id]
}
