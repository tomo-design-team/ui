import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { TomoProvider, Toaster, useTomoAppearance } from '@tomo-design/ui'
import { useLanguage } from '../locale'
import { frameStyles } from './design'

// A distinct layout viewport keeps responsive utility breakpoints accurate even
// when an explicit desktop size is scaled down to fit a narrow screen.
export function Preview({
  width,
  height,
  children,
  title,
  source,
  autoFit = true,
}: {
  width: number
  height: number
  children: ReactNode
  title: string
  source: RefObject<HTMLDivElement | null>
  autoFit?: boolean
}) {
  const { locale } = useLanguage()
  const { appearance } = useTomoAppearance()
  // Changes made inside the Appearance Panel example belong to this preview.
  // Selecting a new global theme takes precedence without remounting the demo.
  const [preview, setPreview] = useState<{ base: typeof appearance; value: typeof appearance }>()
  const theme = preview?.base === appearance ? preview.value : appearance
  const container = useRef<HTMLDivElement>(null),
    frame = useRef<HTMLIFrameElement>(null)
  const [body, setBody] = useState<HTMLElement | null>(null),
    [available, setAvailable] = useState(0),
    [contentHeight, setContentHeight] = useState(height)

  useLayoutEffect(() => {
    const el = container.current!,
      doc = frame.current!.contentDocument!
    const style = doc.createElement('style')
    // Only the live iframe can use the site's font URLs. Keep frameStyles() portable for .tomo.
    const fonts = document.querySelector('style#tomo-fonts')?.textContent ?? ''
    style.textContent = fonts + '\n' + frameStyles()
    doc.head.append(style)
    doc.body.style.margin = '0'
    doc.body.style.background = 'transparent'
    doc.documentElement.style.background = 'transparent'
    if (el.clientWidth) setAvailable(el.clientWidth)
    const resize = new ResizeObserver(() => {
      if (el.clientWidth) setAvailable(el.clientWidth)
    })
    resize.observe(el)
    setBody(doc.body)
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
      }
    }
    doc.addEventListener('keydown', shortcut)
    return () => {
      resize.disconnect()
      style.remove()
      doc.removeEventListener('keydown', shortcut)
    }
  }, [])

  useLayoutEffect(() => {
    if (body) body.ownerDocument.documentElement.lang = locale
  }, [body, locale])

  const renderWidth =
    autoFit && available > 0 && available < width ? Math.max(280, Math.floor(available)) : width
  const scale = available > 0 ? Math.min(1, available / renderWidth) : 1

  useLayoutEffect(() => {
    setContentHeight(height)
  }, [height, renderWidth])

  useLayoutEffect(() => {
    if (!body || !source.current) return
    const target = source.current
    const measure = () => {
      const rectH = target.getBoundingClientRect().height
      const measured = Math.max(height, Math.ceil(target.scrollHeight), Math.ceil(rectH))
      const next = Math.min(measured, 3200)
      setContentHeight((prev) => (Math.abs(prev - next) > 1 ? next : prev))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(target)
    const mo = new MutationObserver(measure)
    mo.observe(target, { childList: true, subtree: true, attributes: true })
    measure()
    const raf = requestAnimationFrame(measure)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
    }
  }, [body, height, renderWidth, source])

  const actualHeight = Math.max(height, contentHeight)
  const framed = available > 0 && renderWidth * scale < available - 24

  return (
    <div ref={container} className="viewport" data-framed={framed ? 'true' : undefined}>
      <div
        className="viewport-frame"
        style={{
          width: Math.round(renderWidth * scale),
          height: Math.round(actualHeight * scale),
          margin: 'auto',
        }}
      >
        <iframe
          ref={frame}
          title={title}
          width={renderWidth}
          height={actualHeight}
          style={{
            width: renderWidth,
            height: actualHeight,
            transform: scale < 1 ? 'scale(' + scale + ')' : undefined,
            transformOrigin: 'top left',
          }}
        />
        {body &&
          createPortal(
            <TomoProvider appearance={theme} onAppearanceChange={value => setPreview({ base: appearance, value })}>
              <div ref={source} className="frame-content" style={{ minHeight: height }}>
                {children}
              </div>
              <Toaster />
            </TomoProvider>,
            body,
          )}
      </div>
    </div>
  )
}
