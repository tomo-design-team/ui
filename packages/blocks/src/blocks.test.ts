import { createElement as h, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TomoProvider } from '@tomo-design/ui'
import { ACCENT_PRESETS } from '@tomo-design/tokens'
import * as components from './index.js'
import {
  BLOCK_CATALOG,
  CLIENT_DIRECTORY,
  searchClients,
  UsageOverview,
  AppearancePanel,
  ConnectApps,
} from './index.js'
import { agentPrompt, demoFiles, fileFolder } from './FileBrowser.js'
import { commandFor } from './clients.js'

it('publishes 56 unique Block contracts', () => {
  expect(BLOCK_CATALOG).toHaveLength(56)
  expect(new Set(BLOCK_CATALOG.map((b) => b.slug)).size).toBe(56)
  BLOCK_CATALOG.forEach((b, i) => {
    expect(b.code).toBe('B' + String(i + 1).padStart(2, '0'))
    expect(b.exampleCode).toContain(b.name)
    expect(b.sourceFile).toContain(b.name + '.tsx')
  })
})
for (const look of ['standard', 'glass', 'studio'] as const)
  for (const mode of ['light', 'dark'] as const) {
    describe(look + ' ' + mode, () => {
      it.each(BLOCK_CATALOG)('$slug renders offline', ({ name, slug }) => {
        const Component = components[name as keyof typeof components] as ComponentType<{ inline?: boolean }>
        const html = renderToStaticMarkup(
          h(TomoProvider, {
            defaultAppearance: { look, mode },
            children: h(Component, slug === 'command-palette-block' ? { inline: true } : {}),
          }),
        )
        expect(html).toContain('data-look="' + look + '"')
        expect(html).toMatch(/data-name="(?!Tomo")[^"]+"/)
        expect(html).not.toMatch(/<script|src=["']http|url\(["']?https?:/i)
      })
    })
  }
it('supports each accent with opaque surfaces and reduced motion', () => {
  for (const { key: accent } of ACCENT_PRESETS) {
    const html = renderToStaticMarkup(
      h(TomoProvider, {
        defaultAppearance: { accent, opaque: true, motion: 'reduced' },
        children: h(AppearancePanel),
      }),
    )
    expect(html).toContain('data-accent="' + accent + '"')
    expect(html).toContain('data-opaque="true"')
    expect(html).toContain('data-motion="reduced"')
  }
})
it('works without a provider and handles an empty directory', () => {
  expect(renderToStaticMarkup(h(AppearancePanel))).toContain('减弱透明度')
  expect(renderToStaticMarkup(h(ConnectApps, { clients: [] }))).toContain('未找到客户端')
})
it('keeps missing observations distinct from zero', () => {
  const html = renderToStaticMarkup(
    h(UsageOverview, {
      defaultMetric: 'writeMb',
      daily: [0, null, 20].map((writeMb, i) => ({ date: '12-2' + i, calls: i, writeMb })),
    }),
  )
  expect(html).toContain('部分历史写入数据缺失')
  expect(html).not.toMatch(/NaN|Infinity/)
  expect(html.match(/<circle /g)?.length).toBe(2)
  expect(renderToStaticMarkup(h(UsageOverview, { daily: [] }))).toContain('暂无用量记录')
})
it('preserves exact nested paths and omits public URLs from the prompt', () => {
  expect(fileFolder(demoFiles[4])).toEqual(['素材'])
  const text = agentPrompt('演示', demoFiles.slice(4))
  expect(text).toContain('/素材/标识.svg')
  expect(text).not.toContain('https:')
})
it('includes 30 unique clients plus a separate generic fallback', () => {
  expect(CLIENT_DIRECTORY).toHaveLength(30)
  expect(new Set(CLIENT_DIRECTORY.map((c) => c.id)).size).toBe(30)
  expect(searchClients('')).toHaveLength(30)
  expect(searchClients('no such app')).toEqual([])
  const codex = CLIENT_DIRECTORY[0]
  expect(commandFor(codex, 'oauth')).not.toBe(commandFor(codex, 'token'))
  expect(renderToStaticMarkup(h(ConnectApps))).toContain('Mistral Vibe CLI')
})
it.each([
  ['Cursor', 'Grok Build'],
  [' WINDsurf ', 'Devin Desktop'],
  ['codex', 'Codex CLI'],
  ['claude', 'Claude Code'],
  ['T3', 'T3 Code'],
  ['open code', 'OpenCode'],
  ['vscode', 'VS Code'],
  ['cline', 'Cline'],
  ['aider', '通用 MCP'],
  ['通义千问', 'Qwen Code'],
])('matches %s', (query, name) => {
  expect(searchClients(query).map((c) => c.name)).toContain(name)
})

describe('workspace configuration', () => {
  it('shares one selected page between the two responsive navigation surfaces', () => {
    const items = [
      { key: 'off', label: '停用页面', disabled: true },
      { key: 'one', label: '首页' },
      { key: 'two', label: '客户反馈与新功能建议' },
      { key: 'three', label: '设置' },
    ]
    for (const [activeKey, expected] of [['two', 'two'], [undefined, 'three'], ['off', 'one']] as const) {
      const html = renderToStaticMarkup(
        h(components.ResponsiveWorkspace, {
          items,
          brand: { name: '客户中心' },
          defaultActiveKey: 'three',
          activeKey,
          renderContent: (key) => h('span', null, 'content:' + key),
        }),
      )
      expect(html).toContain('客户中心')
      expect(html).toContain('aria-label="客户反馈与新功能建议"')
      expect(html.match(/aria-current="page"/g)).toHaveLength(2)
      expect(html.match(/content:\w+/g)).toEqual(['content:' + expected])
      expect(html).not.toMatch(/快捷访问|账户菜单|停用页面|新版工作台/)
    }
  })
  it('respects an empty set of routes without substituting sample content', () => {
    const html = renderToStaticMarkup(h(components.ResponsiveWorkspace, { items: [] }))
    expect(html).toContain('data-name="工作区内容"')
    expect(html).not.toMatch(/<nav|新版工作台|移动导航|工作区侧栏/)
  })
  it('keeps the original sidebar and header defaults', () => {
    const sidebar = renderToStaticMarkup(h(components.WorkspaceSidebar))
    for (const text of [
      'Agent OSS',
      '工作台',
      '接入 Agent',
      '用量分析',
      '个人空间',
      '协作空间',
      '产品设计',
      '品牌资产',
      '账户菜单',
    ])
      expect(sidebar).toContain(text)
    const header = renderToStaticMarkup(h(components.WorkspaceHeader))
    for (const text of ['全局搜索 ⌘K', '打开外观', '接入 Agent']) expect(header).toContain(text)
  })
  it('replaces sidebar brand, items, badge and footer, with optional shortcuts', () => {
    const props = {
      brand: { name: '集群', subtitle: '华东', icon: '图标' },
      items: [{ key: 'hosts', label: '实例', icon: '节点', badge: 12 }],
      footer: '本地设置',
      showShortcuts: false,
    }
    const html = renderToStaticMarkup(h(components.WorkspaceSidebar, props))
    for (const text of ['集群', '华东', '图标', '实例', '节点', '>12<', '本地设置', 'aria-current="page"'])
      expect(html).toContain(text)
    expect(html).not.toMatch(/Agent OSS|接入 Agent|快捷访问|账户菜单/)
    const rail = renderToStaticMarkup(h(components.WorkspaceSidebar, { ...props, collapsed: true }))
    expect(rail).toContain('aria-label="实例"')
    expect(rail).not.toContain('>12<')
  })
  it('only renders enabled actions and labels search', () => {
    const header = {
      actions: '部署',
      showAppearance: false,
      showConnectAction: false,
      searchPlaceholder: '搜索实例',
    }
    const html = renderToStaticMarkup(h(components.WorkspaceHeader, header))
    expect(html).toContain('部署')
    expect(html).toContain('搜索实例')
    expect(html).not.toMatch(/打开外观|接入 Agent/)
    expect(renderToStaticMarkup(h(components.WorkspaceHeader, { ...header, showSearch: false }))).not.toMatch(
      /搜索实例|全局搜索|⌘K/,
    )
  })
})

describe('operations', () => {
  it('keeps gaps, zero and negative samples distinct, comparing only matching units', () => {
    const points = [0, null, -4].map((a, i) => ({ date: 'D' + i, values: { a, b: i, c: 42 }, meta: '说明' }))
    const metrics = [
      { key: 'a', label: '温度', unit: '°C', format: (n: number) => n.toFixed(1) },
      { key: 'b', label: '参考', unit: '°C', color: 'var(--warning)' },
      { key: 'c', label: '耗时', unit: 'ms' },
    ]
    const html = renderToStaticMarkup(h(components.MetricTrendChart, { points, metrics, defaultMetric: 'a' }))
    expect(html.match(/<circle /g)).toHaveLength(2)
    expect(html).toContain('role="slider"')
    expect(html).toContain('aria-valuenow="3"')
    expect(html).toContain('温度 -4.0 °C · 参考 2 °C · 说明')
    expect(html).toContain('stroke="var(--warning)"')
    expect(html).not.toMatch(/42 ms|NaN|Infinity/)
  })
  it('filters missing calendar days, delegates the summary and supports empty input', () => {
    const points = ['01', '10', '11'].map((day) => ({ date: '2026-12-' + day, values: { a: 1, b: null } }))
    const html = renderToStaticMarkup(
      h(components.MetricTrendChart, {
        points,
        ranges: [
          { value: 'all', label: '全部' },
          { value: 'week', label: '本周', days: 7 },
        ],
        defaultRange: 'week',
        summaryValue: (visible, key) => key + '-' + visible.length + '-samples',
      }),
    )
    expect(html).toContain('a-2-samples')
    expect(html).toContain('aria-valuemax="2"')
    for (const input of [[], points]) {
      const empty = renderToStaticMarkup(
        h(components.MetricTrendChart, { points: input, defaultMetric: 'b', emptyTitle: '没有采样' }),
      )
      expect(empty).toContain('没有采样')
      expect(empty).not.toContain('role="slider"')
    }
  })
  it('reports unavailable credits, actions, utilization, loading and diagnostics', () => {
    const html = renderToStaticMarkup(
      h(components.CapacityPoolCard, {
        refreshing: true,
        headerExtra: '当前组',
        items: [
          {
            id: '1',
            name: '甲',
            status: 'error',
            credits: null,
            maxCredits: 100,
            error: '请求失败',
            actions: '重试',
          },
          {
            id: '2',
            name: '乙',
            status: 'busy',
            statusLabel: '处理中',
            credits: 10,
            maxCredits: 100,
            unit: 'CU',
            activeCount: 2,
            meta: '备注',
            rateLabel: '3 CU/h',
          },
        ],
      }),
    )
    for (const text of [
      '当前组',
      '刷新中',
      '请求失败',
      '重试',
      '—',
      '处理中',
      '2 活跃',
      '备注',
      '3 CU/h',
      'aria-valuenow="90"',
    ])
      expect(html).toContain(text)
    expect(html.match(/role="meter"/g)).toHaveLength(1)
    expect(
      renderToStaticMarkup(h(components.CapacityPoolCard, { items: [], emptyDescription: '添加节点' })),
    ).toContain('添加节点')
  })
  it('prioritizes alerts without changing the input or adding demo data', () => {
    const alerts: components.ServiceAlert[] = [
      { id: 'a', severity: 'info', title: '升级通知' },
      { id: 'b', severity: 'warning', title: '容量不足' },
      {
        id: 'c',
        severity: 'critical',
        title: '网络中断',
        detail: '请排查',
        actionLabel: '诊断',
        onAction: () => {},
      },
    ]
    const html = renderToStaticMarkup(
      h(components.ServiceAlertStrip, {
        alerts,
        stats: [{ label: '连接', value: 0, tone: 'danger' }],
        actions: '历史记录',
      }),
    )
    expect(html.indexOf('网络中断')).toBeLessThan(html.indexOf('容量不足'))
    expect(html.indexOf('容量不足')).toBeLessThan(html.indexOf('升级通知'))
    expect(alerts[0].id).toBe('a')
    for (const text of ['role="alert"', '诊断', '请排查', '连接', '>0<', '历史记录'])
      expect(html).toContain(text)
    expect(renderToStaticMarkup(h(components.ServiceAlertStrip, { alerts: [] }))).not.toMatch(
      /活跃任务|维护窗口/,
    )
  })
})
