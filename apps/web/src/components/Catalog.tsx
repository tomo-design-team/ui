import { useLayoutEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { EmptyState } from '@tomo-design/ui'
import { ComponentDemo } from '../demos/component-demos'
import { BlockDemo, TemplateDemo } from '../demos/catalog-demos'
import { art } from './brand'
import type { Entry, Kind } from '../catalog'
import { useLanguage } from '../locale'

export function Intro({
  title,
  label,
  children,
}: {
  title: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="intro">
      <div className="eyebrow">{label}</div>
      <h1>{title}</h1>
      <p className="muted">{children}</p>
    </div>
  )
}
function TemplatePreview({ item }: { item: Entry }) {
  const stage = useRef<HTMLDivElement>(null)
  const width = item.defaultSize.width
  useLayoutEffect(() => {
    const el = stage.current
    const host = el?.parentElement
    if (!el || !host) return

    // Keep the template's desktop breakpoints. Zoom gives the thumbnail its
    // actual layout height, which the shared masonry observer can measure.
    const fit = () => {
      if (host.clientWidth) el.style.zoom = String(Math.min(1, host.clientWidth / width))
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    })
    observer.observe(host)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [width])
  return (
    <div className="stage-template" ref={stage} style={{ width }}>
      <TemplateDemo item={item} mobile={false} />
    </div>
  )
}
export function Catalog({ items, kind }: { items: Entry[]; kind: Kind }) {
  const { t } = useLanguage()
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = grid.current
    if (!host || typeof ResizeObserver === 'undefined') return
    // Keep source and keyboard order intact. Each card spans only the rows it
    // needs, including when its demo expands or a translated label wraps.
    const cards = Array.from(host.querySelectorAll<HTMLElement>(':scope > .stage-card'))
    host.dataset.masonry = 'true'
    const style = getComputedStyle(host)
    const step = parseFloat(style.gridAutoRows)
    const gap = parseFloat(style.columnGap)
    const span = (card: HTMLElement, height: number) => {
      card.style.gridRowEnd = 'span ' + Math.ceil((height + gap) / step)
    }
    const heights = cards.map(card => card.getBoundingClientRect().height)
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        span(entry.target as HTMLElement, entry.borderBoxSize[0].blockSize)
      }
    })
    cards.forEach((card, i) => {
      span(card, heights[i])
      observer.observe(card, { box: 'border-box' })
    })
    return () => {
      observer.disconnect()
      delete host.dataset.masonry
      for (const card of cards) card.style.removeProperty('grid-row-end')
    }
  }, [kind, items])
  if (!items.length)
    return (
      <EmptyState
        icon={<img src={art.search} width={132} alt="" />}
        title={t('没有匹配的条目', 'No matches')}
        description={t('请尝试其他分类或关键词。', 'Try another category or keyword.')}
      />
    )
  return (
    <div ref={grid} className={'catalog ' + kind}>
      {items.map((item) => {
        const to = '/' + kind + '/' + item.slug
        return (
          <article className="stage-card" key={item.slug} data-slug={item.slug}>
            <div className="stage-card-head">
              <Link className="stage-card-title" to={to}>
                {item.name}
              </Link>
              <Link
                className="stage-card-enter"
                to={to}
                aria-label={t('查看 ' + item.name + ' 详情', 'View ' + item.name + ' details')}
                tabIndex={-1}
              >
                <ArrowUpRight size={15} />
              </Link>
            </div>
            {kind === 'components' ? (
              <div className="stage-card-body is-live">
                <ComponentDemo slug={item.slug} />
              </div>
            ) : (
              <Link className="stage-card-body is-preview" to={to} aria-label={t('打开 ', 'Open ') + item.name}>
                <div className="stage-preview-host" inert aria-hidden>
                  {kind === 'blocks' ? (
                    <div className="stage-block" style={{ maxWidth: item.defaultSize.width }}>
                      <BlockDemo item={item} />
                    </div>
                  ) : (
                    <TemplatePreview item={item} />
                  )}
                </div>
              </Link>
            )}
          </article>
        )
      })}
    </div>
  )
}
