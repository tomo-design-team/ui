'use client'
import { useState, type ReactNode } from 'react'
import { Badge, CopyButton, IconButton, SegmentedControl, Surface, cn } from '@tomo-design/ui'
import { ChevronLeft, ChevronRight, Download, FileCode2 } from 'lucide-react'
import { interactive } from '../shared.js'

interface Version {
  source: string
  preview: ReactNode
}
const versions: Version[] = ['准备中', '正在校验', '校验通过'].map((title, i) => ({
  source: [
    'export function Status() {',
    '  return (',
    '    <section>',
    '      <h3>' + title + '</h3>',
    ...(i ? ['      <p>检查了 12 个组件</p>'] : []),
    '    </section>',
    '  )',
    '}',
  ].join('\n'),
  preview: (
    <section className="grid gap-1 text-center">
      <h3 className="text-[1.4em] font-semibold">{title}</h3>
      {i > 0 && <p className="text-fg-muted">检查了 12 个组件</p>}
    </section>
  ),
}))
// Trim matching edges before aligning edits, with bounded memory for large files.
function lines(source: string, previous?: string) {
  const next = source.split('\n'),
    old = previous?.split('\n') ?? []
  let start = 0,
    end = 0
  while (start < old.length && old[start] === next[start]) start++
  while (
    end < Math.min(old.length, next.length) - start &&
    old[old.length - 1 - end] === next[next.length - 1 - end]
  )
    end++
  const context = (text: string) => ({ sign: ' ', text })
  if (previous === undefined) return next.map(context)
  const before = old.slice(start, old.length - end),
    after = next.slice(start, next.length - end)
  const result = next.slice(0, start).map(context)
  const width = after.length + 1
  const size = (before.length + 1) * width
  // Longest common subsequence keeps unchanged lines between independent edits neutral.
  const common = size <= 1_000_000 ? new Uint32Array(size) : undefined
  if (common) {
    for (let i = before.length - 1; i >= 0; i--) {
      for (let j = after.length - 1; j >= 0; j--) {
        const at = i * width + j
        common[at] =
          before[i] === after[j] ? 1 + common[at + width + 1] : Math.max(common[at + width], common[at + 1])
      }
    }
  }
  let i = 0,
    j = 0
  while (i < before.length || j < after.length) {
    const at = i * width + j
    if (before[i] === after[j]) {
      result.push(context(before[i++]))
      j++
    } else if (i < before.length && (j === after.length || !common || common[at + width] >= common[at + 1])) {
      result.push({ sign: '−', text: before[i++] })
    } else result.push({ sign: '+', text: after[j++] })
  }
  return result.concat(next.slice(next.length - end).map(context))
}
export interface ArtifactPanelProps {
  filename?: string
  type?: string
  versions?: Version[]
  defaultVersion?: number
  defaultMode?: '预览' | '源码' | '差异'
  onVersionChange?: (version: number) => void
  onCopy?: (source: string) => void
  onDownload?: (source: string, filename: string) => void
  className?: string
}
export function ArtifactPanel({
  filename = 'Status.jsx',
  type = 'JSX',
  versions: items = versions,
  defaultVersion = items.length,
  defaultMode = '差异',
  onVersionChange,
  onCopy,
  onDownload,
  className,
}: ArtifactPanelProps) {
  const [version, setVersion] = useState(defaultVersion),
    [mode, setMode] = useState<string>(defaultMode)
  const number = Math.max(1, Math.min(items.length, version)),
    current = items[number - 1],
    previous = items[number - 2]
  const display = !previous && mode === '差异' ? '源码' : mode
  function step(n: number) {
    setVersion(n)
    onVersionChange?.(n)
  }
  function download() {
    if (onDownload) {
      onDownload(current.source, filename)
      return
    }
    const url = URL.createObjectURL(new Blob([current.source], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <Surface data-name="生成物面板" className={cn('grid min-w-0 gap-3 p-4 text-fg', className)}>
      <header className="flex items-center gap-2" data-name="文件操作">
        <FileCode2 size={18} className="shrink-0 text-select-text" />
        <h3 className="truncate font-semibold">{filename}</h3>
        <Badge variant="accent" className="mr-auto">
          {type}
        </Badge>
        {current && (
          <>
            <CopyButton
              key={number}
              text={current.source}
              onCopied={() => onCopy?.(current.source)}
              size="sm"
            />
            <IconButton label="下载当前版本" size="sm" onClick={download}>
              <Download size={16} />
            </IconButton>
          </>
        )}
      </header>
      {current ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2" data-name="版本与查看模式">
            <div className="flex max-w-full items-center gap-1 overflow-x-auto py-1" data-name="版本选择">
              <IconButton size="sm" label="上一个版本" disabled={!previous} onClick={() => step(number - 1)}>
                <ChevronLeft size={15} />
              </IconButton>
              {items.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={number === i + 1}
                  onClick={() => step(i + 1)}
                  className={cn(
                    interactive,
                    'px-2 py-1 font-mono text-[.9em] text-fg-muted aria-pressed:bg-select-soft aria-pressed:text-select-text',
                  )}
                >
                  v{i + 1}
                </button>
              ))}
              <IconButton
                size="sm"
                label="下一个版本"
                disabled={number === items.length}
                onClick={() => step(number + 1)}
              >
                <ChevronRight size={15} />
              </IconButton>
            </div>
            <SegmentedControl
              label="查看模式"
              options={['预览', '源码', { label: '差异', value: '差异', disabled: !previous }]}
              value={display}
              onValueChange={setMode}
              className="text-[.9em]"
            />
          </div>
          <Surface material="inset" data-name={display} className="min-w-0 overflow-hidden py-3">
            {display === '预览' ? (
              <div className="grid min-h-52 place-items-center p-4">{current.preview}</div>
            ) : (
              <div className="overflow-x-auto font-mono text-[.9em] leading-6">
                <div className="min-w-max">
                  {lines(current.source, display === '差异' ? previous?.source : undefined).map(
                    ({ text, sign }, i) => (
                      <div
                        key={i}
                        data-name={'代码行 ' + (i + 1)}
                        className={cn(
                          'flex whitespace-pre px-3',
                          sign === '+'
                            ? 'bg-success-soft text-success-text'
                            : sign === '−'
                              ? 'bg-danger-soft text-danger-text'
                              : 'text-fg',
                        )}
                      >
                        <span className="w-8 select-none opacity-70">
                          {display === '差异' ? sign : i + 1}
                        </span>
                        <code>{text}</code>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </Surface>
          <small className="text-fg-muted">
            {display === '差异' ? 'v' + (number - 1) + ' → ' : ''}v{number} ·{' '}
            {current.source.split('\n').length} 行
          </small>
        </>
      ) : (
        <p className="text-fg-muted">暂无可用版本</p>
      )}
    </Surface>
  )
}
