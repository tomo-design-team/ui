'use client'
import { useRef, useState } from 'react'
import { Badge, Button, Surface, Textarea, cn, useTomoLocale } from '@tomo-design/ui'
import { MOTION_TRANSITIONS, useTomoMotion } from '@tomo-design/motion'
import { motion } from 'motion/react'
import {
  Check,
  FileCode2,
  MessageSquareText,
  PencilLine,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Mark } from './shared.js'
import type { ApprovalRequestProps } from './index.js'

const diff: NonNullable<ApprovalRequestProps['diffLines']> = [
  { kind: 'ctx', text: 'export const chart = {' },
  { kind: 'del', text: '  missing: "zero",' },
  { kind: 'add', text: '  missing: "gap",' },
  { kind: 'add', text: '  showTooltip: true,' },
  { kind: 'ctx', text: '}' },
]

export function ApprovalRequest(props: ApprovalRequestProps) {
  // Do not carry a decision or draft into a different request in the same slot.
  const { requestId, title, agentName, action, summary, diffLines } = props
  // A localized title may change while the user edits a review. Always reset for a new file or diff.
  const identity = requestId ?? [title, agentName, summary]
  return <Review key={JSON.stringify([identity, action, diffLines])} {...props} />
}

type Decision = 'approve' | 'reject' | 'edit'
const decisions = {
  approve: { title: '已批准', en: 'Approved', Icon: Check, tone: 'text-success-text' },
  reject: { title: '已拒绝', en: 'Rejected', Icon: X, tone: 'text-danger-text' },
  edit: { title: '已请求修改', en: 'Changes requested', Icon: MessageSquareText, tone: 'text-select-text' },
}

function Review({
  title,
  agentName = 'Codex CLI',
  action = 'src/usage.ts',
  summary,
  diffLines = diff,
  onApprove,
  onReject,
  onRequestEdit,
  onReset,
  className,
}: ApprovalRequestProps) {
  const { t } = useTomoLocale()
  const [resolution, resolve] = useState<Decision>(),
    [pending, setPending] = useState<Decision | 'reset'>(),
    [error, setError] = useState(false),
    [editing, edit] = useState(false),
    [note, setNote] = useState('')
  const { reduced } = useTomoMotion()
  const busy = useRef(false)
  const local = !onApprove && !onReject && !onRequestEdit
  const canEdit = local || !!onRequestEdit
  const result = resolution && decisions[resolution]
  const additions = diffLines.filter((l) => l.kind === 'add').length
  const deletions = diffLines.filter((l) => l.kind === 'del').length

  async function submit(decision: Decision | 'reset') {
    if (busy.current) return
    busy.current = true
    setError(false)
    setPending(decision)
    try {
      if (decision === 'reset') {
        await onReset?.()
        resolve(undefined)
        edit(false)
        setNote('')
      } else {
        if (decision === 'approve') await onApprove?.()
        else if (decision === 'reject') await onReject?.()
        else await onRequestEdit?.(note.trim())
        resolve(decision)
      }
    } catch {
      setError(true)
    } finally {
      busy.current = false
      setPending(undefined)
    }
  }

  let oldLine = 0,
    newLine = 0
  return (
    <Surface
      data-name="变更审批"
      className={cn(
        '@container grid min-w-0 grid-cols-1 gap-3.5 p-4 text-fg [overflow-wrap:anywhere]',
        className,
      )}
    >
      <header data-name="审批请求" className="flex flex-wrap items-center gap-2.5">
        <Mark name={agentName} />
        <div className="mr-auto min-w-0">
          <p className="text-[.88em] text-fg-muted">{agentName}</p>
          <h3 className="text-[1.12em] font-semibold">{title ?? t('确认文件变更', 'Review file changes')}</h3>
        </div>
        <Badge variant="warning">
          <ShieldAlert xmlns={undefined} size={14} />
          {t('中风险 · 写入', 'Medium risk · Write')}
        </Badge>
      </header>
      <p className="text-fg-muted">
        {summary ?? t(
          '将缺失的写入记录显示为断点，并在悬停时显示当天用量。',
          'Show gaps for missing data and daily write volume on hover.',
        )}
      </p>
      <Surface material="inset" className="min-w-0 overflow-hidden pb-2" data-name="代码差异">
        <div className="flex items-center gap-2 px-3 py-2.5 text-[.9em]">
          <FileCode2 xmlns={undefined} size={15} className="shrink-0 text-fg-muted" />
          <code className="mr-auto min-w-0 truncate font-medium">{action}</code>
          <span className="shrink-0 text-success-text tabular-nums">+{additions}</span>
          <span className="shrink-0 text-danger-text tabular-nums">−{deletions}</span>
        </div>
        <div className="overflow-x-auto font-mono text-[.88em] leading-6 tabular-nums">
          <div className="min-w-max">
            {diffLines.map(({ kind, text }, i) => (
              <div
                key={i}
                data-name={'差异行 ' + (i + 1)}
                data-kind={kind}
                className={cn(
                  'grid grid-cols-[1.5rem_1.5rem_1.25rem_1fr] pr-3 @min-[360px]:grid-cols-[2rem_2rem_1.6rem_1fr]',
                  kind === 'add'
                    ? 'bg-success-soft text-success-text'
                    : kind === 'del'
                      ? 'bg-danger-soft text-danger-text'
                      : 'text-fg-muted',
                )}
              >
                <span className="text-center opacity-70">{kind !== 'add' && ++oldLine}</span>
                <span className="text-center opacity-70">{kind !== 'del' && ++newLine}</span>
                <span className="text-center">{{ ctx: ' ', add: '+', del: '−' }[kind]}</span>
                <code className="whitespace-pre">{text}</code>
              </div>
            ))}
          </div>
        </div>
      </Surface>
      {error && (
        <p role="alert" className="text-[.92em] text-danger-text">
          {t('未能确认处理结果，请核对请求状态后再试。', 'Could not confirm the result. Check the request before trying again.')}
        </p>
      )}
      {result ? (
        <motion.div
          data-name="处理结果"
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-panel bg-subtle p-3"
          initial={reduced ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={MOTION_TRANSITIONS.reveal}
        >
          <div className="flex min-w-0 flex-1 basis-40 items-start gap-2">
            <result.Icon xmlns={undefined} size={17} className={cn('mt-0.5 shrink-0', result.tone)} />
            <div className="min-w-0">
              <b className={result.tone}>{t(result.title, result.en)}</b>
              <p className="mt-0.5 whitespace-pre-wrap text-[.9em] text-fg-muted">
                {resolution === 'edit'
                  ? note.trim()
                  : action + (resolution === 'approve'
                      ? t(' · 仅本次变更', ' · This change only')
                      : t(' · 未授权写入', ' · Write denied'))}
              </p>
            </div>
          </div>
          {(local || onReset) && (
            <Button
              variant="secondary"
              size="sm"
              loading={pending === 'reset'}
              onClick={() => submit('reset')}
            >
              <RotateCcw xmlns={undefined} size={14} />
              {onReset ? t('撤销', 'Undo') : t('重新审阅', 'Review again')}
            </Button>
          )}
        </motion.div>
      ) : editing ? (
        <form
          data-name="修改意见"
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (canEdit && note.trim()) submit('edit')
          }}
        >
          <p className="text-[.92em] text-fg-muted">
            {t(
              `向 ${agentName} 说明需要调整的位置。本次变更暂不批准。`,
              `Tell ${agentName} what to change. Approval will stay on hold.`,
            )}
          </p>
          <Textarea
            autoFocus
            disabled={!!pending}
            aria-label={t('修改意见', 'Requested changes')}
            placeholder={t('希望 Agent 调整什么？', 'What should the agent change?')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={!!pending}
              onClick={() => {
                setError(false)
                edit(false)
              }}
            >
              {t('取消', 'Cancel')}
            </Button>
            <Button type="submit" loading={pending === 'edit'} disabled={!canEdit || !note.trim()}>
              {t('发送意见', 'Send feedback')}
            </Button>
          </div>
        </form>
      ) : (
        <footer data-name="审批操作" className="flex flex-wrap items-center justify-end gap-2">
          <p className="flex w-full items-center gap-1.5 pb-1 text-[.88em] text-fg-muted">
            <ShieldCheck xmlns={undefined} size={15} className="shrink-0" />
            {t('授权范围仅限本次文件变更', 'Approval applies only to this file change.')}
          </p>
          <Button
            data-name="请求修改"
            size="sm"
            variant="ghost"
            className="mr-auto"
            disabled={!!pending || !canEdit}
            onClick={() => {
              setError(false)
              edit(true)
            }}
          >
            <PencilLine xmlns={undefined} size={14} />
            {note.trim() ? t('请求修改（草稿）', 'Edit draft') : t('请求修改', 'Request changes')}
          </Button>
          <Button
            data-name="拒绝"
            size="sm"
            variant="secondary"
            disabled={!!pending || (!local && !onReject)}
            loading={pending === 'reject'}
            onClick={() => submit('reject')}
          >
            <X xmlns={undefined} size={15} />
            {t('拒绝', 'Reject')}
          </Button>
          <Button
            data-name="批准"
            size="sm"
            disabled={!!pending || (!local && !onApprove)}
            loading={pending === 'approve'}
            onClick={() => submit('approve')}
          >
            <Check xmlns={undefined} size={15} />
            {t('批准', 'Approve')}
          </Button>
        </footer>
      )}
    </Surface>
  )
}
