import { createElement as h, type ReactElement } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { describe, it, expect, vi } from 'vitest'
import { existsSync } from 'node:fs'
import * as UI from './index.js'
import { useTomoMotion } from '@tomo-design/motion'
const options = ['首页', '工作区']
const items = [{ label: '重命名' }]
const samples: Record<string, ReactElement> = {
  Button: h(UI.Button, null, '保存'),
  IconButton: h(UI.IconButton, { label: '添加' }, '+'),
  Badge: h(UI.Badge, { variant: 'success' }, '完成'),
  Avatar: h(UI.Avatar, { fallback: '李' }),
  Card: h(UI.Card, null, h(UI.CardTitle, null, '内容')),
  Input: h(UI.Input, { placeholder: '名称' }),
  Textarea: h(UI.Textarea, { 'aria-label': '详情' }),
  Label: h(UI.Label, { htmlFor: 'name' }, '名称'),
  Checkbox: h(UI.Checkbox, { 'aria-label': '选择', defaultChecked: true }),
  Switch: h(UI.Switch, { 'aria-label': '开关' }),
  Slider: h(UI.Slider, { label: '音量', defaultValue: 60 }),
  Select: h(UI.Select, { options, defaultValue: '首页' }),
  Combobox: h(UI.Combobox, { options }),
  Tabs: h(UI.Tabs, { items: [{ value: 'one', label: '一', content: '正文' }] }),
  MobileTabBar: h(UI.MobileTabBar, { items: [{ key: 'home', label: '首页' }, { key: 'me', label: '我的' }] }),
  SegmentedControl: h(UI.SegmentedControl, { options }),
  Dialog: h(UI.Dialog, { trigger: '编辑', title: '标题' }),
  AlertDialog: h(UI.AlertDialog, { trigger: '移除', title: '确定移除？' }),
  Sheet: h(UI.Sheet, { side: 'bottom', title: '设置', trigger: '打开' }),
  Popover: h(UI.Popover, { trigger: '详情' }, '更多'),
  DropdownMenu: h(UI.DropdownMenu, { items, trigger: '更多' }),
  ContextMenu: h(UI.ContextMenu, { items }, '文件'),
  Tooltip: h(UI.Tooltip, { content: '快捷键' }, '保存'),
  Toast: h(UI.Toast, { title: '保存完成' }),
  Alert: h(UI.Alert, { variant: 'danger' }, '错误'),
  Progress: h(UI.Progress, { value: 50 }),
  Skeleton: h(UI.Skeleton),
  Separator: h(UI.Separator),
  Collapsible: h(UI.Collapsible, { trigger: '详情', defaultOpen: true }, '内容'),
  Table: h(UI.Table, { headers: ['名字'], rows: [['林']] }),
  Kbd: h(UI.Kbd, null, '⌘K'),
  StatCard: h(UI.StatCard, { label: '容量', value: 0, unit: 'GB', delta: '+3%', tone: 'success' }),
  CopyField: h(UI.CopyField, { value: 'demo-only', label: '编号', secret: true }),
  StepPipeline: h(UI.StepPipeline, { steps: [{ id: 'a', label: '同步', status: 'active' }] }),
  MeterBar: h(UI.MeterBar, { value: 36, max: 40, label: '存储' }),
}
describe('Cape static markup', () => {
  it.each(Object.keys(samples))('%s renders a named layer without scripts or React errors', (name) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const html = render(samples[name])
      expect(html).toContain('data-name="')
      expect(html).not.toMatch(/<script\b|\son\w+=/i)
      expect(errors.mock.calls).toEqual([])
    } finally {
      errors.mockRestore()
    }
  })
  it('includes semantic roles and visible SSR content', () => {
    expect(render(samples.Switch)).toContain('role="switch"')
    expect(render(samples.Checkbox)).toContain('aria-checked="true"')
    expect(render(samples.Tabs)).toContain('正文')
    expect(render(samples.Select)).toContain('首页')
    expect(render(samples.Table)).toContain('scope="col"')
    expect(render(samples.Avatar)).toContain('李')
    expect(render(samples.IconButton)).toContain('aria-label="添加"')
  })
  it('preserves appearance, named materials, and reduced motion on the server', () => {
    function Probe() {
      const { appearance } = UI.useTomoAppearance()
      const { reduced } = useTomoMotion()
      return h('span', null, appearance.mode + '-' + reduced)
    }
    const html = render(
      h(UI.TomoProvider, {
        persist: true,
        defaultAppearance: { mode: 'dark', motion: 'reduced', look: 'studio' },
        children: h(
          UI.TomoStage,
          null,
          h(Probe),
          h(UI.GlassPanel),
          h(UI.Toaster),
          ...Object.values(samples).map((child, i) => h('div', { key: i }, child)),
        ),
      }),
    )
    for (const attr of [
      'dark-true',
      'class="dark"',
      'data-look="studio"',
      'data-opaque="false"',
      'data-motion="reduced"',
      '--muted-foreground:var(--fg-muted)',
      'tomo-wallpaper',
      'tomo-surface-regular',
    ])
      expect(html).toContain(attr)
    expect(html).not.toContain('<script')
    expect(render(h(UI.TomoProvider, { target: 'document', children: h(Probe) }))).toContain('light-false')
  })
  it('renders the companion components without browser globals', () => {
    const html = render(
      h(
        'div',
        null,
        h(UI.AvatarStack, null, samples.Avatar),
        h(UI.InputGroup, null, samples.Input),
        h(UI.Field, { label: '姓名', children: h(UI.Input) }),
        h(UI.Spinner),
        h(UI.Accordion, { items: [{ value: 'q', title: '问题', content: '回答' }], defaultValue: ['q'] }),
        h(UI.EmptyState, { title: '暂无记录' }),
        h(UI.CodeBlock, { language: 'ts', code: 'const x = 1' }),
        h(UI.Progress, { value: null }),
      ),
    )
    expect(html).toContain('回答')
    expect(html).toContain('const x = 1')
    expect(html).toContain('暂无记录')
    expect(html).not.toContain('<script')
  })
})
it('catalog matches all exports, examples, looks and source files', () => {
  const list = UI.UI_COMPONENT_CATALOG
  expect(new Set(list.map((x) => x.slug)).size).toBe(35)
  expect(list.map((x) => x.name).sort()).toEqual(Object.keys(samples).sort())
  for (const entry of list) {
    expect(entry.exampleCode).toContain('<' + entry.name)
    expect(entry.installCommand).toContain(entry.slug + '.json')
    expect(entry.props.length).toBeGreaterThan(0)
    expect(entry.looks).toEqual(['standard', 'glass', 'studio'])
    expect(existsSync(new URL('../../../' + entry.sourceHint, import.meta.url))).toBe(true)
    for (const slug of entry.registryDependencies) expect(list.some((x) => x.slug === slug)).toBe(true)
  }
})

describe('mobile navigation', () => {
  const items = [
    { key: 'old', label: '归档', disabled: true },
    { key: 'projects', label: '项目', icon: h('svg') },
    { key: 'me', label: '个人偏好与帮助' },
  ]
  it('uses page semantics, skips unavailable defaults and has no empty landmark', () => {
    expect(render(h(UI.MobileTabBar, { items: [] }))).toBe('')
    const html = render(h(UI.MobileTabBar, { items, defaultActiveKey: 'old' }))
    expect(html).toContain('<nav data-name="Mobile Tab Bar"')
    expect(html).toContain('aria-label="项目" aria-current="page"')
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
    expect(html).toContain('disabled=""')
    expect(html).toContain('safe-area-inset-bottom')
    expect(html).not.toContain('role="tab"')
  })
  it('keeps full accessible labels and respects the route selected by the host', () => {
    const html = render(h(UI.MobileTabBar, { items, label: '工作区', activeKey: 'me', defaultActiveKey: 'projects' }))
    expect(html).toContain('aria-label="工作区"')
    expect(html).toContain('aria-label="个人偏好与帮助" aria-current="page"')
    expect(render(h(UI.MobileTabBar, { items, activeKey: 'outside' }))).not.toContain('aria-current=')
  })
})

describe('telemetry', () => {
  it('preserves zero and hides stale readings while loading', () => {
    const html = render(samples.StatCard)
    expect(html).toContain('>0</strong>')
    expect(html).toContain('text-success-text')
    expect(html).toContain('tabular-nums')
    const busy = render(
      h(UI.StatCard, { label: '运行', value: 9876, loading: true, material: 'solid', action: '刷新' }),
    )
    expect(busy).toContain('aria-busy="true"')
    expect(busy).toContain('data-name="Skeleton"')
    expect(busy).toContain('data-material="solid"')
    expect(busy).toContain('刷新')
    expect(busy).not.toContain('9876')
  })
  it('omits a masked value from the entire DOM and supports explicit reveal', () => {
    const html = render(samples.CopyField)
    expect(html).not.toContain('demo-only')
    expect(html).toContain('显示内容')
    expect(html).toContain('readOnly')
    expect(html).toContain('font-mono')
    expect(html).toContain('aria-live="polite"')
    const shown = render(
      h(UI.CopyField, {
        value: 'demo-only',
        secret: true,
        defaultRevealed: true,
        monospace: false,
        copyLabel: '复制编号',
      }),
    )
    expect(shown).toContain('demo-only')
    expect(shown).toContain('隐藏内容')
    expect(shown).toContain('复制编号')
    expect(shown).not.toContain('font-mono')
  })
  it('announces each step and suppresses the active pulse in reduced motion', () => {
    const statuses = ['done', 'active', 'pending', 'warning', 'error'] as const
    const steps = statuses.map((status) => ({ id: status, label: status, status, detail: '详情' }))
    const html = render(h(UI.StepPipeline, { steps, compact: true }))
    expect(html.match(/aria-current="step"/g)).toHaveLength(1)
    for (const token of ['success', 'select', 'track', 'warning', 'danger'])
      expect(html).toContain('var(--' + token + ')')
    expect(html).toContain('animate-pulse')
    const steady = render(h(UI.StepPipeline, { steps, pulse: false }))
    expect(steady).not.toContain('animate-pulse')
    expect(steady).toContain('aria-current="step"')
    expect(
      render(
        h(UI.TomoProvider, { defaultAppearance: { motion: 'reduced' }, children: samples.StepPipeline }),
      ),
    ).not.toContain('animate-pulse')
  })
  it('clamps meter values, switches at inclusive percentage thresholds and normalizes segments', () => {
    expect(render(samples.MeterBar)).toContain('var(--danger)')
    expect(render(h(UI.MeterBar, { value: 3, max: 4 }))).toContain('var(--warning)')
    expect(render(h(UI.MeterBar, { value: 3, max: 4, warningAt: 76 }))).toContain('var(--select)')
    expect(render(h(UI.MeterBar, { value: 120 }))).toContain('aria-valuenow="100"')
    expect(render(h(UI.MeterBar, { value: -5, max: 0 }))).not.toMatch(/NaN|Infinity/)
    const segments = [
      { id: 'a', label: '甲', value: 3, detail: '3 GB' },
      { id: 'b', label: '乙', value: 1, color: 'var(--warning)' },
    ]
    const html = render(h(UI.MeterBar, { segments }))
    for (const text of ['var(--series-1)', 'var(--warning)', 'width:75%', 'width:25%', '3 GB'])
      expect(html).toContain(text)
    expect(render(h(UI.MeterBar, { segments, showLegend: false }))).not.toContain('<ul')
    expect(render(h(UI.MeterBar, { segments: [{ id: '0', label: '空', value: 0 }] }))).not.toMatch(
      /NaN|Infinity/,
    )
  })
})

describe('UI Stacks alignment primitives', () => {
  it('renders pill buttons and preserves button width with an invisible placeholder while loading', () => {
    const idle = render(h(UI.Button, null, '保存更改'))
    expect(idle).toContain('rounded-full')
    expect(idle).not.toContain('opacity-0')

    const busy = render(h(UI.Button, { loading: true }, '保存更改'))
    expect(busy).toContain('relative')
    expect(busy).toContain('aria-busy="true"')
    expect(busy).toContain('class="inline-flex items-center gap-[inherit] opacity-0">保存更改</span>')
    expect(busy).toContain('data-name="Spinner"')
    expect(busy).toContain('absolute inset-0 m-auto size-fit')

    const iconBtn = render(h(UI.IconButton, { label: '新增' }, '+'))
    expect(iconBtn).toContain('rounded-full')
    expect(iconBtn).toContain('aspect-square')
    expect(iconBtn).toContain('px-0')
  })

  it('renders SegmentedControl pill track with a single sliding active indicator', () => {
    const html = render(h(UI.SegmentedControl, { options: ['列表', '网格', '看板'], defaultValue: '网格' }))
    expect(html).toContain('rounded-full bg-muted dark:bg-subtle p-[3px]')
    expect(html).toContain('data-name="Active Indicator"')
    expect(html.match(/data-name="Active Indicator"/g)).toHaveLength(1)
    expect(html).toContain('bg-surface dark:bg-raised shadow-[var(--shadow-btn-secondary)]')
    expect(html).toContain('class="relative z-10 inline-flex items-center justify-center gap-1.5">网格</span>')

    const controlled = render(h(UI.SegmentedControl, { options: ['列表', '网格'], value: '网格' }))
    expect(controlled.match(/data-name="Active Indicator"/g)).toHaveLength(1)
  })

  it('supports underline (default) and pill Tabs variants with sliding indicator', () => {
    const tabItems = [
      { value: 'overview', label: '概览', content: '概览正文' },
      { value: 'tokens', label: '令牌', content: '令牌正文' },
    ]
    const underline = render(h(UI.Tabs, { items: tabItems }))
    expect(underline).toContain('data-variant="underline"')
    expect(underline).toContain('border-b border-border-soft')
    expect(underline).toContain('data-name="Active Indicator"')
    expect(underline.match(/data-name="Active Indicator"/g)).toHaveLength(1)
    expect(underline).toContain('h-0.5 rounded-full bg-select')

    const pill = render(h(UI.Tabs, { items: tabItems, variant: 'pill', value: 'tokens' }))
    expect(pill).toContain('data-variant="pill"')
    expect(pill).toContain('rounded-full bg-muted dark:bg-subtle p-[3px]')
    expect(pill).toContain('bg-surface dark:bg-raised shadow-[var(--shadow-btn-secondary)]')
    expect(pill.match(/data-name="Active Indicator"/g)).toHaveLength(1)
    expect(pill).toContain('令牌正文')
  })

  it('applies check easing on Checkbox and Switch and supports range dual-thumb Slider', () => {
    const checkbox = render(h(UI.Checkbox, { 'aria-label': '同意', defaultChecked: true }))
    expect(checkbox).toContain('ease-(--motion-check-ease)')
    expect(checkbox).toContain('data-starting-style:scale-75')
    expect(checkbox).toContain('data-ending-style:opacity-0')

    const sw = render(h(UI.Switch, { 'aria-label': '自动保存' }))
    expect(sw).toContain('ease-(--motion-check-ease)')

    const single = render(h(UI.Slider, { label: '音量', defaultValue: 40 }))
    expect(single).toContain('bg-track-strong')
    expect(single).toContain('group/track')
    expect(single).toContain('h-7')
    expect(single).toContain('size-5')
    expect(single).toContain('shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.16)]')
    expect(single).toContain('hover:scale-[1.08]')
    expect(single.match(/type="range"/g)).toHaveLength(1)

    const reducedSlider = render(
      h(UI.TomoProvider, {
        defaultAppearance: { motion: 'reduced' },
        children: h(UI.Slider, { label: '音量', defaultValue: 40 }),
      }),
    )
    expect(reducedSlider).toContain('bg-track-strong')
    expect(reducedSlider).toContain('size-5')
    expect(reducedSlider).not.toContain('hover:scale-[1.08]')

    const range = render(
      h(UI.Slider<readonly number[]>, {
        label: '价格区间',
        defaultValue: [20, 80],
        getAriaValueText: (formatted) => `${formatted} 元`,
      }),
    )
    expect(range.match(/type="range"/g)).toHaveLength(2)
    expect(range).toContain('data-name="Thumb 1"')
    expect(range).toContain('data-name="Thumb 2"')
    expect(range).toContain('aria-label="价格区间"')
    expect(range).toContain('aria-label="价格区间 最小值"')
    expect(range).toContain('aria-label="价格区间 最大值"')
    expect(range).toContain('aria-valuetext="20 元"')
    expect(range).toContain('aria-valuetext="80 元"')
  })
})

describe('TomoProvider mode/backdrop coupling and storage sanitization', () => {
  it('syncs mode when selecting tinted backdrops while keeping mode on plain (Rule A)', () => {
    const darkBase = UI.applyAppearancePatch(
      {
        look: 'glass',
        mode: 'dark',
        accent: 'blue',
        backdrop: 'plain',
        size: 'md',
        radius: 'default',
        font: 'inter',
        contrast: 'default',
        motion: 'full',
        opaque: false,
      },
      {},
    )
    for (const lightBackdrop of ['dawn', 'lagoon', 'dusk', 'mist', 'meadow', 'sand'] as const) {
      expect(UI.applyAppearancePatch(darkBase, { backdrop: lightBackdrop })).toMatchObject({
        mode: 'light',
        backdrop: lightBackdrop,
      })
    }
    const lightBase = { ...darkBase, mode: 'light' as const, backdrop: 'dawn' as const }
    for (const darkBackdrop of ['night', 'aurora', 'ember'] as const) {
      expect(UI.applyAppearancePatch(lightBase, { backdrop: darkBackdrop })).toMatchObject({
        mode: 'dark',
        backdrop: darkBackdrop,
      })
    }
    expect(UI.applyAppearancePatch(darkBase, { backdrop: 'plain' })).toMatchObject({
      mode: 'dark',
      backdrop: 'plain',
    })
    expect(UI.applyAppearancePatch(lightBase, { backdrop: 'plain' })).toMatchObject({
      mode: 'light',
      backdrop: 'plain',
    })
    expect(
      UI.applyAppearancePatch(
        { ...darkBase, look: 'standard', mode: 'dark', backdrop: 'plain' },
        { look: 'glass', backdrop: 'dawn' },
      ),
    ).toMatchObject({
      look: 'glass',
      mode: 'light',
      backdrop: 'dawn',
    })
  })

  it('resets conflicting tinted backdrop to plain on mode switch and preserves explicit dual patches (Rules B & C)', () => {
    const changes: ReturnType<typeof UI.applyAppearancePatch>[] = []
    let ctx: ReturnType<typeof UI.useTomoAppearance> | null = null
    function Probe() {
      ctx = UI.useTomoAppearance()
      return null
    }
    render(
      h(UI.TomoProvider, {
        appearance: { mode: 'light', backdrop: 'dawn', look: 'glass' },
        onAppearanceChange: (next) => changes.push(next),
        children: h(Probe),
      }),
    )
    // Rule B: Light+Dawn -> Dark resets backdrop to plain
    ctx!.setAppearance({ mode: 'dark' })
    expect(changes.at(-1)).toMatchObject({ mode: 'dark', backdrop: 'plain', look: 'glass' })

    // Rule C: Explicit mode + backdrop is not overridden
    ctx!.setAppearance({ mode: 'dark', backdrop: 'dawn' })
    expect(changes.at(-1)).toMatchObject({ mode: 'dark', backdrop: 'dawn', look: 'glass' })

    // Rule B in reverse: Dark+Night -> Light resets backdrop to plain
    render(
      h(UI.TomoProvider, {
        appearance: { mode: 'dark', backdrop: 'night', look: 'glass' },
        onAppearanceChange: (next) => changes.push(next),
        children: h(Probe),
      }),
    )
    ctx!.setAppearance((prev) => ({ mode: prev.mode === 'dark' ? 'light' : 'dark' }))
    expect(changes.at(-1)).toMatchObject({ mode: 'light', backdrop: 'plain', look: 'glass' })

    // Rule A via provider setAppearance: Dark+Night -> Dawn switches mode to light
    ctx!.setAppearance({ backdrop: 'dawn' })
    expect(changes.at(-1)).toMatchObject({ mode: 'light', backdrop: 'dawn', look: 'glass' })
  })

  it('sanitizes conflicting persisted localStorage configs back to plain while preserving mode', () => {
    expect(
      UI.sanitizeStoredAppearance({ mode: 'dark', backdrop: 'dawn', look: 'glass' }),
    ).toMatchObject({
      mode: 'dark',
      backdrop: 'plain',
      look: 'glass',
    })
    expect(
      UI.sanitizeStoredAppearance({ mode: 'light', backdrop: 'night', look: 'glass' }),
    ).toMatchObject({
      mode: 'light',
      backdrop: 'plain',
      look: 'glass',
    })
    expect(
      UI.sanitizeStoredAppearance({ mode: 'dark', backdrop: 'night', look: 'glass' }),
    ).toMatchObject({
      mode: 'dark',
      backdrop: 'night',
      look: 'glass',
    })
    expect(
      UI.sanitizeStoredAppearance({ mode: 'light', backdrop: 'dawn', look: 'glass' }),
    ).toMatchObject({
      mode: 'light',
      backdrop: 'dawn',
      look: 'glass',
    })
  })
})
