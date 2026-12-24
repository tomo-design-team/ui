'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DropdownMenu, IconButton, Progress, Select, Surface, Textarea, cn } from '@tomo-design/ui'
import { ArrowUp, File, Folder, Paperclip, Plug, Plus, Slash, Square, X } from 'lucide-react'

interface Attachment {
  name: string
  progress?: number
  files?: File[]
}
export interface PromptInputProps {
  defaultValue?: string
  defaultAttachments?: Attachment[]
  models?: string[]
  defaultModel?: string
  contextPercent?: number
  onSend?: (text: string, model: string, attachments: Attachment[]) => void
  onStop?: () => void
  streaming?: boolean
  className?: string
}
export function PromptInput({
  defaultValue = '对照设计稿检查表单交互，列出需要修复的差异。',
  defaultAttachments = [{ name: '表单规范.md', progress: 100 }],
  models = ['GPT-5.4', 'Claude Sonnet', 'Gemini Pro'],
  defaultModel = models[0],
  contextPercent = 42,
  onSend,
  onStop,
  streaming,
  className,
}: PromptInputProps) {
  const [text, setText] = useState(defaultValue),
    [attachments, setAttachments] = useState(defaultAttachments),
    [model, setModel] = useState(defaultModel),
    [pending, setPending] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null),
    directory = useRef<HTMLInputElement>(null)
  const busy = streaming ?? pending
  const percent = Math.max(0, Math.min(100, contextPercent))
  const uploading = attachments.some((a) => (a.progress ?? 100) < 100)
  useLayoutEffect(() => {
    const node = editor.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = node.scrollHeight + 'px'
  }, [text])
  // Local upload preview only. Files stay in the browser until the consumer handles onSend.
  useEffect(() => {
    if (!uploading) return
    const timer = setInterval(
      () =>
        setAttachments((current) =>
          current.map((a) =>
            (a.progress ?? 100) < 100 ? { ...a, progress: Math.min(100, (a.progress ?? 0) + 10) } : a,
          ),
        ),
      120,
    )
    return () => clearInterval(timer)
  }, [uploading])
  function add(items: Attachment[]) {
    setAttachments((current) => [...current, ...items])
  }
  function send() {
    if (busy || uploading || !model || !text.trim()) return
    setPending(true)
    onSend?.(text.trim(), model, attachments)
    setText('')
    setAttachments([])
  }
  return (
    <Surface data-name="提示词编辑器" className={cn('grid min-w-0 gap-3 p-3 text-fg', className)}>
      <input
        hidden
        type="file"
        multiple
        ref={file}
        aria-label="选择文件"
        onChange={(e) => {
          add(Array.from(e.target.files ?? [], (f) => ({ name: f.name, files: [f], progress: 0 })))
          e.target.value = ''
        }}
      />
      <input
        hidden
        type="file"
        multiple
        {...{ webkitdirectory: '' }}
        ref={directory}
        aria-label="选择目录"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          if (files.length)
            add([
              {
                name: (files[0].webkitRelativePath.split('/')[0] || '目录') + ' · ' + files.length + ' 项',
                files,
                progress: 0,
              },
            ])
          e.target.value = ''
        }}
      />
      {attachments.length > 0 && (
        <div data-name="附件列表" className="flex flex-wrap gap-2">
          {attachments.map((a, i) => (
            <div
              data-name={a.name}
              key={i}
              className="min-w-0 max-w-full rounded-item bg-subtle px-2 pb-1.5 text-[.9em]"
            >
              <div className="flex items-center gap-1.5">
                <Paperclip size={14} className="shrink-0 text-fg-muted" />
                <span className="truncate">{a.name}</span>
                <IconButton
                  size="sm"
                  label={'移除 ' + a.name}
                  onClick={() => setAttachments(attachments.filter((_, index) => index !== i))}
                >
                  <X size={13} />
                </IconButton>
              </div>
              <Progress label={a.name + ' 上传进度'} value={a.progress ?? 100} className="[&>div]:h-0.5" />
            </div>
          ))}
        </div>
      )}
      <Textarea
        ref={editor}
        rows={2}
        className="max-h-56 min-h-16 resize-none overflow-y-auto"
        value={text}
        placeholder="描述任务，或添加文件作为上下文…"
        aria-label="提示词"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
      />
      <footer data-name="模型与发送" className="flex flex-wrap items-center gap-2">
        <DropdownMenu
          label="添加上下文"
          trigger={
            <IconButton label="添加上下文" variant="secondary" className="rounded-full">
              <Plus size={17} />
            </IconButton>
          }
          items={[
            { label: '文件', icon: <File size={15} />, onSelect: () => file.current?.click() },
            { label: '目录', icon: <Folder size={15} />, onSelect: () => directory.current?.click() },
            { label: '斜杠命令', icon: <Slash size={15} />, onSelect: () => setText((t) => '/review ' + t) },
            { label: '连接器', icon: <Plug size={15} />, onSelect: () => add([{ name: 'MCP · 设计文档' }]) },
          ]}
        />
        <Select
          label="模型"
          options={models}
          value={model ?? null}
          onValueChange={(v) => {
            if (v) setModel(v)
          }}
          className="w-auto max-w-full rounded-full text-[.92em]"
        />
        <div
          data-name="上下文占用"
          className="ml-auto flex items-center gap-1.5 text-[.86em] text-fg-muted"
          title="已使用上下文"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            role="img"
            aria-label={'上下文已用 ' + percent + '%'}
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              stroke="currentColor"
              strokeOpacity=".2"
              strokeWidth="3"
            />
            <circle
              cx="12"
              cy="12"
              r="9"
              pathLength="100"
              fill="none"
              stroke="var(--select)"
              strokeWidth="3"
              strokeDasharray={percent + ' 100'}
              transform="rotate(-90 12 12)"
            />
          </svg>
          {percent}%
        </div>
        <IconButton
          label={busy ? '停止生成' : '发送'}
          variant="primary"
          className="rounded-full"
          disabled={!busy && (!text.trim() || uploading || !model)}
          onClick={() => {
            if (busy) {
              setPending(false)
              onStop?.()
            } else send()
          }}
        >
          {busy ? <Square size={14} fill="currentColor" /> : <ArrowUp size={18} />}
        </IconButton>
      </footer>
    </Surface>
  )
}
