import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useTomoMotion } from '@tomo-design/motion'
import {
  Alert,
  Badge,
  Button,
  CodeBlock,
  CopyButton,
  copyText,
  Dialog,
  IconButton,
  SegmentedControl,
  Table,
  Tabs,
  useTomoAppearance,
  type UIComponentMeta,
} from '@tomo-design/ui'
import {
  Check,
  ChevronRight,
  Copy,
  Maximize2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { type Entry, type Kind, navigation } from '../catalog'
import { ComponentDemo } from '../demos/component-demos'
import { BlockDemo, TemplateDemo } from '../demos/catalog-demos'
import { useLanguage } from '../locale'
import { categoryZh, descriptionEn, motionEn } from '../metadata-en'
import { DesignDownload } from './DesignDownload'
import { Preview } from './Preview'
import { buildExport, inspectFrame } from './design'
import { SourceInfo } from './SourceInfo'

function CopyAction({
  label,
  text,
  icon,
}: {
  label: string
  text: string
  icon?: ReactNode
}) {
  const { t } = useLanguage()
  const [state, setState] = useState<'' | 'copied' | 'error'>('')
  useEffect(() => {
    if (state) {
      const timer = setTimeout(() => setState(''), 1800)
      return () => clearTimeout(timer)
    }
  }, [state])
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async () => {
        try {
          await copyText(text)
          setState('copied')
        } catch {
          setState('error')
        }
      }}
    >
      {state === 'copied' ? <Check size={14} /> : (icon ?? <Copy size={14} />)}
      <span aria-live="polite">
        {state === 'copied' ? t('已复制', 'Copied') : state === 'error' ? t('复制失败', 'Copy failed') : label}
      </span>
    </Button>
  )
}
function DesignInfo({
  make,
  save,
  index,
  syncKey,
}: {
  index: number
  make: () => ReturnType<typeof buildExport>
  save: ReactNode
  syncKey: string
}) {
  const { t } = useLanguage()
  const [data, setData] = useState<ReturnType<typeof inspectFrame>>(),
    [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    let tries = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = () => {
      if (cancelled) return
      try {
        setData(inspectFrame(make(), index))
        setError('')
      } catch (e) {
        if (tries < 12) {
          tries += 1
          timer = setTimeout(run, 80)
        } else {
          setError(String(e))
        }
      }
    }
    timer = setTimeout(run, 60)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [make, index, syncKey])
  if (error)
    return (
      <Alert variant="danger" title={t('无法生成画板', 'Could not build the board')}>
        {error}
      </Alert>
    )
  if (!data) return <p className="muted">{t('正在审计独立画板…', 'Checking the standalone board…')}</p>
  const { audit, html } = data
  return (
    <div className="stack">
      <div className="between wrap-row">
        <div className="row wrap-row">
          <Badge variant={audit.hasScript ? 'danger' : 'success'}>
            {audit.hasScript ? t('含脚本', 'Contains scripts') : t('无脚本', 'No scripts')}
          </Badge>
          <Badge variant={audit.hasExternalResource ? 'danger' : 'success'}>
            {audit.hasExternalResource
              ? t('含外链', 'External resources')
              : t('无外链', 'No external resources')}
          </Badge>
          <Badge>data-name · {audit.dataNameCount}</Badge>
          <Badge>{t('Token 引用', 'Token references')} · {audit.tokenRefCount}</Badge>
        </div>
        <div className="row wrap-row">{save}</div>
      </div>
      <CodeBlock language={t('独立画板 · HTML', 'Standalone board · HTML')} code={html} />
      <div className="between wrap-row">
        <span className="muted">Tomo MCP</span>
        <CopyAction label={t('复制 MCP', 'Copy MCP')} text={data.tomo} />
      </div>
      <CodeBlock language="set_tokens → write_html" code={data.tomo} />
    </div>
  )
}
function MotionDemo({ item }: { item: UIComponentMeta }) {
  const { t } = useLanguage()
  const [iteration, play] = useState(0),
    { reduced } = useTomoMotion()
  return (
    <div className="stack">
      <div className="row wrap-row">
        <Badge>{reduced ? t('已减少动效', 'Reduced motion') : t('完整动效', 'Full motion')}</Badge>
        <p className="muted">{t(item.motionSpec, motionEn(item.motionSpec))}</p>
      </div>
      <div className="demo-stage motion-stage">
        <div key={iteration} className={reduced ? '' : 'replay'}>
          <ComponentDemo slug={item.slug} />
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="justify-self-start"
        onClick={() => play(iteration + 1)}
      >
        <Play size={14} />
        {t('重新播放入场', 'Replay entrance')}
      </Button>
    </div>
  )
}
function Variants({ item }: { item: UIComponentMeta }) {
  return (
    <div className="variants">
      {item.variants.map((v) => (
        <article key={v}>
          <code>{v}</code>
          <div>
            <ComponentDemo slug={item.slug} variant={v} />
          </div>
        </article>
      ))}
    </div>
  )
}
function example(item: Entry, kind: Kind) {
  if (/^import /m.test(item.exampleCode)) return item.exampleCode
  const symbols = Array.from(new Set(Array.from(item.exampleCode.matchAll(/<([A-Z]\w*)/g), (m) => m[1])))
  return (
    'import { ' +
    symbols.join(', ') +
    ' } from "@tomo-design/' +
    (kind === 'components' ? 'ui' : kind) +
    '"\n\nexport function Example() {\n  return (\n    ' +
    item.exampleCode.split('\n').join('\n    ') +
    '\n  )\n}'
  )
}
export function Detail({ item, kind }: { item: Entry; kind: Kind }) {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance()
  const section = navigation.find(([to]) => to === '/' + kind)
  const description = t(item.description, descriptionEn(item))
  const { reduced } = useTomoMotion()
  const [stageTab, setStageTab] = useState('Preview'),
    [viewport, setViewport] = useState('1440'),
    [manualViewport, setManualViewport] = useState(false),
    [replayKey, setReplayKey] = useState(0),
    [error, setError] = useState('')
  const main = useRef<HTMLDivElement>(null),
    mobile = useRef<HTMLDivElement>(null),
    fullscreen = useRef<HTMLDivElement>(null)
  const template = kind === 'templates',
    component = kind === 'components',
    small = viewport === '390'
  const options = kind === 'blocks' ? ['1440', '768', '390'] : ['1440', '390']
  const code = example(item, kind),
    cli = './tomo-ui add ' + item.slug,
    registryCli = 'installCommand' in item ? item.installCommand : undefined
  const source = '@tomo-design/' + (component ? 'ui' : kind)
  const config = JSON.stringify(appearance)
  const prompt = t(
    `使用 ${source} 的 ${item.name} 实现以下场景。${description}\n沿用 TomoProvider，外观配置为 ${config}。请保留键盘操作和 data-name，并提供可运行的 React 19 TSX。\n`,
    `Use ${item.name} from ${source} for the following task. ${description}\nKeep TomoProvider with appearance ${config}. Preserve keyboard controls and data-name attributes. Provide runnable React 19 TSX.\n`,
  ) + code
  const height = template ? item.defaultSize.height : Math.max(item.defaultSize.height + 64, 420)
  const make = useCallback(() => {
    if (!main.current || (template && !mobile.current)) {
      throw new Error(t('预览尚未就绪，请稍后重试。', 'The preview is still loading. Try again shortly.'))
    }
    const node = main.current
    const width = component
      ? Math.max(item.defaultSize.width, node.scrollWidth)
      : template
        ? 1440
        : Number(viewport)
    return buildExport(item, appearance, [
      {
        node,
        width,
        height: Math.max(component ? item.defaultSize.height : height, node.scrollHeight),
        suffix: template ? 'desktop' : undefined,
      },
      ...(template && mobile.current
        ? [
            {
              node: mobile.current,
              width: 390,
              height: Math.max(844, mobile.current.scrollHeight),
              suffix: 'mobile',
            },
          ]
        : []),
    ])
  }, [appearance, component, height, item, template, viewport, t])

  const exportArchive = () => {
    try {
      make().save()
      setError('')
    } catch (e) {
      setError(String(e))
    }
  }

  const tocSections = useMemo(
    () => [
      { id: 'section-preview', label: t('预览', 'Preview') },
      ...('variants' in item ? [{ id: 'section-variants', label: t('变体', 'Variants') }] : []),
      ...('props' in item ? [{ id: 'section-props', label: t('属性', 'Props') }] : []),
      ...('motionSpec' in item ? [{ id: 'section-motion', label: t('动效', 'Motion') }] : []),
      { id: 'section-tomo', label: t('.tomo 设计稿', '.tomo designs') },
    ],
    [item, t],
  )
  const [activeSection, setActiveSection] = useState('section-preview')

  useEffect(() => {
    if (!component) return
    const els = tocSections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!els.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting)
        if (visible?.target.id) setActiveSection(visible.target.id)
      },
      { rootMargin: '-84px 0px -65% 0px', threshold: 0 },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [component, tocSections])

  const syncKey = JSON.stringify(appearance) + '|' + viewport + '|' + replayKey

  return (
    <div className={'detail-layout' + (component ? ' has-toc' : '')}>
      <article className="detail">
        <header className="detail-header">
          <nav className="row crumbs" aria-label={t('面包屑', 'Breadcrumb')}>
            <Link to={'/' + kind}>{section && t(section[1], section[2])}</Link>
            <ChevronRight size={13} />
            <span>{t(categoryZh(item.category), item.category)}</span>
            <ChevronRight size={13} />
            <span className="crumbs-current">{item.name}</span>
          </nav>
          <h1>{item.name}</h1>
          <p className="detail-desc">{description}</p>
          <SourceInfo item={item} detail />
          <div className="row wrap-row detail-actions">
            <DesignDownload action="export" onSave={exportArchive} />
            <CopyAction
              label={t('复制 AI Prompt', 'Copy AI prompt')}
              text={prompt}
              icon={<Sparkles size={14} />}
            />
            <CopyAction label={t('复制代码', 'Copy code')} text={code} />
          </div>
          <div className="detail-install">
            <span className="detail-install-prompt" aria-hidden>
              $
            </span>
            <code>{cli}</code>
            <CopyButton text={cli} size="sm" />
          </div>
          {error && (
            <Alert variant="danger" title={t('导出失败', 'Export failed')}>
              {error}
            </Alert>
          )}
        </header>

        <section
          id="section-preview"
          className={
            'detail-stage ' +
            (stageTab === 'Code' ? 'is-code' : 'is-preview') +
            (component ? ' is-component' : ' has-iframe')
          }
        >
          <div className="detail-stage-bar">
            <Tabs
              variant="pill"
              className="stage-mode-tabs"
              label={t('舞台视图', 'Stage view')}
              value={stageTab}
              onValueChange={setStageTab}
              items={[
                { label: t('预览', 'Preview'), value: 'Preview' },
                { label: t('代码', 'Code'), value: 'Code' },
              ]}
            />
            <div className="row wrap-row detail-stage-controls">
              <SegmentedControl
                label={t('预览宽度', 'Preview width')}
                value={viewport}
                onValueChange={(next) => {
                  setViewport(next)
                  setManualViewport(true)
                }}
                options={options.map((value) => ({
                  value,
                  label: component
                    ? value === '390'
                      ? t('紧凑', 'Compact')
                      : t('桌面', 'Desktop')
                    : template
                      ? value === '390'
                        ? t('移动端 390px', 'Mobile 390px')
                        : t('桌面端', 'Desktop')
                      : value + 'px',
                }))}
              />
              <IconButton
                size="sm"
                variant="secondary"
                label={t('重播演示', 'Replay demo')}
                title={t('重播演示', 'Replay demo')}
                onClick={() => setReplayKey((k) => k + 1)}
              >
                <RotateCcw size={15} />
              </IconButton>
              {template && (
                <Dialog
                  className="full-preview"
                  title={item.name}
                  trigger={
                    <Button size="sm" variant="secondary">
                      <Maximize2 size={14} />
                      {t('全屏', 'Fullscreen')}
                    </Button>
                  }
                >
                  <Preview
                    title={item.name + t(' 全屏', ' fullscreen')}
                    width={Number(viewport)}
                    height={small ? 844 : height}
                    autoFit={false}
                    source={fullscreen}
                  >
                    <TemplateDemo item={item} mobile={small} />
                  </Preview>
                </Dialog>
              )}
            </div>
          </div>

          <div className={stageTab === 'Preview' ? 'detail-stage-body' : 'parked'} inert={stageTab !== 'Preview'}>
            {component ? (
              <div className={'detail-component-canvas ' + (small ? 'compact' : '')}>
                <div
                  key={replayKey}
                  className={'component-frame' + (!reduced && replayKey > 0 ? ' replay' : '')}
                  ref={main}
                  style={{
                    width: '100%',
                    maxWidth: `min(100%, ${Math.max(480, item.defaultSize.width)}px)`,
                  }}
                >
                  <ComponentDemo slug={item.slug} />
                </div>
              </div>
            ) : template ? (
              <>
                <div className={small ? 'parked' : ''} inert={small}>
                  <Preview
                    width={1440}
                    height={height}
                    autoFit={false}
                    title={item.name + t(' 桌面', ' desktop')}
                    source={main}
                  >
                    <div key={replayKey} className={!reduced && replayKey > 0 ? 'replay' : undefined}>
                      <TemplateDemo item={item} mobile={false} />
                    </div>
                  </Preview>
                </div>
                <div className={small ? '' : 'parked'} inert={!small}>
                  <Preview
                    width={390}
                    height={844}
                    autoFit={false}
                    title={item.name + t(' 移动', ' mobile')}
                    source={mobile}
                  >
                    <div key={replayKey} className={!reduced && replayKey > 0 ? 'replay' : undefined}>
                      <TemplateDemo item={item} mobile />
                    </div>
                  </Preview>
                </div>
              </>
            ) : (
              <Preview
                title={item.name}
                width={Number(viewport)}
                height={height}
                autoFit={!manualViewport}
                source={main}
              >
                <div
                  key={replayKey}
                  className={'block-frame' + (!reduced && replayKey > 0 ? ' replay' : '')}
                  style={{ maxWidth: item.defaultSize.width }}
                >
                  <BlockDemo item={item} />
                </div>
              </Preview>
            )}
          </div>

          {stageTab === 'Code' && (
            <div className="detail-code-body">
              <CodeBlock code={code} language="React · TSX" />
              <CodeBlock code={cli} language={t('离线 CLI', 'Offline CLI')} />
              {registryCli && <CodeBlock code={registryCli} language="shadcn Registry" />}
            </div>
          )}
        </section>

        <div className="detail-sections">
          {'variants' in item && item.variants.length > 0 && (
            <section id="section-variants" className="detail-section">
              <div className="detail-section-head">
                <h2>{t('变体', 'Variants')}</h2>
                <span className="muted">
                  {item.variants.length} {t('种预设', item.variants.length === 1 ? 'preset' : 'presets')}
                </span>
              </div>
              <Variants item={item} />
            </section>
          )}

          {'props' in item && item.props.length > 0 && (
            <section id="section-props" className="detail-section">
              <div className="detail-section-head">
                <h2>{t('属性', 'Props')}</h2>
                <span className="muted">{item.props.length}</span>
              </div>
              <Table
                headers={[t('属性', 'Prop'), t('类型', 'Type'), t('必填', 'Required')]}
                rows={item.props.map((p) => [
                  <code>{p.name}</code>,
                  <code>{p.type}</code>,
                  p.required ? t('是', 'Yes') : t('否', 'No'),
                ])}
              />
            </section>
          )}

          {'motionSpec' in item && (
            <section id="section-motion" className="detail-section">
              <div className="detail-section-head">
                <h2>{t('动效', 'Motion')}</h2>
              </div>
              <MotionDemo item={item} />
            </section>
          )}

          <section id="section-tomo" className="detail-section">
            <div className="detail-section-head">
              <h2>{t('.tomo 设计稿', '.tomo designs')}</h2>
              <span className="muted">{t('可编辑 HTML · MCP', 'Editable HTML · MCP')}</span>
            </div>
            <DesignInfo
              make={make}
              syncKey={syncKey}
              index={template && small ? 1 : 0}
              save={<DesignDownload onSave={exportArchive} />}
            />
          </section>
        </div>
      </article>

      {component && (
        <aside className="detail-toc" aria-label={t('本页目录', 'On this page')}>
          <div className="detail-toc-title">{t('本页目录', 'On this page')}</div>
          <nav>
            {tocSections.map((section) => (
              <button
                type="button"
                key={section.id}
                aria-current={activeSection === section.id ? 'true' : undefined}
                onClick={() => {
                  setActiveSection(section.id)
                  document.getElementById(section.id)?.scrollIntoView({
                    behavior: reduced ? 'auto' : 'smooth',
                    block: 'start',
                  })
                }}
              >
                {section.label}
              </button>
            ))}
          </nav>
        </aside>
      )}
    </div>
  )
}
