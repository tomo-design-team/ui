'use client'
import { useRef, useState } from 'react'
import {
  ArrowUp,
  Bot,
  ChevronRight,
  Code2,
  Eye,
  FileCode2,
  Paperclip,
  PanelRight,
  Plus,
  X,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  cn,
  CopyButton,
  IconButton,
  Popover,
  SegmentedControl,
  Surface,
} from '@tomo-design/ui'
import {
  ApprovalRequest,
  CitationsPanel,
  ReasoningPanel,
  ToolExecution,
  UsageOverview,
} from '@tomo-design/blocks'
import type { AiAgentWorkbenchTemplateProps } from './index.js'
const original = 'export const chart = {\n  missing: "zero",\n}'
const updated = 'export const chart = {\n  missing: "gap",\n  showTooltip: true,\n}'
const contexts = ['src/usage.ts', 'docs/usage.md', 'tests/usage.test.ts']
const statuses = { pending: '等待审批', approved: '已应用', rejected: '已拒绝', edit: '待修改' }
type Status = keyof typeof statuses
export function AiAgentWorkbenchTemplate({ viewport = 'desktop', className }: AiAgentWorkbenchTemplateProps) {
  const mobile = viewport === 'mobile'
  const [status, setStatus] = useState<Status>('pending'),
    [mode, setMode] = useState('预览'),
    [showPanel, setPanel] = useState<boolean | undefined>(mobile ? false : undefined),
    [note, setNote] = useState('')
  const [text, setText] = useState(''),
    [context, setContext] = useState([contexts[0]]),
    [messages, setMessages] = useState<Array<{ text: string; files: string[] }>>([])
  const [session, setSession] = useState(0),
    thread = useRef<HTMLDivElement>(null),
    artifact = useRef<HTMLDivElement>(null)
  const applied = status === 'approved',
    proposed = applied || status === 'pending'
  const code = proposed ? updated : original
  function decide(next: Status, reason = '') {
    setStatus(next)
    setNote(reason)
  }
  function send() {
    if (!text.trim()) return
    setMessages([...messages, { text: text.trim(), files: context }])
    setText('')
    requestAnimationFrame(() => {
      if (thread.current) thread.current.scrollTop = thread.current.scrollHeight
    })
  }
  function reset() {
    setMessages([])
    setText('')
    setContext([contexts[0]])
    setSession(session + 1)
    decide('pending')
    thread.current?.scrollTo({ top: 0 })
  }
  return (
    <div
      data-name="AI Agent 工作台"
      data-viewport={viewport}
      className={cn(
        '@container/wall mx-auto flex w-full min-w-0 flex-col gap-3 overflow-hidden rounded-frame bg-canvas p-2 text-fg',
        mobile ? 'h-[844px] max-w-[390px]' : 'h-[960px] max-w-[1440px]',
        className,
      )}
      style={{ backgroundImage: 'var(--tomo-stage)', backgroundSize: 'cover' }}
    >
      <header data-name="会话顶栏" className="flex items-center gap-2 px-2 py-1.5">
        <Bot size={22} />
        <b className="hidden @min-[560px]/wall:block">Agent Studio</b>
        <ChevronRight size={14} className="hidden text-fg-subtle @min-[560px]/wall:block" />
        <h2 className="mr-auto truncate font-semibold">修复用量趋势图</h2>
        <Badge variant="accent">{statuses[status]}</Badge>
        <IconButton label="重置示例会话" title="重置示例会话" onClick={reset}>
          <Plus size={18} />
        </IconButton>
        <IconButton
          label={showPanel === false ? '打开预览' : '切换预览'}
          aria-pressed={showPanel}
          variant={showPanel ? 'accent' : 'ghost'}
          onClick={() => setPanel(!artifact.current?.getClientRects().length)}
        >
          <PanelRight size={18} />
        </IconButton>
      </header>
      <div data-studio-panels="" data-name="会话与产物" className="relative flex min-h-0 flex-1 gap-3">
        <div
          data-name="会话"
          className={cn(
            'relative mx-auto flex min-w-0 max-w-[56rem] flex-1 flex-col gap-2 p-2 @min-[760px]/wall:px-5',
            showPanel && 'invisible @min-[860px]/wall:visible',
          )}
        >
          <div
            data-name="对话记录"
            ref={thread}
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pt-1 pb-3 [overflow-wrap:anywhere] [&>*]:shrink-0"
          >
            <Surface
              data-name="用户需求"
              material="solid"
              className="max-w-[88%] self-end rounded-br-item bg-select-soft px-4 py-3 text-select-text"
            >
              写入数据缺失的日期显示成了 0。请修复趋势图，保留真实零值，再加上悬停提示。
            </Surface>
            <div className="flex items-center gap-2" data-name="助手">
              <Avatar className="size-8 bg-inverse text-inverse-fg" fallback="C" />
              <b>Codex CLI</b>
              <span className="text-[.86em] text-fg-subtle">本地工作区 · main</span>
            </div>
            <ReasoningPanel defaultOpen={false} />
            <ToolExecution
              steps={[
                {
                  id: 'read',
                  tool: 'read_file',
                  status: 'done',
                  duration: '124 ms',
                  input: JSON.stringify({ file: contexts[0] }),
                  output: JSON.stringify({ source: original }),
                },
                {
                  id: 'check',
                  tool: 'check_types',
                  status: 'done',
                  duration: '1.2 s',
                  input: '{"target":"usage.ts"}',
                  output: '{"errors":0}',
                },
                ...(status === 'rejected'
                  ? []
                  : [
                      {
                        id: 'apply',
                        tool: 'apply_patch',
                        status: applied ? ('done' as const) : ('pending' as const),
                        duration: applied ? '82 ms' : '—',
                        input: JSON.stringify({ file: contexts[0] }),
                        output: applied ? '{"changed":true}' : undefined,
                      },
                    ]),
              ]}
            />
            <ApprovalRequest
              key={session}
              onApprove={() => decide('approved')}
              onReject={() => decide('rejected')}
              onRequestEdit={(reason) => decide('edit', reason)}
              onReset={() => decide('pending')}
            />
            <CitationsPanel />
            {messages.map((m, i) => (
              <Surface
                data-name="后续消息"
                material="solid"
                key={i}
                className="max-w-[90%] self-end bg-select-soft px-4 py-3 text-select-text"
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                <small>{m.files.join(' · ')}</small>
              </Surface>
            ))}
            {messages.length > 0 && (
              <span role="status" className="text-[.88em] text-fg-muted">
                已加入本地演示会话，未发送到外部服务。
              </span>
            )}
          </div>
          <Surface data-name="消息编辑器" material="floating" className="grid shrink-0 gap-2 p-3">
            <div className="flex flex-wrap gap-1.5">
              {context.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={'移除 ' + c}
                  className="flex cursor-pointer items-center gap-1 rounded-item bg-subtle px-2 py-1 text-[.85em] text-fg-muted hover:bg-muted"
                  onClick={() => setContext(context.filter((v) => v !== c))}
                >
                  <FileCode2 size={13} />
                  {c}
                  <X size={13} />
                </button>
              ))}
            </div>
            <textarea
              aria-label="消息"
              value={text}
              rows={2}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="描述下一步，或补充上下文…"
              className="w-full resize-none rounded-item bg-transparent px-1 outline-none focus-visible:ring-1 focus-visible:ring-select"
            />
            <div className="flex items-center gap-2">
              <Popover
                side="top"
                trigger={
                  <Button variant="ghost" size="sm">
                    <Paperclip size={15} />
                    上下文
                  </Button>
                }
              >
                <div className="grid gap-1">
                  {contexts.map((c) => (
                    <Button
                      variant={context.includes(c) ? 'accent' : 'ghost'}
                      aria-pressed={context.includes(c)}
                      key={c}
                      onClick={() =>
                        setContext(context.includes(c) ? context.filter((v) => v !== c) : [...context, c])
                      }
                    >
                      {c}
                    </Button>
                  ))}
                </div>
              </Popover>
              <small className="mr-auto text-fg-subtle">本地演示</small>
              <IconButton
                label="发送消息"
                variant="primary"
                className="rounded-full"
                disabled={!text.trim()}
                onClick={send}
              >
                <ArrowUp size={18} />
              </IconButton>
            </div>
          </Surface>
        </div>
        {showPanel !== false && (
          <Surface
            material="regular"
            data-name="产物预览"
            ref={artifact}
            className={cn(
              'absolute inset-0 z-40 flex min-w-0 flex-col gap-4 overflow-auto bg-solid p-3 @min-[860px]/wall:relative @min-[860px]/wall:w-[44%] @min-[860px]/wall:bg-surface @min-[860px]/wall:p-5 [&>*]:shrink-0',
              showPanel === undefined && 'hidden @min-[860px]/wall:flex',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <FileCode2 size={17} />
              <code className="mr-auto font-medium">src/usage.ts</code>
              <IconButton label="收起产物" size="sm" onClick={() => setPanel(false)}>
                <X size={15} />
              </IconButton>
            </div>
            <div className="flex items-center justify-between gap-2">
              <SegmentedControl
                options={['预览', '代码']}
                value={mode}
                label="产物视图"
                onValueChange={setMode}
              />
              <Badge variant={applied ? 'success' : 'default'}>
                {applied ? '更新后' : proposed ? '拟议变更' : '原文件'}
              </Badge>
            </div>
            {note && (
              <p className="rounded-panel bg-warning-soft p-3 text-warning-text [overflow-wrap:anywhere]">
                修改意见 · {note}
              </p>
            )}
            {mode === '预览' ? (
              <>
                <p className="flex items-center gap-2 text-fg-muted">
                  <Eye size={16} />
                  {proposed ? '12 月 19 日无记录，曲线断开。' : '原版将缺失记录显示为零。'}
                </p>
                <UsageOverview
                  defaultMetric="writeMb"
                  spaceName="产品设计"
                  daily={[36, 83, 42, null, 66, 0, 78].map((n, i) => ({
                    date: '2026-12-' + (16 + i),
                    calls: 340 + i * 10,
                    writeMb: proposed ? n : (n ?? 0),
                  }))}
                />
              </>
            ) : (
              <Surface data-name="代码预览" material="inset" className="p-3">
                <div className="flex items-center gap-2 text-fg-muted">
                  <Code2 size={15} />
                  TypeScript
                  <span className="flex-1" />
                  <CopyButton text={code} />
                </div>
                <pre className="overflow-auto py-3 font-mono text-[.93em] leading-7">{code}</pre>
              </Surface>
            )}
          </Surface>
        )}
      </div>
    </div>
  )
}
