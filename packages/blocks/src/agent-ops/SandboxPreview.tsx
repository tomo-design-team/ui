'use client'
import { useState, useEffect, type ReactNode } from 'react'
import { Badge, Button, Progress, SegmentedControl, Surface, cn } from '@tomo-design/ui'
import { Activity, Check, FileCode2, FolderOpen, RefreshCw } from 'lucide-react'
import { interactive, Panel } from '../shared.js'
import { useElapsed } from './indicators.js'

export interface SandboxFile {
  path: string
  progress: number
  summary: string
}
export interface SandboxPreviewProps {
  files?: SandboxFile[]
  preview?: ReactNode
  title?: string
  onReload?: () => void
  className?: string
}
const demo: SandboxFile[] = [
  { path: 'src/App.tsx', progress: 100, summary: '挂载用量概览和时间范围。' },
  { path: 'src/usage.ts', progress: 100, summary: '保留零值和缺失值。' },
  { path: 'src/UsageChart.tsx', progress: 68, summary: '按采样间隔分段绘制折线。' },
  { path: 'styles/chart.css', progress: 35, summary: '适配移动端图表宽度。' },
]
function UsagePreview({ mobile }: { mobile: boolean }) {
  return (
    <Surface
      material="regular"
      className={cn('grid gap-3 p-4', mobile ? 'mx-auto w-full max-w-56' : 'w-full')}
      data-name="用量应用预览"
    >
      <div className="flex flex-wrap items-center gap-2 text-[.9em] text-fg-muted">
        <Activity xmlns={undefined} size={16} className="text-select-text" />
        写入流量<span className="ml-auto">近 7 天</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className="text-2xl tracking-tight tabular-nums">128.6 MB</strong>
        <Badge variant="success">+12.4%</Badge>
      </div>
      <svg viewBox="0 0 300 84" className="w-full" role="img" aria-label="写入流量折线图，周四缺少采样">
        <path d="M0 12H300 M0 42H300 M0 72H300" stroke="var(--track)" strokeDasharray="4 4" />
        <path
          d="M4 65 L52 37 L100 48 M200 31 L248 40 L296 10"
          fill="none"
          stroke="var(--select)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="296" cy="10" r="4" fill="var(--select)" />
      </svg>
      <div className="flex justify-between text-[.8em] text-fg-muted">
        <span>周一</span>
        <span>周四 · 缺失</span>
        <span>周日</span>
      </div>
    </Surface>
  )
}
export function SandboxPreview({
  files = demo,
  preview,
  title = '沙箱预览',
  onReload,
  className,
}: SandboxPreviewProps) {
  const [device, setDevice] = useState('桌面'),
    [revision, reload] = useState(0),
    [selected, select] = useState<string>()
  const [finished, setFinished] = useState(false)
  const tick = useElapsed(files === demo && !finished)
  const progress = (f: SandboxFile) =>
    files === demo ? (finished ? 100 : Math.min(100, f.progress + tick)) : f.progress
  const ready = files.filter((f) => progress(f) >= 100).length
  useEffect(() => {
    if (files === demo && ready === files.length) setFinished(true)
  }, [files, ready])
  const groups = new Map<string, SandboxFile[]>()
  for (const file of files) {
    const dir = file.path.slice(0, file.path.lastIndexOf('/') + 1) || './'
    const items = groups.get(dir) ?? []
    items.push(file)
    groups.set(dir, items)
  }
  const active = files.find((f) => f.path === selected) ?? files.find((f) => progress(f) < 100) ?? files[0]
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <SegmentedControl
          label="预览设备"
          value={device}
          onValueChange={setDevice}
          options={['桌面', '移动端']}
        />
      }
    >
      <div className="grid gap-3 @min-[560px]:grid-cols-[minmax(11rem,1fr)_2fr]">
        <div data-name="沙箱文件树" className="grid content-start gap-2">
          <span className="text-[.88em] text-fg-muted">
            已写入 {ready} / {files.length} 个文件
          </span>
          {Array.from(groups, ([dir, items]) => (
            <section key={dir}>
              <b className="flex items-center gap-2 py-1">
                <FolderOpen xmlns={undefined} size={15} />
                {dir}
              </b>
              <div className="ml-2 grid gap-1 border-l border-border pl-2">
                {items.map((f) => (
                  <button
                    type="button"
                    key={f.path}
                    aria-pressed={active === f}
                    className={cn(
                      interactive,
                      'flex items-center gap-1.5 px-2 py-1.5 text-left text-[.9em]',
                      active === f && 'bg-select-soft text-select-text',
                    )}
                    onClick={() => select(f.path)}
                  >
                    <FileCode2 xmlns={undefined} size={14} className="shrink-0" />
                    <span className="mr-auto">{f.path.split('/').pop()}</span>
                    {progress(f) >= 100 ? (
                      <Check xmlns={undefined} size={14} className="shrink-0 text-success-text" />
                    ) : (
                      progress(f) + '%'
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
          {active && (
            <div className="grid gap-2 pt-2 text-[.88em] text-fg-muted">
              <Progress label={active.path + ' 写入进度'} value={progress(active)} />
              {active.summary}
            </div>
          )}
        </div>
        <Surface material="inset" className="grid min-w-0 grid-rows-[1fr_auto]" data-name="应用预览">
          <div
            key={revision}
            className={cn('grid min-w-0 items-center p-4', device === '移动端' && 'mx-auto w-full max-w-72')}
          >
            {preview ?? <UsagePreview mobile={device === '移动端'} />}
          </div>
          <footer
            data-name="热更新状态"
            className="flex flex-wrap items-center gap-2 border-t border-border-soft px-3 py-2 text-[.88em]"
          >
            <span className="size-2 rounded-full bg-success" />
            <span role="status" className="mr-auto">
              热更新 · {ready === files.length ? '已同步' : '写入中'}
              {revision > 0 && ' · 已重载 ' + revision + ' 次'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                reload(revision + 1)
                onReload?.()
              }}
            >
              <RefreshCw xmlns={undefined} size={14} />
              重载
            </Button>
          </footer>
        </Surface>
      </div>
    </Panel>
  )
}
