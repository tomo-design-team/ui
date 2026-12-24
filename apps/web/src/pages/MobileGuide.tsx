import { Link } from '@tanstack/react-router'
import { CodeBlock } from '@tomo-design/ui'
import skill from '../../../../packages/mcp/skills/tomo-ui/SKILL.md?raw'
import { catalogs } from '../catalog'
import { useLanguage } from '../locale'
import { ComponentDemo } from '../demos/component-demos'

// Keep the normative text in the same Markdown section returned by get_skill.
// The guide uses subheadings, paragraphs and inline code. Render only React text.
const mobile = skill.replaceAll('\r\n', '\n').split(/^## /m).find((section) => section.startsWith('Mobile\n'))
const paragraphsZh = mobile?.slice('Mobile'.length).trim().split(/\n{2,}/) ?? []

// English translation of the Mobile section above, with the same headings and inline code.
const paragraphsEn = [
  '### Choose navigation by available width',
  'ResponsiveWorkspace uses the container width. Below 780px, navigation sits beneath the content. At 780px and above, it moves to the sidebar. A narrow split view or embedded panel keeps the mobile layout even in a wide browser. Show a single main navigation and keep hidden links out of the tab order.',
  'Use the bottom bar for 3–5 frequent destinations. Keep other actions on the relevant page. Share items, the active key and the navigation handler between the sidebar and MobileTabBar. Preserve the current page, filters and unsaved form values across layout changes.',
  '### Touch, keyboard and safe areas',
  'Give each destination a touch target of at least 44 × 44 CSS pixels. Pair icons with short labels. Mark the active destination with `aria-current="page"` and show selection and keyboard focus. Keep labels distinct at larger text sizes and expose full names to screen readers.',
  'MobileTabBar stays in normal flow and includes the bottom safe area. For full-screen layouts, use `viewport-fit=cover`, set `min-height: 0` on the scrolling content area and place the bar outside it. For a fixed bar, reserve its actual height for the last row and scroll targets. Include the safe area only once.',
  '### Lists, filters and forms',
  'On narrow screens, put titles, status and primary actions first. Turn tables into a single column of labeled records where possible. If readers need to compare columns, limit horizontal scrolling to the table. Wrap long names, paths and IDs or offer a way to read them in full. When filters collapse, show active filters and a way to clear them.',
  'Use a single column for forms on narrow screens. Keep labels visible and errors next to their fields. Users should be able to scroll the focused field and submit button into view while the keyboard is open. Return focus to the trigger when a dialog closes.',
  '### Keep background updates stable',
  'Reserve space on first load. Keep existing content during polling and when the app returns to the foreground. Update changed rows by stable ID. Keep the refresh button enabled and avoid adding spinners or rebuilding the page. A manual refresh may spin the existing icon in place. On failure, retain the previous data, explain the error and offer a retry.',
  'For long tasks, set `pulse={false}` on StepPipeline to keep the active step steady. In reduced motion mode, turn off nonessential animation and describe status changes in text.',
  '### Verification',
  'Check the page at 320px, 390px, 768px and 1440px. Test container widths of 779px and 780px to verify the navigation switch. Select every destination by touch and keyboard. Verify a single current item, no page overflow and a fully visible final row after scrolling.',
  'Test light mode, dark mode, reduced motion and 200% text zoom. Repeat with long text, empty lists, retries and slow responses. Watch two automatic refreshes and compare control positions, sizes and opacity before, during and after each request. Check the keyboard and bottom safe area on a physical device.',
]

export function MobileGuide() {
  const { locale, t } = useLanguage()
  const paragraphs = locale === 'en' ? paragraphsEn : paragraphsZh
  const bar = catalogs.components.find((c) => c.slug === 'mobile-tab-bar')!
  const workspace = catalogs.blocks.find((b) => b.slug === 'responsive-workspace')!
  return (
    <>
      <p>
        {t('搭建完整页面时，选用 ', 'For a full page, use ')}
        <Link to={'/blocks/' + workspace.slug}>{workspace.name}</Link>
        {t(' 自动切换侧栏和底栏。已有页面布局时，可以单独使用 ', ' to switch automatically between a sidebar and bottom navigation. For an existing layout, use ')}
        <Link to={'/components/' + bar.slug}>{bar.name}</Link>
        {t('。试着点击下方入口，或用 Tab 和 Enter 切换。', ' on its own. Tap a destination below or use Tab and Enter.')}
      </p>
      <div className="mx-auto w-full max-w-[340px]">
        <ComponentDemo slug={bar.slug} variant="controlled" />
      </div>
      {paragraphs.map((text) =>
        text.startsWith('### ') ? (
          <h2 key={text}>{text.slice(4)}</h2>
        ) : (
          <p key={text} className="[overflow-wrap:anywhere]">
            {text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
          </p>
        ),
      )}
      <h2>{t('接入示例', 'Integration example')}</h2>
      <p>
        {t(
          '用同一个页面标识控制底栏和内容。已有路由时，可以用当前路由提供 activeKey，让 onNavigate 调用路由跳转。任务进度可配合 ',
          'Use the same page key for the bar and its content. If you use a router, derive activeKey from the current route and navigate in onNavigate. To show task progress, add ',
        )}
        <Link to="/components/step-pipeline">StepPipeline</Link>{t(' 展示。', '.')}
      </p>
      <CodeBlock
        language="Workspace.tsx"
        code={`import { useState } from 'react'
import { MobileTabBar } from '@tomo-design/ui'

const items = [
  { key: 'home', label: '首页' },
  { key: 'tasks', label: '任务' },
  { key: 'me', label: '我的' },
]

export function Workspace() {
  const [page, navigate] = useState('home')
  return (
    <div className="flex h-dvh min-w-0 flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto">
        {items.find(item => item.key === page)?.label}
      </main>
      <MobileTabBar items={items} activeKey={page} onNavigate={navigate} />
    </div>
  )
}`}
      />
    </>
  )
}
