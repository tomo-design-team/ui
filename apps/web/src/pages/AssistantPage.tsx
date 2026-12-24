import { useRef, useState, type PointerEvent } from 'react'
import {
  ArrowUp, ChartLine, Check, CodeXml, FileCode2, GitBranch, Info, Layers,
  PanelRight, RotateCcw, Sparkles, X,
} from 'lucide-react'
import { ApprovalRequest } from '@tomo-design/blocks'
import {
  Badge, Button, IconButton, SegmentedControl, Surface, Textarea, useTomoAppearance, useTomoLocale,
} from '@tomo-design/ui'
import { TomoIllustration } from '../components/brand'
import '../styles/assistant.css'

function usePrompt() {
  const { t } = useTomoLocale()
  return t('修复趋势图，把缺失记录和真实的零值区分开，再加上悬停提示。',
    'Fix the trend chart. Show gaps for missing records, keep true zeroes and add hover details.')
}
const samples = [36, 83, 42, null, 66, 0, 78]
const total = samples.reduce<number>((sum, n) => sum + (n ?? 0), 0)
const before = 'export const chart = {\n  missing: "zero",\n}'
const after = 'export const chart = {\n  missing: "gap",\n  showTooltip: true,\n}'
const entries = [
  { key: 'original', label: '查看原图', en: 'Original chart', icon: ChartLine },
  { key: 'code', label: '阅读代码', en: 'View code', icon: CodeXml },
  { key: 'review', label: '审阅变更', en: 'Review changes', icon: Layers },
] as const
type Entry = (typeof entries)[number]['key'] | 'start'
type Decision = 'pending' | 'approved' | 'rejected' | 'edit'

function FileLabel() {
  return <code className="ta-file"><FileCode2 size={15} />src/usage.ts</code>
}

function Welcome({ launch }: { launch: (key: Entry) => void }) {
  const { t } = useTomoLocale()
  const prompt = usePrompt()
  return (
    <div className="ta-welcome">
      <div className="ta-art">
        <svg viewBox="0 0 720 350" fill="none" aria-hidden="true">
          <g transform="rotate(-14 360 183)" stroke="currentColor" strokeWidth="1.5">
            <ellipse cx="360" cy="183" rx="288" ry="78" strokeDasharray="4 7" opacity=".4" />
            <rect x="553" y="122" width="9" height="9" fill="var(--solid)" rx="2" />
            <circle cx="143" cy="234" r="5" fill="var(--solid)" />
          </g>
          <g transform="rotate(14 360 182)" opacity=".55">
            <ellipse cx="360" cy="182" rx="237" ry="79" stroke="currentColor" />
            <circle cx="590" cy="201" r="4" fill="currentColor" />
          </g>
          <path d="M133 109v18m-9-9h18M543 263v12m-6-6h12" stroke="currentColor" strokeWidth="2" />
        </svg>
        <TomoIllustration scene="agent" alt="" />
      </div>
      <h1>{t('你好，我是', 'Hi, I’m')} <span>Tomo</span></h1>
      <p>{t("一起看看今天的设计。", "Let’s look at your design together.")}</p>
      <Surface className="ta-prompt">
        <div className="row">
          <FileLabel />
          <span className="ta-meta"><GitBranch size={14} />main</span>
        </div>
        <p>{prompt}</p>
        <div className="between">
          <div className="ta-meta"><Sparkles size={16} />{t("Tomo 助手", "Tomo Assistant")} <span>{t("本地演示", "Local demo")}</span></div>
          <Button onClick={() => launch('start')}><ArrowUp size={17} />{t("运行示例", "Run demo")}</Button>
        </div>
      </Surface>
      <div className="ta-shortcuts">
        {entries.map(({ key, icon: Icon, label, en }) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => launch(key)}>
            <Icon size={15} />{t(label, en)}
          </Button>
        ))}
      </div>
    </div>
  )
}

function UsageChart({ proposed }: { proposed: boolean }) {
  const { t } = useTomoLocale()
  const [day, setDay] = useState(3)
  const points = proposed ? samples : samples.map(n => n ?? 0)
  const value = points[day]
  const caption = t('12 月 ' + (16 + day) + ' 日', 'Dec ' + (16 + day)) + ' · ' +
    (value === null ? t('暂无数据', 'No data') : value + ' MB')
  // The break in the proposed chart is intentional. Zero still draws on the baseline.
  const runs: string[][] = [[]]
  points.forEach((n, i) => {
    if (n === null) runs.push([])
    else runs[runs.length - 1].push(i * 100 + ',' + (100 - n))
  })
  function pick(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    setDay(Math.max(0, Math.min(6, Math.round(6 * (e.clientX - rect.left) / rect.width))))
  }
  return (
    <Surface material="inset" className="ta-chart">
      <div className="between"><h2>{t("用量概览", "Usage overview")}</h2><small>{t("2026 年 12 月 16 – 22 日", "Dec 16–22, 2026")}</small></div>
      <p>{t("产品设计 · 已记录", "Product design · Recorded")}</p>
      <div><strong>{total}</strong> MB</div>
      <div className="ta-plot" role="slider" tabIndex={0} aria-label={t("写入量，按方向键查看日期", "Daily writes. Use arrow keys to change the date.")}
        aria-valuemin={16} aria-valuemax={22} aria-valuenow={16 + day} aria-valuetext={caption}
        onPointerMove={pick} onPointerDown={pick}
        onKeyDown={e => {
          const steps: Record<string, number> = { ArrowLeft: day - 1, ArrowRight: day + 1, Home: 0, End: 6 }
          if (!Object.hasOwn(steps, e.key)) return
          e.preventDefault()
          setDay(Math.max(0, Math.min(6, steps[e.key])))
        }}
      >
        <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ta-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".28" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map(y => (
            <path key={y} d={'M0 ' + y + 'h600'} stroke="var(--border)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
          ))}
          {runs.map(run => {
            const d = 'M' + run.join(' L')
            return (
              <g key={run[0]}>
                <path d={d + 'V100 H' + run[0].split(',')[0] + 'Z'} fill="url(#ta-fill)" />
                <path d={d} stroke="currentColor" strokeWidth="2.6" fill="none" vectorEffect="non-scaling-stroke" />
              </g>
            )
          })}
        </svg>
        {[0, 25, 50, 75, 100].map(n => <small key={n} style={{bottom: n + '%'}}>{n}</small>)}
        {points.map((n, i) => (
          <div className="ta-sample" key={i} style={{left: (i / 6 * 100) + '%'}} data-active={i === day}>
            {n !== null && <i style={{bottom: n + '%'}} />}
            <span>{16 + i}{t(' 日', '')}</span>
            {i === day && <b style={{transform: 'translateX(-' + i / 6 * 100 + '%)'}}>{caption}</b>}
          </div>
        ))}
      </div>
      <div className="between"><small>{t("●　写入流量", "●　Writes")}</small><small>{t("单位 MB", "Unit MB")}</small></div>
    </Surface>
  )
}

function Conversation() {
  const { t } = useTomoLocale()
  const [messages, setMessages] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  return (
    <>
      <div ref={end} aria-live="polite">
        {messages.map((text, i) => <p key={i} className="ta-bubble">{text}</p>)}
      </div>
      <Surface className="ta-compose">
        <form onSubmit={e => {
          e.preventDefault()
          if (!draft.trim()) return
          setMessages([...messages, draft.trim()])
          setDraft('')
          requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'nearest' }))
        }}>
          <div className="between"><FileLabel /><span className="ta-meta"><GitBranch size={14} />main</span></div>
          <Textarea aria-label={t("补充说明", "Follow-up message")} value={draft} rows={2} maxLength={400}
            placeholder={t("描述下一步，或补充上下文…", "Describe the next step or add context…")} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || e.key !== 'Enter' || e.shiftKey) return
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }}
          />
          <div className="between">
            <small>{t("本地演示，消息仅在本页显示", "Demo messages stay on this page")}</small>
            <IconButton type="submit" variant="primary" label={t("添加消息", "Add message")} disabled={!draft.trim()}><ArrowUp size={17} /></IconButton>
          </div>
        </form>
      </Surface>
    </>
  )
}

function Review({ entry, reset }: { entry: Entry; reset: () => void }) {
  const { t } = useTomoLocale()
  const prompt = usePrompt()
  const [pane, setPane] = useState(() => entry !== 'start' || !matchMedia('(max-width: 900px)').matches)
  const [view, setView] = useState(entry === 'code' ? 'code' : 'preview')
  const [proposed, setProposed] = useState(entry === 'review' || entry === 'start')
  const [decision, setDecision] = useState<Decision>('pending')
  const updated = decision === 'approved'
  const resultLabel = updated ? t("更新后", "Updated") : t("拟议变更", "Proposed")
  function decide(value: Decision) {
    setDecision(value)
    setProposed(value === 'approved' || value === 'pending')
  }
  return (
    <div className="ta-work" data-preview={pane}>
      <div className="between ta-bar">
        <h1>{t("修复用量趋势图", "Fix the usage chart")}</h1>
        <div className="row">
          <Button variant="ghost" size="sm" onClick={reset}><RotateCcw size={15} />{t("重置", "Reset")}</Button>
          <IconButton label={t("切换预览", "Toggle preview")} variant={pane ? 'accent' : 'secondary'} aria-pressed={pane}
            onClick={() => setPane(!pane)}><PanelRight size={17} /></IconButton>
        </div>
      </div>
      <div className="ta-columns">
        <section className="ta-thread" aria-label={t("本地会话", "Local conversation")}>
          <p className="ta-bubble">{prompt}</p>
          <h2><TomoIllustration scene="agent" alt="" />{t("Tomo 助手", "Tomo Assistant")} <span className="ta-meta"><GitBranch size={14} />main</span><small>{t("本地演示", "Local demo")}</small></h2>
          <p>{t("12 月 19 日没有写入记录，21 日的写入量是 0 MB。我会在 19 日断开曲线，保留 21 日的零值点。", "December 19 has no record. December 21 has a recorded value of 0 MB. I’ll leave a gap on the 19th and keep the zero on the 21st.")}</p>
          <details>
            <summary><Check size={16} />{t("示例检查已完成", "Demo checks complete")}</summary>
            <p>{t("示例文件 src/usage.ts · 类型检查通过", "Sample file src/usage.ts · Type check passed")}</p>
          </details>
          <ApprovalRequest requestId="assistant-chart" title={t('审阅变更', 'Review changes')} agentName={t("Tomo 助手", "Tomo Assistant")} summary={t("你的决定仅影响此处展示的示例。", "Your decision only affects this demo.")}
            onApprove={() => decide('approved')} onReject={() => decide('rejected')}
            onRequestEdit={() => decide('edit')} onReset={() => decide('pending')} />
          <Conversation />
        </section>
        <Surface className="ta-artifact" hidden={!pane}>
          <div className="between">
            <FileLabel />
            <IconButton label={t("收起预览", "Close preview")} size="sm" onClick={() => setPane(false)}><X size={17} /></IconButton>
          </div>
          <div className="between">
            <SegmentedControl label={t("查看方式", "View")} value={view} options={[{ value: 'preview', label: t('预览', 'Preview') }, { value: 'code', label: t('代码', 'Code') }]} onValueChange={setView} />
            <Badge variant={proposed ? 'accent' : 'default'}>{proposed ? updated ? t("已应用", "Applied") : t("拟议变更", "Proposed") : t("原文件", "Original")}</Badge>
          </div>
          {view === 'preview' ? <UsageChart proposed={proposed} /> : (
            <Surface className="ta-code" material="inset">
              <h2>TypeScript</h2><pre>{proposed ? after : before}</pre>
            </Surface>
          )}
          <p className="ta-hint"><Info size={16} />
            {proposed
              ? t("12 月 19 日没有记录，曲线断开。21 日的写入量为 0 MB，保留数据点。", "The gap on Dec 19 marks a missing record. Dec 21 still shows 0 MB.")
              : t("原文件把 12 月 19 日的缺失记录当作 0 MB，和 21 日的真实零值混在一起。", "The original chart shows 0 MB for both the missing record on Dec 19 and the true zero on Dec 21.")}
          </p>
          <SegmentedControl label={t("对比版本", "Compare versions")} value={proposed ? 'new' : 'old'}
            options={[{ value: 'old', label: t("原文件", "Original")}, { value: 'new', label: resultLabel }]}
            onValueChange={v => setProposed(v === 'new')} />
        </Surface>
      </div>
    </div>
  )
}

export default function AssistantPage() {
  const [entry, setEntry] = useState<Entry>()
  const { appearance } = useTomoAppearance()
  return (
    <div className="ta-page" data-glass={appearance.look === 'glass' && appearance.backdrop === 'plain' && !appearance.opaque}>
      {entry
        ? <Review entry={entry} reset={() => setEntry(undefined)} />
        : <Welcome launch={setEntry} />}
    </div>
  )
}
