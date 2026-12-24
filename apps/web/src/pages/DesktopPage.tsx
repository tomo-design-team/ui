import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Download, FileBox, Monitor, RotateCw } from 'lucide-react'
import { SegmentedControl } from '@tomo-design/ui'
import { Board, WorkbenchProject } from '../components/WorkbenchBoards'
import { parseDesktopReleases, type DesktopRelease } from '../desktop-release'
import { useLanguage } from '../locale'
import '../styles/desktop.css'

const base = new URL(import.meta.env.BASE_URL, window.location.href)
const processors = { arm64: 'Apple silicon', x64: 'Intel', universal: 'Universal' }

function useDesktopReleases() {
  const [releases, setReleases] = useState<DesktopRelease[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (failed) return
    const controller = new AbortController()
    const { signal } = controller
    async function read() {
      const response = await fetch(new URL('releases/latest.json', base), { cache: 'no-store', signal })
      if (!response.ok) throw new Error('Desktop manifest HTTP ' + response.status)
      const result = parseDesktopReleases(await response.json(), base)
      if (!signal.aborted) setReleases(result)
    }
    read().catch(() => { if (!signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [failed])
  return { releases, failed, retry: () => setFailed(false) }
}

function DesktopActions({ board }: { board: string }) {
  const { t } = useLanguage()
  const { releases, failed, retry } = useDesktopReleases()
  const [channel, setChannel] = useState('stable')
  const current = releases?.find(item => item.channel === channel) ?? releases?.[0]
  const channelName = (value: string) => value === 'stable' ? t('稳定版', 'Stable') : t('测试版', 'Beta')
  return (
    <div className="desktop-releases">
      {current && releases && (
        <>
          <div className="desktop-channels">
            {releases.length > 1 ? (
              <SegmentedControl label={t('发布通道', 'Release channel')} value={current.channel}
                options={releases.map(item => ({ value: item.channel, label: channelName(item.channel) }))}
                onValueChange={setChannel} />
            ) : channelName(current.channel)}
            <span aria-live="polite">{current.version}</span>
            {current.minimumMacOS && <span>macOS {current.minimumMacOS}+</span>}
          </div>
          <div className="desktop-downloads">
            {current.artifacts.map(({ arch, format, href, bytes, sha256 }, index) => (
              <div className="desktop-installer" key={arch}>
                <a className={index ? 'cta' : 'cta primary'} href={href} download
                  aria-describedby={current.notarized === false ? 'desktop-signing-note' : undefined}>
                  <Download size={17} aria-hidden />
                  {t('下载', 'Download')} · {processors[arch]} <small>{format.toUpperCase()}</small>
                </a>
                {sha256 && <details>
                  <summary>{bytes && ((bytes / 1e6).toFixed(1) + ' MB · ')}{t('查看 SHA-256', 'Show SHA-256')}</summary>
                  <code>{sha256}</code>
                </details>}
              </div>
            ))}
          </div>
          {current.notarized === false && (
            <p className="desktop-signing-note" id="desktop-signing-note">
              {t('此版本未经 Apple 公证，macOS 默认会阻止首次打开。', 'This build has not been notarized by Apple. macOS blocks it by default on first launch.')}
            </p>
          )}
        </>
      )}
      <div className="desktop-links">
        <Link className={'desktop-preview-link ' + (current ? 'text-link' : 'cta primary')}
          to="/workbench" search={{ board }}>
          <Monitor size={17} aria-hidden /> {t('预览工作台', 'Preview workspace')}
        </Link>
        <Link className="desktop-guide" to="/docs/tomo">
          <FileBox size={16} aria-hidden /> {t('.tomo 设计稿', '.tomo files')} <ArrowUpRight size={14} aria-hidden />
        </Link>
      </div>
      {!current && (failed ? (
        <p role="alert" className="desktop-status">
          {t('无法获取下载信息', 'Could not load downloads.')}
          <button className="text-link" type="button" onClick={retry}>
            <RotateCw size={13} aria-hidden />{t('重试', 'Retry')}
          </button>
        </p>
      ) : (
        <p role="status" className="desktop-status">
          {releases
            ? t('macOS 安装包暂未开放下载', 'macOS downloads are not available yet.')
            : t('正在检查可用版本…', 'Checking for releases…')}
        </p>
      ))}
    </div>
  )
}

export default function DesktopPage() {
  const { t } = useLanguage()
  const [board, setBoard] = useState('05')
  const scenes = [
    { value: '05', label: t('编辑', 'Edit'), detail: t('在画布上调整文字、图层和颜色。', 'Adjust text, layers and colors on the canvas.') },
    { value: '06', label: t('对比', 'Compare'), detail: t('并排查看多张画板，挑选更合适的方案。', 'Review designs side by side on one canvas.') },
    { value: '07', label: t('批注', 'Comment'), detail: t('框选画面中的细节，查看批注和回复。', 'See comments and replies pinned to a selection.') },
  ]
  const scene = scenes.find(item => item.value === board)!
  return (
    <div className="wrap desktop-page">
      <section className="desktop-intro">
        <img src={import.meta.env.BASE_URL + 'tomo-mac.webp'} width={96} height={96} alt="" />
        <h1>Tomo <span>for Mac</span></h1>
        <p>{t('把 .tomo 设计稿带到 Mac 上。', 'Open .tomo designs on your Mac.')}<br />
          {t('在同一张画布上编辑、对比和批注。', 'Edit, compare and comment on one canvas.')}</p>
        <DesktopActions board={board} />
      </section>
      <figure className="desktop-showcase">
        <div className="desktop-window">
          <WorkbenchProject>{project => {
            const frames = project.pages.flatMap(page => page.frames)
            const frame = frames.find(item => item.id === board) ?? frames[0]
            return <Board frame={frame} original={false} title={t('工作台预览 · ', 'Workspace preview · ') + scene.label} />
          }}</WorkbenchProject>
        </div>
        <figcaption>
          <SegmentedControl className="desktop-scenes" label={t('预览场景', 'Preview scene')}
            options={scenes} value={board} onValueChange={setBoard} />
          <span aria-live="polite">{scene.detail}</span>
        </figcaption>
      </figure>
    </div>
  )
}
