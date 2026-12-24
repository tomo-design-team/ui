import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@tomo-design/ui'
import { assertSafeHtml, type CapeArchiveBuildOptions, type CapeFrameSpec } from '@tomo-design/cape-adapter/browser'
import { useLanguage } from '../locale'
import '../styles/board.css'

let cachedProject: CapeArchiveBuildOptions | undefined

async function loadProject(signal: AbortSignal): Promise<CapeArchiveBuildOptions> {
  // Keep the download page usable even if the much larger board payload is unavailable.
  const { default: source } = await import('virtual:tomo-workbench')
  if (typeof source !== 'string') return source
  const response = await fetch(source, { signal })
  if (!response.ok) throw new Error('Workbench HTTP ' + response.status)
  const bytes = new Uint8Array(await response.arrayBuffer())
  // Some hosts already decode the payload via Content-Encoding.
  const body = bytes[0] === 0x1f && bytes[1] === 0x8b
    ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    : bytes
  const project: CapeArchiveBuildOptions = await new Response(body).json()
  const frames = project.pages.flatMap((page) => page.frames)
  if (!frames.length || !Array.isArray(project.tokens?.tokens)) throw new Error('Invalid workbench')
  for (const frame of frames) assertSafeHtml(frame.html)
  return project
}

export function WorkbenchProject({ children }: { children: (project: CapeArchiveBuildOptions) => ReactNode }) {
  const { t } = useLanguage()
  const [project, setProject] = useState(cachedProject)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (project || failed) return
    const controller = new AbortController()
    const { signal } = controller
    loadProject(signal).then(
      (value) => {
        if (signal.aborted) return
        cachedProject = value
        setProject(value)
      },
      () => {
        if (!signal.aborted) setFailed(true)
      },
    )
    return () => controller.abort()
  }, [project, failed])

  if (project) return children(project)
  if (failed) return (
    <div role="alert" className="route-loading">
      <p>{t('工作台画板加载失败', 'Failed to load workbench boards')}</p>
      <Button onClick={() => setFailed(false)}>{t('重试', 'Retry')}</Button>
    </div>
  )
  return (
    <div role="status" className="route-loading">
      <div className="route-loading-track" aria-hidden="true">
        <div className="route-loading-fill" />
      </div>
      <p className="route-loading-label">{t('正在打开工作台画板', 'Opening Workbench')}…</p>
    </div>
  )
}

export function Board({ frame, original, title }: { frame: CapeFrameSpec; original: boolean; title: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0)
  useLayoutEffect(() => {
    const el = host.current!
    const resize = () => setFit(Math.min(el.clientWidth / frame.width, el.clientHeight / frame.height, 1))
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [frame])
  const scale = original ? 1 : fit
  return (
    <div className="board-window" ref={host} tabIndex={original ? 0 : -1} aria-label={title}>
      <div style={{ width: frame.width * scale, height: frame.height * scale }}>
        <iframe
          key={frame.id}
          sandbox=""
          tabIndex={-1}
          data-board={frame.id}
          title={title}
          srcDoc={frame.html}
          style={{ width: frame.width, height: frame.height, transform: 'scale(' + scale + ')' }}
        />
      </div>
    </div>
  )
}
