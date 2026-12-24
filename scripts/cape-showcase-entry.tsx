import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import React from 'react'
import {
  ACCENT_PRESETS,
  BACKDROP_PRESETS,
  FONT_PRESETS,
  LOOK_PRESETS,
  RADIUS_PRESETS,
  SIZE_PRESETS,
  buildCapeTokenCollection,
  resolveAppearanceVars,
  type AppearanceConfig,
  type TokenCollection,
} from '@tomo-design/tokens'
import { MOTION_TIMINGS, MOTION_PRESS_SCALE } from '@tomo-design/motion'
import {
  Alert,
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  CodeBlock,
  CopyField,
  StatCard,
  StepPipeline,
  MeterBar,
  UI_COMPONENT_CATALOG,
  UI_VERSION,
  IconButton,
  Input,
  Kbd,
  Progress,
  SegmentedControl,
  Slider,
  Surface,
  Switch,
  Table,
  Tabs,
  TomoProvider,
} from '@tomo-design/ui'
import {
  AgentRoster,
  AppearancePanel,
  ApprovalRequest,
  AuthPermissionsCard,
  CitationsPanel,
  CommandPaletteBlock,
  ConnectApps,
  ReasoningPanel,
  TeamSpaces,
  ToolExecution,
  UsageOverview,
  MetricTrendChart,
  CapacityPoolCard,
  ServiceAlertStrip,
  ResponsiveWorkspace,
  AppShell,
  PageHeaderToolbar,
  PromptInput,
  MentionPrompt,
  ModelPicker,
  EffortSlider,
  ContextMeter,
  ArtifactPanel,
  ClarifyingQuestion,
  SubagentTree,
  ParallelAttempts,
  ChangesetReview,
  AgentTerminal,
  ApprovalsInbox,
  HumanCheckpoint,
  AgentPermissions,
  McpServers,
  TraceWaterfall,
  AgentDock,
  LivePill,
  CommentPins,
  LiveCursors,
  PresenceBar,
  VersionHistory,
  EmptyWorkspace,
  LoadError,
  LimitReached,
  ApiKeys,
  AuditLog,
  TokenBudget,
  BLOCK_CATALOG,
} from '@tomo-design/blocks'
import { AgentOssWorkspaceTemplate, AiAgentWorkbenchTemplate } from '@tomo-design/templates'
import {
  auditCapeFrameHtml,
  packCapeArchive,
  packTomoArchive,
  renderComponentToCapeFrame,
  unpackCapeArchive,
  unpackTomoArchive,
  type CapePageSpec,
} from '@tomo-design/cape-adapter'

const rootDir = resolve(process.cwd())
const artifactsDir = join(rootDir, '.artifacts')
const framesDir = join(artifactsDir, 'cape-frames')
mkdirSync(framesDir, { recursive: true })

// Load compiled Tailwind v4 + tomo-ui.css from apps/web/dist/assets/
const assetsDir = join(rootDir, 'apps/web/dist/assets')
const cssFile = readdirSync(assetsDir).find((name) => name.startsWith('index-') && name.endsWith('.css'))
if (!cssFile) throw new Error('Run pnpm build before building Cape showcase archive (missing web CSS)')
const rawCompiledCss = readFileSync(join(assetsDir, cssFile), 'utf8')
// Remove external URLs and nested SVG filter noise url(%23g) from compiled CSS for strict Cape audit
const baseCss = rawCompiledCss
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/url\(\s*(?:"data:image\/svg\+xml[^"]*"|'data:image\/svg\+xml[^']*'|data:image\/svg\+xml[^)]*)\s*\)\s*,?\s*/gi, '')
  .replace(/url\(\s*['"]?https?:\/\/[^)]+\)/gi, 'none')

const fontStack = FONT_PRESETS[0].family

function FrameHeader({
  eyebrow,
  title,
  subtitle,
  pill,
}: {
  eyebrow: string
  title: string
  subtitle: string
  pill?: string
}) {
  return (
    <header
      data-name="Frame Header"
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 24,
        marginBottom: 24,
      }}
    >
      <div data-name="Title Block">
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--select-text)',
            marginBottom: 6,
          }}
        >
          {eyebrow}
        </div>
        <h1
          style={{
            fontSize: 28,
            fontWeight: 650,
            lineHeight: 1.2,
            letterSpacing: '-0.015em',
            color: 'var(--fg)',
            margin: 0,
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: 14, color: 'var(--fg-muted)', margin: '6px 0 0' }}>{subtitle}</p>
      </div>
      {pill ? (
        <div
          data-name="Header Pill"
          style={{
            padding: '6px 14px',
            borderRadius: 999,
            background: 'var(--surface)',
            boxShadow: 'var(--shadow-control)',
            color: 'var(--fg-muted)',
            fontSize: 12,
            fontWeight: 500,
            whiteSpace: 'nowrap',
          }}
        >
          {pill}
        </div>
      ) : null}
    </header>
  )
}

function ScopedLookPreview({
  look,
  mode,
  accent,
  backdrop,
  label,
  desc,
}: {
  look: AppearanceConfig['look']
  mode: AppearanceConfig['mode']
  accent: AppearanceConfig['accent']
  backdrop: AppearanceConfig['backdrop']
  label: string
  desc: string
}) {
  const cfg: AppearanceConfig = {
    look,
    mode,
    accent,
    backdrop,
    size: 'md',
    radius: 'default',
    font: 'inter',
    contrast: 'default',
    motion: 'full',
    opaque: false,
  }
  const { vars, skyCss, dataAttrs } = resolveAppearanceVars(cfg)
  return (
    <div
      data-name={`Look · ${label}`}
      className={mode === 'dark' ? 'dark' : undefined}
      {...dataAttrs}
      style={{
        ...(vars as React.CSSProperties),
        background: skyCss || 'var(--canvas)',
        borderRadius: 24,
        padding: 20,
        boxShadow: 'inset 0 0 0 1px rgba(120,120,140,0.16)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 650, color: 'var(--fg)' }}>{label}</div>
          <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 2 }}>{desc}</div>
        </div>
        <Badge variant="accent">{look}</Badge>
      </div>
      <Surface material="regular" data-name={`${label} Controls Card`} className="p-4 flex flex-col gap-3">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="primary" size="sm">
            接入 Agent
          </Button>
          <Button variant="secondary" size="sm">
            导出 .tomo
          </Button>
          <Badge variant="success">已连接</Badge>
        </div>
        <Input placeholder="搜索组件、Block 或 Token..." defaultValue="approval-request" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: 'var(--fg)' }}>减弱透明度回退</span>
          <Switch defaultChecked={look === 'glass'} />
        </div>
        <Progress value={74} />
      </Surface>
      <ApprovalRequest />
    </div>
  )
}

function FoundationsBoard() {
  const sampleMaterials: Array<{ key: 'canvas' | 'regular' | 'floating' | 'inset' | 'control' | 'solid'; label: string; note: string }> = [
    { key: 'canvas', label: 'Canvas', note: '底层渐变或舞台背景' },
    { key: 'regular', label: 'Regular Glass', note: 'blur 24px · 卡片与面板' },
    { key: 'floating', label: 'Floating Glass', note: 'blur 8px · 菜单与浮层' },
    { key: 'inset', label: 'Inset', note: '内层列表与输入区域' },
    { key: 'control', label: 'Control', note: '按钮、顶栏与分段控件' },
    { key: 'solid', label: 'Solid', note: '减弱透明度实色回退' },
  ]
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'light',
        accent: 'violet',
        backdrop: 'dawn',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Foundations Board"
        style={{ padding: 36, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 20 }}
      >
        <FrameHeader
          eyebrow="00 · Foundations"
          title="Tomo UI · 9 维外观与材质规范"
          subtitle="单源令牌同时驱动 React 组件库、Showcase 官网、shadcn Registry 与 .tomo 可编辑画板。"
          pill="3 Looks · 6 Accents · 10 Backdrops · Light/Dark"
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 18 }}>
          <Surface material="regular" data-name="Materials Section" className="p-5 flex flex-col gap-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--fg)' }}>6 级语义材质原语</h2>
              <Badge variant="accent">Surface</Badge>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {sampleMaterials.map((item) => (
                <Surface
                  key={item.key}
                  material={item.key}
                  data-name={`Material ${item.label}`}
                  className="p-4 flex flex-col gap-1.5"
                  style={{ minHeight: 92, borderRadius: 16 }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{item.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.4 }}>{item.note}</div>
                </Surface>
              ))}
            </div>
            <div style={{ marginTop: 4 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, color: 'var(--fg)' }}>3 大风格 Preset（对齐 UI Stacks）</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {LOOK_PRESETS.map((look) => (
                  <Surface key={look.key} material="inset" data-name={`Look ${look.name}`} className="p-3">
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{look.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 3 }}>
                      {look.key === 'standard'
                        ? '描边立体 · 轻阴影'
                        : look.key === 'glass'
                          ? '半透明毛玻璃 · 高光描边'
                          : '无框扁平 · 色块分区'}
                    </div>
                  </Surface>
                ))}
              </div>
            </div>
          </Surface>

          <Surface material="regular" data-name="Accents and Scales" className="p-5 flex flex-col gap-4">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--fg)' }}>6 套强调色（Accent）</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {ACCENT_PRESETS.map((accent) => (
                <Surface key={accent.key} material="inset" data-name={`Accent ${accent.name}`} className="p-3 flex items-center gap-2.5">
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      background: accent.swatch,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4), 0 1px 3px rgba(0,0,0,0.16)',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{accent.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--fg-muted)', fontFamily: 'ui-monospace, monospace' }}>
                      {accent.swatch}
                    </div>
                  </div>
                </Surface>
              ))}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: 'var(--fg)' }}>尺寸 / 圆角 / 字体维度</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <Surface material="inset" className="p-3">
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginBottom: 4 }}>Size</div>
                <div style={{ fontSize: 12, color: 'var(--fg)', fontWeight: 500 }}>
                  {SIZE_PRESETS.map((s) => `${s.name} ${s.scale}×`).join(' / ')}
                </div>
              </Surface>
              <Surface material="inset" className="p-3">
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginBottom: 4 }}>Radius</div>
                <div style={{ fontSize: 12, color: 'var(--fg)', fontWeight: 500 }}>
                  {RADIUS_PRESETS.map((r) => r.name).join(' / ')}
                </div>
              </Surface>
              <Surface material="inset" className="p-3">
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginBottom: 4 }}>Font</div>
                <div style={{ fontSize: 12, color: 'var(--fg)', fontWeight: 500 }}>
                  {FONT_PRESETS.map((f) => f.name).join(' / ')}
                </div>
              </Surface>
            </div>
          </Surface>
        </div>

        <Surface material="regular" data-name="Backdrops Grid" className="p-5 flex flex-col gap-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--fg)' }}>10 套舞台背景（Backdrops）</h2>
            <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>含 Plain、6 浅色渐变与 3 深色渐变，支持减弱透明度回退</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
            {BACKDROP_PRESETS.map((bp) => (
              <div
                key={bp.key}
                data-name={`Backdrop ${bp.name}`}
                style={{
                  borderRadius: 16,
                  overflow: 'hidden',
                  boxShadow: 'inset 0 0 0 1px rgba(24,24,27,0.1)',
                  background: bp.css || 'linear-gradient(135deg, #f4f4f5, #e4e4e7)',
                  height: 82,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: bp.dark ? '#f4f4f5' : '#18181b',
                  }}
                >
                  {bp.name}
                </span>
                <span
                  style={{
                    alignSelf: 'flex-start',
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 10,
                    fontWeight: 600,
                    background: bp.dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.72)',
                    color: bp.dark ? '#ffffff' : '#27272a',
                  }}
                >
                  {bp.dark ? 'Dark' : 'Light'}
                </span>
              </div>
            ))}
          </div>
        </Surface>

        <Surface material="regular" data-name="Motion Timing Strip" className="p-5">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--fg)' }}>0.9 Tempo 动效基准</h2>
            <Badge variant="default">Press Scale {MOTION_PRESS_SCALE}×</Badge>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }}>
            {[
              ['Swap', `${MOTION_TIMINGS.swap}ms`],
              ['Fade / Color', `${MOTION_TIMINGS.fade}ms`],
              ['Menu', `${MOTION_TIMINGS.menu}ms`],
              ['Collapse', `${MOTION_TIMINGS.collapse}ms`],
              ['Check / Reveal', `${MOTION_TIMINGS.check}ms`],
              ['Sheet', `${MOTION_TIMINGS.sheet}ms`],
            ].map(([name, ms]) => (
              <Surface key={name} material="inset" data-name={`Timing ${name}`} className="p-3">
                <div style={{ fontSize: 11, color: 'var(--fg-muted)' }}>{name}</div>
                <div style={{ fontSize: 18, fontWeight: 650, color: 'var(--fg)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  {ms}
                </div>
              </Surface>
            ))}
          </div>
        </Surface>
      </div>
    </TomoProvider>
  )
}

function ComponentsBoard({ mode }: { mode: 'light' | 'dark' }) {
  const dark = mode === 'dark'
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode,
        accent: 'violet',
        backdrop: dark ? 'night' : 'dawn',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name={`Components Board ${mode}`}
        className={dark ? 'dark' : undefined}
        style={{ padding: 36, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow={`01 · Components (${dark ? 'Dark' : 'Light'})`}
          title={`核心基础组件 · Glass ${dark ? 'Dark · 夜空' : 'Light · 晨曦'}`}
          subtitle="基于 Base UI、Tailwind CSS v4、Motion 与 Lucide，保留完整 data-name 可编辑图层。"
          pill={UI_COMPONENT_CATALOG.length + ' Components · SSR Safe · Zero Script'}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 18 }}>
          <Surface material="regular" data-name="Buttons and Badges" className="p-5 flex flex-col gap-4">
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--fg)' }}>按钮与徽标</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Button variant="primary">主按钮</Button>
              <Button variant="secondary">次要</Button>
              <Button variant="accent">强调色</Button>
              <Button variant="outline">描边</Button>
              <Button variant="ghost">幽灵</Button>
              <Button variant="destructive">危险</Button>
              <IconButton label="新建">+</IconButton>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Badge variant="default">Default</Badge>
              <Badge variant="accent">Accent</Badge>
              <Badge variant="success">已连接</Badge>
              <Badge variant="warning">待审批</Badge>
              <Badge variant="danger">失败</Badge>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
              <AvatarStack>
                <Avatar alt="林知夏" fallback="知" />
                <Avatar alt="周明远" fallback="明" />
                <Avatar alt="陈雨桐" fallback="雨" />
                <Avatar alt="徐弘斌" fallback="徐" />
              </AvatarStack>
              <div style={{ display: 'flex', gap: 4 }}>
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd>
              </div>
            </div>
          </Surface>

          <Surface material="regular" data-name="Form Controls" className="p-5 flex flex-col gap-3.5">
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--fg)' }}>表单与选择</h2>
            <Input placeholder="项目名称或搜索关键词" defaultValue="agent-oss-workspace" />
            <SegmentedControl
              defaultValue="glass"
              options={[
                { value: 'standard', label: 'Standard' },
                { value: 'glass', label: 'Glass' },
                { value: 'studio', label: 'Studio' },
              ]}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--fg)' }}>
                <Checkbox defaultChecked /> 同步 Token 到 Tomo
              </label>
              <Switch defaultChecked />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 6 }}>毛玻璃强度</div>
              <Slider defaultValue={72} />
            </div>
          </Surface>

          <Surface material="regular" data-name="Feedback and Progress" className="p-5 flex flex-col gap-3">
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--fg)' }}>反馈与进度</h2>
            <Alert variant="success" title="Token 校验通过">
              180 组外观组合满足 Tomo 安全值规范。
            </Alert>
            <Alert variant="warning" title="数据提示">
              历史写入缺少字节数时显示降级状态。
            </Alert>
            <div style={{ paddingTop: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--fg-muted)', marginBottom: 6 }}>
                <span>Registry 构建进度</span>
                <span>92%</span>
              </div>
              <Progress value={92} />
            </div>
          </Surface>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 18 }}>
          <Card data-name="Data Table Card">
            <CardHeader>
              <CardTitle>数据表格与标签页</CardTitle>
              <CardDescription>支持语义层级与数字等宽对齐</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Tabs
                defaultValue="tokens"
                items={[
                  { value: 'tokens', label: 'Tokens', content: null },
                  { value: 'components', label: 'Components', content: null },
                  { value: 'blocks', label: 'Blocks', content: null },
                ]}
              />
              <Table
                headers={['名称', '支持风格', '状态']}
                rows={[
                  ['Button', 'Standard / Glass / Studio', '已验收'],
                  ['ApprovalRequest', 'Standard / Glass / Studio', '已验收'],
                  ['UsageOverview', 'Standard / Glass / Studio', '已验收'],
                ]}
              />
            </CardContent>
          </Card>

          <Card data-name="Code Block Card">
            <CardHeader>
              <CardTitle>代码示例与安装</CardTitle>
              <CardDescription>一套源码同时供 React 与 shadcn CLI 调用</CardDescription>
            </CardHeader>
            <CardContent>
              <CodeBlock
                language="tsx"
                code={`import { Surface, Button } from "@tomo-design/ui"\nimport { AgentRoster } from "@tomo-design/blocks"\n\nexport function Workspace() {\n  return (\n    <Surface material="regular">\n      <AgentRoster />\n      <Button variant="primary">接入 Agent</Button>\n    </Surface>\n  )\n}`}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </TomoProvider>
  )
}

function ThreeLookComparisonBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'standard',
        mode: 'light',
        accent: 'blue',
        backdrop: 'plain',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Three Look Comparison"
        style={{ padding: 36, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 20, background: '#f6f6f7' }}
      >
        <FrameHeader
          eyebrow="01 · Components"
          title="三风格同屏对照 · Standard vs Glass vs Studio"
          subtitle="同一套组件 API 与语义 Token，在三种核心视觉体系下实时切换。"
          pill="100% API Parity"
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          <ScopedLookPreview
            look="standard"
            mode="light"
            accent="blue"
            backdrop="plain"
            label="Standard"
            desc="发丝描边 · 立体轻阴影 · 蓝强调"
          />
          <ScopedLookPreview
            look="glass"
            mode="light"
            accent="violet"
            backdrop="dawn"
            label="Glass"
            desc="blur(24px) 毛玻璃 · 高光描边 · 晨曦背景"
          />
          <ScopedLookPreview
            look="studio"
            mode="light"
            accent="teal"
            backdrop="plain"
            label="Studio"
            desc="无边框扁平 · 色块分层 · 青绿强调"
          />
        </div>
      </div>
    </TomoProvider>
  )
}

function AgentBlocksBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'light',
        accent: 'violet',
        backdrop: 'dawn',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Agent Blocks Board"
        style={{ padding: 32, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow="02 · Blocks"
          title="Agent 名册、审批、推理与 9 维外观面板"
          subtitle="全部来自真实 React 组件 SSR 预渲染，直接作为 Tomo 可编辑业务区块。"
          pill="B01 · B08 · B09 · B11 · B12 · B13 · B14"
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: 18, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <AgentRoster />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              <ApprovalRequest />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ReasoningPanel defaultOpen />
                <ToolExecution />
              </div>
            </div>
            <CitationsPanel />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <AppearancePanel showCssExport compact />
            <CommandPaletteBlock inline />
          </div>
        </div>
      </div>
    </TomoProvider>
  )
}

function ConnectUsageBlocksBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'light',
        accent: 'teal',
        backdrop: 'lagoon',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Connect and Usage Blocks Board"
        style={{ padding: 32, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow="02 · Blocks"
          title="30 客户端接入目录、用量趋势与协作空间"
          subtitle="浅湾 Lagoon 玻璃背景 + Teal 强调色，验证多客户端目录、交互折线图与权限边界。"
          pill="B02 · B03 · B04 · B10"
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: 18, alignItems: 'start' }}>
          <ConnectApps />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <UsageOverview defaultRange="30d" />
            <AuthPermissionsCard />
          </div>
        </div>
        <TeamSpaces />
      </div>
    </TomoProvider>
  )
}

function OperationsBoard() {
  return (
    <TomoProvider defaultAppearance={{ look: 'glass', mode: 'dark', accent: 'teal', backdrop: 'aurora' }}>
      <div data-name="Operations Board" style={{ padding: 36, fontFamily: fontStack }}>
        <FrameHeader
          eyebrow="02 · Blocks / Operations"
          title="服务状态与节点容量"
          subtitle="监控请求趋势、节点额度和任务进度，按优先级处理告警。"
          pill={BLOCK_CATALOG.filter((b) => b.category === 'Operations').map((b) => b.code).join(' · ')}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 18 }}>
            <ServiceAlertStrip />
            <MetricTrendChart defaultRange="14d" />
            <Surface data-name="Sync Progress" className="p-5">
              <StepPipeline steps={[
                { id: 'create', label: '创建任务', status: 'done', detail: '已分配节点' },
                { id: 'sync', label: '同步', status: 'active', detail: '8 / 12' },
                { id: 'verify', label: '校验', status: 'pending' },
                { id: 'finish', label: '归档', status: 'pending' },
              ]} />
            </Surface>
          </div>
          <div style={{ display: 'grid', gap: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <StatCard label="活跃任务" value={4} unit="个" delta="+1" tone="success" caption="与上小时相比" />
              <StatCard label="剩余额度" value="1,224" unit="CU" caption="共 3 个节点" />
            </div>
            <CapacityPoolCard />
            <Surface data-name="Pool Details" className="flex flex-col gap-4 p-4">
              <MeterBar label="剩余额度分布" segments={[
                { id: 'north', label: '北区', value: 840 }, { id: 'east', label: '东区', value: 312 },
                { id: 'west', label: '西区', value: 72 },
              ]} />
              <CopyField label="资源池编号" value="pool-regional-042" />
            </Surface>
          </div>
        </div>
      </div>
    </TomoProvider>
  )
}

function LayoutChatBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'light',
        accent: 'violet',
        backdrop: 'dawn',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Layout and Chat Blocks Board"
        style={{ padding: 32, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow="05 · Layout & Chat"
          title="应用骨架与 AI 对话交互 Blocks"
          subtitle="覆盖多栏工作区骨架、页头筛选看板、自适应 Prompt 输入、模型对比、上下文用量与生成物版本差异。"
          pill="B18 · B20 · B23–B29"
        />
        <AppShell workspace="产品设计" />
        <PageHeaderToolbar defaultView="看板" />
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: 18, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <PromptInput contextPercent={42} />
            <MentionPrompt defaultValue="/" />
            <ModelPicker defaultCompare />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <EffortSlider defaultValue="high" />
              <ContextMeter capacity={128000} />
            </div>
            <ArtifactPanel defaultMode="差异" />
            <ClarifyingQuestion />
          </div>
        </div>
      </div>
    </TomoProvider>
  )
}

function MultiAgentOpsBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'dark',
        accent: 'violet',
        backdrop: 'night',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Multi-Agent Ops Board"
        className="dark"
        style={{ padding: 32, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow="06 · Multi-Agent Ops"
          title="多 Agent 编排与安全护栏 Blocks"
          subtitle="覆盖子任务树、并行方案对比、差异审阅、终端审批、人工检查点、MCP 服务与调用链路瀑布图。"
          pill="B30 · B31 · B33 · B34 · B37–B43"
        />
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <AgentDock defaultOpen />
          <LivePill agent="Codex" target="src/usage.ts" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 18, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <SubagentTree title="协作任务树" />
            <ParallelAttempts title="对比修复方案" />
            <ChangesetReview title="审阅补丁" />
            <TraceWaterfall defaultSpanId="build" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <AgentTerminal title="命令审批" />
            <ApprovalsInbox title="待我审批" />
            <HumanCheckpoint seconds={300} />
            <AgentPermissions agent="Claude Code" />
            <McpServers title="MCP 服务" />
          </div>
        </div>
      </div>
    </TomoProvider>
  )
}

function CollabStatesBoard() {
  return (
    <TomoProvider
      defaultAppearance={{
        look: 'glass',
        mode: 'light',
        accent: 'teal',
        backdrop: 'meadow',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      }}
    >
      <div
        data-name="Collab and States Board"
        style={{ padding: 32, fontFamily: fontStack, display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <FrameHeader
          eyebrow="07 · Collab & States"
          title="画布协作、异常态与治理 Blocks"
          subtitle="覆盖批注定位、协作光标、在线跟随、快照历史、标准空态/异常态、API 密钥、审计日志与 Token 预算。"
          pill="B44–B48 · B50 · B52–B55"
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: 18, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <CommentPins defaultShowResolved />
            <LiveCursors defaultShowSelf />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <PresenceBar />
              <VersionHistory documentName="城市漫游.tomo" />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <EmptyWorkspace workspaceName="个人空间" />
            <LoadError section="版本历史" />
            <LimitReached action="生成画板预览" />
            <ApiKeys />
            <AuditLog />
            <TokenBudget defaultThreshold={80} />
          </div>
        </div>
      </div>
    </TomoProvider>
  )
}

interface FrameDef {
  pageId: string
  pageName: string
  pageIcon: string
  pageBg: string
  id: string
  title: string
  component: string
  width: number
  height: number
  appearance: Partial<AppearanceConfig>
  element: React.ReactElement
}

const frameDefs: FrameDef[] = [
  {
    pageId: 'page-foundations',
    pageName: '00 · Foundations',
    pageIcon: 'palette',
    pageBg: '#eceef6',
    id: '01-foundations',
    title: '01  9 维外观与材质规范',
    component: 'FoundationsBoard',
    width: 1440,
    height: 1020,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: <FoundationsBoard />,
  },
  {
    pageId: 'page-components',
    pageName: '01 · Components',
    pageIcon: 'cube',
    pageBg: '#eceef6',
    id: '02-components-light',
    title: '02  核心基础组件 · Glass Light',
    component: 'ComponentsBoardLight',
    width: 1440,
    height: 980,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: <ComponentsBoard mode="light" />,
  },
  {
    pageId: 'page-components',
    pageName: '01 · Components',
    pageIcon: 'cube',
    pageBg: '#11131a',
    id: '03-components-dark',
    title: '03  核心基础组件 · Glass Dark',
    component: 'ComponentsBoardDark',
    width: 1440,
    height: 980,
    appearance: { look: 'glass', mode: 'dark', accent: 'violet', backdrop: 'night' },
    element: <ComponentsBoard mode="dark" />,
  },
  {
    pageId: 'page-components',
    pageName: '01 · Components',
    pageIcon: 'cube',
    pageBg: '#eceef6',
    id: '04-three-look-comparison',
    title: '04  三风格对照 · Standard vs Glass vs Studio',
    component: 'ThreeLookComparisonBoard',
    width: 1440,
    height: 900,
    appearance: { look: 'standard', mode: 'light', accent: 'blue', backdrop: 'plain' },
    element: <ThreeLookComparisonBoard />,
  },
  {
    pageId: 'page-blocks',
    pageName: '02 · Blocks',
    pageIcon: 'puzzle',
    pageBg: '#eceef6',
    id: '05-agent-blocks',
    title: '05  Agent 名册、审批与推理 Blocks',
    component: 'AgentBlocksBoard',
    width: 1440,
    height: 1180,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: <AgentBlocksBoard />,
  },
  {
    pageId: 'page-blocks',
    pageName: '02 · Blocks',
    pageIcon: 'puzzle',
    pageBg: '#e4f0f4',
    id: '06-connect-usage-blocks',
    title: '06  客户端接入、用量与协作 Blocks',
    component: 'ConnectUsageBlocksBoard',
    width: 1440,
    height: 1200,
    appearance: { look: 'glass', mode: 'light', accent: 'teal', backdrop: 'lagoon' },
    element: <ConnectUsageBlocksBoard />,
  },
  {
    pageId: 'page-blocks',
    pageName: '02 · Blocks',
    pageIcon: 'puzzle',
    pageBg: '#0b141a',
    id: '11-operations',
    title: '11  服务状态与节点容量',
    component: 'OperationsBoard',
    width: 1440,
    height: 1040,
    appearance: { look: 'glass', mode: 'dark', accent: 'teal', backdrop: 'aurora' },
    element: <OperationsBoard />,
  },
  {
    pageId: 'page-templates',
    pageName: '03 · Templates',
    pageIcon: 'grid',
    pageBg: '#eceef6',
    id: '07-workspace-dawn',
    title: '07  Agent OSS 工作台 · Glass 晨曦',
    component: 'AgentOssWorkspaceTemplate',
    width: 1440,
    height: 980,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: (
      <TomoProvider defaultAppearance={{ look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' }}>
        <div data-name="Workspace Dawn Template" style={{ fontFamily: fontStack }}>
          <AgentOssWorkspaceTemplate viewport="desktop" defaultSection="workspace" />
        </div>
      </TomoProvider>
    ),
  },
  {
    pageId: 'page-templates',
    pageName: '03 · Templates',
    pageIcon: 'grid',
    pageBg: '#0c1020',
    id: '08-workspace-night',
    title: '08  Agent OSS 工作台 · Glass 夜空',
    component: 'AgentOssWorkspaceTemplate',
    width: 1440,
    height: 980,
    appearance: { look: 'glass', mode: 'dark', accent: 'violet', backdrop: 'night' },
    element: (
      <TomoProvider defaultAppearance={{ look: 'glass', mode: 'dark', accent: 'violet', backdrop: 'night' }}>
        <div data-name="Workspace Night Template" className="dark" style={{ fontFamily: fontStack }}>
          <AgentOssWorkspaceTemplate viewport="desktop" defaultSection="workspace" />
        </div>
      </TomoProvider>
    ),
  },
  {
    pageId: 'page-templates',
    pageName: '03 · Templates',
    pageIcon: 'grid',
    pageBg: '#eceef6',
    id: '09-workspace-mobile',
    title: '09  移动端工作台 · 390px',
    component: 'AgentOssWorkspaceTemplateMobile',
    width: 390,
    height: 880,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: (
      <TomoProvider defaultAppearance={{ look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' }}>
        <div data-name="Workspace Mobile Template" style={{ fontFamily: fontStack }}>
          <AgentOssWorkspaceTemplate viewport="mobile" defaultSection="workspace" />
        </div>
      </TomoProvider>
    ),
  },
  {
    pageId: 'page-showcase',
    pageName: '04 · AI Workbench',
    pageIcon: 'sparkles',
    pageBg: '#0b141a',
    id: '10-ai-workbench-aurora',
    title: '10  AI Agent 工作台模板 · Glass 极光',
    component: 'AiAgentWorkbenchTemplate',
    width: 1440,
    height: 960,
    appearance: { look: 'glass', mode: 'dark', accent: 'teal', backdrop: 'aurora' },
    element: (
      <TomoProvider defaultAppearance={{ look: 'glass', mode: 'dark', accent: 'teal', backdrop: 'aurora' }}>
        <div data-name="AI Workbench Aurora Template" className="dark" style={{ fontFamily: fontStack }}>
          <AiAgentWorkbenchTemplate viewport="desktop" />
        </div>
      </TomoProvider>
    ),
  },
  {
    pageId: 'page-layout-chat',
    pageName: '05 · Layout & Chat',
    pageIcon: 'layout',
    pageBg: '#eceef6',
    id: '12-layout-chat-blocks',
    title: '12  应用骨架与 AI 对话 Blocks',
    component: 'LayoutChatBoard',
    width: 1440,
    height: 1580,
    appearance: { look: 'glass', mode: 'light', accent: 'violet', backdrop: 'dawn' },
    element: <LayoutChatBoard />,
  },
  {
    pageId: 'page-agent-ops',
    pageName: '06 · Multi-Agent Ops',
    pageIcon: 'cpu',
    pageBg: '#0c1020',
    id: '13-multi-agent-ops',
    title: '13  多 Agent 编排与安全护栏 Blocks',
    component: 'MultiAgentOpsBoard',
    width: 1440,
    height: 2240,
    appearance: { look: 'glass', mode: 'dark', accent: 'violet', backdrop: 'night' },
    element: <MultiAgentOpsBoard />,
  },
  {
    pageId: 'page-collab-states',
    pageName: '07 · Collab & States',
    pageIcon: 'users',
    pageBg: '#e8f2ee',
    id: '14-collab-states-governance',
    title: '14  画布协作、异常态与治理 Blocks',
    component: 'CollabStatesBoard',
    width: 1440,
    height: 2060,
    appearance: { look: 'glass', mode: 'light', accent: 'teal', backdrop: 'meadow' },
    element: <CollabStatesBoard />,
  },
  {
    pageId: 'page-layout-chat',
    pageName: '05 · Layout & Chat',
    pageIcon: 'layout',
    pageBg: '#eceef6',
    id: '15-responsive-workspace',
    title: '15  B56 自适应工作区 · 390px',
    component: 'ResponsiveWorkspace',
    width: 390,
    height: 844,
    appearance: { look: 'studio', mode: 'light', accent: 'teal', backdrop: 'plain' },
    element: (
      <TomoProvider defaultAppearance={{ look: 'studio', mode: 'light', accent: 'teal', backdrop: 'plain' }}>
        <ResponsiveWorkspace defaultActiveKey="tasks" className="h-[844px]" />
      </TomoProvider>
    ),
  },
]

const projectTokens: TokenCollection = buildCapeTokenCollection({
  look: 'glass',
  mode: 'light',
  accent: 'violet',
  backdrop: 'dawn',
})

const pageMap = new Map<string, CapePageSpec>()
const manifest: Array<{
  page: string
  icon: string
  frame: string
  id: string
  width: number
  height: number
  htmlPath: string
  dataNameCount: number
  tokenRefCount: number
}> = []

for (const def of frameDefs) {
  const { skyCss } = resolveAppearanceVars(def.appearance)
  const frameTokens = buildCapeTokenCollection(def.appearance)
  // Wait for build? Note baseCss is embedded inline from apps/web/dist
  const rendered = renderComponentToCapeFrame(def.element, {
    id: def.id,
    title: def.title,
    lang: 'zh-CN',
    component: def.component,
    version: UI_VERSION,
    width: def.width,
    height: def.height,
    appearance: def.appearance,
    tokens: frameTokens,
    baseCss,
    stageBackground: skyCss || 'var(--canvas)',
    extraCss: `
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; font-family: ${fontStack}; color: var(--fg); -webkit-font-smoothing: antialiased; }
    `,
  })

  const audit = auditCapeFrameHtml(rendered.html)
  if (!audit.ok) {
    throw new Error(`Cape HTML audit failed for ${def.id}: ${audit.errors.join('; ')}`)
  }

  const htmlPath = join(framesDir, `${def.id}.html`)
  writeFileSync(htmlPath, rendered.html, 'utf8')

  let page = pageMap.get(def.pageId)
  if (!page) {
    page = {
      id: def.pageId,
      name: def.pageName,
      icon: def.pageIcon,
      background: def.pageBg,
      frames: [],
    }
    pageMap.set(def.pageId, page)
  }
  const indexInPage = page.frames.length
  const x = indexInPage * (def.width + 96)
  page.frames.push({
    id: def.id,
    name: def.title,
    width: def.width,
    height: def.height,
    x,
    y: 0,
    html: rendered.html,
  })
  manifest.push({
    page: def.pageName,
    icon: def.pageIcon,
    frame: def.title,
    id: def.id,
    width: def.width,
    height: def.height,
    htmlPath,
    dataNameCount: audit.dataNameCount,
    tokenRefCount: audit.tokenRefCount,
  })
}

const pages = Array.from(pageMap.values())
const archiveInput = {
  name: 'Tomo UI · Design System',
  app: 'Tomo' as const,
  pages,
  tokens: projectTokens,
}
const tomoBytes = packTomoArchive(archiveInput)
const capeBytes = packCapeArchive(archiveInput)

const tomoPath = join(artifactsDir, 'Tomo-UI.tomo')
const archivePath = join(artifactsDir, 'Tomo-UI.cape')
const tokensPath = join(artifactsDir, 'tokens.json')
const manifestPath = join(artifactsDir, 'cape-manifest.json')
writeFileSync(tomoPath, tomoBytes)
writeFileSync(archivePath, capeBytes)
writeFileSync(tokensPath, JSON.stringify(projectTokens, null, 2) + '\n', 'utf8')
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

// Immediate self-check for both .tomo (default) and .cape (compat)
const unpackedTomo = unpackTomoArchive(tomoBytes)
const unpackedCape = unpackCapeArchive(capeBytes)
console.log(
  JSON.stringify(
    {
      tomoPath,
      tomoBytes: tomoBytes.length,
      archivePath,
      capeBytes: capeBytes.length,
      pages: unpackedTomo.project.pages.length,
      frames: unpackedTomo.project.pages.reduce((sum, p) => sum + p.frames.length, 0),
      capeFrames: unpackedCape.project.pages.reduce((sum, p) => sum + p.frames.length, 0),
      tokens: unpackedTomo.tokens?.tokens.length ?? 0,
      manifestPath,
    },
    null,
    2,
  ),
)
