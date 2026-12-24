'use client'
import { useState } from 'react'
import { Avatar, Button, Field, Surface, Textarea, cn } from '@tomo-design/ui'
import { CircleCheck, LockKeyhole, Send } from 'lucide-react'

export interface AccessDeniedProps {
  spaceName?: string
  owner?: string
  reason?: string
  onRequest?: (note: string) => void | Promise<void>
  className?: string
}
export function AccessDenied({
  spaceName = '品牌设计 · 内部评审',
  owner = '乔安',
  reason = '这个空间仅向受邀成员开放。请向负责人申请查看权限。',
  onRequest,
  className,
}: AccessDeniedProps) {
  const [note, setNote] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'submitted' | 'error'>('idle')
  const done = state === 'submitted',
    busy = state === 'sending'
  async function request() {
    setState('sending')
    try {
      await onRequest?.(note.trim())
      setState('submitted')
    } catch {
      setState('error')
    }
  }
  return (
    <Surface
      data-name="受限空间"
      className={cn('grid gap-4 p-6 text-fg [overflow-wrap:anywhere]', className)}
    >
      <div data-name="空间访问状态" className="grid justify-items-center gap-2 text-center" role="status">
        <span
          className={cn(
            'mb-1 grid size-12 place-items-center rounded-panel',
            done ? 'bg-success-soft text-success-text' : 'bg-select-soft text-select-text',
          )}
        >
          {done ? <CircleCheck size={24} /> : <LockKeyhole size={24} />}
        </span>
        <h3 className="text-[1.18em] font-semibold">{done ? '访问申请已提交' : spaceName}</h3>
        <p className="max-w-sm text-fg-muted">
          {done ? '等待 ' + owner + ' 审核你对「' + spaceName + '」的访问申请。' : reason}
        </p>
        <div data-name="空间负责人" className="mt-1 flex items-center gap-2 text-[.92em]">
          <Avatar className="size-6" fallback={owner[0]} />
          负责人 · {owner}
        </div>
      </div>
      {!done && (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            void request()
          }}
        >
          <Field label="申请说明（选填）">
            <Textarea
              aria-label="申请说明"
              maxLength={240}
              placeholder="例如，我需要核对新版本的品牌规范。"
              disabled={busy}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          {state === 'error' && (
            <p role="alert" className="text-danger-text">
              提交失败，说明已保留，请重试。
            </p>
          )}
          <Button type="submit" loading={busy}>
            {!busy && <Send size={15} />}申请访问
          </Button>
        </form>
      )}
    </Surface>
  )
}
