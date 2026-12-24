'use client'
import { useEffect, useState } from 'react'
import { useTomoMotion } from '@tomo-design/motion'
import { Avatar, AvatarStack, Badge, Button, Input, Surface, Switch } from '@tomo-design/ui'
import { MousePointer2, Send } from 'lucide-react'
import { Panel } from '../shared.js'

export interface LiveCursorsProps {
  defaultShowSelf?: boolean
  onMessage?: (text: string) => void
  className?: string
}
const people = [
  { name: '乔安', x: 19, y: 37 },
  { name: '沈舟', x: 69, y: 20 },
  { name: '林一', x: 43, y: 66 },
]
export function LiveCursors({ defaultShowSelf = true, onMessage, className }: LiveCursorsProps) {
  const { reduced } = useTomoMotion()
  const [show, setShow] = useState(defaultShowSelf)
  const [self, setSelf] = useState({ x: 72, y: 68 })
  const [moved, setMoved] = useState(false)
  const [draft, setDraft] = useState('')
  const [bubble, setBubble] = useState<{ name: string; text: string } | null>({
    name: '乔安',
    text: '这版配色很舒服',
  })
  useEffect(() => {
    if (reduced) return
    const timer = setInterval(() => setMoved((v) => !v), 3200)
    return () => clearInterval(timer)
  }, [reduced])
  useEffect(() => {
    if (!bubble) return
    const timer = setTimeout(() => setBubble(null), 5000)
    return () => clearTimeout(timer)
  }, [bubble])
  return (
    <Panel
      title="协作画布"
      className={className}
      extra={
        <div className="flex items-center gap-3" data-name="在线成员">
          <AvatarStack>
            {people.map((p) => (
              <Avatar key={p.name} className="size-7" alt={p.name} fallback={p.name[0]} />
            ))}
          </AvatarStack>
          <Badge variant="success">{people.length + 1} 人在线</Badge>
        </div>
      }
    >
      <Surface
        material="inset"
        data-name="多人光标预览"
        className="relative grid min-h-80 place-items-center overflow-hidden p-6"
        style={{
          backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
        onPointerMove={(e) => {
          if (!show) return
          const r = e.currentTarget.getBoundingClientRect()
          setSelf({
            x: Math.min(100 - (62 / r.width) * 100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
            y: Math.min(81, Math.max(28, ((e.clientY - r.top) / r.height) * 100)),
          })
        }}
      >
        <Surface material="solid" data-name="组件预览 · 调色板" className="w-full max-w-96 p-5">
          <div className="mb-4 flex items-center justify-between text-[.9em] font-semibold">
            品牌色板 <span className="text-fg-subtle">02 / 05</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {['主色', '辅助', '强调', '提示', '补充'].map((label, i) => (
              <div key={label} className="grid gap-2 text-center text-[.78em] text-fg-muted">
                <div className="h-24 rounded-item" style={{ background: 'var(--series-' + (i + 1) + ')' }} />
                {label}
              </div>
            ))}
          </div>
        </Surface>
        {[...people, ...(show ? [{ name: '你', ...self }] : [])].map(({ x, y, name }, i) => {
          const color = 'var(--series-' + (i + 1) + ')',
            shift = moved && name !== '你'
          return (
            <div
              key={name}
              data-name={name + ' · 光标'}
              className="pointer-events-none absolute"
              style={{
                left: x + (shift ? (i % 2 ? -7 : 6) : 0) + '%',
                top: y + (shift ? (i % 2 ? 8 : -6) : 0) + '%',
                transition:
                  reduced || name === '你'
                    ? 'none'
                    : 'left var(--motion-sheet) var(--motion-sheet-ease), top var(--motion-sheet) var(--motion-sheet-ease)',
              }}
            >
              <MousePointer2 size={22} fill={color} stroke="var(--solid)" />
              <span
                className="ml-4 block w-max rounded-full rounded-tl-sm border px-2 py-0.5 text-[.84em] font-semibold"
                style={{
                  borderColor: color,
                  background: 'color-mix(in srgb, ' + color + ' 20%, var(--solid))',
                }}
              >
                {name}
              </span>
              {bubble?.name === name && (
                <Surface
                  material="floating"
                  role="status"
                  data-name="临时光标消息"
                  className="absolute bottom-full mb-1 w-max max-w-40 px-3 py-1.5 text-[.9em]"
                  style={x > 50 ? { right: 0 } : { left: 0 }}
                >
                  {bubble.text}
                </Surface>
              )}
            </div>
          )
        })}
      </Surface>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          你的光标
          <Switch checked={show} onCheckedChange={setShow} />
        </label>
        <form
          className="flex min-w-0 flex-1 basis-60 gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const text = draft.trim()
            if (!show || !text) return
            setBubble({ name: '你', text })
            onMessage?.(text)
            setDraft('')
          }}
        >
          <Input
            disabled={!show}
            value={draft}
            className="min-w-0"
            aria-label="光标消息"
            placeholder="发送临时消息…"
            maxLength={24}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={!show || !draft.trim()}>
            <Send size={14} />
            发送
          </Button>
        </form>
      </div>
    </Panel>
  )
}
