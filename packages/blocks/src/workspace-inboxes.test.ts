import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { expect, it } from 'vitest'
import { FileBrowser, demoFiles } from './FileBrowser.js'
import { ApprovalsInbox } from './agent-ops/ApprovalsInbox.js'
import { NotificationsInbox } from './layout-chat/NotificationsInbox.js'

it('keeps the longest wait independent from selection and leaves missing risk data unknown', () => {
  const first = { id: 'a', title: '审阅', agent: 'Writer', action: '起草', detail: '草稿', history: [] }
  const html = render(h(ApprovalsInbox, { requests: [first, { ...first, id: 'b', waitMinutes: 23 }] }))
  expect(html).toContain('最长等待 23 分钟')
  expect(html).not.toMatch(/风险|先前执行记录|目标分支|本次已处理/)
  const risk = render(
    h(ApprovalsInbox, { requests: [{ ...first, risk: 'high', impact: '同步至团队', waitMinutes: NaN }] }),
  )
  expect(risk).toContain('高风险')
  expect(risk).toContain('同步至团队')
  expect(risk).not.toMatch(/NaN|最长等待/)
})

it('counts muted unread notices without leaking their message into the visible list', () => {
  const html = render(h(NotificationsInbox, { defaultMuted: ['提及'], defaultUnreadOnly: true }))
  expect(html).toContain('含 1 条静音')
  expect(html).toContain('通知来源')
  expect(html).toContain('收到评审邀请')
  expect(html).not.toMatch(/请确认折叠状态|组件文档已同步/)
  const empty = render(h(NotificationsInbox, { items: [] }))
  expect(empty).toContain('暂无通知')
  expect(empty).not.toMatch(/设计系统|NaN|Infinity/)
})

it('summarizes direct files only and preserves compact and selection views', () => {
  const root = render(h(FileBrowser))
  expect(root).toContain('72 KB')
  expect(root).not.toContain('画册.pdf')
  expect(render(h(FileBrowser, { path: ['素材'] }))).toContain('6 MB')
  expect(render(h(FileBrowser, { compact: true }))).not.toContain('当前目录容量')
  const selected = render(h(FileBrowser, { defaultSelectedId: 'home' }))
  expect(selected).toContain('已选 1 项')
  expect(selected).toContain('复制公开链接')
  expect(selected).not.toContain('当前目录容量')
})

it('does not infer sizes from folder labels or missing data', () => {
  const files = [
    { ...demoFiles[0], size: '9 MB' },
    { ...demoFiles[1], size: '—' },
  ]
  expect(render(h(FileBrowser, { files }))).toContain('未知')
  const mixed = render(h(FileBrowser, { files: [...files, { ...demoFiles[2], size: '1.5 KiB' }] }))
  expect(mixed).toContain('另有 1 项未知')
  expect(mixed).toContain('1.54 KB')
  expect(mixed).not.toMatch(/NaN|Infinity/)
})
