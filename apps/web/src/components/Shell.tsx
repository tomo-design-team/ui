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
