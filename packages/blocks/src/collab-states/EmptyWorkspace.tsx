'use client'
import { useRef, useState } from 'react'
import { Button, Surface, cn } from '@tomo-design/ui'
import { ArrowUpRight, FileUp, Frame, LayoutTemplate, MonitorSmartphone, PackageOpen } from 'lucide-react'
import { interactive } from '../shared.js'

const designFormat = '.tomo'
export function acceptsDesignFile({ name, size }: Pick<File, 'name' | 'size'>) {
  const filename = name.toLowerCase()
  return size > 0 && filename.endsWith(designFormat)
}

const starters = [
  { id: 'blank', label: '空白画布', hint: '自由排布画板', icon: Frame },
  { id: 'web', label: '网站首页', hint: '导航、主视觉与页脚', icon: LayoutTemplate },
  { id: 'mobile', label: '移动端原型', hint: '从三屏流程开始', icon: MonitorSmartphone },
] as const
type Starter = (typeof starters)[number]['id'] | 'sample'
export interface EmptyWorkspaceProps {
  workspaceName?: string
  onStart?: (starter: Starter) => void
  onImport?: (file: File) => void | Promise<void>
  className?: string
}
export function EmptyWorkspace({
  workspaceName = '个人空间',
  onStart,
  onImport,
  className,
}: EmptyWorkspaceProps) {
  const file = useRef<HTMLInputElement>(null)
  const [project, setProject] = useState<{ title: string; kind: Starter | 'file' }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function open(item: File) {
    if (!acceptsDesignFile(item)) {
      setError('请选择非空的 .tomo 文件。')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onImport?.(item)
      setProject({ title: (onImport ? '已导入 · ' : '已选择 · ') + item.name, kind: 'file' })
    } catch {
      setError('导入失败，请检查文件后重试。')
    } finally {
      setBusy(false)
    }
  }
  function start(id: Starter, title: string) {
    setProject({ title, kind: id })
    setError('')
    onStart?.(id)
  }
  return (
    <Surface
      data-name="空工作区"
      className={cn('@container grid gap-5 p-6 text-center text-fg [overflow-wrap:anywhere]', className)}
    >
      <div className="grid justify-items-center gap-2">
        <span className="text-[.9em] text-fg-muted">{workspaceName}</span>
        <h3 className="text-[1.48em] font-semibold tracking-tight">{project?.title || '开始第一个项目'}</h3>
      </div>
      {project ? (
        <Surface
          material="inset"
          data-name="项目预览"
          className="grid justify-items-center gap-4 p-5"
          role="status"
        >
          {project.kind === 'file' ? (
            <FileUp className="text-select-text" size={36} />
          ) : (
            <div data-name="离线画板" className="flex w-full flex-wrap justify-center gap-3">
              {(project.kind === 'sample'
                ? ['城市漫游', '沿江散步指南', '江滨书店']
                : project.kind === 'mobile'
                  ? ['发现', '详情', '收藏']
                  : project.kind === 'web'
                    ? ['网站首页']
                    : ['画板 01']
              ).map((label, index) => (
                <Surface
                  key={label}
                  material="solid"
                  data-name={label}
                  className="grid min-h-28 flex-1 basis-24 content-start gap-2 p-3 text-left"
                >
                  <span className="text-[.86em] font-medium">{label}</span>
                  {project.kind !== 'blank' && (
                    <>
                      <span
                        className="h-12 rounded-item opacity-60"
                        style={{ background: 'var(--series-' + (index + 1) + ')' }}
                      />
                      <span className="h-1.5 w-2/3 rounded-full bg-track" />
                      <span className="h-1.5 rounded-full bg-track" />
                    </>
                  )}
                </Surface>
              ))}
            </div>
          )}
          <Button variant="secondary" onClick={() => setProject(undefined)}>
            返回项目选择
          </Button>
        </Surface>
      ) : (
        <>
          <div className="grid gap-3 @min-[460px]:grid-cols-3" data-name="起始模板">
            {starters.map(({ id, label, hint, icon: Icon }, i) => (
              <button
                type="button"
                key={id}
                disabled={busy}
                data-name={label}
                className={cn(
                  interactive,
                  'group grid gap-1 rounded-panel border border-border-soft bg-subtle p-4 text-left',
                )}
                onClick={() => start(id, '未命名 · ' + label)}
              >
                <span className="mb-3 flex items-start justify-between">
                  <Icon size={28} strokeWidth={1.6} style={{ color: 'var(--series-' + (i + 1) + ')' }} />
                  <ArrowUpRight size={15} className="text-fg-subtle group-hover:text-fg" />
                </span>
                <b>{label}</b>
                <span className="text-[.9em] text-fg-muted">{hint}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <input
              hidden
              ref={file}
              aria-label="选择 .tomo 文件"
              type="file"
              accept={designFormat}
              onChange={(e) => {
                const item = e.target.files?.[0]
                e.target.value = ''
                if (item) void open(item)
              }}
            />
            <Button loading={busy} variant="secondary" onClick={() => file.current?.click()}>
              <FileUp size={16} />
              导入 .tomo
            </Button>
            <Button disabled={busy} variant="ghost" onClick={() => start('sample', '城市漫游 · 离线示例')}>
              <PackageOpen size={16} />
              加载离线示例项目
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-danger-text">
              {error}
            </p>
          )}
        </>
      )}
    </Surface>
  )
}
