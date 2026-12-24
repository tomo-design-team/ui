'use client'
import { useState } from 'react'
import { Button, Checkbox, EmptyState, IconButton, Surface, cn } from '@tomo-design/ui'
import {
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  HardDrive,
  Image,
  LayoutGrid,
  List,
  MessageSquareText,
  X,
} from 'lucide-react'
import type { FileBrowserProps, WorkspaceFileItem } from './index.js'
import { CopyAction, Panel, interactive, toggle } from './shared.js'

export const demoFiles: WorkspaceFileItem[] = [
  {
    id: 'assets',
    name: '素材',
    path: '/素材',
    kind: 'folder',
    size: '2 项',
    updatedBy: '林溪',
    updatedAt: '刚刚',
  },
  {
    id: 'home',
    name: '首页原型.html',
    path: '/首页原型.html',
    kind: 'html',
    size: '48 KB',
    updatedBy: 'Codex CLI',
    updatedAt: '12 分钟前',
    publicUrl: 'https://assets.example.org/home.html',
  },
  {
    id: 'brief',
    name: '接入指南.md',
    path: '/接入指南.md',
    kind: 'markdown',
    size: '16 KB',
    updatedBy: '周言',
    updatedAt: '昨天',
    publicUrl: 'https://assets.example.org/guide.md',
  },
  {
    id: 'chart',
    name: 'usage.tsx',
    path: '/usage.tsx',
    kind: 'code',
    size: '8 KB',
    updatedBy: 'Claude Code',
    updatedAt: '昨天',
  },
  {
    id: 'logo',
    name: '标识.svg',
    path: '/素材/标识.svg',
    kind: 'image',
    size: '4 KB',
    updatedBy: '林溪',
    updatedAt: '昨天',
    publicUrl: 'https://assets.example.org/logo.svg',
  },
  {
    id: 'poster',
    name: '画册.pdf',
    path: '/素材/画册.pdf',
    kind: 'pdf',
    size: '6 MB',
    updatedBy: 'Kai',
    updatedAt: '周一',
  },
]
const icons = {
  folder: Folder,
  html: FileCode2,
  image: Image,
  pdf: FileText,
  markdown: FileText,
  code: FileCode2,
}
const typeLabels = {
  folder: '文件夹',
  html: 'HTML',
  image: '图片',
  pdf: 'PDF',
  markdown: 'Markdown',
  code: '代码',
}
const sizeUnits = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']

// Only aggregate explicit sizes. Folder labels count children, not bytes.
function sizeBytes(label: string) {
  const match = /^(\d+(?:\.\d+)?)\s*([KMGTP]?)(i?)B$/i.exec(label.trim())
  if (!match || (!match[2] && match[3])) return null
  const unit = sizeUnits.indexOf(match[2].toUpperCase() + 'B')
  const size = Number(match[1]) * (match[3] ? 1024 : 1000) ** unit
  return Number.isFinite(size) ? size : null
}
function formatSize(bytes: number) {
  let unit = 0
  while (bytes >= 1000 && unit < sizeUnits.length - 1) {
    bytes /= 1000
    unit++
  }
  return Number(bytes.toFixed(2)) + ' ' + sizeUnits[unit]
}

function FolderSummary({ files }: { files: WorkspaceFileItem[] }) {
  const sizes = new Map<WorkspaceFileItem['kind'], number>()
  let total = 0,
    unknown = 0
  for (const file of files) {
    if (file.kind === 'folder') continue
    const bytes = sizeBytes(file.size)
    if (bytes == null) {
      unknown++
      continue
    }
    total += bytes
    sizes.set(file.kind, (sizes.get(file.kind) ?? 0) + bytes)
  }
  if (!Number.isFinite(total) || (!sizes.size && !unknown)) return null
  const entries = [...sizes].sort((a, b) => b[1] - a[1])
  return (
    <section data-name="当前目录容量" className="grid gap-2.5 border-t border-border-soft pt-3 text-[.9em]">
      <h4 className="flex flex-wrap items-center gap-2 text-fg-muted">
        <HardDrive size={15} aria-hidden />
        {unknown && sizes.size ? '已知文件大小' : '本层文件大小'}
        {unknown > 0 && sizes.size > 0 && <span>另有 {unknown} 项未知</span>}
        <b className="ml-auto text-[1.1em] font-semibold text-fg tabular-nums">
          {sizes.size ? formatSize(total) : '未知'}
        </b>
      </h4>
      {total > 0 && (
        <div aria-hidden className="flex h-2 overflow-hidden rounded-full bg-track">
          {entries.map(([kind, size], i) => (
            <span
              key={kind}
              style={{ width: (size / total) * 100 + '%', background: 'var(--series-' + (i + 1) + ')' }}
            />
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-fg-muted tabular-nums">
        {entries.map(([kind, size], i) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ background: 'var(--series-' + (i + 1) + ')' }}
            />
            {typeLabels[kind]} · {formatSize(size)}
          </span>
        ))}
      </div>
    </section>
  )
}

export function fileFolder(f: WorkspaceFileItem) {
  const parts = f.path.split('/').filter(Boolean)
  if (parts.at(-1) === f.name) parts.pop()
  return parts
}
export function agentPrompt(space: string, files: WorkspaceFileItem[]) {
  return (
    '请通过 Agent OSS 读取「' +
    space +
    '」中的以下内容，整理关键结论并标注来源。请勿修改原文件。\n' +
    files.map((f) => '- /' + [...fileFolder(f), f.name].join('/')).join('\n')
  )
}
export function FileBrowser({
  spaceName = '个人空间',
  path,
  files = demoFiles,
  defaultSelectedId,
  onCopyToAgent,
  compact,
  className,
}: FileBrowserProps) {
  const initial = files.find((f) => f.id === defaultSelectedId)
  const [folder, setFolder] = useState(path ?? (initial ? fileFolder(initial) : [])),
    [grid, setGrid] = useState(false),
    [ids, setIds] = useState<string[]>(initial ? [initial.id] : []),
    [preview, setPreview] = useState(false)
  const visible = files.filter((f) => fileFolder(f).join('/') === folder.join('/'))
  const folders = visible.filter((f) => f.kind === 'folder').length
  const chosen = visible.filter((f) => ids.includes(f.id)),
    urls = chosen.flatMap((f) => (f.publicUrl ? [f.publicUrl] : []))
  function go(next: string[]) {
    setFolder(next)
    setIds([])
    setPreview(false)
  }
  const all = !!visible.length && chosen.length === visible.length
  return (
    <Panel
      title="文件"
      className={className}
      extra={
        <Surface material="inset" data-name="视图切换" className="flex gap-1 p-1">
          {[List, LayoutGrid].map((Icon, i) => (
            <IconButton
              key={i}
              size="sm"
              label={i ? '网格视图' : '列表视图'}
              aria-pressed={grid === !!i}
              variant={grid === !!i ? 'secondary' : 'ghost'}
              onClick={() => setGrid(!!i)}
            >
              <Icon size={15} />
            </IconButton>
          ))}
        </Surface>
      }
    >
      <div className="flex flex-wrap items-center gap-2" data-name="路径栏">
        <Checkbox
          aria-label="全选文件"
          disabled={!visible.length}
          checked={all}
          indeterminate={!!chosen.length && !all}
          onCheckedChange={(yes) => {
            setIds(yes ? visible.map((f) => f.id) : [])
            setPreview(false)
          }}
        />
        <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-fg-muted" aria-label="文件路径">
          {[spaceName, ...folder].map((s, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} />}
              <button
                type="button"
                className={cn(interactive, 'px-1.5 py-1 aria-[current=page]:text-fg')}
                aria-current={i === folder.length ? 'page' : undefined}
                onClick={() => go(folder.slice(0, i))}
              >
                {s}
              </button>
            </span>
          ))}
        </nav>
        {!compact && visible.length > 0 && (
          <span className="text-[.88em] text-fg-muted tabular-nums">
            {folders > 0 && folders + ' 个文件夹 · '}
            {visible.length - folders} 个文件
          </span>
        )}
      </div>
      <div
        className={cn(
          grid ? 'grid grid-cols-2 gap-2 @min-[540px]:grid-cols-3' : 'divide-y divide-border-soft',
          compact && 'max-h-60 overflow-auto',
        )}
        data-name="文件列表"
      >
        {!grid && !compact && visible.length > 0 && (
          <div
            aria-hidden
            className="hidden items-center gap-3 px-3 py-2 text-[.86em] text-fg-muted @min-[530px]:flex"
          >
            <span className="flex-1 pl-[4.9rem]">名称</span>
            <span className="w-24">更新者</span>
            <span className="w-24">修改时间</span>
            <span className="w-16 text-right">大小</span>
          </div>
        )}
        {visible.map((f) => {
          const Icon = icons[f.kind],
            checked = ids.includes(f.id)
          function choose() {
            setIds(toggle(ids, f.id))
            setPreview(false)
          }
          return (
            <div
              key={f.id}
              data-name={f.name}
              className={cn(
                'flex min-w-0 gap-2 rounded-item p-2',
                grid ? 'flex-col bg-glass-inset' : 'items-center',
                checked && 'bg-select-soft ring-1 ring-inset ring-select/20',
              )}
            >
              <Checkbox aria-label={'选择 ' + f.name} checked={checked} onCheckedChange={choose} />
              <button
                type="button"
                className={cn(
                  interactive,
                  'flex min-w-0 flex-1 items-center gap-3 p-1 text-left',
                  grid && 'flex-col gap-2 text-center',
                )}
                onClick={() => (f.kind === 'folder' ? go([...folder, f.name]) : choose())}
              >
                <span
                  className={cn(
                    'grid shrink-0 place-items-center rounded-item',
                    grid ? 'size-12' : 'size-8',
                    f.kind === 'folder' ? 'bg-select-soft text-select-text' : 'bg-subtle text-fg-muted',
                  )}
                >
                  <Icon size={grid ? 26 : 17} aria-label={typeLabels[f.kind]} />
                </span>
                <span className={cn('min-w-0 flex-1', grid && 'w-full')}>
                  <span className="block truncate font-medium" title={f.name}>
                    {f.name}
                  </span>
                  <span
                    className={cn(
                      'block truncate text-[.87em] text-fg-muted',
                      !grid && !compact && '@min-[530px]:hidden',
                    )}
                  >
                    {f.updatedBy} · {f.updatedAt}
                  </span>
                </span>
                {!grid && !compact && (
                  <>
                    <span
                      title={f.updatedBy}
                      className="hidden w-24 truncate text-[.9em] text-fg-muted @min-[530px]:block"
                    >
                      {f.updatedBy}
                    </span>
                    <span
                      title={f.updatedAt}
                      className="hidden w-24 truncate text-[.9em] text-fg-muted @min-[530px]:block"
                    >
                      {f.updatedAt}
                    </span>
                  </>
                )}
                <span
                  className={cn(
                    'text-[.88em] text-fg-muted tabular-nums',
                    !grid && 'max-w-20 text-right',
                    !grid && !compact && '@min-[530px]:w-16',
                  )}
                >
                  {f.size}
                </span>
              </button>
            </div>
          )
        })}
      </div>
      {!visible.length && <EmptyState title="此文件夹为空" />}
      {!compact && !chosen.length && <FolderSummary files={visible} />}
      {chosen.length > 0 && (
        <Surface
          material="floating"
          className="sticky bottom-3 flex flex-wrap items-center gap-2 p-3"
          data-name="批量操作"
        >
          <b className="mr-auto">已选 {chosen.length} 项</b>
          {urls.length === chosen.length && (
            <CopyAction
              key={urls.join()}
              label="复制公开链接"
              done="已复制公开链接"
              value={urls.join('\n')}
            />
          )}
          <Button
            data-name="复制给 Agent"
            size="sm"
            aria-expanded={preview}
            onClick={() => setPreview(!preview)}
          >
            <MessageSquareText size={15} />
            复制给 Agent
          </Button>
          <IconButton
            size="sm"
            label="取消选择"
            onClick={() => {
              setIds([])
              setPreview(false)
            }}
          >
            <X size={15} />
          </IconButton>
          {preview && (
            <div className="grid w-full justify-items-start gap-2" data-name="提示词预览">
              <pre className="w-full rounded-item bg-subtle p-3 text-[.9em] whitespace-pre-wrap">
                {agentPrompt(spaceName, chosen)}
              </pre>
              <CopyAction
                key={chosen.map((f) => f.id).join()}
                value={agentPrompt(spaceName, chosen)}
                label="复制提示词"
                done="已复制提示词"
                onCopied={() => onCopyToAgent?.(chosen)}
              />
            </div>
          )}
        </Surface>
      )}
    </Panel>
  )
}
