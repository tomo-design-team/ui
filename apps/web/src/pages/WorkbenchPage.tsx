import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight, Blocks, FolderOpen, Maximize2, MessageSquare, Moon,
  PanelLeft, Scan, Settings2, Sun, SwatchBook, Type, ZoomIn,
} from 'lucide-react'
import { Button, Dialog, IconButton } from '@tomo-design/ui'
import { assertSafeHtml, packTomoArchive, type CapeArchiveBuildOptions, type CapeFrameSpec } from '@tomo-design/cape-adapter/browser'
import source from 'virtual:tomo-workbench'
import { DesignDownload } from '../components/DesignDownload'
import { download } from '../components/design'
import { useLanguage } from '../locale'
import '../styles/workbench.css'

const shortcuts: Record<string, [typeof Sun, string, string, string]> = {
  '01': [SwatchBook, '项目变量', 'Variables', 'Page properties and project variables'],
  '02': [Type, '字体选择', 'Fonts', 'Text editing and font browser'],
  '03': [PanelLeft, '组件', 'UI kit', 'Tomo workbench components'],
  '04': [FolderOpen, '项目库', 'Projects', 'Project library and folders'],
  '05': [Sun, '浅色编辑', 'Editor', 'Light editor with expanded sidebar'],
  '06': [Moon, '深色总览', 'Overview', 'Dark board overview with collapsed sidebar'],
  '07': [MessageSquare, '区域批注', 'Notes', 'Area comments and replies'],
  '08': [Settings2, '画布设置', 'Settings', 'Canvas preferences'],
}

let cachedProject = typeof source === 'string' ? undefined : source

async function loadProject(url: string, signal: AbortSignal): Promise<CapeArchiveBuildOptions> {
  const response = await fetch(url, { signal })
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

export default function WorkbenchPage() {
  const { t } = useLanguage()
  const [project, setProject] = useState(cachedProject)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (project || failed || typeof source !== 'string') return
    const controller = new AbortController()
    const { signal } = controller
    loadProject(source, signal).then(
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

  if (project) return <Gallery project={project} />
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

function Board({ frame, original, title }: { frame: CapeFrameSpec; original: boolean; title: string }) {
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

function Gallery({ project }: { project: CapeArchiveBuildOptions }) {
  const { t } = useLanguage()
  const [id, select] = useState('05')
  const [original, setOriginal] = useState(false)
  const [wide, setWide] = useState(false)
  const boards = project.pages.flatMap((page) => page.frames).map((frame) => {
    const [Icon, label, labelEn, detail] = shortcuts[frame.id] ?? [PanelLeft, frame.name, frame.name, frame.name]
    return { frame, Icon, label, labelEn, titleEn: frame.id + '  ' + detail }
  })
  const { frame, label, labelEn, titleEn } = boards.find((b) => b.frame.id === id) ?? boards[0]
  const title = t(frame.name, titleEn)
  const toggleSize = (
    <Button variant="ghost" size="sm" aria-pressed={original} onClick={() => setOriginal(!original)}>
      {original ? <Scan size={16} /> : <ZoomIn size={16} />}
      {original ? t('适合窗口', 'Fit to window') : t('原尺寸', 'Actual size')}
    </Button>
  )
  return (
    <div className="wrap workbench-gallery">
      <div className="gallery-heading">
        <div>
          <h1>{t('Tomo 工作台', 'Tomo Workbench')}</h1>
          <p>
            v{__TOMO_RELEASE__.version} · {project.pages.length} {t('页', 'pages')} ·{' '}
            {boards.length} {t('张画板', 'boards')} · {project.tokens!.tokens.length} {t('个设计变量', 'design tokens')}
          </p>
        </div>
        <div className="gallery-actions">
          <DesignDownload
            size="md"
            onSave={() => download('Tomo-Workbench.tomo', packTomoArchive(project))}
          />
        </div>
      </div>
      <div className="gallery-body">
        <aside aria-label={t('选择画板', 'Choose a board')}>
          <h2>{t('画板', 'Boards')}</h2>
          {boards.map(({ frame, Icon, label, labelEn, titleEn }) => (
            <button
              key={frame.id}
              title={t(frame.name, titleEn)}
              data-frame-id={frame.id}
              aria-pressed={id === frame.id}
              onClick={() => {
                select(frame.id)
                setOriginal(false)
              }}
            >
              <Icon size={16} aria-hidden /> {t(label, labelEn)} <small>{frame.id}</small>
            </button>
          ))}
        </aside>
        <section aria-label={t('设计稿预览', 'Design preview')} className="gallery-stage">
          <div className="gallery-bar">
            <span aria-live="polite">
              {frame.id} {t(label, labelEn)}{' '}
              <small>
                {frame.width} × {frame.height}
              </small>
            </span>
            <div className="row">
              {toggleSize}
              <Dialog
                title={title}
                className="gallery-dialog"
                open={wide}
                onOpenChange={setWide}
                trigger={
                  <IconButton label={t('放大预览', 'Enlarge preview')} title={t('放大预览', 'Enlarge preview')}>
                    <Maximize2 size={16} />
                  </IconButton>
                }
              >
                {wide && <Board frame={frame} original={original} title={title} />}
                <div>{toggleSize}</div>
              </Dialog>
            </div>
          </div>
          {!wide && <Board key={id} frame={frame} original={original} title={title} />}
        </section>
      </div>
      <div className="gallery-notes">
        <span>
          {t(
            '在 Tomo 中打开下载的 .tomo 设计稿，即可编辑图层和设计变量。',
            'Open the downloaded .tomo file in Tomo to edit layers and design tokens.',
          )}
        </span>
        <Link to="/docs/cli">
          <Blocks size={15} /> {t('用 CLI 贡献设计稿', 'Contribute designs with the CLI')} <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  )
}
