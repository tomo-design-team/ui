'use client'
import { useState } from 'react'
import { Badge, Button, cn, Dialog, Surface, useTomoLocale } from '@tomo-design/ui'
import { BookOpen, ChevronDown } from 'lucide-react'
import { Panel, interactive, CopyAction, toggle } from './shared.js'
import type { CitationsPanelProps } from './index.js'
export function CitationsPanel({ citations: supplied, title, className }: CitationsPanelProps) {
  const { t } = useTomoLocale()
  const citations = supplied ?? [
    {
      id: 1,
      title: t('用量统计说明', 'Usage metrics'),
      source: 'docs/usage.md',
      badge: 'Markdown',
      excerpt: t(
        '未采集写入数据的日期返回 null。零值表示已采集且没有写入。',
        'Days without write data return null. A zero means the system recorded no writes.',
      ),
    },
    {
      id: 2,
      title: t('折线图中的缺失点', 'Gaps in line charts'),
      source: 'd3js.org',
      badge: t('文档', 'Docs'),
      excerpt: t(
        '未定义的数据点会结束当前线段。下一条有效记录将开启新的线段。',
        'An undefined point ends the line. The next valid point starts a new segment.',
      ),
    },
  ]
  const [expanded, set] = useState<number[]>(citations.slice(0, 1).map((c) => c.id))
  return (
    <Panel
      title={title ?? '引用来源'}
      titleEn={title ?? 'Sources'}
      className={className}
      extra={
        <div data-name="引用编号" className="flex flex-wrap gap-1">
          {citations.map((c) => (
            <button
              type="button"
              key={c.id}
              aria-label={t('引用 ', 'Source ') + c.id}
              data-name={'引用 ' + c.id}
              aria-pressed={expanded.includes(c.id)}
              onClick={() => set(toggle(expanded, c.id))}
              className={cn(
                interactive,
                'size-7 bg-subtle text-[.86em] font-semibold aria-pressed:bg-select-soft aria-pressed:text-select-text',
              )}
            >
              {c.id}
            </button>
          ))}
        </div>
      }
    >
      {citations.map((c) => {
        const open = expanded.includes(c.id)
        return (
          <Surface key={c.id} data-name={c.title} material="inset" className="min-w-0 p-2">
            <button
              type="button"
              data-name="展开来源"
              aria-expanded={open}
              onClick={() => set(toggle(expanded, c.id))}
              className={cn(interactive, 'flex w-full items-center gap-2 p-1.5 text-left')}
            >
              <span className="text-select-text">[{c.id}]</span>
              <span className="min-w-0 flex-1">
                <b>{c.title}</b>
                <small className="block truncate text-fg-muted">{c.source}</small>
              </span>
              {c.badge && <Badge>{c.badge}</Badge>}
              <ChevronDown size={16} className={cn('shrink-0 transition-transform', open && 'rotate-180')} />
            </button>
            {open && (
              <div data-name="引用摘录" className="grid gap-3 p-2">
                <blockquote className="border-l-2 border-select pl-3 leading-relaxed">
                  <mark className="bg-select-soft text-select-text">{c.excerpt}</mark>
                </blockquote>
                <div className="flex flex-wrap justify-end gap-2">
                  <CopyAction value={'[' + c.id + '] ' + c.source + ' — ' + c.excerpt} label={t('复制引用', 'Copy citation')} />
                  <Dialog
                    title={c.title}
                    description={c.source}
                    trigger={
                      <Button variant="ghost" size="sm">
                        <BookOpen size={15} />
                        {t('预览', 'Preview')}
                      </Button>
                    }
                  >
                    <blockquote>{c.excerpt}</blockquote>
                  </Dialog>
                </div>
              </div>
            )}
          </Surface>
        )
      })}
    </Panel>
  )
}
