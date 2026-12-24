import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Languages, Menu, X } from 'lucide-react'
import { EmptyState, IconButton, useTomoAppearance } from '@tomo-design/ui'
import { useLanguage, useToggleLanguage } from '../locale'
import { navigation, primaryLinks, exploreLinks, searchIndex } from '../catalog'
import { AppearancePopover } from './AppearancePopover'
import { SearchDialog } from './SearchDialog'
import { TomoIllustration, TomoLogo } from './brand'

function Brand() {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance()
  return (
    <Link to="/" className="brand" aria-label={t('Tomo 首页', 'Tomo home')}>
      <TomoLogo mode={appearance.mode} />
    </Link>
  )
}
function Links({ links = primaryLinks }: { links?: typeof primaryLinks }) {
  const { t } = useLanguage()
  return links.map(([to, label, labelEn]) => (
    <Link key={to} to={to} activeOptions={{ exact: to === '/docs' }}>
      {t(label, labelEn)}
    </Link>
  ))
}
export function Shell() {
  const { t } = useLanguage()
  const toggle = useToggleLanguage()
  const switchLabel = t('切换到英文', 'Switch to Chinese')
  const githubLabel = t('在 GitHub 查看 Tomo UI 仓库', 'View Tomo UI on GitHub')
  const [menu, setMenu] = useState(false)
  const path = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => {
    setMenu(false)
  }, [path])
  useEffect(() => {
    const item = searchIndex.find(i => i.path === path)
    const link = navigation.find(([to]) => to === path)
    const name = item ? t(item.name, item.nameEn) : link && t(link[1], link[2])
    document.title = name ? name + ' · Tomo' : t('Tomo · 组件库与桌面端', 'Tomo · UI library and desktop app')
  }, [path, t])
  return (
    <>
      <header className="topbar" data-home={path === '/' || path === '/desktop' || undefined}>
        <div className="wrap header-inner">
          <Brand />
          <nav aria-label={t('主导航', 'Main navigation')} className="desktop-nav">
            <Links />
          </nav>
          <div className="row header-tools">
            <SearchDialog />
            <button className="language-switch" type="button" title={switchLabel}
              aria-label={switchLabel} onClick={toggle}>
              <Languages size={17} aria-hidden />
              <span lang={t('en', 'zh-CN')}>{t('EN', '中文')}</span>
            </button>
            <a className="github-link" href="https://github.com/tomo-design-team/ui"
              target="_blank" rel="noopener noreferrer" title={githubLabel} aria-label={githubLabel}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943" />
              </svg>
            </a>
            <IconButton
              className="menu-toggle"
              label={t('切换导航', 'Toggle navigation')}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={19} /> : <Menu size={19} />}
            </IconButton>
          </div>
        </div>
        {menu && (
          <nav className="mobile-nav" aria-label={t('移动导航', 'Mobile navigation')} onClick={() => setMenu(false)}>
            <Links />
          </nav>
        )}
      </header>
      <AppearancePopover />
      <main>
        <Outlet />
      </main>
      <footer className="wrap site-footer">
        <div>
          <div className="row">
            <Brand />
            <span className="version" title={t('官网与 CLI 版本', 'Website and CLI version')}>
              v{__TOMO_RELEASE__.version}
            </span>
          </div>
          <SiteUpdate />
        </div>
        <nav aria-label={t('更多资源', 'More resources')}>
          <Links links={exploreLinks} />
          <a href={import.meta.env.BASE_URL + 'SKILL.md'}>Skill ↗</a>
          <a href={import.meta.env.BASE_URL + 'llms.txt'}>llms.txt ↗</a>
        </nav>
      </footer>
    </>
  )
}
export function SiteUpdate() {
  const { t, locale } = useLanguage()
  const time = __TOMO_RELEASE__.updatedAt
  return (
    <time dateTime={time} className="site-update" title={t('官网版本构建时间 · 北京时间', 'Website build time · UTC+8')}>
      {t('官网最后更新', 'Updated')}{' '}
      {new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Shanghai',
      }).format(new Date(time))}
    </time>
  )
}
export function Missing() {
  const { t } = useLanguage()
  return (
    <EmptyState icon={<TomoIllustration scene="search" alt="" width={144} />} title={t('没有找到这个页面', 'Page not found')} description={t('请检查地址，或从组件清单重新选择。', 'Check the address or browse the component catalog.')}>
      <Link className="text-link" to="/components">
        {t('浏览组件', 'Browse components')} →
      </Link>
    </EmptyState>
  )
}
