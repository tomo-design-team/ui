import { useEffect, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createBrowserHistory,
  createHashHistory,
  createRouter,
  createRootRoute,
  createRoute,
  RouterProvider,
} from '@tanstack/react-router'
import { TomoProvider, TomoStage, Toaster } from '@tomo-design/ui'
import { LanguageProvider, useLanguage } from './locale'
import { FriendProvider } from './components/brand'
import { Shell, Missing } from './components/Shell'
import { HomePage } from './pages/HomePage'
import './styles/app.css'
import './styles/home.css'

const root = createRootRoute({ component: Shell, notFoundComponent: Missing })
function RouteFallback({ name, en }: { name: string; en: string }) {
  const { t } = useLanguage()
  return (
    <div role="status" aria-live="polite" className="route-loading">
      <div className="route-loading-track" aria-hidden="true">
        <div className="route-loading-fill" />
      </div>
      <p className="route-loading-label">{t('正在打开' + name, 'Opening ' + en)}…</p>
    </div>
  )
}
// Share each request across list/detail routes. A failed download is retryable
// in place without discarding the shell or the active language and appearance.
function deferredPage(load: () => Promise<ComponentType>, name: string, en: string) {
  let cached: ComponentType | undefined
  let pending: Promise<ComponentType> | undefined
  return function DeferredPage() {
    const { t } = useLanguage()
    const [Page, setPage] = useState(() => cached)
    const [failed, setFailed] = useState(false)
    useEffect(() => {
      if (Page || failed) return
      let active = true
      pending ??= load().then(component => cached = component).finally(() => { pending = undefined })
      pending.then(
        component => { if (active) setPage(() => component) },
        () => { if (active) setFailed(true) },
      )
      return () => { active = false }
    }, [Page, failed])
    if (Page) return <Page />
    if (failed) {
      return (
        <div role="alert" className="route-loading">
          <p>{t('页面加载失败', 'Could not load this page')}</p>
          <button type="button" className="text-link" onClick={() => setFailed(false)}>{t('重试', 'Retry')}</button>
        </div>
      )
    }
    return <RouteFallback name={name} en={en} />
  }
}

const ComponentsPage = deferredPage(() => import('./pages/ComponentsPage').then(m => m.ComponentsPage), '组件', 'Components')
const BlocksPage = deferredPage(() => import('./pages/BlocksPage').then(m => m.BlocksPage), '区块', 'Blocks')
const TemplatesPage = deferredPage(() => import('./pages/TemplatesPage').then(m => m.TemplatesPage), '模板', 'Templates')
const DocsPage = deferredPage(() => import('./pages/DocsPage').then(m => m.DocsPage), '文档', 'Docs')
const PlaygroundPage = deferredPage(() => import('./pages/PlaygroundPage').then(m => m.PlaygroundPage), '实验室', 'Playground')
const pages = {
  '/': HomePage,
  '/contributions': deferredPage(() => import('./pages/ContributionsPage').then(m => m.default), '贡献看板', 'Contributions'),
  '/friends': deferredPage(() => import('./pages/FriendsPage').then(m => m.default), 'Tomo Friends', 'Tomo Friends'),
  '/assistant': deferredPage(() => import('./pages/AssistantPage').then(m => m.default), '助手演示', 'Tomo Assistant'),
  '/desktop': deferredPage(() => import('./pages/DesktopPage').then(m => m.default), '桌面端', 'Desktop'),
  '/workbench': deferredPage(() => import('./pages/WorkbenchPage').then(m => m.default), '工作台画板', 'Workbench'),
  '/components': ComponentsPage,
  '/components/$slug': ComponentsPage,
  '/blocks': BlocksPage,
  '/blocks/$slug': BlocksPage,
  '/templates': TemplatesPage,
  '/templates/$slug': TemplatesPage,
  '/playground': PlaygroundPage,
  '/docs': DocsPage,
  '/docs/$slug': DocsPage,
}
const useHashHistory =
  import.meta.env.VITE_HASH_ROUTER === '1' ||
  (import.meta.env.VITE_HASH_ROUTER !== '0' && window.location.pathname.startsWith('/fs/'))
const router = createRouter({
  routeTree: root.addChildren(
    Object.entries(pages).map(([path, component]) =>
      createRoute({ getParentRoute: () => root, path, component }),
    ),
  ),
  history: useHashHistory ? createHashHistory() : createBrowserHistory(),
  scrollRestoration: true,
})
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <TomoProvider target="document" defaultAppearance={{ accent: 'blue', backdrop: 'plain' }} storageKey="tomo-ui-appearance" persist>
      <TomoStage className="site">
        <FriendProvider previewKey="tomo-ui-friend-preview">
          <RouterProvider router={router} />
        </FriendProvider>
      </TomoStage>
      <Toaster />
    </TomoProvider>
  </LanguageProvider>,
)
